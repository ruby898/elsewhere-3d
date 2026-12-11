import type { APIRoute } from 'astro';
import { getAllArticles, getProducts } from '../lib/content';
import {
  absoluteUrl,
  escapeXml,
  postPath,
  postsIndexPath,
  productPath,
  productsIndexPath,
  aboutPath,
  resolveSite,
} from '../lib/seo';

interface SitemapUrl {
  path: string;
  lastmod?: string;
}

function renderUrl(entry: SitemapUrl, site: URL): string {
  const lines = [`    <loc>${escapeXml(absoluteUrl(entry.path, site))}</loc>`];
  if (entry.lastmod) lines.push(`    <lastmod>${entry.lastmod}</lastmod>`);
  return `  <url>\n${lines.join('\n')}\n  </url>`;
}

export const GET: APIRoute = async ({ site }) => {
  const base = resolveSite(site);
  const [articles, products] = await Promise.all([getAllArticles(), getProducts()]);

  const urls: SitemapUrl[] = [
    { path: '/' },
    { path: postsIndexPath('zh') },
    { path: productsIndexPath('zh') },
    { path: aboutPath('zh') },
  ];

  for (const article of articles) {
    urls.push({
      path: postPath('zh', article.data.slugKey),
      lastmod: article.data.date,
    });
  }

  for (const product of products) {
    urls.push({
      path: productPath('zh', product.id),
    });
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((entry) => renderUrl(entry, base)).join('\n')}
</urlset>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
