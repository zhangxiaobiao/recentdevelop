---
title: 学习日志
aside: false
---

# 认知拓展系列 · 学习日志

> 用于避免重复推荐、追踪难度调节。每讲完成后在此追加一行。

| 讲次 | 日期 | 主题 | 核心概念 | 交付文件 | 检验题反馈 |
|---|---|---|---|---|---|
| 001 | 2026-12-23 | 试错的价格可以算出来：多臂老虎机、KL 散度与探索的期权价值 | regret、UCB1、Thompson sampling、Lai–Robbins 下界、KL 散度作为"信息—后悔"汇率、Gittins index、非平稳 V_T 与 T^(2/3) 下界、反事实缺失/奖励黑客 | 认知拓展/第001讲-多臂老虎机与探索的代价.md | 待作答 |

## 下一讲预案
- 若第 001 讲检验题答对 ≥ 2：进入「部分反馈下的因果推断 / 上下文 bandit 与延迟反馈」或「Lai–Robbins 下界的证明思路」。
- 若答对 ≤ 1：先补「Beta–Bernoulli 共轭、KL 散度、Hoeffding 不等式」三件零件，再回 UCB1 证明。

## 配套交付
- 2026-12-23：第 001 讲交互版网页 `认知拓展/第001讲-交互版.html`（单文件自包含、零外部依赖，浅/深色主题；含 4 个互动实验：策略实验台+四策略基准、KL 汇率计算器与双图表、Thompson 后验实验室、交互式检验题；所有模拟数字已用 Node 复算并在无头 Chrome 中验证交互）。
- 2026-12-23：每日认知站上线 `https://zhangxiaobiao.github.io/recentdevelop/`（VitePress + GitHub Pages；左目录树/讲次页/交互实验室/学习路径/标签/学习日志；每日 `npm run publish` 自动推送，Actions 自动发布；09:45 巡查兜底）。站点源码在 `site/`。
- 2026-12-23：站点改动——交互实验室不再用 iframe /「全屏打开」，改为讲次页内联（`site/scripts/lab-embed.mjs` 转换，CSS→作用域 CSS、IIFE→`mountLab(container)`、主题跟随站点；保留交互模块 01 实验一 / 02 汇率 / 03 实验二 / 04 检验；无头 Chrome 实测交互与 SPA 往返正常）。
