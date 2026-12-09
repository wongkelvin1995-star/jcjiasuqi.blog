#!/usr/bin/env node
/**
 * IndexNow 提交脚本（只提交新增或 lastmod 变化的 URL）。
 *
 * 用法：
 *   npm run indexnow               # 默认演练（dry run）：只列出将要提交的 URL，不发请求
 *   npm run indexnow -- --submit   # 实际提交（须先部署，且 https://jcjiasuqi.blog/<key>.txt 可访问）
 *
 * - URL 与 lastmod 读取自 dist/sitemap.xml（先运行 npm run build）。
 * - 已成功提交的 URL 与 lastmod 记录在 data-source/indexnow-state.json；未变化的 URL 不重复提交。
 * - 每次运行的请求与响应写入 docs/indexnow-log.json。
 * - 提交成功（HTTP 200/202）只代表 IndexNow 接收了通知，不代表 Bing 已收录页面。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = 'jcjiasuqi.blog';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const submit = process.argv.includes('--submit');

// 密钥：环境变量 INDEXNOW_KEY 优先，否则使用 public/ 下唯一的 32 位十六进制 .txt 密钥文件
let key = process.env.INDEXNOW_KEY;
if (!key) {
  const files = fs.readdirSync(path.join(root, 'public')).filter((f) => /^[a-f0-9]{32}\.txt$/.test(f));
  if (files.length !== 1) throw new Error('未找到唯一的 IndexNow 密钥文件 public/<key>.txt，或设置 INDEXNOW_KEY');
  key = files[0].replace('.txt', '');
  const content = fs.readFileSync(path.join(root, 'public', files[0]), 'utf8').trim();
  if (content !== key) throw new Error('密钥文件内容与文件名不一致');
}
const keyLocation = `https://${HOST}/${key}.txt`;

const sitemapPath = path.join(root, 'dist', 'sitemap.xml');
if (!fs.existsSync(sitemapPath)) throw new Error('缺少 dist/sitemap.xml，请先运行 npm run build');
const xml = fs.readFileSync(sitemapPath, 'utf8');
const entries = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?/g)].map((m) => ({ loc: m[1].trim(), lastmod: (m[2] || '').trim() }));

const statePath = path.join(root, 'data-source', 'indexnow-state.json');
const state = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : {};
const changed = entries.filter((e) => e.loc.startsWith(`https://${HOST}/`) && state[e.loc] !== e.lastmod);

console.log(`sitemap URL：${entries.length}；新增或变化：${changed.length}；模式：${submit ? '实际提交' : '演练（未发送请求）'}`);
changed.slice(0, 20).forEach((e) => console.log(`  ${e.lastmod || '-'}  ${e.loc}`));
if (changed.length > 20) console.log(`  …另有 ${changed.length - 20} 条`);

const logPath = path.join(root, 'docs', 'indexnow-log.json');
const log = fs.existsSync(logPath) ? JSON.parse(fs.readFileSync(logPath, 'utf8')) : [];
const record = { time: new Date().toISOString(), mode: submit ? 'submit' : 'dry-run', host: HOST, keyLocation, count: changed.length, batches: [] };

if (submit && changed.length) {
  // 先确认线上密钥文件可访问
  const kr = await fetch(keyLocation).catch((e) => ({ ok: false, status: String(e) }));
  const kt = kr.ok ? (await kr.text()).trim() : '';
  if (kt !== key) {
    record.error = `线上密钥文件不可访问或内容不符（status ${kr.status}），已中止提交`;
    console.error(record.error);
  } else {
    for (let i = 0; i < changed.length; i += 10000) {
      const batch = changed.slice(i, i + 10000);
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ host: HOST, key, keyLocation, urlList: batch.map((e) => e.loc) }),
      }).catch((e) => ({ status: 0, ok: false, text: async () => String(e) }));
      const body = await res.text();
      record.batches.push({ size: batch.length, status: res.status, body: body.slice(0, 500) });
      console.log(`批次 ${i / 10000 + 1}：HTTP ${res.status} ${body.slice(0, 200)}`);
      if (res.status === 200 || res.status === 202) for (const e of batch) state[e.loc] = e.lastmod;
    }
    fs.writeFileSync(statePath, JSON.stringify(state, null, 2));
    console.log('说明：HTTP 200/202 仅代表 IndexNow 已接收通知，不代表 Bing 已收录。');
  }
}

log.push(record);
fs.writeFileSync(logPath, JSON.stringify(log.slice(-100), null, 2));
