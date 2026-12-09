#!/usr/bin/env node
/**
 * 数据真实性校验：
 *  1. brands.json 每个套餐原文行必须能在原始 MD 中找到，且解析出的价格均出现在原文行中；
 *  2. 推广链接与 MD 顶部排名表一致；slug 唯一；
 *  3. 测速数据自洽（地区合计、加权均值）；
 *  4. 每个品牌都有研究文字，分类标签合法；
 *  5. 研究文字中出现的 ¥ 金额，必须是该品牌资料中的价格或其可复核的算术折算（÷月数 / 每 GB / 差价），否则列为待人工复核；
 *  6. 敏感信息扫描（token / 订阅地址特征）。
 * 输出 docs/data-validation-report.md；存在错误时退出码为 1。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const brandsFile = JSON.parse(read('src/data/brands.json'));
const md = read(brandsFile.source);
const speed = JSON.parse(read('src/data/speedtests.json'));
const notes = Object.assign({}, ...fs.readdirSync(path.join(ROOT, 'src/data')).filter((f) => /^brand-notes-.*\.json$/.test(f)).map((f) => JSON.parse(read(`src/data/${f}`))));
const CATS = ['budget', 'traffic', 'beginner', 'annual', 'dedicated', 'multi-region', 'timepack', 'refund-unclear'];

const errors = [];
const warns = [];
const info = [];

// 1 & 2
const slugs = new Set();
const ranking = [...md.matchAll(/^\|\s*(\d{2})\s*\|\s*([^|]+?)\s*\|\s*(https?:\/\/\S+?)\s*\|/gm)].map((m) => ({ rank: +m[1], name: m[2].trim(), url: m[3] }));
let planCount = 0;
for (const b of brandsFile.brands) {
  if (slugs.has(b.slug)) errors.push(`重复 slug：${b.slug}`);
  slugs.add(b.slug);
  const r = ranking.find((x) => x.rank === b.editorialOrder);
  if (!r || r.url !== b.affiliateUrl) errors.push(`${b.name}：推广链接与排名表不一致`);
  for (const p of b.plans) {
    planCount++;
    if (!md.includes(p.raw)) errors.push(`${b.name}/${p.name}：原文行在 MD 中找不到`);
    for (const v of Object.values(p.prices)) {
      if (!p.raw.replace(/,/g, '').includes(`¥${v}`) && !p.raw.includes(`¥ ${v}`)) errors.push(`${b.name}/${p.name}：价格 ${v} 不在原文行中`);
    }
    if (p.trafficGB != null && !new RegExp(`${p.trafficGB >= 1000 && p.raw.includes('TB') ? p.trafficGB / 1000 : p.trafficGB}\\s*(GB|TB)`).test(p.raw)) errors.push(`${b.name}/${p.name}：流量 ${p.trafficGB} 与原文不符`);
  }
  if (b.network.nodeCount != null && !md.includes(`${b.network.nodeCount}`)) errors.push(`${b.name}：节点数 ${b.network.nodeCount} 无原文依据`);
  const per = Object.values(b.network.nodesPerRegion).reduce((a, c) => a + c, 0);
  if (per && b.network.nodeCount && per !== b.network.nodeCount) warns.push(`${b.name}：资料节点总数 ${b.network.nodeCount}${b.network.nodeCountPlus ? '+' : ''}，分地区合计 ${per}（页面同时展示原文）`);
}
info.push(`品牌 ${brandsFile.brands.length} 个，套餐 ${planCount} 个，排名表 ${ranking.length} 行。`);

// 3
for (const r of speed.reports) {
  const resp = r.regions.reduce((a, g) => a + g.responded, 0);
  const tot = r.regions.reduce((a, g) => a + g.count, 0);
  if (resp !== r.summary.responded || tot !== r.summary.total) errors.push(`测速 ${r.slug}：地区合计与总数不符`);
  const w = r.regions.filter((g) => g.avg != null).reduce((a, g) => a + g.avg * g.responded, 0) / resp;
  if (Math.abs(w - r.summary.avg) > 0.1) errors.push(`测速 ${r.slug}：加权均值 ${w.toFixed(2)} ≠ ${r.summary.avg}`);
  if (Math.abs((resp / tot) * 100 - r.summary.responseRate) > 0.1) errors.push(`测速 ${r.slug}：响应率不符`);
  if (!slugs.has(r.brand)) errors.push(`测速 ${r.slug}：品牌 ${r.brand} 不存在`);
  if (r.image && !fs.existsSync(path.join(ROOT, 'public/images/speedtests', r.image.file))) errors.push(`测速 ${r.slug}：展示图缺失`);
  if (r.image && !fs.existsSync(path.join(ROOT, r.image.original))) errors.push(`测速 ${r.slug}：原图缺失`);
}
info.push(`测速报告 ${speed.reports.length} 份（附图 ${speed.reports.filter((r) => r.image).length} 份）。`);

// 4 & 5
const round2 = (x) => Math.round(x * 100) / 100;
for (const b of brandsFile.brands) {
  const n = notes[b.slug];
  if (!n) { errors.push(`${b.name}：缺少研究文字`); continue; }
  for (const c of n.categories) if (!CATS.includes(c)) errors.push(`${b.name}：非法分类 ${c}`);
  const allowed = new Set();
  const prices = b.plans.flatMap((p) => Object.entries(p.prices).map(([k, v]) => ({ k, v, gb: p.trafficGB })));
  const months = { monthly: 1, quarterly: 3, semiannual: 6, annual: 12, biennial: 24, triennial: 36 };
  for (const { k, v, gb } of prices) {
    allowed.add(round2(v));
    if (months[k]) { allowed.add(round2(v / months[k])); allowed.add(Math.round(v / months[k])); allowed.add(round2(v / 12)); }
    if (gb) { const tg = months[k] ? gb * months[k] : gb; for (const d of [2, 3]) allowed.add(+(v / tg).toFixed(d)); allowed.add(+(v / gb).toFixed(2)); allowed.add(+(v / gb).toFixed(3)); }
    if (k === 'monthly') for (const m of [3, 6, 12, 24, 36]) allowed.add(round2(v * m));
  }
  // 差价
  const vals = prices.map((p) => p.v);
  for (const a of vals) for (const c of vals) { allowed.add(round2(Math.abs(a - c))); }
  for (const p of b.plans) if (p.prices.monthly != null) for (const [k, m] of Object.entries(months)) if (p.prices[k] != null) allowed.add(round2(p.prices.monthly * m - p.prices[k]));
  const text = JSON.stringify(n);
  const found = [...text.matchAll(/¥\s?([\d,]+(?:\.\d+)?)/g)].map((m) => Number(m[1].replace(/,/g, '')));
  const odd = [...new Set(found.filter((v) => ![...allowed].some((a) => Math.abs(a - v) <= 0.011)))];
  if (odd.length) warns.push(`${b.name}：研究文字中以下金额非资料原值或标准折算，需人工复核 → ${odd.map((v) => '¥' + v).join('、')}`);
}

// 6
const sensitive = /(token=|subscribe\?|\/api\/v1\/client|sub\?target|vmess:\/\/|ss:\/\/|trojan:\/\/)/i;
for (const f of ['src/data/brands.json', 'src/data/speedtests.json', 'src/data/faq.json', 'src/data/page-copy.json']) {
  if (fs.existsSync(path.join(ROOT, f)) && sensitive.test(read(f))) errors.push(`${f}：疑似包含订阅地址或 Token`);
}

const report = `# 数据校验报告（data-validation-report）

生成时间：${new Date().toISOString().slice(0, 19).replace('T', ' ')} UTC
资料来源：\`${brandsFile.source}\`（资料库更新 ${brandsFile.sourceUpdated}）

## 概况
${info.map((x) => `- ${x}`).join('\n')}
- 错误：${errors.length} 条；需复核提示：${warns.length} 条。

## 错误（必须修复）
${errors.length ? errors.map((x) => `- ${x}`).join('\n') : '- 无'}

## 需人工复核 / 资料冲突（已在页面中如实呈现）
${warns.length ? warns.map((x) => `- ${x}`).join('\n') : '- 无'}

## 校验规则
1. 每个套餐的原文行必须在原始 MD 中逐字存在，解析出的每个价格与流量都能在该原文行中找到。
2. 推广链接与 MD 顶部排名表逐一比对；slug 唯一。
3. 测速：地区节点数与响应数之和等于总数；按响应数加权的地区均值与图示总均值误差 ≤ 0.1 ms；响应率可复算；原图与展示图均存在。
4. 每个品牌都有研究文字，分类标签属于预定义集合。
5. 研究文字中的 ¥ 金额必须等于资料原价或可复核的折算（÷ 月数、每 GB、差价、月付 × 月数）；否则列入复核清单。
6. 数据文件不得含订阅地址、Token 等敏感信息特征。
`;
fs.writeFileSync(path.join(ROOT, 'docs/data-validation-report.md'), report, 'utf8');
console.log(`数据校验：错误 ${errors.length}，复核 ${warns.length}（详见 docs/data-validation-report.md）`);
errors.forEach((e) => console.log('  ✗ ' + e));
warns.forEach((e) => console.log('  ! ' + e));
if (errors.length) process.exitCode = 1;
