# Guitar Tuner

A private, microphone-based guitar tuner for iPhone and Android.

## Features

- Mobile web app (PWA) that can be installed from Safari or Chrome.
- Press-to-listen microphone control; no continuous background listening.
- Standard guitar tuning: E2, A2, D3, G3, B3, E4.
- Alternate presets: Drop D, DADGAD, Open G, and Open D.
- Adjustable in-tune tolerance: strict ±5, normal ±10, or relaxed ±20 cents.
- A4 reference calibration at 440 Hz or 442 Hz, with string targets and spectrum
  zones scaled to the selected reference.
- Detects the played note, nearest string, and pitch error in cents.
- Shows flat/sharp guidance and an in-tune indicator.
- Separate stable-result card that remains visible during silence and after stop.
- Pitch history with detecting and stable transitions, so startup frequency changes
  remain readable instead of being overwritten by the live meter.
- Frequency spectrum canvas with a curve, a detected-frequency marker, green
  in-tune zones, and amber near-tune zones (±50 cents). Zones follow the selected
  tuning, tolerance, and reference frequency.
- Processes audio on the device; nothing is recorded or uploaded.
- Offline app-shell caching after the first visit.

## Run locally

From this directory:

```sh
python -m http.server 8000
```

Open http://localhost:8000 in a browser.

Microphone access requires HTTPS or localhost. For testing on a phone, deploy the
folder to an HTTPS host and open that HTTPS URL; a plain HTTP LAN address will
not reliably grant microphone access. No deployment or git push is performed by
this project setup.

## Use

1. Open the app and choose a tuning preset, in-tune tolerance, and A4 reference.
2. Allow microphone access when asked, then press **Start listening**.
3. Play one guitar string.
4. Watch the live meter and the frequency spectrum.
5. Read the **Stable result** card and **Pitch history** for a persistent reading.
6. Tune up when the app says **Tune up** (flat), or down when it says
   **Tune down** (sharp), until it says **You are in tune**.
7. Press **Stop listening** when finished. The last stable result and spectrum
   remain available until you start again or press **Clear**.

Changing the tuning, tolerance, or reference clears the current analysis so old
readings are not interpreted with the wrong targets. Standard tuning, ±5 cents,
and 440 Hz are the defaults.

On iPhone, the app can be added to the Home Screen from Safari's Share menu.
On Android, Chrome can offer an install option.

## Test

The pitch, tuning, stability, history, and spectrum logic uses Node's built-in
test runner:

```sh
node --test tests/*.test.mjs
```

The tests cover sine waves, guitar-like harmonics, low E, silence, noise, note
conversion, tuning presets, tolerance, and reference calibration, stable-reading
detection, transition history, and logarithmic spectrum/tuning-zone calculations.

## Android with Capacitor

The project includes a Capacitor 9.2.1 Android wrapper. The PWA source remains at
the repository root; `npm run build:web` copies only the web shell into the generated,
git-ignored `www/` directory.

```sh
npm install
npm run android:build
```

The build script runs on Windows and produces
`android/app/build/outputs/apk/debug/app-debug.apk`. On other platforms, run
`npm run android:sync` and then `./gradlew assembleDebug` from `android/`.

Set `ANDROID_HOME` to an Android SDK containing platform 37 and build-tools 37.
The Android manifest declares `RECORD_AUDIO` and `MODIFY_AUDIO_SETTINGS` for
microphone capture. A successful Gradle build does not verify microphone behavior;
test permission, audio input, and pitch detection on a physical Android device.

## Project structure

- `index.html` — accessible mobile interface and analysis panels.
- `styles.css` — responsive layout, tuner meter, controls, spectrum, and history cards.
- `app.js` — microphone, Web Audio, canvas, and UI controller.
- `src/pitch.mjs` — time-domain pitch detection.
- `src/tuning.mjs` — note conversion, tuning presets, and pitch guidance.
- `src/stability.mjs` — consistent-reading detection and stable-result holding.
- `src/history.mjs` — bounded detecting/stable pitch transition history.
- `src/spectrum.mjs` — logarithmic frequency mapping and tuning zones.
- `manifest.webmanifest` — PWA metadata.
- `sw.js` — offline app-shell cache.
- `assets/` — app icons.
- `tests/` — automated logic and Capacitor configuration tests.
- `capacitor.config.json` — Capacitor app ID, name, and web directory.
- `android/` — generated Android native project.
- `scripts/prepare-web.mjs` — selective PWA-to-`www/` build step.
- `www/` — generated Capacitor web assets; do not edit directly.

## Decisions

- PWA remains the web version; Capacitor provides an Android wrapper without
  rewriting the tuner logic.
- Standard tuning remains the default, with five common presets available:
  Standard, Drop D, DADGAD, Open G, and Open D.
- Tolerance is selectable because different players prefer different amounts of
  pitch error before the app declares a note in tune.
- A4 reference is selectable for players using 440 Hz or 442 Hz; all tuning targets
  scale together so note names and string guidance stay consistent.
- English interface text.
- Microphone starts only after the user presses the button.
- Live readings are throttled; stable results require three consistent readings.

## License

PolyForm Noncommercial License 1.0.0.

Copyright Sario (Raven's Soul).

See [LICENSE](LICENSE) and
https://polyformproject.org/licenses/noncommercial/1.0.0/.
