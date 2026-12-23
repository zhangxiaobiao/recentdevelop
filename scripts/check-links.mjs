#!/usr/bin/env node
/**
 * 站内链接静态检查：扫描 markdown 里的站内绝对链接与 iframe/lab 引用，
 * 确认目标 md 或 public 文件存在。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SCAN_DIRS = ['lectures', 'tracks']

function listMd() {
  const out = []
  for (const f of ['index.md', 'progress.md', 'tags.md']) {
    const p = path.join(ROOT, f)
    if (fs.existsSync(p)) out.push(p)
  }
  for (const d of SCAN_DIRS) {
    const dir = path.join(ROOT, d)
    if (!fs.existsSync(dir)) continue
    for (const f of fs.readdirSync(dir)) {
      if (f.endsWith('.md')) out.push(path.join(dir, f))
    }
  }
  for (const d of ['lectures', 'tracks']) {
    const dir = path.join(ROOT, d)
    if (fs.existsSync(dir)) {
      for (const f of fs.readdirSync(dir)) {
        if (f.endsWith('.md') && !out.includes(path.join(dir, f))) out.push(path.join(dir, f))
      }
    }
  }
  return out
}

function stripCode(md) {
  return md.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '')
}

function targets(link) {
  let clean = link.split('#')[0].split('?')[0]
  try {
    clean = decodeURIComponent(clean)
  } catch {}
  if (!clean || clean === '/') return [path.join(ROOT, 'index.md')]
  const rel = clean.replace(/^\/+/, '').replace(/\/+$/, '')
  const cands = []
  const pub = path.join(ROOT, 'public', rel)
  cands.push(path.join(pub, 'index.html'))
  cands.push(pub)
  cands.push(path.join(ROOT, rel + '.md'))
  cands.push(path.join(ROOT, rel, 'index.md'))
  cands.push(path.join(ROOT, rel))
  return cands
}

const broken = []
let checked = 0

for (const file of listMd()) {
  const md = stripCode(fs.readFileSync(file, 'utf8'))
  const found = new Set()
  for (const m of md.matchAll(/\]\((\/[^)\s]*)\)/g)) found.add(m[1])
  for (const m of md.matchAll(/(?:src|href)="(\/[^"\s]*)"/g)) found.add(m[1])
  for (const link of found) {
    checked += 1
    if (!targets(link).some((p) => fs.existsSync(p))) {
      broken.push(`${path.relative(ROOT, file)} → ${link}`)
    }
  }
}

if (broken.length) {
  console.error(`[links] 发现 ${broken.length} 条站内死链：`)
  for (const b of broken) console.error('  - ' + b)
  process.exit(1)
}
console.log(`[links] 站内链接检查通过（${checked} 条）`)
