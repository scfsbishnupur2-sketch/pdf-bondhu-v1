import fs from 'node:fs';
import path from 'node:path';
import { transform } from 'esbuild';

const DIST_DIR = path.resolve(process.cwd(), 'dist');

function getDirSize(dir) {
  let total = 0;
  if (!fs.existsSync(dir)) return 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) total += getDirSize(full);
    else if (entry.isFile()) total += fs.statSync(full).size;
  }
  return total;
}

function fmtMB(bytes) {
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

function fmtKB(bytes) {
  return (bytes / 1024).toFixed(1) + ' KB';
}

function removeMaps(dir) {
  let removed = 0;
  let saved = 0;
  if (!fs.existsSync(dir)) return { removed, saved };
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = removeMaps(full);
      removed += sub.removed;
      saved += sub.saved;
    } else if (entry.isFile() && entry.name.endsWith('.map')) {
      saved += fs.statSync(full).size;
      fs.unlinkSync(full);
      removed++;
    }
  }
  return { removed, saved };
}

async function run() {
  if (!fs.existsSync(DIST_DIR)) {
    console.warn('[optimize-dist] dist/ does not exist, skipping.');
    return;
  }

  const totalBefore = getDirSize(DIST_DIR);

  // 1. Remove unused assets/aistudio bundle from dist/ (not referenced by app or landing pages)
  const unusedAiDir = path.join(DIST_DIR, 'assets', 'aistudio');
  let unusedSaved = 0;
  if (fs.existsSync(unusedAiDir)) {
    unusedSaved = getDirSize(unusedAiDir);
    fs.rmSync(unusedAiDir, { recursive: true, force: true });
    console.log(`[optimize-dist] Removed unused dist/assets/aistudio/ (-${fmtMB(unusedSaved)})`);
  }

  // 2. Remove any leftover source maps (*.map)
  const mapStats = removeMaps(DIST_DIR);
  if (mapStats.removed > 0) {
    console.log(`[optimize-dist] Removed ${mapStats.removed} source maps (-${fmtKB(mapStats.saved)})`);
  }

  // 3. Minify top-level dist/*.js scripts (keep public/*.js readable; skip dist/vendor/** & sw.js)
  let jsBefore = 0;
  let jsAfter = 0;
  let minifiedCount = 0;
  for (const entry of fs.readdirSync(DIST_DIR, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.js') || entry.name === 'sw.js') continue;
    const full = path.join(DIST_DIR, entry.name);
    const src = fs.readFileSync(full, 'utf8');
    jsBefore += Buffer.byteLength(src, 'utf8');
    try {
      const result = await transform(src, {
        loader: 'js',
        minify: true,
        target: 'es2017',
        legalComments: 'none',
        sourcemap: false
      });
      fs.writeFileSync(full, result.code, 'utf8');
      jsAfter += Buffer.byteLength(result.code, 'utf8');
      minifiedCount++;
    } catch (err) {
      console.warn(`[optimize-dist] Skipped minifying ${entry.name}: ${err.message}`);
      jsAfter += Buffer.byteLength(src, 'utf8');
    }
  }

  // 4. Minify top-level dist/*.css (skip vendor)
  let cssBefore = 0;
  let cssAfter = 0;
  let cssCount = 0;
  for (const entry of fs.readdirSync(DIST_DIR, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.css')) continue;
    const full = path.join(DIST_DIR, entry.name);
    const src = fs.readFileSync(full, 'utf8');
    cssBefore += Buffer.byteLength(src, 'utf8');
    try {
      const result = await transform(src, {
        loader: 'css',
        minify: true,
        legalComments: 'none',
        sourcemap: false
      });
      fs.writeFileSync(full, result.code, 'utf8');
      cssAfter += Buffer.byteLength(result.code, 'utf8');
      cssCount++;
    } catch (err) {
      console.warn(`[optimize-dist] Skipped minifying ${entry.name}: ${err.message}`);
      cssAfter += Buffer.byteLength(src, 'utf8');
    }
  }

  const totalAfter = getDirSize(DIST_DIR);
  console.log(`[optimize-dist] Minified ${minifiedCount} JS files: ${fmtMB(jsBefore)} -> ${fmtMB(jsAfter)} (-${fmtMB(jsBefore - jsAfter)})`);
  console.log(`[optimize-dist] Minified ${cssCount} CSS files: ${fmtKB(cssBefore)} -> ${fmtKB(cssAfter)} (-${fmtKB(cssBefore - cssAfter)})`);
  console.log(`[optimize-dist] dist/ total: ${fmtMB(totalBefore)} -> ${fmtMB(totalAfter)} (-${fmtMB(totalBefore - totalAfter)})`);
}

run().catch((err) => {
  console.error('[optimize-dist] Failed:', err);
  process.exit(1);
});
