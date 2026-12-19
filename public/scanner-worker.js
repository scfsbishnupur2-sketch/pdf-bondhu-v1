/* ONEORA Pro Document Scanner Web Worker (Stage 2)
 * Strict ES2017 — Android WebView & Offline PWA compatible.
 *
 * Features:
 * 1. Lazy-loads local ./vendor/opencv.js with byte-level progress events & pure-JS fallback.
 * 2. Sharpness scoring via Variance of Laplacian (burst best-frame selection & blur rejection).
 * 3. Multi-strategy edge detection (~720px input):
 *    - Strategy A: Adaptive Canny + dilate/close + contours + convex hull + approxPolyDP
 *    - Strategy B: Colour-gradient (Lab / per-channel RGB) + Hough lines + 4-line intersection
 *    - Strategy C: Low-saturation/high-value paper mask + centre-seeded GrabCut + quad fit
 *    - Partial-page line extension to frame border
 *    - Unified 5-factor candidate scoring (edge support, area, convexity, 90deg angles, contrast)
 * 4. Full-res bicubic perspective warp (OpenCV INTER_CUBIC + pure-JS 4x4 Catmull-Rom bicubic),
 *    ~1% edge-shadow trim, A4 output sizing in Document mode, and upright text auto-rotation.
 */
'use strict';

var cvInstance = null;
var cvInitPromise = null;
var cvLoadFailed = false;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function hypot2(dx, dy) {
  return Math.sqrt(dx * dx + dy * dy);
}

function emitWorkerEvent(eventName, data) {
  try {
    self.postMessage({ event: eventName, data: data || {} });
  } catch (e) {}
}

/* ============================================================================
 * 1. LAZY OPENCV.JS LOADER (LOCAL ./vendor/opencv.js WITH PROGRESS + FALLBACK)
 * ========================================================================== */
function initOpenCV() {
  if (cvInstance) {
    return Promise.resolve({ ready: true, engine: 'opencv' });
  }
  if (cvLoadFailed) {
    return Promise.resolve({ ready: false, engine: 'purejs', reason: 'previously-failed' });
  }
  if (cvInitPromise) return cvInitPromise;

  cvInitPromise = new Promise(function (resolve) {
    var settled = false;
    function finish(ok, reason) {
      if (settled) return;
      settled = true;
      if (!ok) cvLoadFailed = true;
      resolve({
        ready: Boolean(ok && cvInstance),
        engine: ok && cvInstance ? 'opencv' : 'purejs',
        reason: reason || ''
      });
    }

    if (typeof fetch !== 'function' || typeof importScripts !== 'function' || typeof Blob === 'undefined' || typeof URL === 'undefined' || typeof WebAssembly === 'undefined') {
      finish(false, 'unsupported-env');
      return;
    }

    var timeoutId = setTimeout(function () {
      finish(false, 'init-timeout');
    }, 18000);

    emitWorkerEvent('cvProgress', { pct: 2, loaded: 0, total: 0, phase: 'fetching' });

    fetch('./vendor/opencv.js', { cache: 'force-cache' })
      .then(function (resp) {
        if (!resp || !resp.ok) throw new Error('HTTP ' + (resp ? resp.status : 0));
        var total = parseInt(resp.headers && resp.headers.get ? (resp.headers.get('content-length') || '0') : '0', 10) || 10300000;
        if (resp.body && typeof resp.body.getReader === 'function') {
          var reader = resp.body.getReader();
          var chunks = [];
          var loaded = 0;
          var lastPct = 2;
          function pump() {
            return reader.read().then(function (step) {
              if (step.done) {
                emitWorkerEvent('cvProgress', { pct: 88, loaded: loaded, total: Math.max(total, loaded), phase: 'compiling' });
                return new Blob(chunks, { type: 'application/javascript' });
              }
              if (step.value) {
                chunks.push(step.value);
                loaded += step.value.byteLength || step.value.length || 0;
                var pct = Math.min(86, Math.max(5, Math.round((loaded / Math.max(total, loaded)) * 86)));
                if (pct - lastPct >= 4) {
                  lastPct = pct;
                  emitWorkerEvent('cvProgress', { pct: pct, loaded: loaded, total: Math.max(total, loaded), phase: 'fetching' });
                }
              }
              return pump();
            });
          }
          return pump();
        }
        return resp.blob();
      })
      .then(function (blob) {
        var blobUrl = URL.createObjectURL(blob);
        function markReady(inst) {
          if (!inst || !inst.Mat) return;
          cvInstance = inst;
          clearTimeout(timeoutId);
          emitWorkerEvent('cvProgress', { pct: 100, loaded: 1, total: 1, phase: 'ready' });
          finish(true, 'ok');
        }

        self.Module = {
          onRuntimeInitialized: function () {
            if (self.cv && self.cv.Mat) markReady(self.cv);
          }
        };

        try {
          importScripts(blobUrl);
        } catch (impErr) {
          try { URL.revokeObjectURL(blobUrl); } catch (e2) {}
          clearTimeout(timeoutId);
          finish(false, impErr && impErr.message ? impErr.message : 'importScripts-failed');
          return;
        }
        try { URL.revokeObjectURL(blobUrl); } catch (e3) {}

        if (self.cv && typeof self.cv.then === 'function') {
          self.cv.then(function (resolvedCv) {
            self.cv = resolvedCv;
            markReady(resolvedCv);
          }, function () {
            clearTimeout(timeoutId);
            finish(false, 'promise-rejected');
          });
        } else if (self.cv && self.cv.Mat) {
          markReady(self.cv);
        } else if (self.cv) {
          var prevInit = self.cv.onRuntimeInitialized;
          self.cv.onRuntimeInitialized = function () {
            if (typeof prevInit === 'function') {
              try { prevInit(); } catch (e4) {}
            }
            markReady(self.cv);
          };
        }
      })
      .catch(function (err) {
        clearTimeout(timeoutId);
        finish(false, err && err.message ? err.message : 'fetch-failed');
      });
  });

  return cvInitPromise;
}

/* ============================================================================
 * 2. SHARPNESS MEASUREMENT (VARIANCE OF LAPLACIAN)
 * ========================================================================== */
function measureSharpness(rgbaBuf, width, height) {
  var data = new Uint8ClampedArray(rgbaBuf);
  var w = width;
  var h = height;
  var x0 = Math.max(2, Math.floor(w * 0.14));
  var x1 = Math.min(w - 2, Math.ceil(w * 0.86));
  var y0 = Math.max(2, Math.floor(h * 0.14));
  var y1 = Math.min(h - 2, Math.ceil(h * 0.86));
  var gray = new Float32Array(w * h);
  var i, idx;
  for (i = 0; i < w * h; i++) {
    idx = i * 4;
    gray[i] = data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114;
  }

  var sum = 0;
  var sumSq = 0;
  var count = 0;
  for (var y = y0; y < y1; y++) {
    var row = y * w;
    for (var x = x0; x < x1; x++) {
      var c = row + x;
      var lap = gray[c - w] + gray[c + w] + gray[c - 1] + gray[c + 1] - 4 * gray[c];
      sum += lap;
      sumSq += lap * lap;
      count++;
    }
  }
  if (count === 0) return { variance: 0, isBlurry: true };
  var mean = sum / count;
  var variance = Math.max(0, sumSq / count - mean * mean);
  // Normalize slightly for resolution differences (calibrated for ~480px copy)
  return {
    variance: Math.round(variance * 10) / 10,
    isBlurry: variance < 24
  };
}

/* ============================================================================
 * 3. GEOMETRY, CONVEXITY, QUADRILATERAL ORDERING & CANDIDATE SCORING
 * ========================================================================== */
function orderPoints(pts) {
  var arr = pts.map(function (p) { return { x: p.x, y: p.y }; });
  arr.sort(function (a, b) { return (a.x + a.y) - (b.x + b.y); });
  var tl = arr[0];
  var br = arr[3];
  var rem = [arr[1], arr[2]];
  rem.sort(function (a, b) { return (a.x - a.y) - (b.x - b.y); });
  return [tl, rem[1], br, rem[0]];
}

function quadAreaNorm(q) {
  var a = 0;
  for (var i = 0; i < 4; i++) {
    var j = (i + 1) % 4;
    a += q[i].x * q[j].y - q[j].x * q[i].y;
  }
  return Math.abs(a) * 0.5;
}

function isQuadConvex(q) {
  var sign = 0;
  for (var i = 0; i < 4; i++) {
    var p0 = q[i];
    var p1 = q[(i + 1) % 4];
    var p2 = q[(i + 2) % 4];
    var cross = (p1.x - p0.x) * (p2.y - p1.y) - (p1.y - p0.y) * (p2.x - p1.x);
    if (Math.abs(cross) < 1e-6) return false;
    var s = cross > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (sign !== s) return false;
  }
  return true;
}

function quadAngleScore(q) {
  var minCosDiff = 0;
  var worstDev = 0;
  for (var i = 0; i < 4; i++) {
    var prev = q[(i + 3) % 4];
    var curr = q[i];
    var next = q[(i + 1) % 4];
    var v1x = prev.x - curr.x;
    var v1y = prev.y - curr.y;
    var v2x = next.x - curr.x;
    var v2y = next.y - curr.y;
    var len1 = hypot2(v1x, v1y);
    var len2 = hypot2(v2x, v2y);
    if (len1 < 0.08 || len2 < 0.08) return { ok: false, score: 0 };
    var cosA = clamp((v1x * v2x + v1y * v2y) / (len1 * len2), -1, 1);
    var deg = Math.acos(cosA) * 180 / Math.PI;
    var dev = Math.abs(deg - 90);
    if (dev > 48) return { ok: false, score: 0 };
    minCosDiff += dev;
    if (dev > worstDev) worstDev = dev;
  }
  var avgDev = minCosDiff / 4;
  var score = clamp(1 - (avgDev / 40) * 0.7 - (worstDev / 52) * 0.3, 0, 1);
  return { ok: true, score: score };
}

function quadAspectValid(q) {
  var topW = hypot2(q[1].x - q[0].x, q[1].y - q[0].y);
  var botW = hypot2(q[2].x - q[3].x, q[2].y - q[3].y);
  var leftH = hypot2(q[3].x - q[0].x, q[3].y - q[0].y);
  var rightH = hypot2(q[2].x - q[1].x, q[2].y - q[1].y);
  var avgW = (topW + botW) * 0.5;
  var avgH = (leftH + rightH) * 0.5;
  if (avgW < 0.16 || avgH < 0.16) return false;
  var ar = avgW / Math.max(0.001, avgH);
  return ar >= 0.34 && ar <= 2.9;
}

function intersectLines(a1, b1, c1, a2, b2, c2) {
  // Line: a*x + b*y + c = 0
  var det = a1 * b2 - a2 * b1;
  if (Math.abs(det) < 1e-6) return null;
  return {
    x: (b1 * c2 - b2 * c1) / det,
    y: (c1 * a2 - c2 * a1) / det
  };
}

function lineFromPoints(p1, p2) {
  var a = p1.y - p2.y;
  var b = p2.x - p1.x;
  var n = hypot2(a, b);
  if (n < 1e-6) return null;
  a /= n;
  b /= n;
  var c = -(a * p1.x + b * p1.y);
  return { a: a, b: b, c: c };
}

/* Compute per-channel colour-gradient map (RGB + Lab-like opponent chroma) so white paper
 * on white cloth / stacked sheets still produces detectable edges! */
function buildFeatureMaps(data, w, h, fastMode) {
  var n = w * h;
  var lum = new Float32Array(n);
  var chR = new Float32Array(n);
  var chG = new Float32Array(n);
  var chB = new Float32Array(n);
  var chO = new Float32Array(n); // B - (R+G)/2
  var sat = new Float32Array(n);
  var val = new Float32Array(n);

  var i, idx, r, g, b, mx, mn;
  for (i = 0; i < n; i++) {
    idx = i << 2;
    r = data[idx];
    g = data[idx + 1];
    b = data[idx + 2];
    chR[i] = r;
    chG[i] = g;
    chB[i] = b;
    lum[i] = r * 0.299 + g * 0.587 + b * 0.114;
    chO[i] = b - (r + g) * 0.5;
    mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
    mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
    val[i] = mx;
    sat[i] = mx > 1 ? ((mx - mn) * 255 / mx) : 0;
  }

  var colorGrad = new Float32Array(n);
  var maxGrad = 1;
  var x, y, row, p;

  if (fastMode) {
    // Fast live-viewfinder gradient: luminance + opponent-chroma Sobel (~5x faster than 5-channel smoothed Sobel)
    for (y = 1; y < h - 1; y++) {
      row = y * w;
      for (x = 1; x < w - 1; x++) {
        p = row + x;
        var tl = p - w - 1, tc = p - w, tr = p - w + 1;
        var ml = p - 1, mr = p + 1;
        var bl = p + w - 1, bc = p + w, br = p + w + 1;
        var gxL = -lum[tl] + lum[tr] - 2 * lum[ml] + 2 * lum[mr] - lum[bl] + lum[br];
        var gyL = -lum[tl] - 2 * lum[tc] - lum[tr] + lum[bl] + 2 * lum[bc] + lum[br];
        var gL = (gxL < 0 ? -gxL : gxL) + (gyL < 0 ? -gyL : gyL);
        var gxO = -chO[tl] + chO[tr] - 2 * chO[ml] + 2 * chO[mr] - chO[bl] + chO[br];
        var gyO = -chO[tl] - 2 * chO[tc] - chO[tr] + chO[bl] + 2 * chO[bc] + chO[br];
        var gO = ((gxO < 0 ? -gxO : gxO) + (gyO < 0 ? -gyO : gyO)) * 1.6;
        var mag = (gO > gL ? gO : gL) * 0.25;
        colorGrad[p] = mag;
        if (mag > maxGrad) maxGrad = mag;
      }
    }
    return { lum: lum, chR: chR, chG: chG, chB: chB, chO: chO, sat: sat, val: val, colorGrad: colorGrad, maxGrad: maxGrad };
  }

  // Fast 3x3 box-smoothed RGB+opponent channels for clean cloth-texture suppression before Sobel
  var sR = new Float32Array(n);
  var sG = new Float32Array(n);
  var sB = new Float32Array(n);
  var sA = new Float32Array(n);
  var sO = new Float32Array(n);
  for (y = 1; y < h - 1; y++) {
    row = y * w;
    for (x = 1; x < w - 1; x++) {
      p = row + x;
      var u = p - w, d = p + w;
      sR[p] = (chR[u - 1] + chR[u] + chR[u + 1] + chR[p - 1] + chR[p] + chR[p + 1] + chR[d - 1] + chR[d] + chR[d + 1]) * 0.111111;
      sG[p] = (chG[u - 1] + chG[u] + chG[u + 1] + chG[p - 1] + chG[p] + chG[p + 1] + chG[d - 1] + chG[d] + chG[d + 1]) * 0.111111;
      sB[p] = (chB[u - 1] + chB[u] + chB[u + 1] + chB[p - 1] + chB[p] + chB[p + 1] + chB[d - 1] + chB[d] + chB[d + 1]) * 0.111111;
      sA[p] = sR[p] - sG[p];
      sO[p] = sB[p] - (sR[p] + sG[p]) * 0.5;
    }
  }

  // Colour-gradient magnitude (max of RGB & boosted opponent-chroma Sobel gradients)
  for (y = 2; y < h - 2; y++) {
    row = y * w;
    for (x = 2; x < w - 2; x++) {
      p = row + x;
      var tl2 = p - w - 1, tc2 = p - w, tr2 = p - w + 1;
      var ml2 = p - 1, mr2 = p + 1;
      var bl2 = p + w - 1, bc2 = p + w, br2 = p + w + 1;

      var gxR = -sR[tl2] + sR[tr2] - 2 * sR[ml2] + 2 * sR[mr2] - sR[bl2] + sR[br2];
      var gyR = -sR[tl2] - 2 * sR[tc2] - sR[tr2] + sR[bl2] + 2 * sR[bc2] + sR[br2];
      var gR = (gxR < 0 ? -gxR : gxR) + (gyR < 0 ? -gyR : gyR);

      var gxG = -sG[tl2] + sG[tr2] - 2 * sG[ml2] + 2 * sG[mr2] - sG[bl2] + sG[br2];
      var gyG = -sG[tl2] - 2 * sG[tc2] - sG[tr2] + sG[bl2] + 2 * sG[bc2] + sG[br2];
      var gG = (gxG < 0 ? -gxG : gxG) + (gyG < 0 ? -gyG : gyG);

      var gxB = -sB[tl2] + sB[tr2] - 2 * sB[ml2] + 2 * sB[mr2] - sB[bl2] + sB[br2];
      var gyB = -sB[tl2] - 2 * sB[tc2] - sB[tr2] + sB[bl2] + 2 * sB[bc2] + sB[br2];
      var gB = (gxB < 0 ? -gxB : gxB) + (gyB < 0 ? -gyB : gyB);

      var gxA = -sA[tl2] + sA[tr2] - 2 * sA[ml2] + 2 * sA[mr2] - sA[bl2] + sA[br2];
      var gyA = -sA[tl2] - 2 * sA[tc2] - sA[tr2] + sA[bl2] + 2 * sA[bc2] + sA[br2];
      var gA = ((gxA < 0 ? -gxA : gxA) + (gyA < 0 ? -gyA : gyA)) * 1.65;

      var gxO2 = -sO[tl2] + sO[tr2] - 2 * sO[ml2] + 2 * sO[mr2] - sO[bl2] + sO[br2];
      var gyO2 = -sO[tl2] - 2 * sO[tc2] - sO[tr2] + sO[bl2] + 2 * sO[bc2] + sO[br2];
      var gO2 = ((gxO2 < 0 ? -gxO2 : gxO2) + (gyO2 < 0 ? -gyO2 : gyO2)) * 1.75;

      var mag2 = gR;
      if (gG > mag2) mag2 = gG;
      if (gB > mag2) mag2 = gB;
      if (gA > mag2) mag2 = gA;
      if (gO2 > mag2) mag2 = gO2;
      mag2 *= 0.25;
      colorGrad[p] = mag2;
      if (mag2 > maxGrad) maxGrad = mag2;
    }
  }

  return {
    lum: lum,
    chR: chR,
    chG: chG,
    chB: chB,
    chO: chO,
    sat: sat,
    val: val,
    colorGrad: colorGrad,
    maxGrad: maxGrad
  };
}

/* Unified 5-factor candidate scorer:
 * 1. Edge support along all 4 sides (colour-gradient)
 * 2. Area ratio (prefer 0.20..0.92)
 * 3. Convexity
 * 4. Near-90-degree interior angles
 * 5. Inside vs outside colour & luminance contrast across the 4 sides
 */
