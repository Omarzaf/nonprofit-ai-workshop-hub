import { expect, test } from '@playwright/test';
import { open } from './helpers';

const lum = ([r, g, b]: number[]) => {
  const f = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a: number[], b: number[]) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// Any CSS color string (oklch, hex...) -> [r, g, b], via a 1px canvas.
const rgbOf = (page: import('@playwright/test').Page, css: string) =>
  page.evaluate((c) => {
    const x = document.createElement('canvas').getContext('2d')!;
    x.fillStyle = c;
    x.fillRect(0, 0, 1, 1);
    return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }, css);

test('comic tints: caption text >= 4.5:1 and outline >= 3:1 on every day', async ({ page }) => {
  await open(page);
  const outline = await page.locator('.cast svg [stroke]').first().getAttribute('stroke');
  const out = await rgbOf(page, outline!);
  const rows: string[] = [];
  for (let day = 0; day < 5; day++) {
    await page.evaluate((d) => {
      document.querySelector('#probe')?.remove();
      const el = document.createElement('div');
      el.id = 'probe';
      el.className = `comic day-${d}`;
      el.innerHTML = '<figure style="height:120px"><figcaption>Caption</figcaption></figure>';
      document.querySelector('main')!.append(el);
    }, day);
    const fig = page.locator('#probe figure');
    const png = await fig.screenshot();
    const bg = await page.evaluate(async (b64) => {
      const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
      const x = Object.assign(document.createElement('canvas'), { width: bmp.width, height: bmp.height }).getContext('2d')!;
      x.drawImage(bmp, 0, 0);
      return [...x.getImageData(bmp.width - 12, bmp.height - 12, 1, 1).data].slice(0, 3);
    }, png.toString('base64'));
    const text = await rgbOf(page, await page.locator('#probe figcaption').evaluate((e) => getComputedStyle(e).color));
    const t = ratio(text, bg);
    const g = ratio(out, bg);
    rows.push(`day ${day}: text ${t.toFixed(2)}:1, outline ${g.toFixed(2)}:1`);
    expect.soft(t, `day ${day} caption text`).toBeGreaterThanOrEqual(4.5);
    expect.soft(g, `day ${day} outline`).toBeGreaterThanOrEqual(3);
  }
  console.log(rows.join('\n'));
});
