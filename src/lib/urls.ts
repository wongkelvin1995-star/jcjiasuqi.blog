import { getCollection } from 'astro:content';
import { brands, reports, BRAND_SOURCE } from './data';

/** 全部允许索引的规范 URL（Sitemap 与 IndexNow 共用） */
export async function indexableUrls(): Promise<{ path: string; lastmod: string }[]> {
  const LAUNCH = '2026-12-08';
  const articles = await getCollection('articles');
  const knowledge = await getCollection('knowledge');
  const staticPaths = [
    '/', '/recommend/', '/ranking/', '/compare/', '/pricing/', '/budget/', '/stability/', '/traffic/', '/brands/', '/knowledge/',
    '/speedtest/', '/articles/', '/tools/', '/faq/', '/methodology/', '/author/anan/', '/about/', '/disclosure/', '/corrections/', '/privacy/', '/contact/',
  ];
  const latestArticle = articles.map((a) => a.data.updated).sort().pop() ?? LAUNCH;
  const pick = (p: string) => (['/', '/articles/', '/author/anan/'].includes(p) ? [latestArticle, BRAND_SOURCE.updated].sort().pop()! : ['/brands/', '/pricing/', '/compare/', '/recommend/', '/ranking/', '/budget/', '/traffic/'].includes(p) ? BRAND_SOURCE.updated : LAUNCH);
  return [
    ...staticPaths.map((p) => ({ path: p, lastmod: pick(p) })),
    ...brands.map((b) => ({ path: `/brands/${b.slug}/`, lastmod: BRAND_SOURCE.updated })),
    ...articles.map((a) => ({ path: `/articles/${a.id}/`, lastmod: a.data.updated })),
    ...knowledge.map((k) => ({ path: k.data.permalink, lastmod: k.data.updated })),
    ...reports.map((r) => ({ path: `/speedtest/${r.slug}/`, lastmod: LAUNCH })),
  ];
}
