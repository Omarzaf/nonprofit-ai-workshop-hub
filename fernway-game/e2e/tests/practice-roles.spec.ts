import { expect, test, type Locator } from '@playwright/test';

test.use({ baseURL: process.env.FERNWAY_HUB_URL || 'http://127.0.0.1:4174' });
const route = '/practice/desks.html';
const policyKey = 'fernway.practice.note.v1.policy';

async function record(form: Locator, answer: string, owner: string) {
  await form.getByLabel('Decision and source evidence').fill(answer);
  await form.getByLabel('Next person and action').fill(owner);
  await form.getByRole('button', { name: 'Record my handoff' }).click();
}

test('the keyboard skip link retains all six active desk routes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  for (const slug of ['funders', 'grant', 'editor', 'board', 'workflow', 'policy']) {
    await page.goto(route + '#' + slug);
    const skip = page.getByRole('link', { name: 'Skip to the case' });
    await skip.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp('#' + slug + '$'));
    await expect(page.locator('#' + slug + '-title')).toBeFocused();
  }
  await page.getByRole('link', { name: 'Board reporting' }).click();
  await expect(page.locator('#board-title')).toBeFocused();
  await page.goBack();
  await expect(page.locator('#policy-title')).toBeFocused();
});

test('policy roles have independent prompts, working drafts, histories and storage choices', async ({ page }) => {
  await page.goto(route + '#policy');
  const policy = page.locator('#policy');
  const applicant = policy.locator('form[data-role="applicant"]');
  const reviewer = policy.locator('form[data-role="reviewer"]');
  const prompt = policy.locator('.prompt');
  const switchTo = (role: string) => policy.locator('input[value="' + role + '"]').check();
  await prompt.locator('summary').click();
  await expect(prompt.getByRole('button', { name: 'Copy case prompt' })).toBeVisible();
  await applicant.getByLabel('Decision and source evidence').fill('An unrecorded applicant draft.');
  await switchTo('reviewer');
  await expect(prompt).toBeHidden();
  await expect(policy.getByRole('button', { name: 'Copy case prompt' })).toHaveCount(0);
  await expect(reviewer.getByLabel('Decision and source evidence')).toHaveValue('');
  await record(reviewer, 'The reviewer writes the assessment independently.', 'The reviewer prepares feedback.');
  await expect(reviewer.locator('.receipts h4')).toHaveText('Foundation reviewer · First handoff');
  await switchTo('applicant');
  await expect(prompt.getByRole('button', { name: 'Copy case prompt' })).toBeVisible();
  await expect(applicant.getByLabel('Decision and source evidence')).toHaveValue('An unrecorded applicant draft.');
  await expect(applicant.locator('.receipts section')).toHaveCount(0);
  await record(applicant, 'Disclose the generated contribution.', 'Program lead checks the text.');
  await applicant.getByRole('button', { name: 'Save handoff on this device' }).click();
  expect(await page.evaluate(key => localStorage.getItem(key + '.reviewer'), policyKey)).toBeNull();
  await switchTo('reviewer');
  await expect(reviewer.getByLabel('Decision and source evidence')).toHaveValue('The reviewer writes the assessment independently.');
  await reviewer.getByRole('button', { name: 'Save handoff on this device' }).click();
  await record(reviewer, 'No assistant may assess this proposal.', 'The reviewer prepares feedback personally.');
  await page.reload();
  await expect(policy.locator('input[value="reviewer"]')).toBeChecked();
  await expect(reviewer.locator('.receipts h4')).toHaveText(['Foundation reviewer · First handoff', 'Foundation reviewer · Revision 1']);
  await reviewer.getByRole('button', { name: 'Forget saved handoff' }).click();
  await page.reload();
  await expect(policy.locator('input[value="applicant"]')).toBeChecked();
  await expect(applicant.locator('.receipts h4')).toHaveText('Applicant · First handoff');
  await switchTo('reviewer');
  await expect(reviewer.locator('.receipts section')).toHaveCount(0);
  await expect(reviewer.getByLabel('Decision and source evidence')).toHaveValue('');
});

test('older handoffs retain their unknown role and can be forgotten independently', async ({ page }) => {
  const old = JSON.stringify([{ answer: 'Older handoff with no recorded role.', owner: 'First reviewer.' }]);
  await page.goto(route + '#board');
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: policyKey, value: old });
  await page.goto(route + '#policy');
  await page.reload();
  const policy = page.locator('#policy');
  const legacy = policy.getByRole('heading', { name: 'Earlier policy handoffs · role not recorded' }).locator('..');
  await expect(legacy).toContainText('Older handoff with no recorded role.');
  for (const role of ['applicant', 'reviewer']) {
    await policy.locator('input[value="' + role + '"]').check();
    const form = policy.locator('form:visible');
    await expect(form.locator('.receipts section')).toHaveCount(0);
    await expect(form.getByLabel('Decision and source evidence')).toHaveValue('');
  }
  const reviewer = policy.locator('form:visible');
  await record(reviewer, 'My reviewer instruction.', 'The reviewer owns the reply.');
  await reviewer.getByRole('button', { name: 'Save handoff on this device' }).click();
  expect(await page.evaluate(key => localStorage.getItem(key), policyKey)).toBe(old);
  await legacy.getByRole('button', { name: 'Forget earlier saved handoffs' }).click();
  await page.reload();
  await expect(legacy).toHaveCount(0);
  await expect(reviewer.locator('.receipts')).toContainText('My reviewer instruction.');
});

test('the reviewer paper route hides the applicant prompt without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto(route + '#policy');
  const policy = page.locator('#policy');
  await policy.locator('input[value="reviewer"]').check();
  await expect(policy.locator('.reviewer-only')).toBeVisible();
  await expect(policy.locator('.prompt')).toBeHidden();
  await policy.locator('input[value="applicant"]').check();
  await expect(policy.locator('.prompt')).toBeVisible();
  await context.close();
});

test('reviewing the gala draft returns keyboard focus to the repeat-run action', async ({ page }) => {
  await page.goto(route + '#workflow');
  await page.locator('#permission').selectOption('draft');
  const run = page.locator('#run');
  await run.press('Enter');
  await page.locator('#review').press('Enter');
  await expect(run).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#run-status')).toContainText('0 new queue items. 2 already in the queue.');
});
