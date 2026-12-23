#!/usr/bin/env node
/**
 * 把「认知拓展/」里的每日产出幂等纳管到站点：
 *   第NNN讲-*.md            → lectures/NNN.md（补 frontmatter；已存在则不动）
 *   第NNN讲-交互版.html      → public/labs/NNN/index.html
 *   第NNN讲.meta.json（可选） → frontmatter 的首选来源
 *   00-学习日志.md           → progress.md（每次重建）
 * 源目录：默认 <repo>/../认知拓展，可用环境变量 COGNITION_SOURCE 覆盖
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = process.env.COGNITION_SOURCE ?? path.resolve(ROOT, '..', '认知拓展')
const LECTURES_DIR = path.join(ROOT, 'lectures')
const LABS_DIR = path.join(ROOT, 'public', 'labs')

const TRACK_RULES = [
  [/老虎机|bandit|UCB|Thompson|Gittins|regret|探索与利用/i, '概率与决策'],
]

const read = (p) => fs.readFileSync(p, 'utf8')
const writeIfChanged = (file, content) => {
  const prev = fs.existsSync(file) ? read(file) : null
  if (prev === content) return false
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content)
  return true
}
const pad3 = (n) => String(n).padStart(3, '0')
const yamlStr = (s) => JSON.stringify(String(s ?? ''))
const fmDate = (d) => `${d.getFullYear()}-${pad3(d.getMonth() + 1)}-${pad3(d.getDate())}`

function parseLogDates(text) {
  const dates = {}
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\|\s*(\d{3})\s*\|\s*(\d{4}-\d{2}-\d{2})\s*\|/)
    if (m) dates[m[1]] = m[2]
  }
  return dates
}

function parseHeading(md) {
  const line = (md.match(/^#\s+(.+?)\s*$/m) || [])[1] || ''
  const cleaned = line.replace(/^第\s*\d+\s*讲\s*[｜|：:\-—]\s*/, '').trim()
  const idx = cleaned.search(/[：:]/)
  if (idx === -1) return { title: cleaned, subtitle: '' }
  return { title: cleaned.slice(0, idx).trim(), subtitle: cleaned.slice(idx + 1).trim() }
}

