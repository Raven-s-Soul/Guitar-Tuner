import { detectPitch } from './src/pitch.mjs';
import { PitchStabilityTracker } from './src/stability.mjs';
import { PitchHistory } from './src/history.mjs';
import {
  SPECTRUM_MAX_FREQUENCY,
  SPECTRUM_MIN_FREQUENCY,
  frequencyToPosition,
  getTuningZones,
  positionToFrequency,
} from './src/spectrum.mjs';
import {
  STANDARD_TUNING,
  TUNING_PRESETS,
  getTuningGuidance,
  getTuningPreset,
  noteFromFrequency,
} from './src/tuning.mjs';

const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');
const detectedNote = document.getElementById('detected-note');
const detectedFrequency = document.getElementById('detected-frequency');
const stringLabel = document.getElementById('string-label');
const guidanceText = document.getElementById('guidance-text');
const centsText = document.getElementById('cents-text');
const meterNeedle = document.getElementById('meter-needle');
const listenButton = document.getElementById('listen-button');
const listenButtonIcon = document.getElementById('listen-button-icon');
const listenButtonLabel = document.getElementById('listen-button-label');
const stringList = document.getElementById('string-list');
const stringsTitle = document.getElementById('strings-title');
const tuningPresetSelect = document.getElementById('tuning-preset');
const toleranceSelect = document.getElementById('tolerance-select');
const referenceSelect = document.getElementById('reference-select');
const inTuneLegend = document.getElementById('in-tune-legend');
const nearTuneLegend = document.getElementById('near-tune-legend');
const stableCard = document.querySelector('.stable-card');
const stableStatus = document.getElementById('stable-status');
const stableNote = document.getElementById('stable-note');
const stableFrequency = document.getElementById('stable-frequency');
const stableGuidance = document.getElementById('stable-guidance');
const stableCents = document.getElementById('stable-cents');
const historyList = document.getElementById('pitch-history');
const clearHistoryButton = document.getElementById('clear-history');
const spectrumCanvas = document.getElementById('spectrum-canvas');
const spectrumContext = spectrumCanvas.getContext('2d');
const spectrumStatus = document.getElementById('spectrum-status');

let audioContext = null;
let mediaStream = null;
let analyser = null;
let samples = new Float32Array(4096);
let frequencyData = new Uint8Array(2048);
let animationFrame = null;
let lastAnalysis = 0;
let lastLiveUpdate = 0;
let lastSpectrumUpdate = 0;
let isListening = false;
let currentFrequency = null;
let activeTuningId = 'standard';
let activeTuningName = 'Standard';
let activeTuning = STANDARD_TUNING;
let inTuneCents = 5;
let referenceFrequency = 440;
const nearTuneCents = 50;
let stabilityTracker = new PitchStabilityTracker({
  stableFrames: 3,
  toleranceCents: 20,
});
const pitchHistory = new PitchHistory({ maxEntries: 8, changeCents: 10 });

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function renderStringList() {
  stringList.replaceChildren();
  stringsTitle.textContent = `${activeTuningName} tuning`;
  const fragment = document.createDocumentFragment();

  for (const string of activeTuning) {
    const item = document.createElement('li');
    item.className = 'string-item';
    item.dataset.string = String(string.string);

    const number = document.createElement('span');
    number.className = 'string-number';
    number.textContent = String(string.string);

    const name = document.createElement('span');
    name.className = 'string-name';
    name.textContent = string.label;

    const note = document.createElement('span');
    note.className = 'string-note';
    const displayFrequency = string.frequency * (referenceFrequency / 440);
    note.textContent = `${string.note}${string.octave} · ${displayFrequency.toFixed(2)} Hz`;

    item.append(number, name, note);
    fragment.append(item);
  }

  stringList.append(fragment);
}

function setStatus(message, state = 'idle') {
  statusText.textContent = message;
  statusDot.className = 'status-dot';
  if (state === 'listening') {
    statusDot.classList.add('is-listening');
  } else if (state === 'error') {
    statusDot.classList.add('is-error');
  }
}

