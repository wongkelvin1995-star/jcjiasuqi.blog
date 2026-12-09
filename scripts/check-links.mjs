#!/usr/bin/env node
/**
 * 站内链接检查（dist/）：失效链接、失效锚点、孤立页面（Sitemap 页面没有任何站内入链）。
 * 外部推广链接只做格式检查，不发起网络请求（避免对品牌站产生访问）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'pagefind' ? [] : walk(path.join(d, e.name))) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []));
const urlOf = (f) => {
  const rel = path.relative(DIST, f).replace(/\\/g, '/');
  return rel === 'index.html' ? '/' : rel.endsWith('/index.html') ? '/' + rel.slice(0, -10) : '/' + rel;
};
const pages = new Map();
for (const f of walk(DIST)) {
  const html = fs.readFileSync(f, 'utf8').replace(/<script\b[\s\S]*?<\/script>/g, '');
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  pages.set(urlOf(f), { html, ids });
}
const broken = [];
const badAnchor = [];
const inbound = new Map();
let total = 0;
for (const [url, { html }] of pages) {
  for (const m of html.matchAll(/<a\b[^>]*href="([^"]+)"/g)) {
    let href = m[1].replace(/&amp;/g, '&');
    if (/^(https?:|mailto:|tel:|javascript:)/.test(href)) {
      if (href.startsWith('https://jcjiasuqi.blog')) href = href.slice('https://jcjiasuqi.blog'.length) || '/';
      else continue;
    }
    total++;
    const [p0, hash] = href.split('#');
    const p = p0 === '' ? url : p0.split('?')[0];
    const target = pages.has(p) ? p : null;
    const asset = !target && fs.existsSync(path.join(DIST, decodeURIComponent(p)));
    if (!target && !asset) { broken.push(`${url} → ${href}`); continue; }
    if (target && target !== url) inbound.set(target, (inbound.get(target) || 0) + 1);
    if (hash && target && !pages.get(target).ids.has(decodeURIComponent(hash))) badAnchor.push(`${url} → ${href}`);
  }
}
const sm = fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8');
const orphans = [...sm.matchAll(/<loc>https:\/\/jcjiasuqi\.blog([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => u !== '/' && !inbound.get(u));
console.log(`链接检查：站内链接 ${total} 个，失效 ${broken.length}，失效锚点 ${badAnchor.length}，孤立页面 ${orphans.length}`);
broken.forEach((b) => console.log('  ✗ 失效 ' + b));
badAnchor.forEach((b) => console.log('  ✗ 锚点 ' + b));
orphans.forEach((b) => console.log('  ✗ 孤立 ' + b));
fs.writeFileSync(path.join(ROOT, 'docs/link-report.json'), JSON.stringify({ generated: new Date().toISOString(), internalLinks: total, broken, badAnchor, orphans }, null, 2) + '\n');
if (broken.length || badAnchor.length || orphans.length) process.exitCode = 1;
