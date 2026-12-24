export const STANDARD_TUNING = Object.freeze([
  Object.freeze({ string: 6, label: 'Low E', note: 'E', octave: 2, frequency: 82.41 }),
  Object.freeze({ string: 5, label: 'A', note: 'A', octave: 2, frequency: 110.0 }),
  Object.freeze({ string: 4, label: 'D', note: 'D', octave: 3, frequency: 146.83 }),
  Object.freeze({ string: 3, label: 'G', note: 'G', octave: 3, frequency: 196.0 }),
  Object.freeze({ string: 2, label: 'B', note: 'B', octave: 3, frequency: 246.94 }),
  Object.freeze({ string: 1, label: 'High E', note: 'E', octave: 4, frequency: 329.63 }),
]);

function tuningString(string, label, note, octave, frequency) {
  return Object.freeze({ string, label, note, octave, frequency });
}

function tuningPreset(id, name, strings) {
  return Object.freeze({ id, name, strings: Object.freeze(strings) });
}

const DROP_D_TUNING = [
  tuningString(6, 'Low D', 'D', 2, 73.42),
  tuningString(5, 'A', 'A', 2, 110.0),
  tuningString(4, 'D', 'D', 3, 146.83),
  tuningString(3, 'G', 'G', 3, 196.0),
  tuningString(2, 'B', 'B', 3, 246.94),
  tuningString(1, 'High E', 'E', 4, 329.63),
];

const DADGAD_TUNING = [
  tuningString(6, 'Low D', 'D', 2, 73.42),
  tuningString(5, 'A', 'A', 2, 110.0),
  tuningString(4, 'D', 'D', 3, 146.83),
  tuningString(3, 'G', 'G', 3, 196.0),
  tuningString(2, 'A', 'A', 3, 220.0),
  tuningString(1, 'High D', 'D', 4, 293.66),
];

const OPEN_G_TUNING = [
  tuningString(6, 'Low D', 'D', 2, 73.42),
  tuningString(5, 'Low G', 'G', 2, 98.0),
  tuningString(4, 'D', 'D', 3, 146.83),
  tuningString(3, 'G', 'G', 3, 196.0),
  tuningString(2, 'B', 'B', 3, 246.94),
  tuningString(1, 'High D', 'D', 4, 293.66),
];

const OPEN_D_TUNING = [
  tuningString(6, 'Low D', 'D', 2, 73.42),
  tuningString(5, 'A', 'A', 2, 110.0),
  tuningString(4, 'D', 'D', 3, 146.83),
  tuningString(3, 'F#', 'F#', 3, 185.0),
  tuningString(2, 'A', 'A', 3, 220.0),
  tuningString(1, 'High D', 'D', 4, 293.66),
];

export const TUNING_PRESETS = Object.freeze([
  tuningPreset('standard', 'Standard', STANDARD_TUNING),
  tuningPreset('drop-d', 'Drop D', DROP_D_TUNING),
  tuningPreset('dadgad', 'DADGAD', DADGAD_TUNING),
  tuningPreset('open-g', 'Open G', OPEN_G_TUNING),
  tuningPreset('open-d', 'Open D', OPEN_D_TUNING),
]);

export function getTuningPreset(id) {
  return TUNING_PRESETS.find((preset) => preset.id === id) ?? TUNING_PRESETS[0];
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** Convert a frequency to the nearest equal-tempered note. */
export function noteFromFrequency(frequency, referenceFrequency = 440) {
  if (!Number.isFinite(frequency) || frequency <= 0) {
    return null;
  }

  const midi = 69 + 12 * Math.log2(frequency / referenceFrequency);
  const nearestMidi = Math.round(midi);
  const noteIndex = ((nearestMidi % 12) + 12) % 12;
  const targetFrequency = referenceFrequency * 2 ** ((nearestMidi - 69) / 12);

  return {
    note: NOTE_NAMES[noteIndex],
    octave: Math.floor(nearestMidi / 12) - 1,
    frequency: Number(targetFrequency.toFixed(2)),
    cents: Math.round((midi - nearestMidi) * 100),
  };
}

/** Find the closest string in a tuning and describe the pitch error. */
export function getTuningGuidance(
  frequency,
  tuning = STANDARD_TUNING,
  { inTuneCents = 5, matchCents = 50, referenceFrequency = 440 } = {},
) {
  if (!Number.isFinite(frequency) || frequency <= 0 || tuning.length === 0) {
    return null;
  }

  let closest = tuning[0];
  let closestCents = Infinity;

  for (const string of tuning) {
    const scaledFrequency = string.frequency * (referenceFrequency / 440);
    const cents = Math.round(1200 * Math.log2(frequency / scaledFrequency));
    if (Math.abs(cents) < Math.abs(closestCents)) {
      closest = string;
      closestCents = cents;
    }
  }

  const inTune = Math.abs(closestCents) <= inTuneCents;
  const targetFrequency = closest.frequency * (referenceFrequency / 440);
  return {
    string: closest.string,
    label: closest.label,
    target: {
      note: closest.note,
      octave: closest.octave,
      frequency: targetFrequency,
    },
    cents: closestCents,
    direction: inTune ? 'in tune' : closestCents < 0 ? 'flat' : 'sharp',
    inTune,
    matchesString: Math.abs(closestCents) <= matchCents,
  };
}
