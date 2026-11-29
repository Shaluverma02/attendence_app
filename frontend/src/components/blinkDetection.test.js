import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBlinkDetector } from './blinkDetection.js';

test('captures a full blink for different natural eye ratios', () => {
  for (const ratio of [0.10, 0.14, 0.20, 0.25, 0.32]) {
    const blink = createBlinkDetector();
    for (let i = 0; i < 5; i++) assert.equal(blink.update(ratio, i * 100), false);
    assert.equal(blink.calibrated, true);
    assert.equal(blink.update(ratio * 0.6, 600), false);
    assert.equal(blink.update(ratio, 800), true);
  }
});

test('open eyes, invalid landmarks and small fluctuations do not verify', () => {
  const blink = createBlinkDetector();
  assert.equal(blink.update(NaN, 0), false);
  assert.equal(blink.update(Infinity, 0), false);
  for (let i = 0; i < 20; i++) assert.equal(blink.update(i % 2 ? 0.23 : 0.25, i * 100), false);
});

test('face loss and expired eye closure require a new blink', () => {
  const blink = createBlinkDetector();
  for (let i = 0; i < 5; i++) blink.update(0.25, i * 100);
  blink.update(0.12, 600);
  assert.equal(blink.update(0.25, 6000), false);
  blink.update(0.12, 6100);
  blink.reset();
  for (let i = 0; i < 5; i++) assert.equal(blink.update(0.25, 6200 + i * 100), false);
  assert.equal(blink.update(0.25, 7000), false);
});
