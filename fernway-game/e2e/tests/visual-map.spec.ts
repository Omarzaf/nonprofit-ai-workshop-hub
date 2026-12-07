import { expect, test } from '@playwright/test';

const entry = 'http://127.0.0.1:4174/practice/course-map.html';
const chapterCounts = new Map(Object.entries({
  '01': 2, '02': 2, '03': 3, '04': 2, '05a': 3, '05b': 3,
  '05c': 4, '05d': 3, '05e': 3, '05f': 3, '05g': 3, '06': 2
}));
const expected = [...chapterCounts].flatMap(([id, count]) =>
  Array.from({length: count}, (_, index) => id + '.' + (index + 1))
);
expected.push('05e.X1', '05e.X2', 'pilot');

for (const width of [320, 1024]) {
  test('all briefed activities render with their materials at ' + width, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewportSize({width, height: 900});
    await page.goto(entry);
    const jump = page.locator('#jump');
    const ids = await jump.locator('option').evaluateAll(options =>
      options.map(option => (option as HTMLOptionElement).value)
    );
    expect(ids.sort()).toEqual([...expected].sort());
    await page.getByRole('link', {name:'Work through the letter'}).click();
    for (const id of ids) {
      await jump.selectOption(id);
      await expect(page.locator('#steps [aria-current=step]')).toHaveAttribute('href', '#' + id);
      await expect(page.locator('#activity')).not.toBeEmpty();
      expect(await page.locator('#activity').innerText()).toMatch(/\S{3}/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if (id !== 'pilot') {
        const chapter = id.split('.')[0];
        await expect(page.locator('#media track')).toHaveAttribute('src','../videos/section-' + chapter + '.vtt');
        await expect(page.locator('#media a').first()).toHaveAttribute('href','../videos/transcripts/section-' + chapter + '.html');
      }
    }
    expect(errors).toEqual([]);
  });
}

test('donor shortlist reconciles, preserves hold reasons and applies channel restrictions', async ({page}) => {
  await page.goto(entry+'#05e.X1');
  const lanes = page.getByLabel('Inspect a queue');
  const person = page.getByLabel('Select a constituent');
  const counts = await lanes.locator('option').allTextContents();
  expect(counts.reduce((sum,line)=>sum+Number(line.split('·')[1]),0)).toBe(322);
  await lanes.selectOption('Gave in 2026');
  await person.selectOption('FW-10129');
  await expect(page.locator('#activity .sheet')).toContainText('G-51979');
  await lanes.selectOption('Hold');
  await person.selectOption('FW-10399');
  await expect(page.locator('#activity .sheet')).toContainText('Ledger history is incomplete');
  await page.getByLabel('Intended channel').selectOption('email');
  await person.selectOption('FW-10047');
  await expect(page.locator('#activity .sheet')).toContainText('Mail only');
});

test('reviewing a proposed contact requires both grounded sentences and the permitted channel', async ({page}) => {
  await page.goto(entry+'#05e.X2');
  await page.locator('#activity fieldset').nth(0).getByRole('button',{name:'Keep',exact:true}).click();
  await page.locator('#activity fieldset').nth(1).getByRole('button',{name:'Revise',exact:true}).click();
  await page.getByLabel('Review owner').selectOption('manager');
  await expect(page.locator('.receipt')).toContainText('Return for correction');
  await page.getByLabel('Draft channel').selectOption('mail');
  await expect(page.locator('.receipt')).toContainText('Ready for manual postal-draft review');
});

test('a pilot keeps unentered times unknown and counts staff review minutes', async ({page}) => {
  await page.goto(entry+'#pilot');
  const receipt=page.locator('#activity .receipt');
  await expect(receipt).toContainText('Enter all three time measurements');
  await page.getByLabel('Current method · total minutes').fill('12');
  await page.getByLabel('Trial · drafting minutes').fill('4');
  await page.getByLabel('Trial · review and correction minutes').fill('10');
  await expect(receipt).toContainText('14 min vs 12 min current · 2 min more');
  await page.getByLabel('Jump to an activity').selectOption('01.1');
  await page.getByLabel('Jump to an activity').selectOption('pilot');
  await expect(receipt).toContainText('14 min vs 12 min current');
});
