// Run after a build: node --test scripts/project-cards.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'node-html-parser';
import sharp from 'sharp';

const dist = new URL('../dist/', import.meta.url);
const covers = [
  // Drawn phone mockup on a transparent canvas: corners and margins clear; both screens and the chip solid.
  { slug: 'lotto-scan', key: 'lotto-scan-mockup', width: 1920, height: 1200,
    clear: [[0, 0], [1919, 0], [200, 300], [1700, 600], [960, 1190]],
    solid: [[1144, 600], [1144, 300], [707, 500], [500, 830], [1144, 950]] },
];

for (const lang of ['', 'en/']) {
  const root = parse(readFileSync(new URL(`${lang}index.html`, dist), 'utf8'));
  for (const cover of covers) {
    const card = root.querySelectorAll('article.card').find((c) => c.querySelector(`[data-open-case="${cover.slug}"]`));
    const img = card.querySelector('.media img');
    test(`${lang || 'es/'}${cover.slug}: mockup cover selected`, () => {
      assert.ok(img.getAttribute('src').includes(`/${cover.key}.`));
      assert.equal(Number(img.getAttribute('width')), cover.width);
      assert.equal(Number(img.getAttribute('height')), cover.height);
    });
    test(`${lang || 'es/'}${cover.slug}: built responsive covers keep a transparent canvas and a solid foreground`, async () => {
      const urls = new Set([img.getAttribute('src'), ...img.getAttribute('srcset').split(',').map((s) => s.trim().split(/\s+/)[0])]);
      for (const url of urls) {
        const { data, info } = await sharp(new URL(url.slice(1), dist).pathname).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        const alpha = ([x, y]) => data[(Math.min(info.height - 1, Math.round(y * info.height / cover.height)) * info.width + Math.min(info.width - 1, Math.round(x * info.width / cover.width))) * 4 + 3];
        for (const point of cover.clear) assert.ok(alpha(point) <= 12, `${url}: exterior ${point} alpha=${alpha(point)}`);
        for (const point of cover.solid) assert.ok(alpha(point) >= 245, `${url}: foreground ${point} alpha=${alpha(point)}`);
      }
    });
  }
}
