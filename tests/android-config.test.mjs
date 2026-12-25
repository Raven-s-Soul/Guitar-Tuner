import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Android manifest declares the permissions used by microphone capture', async () => {
  const manifest = await readFile(
    new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url),
    'utf8',
  );

  assert.match(
    manifest,
    /<uses-permission android:name="android\.permission\.RECORD_AUDIO" \/>/,
  );
  assert.match(
    manifest,
    /<uses-permission android:name="android\.permission\.MODIFY_AUDIO_SETTINGS" \/>/,
  );
});
