#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

export const RUNTIME_FILES = [
  'manifest.json',
  'background.js',
  'update-utils.js',
  'popup.html',
  'popup.js',
  'options.html',
  'options.js',
  'topics.json',
  'update.bat',
  'update.command',
  'LICENSE',
];
export const RUNTIME_DIRS = ['icons'];

function parseArgs(argv) {
  const args = { tag: '', outDir: DIST_DIR };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--tag' && argv[i + 1]) {
      args.tag = String(argv[++i]).trim();
    } else if (argv[i] === '--out-dir' && argv[i + 1]) {
      args.outDir = path.resolve(argv[++i]);
    }
  }
  return args;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function validateReleaseMetadata(expectedTag = '') {
  const manifest = readJson(path.join(ROOT_DIR, 'manifest.json'));
  const versionManifest = readJson(path.join(ROOT_DIR, 'version.json'));

  const manifestVersion = String(manifest.version || '').trim();
  const remoteVersion = String(versionManifest.version || '').trim();

  if (!/^\d+(?:\.\d+){1,3}$/.test(manifestVersion)) {
    throw new Error(`Invalid manifest.json version: "${manifestVersion}"`);
  }
  if (manifestVersion !== remoteVersion) {
    throw new Error(
      `Version mismatch: manifest.json="${manifestVersion}" vs version.json="${remoteVersion}"`
    );
  }

  if (expectedTag) {
    const cleanTag = expectedTag.replace(/^v/i, '');
    if (cleanTag !== manifestVersion) {
      throw new Error(
        `Tag mismatch: tag="${expectedTag}" expects "${cleanTag}", but manifest.json="${manifestVersion}"`
      );
    }
  }

  for (const relPath of RUNTIME_FILES) {
    if (!fs.existsSync(path.join(ROOT_DIR, relPath))) {
      throw new Error(`Missing required runtime file: ${relPath}`);
    }
  }
  for (const dirName of RUNTIME_DIRS) {
    if (!fs.existsSync(path.join(ROOT_DIR, dirName))) {
      throw new Error(`Missing required runtime directory: ${dirName}`);
    }
  }

  return { manifest, versionManifest, version: manifestVersion };
}

export function buildZip(outputPath) {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  if (fs.existsSync(outputPath)) {
    fs.unlinkSync(outputPath);
  }

  const entries = [...RUNTIME_FILES, ...RUNTIME_DIRS];
  try {
    execFileSync('zip', ['-r', '-q', outputPath, ...entries, '-x', '*.DS_Store'], {
      cwd: ROOT_DIR,
      stdio: 'pipe',
    });
    return outputPath;
  } catch (err) {
    if (err && err.code !== 'ENOENT') {
      throw err;
    }
  }

  const pyScript = [
    'import os, sys, zipfile',
    'out_path = sys.argv[1]',
    'items = sys.argv[2:]',
    'def add_file(zf, src, arcname):',
    '    info = zipfile.ZipInfo.from_file(src, arcname)',
    '    info.compress_type = zipfile.ZIP_DEFLATED',
    '    with open(src, "rb") as fp:',
    '        zf.writestr(info, fp.read())',
    'with zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED) as zf:',
    '    for item in items:',
    '        if os.path.isdir(item):',
    '            for root, _, files in os.walk(item):',
    '                for f in sorted(files):',
    '                    if f == ".DS_Store": continue',
    '                    full = os.path.join(root, f)',
    '                    add_file(zf, full, os.path.relpath(full, "."))',
    '        else:',
    '            add_file(zf, item, item)',
  ].join('\n');

  execFileSync('python3', ['-I', '-c', pyScript, outputPath, ...entries], {
    cwd: ROOT_DIR,
    stdio: 'pipe',
  });
  return outputPath;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const { tag, outDir } = parseArgs(process.argv.slice(2));
  const { version } = validateReleaseMetadata(tag);
  const zipPath = path.join(outDir, `Rewards_Helper-v${version}.zip`);
  buildZip(zipPath);
  console.log(`Built ${path.relative(ROOT_DIR, zipPath)} (v${version})`);
}
