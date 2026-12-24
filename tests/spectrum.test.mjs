import test from 'node:test';
import assert from 'node:assert/strict';

import {
  frequencyToPosition,
  getTuningZones,
  positionToFrequency,
} from '../src/spectrum.mjs';

test('maps the spectrum frequency range logarithmically', () => {
  assert.equal(frequencyToPosition(60, 60, 500), 0);
  assert.equal(frequencyToPosition(500, 60, 500), 1);
  assert.ok(
    Math.abs(frequencyToPosition(Math.sqrt(60 * 500), 60, 500) - 0.5) < 1e-10,
  );
});

test('creates in-tune and near-tune zones around every standard string', () => {
  const zones = getTuningZones();
  const lowE = zones.find((zone) => zone.string === 6);

  assert.equal(zones.length, 6);
  assert.equal(lowE.center, 82.41);
  assert.ok(Math.abs(lowE.inTuneEnd - 82.41 * 2 ** (5 / 1200)) < 1e-9);
  assert.ok(lowE.nearStart < lowE.inTuneStart);
  assert.ok(lowE.nearEnd > lowE.inTuneEnd);
});

test('converts spectrum positions back to frequencies', () => {
  assert.equal(positionToFrequency(0, 60, 500), 60);
  assert.ok(Math.abs(positionToFrequency(1, 60, 500) - 500) < 1e-9);
  assert.ok(
    Math.abs(positionToFrequency(0.5, 60, 500) - Math.sqrt(60 * 500)) < 1e-9,
  );
});

test('scales tuning zones to the selected A4 reference', () => {
  const zones = getTuningZones(undefined, 5, 50, 442);
  const lowE = zones.find((zone) => zone.string === 6);

  assert.ok(Math.abs(lowE.center - 82.41 * (442 / 440)) < 1e-9);
});
