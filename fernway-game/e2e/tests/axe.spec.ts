import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { open } from './helpers';
import { screens } from './screens';

for (const width of [1280, 375]) {
  for (const [name, go] of screens) {
    test(`axe ${name} @${width}`, async ({ page }) => {
      await open(page, width);
      await go(page);
      const { violations } = await new AxeBuilder({ page }).analyze();
      const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
    });
  }
}
