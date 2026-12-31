// Unit tests for the pure image-sizing math (src/lib/media.ts; Node strips the types).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coverSizes, fitFor, thumbSizes, PORTRAIT_RATIO } from '../src/lib/media.ts';

test('fitFor: only portrait-ish sources are shown whole', () => {
  assert.equal(fitFor({ width: 1000, height: 1000 * PORTRAIT_RATIO }), 'contain');
  assert.equal(fitFor({ width: 675, height: 882 }), 'contain');
  assert.equal(fitFor({ width: 1229, height: 768 }), 'cover');
});

test('coverSizes: 16:10 artwork is painted at the width of its box, other ratios wider or narrower', () => {
  const box = { wide: 'min(600px, 32vw)', narrow: 'calc(100vw - 66px)' };
  assert.equal(coverSizes({ width: 1229, height: 768 }, box), '(min-width: 1024px) min(600px, 32vw), calc(100vw - 66px)');
  assert.equal(coverSizes({ width: 800, height: 1000 }, box), '(min-width: 1024px) calc(min(600px, 32vw) * 0.500), calc(calc(100vw - 66px) * 0.500)');
});

const modal = { maxWidth: 750, mobileMaxWidth: 540, sideWidth: 456, stripWidth: 'calc((100vw - 120px) / 3)' };
const cells = '(min-width: 1280px) 456px, (min-width: 1024px) calc((100vw - 120px) / 3), (max-width: 600px) 540px, 750px';

test('thumbSizes: every thumbnail fills its 16:10 cell, so sizes are the cell widths of each modal layout', () => {
  assert.deepEqual(thumbSizes(modal), { sizes: cells });
});