function clearPitch() {
  currentFrequency = null;
  detectedNote.textContent = '—';
  detectedFrequency.textContent = 'Play a string to begin';
  stringLabel.textContent = `${activeTuningName} tuning`;
  guidanceText.textContent = activeTuning
    .map((string) => `${string.note}${string.octave}`)
    .join(' · ');
  centsText.textContent = 'Waiting for a clear pitch';
  meterNeedle.classList.remove('is-visible');
  meterNeedle.style.setProperty('--needle-position', '50%');

  for (const item of stringList.querySelectorAll('.string-item')) {
    item.classList.remove('is-match');
  }
}

function showNoPitch() {
  if (currentFrequency === null) {
    detectedFrequency.textContent = 'Play a string to begin';
    centsText.textContent = 'Waiting for a clear pitch';
  } else {
    detectedFrequency.textContent = 'No clear pitch · last reading held';
    centsText.textContent = 'Live reading held';
  }
  meterNeedle.classList.remove('is-visible');
}

function showPitch(frequency) {
  const note = noteFromFrequency(frequency, referenceFrequency);
  const guidance = getTuningGuidance(frequency, activeTuning, { inTuneCents, referenceFrequency });
  if (!note || !guidance) {
    clearPitch();
    return;
  }

  currentFrequency = frequency;
  detectedNote.textContent = `${note.note}${note.octave}`;
  detectedFrequency.textContent = `${frequency.toFixed(1)} Hz`;

  if (!guidance.matchesString) {
    stringLabel.textContent = 'No matching string';
    guidanceText.textContent = 'Try playing another string';
    centsText.textContent = 'Pitch is too far from standard tuning';
    meterNeedle.classList.remove('is-visible');
    for (const item of stringList.querySelectorAll('.string-item')) {
      item.classList.remove('is-match');
    }
    return;
  }

  for (const item of stringList.querySelectorAll('.string-item')) {
    item.classList.toggle('is-match', item.dataset.string === String(guidance.string));
  }

  stringLabel.textContent = `String ${guidance.string} · ${guidance.label}`;
  guidanceText.textContent = guidance.inTune
    ? 'You are in tune'
    : guidance.direction === 'flat'
      ? 'Tune up'
      : 'Tune down';
  centsText.textContent = guidance.inTune
    ? 'In tune · 0 cents'
    : `${Math.abs(guidance.cents)} cents ${guidance.direction}`;

  const position = Math.max(5, Math.min(95, 50 + (guidance.cents / 50) * 45));
  meterNeedle.style.setProperty('--needle-position', `${position}%`);
  meterNeedle.classList.add('is-visible');
}

function renderStableEmpty() {
  stableCard.classList.remove('is-in-tune');
  stableStatus.textContent = 'Waiting';
  stableNote.textContent = '—';
  stableFrequency.textContent = 'No stable pitch yet';
  stableGuidance.textContent = 'It will stay here after the sound stops.';
  stableCents.textContent = '';
}

function renderStableResult(entry) {
  const note = noteFromFrequency(entry.frequency, referenceFrequency);
  const guidance = getTuningGuidance(entry.frequency, activeTuning, { inTuneCents, referenceFrequency });

  stableStatus.textContent = 'Held';
  stableNote.textContent = note ? `${note.note}${note.octave}` : '—';
  stableFrequency.textContent = `${entry.frequency.toFixed(1)} Hz · ${formatTime(entry.timestamp)}`;
  stableCard.classList.toggle('is-in-tune', Boolean(guidance?.inTune));

  if (!guidance?.matchesString) {
    stableGuidance.textContent = 'No matching standard string';
    stableCents.textContent = 'Try playing another string';
    return;
  }

  stableGuidance.textContent = `String ${guidance.string} · ${guidance.label}`;
  stableCents.textContent = guidance.inTune
    ? 'In tune · 0 cents'
    : `${Math.abs(guidance.cents)} cents ${guidance.direction} · ${
        guidance.direction === 'flat' ? 'tune up' : 'tune down'
      }`;
}

