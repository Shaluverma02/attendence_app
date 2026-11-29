import { test } from 'node:test';
import assert from 'node:assert/strict';
import { captureFaceDescriptor, detectCaptureFace } from './faceCapture.js';

test('descriptor failure rejects rather than leaving capture pending', { timeout: 2000 }, async () => {
  await assert.rejects(captureFaceDescriptor(null, undefined), /Face capture failed/);
  await assert.rejects(captureFaceDescriptor(null, { detection: {} }));
});

test('unloaded detector errors reach the caller', { timeout: 2000 }, async () => {
  await assert.rejects(detectCaptureFace(null));
});
