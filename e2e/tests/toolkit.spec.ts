import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

for (const scheme of ['light', 'dark'] as const) {
  test(`toolkit has no axe violations in ${scheme}, on every tab and in the preview`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' }); await page.addInitScript(t => localStorage.setItem('fernway-theme', t), scheme);
    await page.goto('/toolkit.html');
    const check = async () => {
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' | ')}`)).toEqual([]);
    };
    await check();
    await page.locator('.card .add').first().click();
    await check();
    await page.getByRole('tab', { name: /AI pilot kit/ }).click(); await check();
    await page.getByRole('tab', { name: /Fundraising platform/ }).click();
    await page.locator('#fit [data-v="1"]').first().click(); await check();
    await page.getByRole('tab', { name: /AI skills/ }).click();
    await page.locator('.card .open').first().click();
    await expect(page.locator('#mdBox h2, #mdBox h3, #mdBox p').first()).toBeVisible();
    await check();
  });
}

test('toolkit search, filter, preview keyboard and downloads work', async ({ page }) => {
  await page.goto('/toolkit.html');
  await expect(page.locator('#grid .card')).toHaveCount(102);
  await page.keyboard.press('/');
  await page.keyboard.type('board');
  await expect(page.locator('#resultLine')).toContainText('match');
  const n = await page.locator('#grid .card').count();
  expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(102);
  await page.locator('.card .open').first().click();
  await expect(page.locator('#sheet')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#sheet')).toBeHidden();
  for (const href of await page.locator('a[download]').evaluateAll(as => as.map(a => a.getAttribute('href')))) {
    const r = await page.request.get('/' + href); expect(r.status(), href!).toBe(200);
  }
  await page.goto('/toolkit.html#pilot-kit');
  await expect(page.locator('#pilot-kit')).toBeVisible();
});

test('toolkit has no horizontal scroll at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const h of ['', '#pilot-kit', '#platform']) {
    await page.goto('/toolkit.html' + h);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  }
});
