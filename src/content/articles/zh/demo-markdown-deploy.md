---
slugKey: demo-markdown-deploy
locale: zh
series: self-media
subSeries: 写作与部署
title: Markdown 写作规范与静态部署指南
summary: 用稳定的 frontmatter、清晰的内容结构和可重复构建流程发布静态文章站。
date: '2026-12-03'
readTime: 7 分钟
tags: [Markdown, 静态部署, 内容规范]
bookColor: '#d14d41'
draft: false
---

这个模板使用 Astro Content Collections 管理文章。每篇 Markdown 都先经过 schema 校验，再生成列表页、详情页、RSS 和站点地图，因此写作文件本身就是最重要的数据源。

## Frontmatter 保持稳定

每篇文章必须提供 `slugKey`、`locale`、`series`、`title`、`summary`、`date` 和 `readTime`。`series` 只能是 `product`、`ai` 或 `self-media`，这样文章才会出现在正确的 3D 地标中。

日期使用 `YYYY-MM-DD`，slug 只用小写英文、数字和连字符。摘要用一到两句话说明读者能得到什么，不要重复标题。

## 正文按任务组织

一篇实用文章可以按“背景—步骤—验证—边界”展开。一级标题由页面模板生成，正文从二级标题开始。代码块标注语言，命令只展示必要参数，并说明它会修改什么。

图片放在 `public/images/posts/<slug>/`，Markdown 中使用从站点根目录开始的路径：

```md
![界面说明](/images/posts/example/step-01.webp)
```

图片要有能传达信息的替代文本。装饰图可以省略，但不要用文件名代替说明。

## 发布前检查

```bash
pnpm check
pnpm build
```

`pnpm check` 校验 Astro、TypeScript 与内容 schema；`pnpm build` 生成完整静态站点。两条命令都通过后，再用本地静态服务器检查文章链接、图片和移动端排版。

## 部署到静态平台

大多数平台只需要三个设置：

- 安装命令：`pnpm install`；
- 构建命令：`pnpm build`；
- 输出目录：`dist`。

在平台环境变量中把 `PUBLIC_SITE_URL` 设为正式域名。这个值会影响 canonical、Open Graph、RSS 和 sitemap，不能长期保留示例地址。

如果部署平台支持 Node 版本锁定，选择当前 Astro 版本支持的 LTS 版本。每次升级依赖后重新运行检查与构建，不要把本地成功直接当成线上可用的证明。

## 最小发布原则

静态站的优势是结构简单：内容、源码和构建结果之间关系清晰。保持每次提交范围小、链接可验证、图片可追踪，长期维护会比一次性堆满功能更轻松。
