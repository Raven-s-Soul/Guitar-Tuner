import test from 'node:test';
import assert from 'node:assert/strict';

import { getTuningGuidance, noteFromFrequency } from '../src/tuning.mjs';

test('converts 440 Hz to A4 in tune', () => {
  const result = noteFromFrequency(440);

  assert.deepEqual(result, {
    note: 'A',
    octave: 4,
    frequency: 440,
    cents: 0,
  });
});

test('matches low E to string 6 in standard tuning', () => {
  const result = getTuningGuidance(82.41);

  assert.equal(result.string, 6);
  assert.equal(result.label, 'Low E');
  assert.equal(result.target.note, 'E');
  assert.equal(result.target.octave, 2);
  assert.equal(result.cents, 0);
  assert.equal(result.direction, 'in tune');
  assert.equal(result.inTune, true);
  assert.equal(result.matchesString, true);
});

test('tells the player when low E is sharp', () => {
  const result = getTuningGuidance(83);

  assert.equal(result.string, 6);
  assert.equal(result.direction, 'sharp');
  assert.equal(result.inTune, false);
  assert.ok(result.cents > 0);
});

test('does not claim a matching string for a distant pitch', () => {
  const result = getTuningGuidance(80);

  assert.equal(result.matchesString, false);
  assert.equal(result.direction, 'flat');
});
