import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '日期格式应为 YYYY-MM-DD');

const articles = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string().min(8),
    seoTitle: z.string().min(8),
    description: z.string().min(40).max(200),
    excerpt: z.string().min(60).max(260),
    number: z.number().int().min(1).max(99),
    group: z.enum(['核心知识', '技术百科', '品牌选择', '价格研究', '测速研究']),
    keywords: z.array(z.string()).min(1),
    published: isoDate,
    updated: isoDate,
    related: z.array(z.string()).default([]),
  }),
});

const knowledge = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/knowledge' }),
  schema: z.object({
    title: z.string().min(8),
    seoTitle: z.string().min(8),
    description: z.string().min(40).max(200),
    excerpt: z.string().min(40).max(260),
    permalink: z.string().regex(/^\/[a-z0-9\-/]+\/$/),
    category: z.number().int().min(1).max(8),
    order: z.number().int().default(1),
    keywords: z.array(z.string()).min(1),
    published: isoDate,
    updated: isoDate,
  }),
});

const speedtests = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/speedtests' }),
  schema: z.object({
    report: z.string(),
    description: z.string().min(40).max(200),
    excerpt: z.string().min(40).max(260),
  }),
});

export const collections = { articles, knowledge, speedtests };
