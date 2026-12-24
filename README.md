# Guitar Tuner

A microphone-based guitar tuner for iPhone and Android.

## Project status

Initial repository setup. The tuner implementation is still being planned.

## Planned approach

The recommended first version is a mobile web app (PWA) that:

- Requests microphone access through the browser.
- Detects the pitch of the played string.
- Shows the detected note and how far it is from the target pitch.
- Supports the standard guitar tuning: E2, A2, D3, G3, B3, E4.
- Runs in Safari on iPhone and Chrome on Android without requiring an app-store installation.

Microphone access requires HTTPS or a local development server.

## Decisions to confirm

- PWA versus native iOS/Android apps.
- Standard tuning only versus alternate tunings and custom strings.
- English versus Italian interface text.
- Automatic continuous listening versus press-to-listen.

## License

PolyForm Noncommercial License 1.0.0.

Copyright Sario (Raven's Soul).

See [LICENSE](LICENSE) and https://polyformproject.org/licenses/noncommercial/1.0.0/.
