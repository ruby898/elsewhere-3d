import type { APIRoute } from 'astro';
import { getAllArticles } from '../lib/content';
import { absoluteUrl, escapeXml, resolveSite, toRfc822 } from '../lib/seo';
import { SITE_CONFIG } from '../config/site';

export const GET: APIRoute = async ({ site }) => {
  const base = resolveSite(site);
  const articles = await getAllArticles();

  const latest = articles[0]?.data.date;
  const lastBuildDate = toRfc822(latest ?? new Date().toISOString().slice(0, 10));

  const items = articles
    .map((entry) => {
      const link = absoluteUrl(`/posts/${entry.data.slugKey}/`, base);
      const categories = entry.data.tags
        .map((tag) => `      <category>${escapeXml(tag)}</category>`)
        .join('\n');
      return `    <item>
      <title>${escapeXml(entry.data.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(entry.data.summary)}</description>
      <pubDate>${toRfc822(entry.data.date)}</pubDate>
${categories}
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_CONFIG.title)}</title>
    <link>${escapeXml(absoluteUrl('/', base))}</link>
    <description>${escapeXml(
      SITE_CONFIG.description.zh,
    )}</description>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${escapeXml(absoluteUrl('/rss.xml', base))}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
