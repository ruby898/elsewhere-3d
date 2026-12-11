import type { APIRoute } from 'astro';
import { resolveSite } from '../lib/seo';

export const GET: APIRoute = ({ site }) => {
  const base = resolveSite(site);
  const sitemap = new URL('/sitemap.xml', base).toString();

  const body = `User-agent: *
Allow: /

Sitemap: ${sitemap}
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
