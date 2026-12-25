import test from 'node:test';
import assert from 'node:assert/strict';
import {
  access,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { prepareWeb } from '../scripts/prepare-web.mjs';

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

test('prepareWeb copies only the PWA shell into the Capacitor web directory', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'guitar-tuner-web-'));
  t.after(() => rm(root, { recursive: true, force: true }));

  const sourceDir = join(root, 'source');
  const outputDir = join(root, 'www');
  await mkdir(join(sourceDir, 'src'), { recursive: true });
  await mkdir(join(sourceDir, 'assets'), { recursive: true });
  await mkdir(join(sourceDir, 'tests'), { recursive: true });
  await mkdir(join(sourceDir, 'node_modules'), { recursive: true });

  await Promise.all([
    writeFile(join(sourceDir, 'index.html'), 'tuner'),
    writeFile(join(sourceDir, 'app.js'), 'app'),
    writeFile(join(sourceDir, 'styles.css'), 'styles'),
    writeFile(join(sourceDir, 'manifest.webmanifest'), 'manifest'),
    writeFile(join(sourceDir, 'sw.js'), 'service worker'),
    writeFile(join(sourceDir, 'src', 'pitch.mjs'), 'pitch'),
    writeFile(join(sourceDir, 'assets', 'icon.svg'), 'icon'),
    writeFile(join(sourceDir, 'package.json'), 'not web content'),
    writeFile(join(sourceDir, 'tests', 'pitch.test.mjs'), 'not web content'),
    writeFile(join(sourceDir, 'node_modules', 'package.js'), 'not web content'),
  ]);

  await prepareWeb({ sourceDir, outputDir });

  assert.equal(await readFile(join(outputDir, 'index.html'), 'utf8'), 'tuner');
  assert.equal(await readFile(join(outputDir, 'app.js'), 'utf8'), 'app');
  assert.equal(await readFile(join(outputDir, 'styles.css'), 'utf8'), 'styles');
  assert.equal(
    await readFile(join(outputDir, 'manifest.webmanifest'), 'utf8'),
    'manifest',
  );
  assert.equal(await readFile(join(outputDir, 'sw.js'), 'utf8'), 'service worker');
  assert.equal(await readFile(join(outputDir, 'src', 'pitch.mjs'), 'utf8'), 'pitch');
  assert.equal(await readFile(join(outputDir, 'assets', 'icon.svg'), 'utf8'), 'icon');
  assert.equal(await exists(join(outputDir, 'package.json')), false);
  assert.equal(await exists(join(outputDir, 'tests')), false);
  assert.equal(await exists(join(outputDir, 'node_modules')), false);
});
