# 认知拓展 · 每日认知站

基于 VitePress 的静态站点：左侧目录树（专栏 → 年 → 月 → 讲次）+ 右侧讲义，另有一条「学习路径」轴。每讲的交互实验室**内联在讲次页正文之后**（同一页面、无 iframe、无新窗口），深浅色跟随站点。每日内容由本地自动化写入 `../认知拓展/`，`npm run publish` 纳管、构建并推送，GitHub Actions 校验后发布到 GitHub Pages。

- 线上地址：https://zhangxiaobiao.github.io/recentdevelop/
- 内容源（不随站点提交）：默认 `../认知拓展/`，可用 `COGNITION_SOURCE` 覆盖

## 本地命令

```bash
npm install
npm run ingest      # 把 ../认知拓展 的新讲次/实验室/学习日志纳管到 lectures/、.vitepress/theme/labs/、progress.md
npm run dev         # 本地预览（先生成 catalog）
npm run build       # 生成 catalog + 构建到 .vitepress/dist
npm run validate    # catalog schema 校验 + 站内死链检查
npm run publish     # ingest → catalog → 构建预检 → git commit/push（push 后 Actions 自动发布）
```

> 网络环境拦截 `github.com` 的 git 协议时，`publish` 会自动改用 GitHub REST API 推送（`scripts/github-api.mjs`，使用 GCM 已存的凭据）；空仓库会先自动引导再全量推送。推送后本地 `main` 未能 `fetch` 不影响线上，脚本会提示。

## 目录结构

```
lectures/NNN.md              讲义（frontmatter 是唯一事实源，末尾含 <LabEmbed />）git 跟踪
.vitepress/theme/labs/       实验室内联产物（由 ingest 生成，勿手改）     git 跟踪
  lab-NNN.html / .css / .js  仅保留可交互 section，CSS 作用域 #lab-embed，JS 为 mountLab(container)
  index.ts                   注册表：讲次 → { html, mount }
tracks/index.md              学习路径总览（手写薄页）                   git 跟踪
tracks/<slug>.md             单条路径页（构建期派生）                    gitignored
index.md / tags.md           首页 / 标签                               git 跟踪
progress.md                  学习日志（每次 ingest 从源重建）           git 跟踪
.vitepress/data/              catalog.json（构建期派生）                gitignored
scripts/                      ingest / build-catalog / check-links / publish
.github/workflows/            deploy-pages（push 触发）/ content-watchdog（09:45 巡查）
```

## 一讲的 frontmatter 契约

```yaml
---
id: "002"
date: "2026-12-24"
title: "……"
subtitle: "……"
track: "概率与决策"          # 学习路径，缺省「未归类」
tags: ["……", "……"]
difficulty: 3                 # 1–5
summary: "一句话结论"
lab: "002"                    # 无实验填 null
aside: false                  # 讲次页去掉右侧页内目录，让内联实验室可以比正文更宽
---
```

- 生成端（WorkBuddy 08:30 自动化）在 `认知拓展/` 写 `第NNN讲.meta.json`；缺省时 `ingest` 用标题/关键词/学习日志启发式兜底。
- 已生成的 `lectures/NNN.md` 不会被 ingest 覆盖，可手改 frontmatter；`ingest` 只在末尾缺少 `<LabEmbed id="NNN" />` 时补一行。
- 交互版 HTML 只需是「单 `<style>` + `<body>` 内若干 `<section>` + 单个 IIFE `<script>`」；`ingest` 自动识别含 canvas/input/button 的交互 section，把 CSS 加上 `#lab-embed` 作用域、把脚本包成 `mountLab(container)`，并让主题跟随站点深浅色。旧版 `public/labs/` 会被自动清理。

## 日常维护

- 新讲次日 09:00 前尚未上线：看 GitHub Issue（`content-watchdog` 09:45 开）或 Actions `deploy-pages`。
- Pages 开关：仓库 Settings → Pages → Source 选 **GitHub Actions**。
- 自定义域名：在 `public/` 放 `CNAME` 并在仓库 Settings 配置 DNS 与 Enforce HTTPS。
