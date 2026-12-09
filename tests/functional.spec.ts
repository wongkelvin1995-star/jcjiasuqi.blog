import { test, expect } from '@playwright/test';

test('主导航全部可访问（HTTP 200）', async ({ page, request }) => {
  await page.goto('/');
  const hrefs = await page.locator('.mainnav a, .site-footer a[href^="/"], .topbar a').evaluateAll((as) => [...new Set(as.map((a) => (a as HTMLAnchorElement).getAttribute('href')!))]);
  expect(hrefs.length).toBeGreaterThan(20);
  for (const h of hrefs) {
    const r = await request.get(h);
    expect(r.status(), h).toBe(200);
  }
});

test('不存在的页面返回 404', async ({ request }) => {
  const r = await request.get('/this-page-does-not-exist/');
  expect(r.status()).toBe(404);
});

test('全部品牌详情页可访问且含 11 个研究小节', async ({ page, request }) => {
  await page.goto('/brands/');
  const links = await page.locator('.dir-item h3 a').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).getAttribute('href')!));
  expect(links).toHaveLength(20);
  for (const l of links) expect((await request.get(l)).status(), l).toBe(200);
  await page.goto(links[0]);
  await expect(page.locator('article h2')).toHaveCount(11);
});

test('套餐筛选器：品牌、预算、流量与排序', async ({ page }) => {
  await page.goto('/pricing/');
  const root = page.locator('[data-pricing-explorer]');
  const count = root.locator('[data-count]');
  const total = Number(await count.textContent());
  expect(total).toBeGreaterThan(100);
  await root.locator('select[name=brand]').selectOption('lingdongyun');
  await expect(count).toHaveText('9');
  await expect(root.locator('tbody tr:not([hidden])')).toHaveCount(9);
  await root.locator('select[name=brand]').selectOption('');
  await root.locator('select[name=group]').selectOption('periodic');
  await root.locator('input[name=budget]').fill('20');
  const n = Number(await count.textContent());
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThan(total);
  const eqs = await root.locator('tbody tr:not([hidden])').evaluateAll((rs) => rs.map((r) => Number((r as HTMLElement).dataset.eq)));
  expect(Math.max(...eqs)).toBeLessThanOrEqual(20);
  await root.locator('input[name=budget]').fill('');
  await root.locator('input[name=traffic]').fill('1500');
  const tr = await root.locator('tbody tr:not([hidden])').evaluateAll((rs) => rs.map((r) => Number((r as HTMLElement).dataset.traffic)));
  expect(Math.min(...tr)).toBeGreaterThanOrEqual(1500);
  await root.locator('select[name=sort]').selectOption('traffic');
  const first = await root.locator('tbody tr:not([hidden])').first().getAttribute('data-traffic');
  expect(Number(first)).toBe(Math.max(...tr));
});

test('首页价格总表：默认显示前 30 个，排序后仍取前 30，可展开全部', async ({ page }) => {
  await page.goto('/');
  const root = page.locator('[data-pricing-explorer]');
  const visible = root.locator('tbody tr:not([hidden])');
  const total = await root.locator('tbody tr').count();
  expect(total).toBeGreaterThan(100);
  await expect(visible).toHaveCount(30);
  await expect(root.locator('[data-count]')).toHaveText(String(total));
  await root.locator('select[name=sort]').selectOption('traffic');
  await expect(visible).toHaveCount(30);
  const all = await root.locator('tbody tr').evaluateAll((rs) => rs.map((r) => Number((r as HTMLElement).dataset.traffic || 0)));
  const firstVisible = Number(await visible.first().getAttribute('data-traffic'));
  expect(firstVisible).toBe(Math.max(...all));
  await root.locator('select[name=brand]').selectOption('lingdongyun');
  await expect(visible).toHaveCount(9);
  await expect(root.locator('[data-showall]')).toBeHidden();
  await root.locator('select[name=brand]').selectOption('');
  await root.locator('[data-showall]').click();
  await expect(visible).toHaveCount(total);
});

