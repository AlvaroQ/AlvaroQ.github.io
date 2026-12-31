// Pure geometry of the motion engine: the living ruler and the crop of the covers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitOf } from '../src/scripts/motion/math.ts';
import { dockPose, linkStates, ridePose, stagger, tickStep } from '../src/scripts/motion/rail-path.ts';

const WAIT = { x: 1200, y: 700 };
const RAIL = { x: 1378, y: 400 };
const DOCK = { x: 1250, y: 64, size: 34 };

test('ticks stay readable: at least 26 px apart whenever a step allows it', () => {
  for (const doc of [1400, 4000, 9000, 30000]) assert.ok((doc * tickStep(doc)) / 100 > 26, `${doc}px`);
  assert.equal(tickStep(900), 2);
  assert.ok(tickStep(30000) < tickStep(4000), 'longer pages use finer steps');
});

test('every letter starts and ends its flight with the title, the last one leading', () => {
  const n = 9;
  for (let j = 0; j < n; j++) {
    assert.equal(stagger(0, j, n), 0);
    assert.equal(stagger(1, j, n), 1);
  }
  assert.ok(stagger(0.5, n - 1, n) > stagger(0.5, 0, n));
});

test('a title rests exactly on its waiting line, on the ruler and in the dock', () => {
  for (const j of [0, 3, 8]) {
    const waiting = ridePose(0, j, WAIT, RAIL);
    assert.deepEqual(waiting, { ...WAIT, size: 15, turn: 0 });
    const riding = ridePose(1, j, WAIT, RAIL);
    assert.ok(Math.abs(riding.x - RAIL.x) < 1e-9 && Math.abs(riding.y - RAIL.y) < 1e-9);
    assert.ok(Math.abs(riding.turn + 90) < 1e-9, 'reads upwards along the ruler');
    assert.deepEqual(dockPose(riding, 0, j, DOCK, false), riding);
    for (const gentle of [true, false]) {
      const docked = dockPose(riding, 1, j, DOCK, gentle);
      for (const k of ['x', 'y', 'size']) assert.ok(Math.abs(docked[k] - DOCK[k]) < 1e-9, k);
      assert.ok(Math.abs(docked.turn) < 1e-9);
    }
  }
});

test('titles climb as their section approaches and dock near the top', () => {
  const view = { height: 900, scroll: 0, calm: false };
  assert.deepEqual(linkStates(5000, view), { ride: 0, dock: 0 });
  const middle = linkStates(5000, { ...view, scroll: 4400 });
  assert.ok(middle.ride === 1 && middle.dock === 0, 'on the ruler');
  assert.deepEqual(linkStates(5000, { ...view, scroll: 5000 }), { ride: 1, dock: 1 });
});

test('paused motion: a title is either waiting or docked, never in between', () => {
  for (let scroll = 0; scroll <= 6000; scroll += 37) {
    const { ride, dock } = linkStates(5000, { height: 900, scroll, calm: true });
    assert.equal(ride, dock);
    assert.ok(dock === 0 || dock === 1);
  }
});

test('covers: the shader crops like object-fit, so the image never jumps when the ink ends', () => {
  // cover: the visible part of the picture, never more than all of it
  assert.deepEqual(fitOf(1, 2, 'cover'), [0.5, 1]);
  assert.deepEqual(fitOf(2, 1, 'cover'), [1, 0.5]);
  assert.deepEqual(fitOf(1.6, 1.6, 'cover'), [1, 1]);
  // contain: the whole picture and the empty margins around it
  assert.deepEqual(fitOf(2, 1, 'contain'), [2, 1]);
  assert.deepEqual(fitOf(1, 2, 'contain'), [1, 2]);
});