/* Estimate interior clean paper statistics (brightness, saturation, RGB, opponent chroma, perimeter paper fraction) */
function estimateQuadPaperStats(q, maps, w, h) {
  var lum = maps.lum;
  var sat = maps.sat;
  var chR = maps.chR;
  var chG = maps.chG;
  var chB = maps.chB;
  var chO = maps.chO;

  var tl = q[0], tr = q[1], br = q[2], bl = q[3];
  function bilerp(u, v) {
    var topX = tl.x + (tr.x - tl.x) * u;
    var topY = tl.y + (tr.y - tl.y) * u;
    var botX = bl.x + (br.x - bl.x) * u;
    var botY = bl.y + (br.y - bl.y) * u;
    return {
      x: topX + (botX - topX) * v,
      y: topY + (botY - topY) * v
    };
  }

  var samples = [];
  var totalSamples = 0;
  var steps = 12;
  for (var iy = 0; iy < steps; iy++) {
    var v = 0.08 + (0.84 * iy) / (steps - 1);
    for (var ix = 0; ix < steps; ix++) {
      var u = 0.08 + (0.84 * ix) / (steps - 1);
      var pt = bilerp(u, v);
      var px = clamp(Math.round(pt.x * (w - 1)), 0, w - 1);
      var py = clamp(Math.round(pt.y * (h - 1)), 0, h - 1);
      var idx = py * w + px;
      totalSamples++;
      if (sat[idx] <= 86 && lum[idx] >= 85) {
        samples.push({ idx: idx, lum: lum[idx] });
      }
    }
  }

  if (samples.length < 6) {
    return {
      paperLum: 200,
      paperSat: 15,
      paperR: 200,
      paperG: 200,
      paperB: 200,
      paperO: 0,
      paperFrac: 0,
      perimPaperFrac: 0,
      cleanCount: samples.length
    };
  }

  // Sort by brightness and average upper 55% of low-saturation interior samples
  // so dark header bands, text, and ink lines never skew paper background stats
  samples.sort(function (a, b) { return a.lum - b.lum; });
  var startK = Math.floor(samples.length * 0.45);
  var sumL = 0, sumS = 0, sumR = 0, sumG = 0, sumB = 0, sumO = 0, cnt = 0;
  for (var k = startK; k < samples.length; k++) {
    var sIdx = samples[k].idx;
    sumL += lum[sIdx];
    sumS += sat[sIdx];
    sumR += chR[sIdx];
    sumG += chG[sIdx];
    sumB += chB[sIdx];
    sumO += chO[sIdx];
    cnt++;
  }
  var pLum = sumL / Math.max(1, cnt);
  var pSat = sumS / Math.max(1, cnt);
  var pR = sumR / Math.max(1, cnt);
  var pG = sumG / Math.max(1, cnt);
  var pB = sumB / Math.max(1, cnt);
  var pO = sumO / Math.max(1, cnt);

  // Count what fraction of interior pixels match paper OR neutral ink inside paper
  var matchCount = 0;
  for (var j = 0; j < samples.length; j++) {
    var mj = samples[j].idx;
    var dRgb = (Math.abs(chR[mj] - pR) + Math.abs(chG[mj] - pG) + Math.abs(chB[mj] - pB)) / 3;
    if (dRgb <= 45 && sat[mj] <= Math.max(76, pSat + 34)) {
      matchCount++;
    }
  }

  // Perimeter ring (2%..5.5% inside EACH side) must look paper-like so boxes bleeding onto tables fail
  var sidePerimFracs = [];
  var ringSteps = 10;
  var minPerimSideFrac = 1.0;
  var tIdx, tv, prPt, px2, py2, pidx, prDiff, sideHits;
  // Side 0: top (v=0.032), Side 1: right (u=0.968), Side 2: bottom (v=0.968), Side 3: left (u=0.032)
  for (var si = 0; si < 4; si++) {
    sideHits = 0;
    for (tIdx = 0; tIdx < ringSteps; tIdx++) {
      tv = 0.10 + (0.80 * tIdx) / (ringSteps - 1);
      if (si === 0) prPt = bilerp(tv, 0.032);
      else if (si === 1) prPt = bilerp(0.968, tv);
      else if (si === 2) prPt = bilerp(tv, 0.968);
      else prPt = bilerp(0.032, tv);

      px2 = clamp(Math.round(prPt.x * (w - 1)), 0, w - 1);
      py2 = clamp(Math.round(prPt.y * (h - 1)), 0, h - 1);
      pidx = py2 * w + px2;
      prDiff = (Math.abs(chR[pidx] - pR) + Math.abs(chG[pidx] - pG) + Math.abs(chB[pidx] - pB)) / 3;
      if (prDiff <= 48 && sat[pidx] <= Math.max(74, pSat + 32) && lum[pidx] >= Math.max(85, pLum - 65)) sideHits++;
    }
    var sFrac = sideHits / ringSteps;
    sidePerimFracs.push(sFrac);
    if (sFrac < minPerimSideFrac) minPerimSideFrac = sFrac;
  }
  var perimPaperFrac = (sidePerimFracs[0] + sidePerimFracs[1] + sidePerimFracs[2] + sidePerimFracs[3]) * 0.25;

  return {
    paperLum: pLum,
    paperSat: pSat,
    paperR: pR,
    paperG: pG,
    paperB: pB,
    paperO: pO,
    paperFrac: matchCount / Math.max(1, totalSamples),
    perimPaperFrac: perimPaperFrac,
    minPerimSideFrac: minPerimSideFrac,
    cleanCount: cnt
  };
}

function isPixelPaperMatch(idx, maps, ref) {
  var s = maps.sat[idx];
  var maxSat = Math.min(70, Math.max(40, ref.sat + 28));
  if (s > maxSat) return false;
  var l = maps.lum[idx];
  if (l < 85 || Math.abs(l - ref.lum) > 27) return false;
  var dRgb = (
    Math.abs(maps.chR[idx] - ref.r) +
    Math.abs(maps.chG[idx] - ref.g) +
    Math.abs(maps.chB[idx] - ref.b)
  ) / 3;
  if (dRgb > 24) return false;
  if (Math.abs(maps.chO[idx] - ref.o) > 8.5) return false;
  return true;
}

/* Sample 8-24 px (scaled from 720px frame) outside an edge + check for outer paper past inner bands */
function analyzeEdgeOutwardBand(p0, p1, cx, cy, maps, w, h, stats, offsetPx) {
  var lum = maps.lum;
  var sat = maps.sat;
  var chR = maps.chR;
  var chG = maps.chG;
  var chB = maps.chB;
  var chO = maps.chO;
  var grad = maps.colorGrad;

  var dx = p1.x - p0.x;
  var dy = p1.y - p0.y;
  var len = hypot2(dx, dy);
  var nx = -dy / Math.max(1e-5, len);
  var ny = dx / Math.max(1e-5, len);
  var midX = (p0.x + p1.x) * 0.5;
  var midY = (p0.y + p1.y) * 0.5;
  if ((midX + nx * 0.02 - cx) * (midX - cx) + (midY + ny * 0.02 - cy) < 0) {
    nx = -nx;
    ny = -ny;
  }

  // Pixel step vector along outward normal in ds grid coordinates
  var nxPx = nx * (w - 1);
  var nyPx = ny * (h - 1);
  var pxNormLen = Math.max(1, hypot2(nxPx, nyPx));
  var stepX = nxPx / pxNormLen;
  var stepY = nyPx / pxNormLen;

  var scale720 = clamp(Math.max(w, h) / 720, 0.42, 1.0);
  var bandStart = Math.max(3, Math.round(8 * scale720));
  var bandEnd = Math.max(10, Math.round(24 * scale720));
  var maxLookahead = Math.max(bandEnd + 8, Math.round(Math.max(w, h) * 0.14));
  var baseOff = offsetPx || 0;

  var sampleCount = 13;
  var locSamples = [];
  var k, t, bxPx, byPx;

  // 1. Estimate local clean paper reference 4..20px inside this edge (handles shadows/lighting gradients)
  for (k = 0; k < sampleCount; k++) {
    t = 0.16 + (0.68 * k) / (sampleCount - 1);
    bxPx = (p0.x + dx * t) * (w - 1) + stepX * baseOff;
    byPx = (p0.y + dy * t) * (h - 1) + stepY * baseOff;
    for (var id = 4; id <= 20; id += 4) {
      var ix = Math.round(bxPx - stepX * id);
      var iy = Math.round(byPx - stepY * id);
      if (ix < 0 || ix >= w || iy < 0 || iy >= h) continue;
      var iIdx = iy * w + ix;
      if (sat[iIdx] <= Math.max(76, stats.paperSat + 32) && lum[iIdx] >= Math.max(85, stats.paperLum - 60)) {
        var gDiff = (Math.abs(chR[iIdx] - stats.paperR) + Math.abs(chG[iIdx] - stats.paperG) + Math.abs(chB[iIdx] - stats.paperB)) / 3;
        if (gDiff <= 50) {
          locSamples.push({ idx: iIdx, lum: lum[iIdx] });
        }
      }
    }
  }

  var locRef = {
    lum: stats.paperLum,
    sat: stats.paperSat,
    r: stats.paperR,
    g: stats.paperG,
    b: stats.paperB,
    o: stats.paperO
  };
  if (locSamples.length >= 4) {
    locSamples.sort(function (a, b) { return a.lum - b.lum; });
    var lStart = Math.floor(locSamples.length * 0.45);
    var lR = 0, lG = 0, lB = 0, lLum = 0, lO = 0, lSat = 0, lCnt = 0;
    for (var ls = lStart; ls < locSamples.length; ls++) {
      var li = locSamples[ls].idx;
      lR += chR[li]; lG += chG[li]; lB += chB[li];
      lLum += lum[li]; lO += chO[li]; lSat += sat[li];
      lCnt++;
    }
    if (lCnt > 0) {
      locRef = {
        lum: lLum / lCnt,
        sat: lSat / lCnt,
        r: lR / lCnt,
        g: lG / lCnt,
        b: lB / lCnt,
        o: lO / lCnt
      };
    }
  }

  // 2. Sample 8-24 px outside edge (plus check if edge already lies near image border)
  var paperHits = 0;
  var totalBand = 0;
  var outOfFrame = 0;
  var boundaryGradHits = 0;
  var gradSpanSamples = 0;

  for (k = 0; k < sampleCount; k++) {
    t = 0.16 + (0.68 * k) / (sampleCount - 1);
    bxPx = (p0.x + dx * t) * (w - 1) + stepX * baseOff;
    byPx = (p0.y + dy * t) * (h - 1) + stepY * baseOff;

    var peakG = 0;
    for (var gd = -2; gd <= 3; gd++) {
      var gx = Math.round(bxPx + stepX * gd);
      var gy = Math.round(byPx + stepY * gd);
      if (gx >= 0 && gx < w && gy >= 0 && gy < h) {
        var gv = grad[gy * w + gx];
        if (gv > peakG) peakG = gv;
      }
    }
    gradSpanSamples++;
    if (peakG >= 18) boundaryGradHits++;

    for (var d = bandStart; d <= bandEnd; d += 2) {
      var ox = Math.round(bxPx + stepX * d);
      var oy = Math.round(byPx + stepY * d);
      if (ox < 0 || ox >= w || oy < 0 || oy >= h) {
        outOfFrame++;
        continue;
      }
      totalBand++;
      if (isPixelPaperMatch(oy * w + ox, maps, locRef)) {
        paperHits++;
      }
    }
  }

  var outPaperFrac = totalBand > 0 ? (paperHits / totalBand) : 0;
  var nearFrameBorder = outOfFrame > (paperHits + totalBand) * 0.55;
  var strongBoundary = gradSpanSamples > 0 && (boundaryGradHits / gradSpanSamples) >= 0.48;

  // 3. Lookahead test across inner dark header band / table border / stamp:
  // If 8-24px immediately outside hits a dark structure, check if matching clean paper resumes further out
  var jumpDistPx = 0;
  var jumpPaperFrac = 0;
  if (!nearFrameBorder && outPaperFrac < 0.45) {
    var consecPaperRows = 0;
    var bestConsecStart = 0;
    var minConsecNeeded = Math.max(3, Math.round(scale720 * 7));
    var sawNonPaper = false;
    var globalRef = {
      lum: stats.paperLum, sat: stats.paperSat,
      r: stats.paperR, g: stats.paperG, b: stats.paperB, o: stats.paperO
    };
    for (var ld = 2; ld <= maxLookahead; ld += 2) {
      var rowHits = 0;
      var rowTot = 0;
      for (k = 0; k < sampleCount; k++) {
        t = 0.16 + (0.68 * k) / (sampleCount - 1);
        bxPx = (p0.x + dx * t) * (w - 1) + stepX * baseOff;
        byPx = (p0.y + dy * t) * (h - 1) + stepY * baseOff;
        var lx = Math.round(bxPx + stepX * ld);
        var ly = Math.round(byPx + stepY * ld);
        if (lx < 0 || lx >= w || ly < 0 || ly >= h) continue;
        rowTot++;
        var lIdx = ly * w + lx;
        if (isPixelPaperMatch(lIdx, maps, locRef) || isPixelPaperMatch(lIdx, maps, globalRef)) {
          rowHits++;
        }
      }
      var fracD = rowTot >= 6 ? (rowHits / rowTot) : 0;
      if (fracD < 0.30) {
        sawNonPaper = true;
        consecPaperRows = 0;
      } else if (sawNonPaper && fracD >= 0.56) {
        if (consecPaperRows === 0) bestConsecStart = ld;
        consecPaperRows += 2;
        if (fracD > jumpPaperFrac) jumpPaperFrac = fracD;
        if (consecPaperRows >= minConsecNeeded) {
          jumpDistPx = bestConsecStart + Math.round(consecPaperRows * 0.5);
          break;
        }
      } else {
        consecPaperRows = 0;
      }
    }
  }

  return {
    nx: nx,
    ny: ny,
    stepX: stepX,
    stepY: stepY,
    pxNormLen: pxNormLen,
    bandStart: bandStart,
    bandEnd: bandEnd,
    locRef: locRef,
    outPaperFrac: outPaperFrac,
    nearFrameBorder: nearFrameBorder,
    strongBoundary: strongBoundary,
    jumpDistPx: jumpDistPx,
    jumpPaperFrac: jumpPaperFrac
  };
}

/* Unified 5-factor candidate scorer:
 * 1. Edge support along all 4 sides (colour-gradient)
 * 2. Area ratio (prefer 0.20..0.92)
 * 3. Convexity
 * 4. Near-90-degree interior angles
 * 5. Inside vs outside colour & luminance contrast across the 4 sides + inner-structure rejection
 */
function scoreCandidateQuad(rawPts, maps, w, h, strategyWeight) {
  if (!rawPts || rawPts.length !== 4) return null;
  var q = orderPoints(rawPts.map(function (p) {
    return { x: clamp(p.x, 0, 1), y: clamp(p.y, 0, 1) };
  }));
  if (!isQuadConvex(q)) return null;
  var area = quadAreaNorm(q);
  if (area < 0.18 || area > 0.992) return null;
  if (!quadAspectValid(q)) return null;
  var ang = quadAngleScore(q);
  if (!ang.ok) return null;

  var grad = maps.colorGrad;
  var chR = maps.chR;
  var chG = maps.chG;
  var chB = maps.chB;
  var lum = maps.lum;
  var sat = maps.sat;

  var paperStats = estimateQuadPaperStats(q, maps, w, h);

  // Centroid of quad
  var cx = (q[0].x + q[1].x + q[2].x + q[3].x) * 0.25;
  var cy = (q[0].y + q[1].y + q[2].y + q[3].y) * 0.25;

  var edgeSupports = [];
  var contrastSides = [];
  var borderSides = 0;
  var innerEdgeFlags = 0;
  var topPaperOutside = false;

  for (var s = 0; s < 4; s++) {
    var p0 = q[s];
    var p1 = q[(s + 1) % 4];
    var midX = (p0.x + p1.x) * 0.5;
    var midY = (p0.y + p1.y) * 0.5;
    var onBorder = (midX < 0.022 || midX > 0.978 || midY < 0.022 || midY > 0.978);
    if (onBorder) borderSides++;

    var dx = p1.x - p0.x;
    var dy = p1.y - p0.y;
    var len = hypot2(dx, dy);
    // Outward normal (away from centroid)
    var nx = -dy / Math.max(1e-5, len);
    var ny = dx / Math.max(1e-5, len);
    if ((midX + nx * 0.02 - cx) * (midX - cx) + (midY + ny * 0.02 - cy) * (midY - cy) < 0) {
      nx = -nx;
      ny = -ny;
    }

    var bandInfo = (!onBorder && paperStats.cleanCount >= 8)
      ? analyzeEdgeOutwardBand(p0, p1, cx, cy, maps, w, h, paperStats, 0)
      : null;

    var samples = 24;
    var strongCount = 0;
    var gradSum = 0;
    var contrastSum = 0;
    var contrastCount = 0;

    for (var k = 2; k < samples - 2; k++) {
      var t = k / (samples - 1);
      var sx = p0.x + dx * t;
      var sy = p0.y + dy * t;
      // Peak gradient within +-3px along normal
      var bestG = 0;
      for (var off = -3; off <= 3; off++) {
        var gx = clamp(Math.round(sx * (w - 1) + nx * off), 0, w - 1);
        var gy = clamp(Math.round(sy * (h - 1) + ny * off), 0, h - 1);
        var gv = grad[gy * w + gx];
        if (gv > bestG) bestG = gv;
      }
      gradSum += bestG;
      if (bestG > 11) strongCount++;

      if (!onBorder) {
        var inX = clamp(Math.round((sx - nx * 0.032) * (w - 1)), 0, w - 1);
        var inY = clamp(Math.round((sy - ny * 0.032) * (h - 1)), 0, h - 1);
        var outX = clamp(Math.round((sx + nx * 0.032) * (w - 1)), 0, w - 1);
        var outY = clamp(Math.round((sy + ny * 0.032) * (h - 1)), 0, h - 1);
        var inIdx = inY * w + inX;
        var outIdx = outY * w + outX;
        var colorDiff = (
          Math.abs(chR[inIdx] - chR[outIdx]) +
          Math.abs(chG[inIdx] - chG[outIdx]) +
          Math.abs(chB[inIdx] - chB[outIdx])
        ) / 3;
        var inO = chB[inIdx] - (chR[inIdx] + chG[inIdx]) * 0.5;
        var outO = chB[outIdx] - (chR[outIdx] + chG[outIdx]) * 0.5;
        var chromaDiff = Math.abs(inO - outO);
        var lumDiff = lum[inIdx] - lum[outIdx];
        var satBonus = sat[inIdx] < 55 && lum[inIdx] > 120 ? 1.15 : 0.92;
        var sideC = (colorDiff * 0.65 + chromaDiff * 1.45 + Math.max(0, lumDiff) * 0.55) * satBonus;
        // Penalize interior text-margin boxes where both sides of the edge are identical white paper
        if (lum[inIdx] > 215 && lum[outIdx] > 215 && chromaDiff < 5 && colorDiff < 10) {
          sideC *= 0.25;
        }
        contrastSum += sideC;
        contrastCount++;
      }
    }

    var denom = samples - 4;
    var meanGrad = gradSum / denom;
    var support = onBorder ? 0.52 : clamp((strongCount / denom) * 0.65 + clamp(meanGrad / 44, 0, 1) * 0.35, 0, 1);
    var meanContrast = contrastCount > 0 ? clamp((contrastSum / contrastCount) / 46, 0, 1) : 0.45;

    // Inner-structure rejection: if outside 8-24px is still paper OR paper resumes past a dark header band,
    // this edge lies inside the page (not the true paper boundary)
    if (bandInfo && !bandInfo.nearFrameBorder) {
      if (bandInfo.outPaperFrac >= 0.48 && !bandInfo.strongBoundary) {
        innerEdgeFlags++;
        meanContrast *= 0.22;
        support *= 0.68;
        if (s === 0) topPaperOutside = true;
      } else if (bandInfo.jumpDistPx > 0) {
        innerEdgeFlags++;
        meanContrast *= 0.28;
        if (s === 0) topPaperOutside = true;
      }
    }

    edgeSupports.push(support);
    contrastSides.push(meanContrast);
  }

  // Require reasonable support across sides (don't reward a box where 3 sides are in mid-air)
  var sortedEdge = edgeSupports.slice().sort(function (a, b) { return a - b; });
  var edgeScore = (edgeSupports[0] + edgeSupports[1] + edgeSupports[2] + edgeSupports[3]) * 0.25;
  var minEdgePenalty = sortedEdge[0] < 0.18 && borderSides === 0 ? 0.72 : 1.0;

  var contrastScore = (contrastSides[0] + contrastSides[1] + contrastSides[2] + contrastSides[3]) * 0.25;

  // Area score: sweet spot 0.25..0.88; full-frame border box penalized unless genuinely partial
  var areaScore = area < 0.25 ? (area / 0.25) * 0.82
    : area <= 0.88 ? 1.0
    : clamp(1 - (area - 0.88) * 3.5, 0.35, 1);

  if (borderSides >= 4 && area > 0.94) {
    areaScore *= 0.42;
  }

  var innerPenalty = 1.0;
  if (topPaperOutside) {
    innerPenalty *= 0.40;
  } else if (innerEdgeFlags > 0) {
    innerPenalty *= Math.max(0.35, 1 - innerEdgeFlags * 0.26);
  }

  var total = (
    edgeScore * 0.36 +
    contrastScore * 0.24 +
    ang.score * 0.22 +
    areaScore * 0.18
  ) * minEdgePenalty * innerPenalty * (strategyWeight || 1.0);

  return {
    corners: q,
    score: clamp(total, 0, 1),
    edgeScore: edgeScore,
    contrastScore: contrastScore,
    angleScore: ang.score,
    areaRatio: area,
    borderSides: borderSides,
    paperStats: paperStats,
    topPaperOutside: topPaperOutside,
    innerEdgeFlags: innerEdgeFlags
  };
}

