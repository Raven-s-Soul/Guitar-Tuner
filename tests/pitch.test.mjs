import test from 'node:test';
import assert from 'node:assert/strict';

import { detectPitch } from '../src/pitch.mjs';

test('detects the fundamental frequency of a 110 Hz sine wave', () => {
  const sampleRate = 8000;
  const samples = Float32Array.from(
    { length: 8192 },
    (_, index) => 0.5 * Math.sin((2 * Math.PI * 110 * index) / sampleRate),
  );

  const result = detectPitch(samples, sampleRate);

  assert.ok(result, 'a clear tone should produce a pitch result');
  assert.ok(Math.abs(result.frequency - 110) < 0.5);
  assert.ok(result.clarity > 0.9);
});

test('detects low E at its real fundamental rather than an octave', () => {
  const sampleRate = 44100;
  const frequency = 82.41;
  const samples = Float32Array.from(
    { length: 8192 },
    (_, index) => 0.5 * Math.sin((2 * Math.PI * frequency * index) / sampleRate),
  );

  const result = detectPitch(samples, sampleRate);

  assert.ok(result, 'low E should produce a pitch result');
  assert.ok(Math.abs(result.frequency - frequency) < 0.5);
});

test('keeps the fundamental when a guitar-like harmonic is present', () => {
  const sampleRate = 44100;
  const frequency = 146.83;
  const samples = Float32Array.from(
    { length: 8192 },
    (_, index) =>
      0.5 * Math.sin((2 * Math.PI * frequency * index) / sampleRate) +
      0.2 * Math.sin((2 * Math.PI * 2 * frequency * index) / sampleRate),
  );

  const result = detectPitch(samples, sampleRate);

  assert.ok(result, 'a harmonic tone should produce a pitch result');
  assert.ok(Math.abs(result.frequency - frequency) < 0.5);
});

test('returns null for a silent buffer', () => {
  assert.equal(detectPitch(new Float32Array(8192), 44100), null);
});

test('returns null for uncorrelated noise', () => {
  let seed = 42;
  const samples = Float32Array.from({ length: 8192 }, () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  });

  assert.equal(detectPitch(samples, 44100), null);
});