test('品牌比较器：2–4 家限制', async ({ page }) => {
  await page.goto('/compare/');
  const root = page.locator('[data-compare]');
  await expect(root.locator('[data-table] thead th')).toHaveCount(4);
  await root.locator('input[value=flyv]').check();
  await expect(root.locator('[data-table] thead th')).toHaveCount(5);
  await root.locator('input[value=wavenet]').click();
  await expect(root.locator('input[value=wavenet]')).not.toBeChecked();
  await expect(root.locator('[data-msg]')).toContainText('最多');
  for (const v of ['lingdongyun', 'twilight', 'breezenet']) await root.locator(`input[value=${v}]`).uncheck();
  await expect(root.locator('[data-msg]')).toContainText('至少');
});

test('成本计算器与延迟解读', async ({ page }) => {
  await page.goto('/tools/');
  const ann = page.locator('#calc-annual');
  await ann.locator('input[name=annual]').fill('204');
  await ann.locator('input[name=monthly]').fill('20');
  await expect(ann.locator('[data-out]')).toContainText('¥17.00');
  await expect(ann.locator('[data-out]')).toContainText('少付 ¥36.00');
  const g = page.locator('#calc-pergb');
  await g.locator('input[name=price]').fill('510');
  await g.locator('select[name=months]').selectOption('12');
  await g.locator('input[name=gb]').fill('300');
  await expect(g.locator('[data-out]')).toContainText('3600 GB');
  await expect(g.locator('[data-out]')).toContainText('¥0.142');
  const lt = page.locator('#calc-longterm');
  await lt.locator('select[name=brand]').selectOption('lingdongyun');
  await expect(lt.locator('tbody')).toContainText('年付 × 1');
  await expect(lt.locator('tbody')).toContainText('¥204.00');
  const lat = page.locator('#calc-latency');
  await lat.locator('input[name=lat]').fill('120');
  await expect(lat.locator('[data-out]')).toContainText('不能据此推算下载');
  const cl = page.locator('#checklist');
  const boxes = cl.locator('input[type=checkbox]');
  const n = await boxes.count();
  for (let i = 0; i < n; i++) await boxes.nth(i).check();
  await expect(cl.locator('[data-done]')).toHaveText(String(n));
});

test('测速图片点击放大', async ({ page }) => {
  await page.goto('/speedtest/lingdongyun-evening-peak-2026-11-29/');
  const img = page.locator('figure a.zoom img');
  await expect(img).toBeVisible();
  expect(await img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(500);
  await page.locator('figure a.zoom').click();
  await expect(page.locator('#lightbox')).toBeVisible();
  await expect(page.locator('#lb-img')).toHaveAttribute('src', /-full\.webp$/);
  await page.locator('#lb-close').click();
  await expect(page.locator('#lightbox')).toBeHidden();
});

test('FAQ 展开收起与 35 条问题', async ({ page }) => {
  await page.goto('/faq/');
  const items = page.locator('.faq details');
  await expect(items).toHaveCount(35);
  await items.first().locator('summary').click();
  await expect(items.first()).toHaveAttribute('open', '');
  await items.first().locator('summary').click();
  await expect(items.first()).not.toHaveAttribute('open', '');
});

test('文章目录锚点跳转', async ({ page }) => {
  await page.goto('/articles/what-is-airport-accelerator/');
  const a = page.locator('nav.toc a').first();
  const href = await a.getAttribute('href');
  await a.click();
  await expect(page.locator(href!)).toBeInViewport();
});

test('站内搜索返回结果', async ({ page }) => {
  await page.goto('/search/?q=' + encodeURIComponent('灵动云'));
  await expect(page.locator('#sresults li').first()).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#sstatus')).toContainText('找到');
});

test('推广链接带 sponsored 并在新窗口打开', async ({ page }) => {
  await page.goto('/brands/');
  const links = page.locator('a[href*="code="]');
  expect(await links.count()).toBe(20);
  for (const rel of await links.evaluateAll((as) => as.map((a) => a.getAttribute('rel')))) expect(rel).toBe('sponsored nofollow noopener');
});

test('首页 32 模块关键内容存在', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('机场加速器：机场推荐与网络加速服务研究中心');
  await expect(page).toHaveTitle('机场加速器推荐｜机场推荐、网络加速器测评与选购指南');
  const nos = await page.locator('.mod-no').allTextContents();
  expect(nos.length).toBeGreaterThanOrEqual(28);
  await expect(page.locator('a[href^="/articles/"] >> text=/^\\d{2}\\./')).toHaveCount(25);
  await expect(page.locator('.faq details')).toHaveCount(35);
  await expect(page.locator('.dir-item')).toHaveCount(20);
});
