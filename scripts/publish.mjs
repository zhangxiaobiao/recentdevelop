#!/usr/bin/env node
/**
 * 一键发布：ingest → build-catalog → 本地构建预检 → git add/commit/push
 * 用法：npm run publish            （完整流程）
 *       npm run publish -- --skip-build （跳过构建预检，不建议）
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SKIP_BUILD = process.argv.includes('--skip-build')
const isWin = process.platform === 'win32'

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', shell: isWin, ...opts })
  if (r.error) {
    console.error(`[publish] 启动失败：${cmd}（${r.error.message}）`)
    process.exit(1)
  }
  if (r.status !== 0) {
    console.error(`\n[publish] 步骤失败：${cmd} ${args.join(' ')}`)
    process.exit(r.status ?? 1)
  }
}

function git(args, opts = {}) {
  const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', ...opts })
  return { status: r.status, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() }
}

console.log('[publish] 1/5 纳管新内容')
run('node', ['scripts/ingest.mjs'])

console.log('[publish] 2/5 生成目录数据')
run('node', ['scripts/build-catalog.mjs'])

if (SKIP_BUILD) {
  console.log('[publish] 3/5 跳过构建预检（--skip-build）')
} else {
  console.log('[publish] 3/5 本地构建预检')
  run('npx', ['vitepress', 'build'])
}

console.log('[publish] 4/5 检查 git 状态并提交')
if (git(['rev-parse', '--is-inside-work-tree']).status !== 0) {
  console.error('[publish] 当前目录不是 git 仓库，先 git init 并配置 remote')
  process.exit(1)
}

run('git', ['add', '-A'])
const staged = git(['diff', '--cached', '--quiet'])
if (staged.status === 0) {
  console.log('[publish] 没有需要提交的变更，结束')
  process.exit(0)
}

let message = 'content: 更新内容'
try {
  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, '.vitepress', 'data', 'catalog.json'), 'utf8'))
  const latest = catalog.lectures[catalog.lectures.length - 1]
  if (latest) message = `content(${latest.id}): ${latest.title}`
} catch {}
git(['commit', '-m', message], { stdio: 'inherit' })

console.log('[publish] 5/5 推送到 origin/main')
{
  const push = spawnSync('git', ['push', '-u', 'origin', 'HEAD:main'], { cwd: ROOT, stdio: 'inherit' })
  if (push.status !== 0) {
    console.warn('\n[publish] git push 失败（常见于网络/代理拦截 github.com 的 git 协议），改用 GitHub REST API 推送…')
    try {
      const { pushViaApi } = await import('./github-api.mjs')
      let message = 'content: 更新内容'
      try {
        const latest = JSON.parse(fs.readFileSync(path.join(ROOT, '.vitepress', 'data', 'catalog.json'), 'utf8')).lectures.slice(-1)[0]
        if (latest) message = `content(${latest.id}): ${latest.title}`
      } catch {}
      await pushViaApi({ message })
    } catch (e) {
      console.error('[publish] API 推送也失败：' + e.message)
      process.exit(1)
    }
  }
}

console.log('[publish] 完成，GitHub Actions 将自动构建并发布')
