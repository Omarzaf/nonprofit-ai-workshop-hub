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
