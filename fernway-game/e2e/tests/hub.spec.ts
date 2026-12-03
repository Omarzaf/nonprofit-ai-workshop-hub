import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Hub page at the repo root, served on :4174 (see playwright.config.ts).
for (const width of [1280, 375]) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`hub axe @${width} ${colorScheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme });
      await page.goto('http://127.0.0.1:4174/index.html');
      const { violations } = await new AxeBuilder({ page }).analyze();
      const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      // One line per rule and distinct message, with the first matching selector.
      const lines = bad.flatMap((v) => [...new Map(v.nodes.map((n) => [n.any[0]?.message ?? '', `${v.id}: ${n.target.join(' ')} ${n.any[0]?.message ?? n.html.slice(0, 60)}`])).values()]);
      expect(lines).toEqual([]);
    });
  }
}

test('hub is self-paced: entry links present, event material gone', async ({ page }) => {
  await page.goto('http://127.0.0.1:4174/index.html');
  await expect(page.locator('a[href="./play/"]').first()).toBeVisible();
  await expect(page.locator('a[href="#trailer"]').first()).toBeVisible();
  await expect(page.locator('#trailer video[controls] track[kind="captions"]')).toHaveCount(1);
  const html = await page.content();
  for (const gone of ['Crystal Drive', '8:40', 'this morning', 'Session 1', 'Wi-Fi', 'seat card']) {
    expect(html, gone).not.toContain(gone);
  }
});

test('models section is tool-neutral and the reveal works', async ({ page, request }) => {
  await page.goto('http://127.0.0.1:4174/index.html');
  const text = await page.locator('#models').innerText();
  for (const gone of ['Haiku', 'Opus', 'Claude subagents', 'Nov 3, 2026']) expect(text, gone).not.toContain(gone);
  for (const p of ['small-model', 'large-model']) expect((await request.get(`http://127.0.0.1:4174/demo/${p}.html`)).status()).toBe(200);
  await page.click('[data-play="A"]');
  await page.click('[data-play="B"]');
  await expect(page.locator('#stageA iframe')).toHaveCount(1);
  await expect(page.locator('#stageB iframe')).toHaveCount(1);
  await page.click('#revealModels');
  await expect(page.locator('#labA')).toHaveText('Version A · a large model at high effort');
  await expect(page.locator('#labB')).toHaveText('Version B · a small, fast model at low effort');
});

const SECTIONS = ['kit', 'sort', 'trifecta', 'models', 'prompts', 'sources'];

test('a revealed sorter answer follows the learner’s current selection', async ({ page }) => {
  await page.goto('http://127.0.0.1:4174/index.html#sort');
  const task = page.locator('#sorter .card').first();
  await task.getByRole('button', { name: 'Fixed automation' }).click();
  await expect(task.locator('.reveal')).toBeHidden();
  await task.getByRole('button', { name: 'Reveal' }).click();
  await expect(task.locator('.reveal')).toContainText('You picked the same.');
  await task.getByRole('button', { name: 'Person' }).press('Enter');
  await expect(task.locator('.reveal')).toContainText('You picked Person.');
  await expect(task.locator('.reveal')).not.toContainText('You picked the same.');
  await expect(page.locator('#sorter .card').nth(1).locator('.reveal')).toBeHidden();
});

test('playing another course film pauses the previous one at its current position', async ({ page }) => {
  await page.goto('http://127.0.0.1:4174/index.html');
  await page.locator('[data-video="01"] video').waitFor();
  await page.locator('h1').click();
  const trailer = page.locator('#trailer video');
  const lesson = page.locator('[data-video="01"] video');
  await trailer.evaluate((video: HTMLVideoElement) => video.play());
  await expect.poll(() => trailer.evaluate((video: HTMLVideoElement) => video.currentTime)).toBeGreaterThan(0.1);
  await lesson.evaluate((video: HTMLVideoElement) => video.play());
  await expect.poll(() => trailer.evaluate((video: HTMLVideoElement) => video.paused)).toBe(true);
  expect(await trailer.evaluate((video: HTMLVideoElement) => video.currentTime)).toBeGreaterThan(0.1);
  expect(await lesson.evaluate((video: HTMLVideoElement) => video.paused)).toBe(false);
});

test('the animation can be retried after the server returns an error', async ({ page }) => {
  await page.route('**/demo/large-model.html', route => route.fulfill({ status: 404, body: 'File not found' }));
  await page.goto('http://127.0.0.1:4174/index.html#models');
  await page.getByRole('button', { name: 'Play version A' }).press('Enter');
  const retry = page.getByRole('button', { name: 'Couldn’t load. Try again' });
  await expect(retry).toBeEnabled();
  await expect(page.locator('#stageA iframe')).toHaveCount(0);
  await page.unroute('**/demo/large-model.html');
  await retry.press('Enter');
  await expect(page.frameLocator('#stageA iframe').getByRole('button', { name: 'Replay animation' })).toBeAttached();
});

