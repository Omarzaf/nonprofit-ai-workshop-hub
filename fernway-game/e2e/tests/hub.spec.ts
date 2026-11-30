import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Hub page at the repo root, served on :4174 (see playwright.config.ts).
for (const width of [1280, 375]) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`hub axe @${width} ${colorScheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme });
      await page.goto('http://127.0.0.1:4174/index.html');
      const { violations } = await new AxeBuilder({ page }).analyze();
      const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      // One line per rule and distinct message, with the first matching selector.
      const lines = bad.flatMap((v) => [...new Map(v.nodes.map((n) => [n.any[0]?.message ?? '', `${v.id}: ${n.target.join(' ')} ${n.any[0]?.message ?? n.html.slice(0, 60)}`])).values()]);
      expect(lines).toEqual([]);
    });
  }
}

test('hub is self-paced: entry links present, event material gone', async ({ page }) => {
  await page.goto('http://127.0.0.1:4174/index.html');
  await expect(page.locator('a[href="./play/"]').first()).toBeVisible();
  await expect(page.locator('a[href="#trailer"]').first()).toBeVisible();
  await expect(page.locator('#trailer video[controls] track[kind="captions"]')).toHaveCount(1);
  const html = await page.content();
  for (const gone of ['Crystal Drive', '8:40', 'this morning', 'Session 1', 'Wi-Fi', 'seat card']) {
    expect(html, gone).not.toContain(gone);
  }
});
