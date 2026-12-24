import { detectPitch } from './src/pitch.mjs';
import {
  STANDARD_TUNING,
  getTuningGuidance,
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

let audioContext = null;
let mediaStream = null;
let analyser = null;
let samples = new Float32Array(4096);
let animationFrame = null;
let lastAnalysis = 0;
let isListening = false;

function renderStringList() {
  const fragment = document.createDocumentFragment();

  for (const string of STANDARD_TUNING) {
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
    note.textContent = `${string.note}${string.octave} · ${string.frequency.toFixed(2)} Hz`;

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
  detectedNote.textContent = '—';
  detectedFrequency.textContent = isListening ? 'Listening · play a string' : 'Play a string to begin';
  stringLabel.textContent = 'Standard tuning';
  guidanceText.textContent = 'E2 · A2 · D3 · G3 · B3 · E4';
  centsText.textContent = 'Waiting for a clear pitch';
  meterNeedle.classList.remove('is-visible');
  meterNeedle.style.setProperty('--needle-position', '50%');

  for (const item of stringList.querySelectorAll('.string-item')) {
    item.classList.remove('is-match');
  }
}

function showPitch(frequency) {
  const note = noteFromFrequency(frequency);
  const guidance = getTuningGuidance(frequency);
  if (!note || !guidance) {
    clearPitch();
    return;
  }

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

  // Throttle analysis to keep mobile CPUs and batteries in good shape.
  if (timestamp - lastAnalysis >= 66) {
    analyser.getFloatTimeDomainData(samples);
    const pitch = detectPitch(samples, audioContext.sampleRate);
    if (pitch) {
      showPitch(pitch.frequency);
      setStatus('Listening · pitch detected', 'listening');
    } else {
      clearPitch();
      setStatus('Listening · play a string', 'listening');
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

    isListening = true;
    updateButton();
    clearPitch();
    setStatus('Listening · play a string', 'listening');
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
  releaseAudio();
  updateButton();
  clearPitch();
  setStatus('Microphone is off');
}

listenButton.addEventListener('click', () => {
  if (isListening) {
    stopListening();
  } else {
    void startListening();
  }
});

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

renderStringList();
clearPitch();
updateButton();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // The tuner still works without offline caching.
    });
  });
}
