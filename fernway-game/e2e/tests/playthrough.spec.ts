import { expect, test } from '@playwright/test';
import { days, maxScore, open, playTo } from './helpers';

test('keyboard-only week reaches the card with the max score', async ({ page }) => {
  await open(page);
  const seen: string[] = [];
  await playTo(page, 'card-screen', undefined, (m) => seen.push(m));
  expect(seen.length).toBe(days.flatMap((d) => d.items).length);
  await expect(page.locator('.eow .big')).toHaveText(`${maxScore} of ${maxScore} points`);
  await expect(page.locator('#screen-title')).toHaveText('Employee of the Week');
  await expect(page.locator('#screen-title')).toBeFocused();
});

test('New week asks before erasing progress, and Cancel returns focus', async ({ page }) => {
  await open(page);
  await playTo(page, 'morning', 'tuesday');
  await page.reload();
  const confirm = page.locator('#new-week-confirm');
  await expect(confirm).toBeHidden();
  await page.locator('#nw-own').focus();
  await page.keyboard.press('Enter');
  await expect(confirm).toBeVisible();
  await expect(confirm).toBeFocused();
  await page.getByRole('button', { name: 'Cancel' }).focus();
  await page.keyboard.press('Enter');
  await expect(confirm).toBeHidden();
  await expect(page.locator('#nw-own')).toBeFocused();
  await expect(page.getByRole('button', { name: 'Continue Tuesday' })).toBeVisible();
  await page.locator('#nw-own').focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Yes, start a new week' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#screen-title')).toHaveText('Monday: AI use policy');
});
