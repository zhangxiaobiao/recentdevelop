/**
 * 把「第NNN讲-交互版.html」转成可直接内联进讲次页的嵌入模块（不使用 iframe）。
 *
 * 输入：单文件交互版 HTML（包含 <style>、<body> 内的若干 <section>、一个 <script> IIFE）
 * 输出：
 *   html  仅保留「交互模块」的 section（含 canvas / input / select / textarea / button / data-lab-embed），
 *         并补两个隐藏垫片（#prog、#themeBtn），这样原脚本里的进度条与主题按钮代码无需改动即可运行
 *   css   所有选择器加上 #lab-embed 前缀（:root/body → #lab-embed，深色主题 → #lab-embed[data-theme="dark"]）
 *   js    包装成 `export function mountLab(container)`，$ / $$ 默认在 container 内查询；
 *         记录 window/document 监听器并在 cleanup 中移除；暴露 container.__labRefresh 供切换主题时重绘
 *
 * 产物由 scripts/ingest.mjs 写入 .vitepress/theme/labs/；本文件不写盘。
 */

const SCOPE = '#lab-embed'
const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
])

/* ---------------- HTML ---------------- */

function splitTopLevelBlocks(html) {
  const blocks = []
  let i = 0
  let depth = 0
  let start = -1
  const n = html.length
  while (i < n) {
    const lt = html.indexOf('<', i)
    if (lt < 0) break
    if (html.startsWith('<!--', lt)) {
      const e = html.indexOf('-->', lt)
      i = e < 0 ? n : e + 3
      continue
    }
    if (html.startsWith('<!', lt) || html.startsWith('<?', lt)) {
      const e = html.indexOf('>', lt)
      i = e < 0 ? n : e + 1
      continue
    }
    const m = /^<(\/?)([A-Za-z][A-Za-z0-9-]*)/.exec(html.slice(lt, lt + 64))
    if (!m) {
      i = lt + 1
      continue
    }
    const closing = m[1] === '/'
    const name = m[2].toLowerCase()
    let j = lt + m[0].length
    let quote = null
    for (; j < n; j++) {
      const c = html[j]
      if (quote) {
        if (c === quote) quote = null
      } else if (c === '"' || c === "'") quote = c
      else if (c === '>') break
    }
    if (j >= n) break
    const selfClosing = html[j - 1] === '/' || VOID_TAGS.has(name)
    if (!closing) {
      if (depth === 0) start = lt
      if (!selfClosing) depth++
      if (selfClosing && depth === 0 && start >= 0) {
        blocks.push(html.slice(start, j + 1))
        start = -1
      }
    } else {
      depth = Math.max(0, depth - 1)
      if (depth === 0 && start >= 0) {
        blocks.push(html.slice(start, j + 1))
        start = -1
      }
    }
    i = j + 1
  }
  return blocks
}

function firstTag(block) {
  const e = block.indexOf('>')
  return e < 0 ? '' : block.slice(0, e + 1)
}

function classifyBlock(block) {
  const tag = firstTag(block)
  const nameM = /^<([a-zA-Z][\w-]*)/.exec(tag)
  const name = nameM ? nameM[1].toLowerCase() : ''
  const cls = (/\bclass="([^"]*)"/.exec(tag) || [])[1] || ''
  const id = (/\bid="([^"]*)"/.exec(tag) || [])[1] || ''
  const classes = cls.split(/\s+/).filter(Boolean)
  const interactive =
    /<(canvas|input|textarea|select|button)\b/i.test(block) || /\bdata-lab-embed\b/i.test(tag)
  return { name, id, classes, interactive, html: block }
}

function extractParts(source) {
  if (!/<body[\s>]/i.test(source)) throw new Error('交互版 HTML 缺少 <body>')
  const styles = []
  let rest = source
  // pull all <style> blocks (usually one in head)
  rest = rest.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_, css) => {
    styles.push(css)
    return ''
  })
  const bodyOpen = /<body\b[^>]*>/i.exec(rest)
  if (!bodyOpen) throw new Error('交互版 HTML 缺少 <body>')
  const bodyStart = bodyOpen.index + bodyOpen[0].length
  const bodyClose = rest.lastIndexOf('</body>')
  let body = rest.slice(bodyStart, bodyClose < 0 ? rest.length : bodyClose)

  const scripts = []
  let hasExternalScript = false
  body = body.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (_, attrs, code) => {
    if (/\bsrc\s*=/i.test(attrs)) hasExternalScript = true
    if (code.trim()) scripts.push(code)
    return ''
  })
  return { styles: styles.join('\n'), body, scripts, hasExternalScript }
}

