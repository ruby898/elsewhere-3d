import { SITE_CONFIG } from '../config/site';

/**
 * Shared SEO helpers: canonical URLs, locale paths, JSON-LD builders and
 * small XML utilities used by the sitemap / RSS endpoints.
 *
 * Everything here is build-time safe, so it can be imported from layouts,
 * pages and static endpoints alike.
 */

export type SeoLocale = 'zh' | 'en';

export type Alternates = { zh?: string; en?: string };

export const FALLBACK_SITE_URL = SITE_CONFIG.url;
export const SITE_NAME = SITE_CONFIG.brand;
export const SITE_TITLE = SITE_CONFIG.title;
export const AUTHOR_NAME = SITE_CONFIG.author;
export const DEFAULT_LOCALE: SeoLocale = 'zh';
export const DEFAULT_OG_IMAGE = SITE_CONFIG.avatar;

export const DEFAULT_DESCRIPTION = SITE_CONFIG.description.zh;

/** Resolve the configured site URL, falling back to the documented default. */
export function resolveSite(site?: URL): URL {
  if (site) return site;
  const configured = import.meta.env.PUBLIC_SITE_URL;
  return new URL(configured && configured.length > 0 ? configured : FALLBACK_SITE_URL);
}

/** Turn any site-relative path into an absolute URL. */
export function absoluteUrl(path: string, site?: URL): string {
  return new URL(path, resolveSite(site)).toString();
}

/** Normalise a pathname so canonical URLs always agree on the trailing slash. */
export function canonicalPath(pathname: string): string {
  if (!pathname.startsWith('/')) return `/${pathname}`;
  return pathname;
}

export function localePath(_locale: SeoLocale, path: string): string {
  return canonicalPath(path);
}

export function postsIndexPath(_locale?: SeoLocale): string {
  return '/posts/';
}

export function postPath(_locale: SeoLocale, slugKey: string): string {
  return `/posts/${slugKey}/`;
}

export function productsIndexPath(_locale?: SeoLocale): string {
  return '/products/';
}

export function productPath(_locale: SeoLocale, id: string): string {
  return `/products/${id}/`;
}

export function aboutPath(_locale?: SeoLocale): string {
  return '/about/';
}

/** Single-language Chinese alternate descriptor (kept for compatibility). */
export function bilingualAlternates(zh: string, _en?: string): Alternates {
  return { zh };
}

export function jsonLdScript(payload: Record<string, unknown> | Record<string, unknown>[]): string {
  return JSON.stringify(payload).replace(/</g, '\\u003c');
}

export function breadcrumbJsonLd(
  items: { name: string; path: string }[],
  site?: URL,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path, site),
    })),
  };
}

export interface BlogPostingInput {
  title: string;
  description: string;
  date: string;
  url: string;
  locale: SeoLocale;
  author?: string;
  tags?: string[];
  section?: string;
}

export function blogPostingJsonLd(input: BlogPostingInput, site?: URL): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: input.title,
    description: input.description,
    datePublished: input.date,
    dateModified: input.date,
    inLanguage: input.locale === 'en' ? 'en' : 'zh-CN',
    author: {
      '@type': 'Person',
      name: input.author ?? AUTHOR_NAME,
      url: absoluteUrl('/', site),
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: absoluteUrl('/', site),
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': absoluteUrl(input.url, site),
    },
    url: absoluteUrl(input.url, site),
    keywords: input.tags?.join(', '),
    articleSection: input.section,
  };
}

export interface SoftwareApplicationInput {
  name: string;
  description: string;
  url: string;
  locale: SeoLocale;
  category?: string;
  operatingSystem?: string;
  status?: string;
}

export function softwareApplicationJsonLd(
  input: SoftwareApplicationInput,
  site?: URL,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: input.name,
    description: input.description,
    url: absoluteUrl(input.url, site),
    inLanguage: input.locale === 'en' ? 'en' : 'zh-CN',
    applicationCategory: input.category ?? 'ProductivityApplication',
    operatingSystem: input.operatingSystem ?? 'WeChat Mini-Program',
    author: {
      '@type': 'Person',
      name: AUTHOR_NAME,
    },
    ...(input.status ? { creativeWorkStatus: input.status } : {}),
  };
}

export function personJsonLd(site?: URL): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: AUTHOR_NAME,
    alternateName: SITE_CONFIG.brand,
    description: SITE_CONFIG.bio.en,
    url: absoluteUrl('/', site),
    knowsAbout: [
      'WeChat Mini-Programs',
      'TypeScript',
      'Astro',
      'React',
      'Three.js',
      'AI Agent Orchestration',
      'Content Systems',
    ],
    sameAs: [SITE_CONFIG.contacts.github.href].filter(Boolean),
  };
}

export function websiteJsonLd(locale: SeoLocale, site?: URL): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_TITLE,
    alternateName: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    url: absoluteUrl('/', site),
    inLanguage: locale === 'en' ? 'en' : 'zh-CN',
  };
}

/** Escape text for XML text nodes and attributes. */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function toRfc822(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? new Date().toUTCString() : parsed.toUTCString();
}
