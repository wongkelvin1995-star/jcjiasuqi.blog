#!/usr/bin/env node
/**
 * 测速图片接入程序
 * - 原始 PNG 保留在 data-source/speedtests/（不修改）；
 * - 生成网页展示用 WebP：<file>（宽 900，正文展示）与 <file 去扩展名>-full.webp（原尺寸，点击放大）；
 * - 只做尺寸缩放与格式压缩，不裁剪、不改动任何像素内容与数值；
 * - 校验 speedtests.json 中地区节点数、均值与总均值是否自洽。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'src', 'data', 'speedtests.json');
const OUT_DIR = path.join(ROOT, 'public', 'images', 'speedtests');

const data = JSON.parse(fs.readFileSync(DATA, 'utf8'));
fs.mkdirSync(OUT_DIR, { recursive: true });
const problems = [];

for (const r of data.reports) {
  // 一致性校验
  const resp = r.regions.reduce((a, g) => a + g.responded, 0);
  const total = r.regions.reduce((a, g) => a + g.count, 0);
  if (resp !== r.summary.responded) problems.push(`${r.slug}: 地区响应合计 ${resp} ≠ 总响应 ${r.summary.responded}`);
  if (total !== r.summary.total) problems.push(`${r.slug}: 地区节点合计 ${total} ≠ 总节点 ${r.summary.total}`);
  const weighted = r.regions.filter((g) => g.avg != null).reduce((a, g) => a + g.avg * g.responded, 0) / resp;
  if (Math.abs(weighted - r.summary.avg) > 0.1) problems.push(`${r.slug}: 加权均值 ${weighted.toFixed(2)} 与图示总均值 ${r.summary.avg} 偏差 > 0.1`);
  const s = r.summary;
  if (s.responded + s.timeouts !== s.total) problems.push(`${r.slug}: 响应 ${s.responded} + 超时 ${s.timeouts} ≠ 总数 ${s.total}`);
  const rate = Math.round((s.responded / s.total) * 1000) / 10;
  if (Math.abs(rate - s.responseRate) > 0.05) problems.push(`${r.slug}: 响应率计算值 ${rate}% 与图示 ${s.responseRate}% 不一致`);
  const mins = r.regions.map((g) => g.min).filter((v) => v != null);
  const maxs = r.regions.map((g) => g.max).filter((v) => v != null);
  if (mins.length && Math.min(...mins) !== s.min) problems.push(`${r.slug}: 地区最低值 ${Math.min(...mins)} ≠ 总体最低 ${s.min}`);
  if (maxs.length && Math.max(...maxs) !== s.max) problems.push(`${r.slug}: 地区最高值 ${Math.max(...maxs)} ≠ 总体最高 ${s.max}`);
  if (r.nodes) {
    for (const g of r.regions) {
      const list = r.nodes[g.name] || [];
      const avg = list.reduce((a, [, v]) => a + v, 0) / list.length;
      if (Math.abs(avg - g.avg) > 0.05) problems.push(`${r.slug}: ${g.name} 逐节点均值 ${avg.toFixed(2)} 与地区均值 ${g.avg} 不一致`);
    }
  }

  if (!r.image) continue;
  const src = path.join(ROOT, r.image.original);
  if (!fs.existsSync(src)) {
    problems.push(`${r.slug}: 原图不存在 ${r.image.original}`);
    continue;
  }
  const meta = await sharp(src).metadata();
  if (meta.width !== r.image.width || meta.height !== r.image.height) {
    r.image.width = meta.width;
    r.image.height = meta.height;
  }
  const base = r.image.file.replace(/\.webp$/, '');
  const display = path.join(OUT_DIR, `${base}.webp`);
  const full = path.join(OUT_DIR, `${base}-full.webp`);
  await sharp(src).resize({ width: 900, withoutEnlargement: true }).webp({ quality: 82 }).toFile(display);
  await sharp(src).webp({ quality: 85 }).toFile(full);
  const dm = await sharp(display).metadata();
  r.image.displayWidth = dm.width;
  r.image.displayHeight = dm.height;
  r.image.fullFile = `${base}-full.webp`;
  console.log(`✓ ${r.slug}: ${path.basename(display)} (${dm.width}×${dm.height}, ${(fs.statSync(display).size / 1024).toFixed(0)} KB), 原尺寸 ${(fs.statSync(full).size / 1024).toFixed(0)} KB`);
}

fs.writeFileSync(DATA, JSON.stringify(data, null, 2) + '\n', 'utf8');
if (problems.length) {
  console.log('数据一致性问题：\n  - ' + problems.join('\n  - '));
  process.exitCode = 1;
} else console.log('测速数据一致性校验通过。');
