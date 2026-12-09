import { test, expect } from '@playwright/test';

const WIDTHS = [1920, 1440, 1280, 1024, 768, 430, 390, 375, 320];
const PAGES = ['/', '/brands/lingdongyun/', '/articles/what-is-airport-accelerator/', '/pricing/', '/speedtest/lingdongyun-evening-peak-2026-11-29/', '/faq/', '/tools/'];

for (const w of WIDTHS) {
  test.describe(`宽度 ${w}px`, () => {
    test.use({ viewport: { width: w, height: 900 } });
    for (const p of PAGES) {
      test(`${p} 无横向溢出、布局正确`, async ({ page }) => {
        await page.goto(p);
        await expect(page.locator('h1')).toHaveCount(1);
        await expect(page.locator('h1')).toBeVisible();
        const m = await page.evaluate(() => {
          const main = document.querySelector('main')!.getBoundingClientRect();
          const side = document.querySelector('aside.sidebar')?.getBoundingClientRect();
          const p = document.querySelector('main p:not(.article-meta)');
          return {
            sw: document.documentElement.scrollWidth,
            iw: window.innerWidth,
            mainTop: main.top,
            mainRight: main.right,
            sideLeft: side?.left ?? null,
            sideTop: side?.top ?? null,
            font: getComputedStyle(document.body).fontFamily,
            pSize: p ? parseFloat(getComputedStyle(p).fontSize) : 16,
          };
        });
        expect(m.sw, '页面不应出现横向滚动').toBeLessThanOrEqual(m.iw + 1);
        expect(m.font).toContain('Microsoft YaHei');
        expect(m.pSize).toBeGreaterThanOrEqual(14);
        await expect(page.locator('.mainnav a').first()).toBeVisible();
        if (m.sideLeft !== null) {
          if (w >= 768) expect(m.sideLeft, '桌面/平板应为双栏').toBeGreaterThanOrEqual(m.mainRight - 1);
          else expect(m.sideTop!, '移动端应为单栏，侧栏在正文下方').toBeGreaterThan(m.mainTop);
        }
      });
    }
    test(`首页截图 ${w}px`, async ({ page }) => {
      await page.goto('/');
      await page.screenshot({ path: `test-results/screens/home-${w}.png`, fullPage: false });
    });
  });
}
