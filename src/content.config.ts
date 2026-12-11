import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const articles = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/articles' }),
  schema: z.object({
    slugKey: z.string(),
    locale: z.enum(['zh', 'en']).default('zh'),
    series: z.enum(['product', 'ai', 'self-media']),
    subSeries: z.string().optional(),
    title: z.string(),
    summary: z.string(),
    date: z.string(),
    readTime: z.string(),
    tags: z.array(z.string()).default([]),
    bookColor: z.string().default('#24837b'),
    draft: z.boolean().default(false),
  }),
});

const products = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/products' }),
  schema: z.object({
    id: z.string(),
    code: z.string(),
    type: z.enum(['miniprogram', 'app', 'web']),
    status: z.enum(['launched', 'incubating', 'archived']),
    plotIndex: z.number().int().min(0),
    name: z.object({ zh: z.string(), en: z.string() }),
    tagline: z.object({ zh: z.string(), en: z.string() }),
    description: z.object({ zh: z.string(), en: z.string() }),
    techStack: z.array(z.string()),
    highlights: z.array(z.object({ zh: z.string(), en: z.string() })),
    timeline: z.array(
      z.object({
        version: z.string(),
        note: z.object({ zh: z.string(), en: z.string() }),
      }),
    ),
    relatedArticleSlug: z.string().optional(),
    screenshots: z.array(z.string()).optional(),
    accentColor: z.string(),
  }),
});

export const collections = { articles, products };
