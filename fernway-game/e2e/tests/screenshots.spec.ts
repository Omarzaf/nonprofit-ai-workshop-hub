import { expect, test } from '@playwright/test';
import { open } from './helpers';
import { screens } from './screens';

for (const width of [1280, 375]) {
  for (const [name, go] of screens) {
    test(`screenshot ${name} @${width}`, async ({ page }) => {
      await open(page, width);
      await go(page);
      await page.addStyleTag({ content: '*{caret-color:transparent!important}' });
      await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
      await expect(page).toHaveScreenshot(`${name}-${width}.png`, { fullPage: true });
    });
  }
}