test('course map links to the six sections in order', async ({ page }) => {
  await page.goto('http://127.0.0.1:4174/index.html');
  const links = page.locator('#map ol > li > a');
  await expect(links).toHaveCount(6);
  expect(await links.evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(SECTIONS.map((id) => `#${id}`));
  for (const id of SECTIONS) await expect(page.locator(`section#${id}`)).toHaveCount(1);
});

test('each section has a video slot that shows a placeholder when the file is missing', async ({ page }) => {
  await page.route('**/videos/manifest.json', r => r.fulfill({ json: [] }));
  await page.goto('http://127.0.0.1:4174/index.html');
  const ids = ['01', '02', '03', '04', '05a', '05b', '05c', '05d', '05e', '05f', '05g', '06'];
  await expect(page.locator('.vslot')).toHaveCount(ids.length);
  expect(await page.locator('.vslot').evaluateAll((s) => s.map((e) => (e as HTMLElement).dataset.video))).toEqual(ids);
  for (const id of SECTIONS) {
    const slot = page.locator(`#${id} .vslot`);
    await expect(slot).toHaveCount(id === 'prompts' ? 7 : 1);
    await expect(slot.first()).toContainText('Video coming soon');
  }
  await expect(page.locator('.vslot video')).toHaveCount(0);
});

test('each lab has its own video slot, ids 05a to 05g in lab order', async ({ page }) => {
  await page.route('**/videos/manifest.json', r => r.fulfill({ json: ['05c'] }));
  await page.goto('http://127.0.0.1:4174/index.html');
  const labs = page.locator('#labs .lab');
  await expect(labs).toHaveCount(7);
  const lab2 = labs.nth(2);
  await expect(lab2.locator('h3')).toHaveText('Lab 2 · Make a draft funder-ready');
  await expect(lab2.locator('.vslot video source')).toHaveAttribute('src', 'videos/section-05c.mp4');
  await expect(lab2.locator('.vslot video')).toHaveAttribute('aria-label', 'Lab 2 · Make a draft funder-ready video');
  await expect(labs.nth(0).locator('.vslot')).toContainText('Video coming soon');
});

test('a section listed in videos/manifest.json gets a captioned player', async ({ page }) => {
  await page.route('**/videos/manifest.json', r => r.fulfill({ json: ['02'] }));
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://127.0.0.1:4174/index.html');
  await expect(page.locator('#sort .vslot video source')).toHaveAttribute('src', 'videos/section-02.mp4');
  await expect(page.locator('#sort .vslot track[kind="captions"]')).toHaveAttribute('src', 'videos/section-02.vtt');
  await expect(page.locator('#kit .vslot')).toContainText('Video coming soon');
});

test('hub loads with no console errors when no videos exist', async ({ page }) => {
  await page.route('**/videos/manifest.json', r => r.fulfill({ json: [] }));
  const errors: string[] = [];
  // The trailer MP4 lives on the trailer branch (PR #7), so its 404 is expected here.
  page.on('console', m => { if (m.type() === 'error') errors.push(m.location().url || m.text()); });
  await page.goto('http://127.0.0.1:4174/index.html', { waitUntil: 'networkidle' });
  expect(errors.filter(u => !/favicon|fernway-trailer-1080p/.test(u))).toEqual([]);
});

test('every video in the shipped manifest plays with its English captions, no console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.location().url || m.text()); });
  await page.goto('http://127.0.0.1:4174/index.html', { waitUntil: 'networkidle' });
  const ids: string[] = await (await page.request.get('http://127.0.0.1:4174/videos/manifest.json')).json();
  expect(ids).toEqual(['01', '02', '03', '04', '05a', '05b', '05c', '05d', '05e', '05f', '05g', '06']);
  for (const id of ids) {
    const r = await page.locator(`.vslot[data-video="${id}"] video`).evaluate(async (v: HTMLVideoElement) => {
      v.muted = true;
      await v.play();
      await new Promise(res => setTimeout(res, 1500));
      v.pause();
      const t = v.textTracks[0];
      return { time: v.currentTime, w: v.videoWidth, h: v.videoHeight, label: t?.label, mode: t?.mode, cues: t?.cues?.length ?? 0 };
    });
    expect(r.time, id).toBeGreaterThan(0.5);
    expect([r.w, r.h], id).toEqual([1280, 720]);
    expect([r.label, r.mode], id).toEqual(['English', 'showing']);
    expect(r.cues, id).toBeGreaterThan(0);
  }
  expect(errors.filter(u => !/favicon|fernway-trailer-1080p/.test(u))).toEqual([]);
});

test('hub has no horizontal scroll at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('http://127.0.0.1:4174/index.html');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('phone nav menu opens and closes by keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('http://127.0.0.1:4174/index.html');
  const btn = page.locator('.menu-btn');
  await expect(page.locator('#tocList')).toBeHidden();
  await btn.focus();
  await page.keyboard.press('Enter');
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#tocList')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#tocList')).toBeHidden();
});

// Baselines on purpose: the hub redesign, then the 12 section players. Videos are masked so frames never flake.
for (const width of [1280, 375]) {
  test(`hub screenshot @${width} light`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('http://127.0.0.1:4174/index.html');
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`hub-${width}.png`, { fullPage: true, mask: [page.locator('video')] });
  });
}
