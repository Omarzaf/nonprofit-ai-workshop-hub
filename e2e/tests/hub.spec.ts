import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

for (const width of [1280, 375]) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`hub axe @${width} ${colorScheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme }); await page.addInitScript(t => localStorage.setItem('fernway-theme', t), colorScheme);
      await page.goto('/index.html');
      const { violations } = await new AxeBuilder({ page }).analyze();
      const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      // One line per rule and distinct message, with the first matching selector.
      const lines = bad.flatMap((v) => [...new Map(v.nodes.map((n) => [n.any[0]?.message ?? '', `${v.id}: ${n.target.join(' ')} ${n.any[0]?.message ?? n.html.slice(0, 60)}`])).values()]);
      expect(lines).toEqual([]);
    });
  }
}

test('hub is self-paced: entry links present, event material gone', async ({ page }) => {
  await page.goto('/index.html');
  const entry = page.locator('header a[href="#map"], header a[href="#kit"]').first();
  await expect(entry).toBeVisible();
  const section = await entry.getAttribute('href');
  await entry.click();
  expect(new URL(page.url()).hash).toBe(section);
  await expect(page.locator(section!)).toBeInViewport();
  const html = await page.content();
  for (const gone of ['Crystal Drive', '8:40', 'this morning', 'Session 1', 'Wi-Fi', 'seat card']) {
    expect(html, gone).not.toContain(gone);
  }
});

test('models section is tool-neutral and the reveal works', async ({ page, request }) => {
  await page.goto('/index.html');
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

const SECTIONS = ['kit', 'sort', 'trifecta', 'models', 'prompts', 'sources'];

test('course map links to the six sections in order', async ({ page }) => {
  await page.goto('/index.html');
  const links = page.locator('#map ol > li > a');
  await expect(links).toHaveCount(6);
  expect(await links.evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(SECTIONS.map((id) => `#${id}`));
  for (const id of SECTIONS) await expect(page.locator(`section#${id}`)).toHaveCount(1);
});

test('each section has a video slot that shows a placeholder when the file is missing', async ({ page }) => {
  await page.route('**/videos/manifest.json', r => r.fulfill({ json: [] }));
  await page.goto('/index.html');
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
  await page.goto('/index.html');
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
  await page.goto('/index.html');
  await expect(page.locator('#sort .vslot video source')).toHaveAttribute('src', 'videos/section-02.mp4');
  await expect(page.locator('#sort .vslot track[kind="captions"]')).toHaveAttribute('src', 'videos/section-02.vtt');
  await expect(page.locator('#kit .vslot')).toContainText('Video coming soon');
});

test('the hub loads, and each local link and media asset resolves', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' && !message.location().url.endsWith('/favicon.ico')) errors.push(message.text());
  });
  await page.goto('/index.html', { waitUntil: 'networkidle' });
  await expect(page.locator('.vslot video')).toHaveCount(12);
  const { files, missingSections } = await page.evaluate(() => {
    const files = new Set<string>();
    const missingSections: string[] = [];
    for (const [selector, attribute] of [['a[href]', 'href'], ['[src]', 'src'], ['[poster]', 'poster'], ['link[href]', 'href']]) {
      for (const element of document.querySelectorAll(selector)) {
        const url = new URL(element.getAttribute(attribute)!, document.baseURI);
        if (url.origin !== location.origin) continue;
        if (url.pathname === location.pathname || url.pathname === '/') {
          if (url.hash && !document.getElementById(decodeURIComponent(url.hash.slice(1)))) missingSections.push(url.hash);
        } else {
          files.add(url.pathname + url.search);
        }
      }
    }
    return { files: [...files], missingSections };
  });
  expect(missingSections).toEqual([]);
  for (const file of files) expect((await request.head(file)).ok(), file).toBe(true);
  expect(errors).toEqual([]);
});

test('every video in the shipped manifest plays with its English captions, no console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.location().url || m.text()); });
  await page.goto('/index.html', { waitUntil: 'networkidle' });
  const ids: string[] = await (await page.request.get('/videos/manifest.json')).json();
  expect(ids).toEqual(['01', '02', '03', '04', '05a', '05b', '05c', '05d', '05e', '05f', '05g', '06']);
  for (const id of ids) {
    const r = await page.locator(`.vslot[data-video="${id}"] video`).evaluate(async (v: HTMLVideoElement) => {
      v.muted = true;
      await v.play();
      await new Promise<void>(resolve => {
        const next = () => v.currentTime > 0.5 ? resolve() : v.addEventListener('timeupdate', next, { once: true });
        next();
      });
      v.pause();
      const t = v.textTracks[0], el = v.querySelector('track') as HTMLTrackElement;
      // every spoken line is drawn in the picture; captions stay one CC click away, so turn them on and check they load
      t.mode = 'hidden';
      await new Promise<void>(resolve => el.readyState === 2 ? resolve() : el.addEventListener('load', () => resolve(), { once: true }));
      return { time: v.currentTime, w: v.videoWidth, h: v.videoHeight, label: t?.label, cues: t?.cues?.length ?? 0 };
    });
    expect(r.time, id).toBeGreaterThan(0.5);
    expect([r.w, r.h], id).toEqual([1280, 720]);
    expect(r.label, id).toBe('English');
    expect(r.cues, id).toBeGreaterThan(0);
  }
  expect(errors.filter(u => !u.endsWith('/favicon.ico'))).toEqual([]);
});

test('hub has no horizontal scroll at 360px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/index.html');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('phone nav menu opens and closes by keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/index.html');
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

// Capture the complete course hub in macOS Chrome. Mask video frames for a stable comparison.
for (const width of [1280, 375]) {
  test(`@visual full course page at ${width}px`, async ({ page }) => {
    test.skip(process.platform !== 'darwin', 'The reference images were captured on macOS Chrome.');
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/index.html');
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`course-page-${width}.png`, { fullPage: true, mask: [page.locator('video')] });
  });
}
