import { defineConfig } from 'vitepress'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const catalogPath = path.join(here, 'data/catalog.json')
const catalog = fs.existsSync(catalogPath)
  ? JSON.parse(fs.readFileSync(catalogPath, 'utf8'))
  : { sidebar: { '/': [] } }

const BASE = process.env.SITE_BASE ?? '/recentdevelop/'
const SITE = (process.env.SITE_URL ?? 'https://zhangxiaobiao.github.io/recentdevelop/').replace(/\/?$/, '/')

// VitePress 本地搜索会把 miniSearch.options 里的函数 toString 后序列化到客户端、
// 用 new Function 重新执行：闭包变量会丢失（曾因此报 "seg is not defined" 导致搜索无反应）。
// 所以 tokenize 必须自包含：在函数体内部创建 Intl.Segmenter，不引用外部变量。
const tokenize = (text: string) => {
  const seg = new Intl.Segmenter('zh', { granularity: 'word' })
  return [...seg.segment(String(text).toLowerCase())]
    .filter((s) => s.isWordLike)
    .map((s) => s.segment)
}

export default defineConfig({
  lang: 'zh-CN',
  title: '认知拓展',
  description: '按维果茨基最近发展区每日更新的认知拓展讲义与交互实验室',
  base: BASE,
  srcExclude: ['README.md'],
  cleanUrls: true,
  lastUpdated: false,
  sitemap: { hostname: SITE },
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${BASE}favicon.svg` }],
    ['link', { rel: 'alternate', type: 'application/rss+xml', title: '认知拓展 RSS', href: `${BASE}feed.xml` }],
    ['meta', { name: 'theme-color', content: '#2D8C70' }],
  ],
  themeConfig: {
    siteTitle: '认知拓展',
    nav: [
      { text: '首页', link: '/', activeMatch: '^/$' },
      { text: '讲次库', link: '/lectures/', activeMatch: '^/lectures' },
      { text: '学习路径', link: '/tracks/', activeMatch: '^/tracks' },
      { text: '学习日志', link: '/progress', activeMatch: '^/progress' },
      { text: '标签', link: '/tags', activeMatch: '^/tags' },
    ],
    socialLinks: [
      { icon: 'github', link: 'https://github.com/zhangxiaobiao/recentdevelop' },
    ],
    sidebar: catalog.sidebar,
    outline: { level: [2, 3], label: '本页目录' },
    search: {
      provider: 'local',
      options: {
        miniSearch: { options: { tokenize } },
      },
    },
    docFooter: { prev: '上一讲', next: '下一讲' },
    darkModeSwitchLabel: '深浅色',
    lightModeSwitchTitle: '切到浅色',
    darkModeSwitchTitle: '切到深色',
    returnToTopLabel: '回到顶部',
    sidebarMenuLabel: '目录',
    notFound: {
      title: '这个地址不在目录树里',
      quote: '可能讲次还没上线，或链接写错了。回首页，或从左栏重新找。',
      linkLabel: '回到首页',
      linkText: '回到首页',
    },
  },
})
