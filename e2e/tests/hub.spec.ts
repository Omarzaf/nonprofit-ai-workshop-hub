import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// The course: a home page plus one page per stop, in this order.
const STOPS = [
  { file: 'sample-kit.html', id: 'kit', name: 'Sample kit' },
  { file: 'agent-or-not.html', id: 'sort', name: 'Agent or not' },
  { file: 'trifecta-check.html', id: 'trifecta', name: 'Trifecta check' },
  { file: 'two-models.html', id: 'models', name: 'Two models' },
  { file: 'labs.html', id: 'prompts', name: 'Prompts and labs' },
  { file: 'sources.html', id: 'sources', name: 'Sources' },
];
const LABS = ['lab-start.html', 'lab-1.html', 'lab-2.html', 'lab-3.html', 'lab-4.html', 'lab-5.html', 'lab-6.html'];
const PAGES = ['index.html', ...STOPS.map((s) => s.file), ...LABS];

for (const width of [1280, 375]) {
  for (const path of PAGES) {
    test(`axe @${width} ${path}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/' + path);
      const { violations } = await new AxeBuilder({ page }).analyze();
      const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      const lines = bad.flatMap((v) => [...new Map(v.nodes.map((n) => [n.any[0]?.message ?? '', `${v.id}: ${n.target.join(' ')} ${n.any[0]?.message ?? n.html.slice(0, 60)}`])).values()]);
      expect(lines).toEqual([]);
    });
  }
}

test('every page has one h1, the course header, the progress bar and the footer', async ({ page }) => {
  for (const path of PAGES) {
    await page.goto('/' + path);
    await expect(page.locator('h1'), path).toHaveCount(1);
    await expect(page.locator('header.site .brand'), path).toHaveText('A Week at Fernway');
    expect(await page.content(), path).not.toMatch(/learning ?journey/i);
    await expect(page.locator('.cb-steps a'), path).toHaveCount(6);
    await expect(page.locator('footer.site-foot .sf-links a[href="toolkit.html"]'), path).toHaveCount(1);
  }
});

test('the header button starts the course, then picks up at the next unfinished stop', async ({ page }) => {
  await page.goto('/labs.html');
  await expect(page.locator('.site .book')).toHaveText('Start the course');
  await expect(page.locator('.site .book')).toHaveAttribute('href', 'sample-kit.html');
  await page.goto('/sample-kit.html');
  await page.locator('#markDone').click();
  await expect(page.locator('.site .book')).toHaveText('Continue the course');
  await expect(page.locator('.site .book')).toHaveAttribute('href', 'agent-or-not.html');
});

test('the course map on the home page links to the six stop pages in order', async ({ page }) => {
  await page.goto('/index.html');
  const links = page.locator('#map ol.path-stops > li > a');
  await expect(links).toHaveCount(6);
  expect(await links.evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(STOPS.map((s) => s.file));
  for (const s of STOPS) {
    await page.goto('/' + s.file);
    await expect(page.locator(`section#${s.id}.stop`)).toHaveCount(1);
    await expect(page.locator(`.cb-steps a[href="${s.file}"]`)).toHaveAttribute('aria-current', 'page');
  }
});

test('links to the old one-page course land on the right stop', async ({ page }) => {
  for (const s of STOPS) {
    await page.goto('/index.html#' + s.id);
    await expect(page).toHaveURL(new RegExp(s.file.replace('.', '\\.') + '$'));
  }
});

test('mark done moves on, ticks the course bar, and the toast can undo it', async ({ page }) => {
  await page.goto('/index.html');
  await expect(page.locator('#continueBtn')).toHaveText('Start with stop 1');
  await page.goto('/agent-or-not.html');
  await expect(page.locator('#markDone')).toHaveText('Mark done and go to stop 3');
  await page.locator('#markDone').click();
  await expect(page).toHaveURL(/trifecta-check\.html$/);
  await expect(page.locator('.cb-steps a[data-step="2"]')).toHaveClass(/done/);
  await expect(page.locator('#stopCount')).toHaveText('1 of 6 done');
  const toast = page.locator('.toast2').filter({ hasText: 'Stop 2 marked done' });
  await expect(toast).toBeVisible();
  await page.goto('/index.html');
  await expect(page.locator('#continueBtn')).toHaveText('Continue with stop 1: Sample kit');
  await expect(page.locator('#map li').nth(1)).toHaveClass(/reached/);
  await page.goto('/agent-or-not.html');
  await expect(page.locator('#markDone')).toHaveText('Go to stop 3');
  await page.getByRole('button', { name: 'Mark as not done' }).click();
  await expect(page.locator('#markDone')).toHaveText('Mark done and go to stop 3');
  await expect(page.locator('#stopCount')).toHaveText('0 of 6 done');
});

