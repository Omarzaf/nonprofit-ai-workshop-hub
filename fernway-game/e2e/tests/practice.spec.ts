import { expect, test } from '@playwright/test';

const hub = 'http://127.0.0.1:4174/';
const slugs = ['policy', 'funders', 'grant', 'editor', 'board', 'workflow'];

test('seven jobs are reachable at phone width with independent paper routes', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 740 } });
  const page = await context.newPage();
  await page.goto(hub);
  await expect(page.locator('#map .jobs a')).toHaveCount(7);
  for (const slug of slugs) {
    await page.locator('#map .jobs a[href$="#' + slug + '"]').click();
    const desk = page.locator('section#' + slug);
    await expect(desk.locator('.task')).toBeVisible();
    await expect(desk.locator('.key summary')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.goto(hub + '#map');
  }
  await page.locator('#map .jobs a[href$="donors.html"]').click();
  await expect(page.locator('.case:visible')).toHaveCount(3);
  await expect(page.getByRole('heading', { name: 'Paper or text route' })).toBeVisible();
  await context.close();
});

test('donor decisions and revisions carry into the Friday queue only after saving', async ({ page }) => {
  await page.goto(hub + 'practice/donors.html');
  const form = page.locator('#decision-form');
  await form.locator('[name="disposition"][value="keep"]').check();
  await form.locator('[name="evidence"][value="crm"]').check();
  await form.locator('[name="next"][value="manager"]').check();
  await form.getByRole('button', { name: 'Record my decision' }).click();
  await expect(page.locator('#feedback-title')).toContainText('Compare your handoff');
  await page.getByRole('button', { name: 'Revisit my decision' }).click();
  await form.locator('[name="disposition"][value="remove"]').check();
  await form.locator('[name="evidence"][value="match"]').check();
  await form.locator('[name="next"][value="steward"]').check();
  await form.locator('#note').fill('Security description missing.');
  await form.getByRole('button', { name: 'Record my decision' }).click();
  expect(await page.evaluate(() => localStorage.getItem('fernway.practice.donor-handoff.v1'))).toBeNull();
  await page.getByRole('button', { name: 'Save recorded decisions' }).click();
  await page.getByRole('link', { name: 'Continue to the Friday' }).click();
  const handoff = page.locator('#carried-handoff');
  await expect(handoff).toContainText('First handoff · Keep for draft review');
  await expect(handoff).toContainText('Latest revision · Remove from this list');
  await expect(handoff).toContainText('Security description missing.');
  await page.locator('#permission').selectOption('send');
  await page.locator('#run').click();
  await expect(page.locator('#run-status')).toContainText('Run stopped');
  await page.locator('#permission').selectOption('draft');
  await page.locator('#run').click();
  await expect(page.locator('#queue-items li')).toHaveCount(2);
  await page.locator('#review').click();
  await page.locator('#run').click();
  await expect(page.locator('#run-status')).toHaveText('0 new queue items. 2 already in the queue. 1 already acknowledged. Zero messages sent.');
  await expect(page.locator('#queue-items')).toContainText('Reviewed internally');
});

test('a handoff keeps first and revised text, including after an opted-in reload', async ({ page }) => {
  await page.goto(hub + 'practice/desks.html#board');
  const form = page.locator('#board form');
  await form.getByLabel('Decision and source evidence').fill('First wording for finance.');
  await form.getByLabel('Next person and action').fill('Finance opens award 0219101.');
  await form.getByRole('button', { name: 'Record my handoff' }).click();
  await form.getByLabel('Decision and source evidence').fill('$24,486 obligated on the standard grant.');
  await form.getByRole('button', { name: 'Record my handoff' }).click();
  await form.getByRole('button', { name: 'Save handoff on this device' }).click();
  await page.reload();
  await expect(form.locator('.receipts section')).toHaveCount(2);
  await expect(form.locator('.receipts section').first()).toContainText('First wording');
  await expect(form.locator('.receipts section').last()).toContainText('$24,486');
  await form.getByRole('button', { name: 'Forget saved handoff' }).click();
  await page.reload();
  await expect(form.locator('.receipts section')).toHaveCount(0);
});
