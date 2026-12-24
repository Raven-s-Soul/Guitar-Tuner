# Guitar Tuner

A private, microphone-based guitar tuner for iPhone and Android.

## Features

- Mobile web app (PWA) that can be installed from Safari or Chrome.
- Press-to-listen microphone control; no continuous background listening.
- Standard guitar tuning: E2, A2, D3, G3, B3, E4.
- Detects the played note, nearest string, and pitch error in cents.
- Shows flat/sharp guidance and an in-tune indicator.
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

1. Open the app and allow microphone access when asked.
2. Press **Start listening**.
3. Play one guitar string.
4. Tune up when the app says **Tune up** (flat), or down when it says
   **Tune down** (sharp), until it says **You are in tune**.
5. Press **Stop listening** when finished.

On iPhone, the app can be added to the Home Screen from Safari's Share menu.
On Android, Chrome can offer an install option.

## Test

The pitch and tuning logic uses Node's built-in test runner:

```sh
node --test tests/*.test.mjs
```

The tests cover sine waves, guitar-like harmonics, low E, silence, noise, note
conversion, and standard-tuning guidance.

## Project structure

- `index.html` — accessible mobile interface.
- `styles.css` — responsive layout and tuner meter.
- `app.js` — microphone, Web Audio, and UI controller.
- `src/pitch.mjs` — time-domain pitch detection.
- `src/tuning.mjs` — note conversion and standard-tuning data.
- `manifest.webmanifest` — PWA metadata.
- `sw.js` — offline app-shell cache.
- `assets/` — app icons.
- `tests/` — automated logic tests.

## Decisions

- PWA rather than separate native iOS/Android apps.
- Standard tuning only in this version. There is no alternate-tuning selector;
  the tuning data is kept separate so alternate tunings can be added later.
- English interface text.
- Microphone starts only after the user presses the button.

## License

PolyForm Noncommercial License 1.0.0.

Copyright Sario (Raven's Soul).

See [LICENSE](LICENSE) and
https://polyformproject.org/licenses/noncommercial/1.0.0/.