test('finishing the last stop goes home and the button points at the toolkit', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('fernway-stops-done', '[1,2,3,4,5]'); sessionStorage.setItem('seeded', '1'); } });
  await page.goto('/sources.html');
  await expect(page.locator('#markDone')).toHaveText('Mark done and finish the course');
  await page.locator('#markDone').click();
  await expect(page).toHaveURL(/index\.html$/);
  await expect(page.locator('#continueBtn')).toHaveText('Open the free toolkit');
  await expect(page.locator('.toast2').filter({ hasText: 'Course finished' })).toBeVisible();
});

test('models stop is tool-neutral and the reveal works', async ({ page, request }) => {
  await page.goto('/two-models.html');
  const text = await page.locator('#models').innerText();
  for (const gone of ['Haiku', 'Opus', 'Claude subagents', 'Nov 3, 2026']) expect(text, gone).not.toContain(gone);
  for (const p of ['small-model', 'large-model']) expect((await request.get(`/demo/${p}.html`)).status()).toBe(200);
  await page.click('[data-play="A"]');
  await page.click('[data-play="B"]');
  for (const stage of ['#stageA', '#stageB']) {
    await expect(page.frameLocator(stage + ' iframe').locator('canvas')).toBeVisible();
  }
  await page.click('#revealModels');
  await expect(page.locator('#labA')).toHaveText('Version A · a large model at high effort');
  await expect(page.locator('#labB')).toHaveText('Version B · a small, fast model at low effort');
});

test('each stop and each lab page has its video slot, with a placeholder when the file is missing', async ({ page }) => {
  await page.route('**/videos/manifest.json', (r) => r.fulfill({ json: [] }));
  const ids: string[] = [];
  for (const path of [...STOPS.map((s) => s.file).filter((f) => f !== 'labs.html'), ...LABS]) {
    await page.goto('/' + path);
    const slots = page.locator('.vslot');
    await expect(slots, path).toHaveCount(1);
    await expect(slots.first()).toContainText('Video coming soon');
    ids.push(await slots.first().evaluate((x) => (x as HTMLElement).dataset.video!));
  }
  expect(ids.sort()).toEqual(['01', '02', '03', '04', '05a', '05b', '05c', '05d', '05e', '05f', '05g', '06']);
});

test('the labs page lists all seven labs, and each lab page has its own video', async ({ page }) => {
  await page.route('**/videos/manifest.json', (r) => r.fulfill({ json: ['05c'] }));
  await page.goto('/labs.html');
  const cards = page.locator('#labs .lab-card');
  await expect(cards).toHaveCount(7);
  expect(await cards.locator('.card-btn').evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(LABS);
  await page.goto('/lab-2.html');
  await expect(page.locator('h1')).toHaveText('Make a draft funder-ready');
  await expect(page.locator('.vslot video source')).toHaveAttribute('src', 'videos/section-05c.mp4');
  await expect(page.locator('.vslot video')).toHaveAttribute('aria-label', 'Lab 2 · Make a draft funder-ready video');
  await expect(page.locator('.pcard')).toHaveCount(4);
});

test('marking a lab done moves to the next lab and shows on the labs page', async ({ page }) => {
  await page.goto('/lab-start.html');
  await expect(page.locator('#labDone')).toHaveText('Mark done and go to lab 1');
  await page.locator('#labDone').click();
  await expect(page).toHaveURL(/lab-1\.html$/);
  await expect(page.locator('.toast2').filter({ hasText: 'The start lab marked done' })).toBeVisible();
  await page.goto('/labs.html');
  await expect(page.locator('#ringText')).toHaveText('1/7');
  await expect(page.locator('.lab-card[data-lab="0"]')).toHaveClass(/done/);
  await expect(page.locator('.lab-card[data-lab="1"] .tag.st')).toHaveText('Up next');
  await page.goto('/lab-6.html');
  await expect(page.locator('#labDone')).toHaveText('Mark done and go back to all labs');
});

test('the home page has a card for each stop that follows your progress', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('fernway-stops-done', '[1]'));
  await page.goto('/index.html');
  const cards = page.locator('.scards .scard');
  await expect(cards).toHaveCount(6);
  await expect(cards.nth(0).locator('.tag.st')).toHaveText('Done');
  await expect(cards.nth(1).locator('.card-btn')).toHaveText('Continue with stop 2');
  await expect(cards.nth(3).locator('.card-btn')).toHaveText('Open stop 4');
});

test('a stop listed in videos/manifest.json gets a captioned player', async ({ page }) => {
  await page.route('**/videos/manifest.json', (r) => r.fulfill({ json: ['02'] }));
  await page.goto('/agent-or-not.html');
  await expect(page.locator('#sort .vslot video source')).toHaveAttribute('src', 'videos/section-02.mp4');
  await expect(page.locator('#sort .vslot track[kind="captions"]')).toHaveAttribute('src', 'videos/section-02.vtt');
  await page.goto('/sample-kit.html');
  await expect(page.locator('#kit .vslot')).toContainText('Video coming soon');
});

