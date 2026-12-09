#!/usr/bin/env node
/**
 * 品牌 MD 资料接入程序
 * 读取 data-source/ 下的原始品牌 Markdown（原文件保留不改），
 * 解析为统一结构化数据 src/data/brands.json，供首页、目录、价格表、详情页共用。
 *
 * 规则：
 *  - 不修改任何价格数值，原样解析；
 *  - 解析不到的字段写为 null（页面显示“未知 / 待核查”）；
 *  - 推广链接与官网分开存放，推广链接只来自 MD 的“推广链接”字段；
 *  - 不读取、不输出任何订阅地址、账号或 Token（MD 中也未包含）。
 *
 * 用法：node scripts/import-brands.mjs [path/to/source.md]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = path.join(ROOT, 'data-source');
const OUT = path.join(ROOT, 'src', 'data', 'brands.json');
const REPORT = path.join(ROOT, 'docs', 'import-brands-log.json');

// 中文名 → 固定 slug（保持 URL 长期稳定，新增品牌时在此登记）
const SLUGS = {
  '灵动云': 'lingdongyun',
  '暮光加速': 'twilight',
  '微风网络': 'breezenet',
  '飞猫云': 'flycat',
  '大佬云': 'dalaoyun',
  '飞V': 'flyv',
  '浪网': 'wavenet',
  '隐形人': 'invisible',
  '梯子云': 'laddercloud',
  '无忧连接': 'worryfree',
  'Firefly': 'firefly',
  '全球云': 'quanqiuyun',
  '唯兔云': 'onlyrabbit',
  '灵猫网络': 'civet',
  '跨界云': 'kuajieyun',
  '闪跃': 'flashleap',
  'Sogo云': 'sogoyun',
  '星岛梦': 'stardream',
  '光速云': 'lightspeed',
  'U1S1（有一说一）': 'u1s1',
};

const PERIODS = { 月付: 'monthly', 季付: 'quarterly', 半年付: 'semiannual', 年付: 'annual', 两年付: 'biennial', 二年付: 'biennial', 三年付: 'triennial' };
const PERIOD_MONTHS = { monthly: 1, quarterly: 3, semiannual: 6, annual: 12, biennial: 24, triennial: 36 };

const pickSource = () => {
  const arg = process.argv[2];
  if (arg) return path.resolve(arg);
  const files = fs.readdirSync(SRC_DIR).filter((f) => f.endsWith('.md')).sort();
  if (!files.length) throw new Error('data-source/ 中没有找到品牌 MD 文件');
  return path.join(SRC_DIR, files[files.length - 1]);
};

const num = (s) => (s == null ? null : Number(String(s).replace(/,/g, '')));

/** 解析流量：“100 GB/月”“1.8 TB/月”“150 GB” */
function parseTraffic(s) {
  const m = s.match(/([\d.]+)\s*(GB|TB|G|T)\b/i);
  if (!m) return null;
  let gb = Number(m[1]);
  if (/^t/i.test(m[2])) gb *= 1000;
  return gb;
}

/** 解析单行套餐 */
function parsePlanLine(line, group) {
  const idx = line.indexOf('：');
  if (idx < 0) return null;
  const name = line.slice(0, idx).trim();
  const body = line.slice(idx + 1).trim();
  const plan = { name, group, raw: line.trim(), trafficGB: null, trafficCycle: null, prices: {}, note: null, deviceLimit: null };

  const noteMatch = body.match(/（([^）]*)）\s*$/);
  if (noteMatch) plan.note = noteMatch[1];

  const firstSeg = body.split(/[，,]/)[0];
  if (/GB|TB/i.test(firstSeg)) {
    plan.trafficGB = parseTraffic(firstSeg);
    plan.trafficCycle = /\/月/.test(firstSeg) ? 'month' : 'once';
  } else if (/按需/.test(firstSeg)) {
    plan.trafficCycle = 'custom';
  }

  // 周期价格：“月付 ¥20｜季付 ¥57”
  const re = /(月付|季付|半年付|年付|两年付|二年付|三年付)\s*¥\s*([\d.,]+)/g;
  let m;
  while ((m = re.exec(body))) plan.prices[PERIODS[m[1]]] = num(m[2]);

  // 单一价格：“¥19.99/月”“¥99/年”“¥199”
  if (!Object.keys(plan.prices).length) {
    const pm = body.match(/¥\s*([\d.,]+)(\/月|\/年)?/);
    if (pm) {
      const p = num(pm[1]);
      if (pm[2] === '/月') plan.prices.monthly = p;
      else if (pm[2] === '/年') plan.prices.annual = p;
      else plan.prices.once = p;
    }
  }
  const dm = body.match(/限\s*(\d+)\s*台设备/);
  if (dm) plan.deviceLimit = Number(dm[1]);
  return plan;
}

