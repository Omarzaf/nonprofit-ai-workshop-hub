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

test('models section is tool-neutral and the reveal works', async ({ page, request }) => {
  await page.goto('http://127.0.0.1:4174/index.html');
  const text = await page.locator('#models').innerText();
  for (const gone of ['Haiku', 'Opus', 'Claude subagents', 'Nov 3, 2026']) expect(text, gone).not.toContain(gone);
  for (const p of ['small-model', 'large-model']) expect((await request.get(`http://127.0.0.1:4174/demo/${p}.html`)).status()).toBe(200);
  await page.click('[data-play="A"]');
  await page.click('[data-play="B"]');
  await expect(page.locator('#stageA iframe')).toHaveCount(1);
  await expect(page.locator('#stageB iframe')).toHaveCount(1);
  await page.click('#revealModels');
  await expect(page.locator('#labA')).toHaveText('Version A · a large model at high effort');
  await expect(page.locator('#labB')).toHaveText('Version B · a small, fast model at low effort');
});