function parseKeywords(md) {
  const line = md.split(/\r?\n/).find((l) => /关键词\s*[:：]/.test(l))
  if (!line) return []
  const tail = line.split(/关键词\s*[:：]/).pop() || ''
  return tail
    .replace(/[*`]/g, '')
    .replace(/[｜|].*$/, '')
    .split(/、|，|,|\s+\/\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 6)
}

function guessTrack(text) {
  for (const [re, name] of TRACK_RULES) if (re.test(text)) return name
  return '未归类'
}

function firstParagraph(md) {
  const lines = md.split(/\r?\n/)
  let started = false
  const buf = []
  for (const line of lines) {
    const t = line.trim()
    if (!started) {
      if (!t || t.startsWith('#') || t.startsWith('>') || t.startsWith('---')) continue
      started = true
    }
    if (!t) break
    buf.push(t)
  }
  return buf
    .join(' ')
    .replace(/[*`]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .slice(0, 120)
}

function frontmatterBlock(meta) {
  const lines = ['---']
  lines.push(`id: ${yamlStr(meta.id)}`)
  lines.push(`date: ${yamlStr(meta.date)}`)
  lines.push(`title: ${yamlStr(meta.title)}`)
  lines.push(`subtitle: ${yamlStr(meta.subtitle)}`)
  lines.push(`series: "zpd"`)
  lines.push(`track: ${yamlStr(meta.track)}`)
  lines.push(`tags: [${meta.tags.map(yamlStr).join(', ')}]`)
  lines.push(`difficulty: ${meta.difficulty}`)
  lines.push(`summary: ${yamlStr(meta.summary)}`)
  lines.push(`lab: ${meta.lab ? yamlStr(meta.lab) : 'null'}`)
  lines.push('---', '')
  return lines.join('\n')
}

function main() {
  if (!fs.existsSync(SOURCE)) {
    console.error(`[ingest] 找不到源目录：${SOURCE}`)
    process.exit(1)
  }

  const files = fs.readdirSync(SOURCE)
  const mdFiles = {}
  const labFiles = {}
  const metaFiles = {}
  let logFile = null

  for (const f of files) {
    let m
    if ((m = f.match(/^第(\d{3})讲-(.+)\.md$/)) && !/交互版|meta/i.test(f)) {
      mdFiles[m[1]] = path.join(SOURCE, f)
    } else if ((m = f.match(/^第(\d{3})讲-交互版\.html$/i))) {
      labFiles[m[1]] = path.join(SOURCE, f)
    } else if ((m = f.match(/^第(\d{3})讲\.meta\.json$/))) {
      metaFiles[m[1]] = path.join(SOURCE, f)
    } else if (/^00-学习日志\.md$/.test(f)) {
      logFile = path.join(SOURCE, f)
    }
  }

  const logText = logFile ? read(logFile) : ''
  const logDates = parseLogDates(logText)

  const ids = [...new Set([...Object.keys(mdFiles), ...Object.keys(labFiles), ...Object.keys(metaFiles)])].sort()
  const actions = []

  for (const id of ids) {
    const lecturePath = path.join(LECTURES_DIR, `${id}.md`)

    if (!mdFiles[id]) {
      if (labFiles[id] && !fs.existsSync(lecturePath)) {
        actions.push(`跳过 ${id}：只有交互版 HTML，缺讲义 Markdown`)
      }
      continue
    }

    if (fs.existsSync(lecturePath)) {
      // 已纳管：不覆盖（保留手改），只补实验室文件
    } else {
      const md = read(mdFiles[id])
      let meta = {}
      if (metaFiles[id]) {
        try {
          meta = JSON.parse(read(metaFiles[id]))
        } catch (e) {
          console.warn(`[ingest] ${path.basename(metaFiles[id])} 不是合法 JSON，改走启发式（${e.message}）`)
        }
      }
      const heading = parseHeading(md)
      const keywords = parseKeywords(md)
      const stat = fs.statSync(mdFiles[id])
      const date = meta.date || logDates[id] || fmDate(stat.mtime)
      const track = meta.track || guessTrack(`${heading.title} ${heading.subtitle} ${keywords.join(' ')}`)
      const lab = meta.lab === null ? null : meta.lab || (labFiles[id] ? id : null)
      const resolved = {
        id,
        date,
        title: meta.title || heading.title || '未命名',
        subtitle: meta.subtitle ?? heading.subtitle,
        track,
        tags: Array.isArray(meta.tags) && meta.tags.length ? meta.tags.map(String) : keywords.length ? keywords : [heading.title || '未命名'],
        difficulty: Number.isInteger(meta.difficulty) ? Math.min(5, Math.max(1, meta.difficulty)) : 3,
        summary: meta.summary || firstParagraph(md) || `${heading.title}${heading.subtitle ? '：' + heading.subtitle : ''}`,
        lab,
      }

      const body = md.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '').replace(/^\uFEFF/, '').trimStart()
      const out = frontmatterBlock(resolved) + '\n' + body.replace(/\r\n/g, '\n')
      fs.mkdirSync(LECTURES_DIR, { recursive: true })
      fs.writeFileSync(lecturePath, out)
      actions.push(`新讲 ${id}：lectures/${id}.md`)
      if (!metaFiles[id]) actions.push(`   ↳ ${id} 无 meta.json，已用标题/关键词/日志启发式补 frontmatter，建议检查 track 与 tags`)
    }

    if (labFiles[id]) {
      const dest = path.join(LABS_DIR, id, 'index.html')
      const html = read(labFiles[id])
      if (writeIfChanged(dest, html)) actions.push(`实验室 ${id}：public/labs/${id}/index.html`)
    }
  }

  if (logFile) {
    const progress = ['---', 'title: 学习日志', 'aside: false', '---', '', logText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').trimEnd(), ''].join('\n')
    if (writeIfChanged(path.join(ROOT, 'progress.md'), progress)) actions.push('学习日志 → progress.md')
  }

  if (actions.length === 0) {
    console.log('[ingest] 没有新内容需要纳管')
  } else {
    console.log('[ingest] 完成：')
    for (const a of actions) console.log('  - ' + a)
  }
}

main()