function groupOf(label) {
  if (/周期套餐/.test(label)) return 'periodic';
  if (/长周期/.test(label)) return 'long-term-note';
  if (/年付/.test(label)) return 'annual-mini';
  if (/不限时/.test(label)) return 'unlimited-time';
  if (/独享|定制/.test(label)) return 'dedicated';
  return 'other';
}

function parseKV(lines) {
  const kv = {};
  let lastKey = null;
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim()) continue;
    const m = line.match(/^\s*([^：:。]{1,40})\s*[：:]\s*(.*)$/);
    if (m && !/^\s{2,}/.test(line) && !/^https?$/.test(m[1])) {
      lastKey = m[1].trim();
      kv[lastKey] = m[2].trim();
    } else if (lastKey) {
      kv[lastKey] = (kv[lastKey] ? kv[lastKey] + '\n' : '') + line.trim();
    }
  }
  return kv;
}

function cleanAudience(v) {
  if (!v) return [];
  if (/\n/.test(v)) {
    return v.split('\n').map((l) => l.trim()).filter((l) => /^[①②③④⑤⑥⑦⑧⑨]/.test(l)).map((l) => l.replace(/^[①②③④⑤⑥⑦⑧⑨]\s*/, ''));
  }
  return v.split(/[、,，]/).map((x) => x.trim()).filter(Boolean);
}

