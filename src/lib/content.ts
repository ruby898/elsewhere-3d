import { getCollection, type CollectionEntry } from 'astro:content';
import { SERIES_LIST, SUB_SERIES_ORDER, type SeriesConfig } from '../data/worldData';
import type { SeoLocale } from './seo';
import { postPath, productPath } from './seo';

export type Locale = SeoLocale;
export type ArticleEntry = CollectionEntry<'articles'>;
export type ProductEntry = CollectionEntry<'products'>;
export type ArticleSeries = ArticleEntry['data']['series'];

export const LOCALES: Locale[] = ['zh'];

export const SERIES_ORDER: ArticleSeries[] = ['product', 'ai', 'self-media'];

export function isLocale(value: string | undefined): value is Locale {
  return value === 'zh' || value === 'en';
}

export function seriesMeta(id: ArticleSeries): SeriesConfig {
  return SERIES_LIST.find((series) => series.id === id) ?? SERIES_LIST[0];
}

export function seriesTitle(id: ArticleSeries, locale: Locale): string {
  return seriesMeta(id).title[locale];
}

export function seriesSubtitle(id: ArticleSeries, locale: Locale): string {
  return seriesMeta(id).subtitle[locale];
}

export function seriesLocation(id: ArticleSeries, locale: Locale): string {
  return seriesMeta(id).locationLabel[locale];
}

export function articleHref(locale: Locale, slugKey: string): string {
  return postPath(locale, slugKey);
}

export function productHref(locale: Locale, id: string): string {
  return productPath(locale, id);
}

export function compareByDateDesc(a: ArticleEntry, b: ArticleEntry): number {
  const byDate = b.data.date.localeCompare(a.data.date);
  if (byDate !== 0) return byDate;
  return a.data.slugKey.localeCompare(b.data.slugKey);
}

/** Every published, non-draft article across both locales. */
export async function getAllArticles(): Promise<ArticleEntry[]> {
  const entries = await getCollection('articles', ({ data }) => data.draft !== true);
  return entries.sort(compareByDateDesc);
}

export async function getArticlesByLocale(locale: Locale): Promise<ArticleEntry[]> {
  const entries = await getAllArticles();
  return entries.filter((entry) => entry.data.locale === locale);
}

export async function getArticle(locale: Locale, slugKey: string): Promise<ArticleEntry | undefined> {
  const entries = await getArticlesByLocale(locale);
  return entries.find((entry) => entry.data.slugKey === slugKey);
}

/** The exact same article in the other language, if it has been translated. */
export async function getCounterpart(
  locale: Locale,
  slugKey: string,
): Promise<ArticleEntry | undefined> {
  const other: Locale = locale === 'zh' ? 'en' : 'zh';
  return getArticle(other, slugKey);
}

export interface SubSeriesBucket {
  name: string;
  count: number;
}

export interface SeriesGroup {
  id: ArticleSeries;
  meta: SeriesConfig;
  articles: ArticleEntry[];
  subSeries: SubSeriesBucket[];
  hasUncategorized: boolean;
}

export function sortSubSeriesNames(seriesId: ArticleSeries, names: Iterable<string>): string[] {
  const preferred = SUB_SERIES_ORDER[seriesId] ?? [];
  const unique = Array.from(new Set(names));
  return unique.sort((a, b) => {
    const ia = preferred.indexOf(a);
    const ib = preferred.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b, 'zh-CN');
  });
}

export async function getArticlesGroupedBySeries(locale: Locale): Promise<SeriesGroup[]> {
  const articles = await getArticlesByLocale(locale);
  return SERIES_ORDER.map((id) => {
    const groupArticles = articles.filter((entry) => entry.data.series === id);
    const counts = new Map<string, number>();
    let hasUncategorized = false;
    for (const entry of groupArticles) {
      const sub = entry.data.subSeries?.trim();
      if (sub) {
        counts.set(sub, (counts.get(sub) ?? 0) + 1);
      } else {
        hasUncategorized = true;
      }
    }
    const subSeries = sortSubSeriesNames(id, counts.keys()).map((name) => ({
      name,
      count: counts.get(name) ?? 0,
    }));
    return {
      id,
      meta: seriesMeta(id),
      articles: groupArticles,
      subSeries,
      hasUncategorized,
    };
  }).filter((group) => group.articles.length > 0);
}

export async function getRelatedArticles(
  current: ArticleEntry,
  limit = 3,
): Promise<ArticleEntry[]> {
  const entries = await getArticlesByLocale(current.data.locale);
  return entries
    .filter((entry) => entry.data.series === current.data.series && entry.id !== current.id)
    .slice(0, limit);
}

export async function getProducts(): Promise<ProductEntry[]> {
  const entries = await getCollection('products');
  return entries.sort((a, b) => {
    const byPlot = a.data.plotIndex - b.data.plotIndex;
    if (byPlot !== 0) return byPlot;
    return a.data.code.localeCompare(b.data.code);
  });
}

export async function getProduct(id: string): Promise<ProductEntry | undefined> {
  const entries = await getProducts();
  return entries.find((entry) => entry.id === id);
}

export function formatDate(date: string, locale: Locale): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'zh-CN', {
    year: 'numeric',
    month: locale === 'en' ? 'short' : 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

export function articleCountLabel(count: number, locale: Locale): string {
  return locale === 'en' ? `${count} essays` : `共 ${count} 篇`;
}