function renderHistory() {
  historyList.replaceChildren();

  if (pitchHistory.entries.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'history-empty';
    empty.textContent = 'No pitch readings yet';
    historyList.append(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const entry of pitchHistory.entries) {
    const note = noteFromFrequency(entry.frequency, referenceFrequency);
    const guidance = getTuningGuidance(entry.frequency, activeTuning, { inTuneCents, referenceFrequency });
    const item = document.createElement('li');
    item.className = 'history-item';

    const time = document.createElement('span');
    time.className = 'history-time';
    time.textContent = formatTime(entry.timestamp);

    const noteLabel = document.createElement('span');
    noteLabel.className = 'history-note';
    noteLabel.textContent = note ? `${note.note}${note.octave}` : '—';

    const frequency = document.createElement('span');
    frequency.className = 'history-frequency';
    frequency.textContent = `${entry.frequency.toFixed(1)} Hz`;

    const guidanceLabel = document.createElement('span');
    guidanceLabel.className = 'history-guidance';
    let guidanceSummary = 'No match';
    if (guidance?.matchesString) {
      guidanceSummary = guidance.inTune
        ? 'In tune'
        : `${Math.abs(guidance.cents)} cents ${guidance.direction}`;
    }
    guidanceLabel.textContent = `${entry.stable ? 'Stable' : 'Detecting'} · ${guidanceSummary}`;

    item.append(time, noteLabel, frequency, guidanceLabel);
    fragment.append(item);
  }
  historyList.append(fragment);
}

function showStableResult(frequency) {
  renderStableResult({ frequency, timestamp: Date.now() });
}

function clearAnalysis() {
  stabilityTracker = new PitchStabilityTracker({
    stableFrames: 3,
    toleranceCents: 20,
  });
  pitchHistory.clear();
  clearPitch();
  renderStableEmpty();
  renderHistory();
  drawSpectrum();
  spectrumStatus.textContent = 'Analysis cleared. Start listening for a new curve.';
}

function drawSpectrum(data = null, markerFrequency = null, sampleRate = 44100) {
  if (!spectrumContext) {
    return;
  }

  const width = spectrumCanvas.width;
  const height = spectrumCanvas.height;
  const context = spectrumContext;
  context.clearRect(0, 0, width, height);
  context.fillStyle = '#171717';
  context.fillRect(0, 0, width, height);

  context.strokeStyle = 'rgba(245, 242, 239, 0.08)';
  context.lineWidth = 1;
  for (const fraction of [0.25, 0.5, 0.75]) {
    context.beginPath();
    context.moveTo(0, height * fraction);
    context.lineTo(width, height * fraction);
    context.stroke();
  }

  for (const zone of getTuningZones(activeTuning, inTuneCents, nearTuneCents, referenceFrequency)) {
    const nearStart = frequencyToPosition(
      zone.nearStart,
      SPECTRUM_MIN_FREQUENCY,
      SPECTRUM_MAX_FREQUENCY,
    ) * width;
    const nearEnd = frequencyToPosition(
      zone.nearEnd,
      SPECTRUM_MIN_FREQUENCY,
      SPECTRUM_MAX_FREQUENCY,
    ) * width;
    const inTuneStart = frequencyToPosition(
      zone.inTuneStart,
      SPECTRUM_MIN_FREQUENCY,
      SPECTRUM_MAX_FREQUENCY,
    ) * width;
    const inTuneEnd = frequencyToPosition(
      zone.inTuneEnd,
      SPECTRUM_MIN_FREQUENCY,
      SPECTRUM_MAX_FREQUENCY,
    ) * width;
    const center = frequencyToPosition(
      zone.center,
      SPECTRUM_MIN_FREQUENCY,
      SPECTRUM_MAX_FREQUENCY,
    ) * width;

    context.fillStyle = 'rgba(217, 119, 6, 0.24)';
    context.fillRect(nearStart, 0, Math.max(1, nearEnd - nearStart), height);
    context.fillStyle = 'rgba(22, 115, 74, 0.72)';
    context.fillRect(inTuneStart, 0, Math.max(1, inTuneEnd - inTuneStart), height);
    context.strokeStyle = 'rgba(245, 242, 239, 0.35)';
    context.beginPath();
    context.moveTo(center, 0);
    context.lineTo(center, height);
    context.stroke();

    context.fillStyle = '#f5f2ef';
    context.font = '11px ui-monospace, monospace';
    context.textAlign = 'center';
    context.fillText(zone.note, center, 16);
  }

  context.fillStyle = '#d6d3d1';
  context.font = '12px ui-monospace, monospace';
  context.textAlign = 'left';
  context.fillText('60 Hz', 8, height - 8);
  context.textAlign = 'right';
  context.fillText('500 Hz', width - 8, height - 8);

  if (data && data.length > 0) {
    const nyquist = sampleRate / 2;
    context.beginPath();
    for (let x = 0; x <= width; x += 2) {
      const frequency = positionToFrequency(
        x / width,
        SPECTRUM_MIN_FREQUENCY,
        SPECTRUM_MAX_FREQUENCY,
      );
      const bin = Math.min(
        data.length - 1,
        Math.max(0, Math.round((frequency / nyquist) * (data.length - 1))),
      );
      const amplitude = data[bin] / 255;
      const y = height - 14 - amplitude * (height - 42);
      if (x === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }
    context.strokeStyle = '#f5f2ef';
    context.lineWidth = 2;
    context.stroke();
  } else {
    context.fillStyle = '#a8a29e';
    context.font = '14px system-ui, sans-serif';
    context.textAlign = 'center';
    context.fillText('Start listening to see the curve', width / 2, height / 2 + 24);
  }

  if (markerFrequency) {
    const markerX = frequencyToPosition(
      markerFrequency,
      SPECTRUM_MIN_FREQUENCY,
      SPECTRUM_MAX_FREQUENCY,
    ) * width;
    context.strokeStyle = '#7fffff';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(markerX, 0);
    context.lineTo(markerX, height);
    context.stroke();
  }
}

function populateTuningPresets() {
  const fragment = document.createDocumentFragment();
  for (const preset of TUNING_PRESETS) {
    const option = document.createElement('option');
    option.value = preset.id;
    option.textContent = preset.name;
    fragment.append(option);
  }
  tuningPresetSelect.replaceChildren(fragment);
  tuningPresetSelect.value = activeTuningId;
}

function updateAnalysisControls() {
  tuningPresetSelect.value = activeTuningId;
  toleranceSelect.value = String(inTuneCents);
  referenceSelect.value = String(referenceFrequency);
  stringsTitle.textContent = `${activeTuningName} tuning`;
  spectrumCanvas.setAttribute(
    'aria-label',
    `${activeTuningName} tuning frequency spectrum zones`,
  );
  inTuneLegend.textContent = `In tune · ±${inTuneCents} cents`;
  nearTuneLegend.textContent = `Near · ±${nearTuneCents} cents`;
}

function updateButton() {
  listenButton.classList.toggle('is-listening', isListening);
  listenButton.setAttribute('aria-pressed', String(isListening));
  listenButtonIcon.textContent = isListening ? '■' : '●';
  listenButtonLabel.textContent = isListening ? 'Stop listening' : 'Start listening';
}

function releaseAudio() {
  if (animationFrame !== null) {
    cancelAnimationFrame(animationFrame);
    animationFrame = null;
  }

  if (mediaStream) {
    for (const track of mediaStream.getTracks()) {
      track.stop();
    }
    mediaStream = null;
  }

  if (audioContext) {
    void audioContext.close();
    audioContext = null;
  }
  analyser = null;
}

function analyse(timestamp) {
  if (!isListening || !analyser || !audioContext) {
    return;
  }

  if (timestamp - lastAnalysis >= 66) {
    analyser.getFloatTimeDomainData(samples);
    const pitch = detectPitch(samples, audioContext.sampleRate);
    const stability = pitch
      ? stabilityTracker.update(pitch.frequency)
      : stabilityTracker.update(null);

    if (pitch) {
      const historyEntry = pitchHistory.add(pitch.frequency, {
        stable: stability.status === 'stable',
        timestamp: Date.now(),
      });
      if (historyEntry) {
        renderHistory();
      }
      if (stability.isNewStable) {
        showStableResult(stability.frequency);
      }
    }

    if (timestamp - lastLiveUpdate >= 100) {
      if (pitch) {
        showPitch(pitch.frequency);
      } else {
        showNoPitch();
      }
      lastLiveUpdate = timestamp;
    }

    if (timestamp - lastSpectrumUpdate >= 100) {
      if (typeof analyser.getByteFrequencyData === 'function') {
        analyser.getByteFrequencyData(frequencyData);
        drawSpectrum(frequencyData, pitch?.frequency ?? null, audioContext.sampleRate);
      } else {
        drawSpectrum(null, pitch?.frequency ?? null, audioContext.sampleRate);
      }
      spectrumStatus.textContent = pitch
        ? `${pitch.frequency.toFixed(1)} Hz marker`
        : stability.status === 'held'
          ? 'No clear pitch · stable result held'
          : 'Listening for a clear pitch';
      lastSpectrumUpdate = timestamp;
    }

    if (pitch) {
      setStatus(
        stability.status === 'stabilizing'
          ? 'Listening · stabilizing…'
          : 'Listening · pitch detected',
        'listening',
      );
    } else {
      setStatus(
        stability.status === 'held'
          ? 'Listening · holding last stable result'
          : 'Listening · play a string',
        'listening',
      );
    }
    lastAnalysis = timestamp;
  }

  animationFrame = requestAnimationFrame(analyse);
}

async function startListening() {
  if (!navigator.mediaDevices?.getUserMedia) {
    setStatus('Microphone access is not supported by this browser', 'error');
    return;
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    setStatus('Web Audio is not supported by this browser', 'error');
    return;
  }

  try {
    setStatus('Requesting microphone access…');
    stabilityTracker.update(null);
    clearPitch();
    drawSpectrum();
    mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });

    audioContext = new AudioContextClass();
    await audioContext.resume();

    const source = audioContext.createMediaStreamSource(mediaStream);
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 4096;
    analyser.smoothingTimeConstant = 0;
    source.connect(analyser);
    samples = new Float32Array(analyser.fftSize);
    frequencyData = new Uint8Array(analyser.frequencyBinCount || 2048);

    isListening = true;
    lastAnalysis = 0;
    lastLiveUpdate = 0;
    lastSpectrumUpdate = 0;
    updateButton();
    setStatus('Listening · play a string', 'listening');
    spectrumStatus.textContent = 'Live spectrum';
    animationFrame = requestAnimationFrame(analyse);
  } catch (error) {
    releaseAudio();
    isListening = false;
    updateButton();
    clearPitch();

    if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
      setStatus('Microphone permission denied. Allow access in browser settings.', 'error');
    } else if (error.name === 'NotFoundError') {
      setStatus('No microphone was found on this device.', 'error');
    } else {
      setStatus('Could not start the microphone. Please try again.', 'error');
    }
  }
}

