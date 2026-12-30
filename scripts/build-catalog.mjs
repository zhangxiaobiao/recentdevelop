#!/usr/bin/env node
/**
 * 扫描 lectures/*.md 的 frontmatter，校验并派生：
 *   .vitepress/data/catalog.json   （导航树 / 路径 / 标签 / 月份，供配置与组件读取）
 *   public/feed.xml                （RSS 2.0，最近 30 讲摘要）
 *   tracks/<slug>.md               （每条学习路径的薄页面，gitignored）
 * 用法：node scripts/build-catalog.mjs [--check]
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'
import { z } from 'zod'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const LECTURES_DIR = path.join(ROOT, 'lectures')
const PUBLIC_DIR = path.join(ROOT, 'public')
const LABS_DIR = path.join(ROOT, '.vitepress', 'theme', 'labs')
const TRACKS_DIR = path.join(ROOT, 'tracks')
const DATA_DIR = path.join(ROOT, '.vitepress', 'data')
const CHECK = process.argv.includes('--check')

const BASE = (process.env.SITE_BASE ?? '/recentdevelop/').replace(/\/?$/, '/')
const SITE = (process.env.SITE_URL ?? 'https://zhangxiaobiao.github.io/recentdevelop/').replace(/\/?$/, '/')

const TRACK_SLUGS = {
  概率与决策: 'probability-decision',
  信息与编码: 'information-coding',
  因果与反馈: 'causal-feedback',
  复杂系统: 'complex-systems',
  博弈与策略: 'games-strategy',
  睡眠与健康: 'sleep-health',
  育儿与发展: 'parenting-development',
  教育与学习: 'education-learning',
  城市与通勤: 'city-commute',
  消费与决策: 'consumption-decision',
  生活科学: 'life-science',
  投资与理财: 'investing-finance',
  行为与习惯: 'habits-behavior',
  未归类: 'misc',
}

const LectureSchema = z.object({
  id: z.string().regex(/^\d{3}$/),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  title: z.string().min(2),
  subtitle: z.string().default(''),
  series: z.string().default('zpd'),
  track: z.string().min(1).default('未归类'),
  tags: z.array(z.string()).default([]),
  difficulty: z.number().int().min(1).max(5).default(3),
  summary: z.string().default(''),
  lab: z.string().regex(/^\d{3}$/).nullable().default(null),
})

const pad3 = (v) => (typeof v === 'number' ? String(v).padStart(3, '0') : v)

function normalize(fm) {
  const date = fm.date instanceof Date ? fm.date.toISOString().slice(0, 10) : typeof fm.date === 'string' ? fm.date.slice(0, 10) : fm.date
  return {
    id: pad3(fm.id),
    date,
    title: fm.title,
    subtitle: fm.subtitle ?? '',
    series: fm.series ?? 'zpd',
    track: fm.track ?? '未归类',
    tags: Array.isArray(fm.tags) ? fm.tags.map(String) : [],
    difficulty: typeof fm.difficulty === 'string' ? Number(fm.difficulty) : (fm.difficulty ?? 3),
    summary: fm.summary ?? '',
    lab: fm.lab === null || fm.lab === undefined || fm.lab === '' ? null : pad3(fm.lab),
  }
}

function isValidDate(s) {
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}

function slugForTrack(name) {
  if (TRACK_SLUGS[name]) return TRACK_SLUGS[name]
  const code = [...name].map((c) => c.codePointAt(0).toString(36)).join('').slice(0, 10)
  return `track-${code}`
}

function readingMinutes(body) {
  const plain = body.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`]*`/g, ' ')
  const cjk = (plain.match(/[\u4e00-\u9fff]/g) || []).length
  const words = (plain.match(/[A-Za-z0-9]+/g) || []).length
  return Math.max(1, Math.round(cjk / 400 + words / 200))
}

function writeIfChanged(file, content) {
  const prev = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null
  if (prev === content) return false
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content)
  return true
}

function escXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function buildRss(lectures) {
  const items = [...lectures]
    .reverse()
    .slice(0, 30)
    .map((l) => {
      const link = `${SITE}lectures/${l.id}.html`
      const pub = new Date(`${l.date}T08:30:00+08:00`).toUTCString()
      return [
        '    <item>',
        `      <title>${escXml(`第${l.id}讲 · ${l.title}`)}</title>`,
        `      <link>${escXml(link)}</link>`,
        `      <guid isPermaLink="true">${escXml(link)}</guid>`,
        `      <pubDate>${pub}</pubDate>`,
        `      <category>${escXml(l.track)}</category>`,
        `      <description>${escXml(l.summary || l.subtitle || l.title)}</description>`,
        '    </item>',
      ].join('\n')
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>认知拓展 · 每日一讲</title>
    <link>${escXml(SITE)}</link>
    <atom:link href="${escXml(`${SITE}feed.xml`)}" rel="self" type="application/rss+xml"/>
    <description>按维果茨基最近发展区每日更新的认知拓展讲义与交互实验室</description>
    <language>zh-CN</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`
}

function trackPage(track) {
  return `---
title: ${JSON.stringify(track.name)}
aside: false
track: ${JSON.stringify(track.name)}
---

# ${track.name}

<TrackDetail slug="${track.slug}" />
`
}

// ---------- scan ----------
const errors = []
const warnings = []
const lectures = []

if (!fs.existsSync(LECTURES_DIR)) {
  console.error(`[catalog] 找不到目录：${LECTURES_DIR}`)
  process.exit(1)
}

const files = fs
  .readdirSync(LECTURES_DIR)
  .filter((f) => /^\d{3}.*\.md$/.test(f))
  .sort()
const seen = new Map()

for (const file of files) {
  const raw = fs.readFileSync(path.join(LECTURES_DIR, file), 'utf8')
  let parsedFile
  try {
    parsedFile = matter(raw)
  } catch (e) {
    errors.push(`${file}: frontmatter 解析失败（${e.message}）`)
    continue
  }
  const fm = normalize(parsedFile.data || {})
  const res = LectureSchema.safeParse(fm)
  if (!res.success) {
    const msg = res.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`).join('; ')
    errors.push(`${file}: frontmatter 校验失败 → ${msg}`)
    continue
  }
  const lec = res.data

  if (!file.startsWith(lec.id)) errors.push(`${file}: 文件名应以讲次 ${lec.id} 开头`)
  if (seen.has(lec.id)) errors.push(`${file}: 讲次 ${lec.id} 与 ${seen.get(lec.id)} 重复`)
  seen.set(lec.id, file)
  if (!isValidDate(lec.date)) errors.push(`${file}: date 不是合法日期（${lec.date}）`)

  let hasLab = false
  if (lec.lab) {
    hasLab = fs.existsSync(path.join(LABS_DIR, `lab-${lec.lab}.html`))
    if (!hasLab) errors.push(`${file}: lab=${lec.lab} 但 .vitepress/theme/labs/lab-${lec.lab}.html 不存在（先运行 npm run ingest）`)
  }

  const reading = readingMinutes(parsedFile.content || '')

  lectures.push({
    ...lec,
    hasLab,
    labUrl: hasLab ? `/lectures/${lec.id}#lab-embed-title` : null,
    url: `/lectures/${lec.id}`,
    readingMinutes: reading,
  })
}

if (errors.length) {
  console.error(`[catalog] 校验失败（${errors.length} 项）：`)
  for (const e of errors) console.error('  - ' + e)
  process.exit(1)
}

lectures.sort((a, b) => a.id.localeCompare(b.id))

// 缺号提示（不阻断）
const nums = lectures.map((l) => Number(l.id))
for (let i = 1; i < nums.length; i++) {
  if (nums[i] - nums[i - 1] > 1) {
    warnings.push(`讲次不连续：${String(nums[i - 1]).padStart(3, '0')} 之后直接是 ${String(nums[i]).padStart(3, '0')}`)
  }
}

for (const w of warnings) console.warn('[catalog] 提示：' + w)

// ---------- derive ----------
const byId = Object.fromEntries(lectures.map((l) => [l.id, l]))

const months = []
{
  const groups = new Map()
  for (const l of lectures) {
    const key = l.date.slice(0, 7)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(l.id)
  }
  const keys = [...groups.keys()].sort().reverse()
  for (const key of keys) {
    const [y, m] = key.split('-')
    months.push({
      key,
      label: `${y} 年 ${Number(m)} 月`,
      lectures: groups.get(key).sort(),
    })
  }
}

const tracks = []
{
  const map = new Map()
  for (const l of lectures) {
    if (!map.has(l.track)) map.set(l.track, { name: l.track, slug: slugForTrack(l.track), lectures: [] })
    map.get(l.track).lectures.push(l.id)
  }
  tracks.push(...map.values())
  const used = new Map()
  for (const t of tracks) {
    if (used.has(t.slug)) errors.push(`学习路径 slug 冲突：${t.name} 与 ${used.get(t.slug)} 都映射到 ${t.slug}`)
    used.set(t.slug, t.name)
    t.url = `/tracks/${t.slug}`
  }
  if (errors.length) {
    console.error('[catalog] 校验失败：')
    for (const e of errors) console.error('  - ' + e)
    process.exit(1)
  }
}

const tags = []
{
  const map = new Map()
  for (const l of lectures) {
    for (const name of l.tags) {
      if (!map.has(name)) map.set(name, { name, count: 0, lectures: [] })
      const t = map.get(name)
      t.count += 1
      t.lectures.push(l.id)
    }
  }
  tags.push(...[...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh')))
}

const latestMonthKey = months[0]?.key ?? ''
const tree = [
  {
    text: '每日认知拓展',
    collapsed: false,
    items: months.map((m) => ({
      text: m.label,
      collapsed: months.length > 1 && m.key !== latestMonthKey,
      items: m.lectures.map((id) => ({
        text: `${id} · ${byId[id].title}`,
        link: `/lectures/${id}`,
      })),
    })),
  },
]

const sidebar = {
  '/': tree,
  '/lectures/': tree,
  '/tracks/': [
    {
      text: '学习路径',
      collapsed: false,
      items: tracks.map((t) => ({ text: `${t.name}（${t.lectures.length}）`, link: `/tracks/${t.slug}` })),
    },
  ],
}

const catalog = {
  generatedAt: new Date().toISOString(),
  base: BASE,
  site: SITE,
  counts: {
    lectures: lectures.length,
    tracks: tracks.length,
    tags: tags.length,
    minutes: lectures.reduce((s, l) => s + l.readingMinutes, 0),
  },
  lectures,
  months,
  tracks,
  tags,
  sidebar,
}

// ---------- write ----------
if (CHECK) {
  console.log(`[catalog] 校验通过：${lectures.length} 讲 / ${tracks.length} 条路径 / ${tags.length} 个标签（--check，不写文件）`)
  process.exit(0)
}

const wrote = []
if (writeIfChanged(path.join(DATA_DIR, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n')) wrote.push('.vitepress/data/catalog.json')
if (writeIfChanged(path.join(PUBLIC_DIR, 'feed.xml'), buildRss(lectures))) wrote.push('public/feed.xml')

// 路径页：清掉不再对应的旧文件，再按需写入
if (fs.existsSync(TRACKS_DIR)) {
  for (const f of fs.readdirSync(TRACKS_DIR)) {
    if (f.endsWith('.md') && f !== 'index.md' && !tracks.some((t) => `${t.slug}.md` === f)) {
      fs.unlinkSync(path.join(TRACKS_DIR, f))
      wrote.push(`tracks/${f}（删除过期）`)
    }
  }
}
for (const t of tracks) {
  if (writeIfChanged(path.join(TRACKS_DIR, `${t.slug}.md`), trackPage(t))) wrote.push(`tracks/${t.slug}.md`)
}

console.log(`[catalog] ${lectures.length} 讲 / ${tracks.length} 条路径 / ${tags.length} 个标签；写入 ${wrote.length} 个文件${wrote.length ? '：' + wrote.join(', ') : '（无变化）'}`)
