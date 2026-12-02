import assert from 'node:assert/strict';
import test from 'node:test';
import { previewFloatSize } from '../src/client/preview-float-size.js';

const viewport = { width: 1200, height: 800, top: 0 };
const area = ({ width, height }) => width * height;
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, actual + ' ≠ ' + expected);

test('regular previews occupy their selected area up to the full available window', () => {
  for (const percent of [10, 30, 70, 100]) {
    near(area(previewFloatSize(viewport, percent)), area(viewport) * percent / 100);
  }
  assert.deepEqual(previewFloatSize({ ...viewport, top: 56 }, 100), { width: 1200, height: 744 });
});

test('portrait previews scale by selected area until their height reaches the window edge', () => {
  const aspect = 0.625;
  const small = previewFloatSize(viewport, 20, aspect);
  near(area(small), area(viewport) * 0.2);
  near(small.width / (small.height - 44), aspect);
  const maximum = previewFloatSize(viewport, 70, aspect);
  assert.equal(maximum.height, viewport.height);
  near(maximum.width / (maximum.height - 44), aspect);
  assert.deepEqual(previewFloatSize(viewport, 100, aspect), maximum);
  assert.ok(area(small) < area(maximum));
});

test('wide previews stop growing at the width edge and account for the header in the selected area', () => {
  const aspect = 3;
  const small = previewFloatSize(viewport, 10, aspect);
  near(area(small), area(viewport) * 0.1);
  near(small.width / (small.height - 44), aspect);
  const maximum = previewFloatSize(viewport, 70, aspect);
  near(maximum.width, viewport.width);
  near(maximum.width / (maximum.height - 44), aspect);
  assert.deepEqual(previewFloatSize(viewport, 100, aspect), maximum);
});
