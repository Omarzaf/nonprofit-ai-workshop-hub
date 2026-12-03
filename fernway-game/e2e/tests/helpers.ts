import { expect, Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = join(__dirname, '../../data');
export const days: any[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'].map((d) =>
  JSON.parse(readFileSync(join(dir, `${d}.json`), 'utf8')),
);
export const maxScore = days.flatMap((d) => d.items).reduce((n, i) => n + i.traps.length, 0) * 10;

const flat = (item: any): any[] => [...(item.paras ?? []).flat(), ...(item.rows ?? []).flat(), ...(item.bars ?? [])];

/** Fresh game: storage cleared, fixed viewport. */
export async function open(page: Page, width = 1280) {
  await page.setViewportSize({ width, height: width < 600 ? 800 : 900 });
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('reset')) (localStorage.clear(), sessionStorage.setItem('reset', '1')); // once per test, so reloads keep the save
  });
  await page.goto('/');
  await expect(page.locator('#screen-title')).toHaveText('Welcome to Fernway');
}

export type Screen = { kind: string; id: string };

export async function current(page: Page): Promise<Screen> {
  const h = page.locator('#screen-title');
  await h.waitFor();
  const [cls, text] = await h.evaluate((e) => [e.closest('.panel, .paper')!.className, e.textContent!]);
  const kind = ['title-screen', 'morning', 'signature', 'paper', 'comic-screen', 'review', 'finale', 'card-screen'].find((k) =>
    cls.split(' ').includes(k),
  )!;
  if (kind === 'paper') return { kind: 'item', id: days.flatMap((d) => d.items).find((i) => i.title === text)!.id };
  if (kind === 'morning') return { kind, id: days.find((d) => text.startsWith(d.name + ':'))!.id };
  if (kind === 'review') return { kind, id: days.find((d) => text === d.name + ' review')!.id };
  return { kind, id: text };
}

/** Tab (from wherever focus is) until `loc` has focus. Keyboard only. */
export async function tabTo(page: Page, loc: ReturnType<Page['locator']>) {
  const el = loc.first();
  for (let i = 0; i < 250; i++) {
    if (await el.evaluate((e) => e === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error('never focused ' + loc);
}

async function press(page: Page, loc: ReturnType<Page['locator']>, key = 'Enter') {
  await tabTo(page, loc);
  await page.keyboard.press(key);
}

/** Does the right thing on the current screen with Tab/Enter/Space only, then waits for focus to land on the next heading. */
export async function act(page: Page, s: Screen, log?: (m: string) => void) {
  const main = page.locator('main');
  switch (s.kind) {
    case 'title-screen':
      return press(page, page.locator('#nw-own'));
    case 'morning':
    case 'review':
    case 'finale':
    case 'comic-screen':
      return press(page, main.locator('.actions .stamp').first());
    case 'card-screen':
      return;
    case 'signature': {
      const d = days.find((d) => d.signature?.title === s.id)!;
      const sel = { counter: '.counter-box button', bars: '.bar-btn', switch: '.big-switch', plugs: '.plug' }[d.signature.kind as string] ?? '.choice';
      const good = d.signature.choices.findIndex((c: any) => c.good);
      await press(page, main.locator(sel).nth(good), d.signature.kind === 'switch' ? 'Space' : 'Enter');
      return press(page, main.getByRole('button', { name: 'Continue' }));
    }
    case 'item': {
      const item = days.flatMap((d) => d.items).find((i) => i.id === s.id)!;
      const parts = flat(item);
      for (const [i, p] of parts.entries()) {
        if (!p.trap) continue;
        const sheetRow = item.rows?.find((row: { text: string }[]) => row.includes(p));
        const same = parts.slice(0, i).filter((q) => q.text === p.text).length;
        const btn = sheetRow
          ? main.getByRole('row').filter({
              has: page.getByRole('rowheader', { name: sheetRow[0].text, exact: true }),
            }).getByRole('button').nth(sheetRow.indexOf(p))
          : main.locator('.work [role="button"]', { hasText: new RegExp(`^${p.text.replace(/[.*+?^${}()|[\]\\$]/g, '\\$&')}$`) }).nth(same);
        await press(page, btn, i % 2 ? 'Space' : 'Enter');
        await expect(btn).toHaveAttribute('aria-pressed', 'true');
      }
      log?.(`${item.id}: ${item.traps.length} traps`);
      return press(page, main.locator(item.traps.length ? '.stamp.send-back' : '.stamp.approve').first());
    }
  }
}

/** Plays from the title screen until screen (kind, id) shows, asserting focus lands on each new heading. */
export async function playTo(page: Page, kind: string, id?: string, log?: (m: string) => void) {
  const h = page.locator('#screen-title');
  for (let n = 0; n < 60; n++) {
    const s = await current(page);
    if (n) await expect(h).toBeFocused();
    if (s.kind === kind && (id === undefined || s.id === id)) return s;
    const old = (await h.textContent())!;
    await act(page, s, log);
    await expect(h).not.toHaveText(old);
    await expect(h).toBeFocused();
  }
  throw new Error(`never reached ${kind} ${id}`);
}
