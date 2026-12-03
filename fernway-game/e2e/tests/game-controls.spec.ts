import { expect, test } from '@playwright/test';
import { open, playTo } from './helpers';

test('each Wednesday plan identifies its group in the buttons list', async ({ page }) => {
  await open(page);
  await playTo(page, 'item', 'winback-list');
  const table = page.getByRole('table', { name: /Win-back queue/ });
  const groups = await table.getByRole('rowheader').allTextContents();
  expect(groups).toHaveLength(8);
  for (const group of groups) {
    await expect(table.getByRole('rowheader', { name: group, exact: true })).toHaveCount(1);
    const plan = table.getByRole('button', { name: `Email win-back ask, Pip's plan for ${group}`, exact: true });
    await expect(plan).toHaveText('Email win-back ask');
  }
  const flagged = table.getByRole('button', { name: "Email win-back ask, Pip's plan for Do not email", exact: true });
  await flagged.press('Space');
  await expect(flagged).toHaveAttribute('aria-pressed', 'true');
  await expect(table.getByRole('button', { name: "Email win-back ask, Pip's plan for Mail only", exact: true })).toHaveAttribute('aria-pressed', 'false');
});

test('shortcut hints and assistive metadata follow the live setting', async ({ page }) => {
  await open(page);
  await playTo(page, 'item', 'tools-data');
  const heading = page.locator('#screen-title');
  const original = await heading.innerText();
  const toggle = page.getByRole('button', { name: 'Settings', exact: true });
  await toggle.click();
  await page.locator('#set-guided-mode').check();
  await page.locator('#set-keyboard-shortcuts').uncheck();
  await page.getByRole('button', { name: 'Close settings' }).click();
  const stamps = page.getByRole('group', { name: 'Stamp the draft' });
  await expect(stamps.getByRole('button', { name: 'Approve', exact: true })).toBeVisible();
  await expect(stamps.getByRole('button', { name: 'Send back', exact: true })).toBeVisible();
  await expect(stamps.locator('[aria-keyshortcuts], kbd')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Skip to the guide', exact: true })).toHaveCount(1);
  await heading.focus();
  for (const key of ['a', 's', 'g']) await page.keyboard.press(key);
  await expect(heading).toHaveText(original);
  await expect(heading).toBeFocused();
  await toggle.click();
  await page.locator('#set-keyboard-shortcuts').check();
  await page.getByRole('button', { name: 'Close settings' }).click();
  await expect(stamps.locator('.approve')).toHaveAttribute('aria-keyshortcuts', 'A');
  await expect(stamps.locator('.send-back')).toHaveAttribute('aria-keyshortcuts', 'S');
  await expect(stamps.locator('kbd')).toHaveText(['A', 'S']);
  await page.keyboard.press('g');
  await expect(page.locator('#guide')).toBeFocused();
  await page.keyboard.press('a');
  await expect(page.locator('.comic-screen')).toBeVisible();
});

test('closing the settings drawer cancels an armed reset', async ({ page }) => {
  await open(page);
  await playTo(page, 'item', 'tools-data');
  const title = await page.locator('#screen-title').innerText();
  const toggle = page.getByRole('button', { name: 'Settings', exact: true });
  const drawer = page.locator('#settings');
  const reset = drawer.getByRole('button', { name: 'Reset progress', exact: true });
  const armed = drawer.getByRole('button', { name: 'Press again to erase your week', exact: true });
  await toggle.click();
  await page.locator('#set-keyboard-shortcuts').uncheck();
  for (const exit of ['close', 'toggle', 'escape']) {
    await reset.click();
    await expect(armed).toBeVisible();
    if (exit === 'escape') await page.keyboard.press('Escape');
    else if (exit === 'toggle') await toggle.click();
    else await drawer.getByRole('button', { name: 'Close settings' }).click();
    await expect(drawer).toBeHidden();
    await expect(toggle).toBeFocused();
    await toggle.click();
    await expect(reset).toBeVisible();
    await expect(page.locator('#screen-title')).toHaveText(title);
  }
  await reset.click();
  await expect(page.locator('#screen-title')).toHaveText(title);
  await armed.click();
  await expect(page.locator('#screen-title')).toHaveText('Welcome to Fernway');
});