/* Outward expansion test (Stage 5):
 * For each edge, sample 8-24 px outside. While the outside still looks like paper
 * (or resumes as clean paper past an inner dark header band/table), move the edge outward
 * until a clear paper/background boundary or image border, then snap to exact boundary. */
function expandQuadOutward(rawPts, maps, w, h) {
  if (!rawPts || rawPts.length !== 4) return null;
  var q = orderPoints(rawPts.map(function (p) {
    return { x: clamp(p.x, 0, 1), y: clamp(p.y, 0, 1) };
  }));
  if (!isQuadConvex(q)) return null;
  var origArea = quadAreaNorm(q);
  if (origArea < 0.10 || origArea > 0.985) return null;

  var stats = estimateQuadPaperStats(q, maps, w, h);
  if (stats.cleanCount < 8 || stats.paperFrac < 0.25) return null;

  var cx = (q[0].x + q[1].x + q[2].x + q[3].x) * 0.25;
  var cy = (q[0].y + q[1].y + q[2].y + q[3].y) * 0.25;
  var scale720 = clamp(Math.max(w, h) / 720, 0.42, 1.0);
  var edgeLines = [];
  var movedAny = false;

  for (var s = 0; s < 4; s++) {
    var p0 = q[s];
    var p1 = q[(s + 1) % 4];
    var midX = (p0.x + p1.x) * 0.5;
    var midY = (p0.y + p1.y) * 0.5;
    var onBorder = (midX < 0.015 || midX > 0.985 || midY < 0.015 || midY > 0.985);
    var baseLine = lineFromPoints(p0, p1);
    if (!baseLine) return null;
    if (onBorder) {
      edgeLines.push(baseLine);
      continue;
    }

    var probe0 = analyzeEdgeOutwardBand(p0, p1, cx, cy, maps, w, h, stats, 0);
    var totalShiftPx = 0;
    var maxShiftPx = Math.round(Math.max(w, h) * 0.58);
    var stepSize = Math.max(3, Math.round(6 * scale720));
    var needSnap = false;
    var safety = 0;

    while (safety < 42 && totalShiftPx < maxShiftPx) {
      safety++;
      var info = (safety === 1)
        ? probe0
        : analyzeEdgeOutwardBand(p0, p1, cx, cy, maps, w, h, stats, totalShiftPx);

      if (info.nearFrameBorder) {
        break;
      }
      if (info.outPaperFrac >= 0.50 && !info.strongBoundary) {
        totalShiftPx += stepSize;
        needSnap = true;
        continue;
      }
      if (info.jumpDistPx > 0 && info.jumpPaperFrac >= 0.54) {
        totalShiftPx += info.jumpDistPx;
        needSnap = true;
        continue;
      }
      break;
    }

    // Refine exact boundary between last paper position and outer background
    if (needSnap && totalShiftPx > 0) {
      var refineSpan = Math.max(12, Math.round(22 * scale720));
      var dMin = Math.max(0, totalShiftPx - 4);
      var dMax = totalShiftPx + refineSpan;
      var dxE = p1.x - p0.x;
      var dyE = p1.y - p0.y;
      var snapPts = [];
      var snapSteps = 13;
      var refLoc = probe0.locRef;

      for (var sk = 0; sk < snapSteps; sk++) {
        var st = 0.16 + (0.68 * sk) / (snapSteps - 1);
        var bpx = (p0.x + dxE * st) * (w - 1);
        var bpy = (p0.y + dyE * st) * (h - 1);
        var lastPaperD = -1;
        for (var dRun = dMin; dRun <= dMax; dRun++) {
          var sx = Math.round(bpx + probe0.stepX * dRun);
          var sy = Math.round(bpy + probe0.stepY * dRun);
          if (sx < 0 || sx >= w || sy < 0 || sy >= h) {
            lastPaperD = dRun;
            break;
          }
          var sIdx = sy * w + sx;
          if (isPixelPaperMatch(sIdx, maps, refLoc) || isPixelPaperMatch(sIdx, maps, {
            lum: stats.paperLum, sat: stats.paperSat,
            r: stats.paperR, g: stats.paperG, b: stats.paperB, o: stats.paperO
          })) {
            lastPaperD = dRun;
          } else if (lastPaperD >= 0) {
            // Confirm it really left paper (check 2px further out)
            var sx2 = Math.round(bpx + probe0.stepX * (dRun + 2));
            var sy2 = Math.round(bpy + probe0.stepY * (dRun + 2));
            if (sx2 >= 0 && sx2 < w && sy2 >= 0 && sy2 < h) {
              var sIdx2 = sy2 * w + sx2;
              if (!isPixelPaperMatch(sIdx2, maps, refLoc)) {
                break;
              }
            } else {
              break;
            }
          }
        }
        if (lastPaperD >= 0) {
          snapPts.push({
            x: clamp((bpx + probe0.stepX * lastPaperD) / (w - 1), 0, 1),
            y: clamp((bpy + probe0.stepY * lastPaperD) / (h - 1), 0, 1),
            d: lastPaperD
          });
        }
      }

      if (snapPts.length >= 5) {
        var dsOnly = snapPts.map(function (pt) { return pt.d; }).sort(function (a, b) { return a - b; });
        var medD = dsOnly[Math.floor(dsOnly.length * 0.5)];
        var inlierPts = snapPts.filter(function (pt) { return Math.abs(pt.d - medD) <= Math.max(4, refineSpan * 0.35); });
        if (inlierPts.length >= 4) {
          var fitted = fitLineLeastSquares(inlierPts);
          // Guard against wild rotation (>20 deg from original side)
          if (fitted) {
            var dotN = Math.abs(fitted.a * baseLine.a + fitted.b * baseLine.b);
            if (dotN >= 0.935) {
              edgeLines.push(fitted);
              movedAny = true;
              continue;
            }
          }
        }
        totalShiftPx = medD;
      }
    }

    if (totalShiftPx >= 3) {
      movedAny = true;
      var normShiftX = (probe0.stepX * totalShiftPx) / Math.max(1, w - 1);
      var normShiftY = (probe0.stepY * totalShiftPx) / Math.max(1, h - 1);
      var sp0 = { x: p0.x + normShiftX, y: p0.y + normShiftY };
      var sp1 = { x: p1.x + normShiftX, y: p1.y + normShiftY };
      var sLine = lineFromPoints(sp0, sp1);
      edgeLines.push(sLine || baseLine);
    } else {
      edgeLines.push(baseLine);
    }
  }

  if (!movedAny || edgeLines.length !== 4) return null;

  var tl = intersectLines(edgeLines[0].a, edgeLines[0].b, edgeLines[0].c, edgeLines[3].a, edgeLines[3].b, edgeLines[3].c);
  var tr = intersectLines(edgeLines[0].a, edgeLines[0].b, edgeLines[0].c, edgeLines[1].a, edgeLines[1].b, edgeLines[1].c);
  var br = intersectLines(edgeLines[2].a, edgeLines[2].b, edgeLines[2].c, edgeLines[1].a, edgeLines[1].b, edgeLines[1].c);
  var bl = intersectLines(edgeLines[2].a, edgeLines[2].b, edgeLines[2].c, edgeLines[3].a, edgeLines[3].b, edgeLines[3].c);
  if (!tl || !tr || !br || !bl) return null;

  var outPts = [tl, tr, br, bl].map(function (pt) {
    return { x: clamp(pt.x, 0, 1), y: clamp(pt.y, 0, 1) };
  });
  var outOrdered = orderPoints(outPts);
  if (!isQuadConvex(outOrdered)) return null;
  if (quadAreaNorm(outOrdered) <= origArea * 1.015) return null;
  return outOrdered;
}

/* Signed perpendicular point-in-quad check (with small tolerance in normalized units) */
function isPointInsideQuad(pt, q, tol) {
  var sign = 0;
  for (var i = 0; i < 4; i++) {
    var a = q[i];
    var b = q[(i + 1) % 4];
    var ex = b.x - a.x;
    var ey = b.y - a.y;
    var elen = hypot2(ex, ey);
    if (elen < 1e-5) return false;
    var cross = ex * (pt.y - a.y) - ey * (pt.x - a.x);
    var dist = cross / elen;
    if (sign === 0) {
      // Orientation of quad corners (clockwise in screen coords -> cross >= 0)
      var cx = (q[0].x + q[1].x + q[2].x + q[3].x) * 0.25;
      var cy = (q[0].y + q[1].y + q[2].y + q[3].y) * 0.25;
      var cCross = ex * (cy - a.y) - ey * (cx - a.x);
      sign = cCross >= 0 ? 1 : -1;
    }
    if (dist * sign < -tol) return false;
  }
  return true;
}

function isQuadContainedIn(innerQ, outerQ, tol) {
  for (var i = 0; i < 4; i++) {
    if (!isPointInsideQuad(innerQ[i], outerQ, tol)) return false;
  }
  return true;
}

function arePaperStatsSimilar(innerStats, outerStats) {
  if (!innerStats || !outerStats) return false;
  if (outerStats.paperFrac < 0.34 || outerStats.perimPaperFrac < 0.48 || outerStats.minPerimSideFrac < 0.40) return false;
  if (Math.abs(innerStats.paperLum - outerStats.paperLum) > 42) return false;
  if (Math.abs(innerStats.paperSat - outerStats.paperSat) > 28) return false;
  var dRgb = (
    Math.abs(innerStats.paperR - outerStats.paperR) +
    Math.abs(innerStats.paperG - outerStats.paperG) +
    Math.abs(innerStats.paperB - outerStats.paperB)
  ) / 3;
  return dRgb <= 42;
}

/* ============================================================================
 * 4. OPENCV.JS STRATEGIES A, B, C
 * ========================================================================== */
function opencvApproxContourToQuad(cv, contour, w, h) {
  var hull = new cv.Mat();
  var approx = new cv.Mat();
  var res = null;
  try {
    cv.convexHull(contour, hull, false, true);
    var peri = cv.arcLength(hull, true);
    var epsList = [0.02, 0.03, 0.04, 0.055, 0.015];
    for (var e = 0; e < epsList.length; e++) {
      cv.approxPolyDP(hull, approx, epsList[e] * peri, true);
      if (approx.rows === 4 && cv.isContourConvex(approx)) {
        var pts = [];
        for (var k = 0; k < 4; k++) {
          pts.push({
            x: clamp(approx.data32S[k * 2] / w, 0, 1),
            y: clamp(approx.data32S[k * 2 + 1] / h, 0, 1)
          });
        }
        res = pts;
        break;
      }
    }
    if (!res && hull.rows >= 4) {
      // Fallback: 4 extreme points on convex hull (TL, TR, BR, BL)
      var tl = null, tr = null, br = null, bl = null;
      var minSum = 1e9, maxSum = -1e9, minDiff = 1e9, maxDiff = -1e9;
      for (var i = 0; i < hull.rows; i++) {
        var hx = hull.data32S[i * 2] / w;
        var hy = hull.data32S[i * 2 + 1] / h;
        var s = hx + hy;
        var d = hx - hy;
        if (s < minSum) { minSum = s; tl = { x: hx, y: hy }; }
        if (s > maxSum) { maxSum = s; br = { x: hx, y: hy }; }
        if (d > maxDiff) { maxDiff = d; tr = { x: hx, y: hy }; }
        if (d < minDiff) { minDiff = d; bl = { x: hx, y: hy }; }
      }
      if (tl && tr && br && bl) res = [tl, tr, br, bl];
    }
  } catch (err) {
    res = null;
  } finally {
    hull.delete();
    approx.delete();
  }
  return res;
}

function runOpenCVStrategies(rgbaData, w, h, maps, skipGrabCut) {
  var cv = cvInstance;
  if (!cv || !cv.Mat) return [];
  var candidates = [];
  var imgArea = w * h;
  var src = null, rgb = null, gray = null, smooth = null;

  try {
    src = new cv.Mat(h, w, cv.CV_8UC4);
    src.data.set(rgbaData);
    rgb = new cv.Mat();
    cv.cvtColor(src, rgb, cv.COLOR_RGBA2RGB);
    gray = new cv.Mat();
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);

    /* ---------- STRATEGY A: Fast Gaussian + Adaptive Canny + Dilate/Close + Contours ---------- */
    smooth = new cv.Mat();
    cv.GaussianBlur(gray, smooth, new cv.Size(5, 5), 0, 0, cv.BORDER_DEFAULT);

    // Estimate median luminance on sampled pixels for adaptive Canny thresholds
    var hist = new Int32Array(256);
    var gBytes = smooth.data;
    var step = Math.max(1, Math.floor(gBytes.length / 8000));
    var totalSamples = 0;
    for (var gi = 0; gi < gBytes.length; gi += step) {
      hist[gBytes[gi]]++;
      totalSamples++;
    }
    var med = 128;
    var acc = 0;
    var half = totalSamples * 0.5;
    for (var hv = 0; hv < 256; hv++) {
      acc += hist[hv];
      if (acc >= half) { med = hv; break; }
    }
    var cannyPairs = [
      [Math.max(12, Math.round(med * 0.52)), Math.min(220, Math.round(med * 1.32))],
      [18, 68],
      [40, 130]
    ];
    var kDil = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(3, 3));
    var kClose = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(7, 7));

    for (var cp = 0; cp < cannyPairs.length; cp++) {
      var edges = new cv.Mat();
      var morphed = new cv.Mat();
      var contours = new cv.MatVector();
      var hierarchy = new cv.Mat();
      try {
        cv.Canny(smooth, edges, cannyPairs[cp][0], cannyPairs[cp][1]);
        cv.dilate(edges, morphed, kDil);
        cv.morphologyEx(morphed, morphed, cv.MORPH_CLOSE, kClose);
        cv.findContours(morphed, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
        for (var ci = 0; ci < contours.size(); ci++) {
          var cnt = contours.get(ci);
          var area = cv.contourArea(cnt);
          var ratio = area / imgArea;
          if (ratio >= 0.18 && ratio <= 0.98) {
            var qPts = opencvApproxContourToQuad(cv, cnt, w, h);
            if (qPts) {
              candidates.push({ pts: qPts, strategy: 'A-opencv-canny', weight: 1.02 });
            }
          }
          cnt.delete();
        }
      } catch (eA) {} finally {
        edges.delete();
        morphed.delete();
        contours.delete();
        hierarchy.delete();
      }
    }
    kDil.delete();
    kClose.delete();

    /* ---------- STRATEGY B: Lab / Colour-Gradient Edges + HoughLinesP -> 4-Line Intersect ---------- */
    var lab = null, channels = null, combinedEdges = null, lines = null;
    try {
      lab = new cv.Mat();
      if (typeof cv.COLOR_RGB2Lab !== 'undefined') {
        cv.cvtColor(rgb, lab, cv.COLOR_RGB2Lab);
      } else {
        lab = rgb.clone();
      }
      channels = new cv.MatVector();
      cv.split(lab, channels);
      combinedEdges = cv.Mat.zeros(h, w, cv.CV_8UC1);
      for (var chIdx = 0; chIdx < channels.size(); chIdx++) {
        var chMat = channels.get(chIdx);
        var chBlur = new cv.Mat();
        var chEdge = new cv.Mat();
        try {
          cv.GaussianBlur(chMat, chBlur, new cv.Size(5, 5), 0);
          var loT = chIdx === 0 ? 22 : 12;
          var hiT = chIdx === 0 ? 75 : 42;
          cv.Canny(chBlur, chEdge, loT, hiT);
          cv.max(combinedEdges, chEdge, combinedEdges);
        } finally {
          chMat.delete();
          chBlur.delete();
          chEdge.delete();
        }
      }

      // Also extract contour quad directly from Lab colour edges
      var kLabClose = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(7, 7));
      var labClosed = new cv.Mat();
      var labContours = new cv.MatVector();
      var labHier = new cv.Mat();
      try {
        cv.morphologyEx(combinedEdges, labClosed, cv.MORPH_CLOSE, kLabClose);
        cv.findContours(labClosed, labContours, labHier, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
        for (var lci = 0; lci < labContours.size(); lci++) {
          var lcnt = labContours.get(lci);
          var lRatio = cv.contourArea(lcnt) / imgArea;
          if (lRatio >= 0.18 && lRatio <= 0.98) {
            var lq = opencvApproxContourToQuad(cv, lcnt, w, h);
            if (lq) candidates.push({ pts: lq, strategy: 'B-opencv-color-contour', weight: 1.03 });
          }
          lcnt.delete();
        }
      } finally {
        kLabClose.delete();
        labClosed.delete();
        labContours.delete();
        labHier.delete();
      }

      // HoughLinesP -> group into Top, Bottom, Left, Right strongest boundary lines
      lines = new cv.Mat();
      var minLineLen = Math.max(28, Math.round(Math.min(w, h) * 0.14));
      cv.HoughLinesP(combinedEdges, lines, 1, Math.PI / 180, 42, minLineLen, Math.round(minLineLen * 0.28));
      var segs = [];
      for (var li = 0; li < lines.rows; li++) {
        var lx1 = lines.data32S[li * 4] / w;
        var ly1 = lines.data32S[li * 4 + 1] / h;
        var lx2 = lines.data32S[li * 4 + 2] / w;
        var ly2 = lines.data32S[li * 4 + 3] / h;
        var slen = hypot2(lx2 - lx1, ly2 - ly1);
        if (slen > 0.11) {
          segs.push({ x1: lx1, y1: ly1, x2: lx2, y2: ly2, len: slen });
        }
      }
      var houghQuad = buildQuadFromSegments(segs);
      if (houghQuad) {
        candidates.push({ pts: houghQuad, strategy: 'B-opencv-hough', weight: 1.04 });
      }
    } catch (eB2) {} finally {
      if (lab) lab.delete();
      if (channels) channels.delete();
      if (combinedEdges) combinedEdges.delete();
      if (lines) lines.delete();
    }

    /* ---------- STRATEGY C: Low-Saturation/High-Value Paper Mask + Centre-Seeded GrabCut ---------- */
    if (!skipGrabCut && typeof cv.grabCut === 'function') {
      var gcW = Math.min(w, 220);
      var gcScale = gcW / w;
      var gcH = Math.max(48, Math.round(h * gcScale));
      var smallRgb = new cv.Mat();
      var hsv = new cv.Mat();
      var gcMask = new cv.Mat(gcH, gcW, cv.CV_8UC1);
      var bgdModel = new cv.Mat();
      var fgdModel = new cv.Mat();
      var binMask = new cv.Mat(gcH, gcW, cv.CV_8UC1);
      var gcContours = new cv.MatVector();
      var gcHier = new cv.Mat();
      try {
        cv.resize(rgb, smallRgb, new cv.Size(gcW, gcH), 0, 0, cv.INTER_AREA);
        cv.cvtColor(smallRgb, hsv, cv.COLOR_RGB2HSV);
        var hsvData = hsv.data;
        var mData = gcMask.data;
        var bMarginX = Math.max(3, Math.round(gcW * 0.035));
        var bMarginY = Math.max(3, Math.round(gcH * 0.035));
        var fgCount = 0;
        var bgCount = 0;
        for (var gy = 0; gy < gcH; gy++) {
          for (var gx = 0; gx < gcW; gx++) {
            var pIdx = gy * gcW + gx;
            var sVal = hsvData[pIdx * 3 + 1];
            var vVal = hsvData[pIdx * 3 + 2];
            var isBorder = gx < bMarginX || gx >= gcW - bMarginX || gy < bMarginY || gy >= gcH - bMarginY;
            var isCenter = gx > gcW * 0.34 && gx < gcW * 0.66 && gy > gcH * 0.34 && gy < gcH * 0.66;
            if (isBorder) {
              mData[pIdx] = (sVal > 55 || vVal < 145) ? cv.GC_BGD : cv.GC_PR_BGD;
              bgCount++;
            } else if (isCenter && sVal <= 78 && vVal >= 125) {
              mData[pIdx] = cv.GC_FGD;
              fgCount++;
            } else if (sVal <= 74 && vVal >= 132) {
              mData[pIdx] = cv.GC_PR_FGD;
              fgCount++;
            } else {
              mData[pIdx] = cv.GC_PR_BGD;
              bgCount++;
            }
          }
        }
        if (fgCount > 40 && bgCount > 40) {
          var rect = new cv.Rect(bMarginX, bMarginY, gcW - bMarginX * 2, gcH - bMarginY * 2);
          cv.grabCut(smallRgb, gcMask, rect, bgdModel, fgdModel, 2, cv.GC_INIT_WITH_MASK);
          var bOut = binMask.data;
          for (var mi = 0; mi < gcW * gcH; mi++) {
            bOut[mi] = (mData[mi] === cv.GC_FGD || mData[mi] === cv.GC_PR_FGD) ? 255 : 0;
          }
          var kGc = cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(5, 5));
          cv.morphologyEx(binMask, binMask, cv.MORPH_CLOSE, kGc);
          kGc.delete();

          cv.findContours(binMask, gcContours, gcHier, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
          var bestGcArea = 0;
          var bestGcQuad = null;
          for (var gci = 0; gci < gcContours.size(); gci++) {
            var gcnt = gcContours.get(gci);
            var gArea = cv.contourArea(gcnt);
            if (gArea > bestGcArea && gArea / (gcW * gcH) >= 0.18) {
              var gq = opencvApproxContourToQuad(cv, gcnt, gcW, gcH);
              if (gq) {
                bestGcArea = gArea;
                bestGcQuad = gq;
              }
            }
            gcnt.delete();
          }
          if (bestGcQuad) {
            candidates.push({ pts: bestGcQuad, strategy: 'C-opencv-grabcut', weight: 1.0 });
          }
        }
      } catch (eC) {} finally {
        smallRgb.delete();
        hsv.delete();
        gcMask.delete();
        bgdModel.delete();
        fgdModel.delete();
        binMask.delete();
        gcContours.delete();
        gcHier.delete();
      }
    }
  } catch (err) {
    // Pure-JS strategies will still run seamlessly
  } finally {
    if (src) src.delete();
    if (rgb) rgb.delete();
    if (gray) gray.delete();
    if (smooth) smooth.delete();
  }

  return candidates;
}

