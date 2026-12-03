import { expect, test } from '@playwright/test';

const preview = 'http://127.0.0.1:4174/preview/donor/';

test('comparing lesson versions retains the learner’s decision and revision', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 830 });
  await page.goto(preview);
  await page.getByRole('link', { name: 'Go to practice' }).click();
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
    await page.getByRole('link', { name: 'Read the proposed film' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('The letter on hold');
    await page.getByRole('link', { name: 'Review the next donor letter' }).click();
    await expect(page).toHaveURL(/preview\/donor\/index\.html#work$/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  } finally {
    await context.close();
  }
});

for (const width of [320, 390]) {
  test(`at ${width}px the film hands the learner a fresh, readable case`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 830 });
    await page.goto(preview);
    const film = page.locator('#new-film');
    await expect(film).toHaveJSProperty('preload', 'metadata');
    await expect.poll(() => film.evaluate((el: HTMLVideoElement) => el.readyState)).toBeGreaterThanOrEqual(1);
    expect(await film.evaluate((el: HTMLVideoElement) => el.currentSrc)).toMatch(/\/film\/recut\.mp4$/);
    const spaceForControls = await film.evaluate((el: HTMLVideoElement) => {
      const pictureHeight = el.clientWidth * el.videoHeight / el.videoWidth;
      return el.clientHeight - pictureHeight;
    });
    expect(spaceForControls).toBeGreaterThanOrEqual(64);
    await expect(page.locator('.worked-gift')).toBeVisible();
    await expect(page.locator('.worked-gift')).toContainText('G-51979');
    await expect(page.locator('.worked-gift')).toContainText('$300');
    await page.screenshot({ path: testInfo.outputPath(`lesson-opening-${width}.png`) });
    await page.getByRole('link', { name: 'Go to practice' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#work-title')).toBeFocused();
    await expect(page.locator('#work-title')).toContainText('FW-10249');
    await expect(page.locator('#handoff-note')).toHaveValue('');
    await expect(page.locator('input[name="action"]:checked')).toHaveCount(0);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Compare the two records' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Constituent FW-10249' })).toBeFocused();
    const table = page.getByRole('table', { name: 'Source records for FW-10249' });
    await expect(table.getByRole('cell', { name: /G-51986/ })).toBeVisible();
    const row = table.getByRole('row', { name: /Gift date/ });
    const geometry = await row.locator('th, td').evaluateAll(cells => cells.map(cell => {
      const box = cell.getBoundingClientRect();
      return { x: box.x, y: box.y, bottom: box.bottom };
    }));
    expect(geometry[1].y).toBeGreaterThanOrEqual(geometry[0].bottom);
    expect(geometry[1].y).toBe(geometry[2].y);
    expect(geometry[2].x).toBeGreaterThan(geometry[1].x);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const imagePath = testInfo.outputPath(`practice-record-${width}.png`);
    await table.screenshot({ path: imagePath });
    await page.getByLabel('Hold for verification').check();
    await page.getByLabel('What should your colleague check?').fill('Ask stewardship for the share count.');
    await page.getByRole('button', { name: 'Check my decision' }).click();
    await page.getByRole('link', { name: 'Find the “Gift date” row' }).click();
    await expect(row.getByRole('rowheader')).toBeFocused();
    await page.getByRole('button', { name: 'Revise handoff' }).click();
    await expect(page.getByLabel('Hold for verification')).toBeFocused();
  });
}

for (const control of ['prompt', 'handoff']) {
  for (const outcome of ['success', 'failure']) {
    test(`a delayed ${control} copy ${outcome} cannot affect the next record`, async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', { value: {
          writeText() {
            return new Promise<void>((resolve, reject) => {
              window.addEventListener('test-copy-success', () => resolve(), { once: true });
              window.addEventListener('test-copy-failure', () => reject(new Error('Denied')), { once: true });
            });
          }
        } });
      });
      await page.goto(preview);
      if (control === 'prompt') {
        await page.getByText('Work this case in Claude or ChatGPT', { exact: true }).click();
      } else {
        await page.getByLabel('Remove from this appeal').check();
        await page.getByLabel('What should your colleague check?').fill('Check G-51986.');
        await page.getByRole('button', { name: 'Check my decision' }).click();
      }
      await page.locator(`#copy-${control}`).click();
      await page.getByText('Other practice records', { exact: true }).click();
      await page.getByLabel('Practice record', { exact: true }).selectOption('1');
      await page.evaluate(value => window.dispatchEvent(new Event('test-copy-' + value)), outcome);
      await expect(page.getByRole('heading', { name: 'Constituent FW-10001' })).toBeFocused();
      await expect(page.locator('#prompt-text')).toHaveValue(/FW-10001/);
      await expect(page.locator('#prompt-text')).not.toHaveValue(/G-51986/);
      await expect(page.locator('#prompt-status')).toBeEmpty();
      await expect(page.locator('#handoff-status')).toBeEmpty();
      await expect(page.locator('#handoff-fallback')).toBeHidden();
    });
  }
}

test('the transcript returns to the selected record and its handoff', async ({ page }) => {
  await page.goto(preview);
  await page.getByText('Other practice records', { exact: true }).click();
  await page.getByLabel('Practice record', { exact: true }).selectOption('2');
  await page.getByLabel('Hold for verification').check();
  await page.getByLabel('What should your colleague check?').fill('Records lead should find the identity crosswalk.');
  await page.getByRole('link', { name: 'Read the film', exact: true }).click();
  await expect(page).toHaveURL(/recut-transcript\.html\?case=EX-C-17$/);
  await page.getByRole('link', { name: 'Review the next donor letter' }).click();
  await expect(page.locator('#work-title')).toBeFocused();
  await expect(page.locator('#work-title')).toContainText('EX-C-17');
  await expect(page.getByLabel('Hold for verification')).toBeChecked();
  await expect(page.locator('#handoff-note')).toHaveValue('Records lead should find the identity crosswalk.');
  await page.getByRole('link', { name: 'Current', exact: true }).click();
  await page.getByRole('link', { name: 'Open current donor desk' }).click();
  await page.goBack();
  await page.getByRole('link', { name: 'Proposed', exact: true }).click();
  await expect(page.locator('#work-title')).toContainText('EX-C-17');
  await expect(page.getByLabel('Hold for verification')).toBeChecked();
});

test('an external practice-tool tab leaves the matching record and draft in place', async ({ page, context }) => {
  await context.route('https://claude.ai/**', route => route.fulfill({ contentType: 'text/html', body: '<title>Practice tool</title>' }));
  await page.goto(preview + '?case=FW-10001#work');
  await page.getByLabel('Keep for draft review').check();
  await page.getByLabel('What should your colleague check?').fill('Fundraising manager should check G-50004.');
  await page.getByText('Work this case in Claude or ChatGPT', { exact: true }).click();
  const tabPromise = context.waitForEvent('page');
  await page.getByRole('link', { name: /Open Claude/ }).click();
  const tab = await tabPromise;
  await expect(tab).toHaveTitle('Practice tool');
  await tab.close();
  await page.reload();
  await expect(page.locator('#work-title')).toContainText('FW-10001');
  await expect(page.locator('#handoff-note')).toHaveValue('Fundraising manager should check G-50004.');
  await expect(page.getByLabel('Keep for draft review')).toBeChecked();
});
