import test from 'node:test';
import assert from 'node:assert/strict';

import { PitchStabilityTracker } from '../src/stability.mjs';

test('emits a stable result after three consistent readings', () => {
  const tracker = new PitchStabilityTracker({ stableFrames: 3, toleranceCents: 20 });

  assert.equal(tracker.update(110).status, 'stabilizing');
  assert.equal(tracker.update(110).status, 'stabilizing');
  const result = tracker.update(110);

  assert.equal(result.status, 'stable');
  assert.equal(result.isNewStable, true);
  assert.equal(result.frequency, 110);
});

test('holds the last stable frequency when audio disappears', () => {
  const tracker = new PitchStabilityTracker({ stableFrames: 3, toleranceCents: 20 });
  tracker.update(110);
  tracker.update(110);
  tracker.update(110);

  const result = tracker.update(null);

  assert.equal(result.status, 'held');
  assert.equal(result.frequency, 110);
  assert.equal(result.isNewStable, false);
});

test('does not add duplicate history entries for an unchanged pitch', () => {
  const tracker = new PitchStabilityTracker({ stableFrames: 2, toleranceCents: 20 });
  tracker.update(110);
  assert.equal(tracker.update(110).isNewStable, true);
  assert.equal(tracker.update(110).isNewStable, false);

  tracker.update(220);
  const changed = tracker.update(220);
  assert.equal(changed.isNewStable, true);
  assert.equal(changed.frequency, 220);
});
