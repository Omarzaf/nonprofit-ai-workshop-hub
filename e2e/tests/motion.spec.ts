import { test, expect, Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function swipe(page: Page, sel: string, dx: number) {
  const b = (await page.locator(sel).boundingBox())!;
  const x = b.x + b.width / 2 - (dx > 0 ? b.width / 4 : -b.width / 4), y = b.y + b.height / 2;
  await page.mouse.move(x, y); await page.mouse.down();
  for (let k = 1; k <= 14; k++) { await page.mouse.move(x + (dx * k) / 14, y); await page.waitForTimeout(16); }
  await page.mouse.up();
}

test('bundle: badge counts, panel unfolds, swipe removes, undo restores', async ({ page }) => {
  await page.goto('/toolkit.html');
  await page.locator('#grid .card .add').nth(0).click();
  await page.locator('#grid .card .add').nth(1).click();
  await expect(page.locator('#bagCount')).toHaveText('2');
  await page.locator('#bagToggle').click();
  await expect(page.locator('#bagToggle')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#bagList li')).toHaveCount(2);
  await page.waitForTimeout(500);
  await swipe(page, '#bagList li >> nth=0', -260);
  await expect(page.locator('#bagCount')).toHaveText('1');
  const toast = page.locator('.toast2').filter({ hasText: 'Removed' });
  await expect(toast).toBeVisible();
  await toast.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('#bagCount')).toHaveText('2');
  await page.locator('#bagList .rm').first().click();
  await expect(page.locator('#bagCount')).toHaveText('1');
});

test('preview grows from its card and closes back to it', async ({ page }) => {
  await page.goto('/toolkit.html');
  await page.locator('#grid .card .open').first().click();
  await expect(page.locator('#sheet')).toBeVisible();
  await page.waitForTimeout(600);
  await page.keyboard.press('Escape');
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(page.locator('#grid .card').first()).toBeVisible();
});

test('pilot kit: swipe right marks a template done; the count rolls', async ({ page }) => {
  await page.goto('/toolkit.html#pilot-kit');
  await page.locator('.tpl').first().scrollIntoViewIfNeeded();
  await swipe(page, '.tpl >> nth=0', 260);
  await expect(page.locator('.tpl input').first()).toBeChecked();
  await expect(page.locator('#kitProgressText')).toHaveText('1 of 10 templates done');
});

test('course: lab done shows a toast whose undo works; ring and course count stay readable', async ({ page }) => {
  await page.goto('/labs.html');
  await page.locator('#done-0').scrollIntoViewIfNeeded();
  await page.locator('#done-0').check();
  await expect(page.locator('#ringText')).toHaveText('1/7');
  const toast = page.locator('.toast2').filter({ hasText: 'Lab marked done' });
  await expect(toast).toBeVisible();
  await toast.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('#done-0')).not.toBeChecked();
  await expect(page.locator('#ringText')).toHaveText('0/7');
  await expect(page.locator('#stopCount')).toHaveText(/^\d of 6 done$/);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`toasts and the open bundle pass axe with the system set to ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto('/toolkit.html');
    await page.locator('#grid .card .add').nth(0).click();
    await page.locator('#bagToggle').click();
    await page.locator('#bagList .rm').first().click();
    await expect(page.locator('.toast2')).toBeVisible();
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' | ')}`)).toEqual([]);
  });
}

test('one light look on every page, even with the system in dark mode or an old Green setting saved', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => localStorage.setItem('fernway-theme', 'dark'));
  for (const path of ['/index.html', '/labs.html', '/toolkit.html']) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(250, 251, 248)');
    await expect(page.getByRole('button', { name: 'Green' })).toHaveCount(0);
  }
});
