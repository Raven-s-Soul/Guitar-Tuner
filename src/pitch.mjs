const MIN_FREQUENCY = 60;
const MAX_FREQUENCY = 1000;
const MIN_CLARITY = 0.6;

/**
 * Estimate the fundamental frequency of a time-domain audio buffer.
 * Returns null when the buffer is silent or does not contain a clear pitch.
 */
export function detectPitch(samples, sampleRate) {
  if (!samples || samples.length < 32 || !Number.isFinite(sampleRate) || sampleRate <= 0) {
    return null;
  }

  let mean = 0;
  for (let index = 0; index < samples.length; index += 1) {
    mean += samples[index];
  }
  mean /= samples.length;

  let energy = 0;
  for (let index = 0; index < samples.length; index += 1) {
    const value = samples[index] - mean;
    energy += value * value;
  }
  const rms = Math.sqrt(energy / samples.length);
  if (rms < 0.005) {
    return null;
  }

  const minLag = Math.max(1, Math.floor(sampleRate / MAX_FREQUENCY));
  const maxLag = Math.min(
    Math.ceil(sampleRate / MIN_FREQUENCY),
    samples.length - 2,
  );
  const correlations = new Float64Array(maxLag + 1);
  let bestLag = minLag;
  let bestCorrelation = -Infinity;

  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let correlationSum = 0;
    let firstEnergy = 0;
    let secondEnergy = 0;
    const count = samples.length - lag;

    for (let index = 0; index < count; index += 1) {
      const first = samples[index] - mean;
      const second = samples[index + lag] - mean;
      correlationSum += first * second;
      firstEnergy += first * first;
      secondEnergy += second * second;
    }

    const denominator = Math.sqrt(firstEnergy * secondEnergy);
    const correlation = denominator === 0 ? 0 : correlationSum / denominator;
    correlations[lag] = correlation;

    if (correlation > bestCorrelation) {
      bestCorrelation = correlation;
      bestLag = lag;
    }
  }

  if (bestCorrelation < MIN_CLARITY) {
    return null;
  }

  // Prefer the first strong periodic peak over later multiples of the period.
  const peakThreshold = Math.max(MIN_CLARITY, bestCorrelation - 0.05);
  for (let lag = minLag + 1; lag < maxLag; lag += 1) {
    const correlation = correlations[lag];
    if (
      correlation >= peakThreshold &&
      correlation >= correlations[lag - 1] &&
      correlation >= correlations[lag + 1]
    ) {
      bestLag = lag;
      break;
    }
  }

  let refinedLag = bestLag;
  if (bestLag > minLag && bestLag < maxLag) {
    const previous = correlations[bestLag - 1];
    const current = correlations[bestLag];
    const next = correlations[bestLag + 1];
    const denominator = previous - 2 * current + next;
    if (denominator !== 0) {
      refinedLag += (0.5 * (previous - next)) / denominator;
    }
  }

  return {
    frequency: sampleRate / refinedLag,
    clarity: bestCorrelation,
  };
}