/* Group Hough line segments into Top, Bottom, Left, Right boundary lines & intersect */
function buildQuadFromSegments(segs) {
  if (!segs || segs.length < 4) return null;
  var horiz = [];
  var vert = [];
  for (var i = 0; i < segs.length; i++) {
    var s = segs[i];
    var ang = Math.atan2(s.y2 - s.y1, s.x2 - s.x1) * 180 / Math.PI;
    if (ang < 0) ang += 180;
    var mx = (s.x1 + s.x2) * 0.5;
    var my = (s.y1 + s.y2) * 0.5;
    if (ang < 32 || ang > 148) {
      horiz.push({ s: s, mx: mx, my: my });
    } else if (ang > 58 && ang < 122) {
      vert.push({ s: s, mx: mx, my: my });
    }
  }
  if (horiz.length < 2 || vert.length < 2) return null;

  var topCand = horiz.filter(function (h) { return h.my < 0.45; });
  var botCand = horiz.filter(function (h) { return h.my > 0.55; });
  var leftCand = vert.filter(function (v) { return v.mx < 0.45; });
  var rightCand = vert.filter(function (v) { return v.mx > 0.55; });

  function pickStrongestOuter(list, preferLow, axis) {
    if (!list.length) return null;
    var best = null;
    var bestScore = -1e9;
    for (var j = 0; j < list.length; j++) {
      var item = list[j];
      var pos = axis === 'y' ? item.my : item.mx;
      var outerBonus = preferLow ? (0.5 - pos) : (pos - 0.5);
      var sc = item.s.len * 2.2 + outerBonus * 0.55;
      if (sc > bestScore) {
        bestScore = sc;
        best = item.s;
      }
    }
    return best ? lineFromPoints({ x: best.x1, y: best.y1 }, { x: best.x2, y: best.y2 }) : null;
  }

  var topL = pickStrongestOuter(topCand, true, 'y');
  var botL = pickStrongestOuter(botCand, false, 'y');
  var leftL = pickStrongestOuter(leftCand, true, 'x');
  var rightL = pickStrongestOuter(rightCand, false, 'x');
  if (!topL || !botL || !leftL || !rightL) return null;

  var tl = intersectLines(topL.a, topL.b, topL.c, leftL.a, leftL.b, leftL.c);
  var tr = intersectLines(topL.a, topL.b, topL.c, rightL.a, rightL.b, rightL.c);
  var br = intersectLines(botL.a, botL.b, botL.c, rightL.a, rightL.b, rightL.c);
  var bl = intersectLines(botL.a, botL.b, botL.c, leftL.a, leftL.b, leftL.c);
  if (!tl || !tr || !br || !bl) return null;
  var all = [tl, tr, br, bl];
  for (var k = 0; k < 4; k++) {
    if (all[k].x < -0.18 || all[k].x > 1.18 || all[k].y < -0.18 || all[k].y > 1.18) return null;
  }
  return all;
}

/* ============================================================================
 * 5. PURE-JS MULTI-STRATEGY FALLBACK (ALWAYS RUNS & COMPLEMENTS OPENCV)
 * ========================================================================== */
function pureJsConvexHull(points) {
  if (points.length <= 3) return points.slice();
  var pts = points.slice().sort(function (a, b) {
    return a.x === b.x ? a.y - b.y : a.x - b.x;
  });
  function cross(o, a, b) {
    return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  }
  var lower = [];
  var i;
  for (i = 0; i < pts.length; i++) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], pts[i]) <= 0) {
      lower.pop();
    }
    lower.push(pts[i]);
  }
  var upper = [];
  for (i = pts.length - 1; i >= 0; i--) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], pts[i]) <= 0) {
      upper.pop();
    }
    upper.push(pts[i]);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

function fitQuadToHull(hull) {
  if (!hull || hull.length < 4) return null;
  var tl = null, tr = null, br = null, bl = null;
  var minSum = 1e9, maxSum = -1e9, minDiff = 1e9, maxDiff = -1e9;
  for (var i = 0; i < hull.length; i++) {
    var p = hull[i];
    var s = p.x + p.y;
    var d = p.x - p.y;
    if (s < minSum) { minSum = s; tl = p; }
    if (s > maxSum) { maxSum = s; br = p; }
    if (d > maxDiff) { maxDiff = d; tr = p; }
    if (d < minDiff) { minDiff = d; bl = p; }
  }
  if (!tl || !tr || !br || !bl) return null;
  return [tl, tr, br, bl];
}