function collectReferencedIds(script) {
  const ids = new Set()
  const patterns = [
    /(?:\$|\$\$)\(\s*['"]#([A-Za-z][\w-]*)/g,
    /getElementById\(\s*['"]([A-Za-z][\w-]*)/g,
    /querySelector(?:All)?\(\s*['"]#([A-Za-z][\w-]*)/g,
  ]
  for (const re of patterns) {
    let m
    while ((m = re.exec(script))) ids.add(m[1])
  }
  return ids
}

const hasId = (html, id) => new RegExp(`\\bid="${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`).test(html)

/* ---------------- CSS ---------------- */

function splitSelectors(sel) {
  const out = []
  let depth = 0
  let buf = ''
  for (const ch of sel) {
    if (ch === '(' || ch === '[') depth++
    else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1)
    if (ch === ',' && depth === 0) {
      out.push(buf)
      buf = ''
    } else buf += ch
  }
  if (buf.trim()) out.push(buf)
  return out.map((s) => s.trim()).filter(Boolean)
}

function scopeSelector(raw) {
  const s = raw.trim()
  if (!s) return s
  if (s === ':root' || s === 'html' || s === 'body') return SCOPE
  const rootWith = /^(:root|html|body)((?:\[[^\]]*\]|\.[\w-]+)*)$/.exec(s)
  if (rootWith) return SCOPE + rootWith[2]
  if (/^(:root|html|body)\s+/.test(s)) return s.replace(/^(:root|html|body)/, SCOPE)
  if (s === '*') return SCOPE + ' *'
  if (s.startsWith('*::') || s.startsWith('::')) return SCOPE + ' ' + s
  return SCOPE + ' ' + s
}

function scopeCss(css) {
  let out = ''
  let i = 0
  const n = css.length
  while (i < n) {
    // skip pure whitespace
    while (i < n && /\s/.test(css[i])) {
      out += css[i]
      i++
    }
    if (i >= n) break
    if (css.startsWith('/*', i)) {
      const e = css.indexOf('*/', i + 2)
      const end = e < 0 ? n : e + 2
      out += css.slice(i, end)
      i = end
      continue
    }
    let j = i
    let brace = -1
    while (j < n) {
      if (css.startsWith('/*', j)) {
        const e = css.indexOf('*/', j + 2)
        j = e < 0 ? n : e + 2
        continue
      }
      if (css[j] === '{') {
        brace = j
        break
      }
      if (css[j] === ';') break
      j++
    }
    if (brace === -1) {
      // at-statement (@charset/@import/@namespace) — drop
      if (j < n && css[j] === ';') {
        const stmt = css.slice(i, j + 1).trim()
        if (!/^@(charset|import|namespace)\b/i.test(stmt)) out += stmt
        i = j + 1
        continue
      }
      const tail = css.slice(i).trim()
      if (tail && !/^@(charset|import|namespace)\b/i.test(tail)) out += tail
      break
    }
    const prelude = css.slice(i, brace).trim()
    // find matching closing brace
    let depth = 1
    let k = brace + 1
    while (k < n && depth > 0) {
      if (css.startsWith('/*', k)) {
        const e = css.indexOf('*/', k + 2)
        k = e < 0 ? n : e + 2
        continue
      }
      if (css[k] === '{') depth++
      else if (css[k] === '}') depth--
      k++
    }
    const inner = css.slice(brace + 1, k - 1)
    if (prelude.startsWith('@')) {
      const at = (/^@([\w-]+)/.exec(prelude) || [])[1] || ''
      const atLower = at.toLowerCase()
      if (['media', 'supports', 'layer', 'container', 'document'].includes(atLower)) {
        out += prelude + '{\n' + scopeCss(inner) + '\n}\n'
      } else {
        // @keyframes / @font-face / @page etc. — keep verbatim
        out += prelude + '{' + inner + '}\n'
      }
    } else {
      const scoped = splitSelectors(prelude).map(scopeSelector).join(', ')
      out += scoped + '{' + inner + '}\n'
    }
    i = k
  }
  return out
}

/* ---------------- JS ---------------- */

function transformScript(script, { id }) {
  let js = script.trim()
  let strippedIife = false
  const open = /^\(\s*function\s*\(\s*\)\s*\{\s*/
  const close = /\}\s*\)\s*\(\s*\)\s*;?\s*$/
  if (open.test(js) && close.test(js)) {
    js = js.replace(open, '').replace(close, '')
    strippedIife = true
  }
  const beforeQuery = js
  js = js.replace(/\(\s*r\s*\|\|\s*document\s*\)/g, '(r||root)')
  const scopedQueries = js !== beforeQuery
  const beforeRoot = js
  js = js.replace(/var\s+root\s*=\s*document\.documentElement\s*;/, 'var root=container;')
  const scopedRoot = js !== beforeRoot

  const header = `/* AUTO-GENERATED by scripts/ingest.mjs from 第${id}讲-交互版.html — 请勿手改 */
export function mountLab(container) {
  if (!container) return function () {};
  var __ls = [];
  var __wa = window.addEventListener, __da = document.addEventListener;
  window.addEventListener = function (t, f, o) { __ls.push([window, t, f, o]); return __wa.call(window, t, f, o); };
  document.addEventListener = function (t, f, o) { __ls.push([document, t, f, o]); return __da.call(document, t, f, o); };
  try {
`
  const footer = `
  } finally {
    window.addEventListener = __wa;
    document.addEventListener = __da;
  }
  container.__labRefresh = function () {
    try { if (typeof redrawAll === 'function') redrawAll(); } catch (e) {}
  };
  return function cleanup() {
    for (var __i = 0; __i < __ls.length; __i++) {
      var __l = __ls[__i];
      try { __l[0].removeEventListener(__l[1], __l[2], __l[3]); } catch (e) {}
    }
    __ls.length = 0;
    try { delete container.__labRefresh; } catch (e) { container.__labRefresh = undefined; }
  };
}
`
  return { js: header + js + footer, strippedIife, scopedQueries, scopedRoot }
}

/* ---------------- main ---------------- */

export function buildLabEmbed(sourceHtml, { id = '000' } = {}) {
  const warnings = []
  const { styles, body, scripts, hasExternalScript } = extractParts(sourceHtml)
  if (hasExternalScript) warnings.push('交互版含外部 <script src>，内联后不会加载')
  if (styles.trim() === '') warnings.push('交互版没有 <style>，内联后样式可能缺失')

  const blocks = splitTopLevelBlocks(body).map(classifyBlock)
  const sections = blocks.filter((b) => b.name === 'section')
  const interactiveSections = sections.filter((b) => b.interactive)
  const script = scripts.join('\n')
  const refIds = collectReferencedIds(script)

  const SHIMS = [
    '<div class="progress" aria-hidden="true"><i id="prog"></i></div>',
    '<button id="themeBtn" class="theme" type="button" hidden tabindex="-1" aria-hidden="true"></button>',
  ]
  const shimHtml = SHIMS.join('')

  let mode = interactiveSections.length ? 'interactive' : 'all'
  let kept = mode === 'interactive' ? interactiveSections : sections
  let missing = [...refIds].filter((rid) => !hasId(kept.map((s) => s.html).join('\n') + shimHtml, rid))
  if (missing.length && mode === 'interactive') {
    warnings.push(`交互模块缺少脚本引用的元素（${missing.join(', ')}），已退回整页 section 内联`)
    mode = 'all'
    kept = sections
    missing = [...refIds].filter((rid) => !hasId(kept.map((s) => s.html).join('\n') + shimHtml, rid))
  }

  let html = kept
    .map((s, idx) => {
      // 重新编号交互模块的角标（01 · …、02 · …），让合并后的序号连续
      return s.html.replace(/(<span class="sno">)\s*\d+\s*·\s*/, (_, p) => p + String(idx + 1).padStart(2, '0') + ' · ')
    })
    .join('\n')

  // 脚本仍引用了不存在的元素时，补隐藏占位避免初始化直接抛错（并给出警告，提醒检查交互版结构）
  const stubIds = missing.filter((rid) => !hasId(SHIMS[0] + SHIMS[1], rid))
  if (stubIds.length) {
    warnings.push(`脚本引用的 ${stubIds.join(', ')} 不存在，已补隐藏占位（相关交互会失效）`)
    html = stubIds.map((rid) => `<span id="${rid}" hidden></span>`).join('') + '\n' + html
  }

  html = SHIMS.join('\n') + '\n' + html

  const scoped = scopeCss(styles)
  const embedCss = `
/* ===== 内联嵌入后的容器适配（由 scripts/ingest.mjs 追加） ===== */
#lab-embed{padding:2px 0 6px;background:transparent}
#lab-embed .progress{display:none!important}
#lab-embed [hidden]{display:none!important}
#lab-embed .sec{padding:46px 0 42px}
#lab-embed .sec:last-of-type{border-bottom:0;padding-bottom:18px}
#lab-embed .shead{margin-bottom:22px}
#lab-embed .wrap{padding:0 28px}
@media (max-width:640px){#lab-embed .wrap{padding:0 16px}#lab-embed .sec{padding:34px 0 32px}}
`
  const css = scoped + embedCss

  const t = script.trim() ? transformScript(script, { id }) : null
  const js = t ? t.js : null
  if (t && !t.scopedQueries) warnings.push('脚本里没有 $(selector, r) 风格查询，DOM 查询仍走 document（依赖页面内 id 唯一）')
  if (t && !t.scopedRoot) warnings.push('脚本里没有 var root=document.documentElement，root 仍指向 <html>（主题/颜色读取可能异常）')

  return {
    html,
    css,
    js,
    meta: {
      mode,
      keptSections: kept.map((s) => s.id || '(no-id)'),
      droppedSections: sections.filter((s) => !kept.includes(s)).map((s) => s.id || '(no-id)'),
      referencedIds: [...refIds],
      missingIds: missing,
      warnings,
    },
  }
}
