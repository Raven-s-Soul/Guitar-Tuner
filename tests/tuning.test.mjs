import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getTuningGuidance,
  getTuningPreset,
  noteFromFrequency,
  TUNING_PRESETS,
} from '../src/tuning.mjs';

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

test('provides Drop D with a lowered sixth string', () => {
  const preset = getTuningPreset('drop-d');

  assert.equal(preset.name, 'Drop D');
  assert.equal(preset.strings.length, 6);
  assert.equal(preset.strings[0].note, 'D');
  assert.equal(preset.strings[0].octave, 2);
  assert.ok(Math.abs(preset.strings[0].frequency - 73.42) < 1e-9);
  assert.equal(TUNING_PRESETS.length, 5);
});

test('honors configurable in-tune tolerance', () => {
  const frequency = 82.41 * 2 ** (8 / 1200);
  const strict = getTuningGuidance(frequency, undefined, { inTuneCents: 5 });
  const relaxed = getTuningGuidance(frequency, undefined, { inTuneCents: 10 });

  assert.equal(strict.inTune, false);
  assert.equal(relaxed.inTune, true);
});

test('uses the selected A4 reference for note conversion', () => {
  const result = noteFromFrequency(442, 442);

  assert.equal(result.note, 'A');
  assert.equal(result.octave, 4);
  assert.equal(result.cents, 0);
});

test('scales string targets to the selected A4 reference', () => {
  const target = 82.41 * (442 / 440);
  const result = getTuningGuidance(target, undefined, { referenceFrequency: 442 });

  assert.equal(result.inTune, true);
  assert.ok(Math.abs(result.target.frequency - target) < 1e-9);
});
