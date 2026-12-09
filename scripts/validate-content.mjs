#!/usr/bin/env node
/**
 * 内容审计：文章 / 百科 / 测速解说 / FAQ / 页面文案
 * - 数量、frontmatter 完整性、标题与描述唯一性
 * - 正文字数（汉字数，不含标点）
 * - 禁用表述（绝对化承诺、虚构亲测经历）
 * - 核心关键词密度（防堆砌）
 * - 段落级重复（跨文件相同长句）
 * 输出 docs/content-audit.md
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const warns = [];

function parseFront(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) return null;
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) data[kv[1]] = kv[2].replace(/^"|"$/g, '');
  }
  return { data, body: m[2] };
}
const han = (s) => (s.match(/[一-鿿]/g) || []).length;
const plain = (md) => md.replace(/```[\s\S]*?```/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#>*|`-]/g, ' ');

const FORBIDDEN = [
  [/最快的机场|速度最快|最稳定的|最稳的/g, '绝对化最高级'],
  [/100%\s*解锁|百分百解锁|永久稳定|永不掉线|零风险|绝对安全/g, '绝对化承诺'],
  [/我(们)?(亲自|亲测|实测了|用了.{0,4}(个月|年|天))|亲测/g, '疑似虚构亲测经历'],
  [/保证(退款|稳定|解锁)/g, '保证性表述'],
];

const collections = [
  { dir: 'src/content/articles', min: 1400, max: 2600, expect: 25, label: '原创文章' },
  { dir: 'src/content/knowledge', min: 1300, max: 3000, expect: 11, label: '百科专题' },
  { dir: 'src/content/speedtests', min: 400, max: 1000, expect: 6, label: '测速解说' },
];
const rows = [];
const titles = new Map();
const descs = new Map();
const sentences = new Map();

for (const c of collections) {
  const files = fs.readdirSync(path.join(ROOT, c.dir)).filter((f) => f.endsWith('.md'));
  if (files.length !== c.expect) warns.push(`${c.label}数量 ${files.length}，预期 ${c.expect}`);
  for (const f of files) {
    const rel = `${c.dir}/${f}`;
    const parsed = parseFront(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
    if (!parsed) { errors.push(`${rel}：frontmatter 无法解析`); continue; }
    const { data, body } = parsed;
    const count = han(plain(body));
    const kwCount = (body.match(/机场加速器/g) || []).length;
    const density = count ? (kwCount * 5) / count : 0;
    rows.push({ rel, title: data.title || data.report, count, kwCount, density, h2: (body.match(/^## /gm) || []).length });
    if (count < c.min || count > c.max) warns.push(`${rel}：正文汉字 ${count}，超出建议区间 ${c.min}–${c.max}`);
    if (density > 0.06) warns.push(`${rel}：「机场加速器」密度 ${(density * 100).toFixed(1)}%，可能偏高`);
    if (/^# /m.test(body)) errors.push(`${rel}：正文含 H1（页面模板已输出 H1）`);
    for (const [re, why] of FORBIDDEN) for (const m of body.matchAll(re)) warns.push(`${rel}：${why}「${m[0]}」— 请确认语境（否定句可保留）`);
    const t = data.seoTitle || data.title;
    if (t) { if (titles.has(t)) errors.push(`重复标题：${t}（${titles.get(t)} 与 ${rel}）`); titles.set(t, rel); }
    if (data.description) { if (descs.has(data.description)) errors.push(`重复描述：${rel}`); descs.set(data.description, rel); }
    for (const s of plain(body).split(/[。！？\n]/).map((x) => x.trim()).filter((x) => han(x) >= 28)) {
      if (sentences.has(s) && sentences.get(s) !== rel) warns.push(`跨文件重复长句：「${s.slice(0, 30)}…」（${sentences.get(s)} / ${rel}）`);
      else sentences.set(s, rel);
    }
  }
}

// FAQ & 文案
const faqPath = path.join(ROOT, 'src/data/faq.json');
let faqN = 0;
if (fs.existsSync(faqPath)) {
  const faq = JSON.parse(fs.readFileSync(faqPath, 'utf8'));
  faqN = faq.length;
  if (faq.length !== 35) errors.push(`FAQ 数量 ${faq.length}，应为 35`);
  for (const f of faq) {
    const n = han(f.a);
    if (n < 60 || n > 200) warns.push(`FAQ ${f.id}：答案 ${n} 字`);
    for (const [re, why] of FORBIDDEN) if (re.test(f.a)) warns.push(`FAQ ${f.id}：${why}`);
  }
} else errors.push('缺少 src/data/faq.json');
const copyPath = path.join(ROOT, 'src/data/page-copy.json');
const copy = fs.existsSync(copyPath) ? JSON.parse(fs.readFileSync(copyPath, 'utf8')) : {};
const REQUIRED_COPY = ['whatIsAirport', 'whatIsAccelerator', 'services', 'beginner', 'longTerm', 'budget', 'value', 'traffic', 'networkTech', 'nodesLines', 'latencyStability', 'clients', 'riskGuide', 'recommendIntro', 'rankingIntro', 'compareIntro', 'pricingIntro', 'budgetIntro', 'stabilityIntro', 'trafficIntro', 'speedtestIntro', 'brandsIntro', 'toolsIntro', 'articlesIntro', 'faqIntro', 'knowledgeIntro'];
for (const k of REQUIRED_COPY) if (!copy[k]) errors.push(`page-copy.json 缺少 ${k}`);

const total = rows.reduce((a, r) => a + r.count, 0);
const report = `# 内容审计报告（content-audit）

生成时间：${new Date().toISOString().slice(0, 19).replace('T', ' ')} UTC

## 概况
- 原创文章 / 百科 / 测速解说正文合计约 ${total.toLocaleString()} 个汉字（不含标点与数字）。
- FAQ：${faqN} 条；页面文案模块：${Object.keys(copy).length} 个。
- 错误 ${errors.length} 条；提示 ${warns.length} 条。

## 逐篇统计
| 文件 | 标题 | 正文汉字 | H2 数 | 「机场加速器」次数 |
|---|---|---:|---:|---:|
${rows.map((r) => `| ${r.rel.replace('src/content/', '')} | ${r.title} | ${r.count} | ${r.h2} | ${r.kwCount} |`).join('\n')}

## 错误
${errors.length ? errors.map((x) => `- ${x}`).join('\n') : '- 无'}

## 提示（需人工判断）
${warns.length ? warns.map((x) => `- ${x}`).join('\n') : '- 无'}

## 审计规则
- 正文字数按汉字计（不含标点、数字、英文），文章建议 1500–1800 汉字（容差 1400–2600）。
- 禁用表述：绝对化最高级、绝对化承诺、虚构亲测经历、保证性表述；命中项需人工确认是否为否定或引用语境。
- 关键词密度：「机场加速器」字数占正文汉字比例 > 6% 时提示。
- 跨文件重复：28 汉字以上的相同句子出现在不同文件时提示。
`;
fs.writeFileSync(path.join(ROOT, 'docs/content-audit.md'), report, 'utf8');
console.log(`内容审计：文件 ${rows.length}，汉字约 ${total}，错误 ${errors.length}，提示 ${warns.length}`);
errors.forEach((e) => console.log('  ✗ ' + e));
warns.forEach((e) => console.log('  ! ' + e));
if (errors.length) process.exitCode = 1;
