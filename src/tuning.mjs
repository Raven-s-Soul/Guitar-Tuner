export const STANDARD_TUNING = Object.freeze([
  Object.freeze({ string: 6, label: 'Low E', note: 'E', octave: 2, frequency: 82.41 }),
  Object.freeze({ string: 5, label: 'A', note: 'A', octave: 2, frequency: 110.0 }),
  Object.freeze({ string: 4, label: 'D', note: 'D', octave: 3, frequency: 146.83 }),
  Object.freeze({ string: 3, label: 'G', note: 'G', octave: 3, frequency: 196.0 }),
  Object.freeze({ string: 2, label: 'B', note: 'B', octave: 3, frequency: 246.94 }),
  Object.freeze({ string: 1, label: 'High E', note: 'E', octave: 4, frequency: 329.63 }),
]);

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** Convert a frequency to the nearest equal-tempered note. */
export function noteFromFrequency(frequency) {
  if (!Number.isFinite(frequency) || frequency <= 0) {
    return null;
  }

  const midi = 69 + 12 * Math.log2(frequency / 440);
  const nearestMidi = Math.round(midi);
  const noteIndex = ((nearestMidi % 12) + 12) % 12;
  const targetFrequency = 440 * 2 ** ((nearestMidi - 69) / 12);

  return {
    note: NOTE_NAMES[noteIndex],
    octave: Math.floor(nearestMidi / 12) - 1,
    frequency: Number(targetFrequency.toFixed(2)),
    cents: Math.round((midi - nearestMidi) * 100),
  };
}

/** Find the closest standard-tuning string and describe the pitch error. */
export function getTuningGuidance(frequency, tuning = STANDARD_TUNING) {
  if (!Number.isFinite(frequency) || frequency <= 0 || tuning.length === 0) {
    return null;
  }

  let closest = tuning[0];
  let closestCents = Infinity;

  for (const string of tuning) {
    const cents = Math.round(1200 * Math.log2(frequency / string.frequency));
    if (Math.abs(cents) < Math.abs(closestCents)) {
      closest = string;
      closestCents = cents;
    }
  }

  const inTune = Math.abs(closestCents) <= 5;
  return {
    string: closest.string,
    label: closest.label,
    target: {
      note: closest.note,
      octave: closest.octave,
      frequency: closest.frequency,
    },
    cents: closestCents,
    direction: inTune ? 'in tune' : closestCents < 0 ? 'flat' : 'sharp',
    inTune,
    matchesString: Math.abs(closestCents) <= 50,
  };
}