function stopListening() {
  isListening = false;
  stabilityTracker.update(null);
  releaseAudio();
  updateButton();
  clearPitch();
  setStatus('Microphone is off');
  spectrumStatus.textContent = 'Last spectrum held';
}

listenButton.addEventListener('click', () => {
  if (isListening) {
    stopListening();
  } else {
    void startListening();
  }
});

tuningPresetSelect.addEventListener('change', () => {
  const preset = getTuningPreset(tuningPresetSelect.value);
  activeTuningId = preset.id;
  activeTuningName = preset.name;
  activeTuning = preset.strings;
  clearAnalysis();
  renderStringList();
  updateAnalysisControls();
});

toleranceSelect.addEventListener('change', () => {
  inTuneCents = Number(toleranceSelect.value);
  clearAnalysis();
  updateAnalysisControls();
});

referenceSelect.addEventListener('change', () => {
  referenceFrequency = Number(referenceSelect.value);
  clearAnalysis();
  renderStringList();
  updateAnalysisControls();
});

clearHistoryButton.addEventListener('click', clearAnalysis);

document.addEventListener('visibilitychange', () => {
  if (document.hidden && isListening) {
    stopListening();
  }
});

window.addEventListener('pagehide', () => {
  if (isListening) {
    stopListening();
  }
});

populateTuningPresets();
renderStringList();
clearPitch();
renderStableEmpty();
renderHistory();
drawSpectrum();
updateAnalysisControls();
updateButton();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // The tuner still works without offline caching.
    });
  });
}