function fitLineLeastSquares(pts) {
  if (pts.length < 4) return null;
  var mx = 0, my = 0;
  var i;
  for (i = 0; i < pts.length; i++) { mx += pts[i].x; my += pts[i].y; }
  mx /= pts.length;
  my /= pts.length;
  var sxx = 0, syy = 0, sxy = 0;
  for (i = 0; i < pts.length; i++) {
    var dx = pts[i].x - mx;
    var dy = pts[i].y - my;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  // Normal of best-fit line is eigenvector of smallest eigenvalue
  var theta = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  var nx = -Math.sin(theta);
  var ny = Math.cos(theta);
  var c = -(nx * mx + ny * my);
  return { a: nx, b: ny, c: c };
}

function runPureJSStrategies(data, w, h, maps) {
  var candidates = [];
  var chR = maps.chR;
  var chG = maps.chG;
  var chB = maps.chB;
  var lum = maps.lum;
  var sat = maps.sat;
  var val = maps.val;
  var colorGrad = maps.colorGrad;

  /* ---------- Pure-JS Strategy C: Low-Saturation/High-Value Centre-Seeded Paper Mask ---------- */
  // Estimate border background colour & center foreground colour
  var bR = 0, bG = 0, bB = 0, bCount = 0;
  var cR = 0, cG = 0, cB = 0, cCount = 0;
  var x, y, idx;
  for (y = 0; y < h; y++) {
    for (x = 0; x < w; x++) {
      idx = y * w + x;
      if (x < w * 0.04 || x > w * 0.96 || y < h * 0.04 || y > h * 0.96) {
        bR += chR[idx]; bG += chG[idx]; bB += chB[idx]; bCount++;
      } else if (x > w * 0.3 && x < w * 0.7 && y > h * 0.3 && y < h * 0.7) {
        cR += chR[idx]; cG += chG[idx]; cB += chB[idx]; cCount++;
      }
    }
  }
  bR /= Math.max(1, bCount); bG /= Math.max(1, bCount); bB /= Math.max(1, bCount);
  cR /= Math.max(1, cCount); cG /= Math.max(1, cCount); cB /= Math.max(1, cCount);

  var bgCenterDist = Math.abs(cR - bR) + Math.abs(cG - bG) + Math.abs(cB - bB);
  var bO = bB - (bR + bG) * 0.5;
  var cO = cB - (cR + cG) * 0.5;
  var chromaCenterDist = Math.abs(cO - bO);
  var stride = Math.max(1, Math.round(Math.max(w, h) / 220));
  var mw = Math.max(16, Math.floor(w / stride));
  var mh = Math.max(16, Math.floor(h / stride));
  var mask = new Uint8Array(mw * mh);

  for (var my = 0; my < mh; my++) {
    var sy = Math.min(h - 1, my * stride);
    for (var mx = 0; mx < mw; mx++) {
      var sx = Math.min(w - 1, mx * stride);
      var p = sy * w + sx;
      var pO = chB[p] - (chR[p] + chG[p]) * 0.5;
      var dCenter = Math.abs(chR[p] - cR) + Math.abs(chG[p] - cG) + Math.abs(chB[p] - cB) + Math.abs(pO - cO) * 1.6;
      var dBg = Math.abs(chR[p] - bR) + Math.abs(chG[p] - bG) + Math.abs(chB[p] - bB) + Math.abs(pO - bO) * 1.6;
      var looksPaper = (sat[p] <= 76 && val[p] >= 122);
      if (bgCenterDist > 28 || chromaCenterDist > 10) {
        mask[my * mw + mx] = (dCenter * 1.12 < dBg && (looksPaper || lum[p] > (bR + bG + bB) / 3 + 8 || chromaCenterDist > 10)) ? 1 : 0;
      } else {
        mask[my * mw + mx] = looksPaper && val[p] > 145 ? 1 : 0;
      }
    }
  }

  // Centre-seeded BFS to keep only the main connected paper component
  var visited = new Uint8Array(mw * mh);
  var queue = new Int32Array(mw * mh);
  var qHead = 0, qTail = 0;
  var seedX = Math.floor(mw * 0.5);
  var seedY = Math.floor(mh * 0.5);
  for (var dy = -Math.floor(mh * 0.12); dy <= Math.floor(mh * 0.12); dy++) {
    for (var dx = -Math.floor(mw * 0.12); dx <= Math.floor(mw * 0.12); dx++) {
      var tx = clamp(seedX + dx, 0, mw - 1);
      var ty = clamp(seedY + dy, 0, mh - 1);
      var tp = ty * mw + tx;
      if (mask[tp] && !visited[tp]) {
        visited[tp] = 1;
        queue[qTail++] = tp;
      }
    }
  }
  while (qHead < qTail) {
    var cur = queue[qHead++];
    var cx = cur % mw;
    var cy = (cur - cx) / mw;
    var nb;
    if (cx > 0) { nb = cur - 1; if (mask[nb] && !visited[nb]) { visited[nb] = 1; queue[qTail++] = nb; } }
    if (cx < mw - 1) { nb = cur + 1; if (mask[nb] && !visited[nb]) { visited[nb] = 1; queue[qTail++] = nb; } }
    if (cy > 0) { nb = cur - mw; if (mask[nb] && !visited[nb]) { visited[nb] = 1; queue[qTail++] = nb; } }
    if (cy < mh - 1) { nb = cur + mw; if (mask[nb] && !visited[nb]) { visited[nb] = 1; queue[qTail++] = nb; } }
  }

  if (qTail > mw * mh * 0.16 && qTail < mw * mh * 0.985) {
    var boundaryPts = [];
    for (my = 0; my < mh; my++) {
      for (mx = 0; mx < mw; mx++) {
        var mp = my * mw + mx;
        if (!visited[mp]) continue;
        if (mx === 0 || mx === mw - 1 || my === 0 || my === mh - 1 ||
            !visited[mp - 1] || !visited[mp + 1] || !visited[mp - mw] || !visited[mp + mw]) {
          boundaryPts.push({ x: mx / (mw - 1), y: my / (mh - 1) });
        }
      }
    }
    var hull = pureJsConvexHull(boundaryPts);
    var maskQuad = fitQuadToHull(hull);
    if (maskQuad) {
      var isLowLumChromaScene = chromaCenterDist > 10 && bgCenterDist < 120;
      candidates.push({
        pts: maskQuad,
        strategy: 'C-purejs-mask',
        weight: isLowLumChromaScene ? 1.08 : 0.98
      });
    }
  }

  /* ---------- Pure-JS Strategy B2: Opponent-Chroma Boundary Ray-Cast (White Paper on Ivory/White Cloth) ---------- */
  if (chromaCenterDist > 10 && bgCenterDist < 120) {
    var chThresh = chromaCenterDist * 0.48;
    var cTop = [], cBot = [], cLeft = [], cRight = [];
    var cStepX = Math.max(2, Math.floor(w / 52));
    var cStepY = Math.max(2, Math.floor(h / 52));
    var cMarginX = Math.floor(w * 0.14);
    var cMarginY = Math.floor(h * 0.14);
    var pxIdx, pxO;
    for (x = cMarginX; x < w - cMarginX; x += cStepX) {
      for (y = 2; y < Math.floor(h * 0.44); y++) {
        pxIdx = y * w + x;
        pxO = chB[pxIdx] - (chR[pxIdx] + chG[pxIdx]) * 0.5;
        if (Math.abs(pxO - bO) >= chThresh && Math.abs(pxO - cO) <= chThresh * 1.15) {
          cTop.push({ x: x / (w - 1), y: y / (h - 1) });
          break;
        }
      }
      for (y = h - 3; y > Math.floor(h * 0.56); y--) {
        pxIdx = y * w + x;
        pxO = chB[pxIdx] - (chR[pxIdx] + chG[pxIdx]) * 0.5;
        if (Math.abs(pxO - bO) >= chThresh && Math.abs(pxO - cO) <= chThresh * 1.15) {
          cBot.push({ x: x / (w - 1), y: y / (h - 1) });
          break;
        }
      }
    }
    for (y = cMarginY; y < h - cMarginY; y += cStepY) {
      for (x = 2; x < Math.floor(w * 0.44); x++) {
        pxIdx = y * w + x;
        pxO = chB[pxIdx] - (chR[pxIdx] + chG[pxIdx]) * 0.5;
        if (Math.abs(pxO - bO) >= chThresh && Math.abs(pxO - cO) <= chThresh * 1.15) {
          cLeft.push({ x: x / (w - 1), y: y / (h - 1) });
          break;
        }
      }
      for (x = w - 3; x > Math.floor(w * 0.56); x--) {
        pxIdx = y * w + x;
        pxO = chB[pxIdx] - (chR[pxIdx] + chG[pxIdx]) * 0.5;
        if (Math.abs(pxO - bO) >= chThresh && Math.abs(pxO - cO) <= chThresh * 1.15) {
          cRight.push({ x: x / (w - 1), y: y / (h - 1) });
          break;
        }
      }
    }
    var ctL = fitLineLeastSquares(cTop);
    var cbL = fitLineLeastSquares(cBot);
    var clL = fitLineLeastSquares(cLeft);
    var crL = fitLineLeastSquares(cRight);
    if (ctL && cbL && clL && crL) {
      var ctl = intersectLines(ctL.a, ctL.b, ctL.c, clL.a, clL.b, clL.c);
      var ctr = intersectLines(ctL.a, ctL.b, ctL.c, crL.a, crL.b, crL.c);
      var cbr = intersectLines(cbL.a, cbL.b, cbL.c, crL.a, crL.b, crL.c);
      var cbl = intersectLines(cbL.a, cbL.b, cbL.c, clL.a, clL.b, clL.c);
      if (ctl && ctr && cbr && cbl) {
        candidates.push({
          pts: [ctl, ctr, cbr, cbl],
          strategy: 'B-purejs-chroma-lines',
          weight: 1.07
        });
      }
    }
  }

  /* ---------- Pure-JS Strategy A/B: Colour-Gradient Ray-Cast + Least-Squares Edge Fit ---------- */
  // Estimate clean paper colour in centre (exclude dark ink strokes)
  var pR = 0, pG = 0, pB = 0, pCnt = 0;
  for (y = Math.floor(h * 0.25); y < Math.floor(h * 0.75); y += 2) {
    for (x = Math.floor(w * 0.25); x < Math.floor(w * 0.75); x += 2) {
      idx = y * w + x;
      if (val[idx] > 130 && sat[idx] < 65) {
        pR += chR[idx]; pG += chG[idx]; pB += chB[idx]; pCnt++;
      }
    }
  }
  if (pCnt > 20) {
    pR /= pCnt; pG /= pCnt; pB /= pCnt;
  } else {
    pR = cR; pG = cG; pB = cB;
  }

  // Check if any of the 4 image borders already cuts through the page (partial page exiting frame)
  function isBorderOnPage(side) {
    var hits = 0, total = 0;
    var step = side === 'top' || side === 'bot' ? Math.max(2, Math.floor(w / 32)) : Math.max(2, Math.floor(h / 32));
    if (side === 'top' || side === 'bot') {
      var by = side === 'top' ? 2 : h - 3;
      for (var bx = Math.floor(w * 0.22); bx < Math.floor(w * 0.78); bx += step) {
        var bp = by * w + bx;
        var dC = Math.abs(chR[bp] - pR) + Math.abs(chG[bp] - pG) + Math.abs(chB[bp] - pB);
        if (dC < 52 && sat[bp] < 58 && val[bp] > 140) hits++;
        total++;
      }
    } else {
      var bx2 = side === 'left' ? 2 : w - 3;
      for (var by2 = Math.floor(h * 0.22); by2 < Math.floor(h * 0.78); by2 += step) {
        var bp2 = by2 * w + bx2;
        var dC2 = Math.abs(chR[bp2] - pR) + Math.abs(chG[bp2] - pG) + Math.abs(chB[bp2] - pB);
        if (dC2 < 52 && sat[bp2] < 58 && val[bp2] > 140) hits++;
        total++;
      }
    }
    return total > 0 && (hits / total) >= 0.58;
  }
  var clipTop = isBorderOnPage('top');
  var clipBot = isBorderOnPage('bot');
  var clipLeft = isBorderOnPage('left');
  var clipRight = isBorderOnPage('right');
  // Only treat as partial clip if 1..3 sides are clipped (not all 4 on white cloth)
  var clippedCount = (clipTop ? 1 : 0) + (clipBot ? 1 : 0) + (clipLeft ? 1 : 0) + (clipRight ? 1 : 0);
  if (clippedCount >= 4) {
    clipTop = clipBot = clipLeft = clipRight = false;
  }

  // Cast rays inward from all 4 borders on colourGrad map to find the outermost strong page boundary
  var gradThresh = Math.max(16, maps.maxGrad * 0.17);
  var topPts = [], botPts = [], leftPts = [], rightPts = [];
  var rStepX = Math.max(2, Math.floor(w / 56));
  var rStepY = Math.max(2, Math.floor(h / 56));
  var marginX = Math.floor(w * 0.12);
  var marginY = Math.floor(h * 0.12);

  for (x = marginX; x < w - marginX; x += rStepX) {
    if (!clipTop) {
      for (y = 2; y < Math.floor(h * 0.44); y++) {
        if (colorGrad[y * w + x] >= gradThresh) {
          topPts.push({ x: x / (w - 1), y: y / (h - 1) });
          break;
        }
      }
    }
    if (!clipBot) {
      for (y = h - 3; y > Math.floor(h * 0.56); y--) {
        if (colorGrad[y * w + x] >= gradThresh) {
          botPts.push({ x: x / (w - 1), y: y / (h - 1) });
          break;
        }
      }
    }
  }
  for (y = marginY; y < h - marginY; y += rStepY) {
    if (!clipLeft) {
      for (x = 2; x < Math.floor(w * 0.44); x++) {
        if (colorGrad[y * w + x] >= gradThresh) {
          leftPts.push({ x: x / (w - 1), y: y / (h - 1) });
          break;
        }
      }
    }
    if (!clipRight) {
      for (x = w - 3; x > Math.floor(w * 0.56); x--) {
        if (colorGrad[y * w + x] >= gradThresh) {
          rightPts.push({ x: x / (w - 1), y: y / (h - 1) });
          break;
        }
      }
    }
  }

  // Robustly filter outlier ray hits (keep inliers near median coordinate)
  function filterInliers(pts, axis) {
    if (pts.length < 5) return pts;
    var vals = pts.map(function (p) { return p[axis]; }).sort(function (a, b) { return a - b; });
    var med = vals[Math.floor(vals.length * 0.5)];
    var filtered = pts.filter(function (p) { return Math.abs(p[axis] - med) < 0.14; });
    return filtered.length >= 4 ? filtered : pts;
  }

  var tLine = clipTop ? null : fitLineLeastSquares(filterInliers(topPts, 'y'));
  var bLine = clipBot ? null : fitLineLeastSquares(filterInliers(botPts, 'y'));
  var lLine = clipLeft ? null : fitLineLeastSquares(filterInliers(leftPts, 'x'));
  var rLine = clipRight ? null : fitLineLeastSquares(filterInliers(rightPts, 'x'));

  // Partial-page extension: if 1 or 2 sides are missing (page exits frame), substitute frame border
  var usedBorderFallback = 0;
  if (!tLine) { tLine = { a: 0, b: 1, c: 0 }; usedBorderFallback++; }
  if (!bLine) { bLine = { a: 0, b: 1, c: -1 }; usedBorderFallback++; }
  if (!lLine) { lLine = { a: 1, b: 0, c: 0 }; usedBorderFallback++; }
  if (!rLine) { rLine = { a: 1, b: 0, c: -1 }; usedBorderFallback++; }

  if (usedBorderFallback <= 2) {
    var tl = intersectLines(tLine.a, tLine.b, tLine.c, lLine.a, lLine.b, lLine.c);
    var tr = intersectLines(tLine.a, tLine.b, tLine.c, rLine.a, rLine.b, rLine.c);
    var br = intersectLines(bLine.a, bLine.b, bLine.c, rLine.a, rLine.b, rLine.c);
    var bl = intersectLines(bLine.a, bLine.b, bLine.c, lLine.a, lLine.b, lLine.c);
    if (tl && tr && br && bl) {
      candidates.push({
        pts: [tl, tr, br, bl],
        strategy: usedBorderFallback > 0 ? 'B-purejs-partial-ext' : 'B-purejs-color-lines',
        weight: usedBorderFallback > 0 ? 1.04 : 0.99,
        partialHint: usedBorderFallback > 0
      });
    }
  }

  /* ---------- Pure-JS Strategy D: Outermost Sustained Paper-Boundary Ray-Cast ----------
   * Enters from outer border toward center ignoring busy table patterns & crossing thin dark header bands */
  var pLumSum = 0, pSatSum = 0, pOSum = 0, pGoodCnt = 0;
  for (y = Math.floor(h * 0.24); y < Math.floor(h * 0.76); y += 2) {
    for (x = Math.floor(w * 0.24); x < Math.floor(w * 0.76); x += 2) {
      idx = y * w + x;
      if (val[idx] > 125 && sat[idx] < 66) {
        pLumSum += lum[idx];
        pSatSum += sat[idx];
        pOSum += (chB[idx] - (chR[idx] + chG[idx]) * 0.5);
        pGoodCnt++;
      }
    }
  }
  if (pGoodCnt >= 16) {
    var dPaperLum = pLumSum / pGoodCnt;
    var dPaperSat = pSatSum / pGoodCnt;
    var dPaperO = pOSum / pGoodCnt;
    var maxSatD = Math.min(72, Math.max(44, dPaperSat + 32));
    var maxRgbD = clamp((bgCenterDist / 3) * 0.50, 18, 52);
    var maxChromaD = chromaCenterDist > 6 ? Math.max(5.5, chromaCenterDist * 0.48) : 16;

    function isPaperPxD(pIdx) {
      if (sat[pIdx] > maxSatD) return false;
      if (lum[pIdx] < Math.max(85, dPaperLum - 55)) return false;
      var dRgb = (Math.abs(chR[pIdx] - pR) + Math.abs(chG[pIdx] - pG) + Math.abs(chB[pIdx] - pB)) / 3;
      if (dRgb > maxRgbD) return false;
      var pOp = chB[pIdx] - (chR[pIdx] + chG[pIdx]) * 0.5;
      if (Math.abs(pOp - dPaperO) > maxChromaD) return false;
      return true;
    }

    var minRunY = Math.max(4, Math.round(h * 0.015));
    var minRunX = Math.max(4, Math.round(w * 0.015));
    var dTop = [], dBot = [], dLeft = [], dRight = [];

    for (x = marginX; x < w - marginX; x += rStepX) {
      if (!clipTop) {
        var rRun = 0, rStart = -1;
        for (y = 2; y < Math.floor(h * 0.48); y++) {
          if (isPaperPxD(y * w + x)) {
            if (rRun === 0) rStart = y;
            rRun++;
            if (rRun >= minRunY) {
              dTop.push({ x: x / (w - 1), y: rStart / (h - 1) });
              break;
            }
          } else {
            rRun = 0;
          }
        }
      }
      if (!clipBot) {
        var bRun = 0, bStart = -1;
        for (y = h - 3; y > Math.floor(h * 0.52); y--) {
          if (isPaperPxD(y * w + x)) {
            if (bRun === 0) bStart = y;
            bRun++;
            if (bRun >= minRunY) {
              dBot.push({ x: x / (w - 1), y: bStart / (h - 1) });
              break;
            }
          } else {
            bRun = 0;
          }
        }
      }
    }
    for (y = marginY; y < h - marginY; y += rStepY) {
      if (!clipLeft) {
        var lRun = 0, lStart = -1;
        for (x = 2; x < Math.floor(w * 0.48); x++) {
          if (isPaperPxD(y * w + x)) {
            if (lRun === 0) lStart = x;
            lRun++;
            if (lRun >= minRunX) {
              dLeft.push({ x: lStart / (w - 1), y: y / (h - 1) });
              break;
            }
          } else {
            lRun = 0;
          }
        }
      }
      if (!clipRight) {
        var rgRun = 0, rgStart = -1;
        for (x = w - 3; x > Math.floor(w * 0.52); x--) {
          if (isPaperPxD(y * w + x)) {
            if (rgRun === 0) rgStart = x;
            rgRun++;
            if (rgRun >= minRunX) {
              dRight.push({ x: rgStart / (w - 1), y: y / (h - 1) });
              break;
            }
          } else {
            rgRun = 0;
          }
        }
      }
    }

    var dtL = clipTop ? { a: 0, b: 1, c: 0 } : fitLineLeastSquares(filterInliers(dTop, 'y'));
    var dbL = clipBot ? { a: 0, b: 1, c: -1 } : fitLineLeastSquares(filterInliers(dBot, 'y'));
    var dlL = clipLeft ? { a: 1, b: 0, c: 0 } : fitLineLeastSquares(filterInliers(dLeft, 'x'));
    var drL = clipRight ? { a: 1, b: 0, c: -1 } : fitLineLeastSquares(filterInliers(dRight, 'x'));
    if (dtL && dbL && dlL && drL) {
      var dtl = intersectLines(dtL.a, dtL.b, dtL.c, dlL.a, dlL.b, dlL.c);
      var dtr = intersectLines(dtL.a, dtL.b, dtL.c, drL.a, drL.b, drL.c);
      var dbr = intersectLines(dbL.a, dbL.b, dbL.c, drL.a, drL.b, drL.c);
      var dbl = intersectLines(dbL.a, dbL.b, dbL.c, dlL.a, dlL.b, dlL.c);
      if (dtl && dtr && dbr && dbl) {
        candidates.push({
          pts: [dtl, dtr, dbr, dbl],
          strategy: 'D-purejs-paper-boundary',
          weight: 1.03,
          partialHint: clippedCount > 0 && clippedCount <= 2
        });
      }
    }
  }

  return candidates;
}

/* Partial-page extension post-processor:
 * If a detected quad has corners extending outside [0,1] or hugging the frame edge,
 * clip cleanly to the frame border and flag partialPage = true. */
function evaluatePartialPage(rawPts, bestScored) {
  var touchesBorder = 0;
  var outOfBounds = false;
  var eps = 0.024;
  for (var i = 0; i < 4; i++) {
    var p = rawPts[i];
    if (p.x < -0.01 || p.x > 1.01 || p.y < -0.01 || p.y > 1.01) outOfBounds = true;
    if (p.x <= eps || p.x >= 1 - eps || p.y <= eps || p.y >= 1 - eps) touchesBorder++;
  }
  // Distinguish partial page (1-3 corners hugging/exiting border) from neat full-frame fill (all 4 corners inside ~2.5%)
  var isPartial = outOfBounds || (touchesBorder >= 2 && touchesBorder < 4 && bestScored && bestScored.areaRatio > 0.36);
  return isPartial;
}

function downsampleRgbaForDetect(src, w, h, maxDim) {
  var longSide = Math.max(w, h);
  if (longSide <= maxDim) return { data: src, w: w, h: h };
  var scale = maxDim / longSide;
  var dw = Math.max(48, Math.round(w * scale));
  var dh = Math.max(48, Math.round(h * scale));
  var out = new Uint8ClampedArray(dw * dh * 4);
  var bx = w / dw;
  var by = h / dh;
  for (var y = 0; y < dh; y++) {
    var y0 = Math.floor(y * by);
    var y1 = Math.min(h, Math.max(y0 + 1, Math.floor((y + 1) * by)));
    for (var x = 0; x < dw; x++) {
      var x0 = Math.floor(x * bx);
      var x1 = Math.min(w, Math.max(x0 + 1, Math.floor((x + 1) * bx)));
      var sr = 0, sg = 0, sb = 0, cnt = 0;
      for (var sy = y0; sy < y1; sy++) {
        var sRow = sy * w;
        for (var sx = x0; sx < x1; sx++) {
          var k = (sRow + sx) * 4;
          sr += src[k]; sg += src[k + 1]; sb += src[k + 2];
          cnt++;
        }
      }
      var inv = 1 / Math.max(1, cnt);
      var dIdx = (y * dw + x) * 4;
      out[dIdx] = Math.round(sr * inv);
      out[dIdx + 1] = Math.round(sg * inv);
      out[dIdx + 2] = Math.round(sb * inv);
      out[dIdx + 3] = 255;
    }
  }
  return { data: out, w: dw, h: dh };
}

function detectDocumentEdges(rgbaBuf, w, h, fastMode) {
  var data = new Uint8ClampedArray(rgbaBuf);
  // Live viewfinder uses compact ~200px pure-JS path; stills use ~420px from ~720px worker input + full strategies
  var ds = downsampleRgbaForDetect(data, w, h, fastMode ? 200 : 420);
  var maps = buildFeatureMaps(ds.data, ds.w, ds.h, fastMode);

  var rawCandidates = runPureJSStrategies(ds.data, ds.w, ds.h, maps);

  var scoredPool = [];
  var best = null;
  var bestRaw = null;
  var bestStrategy = 'fallback';
  var bestPartialHint = false;

  function pushScoredEntry(scored, rawPts, strategy, partialHint) {
    if (!scored) return;
    scoredPool.push({
      scored: scored,
      raw: rawPts,
      strategy: strategy,
      partialHint: Boolean(partialHint)
    });
    if (!best || scored.score > best.score) {
      best = scored;
      bestRaw = rawPts;
      bestStrategy = strategy;
      bestPartialHint = Boolean(partialHint);
    }
  }

  function evalCandidates(list) {
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      var scored = scoreCandidateQuad(c.pts, maps, ds.w, ds.h, c.weight);
      pushScoredEntry(scored, c.pts, c.strategy, c.partialHint);

      // Run outward expansion test (8-24px band check + inner structure jump)
      var expanded = expandQuadOutward(c.pts, maps, ds.w, ds.h);
      if (expanded) {
        var expWeight = Math.max(c.weight || 1.0, 1.02);
        var expScored = scoreCandidateQuad(expanded, maps, ds.w, ds.h, expWeight);
        pushScoredEntry(expScored, expanded, c.strategy + '+outer', c.partialHint);
      }
    }
  }

  evalCandidates(rawCandidates);

  // Only invoke heavier OpenCV strategies for still captures (never block live viewfinder),
  // and skip slow GrabCut whenever fast strategies already found a confident page (>= 0.60)
  if (!fastMode && cvInstance) {
    var alreadyConfident = Boolean(best && best.score >= 0.60 && !best.topPaperOutside && best.innerEdgeFlags === 0);
    var cvCands = runOpenCVStrategies(data, w, h, maps, alreadyConfident);
    evalCandidates(cvCands);
  }

  // Prefer the OUTERMOST valid quad and discard any candidate lying fully inside
  // a larger valid one with similar paper statistics
  if (scoredPool.length > 1) {
    var kept = [];
    for (var a = 0; a < scoredPool.length; a++) {
      var candA = scoredPool[a];
      var discarded = false;
      for (var b = 0; b < scoredPool.length; b++) {
        if (a === b) continue;
        var candB = scoredPool[b];
        if (candB.scored.areaRatio <= candA.scored.areaRatio * 1.06) continue;
        // Larger quad must be a genuinely valid document boundary (not a box bleeding onto table/desk)
        if (candB.scored.score < 0.50 || candB.scored.edgeScore < 0.30 || candB.scored.contrastScore < 0.25) continue;
        if (candB.scored.score < candA.scored.score * 0.72) continue;
        if (candB.scored.borderSides >= 4 && candB.scored.areaRatio > 0.94) continue;
        if (!arePaperStatsSimilar(candA.scored.paperStats, candB.scored.paperStats)) continue;
        if (isQuadContainedIn(candA.scored.corners, candB.scored.corners, 0.018)) {
          discarded = true;
          break;
        }
      }
      if (!discarded) kept.push(candA);
    }
    if (kept.length > 0) {
      kept.sort(function (x, y) { return y.scored.score - x.scored.score; });
      var chosen = kept[0];
      // Tie-break: if another valid remaining quad is meaningfully larger and within 0.08 score, prefer outermost
      for (var ki = 1; ki < kept.length; ki++) {
        var alt = kept[ki];
        if (alt.scored.score >= chosen.scored.score - 0.08 &&
            alt.scored.areaRatio > chosen.scored.areaRatio * 1.12 &&
            alt.scored.topPaperOutside === false &&
            alt.scored.innerEdgeFlags === 0 &&
            !(alt.scored.borderSides >= 4 && alt.scored.areaRatio > 0.94) &&
            arePaperStatsSimilar(chosen.scored.paperStats, alt.scored.paperStats)) {
          chosen = alt;
        }
      }
      best = chosen.scored;
      bestRaw = chosen.raw;
      bestStrategy = chosen.strategy;
      bestPartialHint = chosen.partialHint;
    }
  }

  var engine = (!fastMode && cvInstance) ? 'opencv' : 'purejs';

  if (!best) {
    // Low-confidence best-guess inset (NEVER silently pretend full-page is high confidence!)
    var guess = [
      { x: 0.06, y: 0.06 },
      { x: 0.94, y: 0.06 },
      { x: 0.94, y: 0.94 },
      { x: 0.06, y: 0.94 }
    ];
    return {
      corners: guess,
      confidence: 0.15,
      detected: false,
      lowConfidence: true,
      partialPage: false,
      isFullPage: false,
      skewDeg: 0,
      strategy: 'best-guess',
      engine: engine
    };
  }

  var corners = best.corners;
  var topAngle = Math.atan2(corners[1].y - corners[0].y, corners[1].x - corners[0].x) * 180 / Math.PI;
  var botAngle = Math.atan2(corners[2].y - corners[3].y, corners[2].x - corners[3].x) * 180 / Math.PI;
  var skewDeg = Math.round(((topAngle + botAngle) * 0.5) * 10) / 10;

  var isPartial = bestPartialHint || evaluatePartialPage(bestRaw, best);
  var confidence = Math.round(best.score * 1000) / 1000;
  // Threshold: below 0.50 opens crop editor automatically with best-guess corners (never silently fall back to full photo)
  var lowConfidence = confidence < 0.50;
  var isFullPage = (
    corners[0].x <= 0.015 && corners[0].y <= 0.015 &&
    corners[1].x >= 0.985 && corners[1].y <= 0.015 &&
    corners[2].x >= 0.985 && corners[2].y >= 0.985 &&
    corners[3].x <= 0.015 && corners[3].y >= 0.985
  );

  return {
    corners: corners,
    confidence: confidence,
    detected: !lowConfidence,
    lowConfidence: lowConfidence,
    partialPage: isPartial,
    hint: isPartial ? 'Keep all 4 corners of the page inside the frame' : '',
    isFullPage: isFullPage,
    skewDeg: skewDeg,
    strategy: bestStrategy,
    engine: engine
  };
}

