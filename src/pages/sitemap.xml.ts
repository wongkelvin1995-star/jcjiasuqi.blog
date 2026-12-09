import type { APIRoute } from 'astro';
import { indexableUrls } from '../lib/urls';
import { abs } from '../lib/site';

export const GET: APIRoute = async () => {
  const urls = await indexableUrls();
  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `  <url><loc>${abs(u.path)}</loc><lastmod>${u.lastmod}</lastmod></url>`).join('\n') +
    '\n</urlset>\n';
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
