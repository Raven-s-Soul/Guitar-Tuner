import test from 'node:test';
import assert from 'node:assert/strict';

import { PitchHistory } from '../src/history.mjs';

test('records detecting and stable readings without duplicate stable frames', () => {
  const history = new PitchHistory({ maxEntries: 8, changeCents: 10 });

  assert.ok(history.add(105, { stable: false, timestamp: 1000 }));
  assert.ok(history.add(110, { stable: false, timestamp: 1100 }));
  assert.ok(history.add(110, { stable: true, timestamp: 1200 }));
  assert.equal(history.entries.length, 3);
  assert.equal(history.add(110, { stable: true, timestamp: 1300 }), null);
  assert.equal(history.entries.length, 3);
});
