#!/usr/bin/env node
/**
 * 构建产物 SEO 检查（dist/）：
 * Title/Description 缺失或重复、H1 数量、Canonical、意外 noindex、Sitemap 与页面一致性、
 * robots.txt、图片 Alt、JSON-LD 可解析且无 Review/AggregateRating、推广链接 rel、lang、主要正文可抓取。
 * 输出 docs/seo-report.json；存在错误时退出码 1。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SITE = 'https://jcjiasuqi.blog';
const NOINDEX_OK = new Set(['/404/', '/search/', '/404.html']);
const errors = [];
const warns = [];

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'pagefind' ? [] : walk(path.join(d, e.name))) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []));
const files = walk(DIST);
const urlOf = (f) => {
  const rel = path.relative(DIST, f).replace(/\\/g, '/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'index.html'.length);
  return '/' + rel;
};
const attr = (tag, name) => (tag.match(new RegExp(`${name}="([^"]*)"`)) || [])[1];
const titles = new Map();
const descs = new Map();
const pages = [];

for (const f of files) {
  const html = fs.readFileSync(f, 'utf8');
  const url = urlOf(f);
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1];
  const desc = attr(html.match(/<meta name="description"[^>]*>/)?.[0] || '', 'content');
  const canonical = attr(html.match(/<link rel="canonical"[^>]*>/)?.[0] || '', 'href');
  const robots = attr(html.match(/<meta name="robots"[^>]*>/)?.[0] || '', 'content') || '';
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  const noindex = robots.includes('noindex');
  pages.push({ url, noindex });
  if (!/<html lang="zh-CN"/.test(html)) errors.push(`${url}：缺少 lang="zh-CN"`);
  if (!title) errors.push(`${url}：缺少 Title`);
  else { if (titles.has(title)) errors.push(`重复 Title「${title}」：${titles.get(title)} / ${url}`); titles.set(title, url); if (title.length > 60) warns.push(`${url}：Title 较长（${title.length} 字符）`); }
  if (!desc) errors.push(`${url}：缺少 Description`);
  else { if (descs.has(desc)) errors.push(`重复 Description：${descs.get(desc)} / ${url}`); descs.set(desc, url); }
  if (h1 !== 1) errors.push(`${url}：H1 数量 ${h1}`);
  if (noindex && !NOINDEX_OK.has(url)) errors.push(`${url}：意外 noindex`);
  if (!noindex) {
    if (canonical !== SITE + url) errors.push(`${url}：Canonical 为 ${canonical}`);
    const main = (html.match(/<main[\s\S]*?<\/main>/) || [''])[0].replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, '');
    const hanN = (main.match(/[一-鿿]/g) || []).length;
    if (hanN < 300) warns.push(`${url}：主体可抓取正文仅 ${hanN} 汉字`);
  }
  for (const img of html.match(/<img\b[^>]*>/g) || []) {
    const alt = attr(img, 'alt');
    if (alt === undefined) errors.push(`${url}：图片缺少 alt ${attr(img, 'src')}`);
    if (!attr(img, 'width') && attr(img, 'id') !== 'lb-img') warns.push(`${url}：图片未设置尺寸 ${attr(img, 'src')}`);
  }
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const o = JSON.parse(m[1]);
      if (/"@type":"(Review|AggregateRating)"/.test(JSON.stringify(o))) errors.push(`${url}：结构化数据含 Review / AggregateRating`);
    } catch { errors.push(`${url}：JSON-LD 无法解析`); }
  }
  for (const a of html.match(/<a\b[^>]*href="https?:\/\/[^"]*"[^>]*>/g) || []) {
    const href = attr(a, 'href');
    if (href.startsWith(SITE)) continue;
    const rel = attr(a, 'rel') || '';
    if (/aff|code=/.test(href) && !(rel.includes('sponsored') && rel.includes('nofollow'))) errors.push(`${url}：推广链接缺少 sponsored/nofollow ${href}`);
  }
  for (const a of html.match(/<a\b[^>]*href="\/[^"]*"[^>]*>/g) || []) if ((attr(a, 'rel') || '').includes('nofollow')) warns.push(`${url}：站内链接带 nofollow`);
}

// Sitemap
const sm = fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8');
const smUrls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE, ''));
const lastmods = [...sm.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1]);
if (lastmods.some((d) => d > new Date().toISOString().slice(0, 10))) errors.push('Sitemap 存在未来 lastmod');
const indexable = pages.filter((p) => !p.noindex && !p.url.endsWith('.html')).map((p) => p.url);
for (const u of indexable) if (!smUrls.includes(u)) errors.push(`可索引页面未进入 Sitemap：${u}`);
for (const u of smUrls) {
  const p = pages.find((x) => x.url === u);
  if (!p) errors.push(`Sitemap 指向不存在页面：${u}`);
  else if (p.noindex) errors.push(`Sitemap 包含 noindex 页面：${u}`);
}
if (new Set(smUrls).size !== smUrls.length) errors.push('Sitemap 存在重复 URL');
// robots
const robots = fs.readFileSync(path.join(DIST, 'robots.txt'), 'utf8');
if (!/Sitemap: https:\/\/jcjiasuqi\.blog\/sitemap\.xml/.test(robots)) errors.push('robots.txt 未声明 Sitemap');
if (/Disallow:\s*\/\s*$/m.test(robots)) errors.push('robots.txt 屏蔽了全站');
if (/Disallow:.*\.(css|js)|Disallow:\s*\/_astro|Disallow:\s*\/images/i.test(robots)) errors.push('robots.txt 屏蔽了 CSS/JS/图片');

const out = { generated: new Date().toISOString(), pages: pages.length, sitemapUrls: smUrls.length, errors, warnings: warns };
fs.writeFileSync(path.join(ROOT, 'docs/seo-report.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');
console.log(`SEO 检查：HTML ${pages.length} 个，Sitemap ${smUrls.length} 条，错误 ${errors.length}，提示 ${warns.length}`);
errors.forEach((e) => console.log('  ✗ ' + e));
warns.slice(0, 30).forEach((e) => console.log('  ! ' + e));
if (errors.length) process.exitCode = 1;