/* ============================================================================
 * 6. PERSPECTIVE WARP (BICUBIC — OPENCV INTER_CUBIC + PURE-JS CATMULL-ROM),
 *    1% EDGE TRIM, A4 RATIO SIZING & AUTO-ROTATE TO UPRIGHT TEXT
 * ========================================================================== */
function insetCornersByPercent(corners, insetFrac) {
  // Bilinearly inset each corner inward along quad axes to trim ~1% dark edge shadow
  var tl = corners[0], tr = corners[1], br = corners[2], bl = corners[3];
  function bilerp(u, v) {
    var topX = tl.x + (tr.x - tl.x) * u;
    var topY = tl.y + (tr.y - tl.y) * u;
    var botX = bl.x + (br.x - bl.x) * u;
    var botY = bl.y + (br.y - bl.y) * u;
    return {
      x: clamp(topX + (botX - topX) * v, 0, 1),
      y: clamp(topY + (botY - topY) * v, 0, 1)
    };
  }
  var a = insetFrac;
  var b = 1 - insetFrac;
  return [bilerp(a, a), bilerp(b, a), bilerp(b, b), bilerp(a, b)];
}

function computeHomography(srcPts, dstPts) {
  var A = [];
  var B = [];
  var i;
  for (i = 0; i < 4; i++) {
    var sx = srcPts[i].x, sy = srcPts[i].y;
    var dx = dstPts[i].x, dy = dstPts[i].y;
    A.push([dx, dy, 1, 0, 0, 0, -dx * sx, -dy * sx]);
    B.push(sx);
    A.push([0, 0, 0, dx, dy, 1, -dx * sy, -dy * sy]);
    B.push(sy);
  }
  var n = 8;
  for (var col = 0; col < n; col++) {
    var pivot = col;
    for (var r = col + 1; r < n; r++) {
      if (Math.abs(A[r][col]) > Math.abs(A[pivot][col])) pivot = r;
    }
    var tmpA = A[col]; A[col] = A[pivot]; A[pivot] = tmpA;
    var tmpB = B[col]; B[col] = B[pivot]; B[pivot] = tmpB;
    var diag = A[col][col];
    if (Math.abs(diag) < 1e-10) continue;
    for (var c = col; c < n; c++) A[col][c] /= diag;
    B[col] /= diag;
    for (var row = 0; row < n; row++) {
      if (row === col) continue;
      var f = A[row][col];
      for (var cc = col; cc < n; cc++) A[row][cc] -= f * A[col][cc];
      B[row] -= f * B[col];
    }
  }
  return [B[0], B[1], B[2], B[3], B[4], B[5], B[6], B[7], 1];
}

function cubicWeight(t) {
  var at = Math.abs(t);
  if (at <= 1) return (1.5 * at - 2.5) * at * at + 1;
  if (at < 2) return ((-0.5 * at + 2.5) * at - 4) * at + 2;
  return 0;
}

function warpPerspectiveBicubicPureJS(srcData, srcW, srcH, srcPts, dstW, dstH) {
  var dstPts = [
    { x: 0, y: 0 },
    { x: dstW - 1, y: 0 },
    { x: dstW - 1, y: dstH - 1 },
    { x: 0, y: dstH - 1 }
  ];
  var H = computeHomography(srcPts, dstPts);
  var h0 = H[0], h1 = H[1], h2 = H[2];
  var h3 = H[3], h4 = H[4], h5 = H[5];
  var h6 = H[6], h7 = H[7], h8 = H[8];
  var out = new Uint8ClampedArray(dstW * dstH * 4);
  var maxX = srcW - 2;
  var maxY = srcH - 2;
  var srcW4 = srcW * 4;

  for (var y = 0; y < dstH; y++) {
    var yNumX = h1 * y + h2;
    var yNumY = h4 * y + h5;
    var yDen = h7 * y + h8;
    var dstRow = y * dstW * 4;

    for (var x = 0; x < dstW; x++) {
      var invDen = 1 / (h6 * x + yDen);
      var sx = (h0 * x + yNumX) * invDen;
      var sy = (h3 * x + yNumY) * invDen;
      var ix = sx | 0;
      if (sx < ix) ix--;
      var iy = sy | 0;
      if (sy < iy) iy--;
      var dstIdx = dstRow + (x << 2);

      if (ix >= 1 && ix < maxX && iy >= 1 && iy < maxY) {
        var fx = sx - ix;
        var fy = sy - iy;
        var fx2 = fx * fx, fx3 = fx2 * fx;
        var fy2 = fy * fy, fy3 = fy2 * fy;

        // Exact Catmull-Rom (a = -0.5) inline weights
        var wx0 = -0.5 * fx3 + fx2 - 0.5 * fx;
        var wx1 = 1.5 * fx3 - 2.5 * fx2 + 1.0;
        var wx2 = -1.5 * fx3 + 2.0 * fx2 + 0.5 * fx;
        var wx3 = 0.5 * fx3 - 0.5 * fx2;

        var wy0 = -0.5 * fy3 + fy2 - 0.5 * fy;
        var wy1 = 1.5 * fy3 - 2.5 * fy2 + 1.0;
        var wy2 = -1.5 * fy3 + 2.0 * fy2 + 0.5 * fy;
        var wy3 = 0.5 * fy3 - 0.5 * fy2;

        var base = ((iy - 1) * srcW + (ix - 1)) << 2;
        var r0 = base, r1 = base + srcW4, r2 = r1 + srcW4, r3 = r2 + srcW4;

        var rSum =
          wy0 * (wx0 * srcData[r0]     + wx1 * srcData[r0 + 4] + wx2 * srcData[r0 + 8]  + wx3 * srcData[r0 + 12]) +
          wy1 * (wx0 * srcData[r1]     + wx1 * srcData[r1 + 4] + wx2 * srcData[r1 + 8]  + wx3 * srcData[r1 + 12]) +
          wy2 * (wx0 * srcData[r2]     + wx1 * srcData[r2 + 4] + wx2 * srcData[r2 + 8]  + wx3 * srcData[r2 + 12]) +
          wy3 * (wx0 * srcData[r3]     + wx1 * srcData[r3 + 4] + wx2 * srcData[r3 + 8]  + wx3 * srcData[r3 + 12]);

        var gSum =
          wy0 * (wx0 * srcData[r0 + 1] + wx1 * srcData[r0 + 5] + wx2 * srcData[r0 + 9]  + wx3 * srcData[r0 + 13]) +
          wy1 * (wx0 * srcData[r1 + 1] + wx1 * srcData[r1 + 5] + wx2 * srcData[r1 + 9]  + wx3 * srcData[r1 + 13]) +
          wy2 * (wx0 * srcData[r2 + 1] + wx1 * srcData[r2 + 5] + wx2 * srcData[r2 + 9]  + wx3 * srcData[r2 + 13]) +
          wy3 * (wx0 * srcData[r3 + 1] + wx1 * srcData[r3 + 5] + wx2 * srcData[r3 + 9]  + wx3 * srcData[r3 + 13]);

        var bSum =
          wy0 * (wx0 * srcData[r0 + 2] + wx1 * srcData[r0 + 6] + wx2 * srcData[r0 + 10] + wx3 * srcData[r0 + 14]) +
          wy1 * (wx0 * srcData[r1 + 2] + wx1 * srcData[r1 + 6] + wx2 * srcData[r1 + 10] + wx3 * srcData[r1 + 14]) +
          wy2 * (wx0 * srcData[r2 + 2] + wx1 * srcData[r2 + 6] + wx2 * srcData[r2 + 10] + wx3 * srcData[r2 + 14]) +
          wy3 * (wx0 * srcData[r3 + 2] + wx1 * srcData[r3 + 6] + wx2 * srcData[r3 + 10] + wx3 * srcData[r3 + 14]);

        out[dstIdx]     = rSum < 0 ? 0 : (rSum > 255 ? 255 : (rSum + 0.5) | 0);
        out[dstIdx + 1] = gSum < 0 ? 0 : (gSum > 255 ? 255 : (gSum + 0.5) | 0);
        out[dstIdx + 2] = bSum < 0 ? 0 : (bSum > 255 ? 255 : (bSum + 0.5) | 0);
        out[dstIdx + 3] = 255;
      } else {
        var cx = sx < 0 ? 0 : (sx >= srcW - 1 ? srcW - 1 : (sx + 0.5) | 0);
        var cy = sy < 0 ? 0 : (sy >= srcH - 1 ? srcH - 1 : (sy + 0.5) | 0);
        var cIdx = (cy * srcW + cx) << 2;
        out[dstIdx] = srcData[cIdx];
        out[dstIdx + 1] = srcData[cIdx + 1];
        out[dstIdx + 2] = srcData[cIdx + 2];
        out[dstIdx + 3] = 255;
      }
    }
  }
  return out;
}

function warpPerspectiveBilinearPureJS(srcData, srcW, srcH, srcPts, dstW, dstH) {
  var dstPts = [
    { x: 0, y: 0 },
    { x: dstW - 1, y: 0 },
    { x: dstW - 1, y: dstH - 1 },
    { x: 0, y: dstH - 1 }
  ];
  var H = computeHomography(srcPts, dstPts);
  var h0 = H[0], h1 = H[1], h2 = H[2];
  var h3 = H[3], h4 = H[4], h5 = H[5];
  var h6 = H[6], h7 = H[7], h8 = H[8];
  var out = new Uint8ClampedArray(dstW * dstH * 4);
  var maxX = srcW - 2;
  var maxY = srcH - 2;
  var srcW4 = srcW << 2;

  for (var y = 0; y < dstH; y++) {
    var yNumX = h1 * y + h2;
    var yNumY = h4 * y + h5;
    var yDen = h7 * y + h8;
    var dstRow = (y * dstW) << 2;

    for (var x = 0; x < dstW; x++) {
      var invDen = 1 / (h6 * x + yDen);
      var sx = (h0 * x + yNumX) * invDen;
      var sy = (h3 * x + yNumY) * invDen;
      var ix = sx | 0;
      if (sx < ix) ix--;
      var iy = sy | 0;
      if (sy < iy) iy--;
      var dstIdx = dstRow + (x << 2);

      if (ix >= 0 && ix <= maxX && iy >= 0 && iy <= maxY) {
        var fx = sx - ix;
        var fy = sy - iy;
        var omx = 1 - fx;
        var omy = 1 - fy;
        var w00 = omx * omy;
        var w10 = fx * omy;
        var w01 = omx * fy;
        var w11 = fx * fy;
        var i00 = (iy * srcW + ix) << 2;
        var i10 = i00 + 4;
        var i01 = i00 + srcW4;
        var i11 = i01 + 4;
        out[dstIdx]     = (srcData[i00] * w00 + srcData[i10] * w10 + srcData[i01] * w01 + srcData[i11] * w11 + 0.5) | 0;
        out[dstIdx + 1] = (srcData[i00 + 1] * w00 + srcData[i10 + 1] * w10 + srcData[i01 + 1] * w01 + srcData[i11 + 1] * w11 + 0.5) | 0;
        out[dstIdx + 2] = (srcData[i00 + 2] * w00 + srcData[i10 + 2] * w10 + srcData[i01 + 2] * w01 + srcData[i11 + 2] * w11 + 0.5) | 0;
        out[dstIdx + 3] = 255;
      } else {
        var cx = sx < 0 ? 0 : (sx >= srcW - 1 ? srcW - 1 : (sx + 0.5) | 0);
        var cy = sy < 0 ? 0 : (sy >= srcH - 1 ? srcH - 1 : (sy + 0.5) | 0);
        var cIdx = (cy * srcW + cx) << 2;
        out[dstIdx] = srcData[cIdx];
        out[dstIdx + 1] = srcData[cIdx + 1];
        out[dstIdx + 2] = srcData[cIdx + 2];
        out[dstIdx + 3] = 255;
      }
    }
  }
  return out;
}

function warpPerspectiveBicubic(srcData, srcW, srcH, srcPts, dstW, dstH, fastPreview) {
  if (cvInstance && cvInstance.warpPerspective) {
    var cv = cvInstance;
    var srcMat = null, dstMat = null, srcTri = null, dstTri = null, M = null;
    try {
      srcMat = new cv.Mat(srcH, srcW, cv.CV_8UC4);
      srcMat.data.set(srcData);
      dstMat = new cv.Mat();
      srcTri = cv.matFromArray(4, 1, cv.CV_32FC2, [
        srcPts[0].x, srcPts[0].y,
        srcPts[1].x, srcPts[1].y,
        srcPts[2].x, srcPts[2].y,
        srcPts[3].x, srcPts[3].y
      ]);
      dstTri = cv.matFromArray(4, 1, cv.CV_32FC2, [
        0, 0,
        dstW - 1, 0,
        dstW - 1, dstH - 1,
        0, dstH - 1
      ]);
      M = cv.getPerspectiveTransform(srcTri, dstTri);
      cv.warpPerspective(srcMat, dstMat, M, new cv.Size(dstW, dstH), fastPreview ? cv.INTER_LINEAR : cv.INTER_CUBIC, cv.BORDER_REPLICATE, new cv.Scalar());
      var copy = new Uint8ClampedArray(dstMat.data);
      return copy;
    } catch (err) {
      // Fall through to pure-JS
    } finally {
      if (srcMat) srcMat.delete();
      if (dstMat) dstMat.delete();
      if (srcTri) srcTri.delete();
      if (dstTri) dstTri.delete();
      if (M) M.delete();
    }
  }
  return fastPreview
    ? warpPerspectiveBilinearPureJS(srcData, srcW, srcH, srcPts, dstW, dstH)
    : warpPerspectiveBicubicPureJS(srcData, srcW, srcH, srcPts, dstW, dstH);
}

/* Auto-detect sideways (90deg / 270deg) text orientation using horizontal vs vertical
 * ink projection profile variance. Returns rotationSteps (0, 1, or 3). */
function detectUprightRotationSteps(rgba, w, h) {
  var stride = Math.max(1, Math.round(Math.max(w, h) / 320));
  var sw = Math.max(24, Math.floor(w / stride));
  var sh = Math.max(24, Math.floor(h / stride));
  var rowInk = new Float32Array(sh);
  var colInk = new Float32Array(sw);
  var totalInk = 0;

  var x, y;
  for (y = 0; y < sh; y++) {
    var sy = Math.min(h - 1, y * stride);
    for (x = 0; x < sw; x++) {
      var sx = Math.min(w - 1, x * stride);
      var idx = (sy * w + sx) * 4;
      var lum = rgba[idx] * 0.299 + rgba[idx + 1] * 0.587 + rgba[idx + 2] * 0.114;
      if (lum < 155) {
        var ink = (155 - lum) / 155;
        rowInk[y] += ink;
        colInk[x] += ink;
        totalInk += ink;
      }
    }
  }

  // Not enough dark ink to confidently infer text orientation
  if (totalInk < sw * sh * 0.008) return 0;

  function calcVariance(arr, len, normDenom) {
    var sum = 0, sumSq = 0;
    for (var i = 0; i < len; i++) {
      var v = arr[i] / normDenom;
      sum += v;
      sumSq += v * v;
    }
    var m = sum / len;
    return Math.max(0, sumSq / len - m * m);
  }

  var rowVar = calcVariance(rowInk, sh, sw);
  var colVar = calcVariance(colInk, sw, sh);

  // Horizontal text lines create strong alternating bright/dark rows => high rowVar vs colVar.
  // If colVar strongly dominates rowVar (sideways text lines), rotate 90 deg to make lines horizontal.
  if (colVar > rowVar * 1.65 && colVar > 0.0008) {
    // Decide 90deg CW (1) vs 270deg CW (3) by checking which side has denser header/title ink
    var leftSum = 0, rightSum = 0;
    var third = Math.max(1, Math.floor(sw * 0.33));
    for (x = 0; x < third; x++) leftSum += colInk[x];
    for (x = sw - third; x < sw; x++) rightSum += colInk[x];
    return leftSum >= rightSum ? 1 : 3;
  }
  return 0;
}

function rotateRgba90(rgba, w, h, steps) {
  var s = ((steps % 4) + 4) % 4;
  if (s === 0) return { data: rgba, width: w, height: h };
  var outW = (s === 1 || s === 3) ? h : w;
  var outH = (s === 1 || s === 3) ? w : h;
  var out = new Uint8ClampedArray(outW * outH * 4);
  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      var dx, dy;
      if (s === 1) { dx = h - 1 - y; dy = x; }
      else if (s === 2) { dx = w - 1 - x; dy = h - 1 - y; }
      else { dx = y; dy = w - 1 - x; }
      var sIdx = (y * w + x) * 4;
      var dIdx = (dy * outW + dx) * 4;
      out[dIdx] = rgba[sIdx];
      out[dIdx + 1] = rgba[sIdx + 1];
      out[dIdx + 2] = rgba[sIdx + 2];
      out[dIdx + 3] = 255;
    }
  }
  return { data: out, width: outW, height: outH };
}

/* ============================================================================
 * 7. STAGE 3 ENHANCEMENT PIPELINE (CLEAR TEXT, BRIGHT PAGE, COLOURS KEPT)
 *    1) Light edge-preserving denoise (bilateral)
 *    2) Flat-field correction per RGB channel:
 *       downscale -> 15px ellipse grayscale closing -> Gaussian sigma 8 -> upscale -> divide
 *    3) Levels (Bright Document: bp=70, wp=228, gamma=1.2; >93% pure white; Colour gentler)
 *    4) Text clarity: CLAHE on luminance (clip ~2.0) -> unsharp mask on luminance (amount 0.6-0.8, radius ~1.1)
 *    5) 5 Modes: Bright Document (magic), Colour (color), Grayscale (gray), B&W (adaptive + despeckle), Original
 * ========================================================================== */

/* 7.1 Light Edge-Preserving Bilateral Denoise */
var BILATERAL_RANGE_LUT = (function () {
  var lut = new Float32Array(1602);
  var inv2SigmaSq = 1 / (2 * 20 * 20);
  for (var d = 0; d < 1602; d++) {
    lut[d] = Math.exp(-d * inv2SigmaSq);
  }
  return lut;
})();

