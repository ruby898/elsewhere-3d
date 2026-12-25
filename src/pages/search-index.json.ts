import type { APIRoute } from 'astro';
import { SITE_CONFIG } from '../config/site';
import {
  articleHref,
  getArticlesByLocale,
  getProducts,
  productHref,
  seriesTitle,
} from '../lib/content';

export interface CommandItem {
  group: string;
  code?: string;
  title: string;
  subtitle?: string;
  href?: string;
  reload?: boolean;
  copyText?: string;
  action?: 'toggle-theme';
  keywords: string;
}

export const GET: APIRoute = async () => {
  const locale = 'zh' as const;
  const [allProducts, allArticles] = await Promise.all([
    getProducts(),
    getArticlesByLocale(locale),
  ]);

  const items: CommandItem[] = [
    ...allProducts.map((product) => ({
      group: '作品图鉴',
      code: product.data.code,
      title: product.data.name[locale],
      subtitle: product.data.tagline[locale],
      href: productHref(locale, product.id),
      keywords: [
        product.data.code,
        product.data.name.zh,
        product.data.name.en,
        product.data.tagline[locale],
        ...product.data.techStack,
      ]
        .join(' ')
        .toLowerCase(),
    })),
    ...allArticles.map((article, index) => ({
      group: '全部文章',
      code: String(index + 1).padStart(2, '0'),
      title: article.data.title,
      subtitle: seriesTitle(article.data.series, locale),
      href: articleHref(locale, article.data.slugKey),
      keywords: [
        article.data.title,
        article.data.summary,
        seriesTitle(article.data.series, locale),
        ...article.data.tags,
      ]
        .join(' ')
        .toLowerCase(),
    })),
    {
      group: '快捷操作',
      title: '进入 3D 桃花源',
      subtitle: '回到可漫步的 3D 空间',
      href: '/',
      reload: true,
      keywords: '3d village home 桃花源 首页',
    },
    {
      group: '快捷操作',
      title: '复制微信号',
      subtitle: SITE_CONFIG.contacts.wechat.label,
      copyText: SITE_CONFIG.contacts.wechat.label,
      keywords: `wechat 微信 ${SITE_CONFIG.contacts.wechat.label} 联系`,
    },
    {
      group: '快捷操作',
      title: '复制社交账号',
      subtitle: SITE_CONFIG.contacts.social.label,
      copyText: SITE_CONFIG.contacts.social.label,
      keywords: `social profile ${SITE_CONFIG.contacts.social.label} 联系`,
    },
    {
      group: '快捷操作',
      title: '复制邮箱地址',
      subtitle: SITE_CONFIG.contacts.email.label,
      copyText: SITE_CONFIG.contacts.email.label,
      keywords: `email mail 邮箱 ${SITE_CONFIG.contacts.email.label}`,
    },
    {
      group: '快捷操作',
      title: '切换浅色 / 石墨暗色',
      subtitle: '素白画廊 · 石墨炭黑',
      action: 'toggle-theme',
      keywords: 'theme dark light 主题 浅色 暗色',
    },
  ];

  return new Response(JSON.stringify(items), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
