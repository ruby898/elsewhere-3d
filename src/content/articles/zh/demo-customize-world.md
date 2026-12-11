---
slugKey: demo-customize-world
locale: zh
series: ai
subSeries: 站点定制
title: 5 分钟定制你的 3D 桃花源个人站
summary: 只改 src/config/site.ts，完成品牌、简介、联系方式与三处村落地标的基础定制。
date: '2026-12-02'
readTime: 5 分钟
tags: [站点配置, 3D 世界, Astro]
bookColor: '#24837b'
draft: false
---

模板把最常改的个人信息集中在 `src/config/site.ts`。第一次运行成功后，先改这个文件，再决定是否深入调整场景模型和界面样式。

## 1. 设置站点身份

修改 `url`、`brand`、`author`、`title` 和双语 `description`。部署到真实域名时，也可以通过 `PUBLIC_SITE_URL` 覆盖默认 URL。SEO、RSS、站点地图和 canonical 链接都会读取同一来源。

把 `avatar` 指向 `public/` 下的头像路径。默认的 `avatar-demo.svg` 是可直接替换的占位图，不包含任何真实人物信息。

## 2. 写好关于页

`role` 和 `availability` 会显示在头像旁。`bioLines` 适合放三句简短自我介绍；四个 `anchors` 用来呈现可信的事实数字；三个 `pillars` 用来解释你长期在做什么。

时间线放在 `timeline`，当前动态放在 `nowItems`。保持句子具体，尽量写“正在制作两个原型”，少写“持续探索无限可能”。

## 3. 配置联系方式

`contacts` 集中管理邮箱、社交主页、微信号，以及三个二维码弹窗。演示模板让三个入口共用 `qr-demo.svg`；换成自己的二维码时，可以分别设置不同路径。

公开仓库中不要提交私人二维码、私人邮箱或本机绝对路径。发布前可以运行 README 中的隐私扫描命令。

## 4. 改写村落三处地标

`villageLandmarks` 对应三类内容：田边工坊、溪边书屋和竹林茶亭。每项都可以修改中英文标题、位置标签、简介和强调色。

`id` 与 `zoneId` 参与场景路由，除非同时修改相关组件，否则保留现有值。内容标题和文字则可以完全换成你的主题，例如“摄影项目”“研究日志”和“旅行手记”。

## 5. 预览与构建

```bash
pnpm dev
pnpm check
pnpm build
```

本地预览时，走进三处地标并打开关于页，确认头像、品牌、简介、二维码和系列标题都已更新。最后的静态构建会把页面输出到 `dist/`，可以部署到任意静态托管平台。
