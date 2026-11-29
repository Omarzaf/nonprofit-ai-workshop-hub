import { expect, Page } from '@playwright/test';
import { playTo, tabTo } from './helpers';

/** The 8 screens checked by the screenshot and axe suites. Each plays (keyboard only) to the screen. */
export const screens: [string, (p: Page) => Promise<unknown>][] = [
  ['title', async () => {}],
  ['monday-email', (p) => playTo(p, 'morning', 'monday')],
  ['tuesday-doc', (p) => playTo(p, 'item', 'summary')],
  ['wednesday-sheet', (p) => playTo(p, 'item', 'winback-list')],
  ['thursday-chart', (p) => playTo(p, 'item', 'chart')],
  ['comic', async (p) => {
    await playTo(p, 'item', 'tools-data');
    await tabTo(p, p.locator('.stamp.approve').first());
    await p.keyboard.press('Enter'); // approve the unmarked trap
    await expect(p.locator('.comic-screen')).toBeVisible();
  }],
  ['monday-review', (p) => playTo(p, 'review', 'monday')],
  ['card', (p) => playTo(p, 'card-screen')],
];
