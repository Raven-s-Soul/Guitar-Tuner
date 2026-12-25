import { cp, mkdir, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WEB_ENTRIES = [
  'index.html',
  'styles.css',
  'app.js',
  'manifest.webmanifest',
  'sw.js',
  'src',
  'assets',
];

export async function prepareWeb({ sourceDir, outputDir }) {
  if (resolve(sourceDir) === resolve(outputDir)) {
    throw new Error('The web output directory must differ from the source directory.');
  }

  await rm(outputDir, { recursive: true, force: true });
  await mkdir(outputDir, { recursive: true });

  for (const entry of WEB_ENTRIES) {
    await cp(join(sourceDir, entry), join(outputDir, entry), { recursive: true });
  }
}

const isMain = process.argv[1]
  && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  const projectRoot = fileURLToPath(new URL('../', import.meta.url));
  const outputDir = join(projectRoot, 'www');
  await prepareWeb({ sourceDir: projectRoot, outputDir });
  console.log(`Prepared Capacitor web assets in ${outputDir}`);
}
