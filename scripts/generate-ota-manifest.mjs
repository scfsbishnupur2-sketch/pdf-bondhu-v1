#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');

if (!fs.existsSync(distDir)) {
  console.error('[OTA] dist/ directory not found. Run vite build first.');
  process.exit(1);
}

const IGNORED_DIRS = new Set(['aistudio', 'tools']);
const IGNORED_FILES = new Set(['ota-manifest.json', '.nojekyll', '.DS_Store', 'Thumbs.db']);

function walkFiles(dir, prefix = '') {
  const results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.') && entry.name !== '.well-known') continue;
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      results.push(...walkFiles(abs, rel));
    } else if (entry.isFile()) {
      if (IGNORED_FILES.has(entry.name)) continue;
      results.push({ rel: rel.replace(/\\/g, '/'), abs });
    }
  }
  return results;
}

function sha256File(absPath) {
  const buf = fs.readFileSync(absPath);
  return {
    sha256: createHash('sha256').update(buf).digest('hex'),
    size: buf.length,
  };
}

let appVersion = '3.0.3';
const versionJsonPath = path.join(distDir, 'version.json');
let existingVersionObj = {};
if (fs.existsSync(versionJsonPath)) {
  try {
    existingVersionObj = JSON.parse(fs.readFileSync(versionJsonPath, 'utf8'));
    if (existingVersionObj && existingVersionObj.version) {
      appVersion = String(existingVersionObj.version);
    }
  } catch {
    existingVersionObj = {};
  }
}

// Compute file hashes before writing version.json (exclude version.json from hash input first so buildHash is deterministic)
const rawFiles = walkFiles(distDir).sort((a, b) => a.rel.localeCompare(b.rel));
const hashLines = [];
const fileMap = {};

for (const item of rawFiles) {
  if (item.rel === 'version.json') continue;
  const info = sha256File(item.abs);
  fileMap[item.rel] = info;
  hashLines.push(`${item.rel}:${info.sha256}`);
}

const buildHash = createHash('sha256').update(hashLines.join('\n')).digest('hex');
const shortBuild = buildHash.slice(0, 12);
const builtAt = new Date().toISOString();
const commitSha = (process.env.GITHUB_SHA || '').slice(0, 12);

const updatedVersion = {
  ...existingVersionObj,
  version: appVersion,
  build: shortBuild,
  buildHash,
  commitSha: commitSha || existingVersionObj.commitSha || '',
  updatedAt: builtAt.slice(0, 10),
  builtAt,
};

fs.writeFileSync(versionJsonPath, JSON.stringify(updatedVersion, null, 2) + '\n', 'utf8');
fileMap['version.json'] = sha256File(versionJsonPath);

const manifest = {
  schema: 1,
  version: appVersion,
  build: shortBuild,
  buildHash,
  commitSha: commitSha || '',
  builtAt,
  fileCount: Object.keys(fileMap).length,
  files: fileMap,
};

const manifestPath = path.join(distDir, 'ota-manifest.json');
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

console.log(
  `[OTA] Generated dist/ota-manifest.json (v${appVersion}, build ${shortBuild}, ${manifest.fileCount} files)`
);