function splitBrands(text) {
  const lines = text.split(/\r?\n/);
  const starts = [];
  for (let i = 1; i < lines.length; i++) {
    if (/^=+$/.test(lines[i].trim()) && /品牌资料\s*$/.test(lines[i - 1])) starts.push(i - 1);
  }
  // 结束于下一个品牌，或结束于“# 宽带节点实测图”总表
  const tailIdx = lines.findIndex((l) => /^#\s+宽带节点实测图/.test(l));
  return starts.map((s, k) => {
    const end = k + 1 < starts.length ? starts[k + 1] : tailIdx > 0 ? tailIdx : lines.length;
    return { title: lines[s].trim(), body: lines.slice(s + 2, end), startLine: s + 1 };
  });
}

function parseRanking(text) {
  const rows = [];
  const re = /^\|\s*(\d{2})\s*\|\s*([^|]+?)\s*\|\s*(https?:\/\/\S+?)\s*\|/gm;
  let m;
  while ((m = re.exec(text))) rows.push({ rank: Number(m[1]), name: m[2].trim(), url: m[3] });
  return rows;
}

function parseBrand(block, warnings) {
  const nameFromTitle = block.title.replace(/品牌资料\s*$/, '').replace(/（[^）]*）\s*$/, '').trim();
  const lines = block.body;
  const secIdx = [];
  lines.forEach((l, i) => {
    const m = l.match(/^([一二三四五六七八九十])、(.+)$/);
    if (m && /^-+$/.test((lines[i + 1] || '').trim())) secIdx.push({ i, key: m[1], label: m[2].trim() });
  });
  const intro = lines.slice(0, secIdx.length ? secIdx[0].i : lines.length).map((l) => l.trim()).filter(Boolean);
  const sections = {};
  secIdx.forEach((s, k) => {
    const end = k + 1 < secIdx.length ? secIdx[k + 1].i : lines.length;
    sections[s.key] = { label: s.label, lines: lines.slice(s.i + 2, end) };
  });
  const sec = (k) => (sections[k] ? sections[k].lines : []);
  const basic = parseKV(sec('一'));
  const nodes = parseKV(sec('二'));
  const device = parseKV(sec('五'));
  const coupon = parseKV(sec('七'));
  const service = parseKV(sec('八'));

  // 套餐
  const plans = [];
  const longTermNotes = [];
  let group = 'other';
  for (const raw of sec('三')) {
    if (!raw.trim()) continue;
    if (!/^\s/.test(raw) && /[：:]\s*$/.test(raw.trim())) {
      group = groupOf(raw.trim());
      continue;
    }
    if (group === 'long-term-note') {
      longTermNotes.push(raw.trim());
      continue;
    }
    const p = parsePlanLine(raw, group);
    if (p) plans.push(p);
    else warnings.push(`${nameFromTitle}: 无法解析的套餐行 “${raw.trim()}”`);
  }

  const zhName = (basic['中文名'] || nameFromTitle).trim();
  const slug = SLUGS[zhName];
  if (!slug) warnings.push(`${zhName}: 未在 SLUGS 中登记 slug，已跳过`);

  // 节点数量
  const regionText = nodes['节点地区'] || '';
  const totalMatch = regionText.match(/(\d+)\s*\+?\s*个节点/);
  const nodeCount = totalMatch ? Number(totalMatch[1]) : null;
  const nodeCountPlus = /\d+\s*\+\s*个节点/.test(regionText);
  const regionList = regionText
    .replace(/（[^）]*）/g, '')
    .split(/[，,]/)[0]
    .replace(/等$/, '')
    .split('、')
    .map((s) => s.trim())
    .filter(Boolean);
  const perRegion = {};
  const perText = nodes['各地区节点数'] || Object.entries(nodes).find(([k]) => k.startsWith('各地区节点数'))?.[1] || '';
  for (const m of perText.replace(/（[^）]*）/g, '').matchAll(/([一-龥]{2,5})\s*(\d+)/g)) perRegion[m[1]] = Number(m[2]);

  const dedupe = (s) => (s ? s.trim() : null);
  const splitList = (s) => (s ? s.split(/[、,，]/).map((x) => x.trim()).filter(Boolean) : []);

  const media = parseKV(sec('六'));
  const mediaLines = sec('六').map((l) => l.trim()).filter(Boolean);

  const steps = sec('九').map((l) => l.trim()).filter((l) => /^\d+\./.test(l)).map((l) => l.replace(/^\d+\.\s*/, ''));
  const speedRaw = sec('十').map((l) => l.replace(/\s+$/, '')).filter((l) => l.trim());

  return {
    slug,
    name: zhName,
    englishName: dedupe(basic['英文名'] || basic['英文品牌']) || null,
    alias: dedupe(basic['别名']) || null,
    founded: dedupe(basic['成立时间']) || null,
    affiliateUrl: dedupe(basic['推广链接']) || null,
    officialSiteClaimed: dedupe(basic['官网']) || null,
    positioning: dedupe(basic['品牌定位']) || null,
    brandType: dedupe(basic['品牌类型']) || null,
    advantageClaim: dedupe(basic['最大优势']) || null,
    audienceClaim: cleanAudience(basic['适合人群']),
    intro,
    network: {
      regionsText: regionText || null,
      regions: regionList,
      nodeCount,
      nodeCountPlus,
      nodesPerRegion: perRegion,
      nodesPerRegionText: perText || null,
      lineType: dedupe(nodes['线路类型'] || nodes['线路类型（按套餐档位）'] || nodes['各地区线路类型']) || null,
      protocol: dedupe(nodes['协议']) || null,
      multiplier: dedupe(nodes['倍率']) || null,
      history: dedupe(nodes['历史记录']) || null,
    },
    plans,
    longTermNotes,
    trafficRules: sec('四').map((l) => l.trim()).filter(Boolean),
    devices: {
      deviceLimit: dedupe(device['设备数']) || null,
      platforms: dedupe(device['支持系统']) || null,
      usage: dedupe(device['使用方式']) || null,
      clash: dedupe(device['可导入 Clash']) || null,
      thirdParty: dedupe(device['第三方客户端']) || null,
      subscription: dedupe(device['订阅链接获取']) || null,
      downloadChannel: dedupe(device['下载渠道']) || null,
      other: dedupe(device['电视盒子、软路由等其他设备']) || null,
    },
    media: {
      streaming: splitList(media['流媒体']),
      ai: splitList(media['AI 工具']),
      crossBorder: dedupe(media['跨境 / 社交']) || null,
      ipType: mediaLines.find((l) => /IP$/.test(l) && !/[：:]/.test(l)) || null,
      checks: mediaLines.filter((l) => /(实测|检测)/.test(l) && !/^解锁/.test(l)),
      note: dedupe(media['说明']) || null,
    },
    coupon: {
      code: dedupe(coupon['优惠码']) || null,
      discount: dedupe(coupon['折扣']) || null,
      applies: dedupe(coupon['适用套餐']) || null,
      excludes: dedupe(coupon['不适用']) || null,
      limit: dedupe(coupon['使用限制']) || null,
    },
    service: {
      channels: dedupe(service['客服渠道']) || null,
      hours: dedupe(service['客服时间']) || null,
      refund: dedupe(service['退款']) || null,
      trial: dedupe(service['试用']) || null,
      payment: dedupe(service['付款方式']) || null,
      antiFraud: dedupe(service['防骗提醒']) || null,
      extra: dedupe(service['客服不会私下索要账号凭证'] !== undefined ? '客服不会私下索要账号凭证' : null),
    },
    purchaseSteps: steps,
    speedtestRaw: speedRaw,
    sourceLine: block.startLine,
  };
}

function main() {
  const src = pickSource();
  const text = fs.readFileSync(src, 'utf8');
  const updated = (text.match(/更新日期[：:]\s*(\d{4}-\d{2}-\d{2})/) || [])[1] || null;
  const warnings = [];
  const ranking = parseRanking(text);
  const blocks = splitBrands(text);
  const brands = blocks.map((b) => parseBrand(b, warnings)).filter((b) => b.slug);

  // 合并编辑推荐顺序（来自 MD 顶部表格，属于资料库给定的展示顺序）
  for (const b of brands) {
    const r = ranking.find((x) => x.name === b.name || x.name.startsWith(b.name));
    b.editorialOrder = r ? r.rank : null;
    if (r && b.affiliateUrl && r.url !== b.affiliateUrl) warnings.push(`${b.name}: 排名表推广链接与品牌资料推广链接不一致`);
    if (!r) warnings.push(`${b.name}: 未出现在排名表中`);
    // 计算派生值（只做算术，不改原价）
    for (const p of b.plans) {
      p.monthlyEquivalent = {};
      for (const [k, v] of Object.entries(p.prices)) {
        if (PERIOD_MONTHS[k]) p.monthlyEquivalent[k] = Math.round((v / PERIOD_MONTHS[k]) * 100) / 100;
      }
    }
  }
  brands.sort((a, b) => (a.editorialOrder ?? 99) - (b.editorialOrder ?? 99));

  // 冲突与缺失检查
  const seen = new Set();
  for (const b of brands) {
    if (seen.has(b.slug)) warnings.push(`重复品牌：${b.name}`);
    seen.add(b.slug);
    const sum = Object.values(b.network.nodesPerRegion).reduce((a, c) => a + c, 0);
    if (b.network.nodeCount && sum && sum !== b.network.nodeCount && !b.network.nodeCountPlus)
      warnings.push(`${b.name}: 节点总数 ${b.network.nodeCount} 与分地区合计 ${sum} 不一致（保留原文，页面标注）`);
    for (const f of ['affiliateUrl', 'positioning']) if (!b[f]) warnings.push(`${b.name}: 缺少字段 ${f}`);
    if (!b.plans.length) warnings.push(`${b.name}: 未解析到任何套餐`);
    if (!b.coupon.code) warnings.push(`${b.name}: 未填写优惠码`);
  }

  const out = { source: path.relative(ROOT, src).replace(/\\/g, '/'), sourceUpdated: updated, importedAt: new Date().toISOString().slice(0, 10), count: brands.length, brands };
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n', 'utf8');
  fs.mkdirSync(path.dirname(REPORT), { recursive: true });
  fs.writeFileSync(REPORT, JSON.stringify({ source: out.source, count: brands.length, rankingRows: ranking.length, warnings }, null, 2) + '\n', 'utf8');
  console.log(`已导入 ${brands.length} 个品牌 → ${path.relative(ROOT, OUT)}`);
  if (warnings.length) console.log(`警告 ${warnings.length} 条：\n  - ` + warnings.join('\n  - '));
}

main();
