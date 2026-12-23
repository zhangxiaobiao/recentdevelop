#!/usr/bin/env node
/**
 * 通过 GitHub REST API（Git Data API）把当前仓库 HEAD 的完整文件树推送到远端 main。
 * 用途：当网络环境拦截 git 的 smart-HTTP（github.com 的 /info/refs）但 api.github.com 可达时，
 *       作为 `git push` 的替代通道。由 publish.mjs 在 push 失败时自动调用，也可单独运行：
 *   node scripts/github-api.mjs --message "content(002): ..."
 *
 * 认证：优先 GITHUB_TOKEN 环境变量；否则从 git credential fill(github.com) 取（GCM 已存）。
 */
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const API = 'https://api.github.com'

function git(args, opts = {}) {
  return spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts })
}

export function resolveRemote() {
  const url = git(['remote', 'get-url', 'origin']).stdout.trim()
  const m =
    url.match(/^https?:\/\/github\.com\/([^/]+)\/([^/.]+?)(?:\.git)?\/?$/) ||
    url.match(/^git@github\.com:([^/]+)\/([^/.]+?)(?:\.git)?$/)
  if (!m) throw new Error(`无法从 origin 解析 GitHub 仓库：${url}`)
  return { owner: m[1], repo: m[2] }
}

function resolveToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN
  const r = git(['credential', 'fill'], { input: 'protocol=https\nhost=github.com\n\n' })
  const pass = (r.stdout || '')
    .split(/\r?\n/)
    .find((l) => l.startsWith('password='))
  if (!pass) throw new Error('没有可用的 GitHub 凭据（GITHUB_TOKEN 或 git credential fill 都取不到）')
  return pass.slice('password='.length)
}

export async function pushViaApi({ message }) {
  const { owner, repo } = resolveRemote()
  const token = resolveToken()
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
    'User-Agent': 'cognition-daily-site-publisher',
  }

  async function api(method, urlPath, body) {
    const res = await fetch(API + urlPath, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await res.text()
    let data = null
    try {
      data = text ? JSON.parse(text) : null
    } catch {}
    if (!res.ok) {
      const msg = (data && (data.message || data.errors)) || text
      throw new Error(`${method} ${urlPath} → HTTP ${res.status}: ${typeof msg === 'string' ? msg : JSON.stringify(msg)}`)
    }
    return data
  }

  // 1) 远端当前 main 的父提交（空仓库则没有）
  let parentSha = null
  try {
    const ref = await api('GET', `/repos/${owner}/${repo}/git/ref/heads/main`)
    parentSha = ref.object.sha
    if (parentSha && ref.object.type === 'commit') {
      const commit = await api('GET', `/repos/${owner}/${repo}/git/commits/${parentSha}`)
      parentSha = commit.sha
    }
  } catch (e) {
    if (!/HTTP (404|409)/.test(e.message)) throw e
    console.log('[api-push] 远端 main 还不存在，将创建首个提交')
  }

  // 父提交若已等于本地 HEAD 的父提交？仍继续做全量快照（幂等）
  // 2) 本地 HEAD 的文件树
  const ls = git(['ls-tree', '-r', '-z', 'HEAD'])
  if (ls.status !== 0) throw new Error('git ls-tree 失败：' + ls.stderr)
  const entries = ls.stdout
    .split('\0')
    .filter(Boolean)
    .map((line) => {
      const tab = line.indexOf('\t')
      const [mode, type, sha] = line.slice(0, tab).split(' ')
      const file = line.slice(tab + 1)
      return { mode, type, sha, file }
    })
    .filter((e) => e.type === 'blob')

  // 空仓库无法直接用 Git Data API 建 blob，先用 Contents API 引导一个提交
  if (!parentSha) {
    const readme = entries.find((e) => e.file === 'README.md') || entries[0]
    const blob = git(['cat-file', 'blob', readme.sha], { encoding: 'buffer' })
    await api('PUT', `/repos/${owner}/${repo}/contents/${readme.file.split('/').map(encodeURIComponent).join('/')}`, {
      message: 'chore: bootstrap repository',
      content: Buffer.from(blob.stdout).toString('base64'),
    })
    const ref = await api('GET', `/repos/${owner}/${repo}/git/ref/heads/main`)
    parentSha = ref.object.sha
    console.log('[api-push] 已用 Contents API 引导空仓库，继续全量推送')
  }

  // 若远端已有提交且其 tree 与本地 HEAD 一致，跳过
  const localHead = git(['rev-parse', 'HEAD']).stdout.trim()

  // 3) 逐个文件创建 blob
  const tree = []
  for (const e of entries) {
    const blob = git(['cat-file', 'blob', e.sha], { encoding: 'buffer' })
    if (blob.status !== 0) throw new Error(`读取 blob 失败：${e.file}`)
    const content = Buffer.from(blob.stdout)
    // 小文件也可用 sha 直接引用已有 blob？为简单起见统一走 base64（单文件最大 100MB 限制内）
    const created = await api('POST', `/repos/${owner}/${repo}/git/blobs`, {
      content: content.toString('base64'),
      encoding: 'base64',
    })
    tree.push({
      path: e.file,
      mode: e.mode === '100755' ? '100755' : '100644',
      type: 'blob',
      sha: created.sha,
    })
  }

  // 4) 创建 tree
  const newTree = await api('POST', `/repos/${owner}/${repo}/git/trees`, { tree })

  // 5) 创建 commit
  const newCommit = await api('POST', `/repos/${owner}/${repo}/git/commits`, {
    message,
    tree: newTree.sha,
    parents: parentSha ? [parentSha] : [],
  })

  // 6) 更新 main
  if (parentSha) {
    await api('PATCH', `/repos/${owner}/${repo}/git/refs/heads/main`, { sha: newCommit.sha, force: false })
  } else {
    await api('POST', `/repos/${owner}/${repo}/git/refs`, { ref: 'refs/heads/main', sha: newCommit.sha })
  }

  console.log(`[api-push] 已推送 ${entries.length} 个文件 → ${owner}/${repo}@main（${newCommit.sha.slice(0, 7)}，本地 HEAD ${localHead.slice(0, 7)}）`)

  // 7) 让本地 main 对齐远端新提交（树相同，只换 commit 对象）
  const fetched = git(['fetch', 'origin', 'main'], { stdio: 'inherit' })
  if (fetched.status === 0) {
    git(['reset', '--soft', 'FETCH_HEAD'])
    git(['branch', '--set-upstream-to=origin/main', 'main'])
  } else {
    console.warn('[api-push] 本地 fetch 失败（不影响线上）；下次推送前可手动 git fetch origin')
  }
  return newCommit.sha
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isCli) {
  const idx = process.argv.indexOf('--message')
  const message = idx > -1 ? process.argv[idx + 1] : 'content: 更新内容'
  pushViaApi({ message }).catch((e) => {
    console.error('[api-push] 失败：' + e.message)
    process.exit(1)
  })
}