test('every page loads without errors, and each local link and media file resolves', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  const files = new Set<string>();
  for (const path of PAGES) {
    await page.goto('/' + path);
    // the video players are added once videos/manifest.json has loaded (the test server can't serve partial video, so don't wait for the network to go quiet)
    await expect(page.locator('.vslot:not(.ready):not(.empty)'), path).toHaveCount(0);
    const found = await page.evaluate(() => {
      const files: string[] = [], missing: string[] = [];
      for (const [selector, attribute] of [['a[href]', 'href'], ['[src]', 'src'], ['[poster]', 'poster'], ['link[href]', 'href']]) {
        for (const element of document.querySelectorAll(selector)) {
          const url = new URL(element.getAttribute(attribute)!, document.baseURI);
          if (url.origin !== location.origin) continue;
          if (url.pathname === location.pathname) { if (url.hash && !document.getElementById(decodeURIComponent(url.hash.slice(1)))) missing.push(url.hash); }
          else files.push(url.pathname + url.search);
        }
      }
      return { files, missing };
    });
    expect(found.missing, path).toEqual([]);
    found.files.forEach((f) => files.add(f));
  }
  for (const file of files) expect((await request.head(file)).ok(), file).toBe(true);
  expect(errors).toEqual([]);
});

test('every video in the shipped manifest plays with its English captions, no console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.location().url || m.text()); });
  const ids: string[] = await (await page.request.get('/videos/manifest.json')).json();
  expect(ids).toEqual(['01', '02', '03', '04', '05a', '05b', '05c', '05d', '05e', '05f', '05g', '06']);
  for (const path of PAGES.filter((p) => p !== 'index.html')) {
    await page.goto('/' + path);
    await expect(page.locator('.vslot:not(.ready)')).toHaveCount(0);
    for (const id of await page.locator('.vslot').evaluateAll((e) => e.map((x) => (x as HTMLElement).dataset.video!))) {
      const r = await page.locator(`.vslot[data-video="${id}"] video`).evaluate(async (v: HTMLVideoElement) => {
        v.muted = true;
        await v.play();
        await new Promise<void>((resolve) => { const next = () => (v.currentTime > 0.5 ? resolve() : v.addEventListener('timeupdate', next, { once: true })); next(); });
        v.pause();
        const t = v.textTracks[0], el = v.querySelector('track') as HTMLTrackElement;
        t.mode = 'hidden';
        await new Promise<void>((resolve) => (el.readyState === 2 ? resolve() : el.addEventListener('load', () => resolve(), { once: true })));
        return { time: v.currentTime, w: v.videoWidth, h: v.videoHeight, label: t?.label, cues: t?.cues?.length ?? 0 };
      });
      expect(r.time, id).toBeGreaterThan(0.5);
      expect([r.w, r.h], id).toEqual([1280, 720]);
      expect(r.label, id).toBe('English');
      expect(r.cues, id).toBeGreaterThan(0);
    }
  }
  expect(errors).toEqual([]);
});

test('no page scrolls sideways at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const path of PAGES) {
    await page.goto('/' + path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(360);
  }
});

test('the menu opens and closes by keyboard on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/index.html');
  const btn = page.locator('.site-menu');
  await expect(page.locator('#siteNav')).toBeHidden();
  await btn.focus();
  await page.keyboard.press('Enter');
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#siteNav')).toBeVisible();
  await expect(page.locator('#siteNav').getByRole('link', { name: 'Free toolkit' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#siteNav')).toBeHidden();
});

// Capture the course home in macOS Chrome. Mask video frames for a stable comparison.
// Run once with --update-snapshots on a Mac after this redesign to record new reference images.
for (const width of [1280, 375]) {
  test(`@visual course home at ${width}px`, async ({ page }) => {
    test.skip(process.platform !== 'darwin', 'The reference images were captured on macOS Chrome.');
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/index.html');
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`course-home-${width}.png`, { fullPage: true, mask: [page.locator('video')] });
  });
}

test('bad saved progress is cleaned up the same way on every page', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('fernway-stops-done', '[1,"2",99,1,{"a":1},null]'));
  for (const path of ['index.html', 'labs.html', 'toolkit.html']) {
    await page.goto('/' + path);
    await expect(page.locator('#stopCount'), path).toHaveText('1 of 6 done');
    await expect(page.locator('.cb-steps a.done'), path).toHaveCount(1);
  }
});

test('Back after marking a stop done shows it as done', async ({ page }) => {
  await page.goto('/sample-kit.html');
  await page.locator('#markDone').click();
  await expect(page).toHaveURL(/agent-or-not\.html$/);
  await page.goBack();
  await expect(page.locator('#markDone')).toHaveText('Go to stop 2');
});

test('with saved data blocked, the pages say progress will not be kept', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }); });
  await page.goto('/index.html');
  await expect(page.locator('#courseProg .cp-t')).toContainText('blocking saved data');
  await page.goto('/agent-or-not.html');
  await expect(page.locator('#doneNote')).toContainText('blocking saved data');
});
