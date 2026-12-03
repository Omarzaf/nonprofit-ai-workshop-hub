import { expect, test } from '@playwright/test';
import { days, maxScore, open, playTo } from './helpers';

test('keyboard-only week reaches the card with the max score', async ({ page }) => {
  await open(page);
  const seen: string[] = [];
  await playTo(page, 'card-screen', undefined, (m) => seen.push(m));
  expect(seen.length).toBe(days.flatMap((d) => d.items).length);
  await expect(page.locator('.eow .big')).toHaveText(`${maxScore} of ${maxScore} points`);
  await expect(page.locator('#screen-title')).toHaveText('Your Fernway practice record');
  await expect(page.locator('#screen-title')).toBeFocused();
});

test('a marked draft still needs correction before approval', async ({ page }) => {
  await open(page);
  await playTo(page, 'item', 'tools-data');
  const item = days[0].items[0];
  const problem = item.paras.flat().find((part: { trap?: string }) => part.trap);
  await page.getByRole('button', { name: problem.text, exact: true }).press('Enter');
  await expect(page.locator('.score')).toHaveText(`10 of ${maxScore} points`);
  await page.keyboard.press('a');
  await expect(page.locator('.comic-screen')).toBeVisible();
  await expect(page.locator('.score')).toHaveText(`0 of ${maxScore} points`);
  await page.getByRole('button', { name: 'Rewind', exact: true }).press('Enter');
  await expect(page.locator('#screen-title')).toHaveText(item.title);
  await page.keyboard.press('s');
  await expect(page.locator('#screen-title')).toHaveText(days[0].items[1].title);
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
