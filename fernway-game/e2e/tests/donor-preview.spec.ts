import { expect, test } from '@playwright/test';

const preview = 'http://127.0.0.1:4174/preview/donor/';

test('comparing lesson versions retains the learner’s decision and revision', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 830 });
  await page.goto(preview);
  await page.getByRole('link', { name: 'Review the records' }).click();
  await page.getByLabel('Keep for draft review').check();
  await page.getByLabel('What should your colleague check?').fill('Check the CRM.');
  await page.getByRole('button', { name: 'Check my decision' }).click();
  await expect(page.getByRole('heading', { name: 'Take another look at the record.' })).toBeFocused();
  await page.getByRole('button', { name: 'Revise handoff' }).click();
  await page.getByLabel('Remove from this appeal').check();
  await page.getByLabel('What should your colleague check?').fill('Stewardship should check stock gift G-51986.');
  await page.getByRole('button', { name: 'Check my decision' }).click();
  await page.getByRole('link', { name: 'Current', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Open current donor desk' })).toBeVisible();
  await page.getByRole('link', { name: 'Proposed', exact: true }).click();
  await page.getByText('Your handoff history', { exact: true }).click();
  await expect(page.locator('#attempts li')).toHaveCount(2);
  await expect(page.locator('#attempts li').first()).toContainText('Check the CRM.');
  await expect(page.locator('#attempts li').last()).toContainText('Stewardship should check stock gift G-51986.');
});

test('both comparison films and their descriptive transcripts work without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 740 } });
  try {
    const page = await context.newPage();
    await page.goto(preview);
    await page.getByRole('link', { name: 'Compare films' }).click();
    await expect(page.locator('video[controls]')).toHaveCount(2);
    await expect(page.locator('video track[kind="captions"][default]')).toHaveCount(2);
    await expect(page.locator('#controls')).toBeHidden();
    await page.getByRole('link', { name: 'Read the proposed film' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('The letter on hold');
    await page.getByRole('link', { name: 'Review the next donor letter' }).click();
    await expect(page).toHaveURL(/preview\/donor\/index\.html#work$/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  } finally {
    await context.close();
  }
});
