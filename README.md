# Elsewhere 3D

一座可以漫步的 3D 桃花源个人站模板。它把作品、文章与个人介绍放进同一个互动村落，也保留完整的 Astro 静态阅读页面，适合改造成个人主页、独立开发者作品集或创作者知识花园。

**[在线演示 · Live Demo](https://ruby.ertingbuxu.com)**

## 特性

- 可交互的 3D 桃花源：山洞、溪流、桃花、村落、良田、书屋、竹亭、烟囱炊烟、小动物与沉浸式漫游氛围。
- Astro 5 + React 19 + React Three Fiber，兼顾 3D 体验与静态内容站。
- 在单一文件 `src/config/site.ts` 中定制品牌、作者、简介、履历、联系信息与三处内容地标。
- 作品集合同时驱动 3D 梯田、三列作品弹窗、作品列表和详情页。
- Markdown 内容集合、Zod 校验、SEO、RSS、sitemap 与静态构建开箱即用。
- 内置 `scripts/optimize-images.py`，可批量生成适合网页的 WebP 图片。
- 演示内容与 SVG 占位素材不含真实文章、产品截图、头像或二维码。

## 快速开始

需要 Node.js 的当前 LTS 版本和 pnpm。

```bash
pnpm install
pnpm dev
```

发布前运行：

```bash
pnpm check
pnpm build
```

静态输出位于 `dist/`。

## 项目结构

```text
elsewhere-3d/
├── public/
│   ├── audio/                       # 3D 场景音效
│   └── images/                      # 演示头像、二维码与作品预览
├── scripts/
│   └── optimize-images.py           # WebP 图片优化器
└── src/
    ├── components/world/            # React Three Fiber 3D 世界与 HUD
    ├── config/site.ts               # 站点定制入口
    ├── content/articles/zh/         # Markdown 文章
    ├── content/products/            # 作品 JSON
    ├── data/                         # 3D 世界运行时数据
    ├── layouts/                      # 静态阅读页布局
    ├── lib/                          # 内容、SEO 与多语言工具
    └── pages/                        # Astro 路由
```

## 定制指南

1. 编辑 `src/config/site.ts`，替换站点 URL、品牌、作者、头像、简介、四个资料锚点、三个方向、履历、近况和联系方式。
2. 用自己的头像和二维码替换 `public/images/` 中的 SVG，占位路径也可以直接在配置中修改。
3. 在 `src/content/products/` 添加作品 JSON，并在 `src/data/worldData.ts` 的 `PRODUCTS` 中保持对应镜像。
4. 在 `src/content/articles/zh/` 添加 Markdown。frontmatter 必须符合 `src/content.config.ts` 的 schema。
5. 修改 `villageLandmarks` 的标题、简介与颜色；若要改变地标路由，再同步调整相关 3D 组件。
6. 在部署平台设置 `PUBLIC_SITE_URL`，然后执行 `pnpm build`。

图片较大时可以运行：

```bash
python3 scripts/optimize-images.py public/images/products/your-product
```

## English overview

Elsewhere 3D is an open-source, walkable personal-site template inspired by *The Peach Blossom Spring*. It combines an interactive React Three Fiber village with an Astro 5 content site. Customize identity and landmarks in `src/config/site.ts`, add Markdown articles and JSON products, then deploy the generated `dist/` directory to any static host.

## 关于作者

由 **Ruby（Ruby的AI实录）** 开发维护，记录真实用 AI 推进产品、独立开发与自媒体工作流的实践过程。

- **个人主站**：[ruby.ertingbuxu.com](https://ruby.ertingbuxu.com)（完整文章归档与作品集）
- **使用交流**：定制自己的 3D 个人站或部署遇到问题，欢迎扫码加微信交流

<table>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/qr-wechat-oa.png" width="180" alt="公众号：Ruby的AI实录" /><br />
      <sub>公众号：Ruby的AI实录</sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/qr-wechat.png" width="180" alt="个人微信" /><br />
      <sub>个人微信</sub>
    </td>
  </tr>
</table>

## License

[MIT](./LICENSE)