function lightDenoiseRGBA(data, w, h) {
  if (cvInstance && cvInstance.bilateralFilter) {
    var cv = cvInstance;
    var src = null, rgb = null, dst = null;
    try {
      src = new cv.Mat(h, w, cv.CV_8UC4);
      src.data.set(data);
      rgb = new cv.Mat();
      dst = new cv.Mat();
      cv.cvtColor(src, rgb, cv.COLOR_RGBA2RGB);
      cv.bilateralFilter(rgb, dst, 5, 22, 22, cv.BORDER_REPLICATE);
      var d = dst.data;
      var n = w * h;
      for (var i = 0; i < n; i++) {
        data[i * 4] = d[i * 3];
        data[i * 4 + 1] = d[i * 3 + 1];
        data[i * 4 + 2] = d[i * 3 + 2];
      }
      return;
    } catch (e) {
      // Fall through to pure-JS bilateral
    } finally {
      if (src) src.delete();
      if (rgb) rgb.delete();
      if (dst) dst.delete();
    }
  }
  // Pure-JS fast 3x3 edge-preserving bilateral filter with precomputed range LUT (zero Math.exp in loop)
  var copy = new Uint8ClampedArray(data);
  var rLut = BILATERAL_RANGE_LUT;
  var w4 = w << 2;
  var offsets = [-w4 - 4, -w4, -w4 + 4, -4, 4, w4 - 4, w4, w4 + 4];
  var spW = [1, 2, 1, 2, 2, 1, 2, 1];
  var y, x, pIdx, nIdx, cr, cg, cb, dr, dg, db, distSq, wgt, k;
  for (y = 1; y < h - 1; y++) {
    var rowBase = y * w4;
    for (x = 1; x < w - 1; x++) {
      pIdx = rowBase + (x << 2);
      cr = copy[pIdx];
      cg = copy[pIdx + 1];
      cb = copy[pIdx + 2];
      var sumR = cr * 4, sumG = cg * 4, sumB = cb * 4, sumW = 4;
      for (k = 0; k < 8; k++) {
        nIdx = pIdx + offsets[k];
        dr = copy[nIdx] - cr;
        dg = copy[nIdx + 1] - cg;
        db = copy[nIdx + 2] - cb;
        distSq = ((dr * dr + dg * dg + db * db) * 0.333333) | 0;
        if (distSq > 1600) continue; // Keep sharp ink edges crisp
        wgt = spW[k] * rLut[distSq];
        sumR += copy[nIdx] * wgt;
        sumG += copy[nIdx + 1] * wgt;
        sumB += copy[nIdx + 2] * wgt;
        sumW += wgt;
      }
      var invW = 1 / sumW;
      data[pIdx]     = (sumR * invW + 0.5) | 0;
      data[pIdx + 1] = (sumG * invW + 0.5) | 0;
      data[pIdx + 2] = (sumB * invW + 0.5) | 0;
    }
  }
}

/* 7.2 Flat-Field Paper Illumination Estimator (per RGB channel)
 * Downscale -> 15px ellipse morphological closing (dilate + erode) -> Gaussian sigma=8 */
var ELLIPSE_15_OFFSETS = (function () {
  var r = 7; // 15x15 ellipse (diameter = 15px)
  var offs = [];
  for (var dy = -r; dy <= r; dy++) {
    for (var dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy <= r * r + 2) {
        offs.push([dx, dy]);
      }
    }
  }
  return offs;
})();

var GAUSS_SIGMA8_KERNEL = (function () {
  var sigma = 6;
  var rad = 12;
  var k = new Float32Array(rad * 2 + 1);
  var sum = 0;
  for (var i = -rad; i <= rad; i++) {
    var v = Math.exp(-(i * i) / (2 * sigma * sigma));
    k[i + rad] = v;
    sum += v;
  }
  for (var j = 0; j < k.length; j++) k[j] /= sum;
  return { weights: k, rad: rad };
})();

function buildPaperSurfaceFromSmall(small, sw, sh) {
  // OpenCV fast path: 15px ellipse closing + Gaussian sigma 6
  if (cvInstance && cvInstance.morphologyEx && cvInstance.GaussianBlur) {
    var cv = cvInstance;
    var mat = null, closed = null, blurred = null, kEll = null;
    try {
      mat = new cv.Mat(sh, sw, cv.CV_8UC1);
      mat.data.set(small);
      kEll = cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(15, 15));
      closed = new cv.Mat();
      blurred = new cv.Mat();
      cv.morphologyEx(mat, closed, cv.MORPH_CLOSE, kEll);
      cv.GaussianBlur(closed, blurred, new cv.Size(0, 0), 6, 6, cv.BORDER_REPLICATE);
      var outSurf = new Float32Array(sw * sh);
      var bData = blurred.data;
      for (var bi = 0; bi < sw * sh; bi++) {
        outSurf[bi] = bData[bi] < 48 ? 48 : bData[bi];
      }
      return outSurf;
    } catch (e) {
      // Fall through to pure-JS closing + Gaussian
    } finally {
      if (mat) mat.delete();
      if (closed) closed.delete();
      if (blurred) blurred.delete();
      if (kEll) kEll.delete();
    }
  }

  // Pure-JS fast separable 13px morphological closing + separable Gaussian sigma=6
  var rad = 6;
  var tmpM = new Float32Array(sw * sh);
  var dil = new Float32Array(sw * sh);
  var closedArr = new Float32Array(sw * sh);
  var sy, sx, rowOff, lo, hi, k, m, v;

  for (sy = 0; sy < sh; sy++) {
    rowOff = sy * sw;
    for (sx = 0; sx < sw; sx++) {
      lo = sx - rad; if (lo < 0) lo = 0;
      hi = sx + rad; if (hi >= sw) hi = sw - 1;
      m = 0;
      for (k = lo; k <= hi; k++) { v = small[rowOff + k]; if (v > m) m = v; }
      tmpM[rowOff + sx] = m;
    }
  }
  for (sy = 0; sy < sh; sy++) {
    lo = sy - rad; if (lo < 0) lo = 0;
    hi = sy + rad; if (hi >= sh) hi = sh - 1;
    rowOff = sy * sw;
    for (sx = 0; sx < sw; sx++) {
      m = 0;
      for (k = lo; k <= hi; k++) { v = tmpM[k * sw + sx]; if (v > m) m = v; }
      dil[rowOff + sx] = m;
    }
  }
  for (sy = 0; sy < sh; sy++) {
    rowOff = sy * sw;
    for (sx = 0; sx < sw; sx++) {
      lo = sx - rad; if (lo < 0) lo = 0;
      hi = sx + rad; if (hi >= sw) hi = sw - 1;
      m = 255;
      for (k = lo; k <= hi; k++) { v = dil[rowOff + k]; if (v < m) m = v; }
      tmpM[rowOff + sx] = m;
    }
  }
  for (sy = 0; sy < sh; sy++) {
    lo = sy - rad; if (lo < 0) lo = 0;
    hi = sy + rad; if (hi >= sh) hi = sh - 1;
    rowOff = sy * sw;
    for (sx = 0; sx < sw; sx++) {
      m = 255;
      for (k = lo; k <= hi; k++) { v = tmpM[k * sw + sx]; if (v < m) m = v; }
      closedArr[rowOff + sx] = m;
    }
  }

  var gWeights = GAUSS_SIGMA8_KERNEL.weights;
  var gRad = GAUSS_SIGMA8_KERNEL.rad;
  var blurredArr = new Float32Array(sw * sh);
  var off, idxG;

  for (sy = 0; sy < sh; sy++) {
    rowOff = sy * sw;
    for (sx = 0; sx < sw; sx++) {
      var accX = 0;
      for (off = -gRad; off <= gRad; off++) {
        idxG = sx + off;
        if (idxG < 0) idxG = 0;
        else if (idxG >= sw) idxG = sw - 1;
        accX += closedArr[rowOff + idxG] * gWeights[off + gRad];
      }
      tmpM[rowOff + sx] = accX;
    }
  }
  for (sy = 0; sy < sh; sy++) {
    rowOff = sy * sw;
    for (sx = 0; sx < sw; sx++) {
      var accY = 0;
      for (off = -gRad; off <= gRad; off++) {
        idxG = sy + off;
        if (idxG < 0) idxG = 0;
        else if (idxG >= sh) idxG = sh - 1;
        accY += tmpM[idxG * sw + sx] * gWeights[off + gRad];
      }
      blurredArr[rowOff + sx] = accY < 48 ? 48 : accY;
    }
  }
  return blurredArr;
}

function flatFieldCorrectRGBA(data, w, h) {
  // Single-pass strided RGB downscale (~112px surface is smooth & super fast on mid-range phones)
  var sw = Math.min(w, 112);
  var sh = Math.max(24, Math.round(h * (sw / w)));
  var smallR = new Uint8Array(sw * sh);
  var smallG = new Uint8Array(sw * sh);
  var smallB = new Uint8Array(sw * sh);
  var bx = w / sw;
  var by = h / sh;
  var stepX = bx >= 4 ? 2 : 1;
  var stepY = by >= 4 ? 2 : 1;
  var sy, sx, y0, y1, x0, x1, y, x, sumR, sumG, sumB, cnt;

  for (sy = 0; sy < sh; sy++) {
    y0 = (sy * by) | 0;
    y1 = Math.min(h, Math.max(y0 + 1, Math.ceil((sy + 1) * by)));
    var dstRow = sy * sw;
    for (sx = 0; sx < sw; sx++) {
      x0 = (sx * bx) | 0;
      x1 = Math.min(w, Math.max(x0 + 1, Math.ceil((sx + 1) * bx)));
      sumR = 0; sumG = 0; sumB = 0; cnt = 0;
      for (y = y0; y < y1; y += stepY) {
        var rBase = y * w;
        for (x = x0; x < x1; x += stepX) {
          var pIdx = (rBase + x) << 2;
          sumR += data[pIdx];
          sumG += data[pIdx + 1];
          sumB += data[pIdx + 2];
          cnt++;
        }
      }
      var invC = 1 / Math.max(1, cnt);
      var outP = dstRow + sx;
      smallR[outP] = (sumR * invC + 0.5) | 0;
      smallG[outP] = (sumG * invC + 0.5) | 0;
      smallB[outP] = (sumB * invC + 0.5) | 0;
    }
  }

  var surfR = buildPaperSurfaceFromSmall(smallR, sw, sh);
  var surfG = buildPaperSurfaceFromSmall(smallG, sw, sh);
  var surfB = buildPaperSurfaceFromSmall(smallB, sw, sh);

  // Precompute column bilinear indices once
  var colX0 = new Int32Array(w);
  var colX1 = new Int32Array(w);
  var colDx = new Float32Array(w);
  var xScale = (sw - 1) / Math.max(1, w - 1);
  var yScale = (sh - 1) / Math.max(1, h - 1);
  for (x = 0; x < w; x++) {
    var fx = x * xScale;
    var cx0 = fx | 0;
    var cx1 = cx0 + 1 < sw ? cx0 + 1 : sw - 1;
    colX0[x] = cx0;
    colX1[x] = cx1;
    colDx[x] = fx - cx0;
  }

  for (y = 0; y < h; y++) {
    var fy = y * yScale;
    var cy0 = fy | 0;
    var cy1 = cy0 + 1 < sh ? cy0 + 1 : sh - 1;
    var dy = fy - cy0;
    var omy = 1 - dy;
    var row0 = cy0 * sw;
    var row1 = cy1 * sw;
    var pRow = y * w;

    for (x = 0; x < w; x++) {
      var lx0 = colX0[x], lx1 = colX1[x], dx = colDx[x], omx = 1 - dx;
      var i00 = row0 + lx0, i10 = row0 + lx1, i01 = row1 + lx0, i11 = row1 + lx1;
      var bgR = (surfR[i00] * omx + surfR[i10] * dx) * omy + (surfR[i01] * omx + surfR[i11] * dx) * dy;
      var bgG = (surfG[i00] * omx + surfG[i10] * dx) * omy + (surfG[i01] * omx + surfG[i11] * dx) * dy;
      var bgB = (surfB[i00] * omx + surfB[i10] * dx) * omy + (surfB[i01] * omx + surfB[i11] * dx) * dy;
      var idx = (pRow + x) << 2;
      var vr = (data[idx] * 255 / bgR + 0.5) | 0;
      var vg = (data[idx + 1] * 255 / bgG + 0.5) | 0;
      var vb = (data[idx + 2] * 255 / bgB + 0.5) | 0;
      data[idx]     = vr > 255 ? 255 : vr;
      data[idx + 1] = vg > 255 ? 255 : vg;
      data[idx + 2] = vb > 255 ? 255 : vb;
    }
  }
}

/* 7.3 Levels Curve: Pure-White Paper + Crisp Black Text + Vivid Chromatic Ink (Blue/Green/Red Signatures & Stamps) */
function buildLevelsLUT(blackPt, whitePt, gamma) {
  var lut = new Uint8Array(256);
  var span = Math.max(1, whitePt - blackPt);
  for (var v = 0; v < 256; v++) {
    var t = clamp((v - blackPt) / span, 0, 1);
    var mapped = Math.pow(t, gamma) * 255;
    lut[v] = clamp(Math.round(mapped), 0, 255);
  }
  return lut;
}

function applyLevelsRGBA(data, w, h, blackPt, whitePt, gamma, whiteSnapCutoff, keepColor, colorPreserveSoft) {
  var lut = buildLevelsLUT(blackPt, whitePt, gamma);
  var len = (w * h) << 2;
  var i, r, g, b, maxC, minC, chroma, lum, lr, lg, lb;
  var neutralChromaMax = colorPreserveSoft ? 14 : 20;
  var satBoost = colorPreserveSoft ? 1.15 : 1.18;

  if (!keepColor) {
    for (i = 0; i < len; i += 4) {
      lum = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
      lr = lut[lum];
      if (lr >= whiteSnapCutoff) lr = 255;
      data[i] = data[i + 1] = data[i + 2] = lr;
    }
    return;
  }

  for (i = 0; i < len; i += 4) {
    r = data[i];
    g = data[i + 1];
    b = data[i + 2];
    maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
    minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
    chroma = maxC - minC;
    lum = (r * 77 + g * 150 + b * 29) >> 8;

    // Pure white paper snap for low-chroma bright paper pixels (zero gray cast or shadow blotches)
    if (lum >= whiteSnapCutoff && chroma * 25 < (maxC << 2)) {
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
      continue;
    }

    // Crisp neutral black/gray ink (text strokes): map cleanly to neutral dark tone with zero colour fringe
    if (chroma < neutralChromaMax && lum < whiteSnapCutoff) {
      var nl = lut[lum];
      if (nl >= whiteSnapCutoff) nl = 255;
      data[i] = nl;
      data[i + 1] = nl;
      data[i + 2] = nl;
      continue;
    }

    lr = lut[r];
    lg = lut[g];
    lb = lut[b];

    // Hue-preserving saturation boost for coloured signatures, pens, stamps & graphics
    if (lum > 8 && chroma >= neutralChromaMax && chroma * 100 > maxC * (colorPreserveSoft ? 11 : 16)) {
      var targetLum = lut[lum];
      var ratio = targetLum / lum;
      var pr = r * ratio; if (pr > 255) pr = 255;
      var pg = g * ratio; if (pg > 255) pg = 255;
      var pb = b * ratio; if (pb > 255) pb = 255;
      // Lift chroma slightly so blue/green/red ink & photos stay vibrant on pure white paper
      pr = targetLum + (pr - targetLum) * satBoost;
      pg = targetLum + (pg - targetLum) * satBoost;
      pb = targetLum + (pb - targetLum) * satBoost;
      if (pr < 0) pr = 0; else if (pr > 255) pr = 255;
      if (pg < 0) pg = 0; else if (pg > 255) pg = 255;
      if (pb < 0) pb = 0; else if (pb > 255) pb = 255;
      var blendP = colorPreserveSoft ? 0.82 : 0.74;
      var blendL = 1 - blendP;
      lr = (pr * blendP + lr * blendL + 0.5) | 0;
      lg = (pg * blendP + lg * blendL + 0.5) | 0;
      lb = (pb * blendP + lb * blendL + 0.5) | 0;
    }

    var outLum = (lr * 77 + lg * 150 + lb * 29) >> 8;
    if (outLum >= whiteSnapCutoff) {
      var outMax = lr > lg ? (lr > lb ? lr : lb) : (lg > lb ? lg : lb);
      var outMin = lr < lg ? (lr < lb ? lr : lb) : (lg < lb ? lg : lb);
      if ((outMax - outMin) * 50 < outMax * 8) {
        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
        continue;
      }
    }
    data[i] = lr;
    data[i + 1] = lg;
    data[i + 2] = lb;
  }
}

/* 7.4 CLAHE on Luminance Only (clip limit ~2.0, 8x8 tiles, flat Uint8Array LUTs for 20x speed) */
function applyLuminanceCLAHE(data, w, h, clipLimit) {
  var n = w * h;
  var lum = new Uint8Array(n);
  var i, idx;
  for (i = 0; i < n; i++) {
    idx = i << 2;
    lum[i] = (data[idx] * 77 + data[idx + 1] * 150 + data[idx + 2] * 29) >> 8;
  }

  var claheLum = null;
  if (cvInstance && typeof cvInstance.CLAHE === 'function') {
    var cv = cvInstance;
    var srcL = null, dstL = null, clahe = null;
    try {
      srcL = new cv.Mat(h, w, cv.CV_8UC1);
      srcL.data.set(lum);
      dstL = new cv.Mat();
      clahe = new cv.CLAHE(clipLimit || 2.0, new cv.Size(8, 8));
      clahe.apply(srcL, dstL);
      claheLum = new Uint8Array(dstL.data);
    } catch (e) {
      claheLum = null;
    } finally {
      if (srcL) srcL.delete();
      if (dstL) dstL.delete();
      if (clahe) clahe.delete();
    }
  }

  // Pure-JS 8x8 tile-interpolated CLAHE with single flat Uint8Array(64*256) LUT
  if (!claheLum) {
    var tilesX = 8;
    var tilesY = 8;
    var tileW = Math.max(8, Math.ceil(w / tilesX));
    var tileH = Math.max(8, Math.ceil(h / tilesY));
    var flatLuts = new Uint8Array(tilesX * tilesY * 256);
    var hist = new Int32Array(256);
    var ty, tx, y0, y1, x0, x1, y, x, bin;

    for (ty = 0; ty < tilesY; ty++) {
      y0 = ty * tileH;
      y1 = Math.min(h, (ty + 1) * tileH);
      for (tx = 0; tx < tilesX; tx++) {
        x0 = tx * tileW;
        x1 = Math.min(w, (tx + 1) * tileW);
        hist.fill(0);
        var area = 0;
        for (y = y0; y < y1; y++) {
          var row = y * w;
          for (x = x0; x < x1; x++) {
            hist[lum[row + x]]++;
            area++;
          }
        }
        var lutOff = (ty * tilesX + tx) << 8;
        if (area > 0) {
          var limit = Math.max(1, ((clipLimit || 2.0) * (area / 256) + 0.5) | 0);
          var excess = 0;
          for (bin = 0; bin < 256; bin++) {
            if (hist[bin] > limit) {
              excess += hist[bin] - limit;
              hist[bin] = limit;
            }
          }
          var addPerBin = excess >> 8;
          var cdf = 0;
          var scale255 = 255 / area;
          for (bin = 0; bin < 256; bin++) {
            cdf += hist[bin] + addPerBin;
            var mapped = (cdf * scale255 + 0.5) | 0;
            flatLuts[lutOff + bin] = mapped > 255 ? 255 : mapped;
          }
        } else {
          for (bin = 0; bin < 256; bin++) flatLuts[lutOff + bin] = bin;
        }
      }
    }

    claheLum = new Uint8Array(n);
    var colTx0 = new Int32Array(w);
    var colTx1 = new Int32Array(w);
    var colWx = new Float32Array(w);
    for (x = 0; x < w; x++) {
      var fx = (x + 0.5) / tileW - 0.5;
      var tx0 = Math.floor(fx);
      var tx1 = tx0 + 1;
      var wx = fx - tx0;
      if (tx0 < 0) { tx0 = 0; wx = 0; }
      else if (tx0 >= tilesX - 1) { tx0 = tilesX - 1; tx1 = tilesX - 1; wx = 0; }
      if (tx1 >= tilesX) tx1 = tilesX - 1;
      colTx0[x] = tx0 << 8;
      colTx1[x] = tx1 << 8;
      colWx[x] = wx;
    }
    for (y = 0; y < h; y++) {
      var fy = (y + 0.5) / tileH - 0.5;
      var ty0 = Math.floor(fy);
      var ty1 = ty0 + 1;
      var wy = fy - ty0;
      if (ty0 < 0) { ty0 = 0; wy = 0; }
      else if (ty0 >= tilesY - 1) { ty0 = tilesY - 1; ty1 = tilesY - 1; wy = 0; }
      if (ty1 >= tilesY) ty1 = tilesY - 1;
      var omy = 1 - wy;
      var row0Base = (ty0 * tilesX) << 8;
      var row1Base = (ty1 * tilesX) << 8;
      var pRow = y * w;
      for (x = 0; x < w; x++) {
        var p = pRow + x;
        var v = lum[p];
        if (v >= 238) { claheLum[p] = v; continue; }
        var o0 = colTx0[x] + v;
        var o1 = colTx1[x] + v;
        var wxv = colWx[x];
        var omx = 1 - wxv;
        var top = flatLuts[row0Base + o0] * omx + flatLuts[row0Base + o1] * wxv;
        var bot = flatLuts[row1Base + o0] * omx + flatLuts[row1Base + o1] * wxv;
        var interp = (top * omy + bot * wy + 0.5) | 0;
        claheLum[p] = interp > 255 ? 255 : interp;
      }
    }
  }

  // Apply CLAHE luminance back to RGB without shifting hues or darkening bright white paper
  for (i = 0; i < n; i++) {
    var oldL = lum[i];
    if (oldL >= 232) continue; // Keep bright white paper spotless
    var newL = claheLum[i];
    // Never let CLAHE darken bright paper or light pastel background pixels into grey
    if (oldL >= 188 && newL < oldL) {
      newL = oldL;
    }
    var paperFade = oldL > 195 ? (232 - oldL) / 37 : 1.0;
    var targetL = oldL + (newL - oldL) * (0.44 * paperFade);
    idx = i << 2;
    if (oldL > 4) {
      var ratio = targetL / oldL;
      if (ratio < 0.62) ratio = 0.62;
      else if (ratio > 1.42) ratio = 1.42;
      var nr = (data[idx] * ratio + 0.5) | 0;
      var ng = (data[idx + 1] * ratio + 0.5) | 0;
      var nb = (data[idx + 2] * ratio + 0.5) | 0;
      data[idx]     = nr > 255 ? 255 : nr;
      data[idx + 1] = ng > 255 ? 255 : ng;
      data[idx + 2] = nb > 255 ? 255 : nb;
    } else {
      var delta = (targetL - oldL + 0.5) | 0;
      var dr = data[idx] + delta;
      var dg = data[idx + 1] + delta;
      var db = data[idx + 2] + delta;
      data[idx]     = dr < 0 ? 0 : (dr > 255 ? 255 : dr);
      data[idx + 1] = dg < 0 ? 0 : (dg > 255 ? 255 : dg);
      data[idx + 2] = db < 0 ? 0 : (db > 255 ? 255 : db);
    }
  }
}

