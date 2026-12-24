import { STANDARD_TUNING } from './tuning.mjs';

export const SPECTRUM_MIN_FREQUENCY = 60;
export const SPECTRUM_MAX_FREQUENCY = 500;

/** Map a frequency to a clamped 0–1 position on a logarithmic spectrum axis. */
export function frequencyToPosition(
  frequency,
  minFrequency = SPECTRUM_MIN_FREQUENCY,
  maxFrequency = SPECTRUM_MAX_FREQUENCY,
) {
  const clamped = Math.min(maxFrequency, Math.max(minFrequency, frequency));
  return Math.log(clamped / minFrequency) / Math.log(maxFrequency / minFrequency);
}

/** Convert a clamped 0–1 spectrum position back to a frequency. */
export function positionToFrequency(
  position,
  minFrequency = SPECTRUM_MIN_FREQUENCY,
  maxFrequency = SPECTRUM_MAX_FREQUENCY,
) {
  const clamped = Math.min(1, Math.max(0, position));
  return minFrequency * (maxFrequency / minFrequency) ** clamped;
}

function frequencyForCents(frequency, cents) {
  return frequency * 2 ** (cents / 1200);
}

/** Build the colored frequency bands used by the spectrum canvas. */
export function getTuningZones(
  tuning = STANDARD_TUNING,
  inTuneCents = 5,
  nearTuneCents = 50,
  referenceFrequency = 440,
) {
  return tuning.map((string) => {
    const center = string.frequency * (referenceFrequency / 440);
    return {
      string: string.string,
      label: string.label,
      note: `${string.note}${string.octave}`,
      center,
      inTuneStart: frequencyForCents(center, -inTuneCents),
      inTuneEnd: frequencyForCents(center, inTuneCents),
      nearStart: frequencyForCents(center, -nearTuneCents),
      nearEnd: frequencyForCents(center, nearTuneCents),
    };
  });
}
