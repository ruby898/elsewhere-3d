---
slugKey: demo-add-works
locale: zh
series: product
subSeries: 作品展示
title: 如何添加你的独立作品与手机截图
summary: 从产品数据、SVG 或 WebP 截图到 3D 梯田与详情页，一次完成作品接入。
date: '2026-12-01'
readTime: 6 分钟
tags: [作品图鉴, 内容集合, 图片优化]
bookColor: '#205ea6'
draft: false
---

Elsewhere 的作品数据同时驱动 3D 世界里的梯田、作品弹窗、`/products/` 列表页和作品详情页。添加作品时，只要维护一份 JSON 数据，并在 `worldData.ts` 中提供对应的轻量镜像，就能让所有入口保持一致。

## 1. 复制一个演示数据文件

在 `src/content/products/` 复制 `demo-01.json`，把文件名和 `id` 一起改为新的唯一标识。`code` 是界面上的短编号，`plotIndex` 决定作品落在哪块梯田上。

必填字段包括双语名称、简介、技术栈、亮点、版本记录和主题色。`type` 可选 `miniprogram`、`app` 或 `web`；`status` 可选 `launched`、`incubating` 或 `archived`。构建时，Astro 会按 Zod schema 检查这些字段。

## 2. 准备竖屏预览图

每个作品建立独立目录：

```text
public/images/products/your-product/
├── 01-home.webp
└── 02-detail.webp
```

建议使用 9:19.5 左右的竖屏比例，宽度控制在 720–1080 像素。先保留原图，再运行：

```bash
python3 scripts/optimize-images.py public/images/products/your-product
```

脚本会生成适合静态站点的 WebP 文件。提交前打开作品详情页，确认轮播中没有拉伸、裁切或 404。

## 3. 同步 3D 世界数据

在 `src/data/worldData.ts` 的 `PRODUCTS` 数组加入同一件作品。`id`、`code`、`plotIndex`、截图路径和关联文章 slug 必须与 JSON 一致。这个镜像专门供 React Three Fiber 场景在客户端快速读取。

如果作品超过现有梯田数量，可以先复用 `plotIndex`，再根据需要扩展 `VillageFields.tsx` 的地块布局。

## 4. 验证所有入口

运行 `pnpm check` 和 `pnpm build` 后，至少检查以下入口：

- 3D 良田是否出现作品标记；
- 作品弹窗是否能打开，三列布局是否正常；
- `/products/` 是否显示新卡片；
- `/products/your-product/` 是否能访问；
- 所有截图请求是否返回 200。

这样添加的作品既是内容，也是 3D 世界里一块真正可抵达的地标。