/* 7.5 Unsharp Mask on Luminance Only (radius ~1.1, amount 0.6-0.8, noise-gated) */
function applyUnsharpLuminanceRadius(data, w, h, amount) {
  if (amount <= 0.01) return;
  var n = w * h;
  var lum = new Uint8Array(n);
  var tmp = new Float32Array(n);
  var i, idx, x, y, row;
  for (i = 0; i < n; i++) {
    idx = i << 2;
    lum[i] = (data[idx] * 77 + data[idx + 1] * 150 + data[idx + 2] * 29) >> 8;
  }
  // Exact 5-tap separable Gaussian weights for sigma = 1.1
  var w0 = 0.38774, w1 = 0.24477, w2 = 0.06136;
  var wm2 = w - 2;
  for (y = 0; y < h; y++) {
    row = y * w;
    tmp[row] = lum[row] * (w0 + w1 + w2) + lum[row + 1] * w1 + lum[row + 2] * w2;
    tmp[row + 1] = lum[row] * (w1 + w2) + lum[row + 1] * w0 + lum[row + 2] * w1 + lum[row + 3] * w2;
    for (x = 2; x < wm2; x++) {
      var rp = row + x;
      tmp[rp] = (lum[rp - 2] + lum[rp + 2]) * w2 + (lum[rp - 1] + lum[rp + 1]) * w1 + lum[rp] * w0;
    }
    tmp[row + wm2] = lum[row + wm2 - 2] * w2 + lum[row + wm2 - 1] * w1 + lum[row + wm2] * w0 + lum[row + wm2 + 1] * (w1 + w2);
    tmp[row + w - 1] = lum[row + w - 3] * w2 + lum[row + w - 2] * w1 + lum[row + w - 1] * (w0 + w1 + w2);
  }
  for (y = 0; y < h; y++) {
    var ym2 = (y >= 2 ? y - 2 : 0) * w;
    var ym1 = (y >= 1 ? y - 1 : 0) * w;
    var y0 = y * w;
    var yp1 = (y + 1 < h ? y + 1 : h - 1) * w;
    var yp2 = (y + 2 < h ? y + 2 : h - 1) * w;
    for (x = 0; x < w; x++) {
      var p = y0 + x;
      var origL = lum[p];
      if (origL >= 242) continue; // Never sharpen paper background
      var blur = (tmp[ym2 + x] + tmp[yp2 + x]) * w2 + (tmp[ym1 + x] + tmp[yp1 + x]) * w1 + tmp[p] * w0;
      var diff = origL - blur;
      if (diff > -5 && diff < 5) continue;
      var boost = diff * amount;
      if (boost < -64) boost = -64;
      else if (boost > 64) boost = 64;
      var bi = boost >= 0 ? ((boost + 0.5) | 0) : ((boost - 0.5) | 0);
      idx = p << 2;
      var r2 = data[idx] + bi;
      var g2 = data[idx + 1] + bi;
      var b2 = data[idx + 2] + bi;
      data[idx]     = r2 < 0 ? 0 : (r2 > 255 ? 255 : r2);
      data[idx + 1] = g2 < 0 ? 0 : (g2 > 255 ? 255 : g2);
      data[idx + 2] = b2 < 0 ? 0 : (b2 > 255 ? 255 : b2);
    }
  }
}

/* 7.6 B&W Mode: Clean Adaptive Threshold on Flattened Image + 2-Pass Despeckle (Zero Noisy B&W) */
function enhanceBWAdaptiveDespeckle(data, w, h, bAdj, cAdj, sAdj) {
  // Flat-field first so uneven lighting & shadows vanish cleanly before thresholding
  flatFieldCorrectRGBA(data, w, h);

  var n = w * h;
  var lum = new Uint8Array(n);
  var i, idx, x, y;
  for (i = 0; i < n; i++) {
    idx = i << 2;
    lum[i] = (data[idx] * 77 + data[idx + 1] * 150 + data[idx + 2] * 29) >> 8;
  }

  // Summed-area table (integral image) for O(1) adaptive window mean
  var stride = w + 1;
  var integ = new Float64Array((w + 1) * (h + 1));
  for (y = 0; y < h; y++) {
    var rowSum = 0;
    var rowIn = y * w;
    var rowCur = (y + 1) * stride;
    var rowPrev = y * stride;
    for (x = 0; x < w; x++) {
      rowSum += lum[rowIn + x];
      integ[rowCur + x + 1] = integ[rowPrev + x + 1] + rowSum;
    }
  }

  var rad = clamp(Math.round(Math.min(w, h) * 0.024), 11, 27);
  // Higher C offset keeps paper completely spotless white (no grainy speckles)
  var C = clamp(20 - bAdj * 0.22 + cAdj * 0.14 - (sAdj / 100) * 4, 8, 34);
  var bin = new Uint8Array(n); // 1 = black ink, 0 = white paper

  for (y = 0; y < h; y++) {
    var y0 = Math.max(0, y - rad);
    var y1 = Math.min(h - 1, y + rad);
    var r0 = y0 * stride;
    var r1 = (y1 + 1) * stride;
    for (x = 0; x < w; x++) {
      var p = y * w + x;
      var v = lum[p];
      if (v >= 216) {
        bin[p] = 0;
        continue;
      }
      if (v <= 82) {
        bin[p] = 1;
        continue;
      }
      var x0 = Math.max(0, x - rad);
      var x1 = Math.min(w - 1, x + rad);
      var boxArea = (x1 - x0 + 1) * (y1 - y0 + 1);
      var boxSum = integ[r1 + x1 + 1] - integ[r0 + x1 + 1] - integ[r1 + x0] + integ[r0 + x0];
      var localMean = boxSum / boxArea;
      bin[p] = v < (localMean - C) ? 1 : 0;
    }
  }

  // 3x3 Despeckle pass: remove isolated 1-2px noise dots & fill tiny 1px pinholes inside ink strokes
  var clean = new Uint8Array(bin);
  for (y = 1; y < h - 1; y++) {
    var row = y * w;
    for (x = 1; x < w - 1; x++) {
      var p2 = row + x;
      var nb =
        bin[p2 - w - 1] + bin[p2 - w] + bin[p2 - w + 1] +
        bin[p2 - 1] + bin[p2 + 1] +
        bin[p2 + w - 1] + bin[p2 + w] + bin[p2 + w + 1];
      if (bin[p2] === 1 && nb <= 2) {
        clean[p2] = 0;
      } else if (bin[p2] === 0 && nb >= 7) {
        clean[p2] = 1;
      }
    }
  }

  for (i = 0; i < n; i++) {
    var outV = clean[i] ? 12 : 255;
    idx = i << 2;
    data[idx] = outV;
    data[idx + 1] = outV;
    data[idx + 2] = outV;
  }
}

function applyBrightnessContrastRGBA(data, bAdj, cAdj) {
  if (bAdj === 0 && cAdj === 0) return;
  var cFactor = (259 * (cAdj * 1.7 + 255)) / (255 * (259 - cAdj * 1.7));
  var bOffset = bAdj * 1.45;
  for (var i = 0; i < data.length; i += 4) {
    data[i] = clamp(Math.round(cFactor * (data[i] - 128) + 128 + bOffset), 0, 255);
    data[i + 1] = clamp(Math.round(cFactor * (data[i + 1] - 128) + 128 + bOffset), 0, 255);
    data[i + 2] = clamp(Math.round(cFactor * (data[i + 2] - 128) + 128 + bOffset), 0, 255);
  }
}

function enhanceRGBA(data, w, h, filter, brightness, contrast, sharpness, fastPreview) {
  var mode = filter || 'magic';
  var bAdj = Number(brightness) || 0;
  var cAdj = Number(contrast) || 0;
  var sAdj = Number(sharpness) || 0; // Text boost slider (0..100)
  var boostAmt = 0.72 + (sAdj / 100) * 0.45;

  if (mode === 'magic' || mode === 'autoclean' || mode === 'vivid' || mode === 'autopro' || mode === 'whiteboard') {
    // Auto Clean (default): Flat-field background normalisation -> pure white paper + crisp black text + vivid coloured ink -> unsharp
    flatFieldCorrectRGBA(data, w, h);
    applyLevelsRGBA(data, w, h, 72, 224, 1.24, 232, true, false);
    if (!fastPreview) {
      applyLuminanceCLAHE(data, w, h, 1.75);
    }
    applyUnsharpLuminanceRadius(data, w, h, fastPreview ? 0.58 : boostAmt);
    applyBrightnessContrastRGBA(data, bAdj, cAdj);
    return;
  }

  if (mode === 'color') {
    // Colour mode: same flat-field background normalisation as Auto Clean (bright pure white paper, even light)
    // with lower black point & gentle gamma so photos, coloured ink, stamps & highlights stay vivid and natural
    flatFieldCorrectRGBA(data, w, h);
    applyLevelsRGBA(data, w, h, 30, 224, 1.03, 232, true, true);
    if (!fastPreview) {
      applyLuminanceCLAHE(data, w, h, 1.45);
    }
    applyUnsharpLuminanceRadius(data, w, h, fastPreview ? 0.52 : (0.58 + (sAdj / 100) * 0.42));
    applyBrightnessContrastRGBA(data, bAdj, cAdj);
    return;
  }

  if (mode === 'gray') {
    // Grayscale mode: same flat-field background normalisation -> pure bright white paper, crisp dark text, zero colour noise
    flatFieldCorrectRGBA(data, w, h);
    applyLevelsRGBA(data, w, h, 64, 224, 1.18, 232, false, false);
    if (!fastPreview) {
      applyLuminanceCLAHE(data, w, h, 1.80);
    }
    applyUnsharpLuminanceRadius(data, w, h, fastPreview ? 0.58 : boostAmt);
    applyBrightnessContrastRGBA(data, bAdj, cAdj);
    return;
  }

  if (mode === 'bw') {
    // B&W mode: flat-field background normalisation -> clean adaptive threshold + 3x3 despeckle (spotless white paper)
    enhanceBWAdaptiveDespeckle(data, w, h, bAdj, cAdj, sAdj);
    return;
  }

  // 'original' mode: true untouched colours + optional user sliders
  applyBrightnessContrastRGBA(data, bAdj, cAdj);
  if (sAdj > 0) {
    applyUnsharpLuminanceRadius(data, w, h, (sAdj / 100) * 0.85);
  }
}

function warpAndEnhance(payload) {
  var srcData = new Uint8ClampedArray(payload.rgba);
  var srcW = payload.srcW;
  var srcH = payload.srcH;
  var corners = orderPoints(payload.corners);
  var maxDim = Math.max(800, payload.maxDim || 2400);
  var scanMode = payload.scanMode || 'document';
  var trimEdge = payload.trimEdge !== false;
  var autoRotate = Boolean(payload.autoRotate);

  var isFull = (
    corners[0].x <= 0.01 && corners[0].y <= 0.01 &&
    corners[1].x >= 0.99 && corners[1].y <= 0.01 &&
    corners[2].x >= 0.99 && corners[2].y >= 0.99 &&
    corners[3].x <= 0.01 && corners[3].y >= 0.99
  );

  // Apply ~1% edge shadow trim inward along quad axes when cropping a detected page
  var effectiveCorners = (!isFull && trimEdge) ? insetCornersByPercent(corners, 0.01) : corners;

  var srcPts = effectiveCorners.map(function (c) {
    return { x: c.x * (srcW - 1), y: c.y * (srcH - 1) };
  });

  var topW = hypot2(srcPts[1].x - srcPts[0].x, srcPts[1].y - srcPts[0].y);
  var botW = hypot2(srcPts[2].x - srcPts[3].x, srcPts[2].y - srcPts[3].y);
  var leftH = hypot2(srcPts[3].x - srcPts[0].x, srcPts[3].y - srcPts[0].y);
  var rightH = hypot2(srcPts[2].x - srcPts[1].x, srcPts[2].y - srcPts[1].y);

  var dstW = Math.max(120, Math.round(Math.max(topW, botW)));
  var dstH = Math.max(120, Math.round(Math.max(leftH, rightH)));

  // Enforce clean A4 ratio (1 : 1.4142) in Document mode when quad has document-like aspect
  if (scanMode === 'document' && !isFull) {
    var ar = dstW / Math.max(1, dstH);
    var A4_PORTRAIT = 1 / 1.41421356; // ~0.7071
    var A4_LANDSCAPE = 1.41421356;
    if (ar >= 0.52 && ar <= 0.90) {
      dstH = Math.round(dstW / A4_PORTRAIT);
    } else if (ar >= 1.11 && ar <= 1.92) {
      dstW = Math.round(dstH * A4_LANDSCAPE);
    }
  } else if (scanMode === 'idcard' && !isFull) {
    var idAr = dstW / Math.max(1, dstH);
    if (idAr >= 1.25 && idAr <= 1.95) {
      dstH = Math.round(dstW / 1.586);
    } else if (idAr >= 0.50 && idAr <= 0.80) {
      dstW = Math.round(dstH / 1.586);
    }
  }

  var longEdge = Math.max(dstW, dstH);
  if (longEdge > maxDim) {
    var scale = maxDim / longEdge;
    dstW = Math.max(64, Math.round(dstW * scale));
    dstH = Math.max(64, Math.round(dstH * scale));
  }

  var fastPreview = Boolean(payload.fastPreview);
  var returnWarped = Boolean(payload.returnWarped);

  var warped;
  if (isFull && dstW === srcW && dstH === srcH) {
    warped = new Uint8ClampedArray(srcData);
  } else {
    warped = warpPerspectiveBicubic(srcData, srcW, srcH, srcPts, dstW, dstH, fastPreview);
  }

  var autoRotationSteps = 0;
  if (autoRotate && scanMode !== 'photo') {
    autoRotationSteps = detectUprightRotationSteps(warped, dstW, dstH);
    if (autoRotationSteps !== 0) {
      var rot = rotateRgba90(warped, dstW, dstH, autoRotationSteps);
      warped = rot.data;
      dstW = rot.width;
      dstH = rot.height;
    }
  }

  var warpedCopy = returnWarped ? new Uint8ClampedArray(warped) : null;

  enhanceRGBA(warped, dstW, dstH, payload.filter, payload.brightness, payload.contrast, payload.sharpness, fastPreview);

  return {
    rgba: warped.buffer,
    warpedRgba: warpedCopy ? warpedCopy.buffer : null,
    width: dstW,
    height: dstH,
    autoRotationSteps: autoRotationSteps,
    engine: cvInstance ? 'opencv' : 'purejs'
  };
}

function enhanceOnly(payload) {
  var data = new Uint8ClampedArray(payload.rgba);
  var w = payload.width;
  var h = payload.height;
  enhanceRGBA(data, w, h, payload.filter, payload.brightness, payload.contrast, payload.sharpness, Boolean(payload.fastPreview));
  return {
    rgba: data.buffer,
    width: w,
    height: h,
    engine: cvInstance ? 'opencv' : 'purejs'
  };
}

/* ============================================================================
 * 8. MESSAGE DISPATCHER
 * ========================================================================== */
self.onmessage = function (ev) {
  var msg = ev.data || {};
  var id = msg.id;
  var cmd = msg.cmd;
  var payload = msg.payload || {};

  if (cmd === 'initOpenCV') {
    initOpenCV().then(function (res) {
      self.postMessage({ id: id, ok: true, result: res });
    });
    return;
  }

  if (cmd === 'status') {
    self.postMessage({
      id: id,
      ok: true,
      result: { ready: Boolean(cvInstance), engine: cvInstance ? 'opencv' : 'purejs' }
    });
    return;
  }

  try {
    if (cmd === 'measureSharpness') {
      var sharp = measureSharpness(payload.rgba, payload.width, payload.height);
      self.postMessage({ id: id, ok: true, result: sharp });
    } else if (cmd === 'detectEdges') {
      var res = detectDocumentEdges(payload.rgba, payload.width, payload.height, Boolean(payload.fast));
      self.postMessage({ id: id, ok: true, result: res });
    } else if (cmd === 'warpAndEnhance') {
      var out = warpAndEnhance(payload);
      var xfers = [out.rgba];
      if (out.warpedRgba) xfers.push(out.warpedRgba);
      self.postMessage({ id: id, ok: true, result: out }, xfers);
    } else if (cmd === 'enhanceOnly') {
      var enh = enhanceOnly(payload);
      self.postMessage({ id: id, ok: true, result: enh }, [enh.rgba]);
    } else {
      self.postMessage({ id: id, ok: false, error: 'Unknown scanner worker command: ' + cmd });
    }
  } catch (err) {
    self.postMessage({
      id: id,
      ok: false,
      error: err && err.message ? err.message : 'Worker processing failed'
    });
  }
};
