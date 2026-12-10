/* ==========================================================================
   ONEORA — Studio-Grade Offline Document Scanner Web Worker (Pure ES2017)
   - Document edge detection (background chroma + Sobel + largest convex quad)
   - Ignores table/background, computes auto-straighten angle
   - Exact inverse homography perspective warp at >= 2400px off the main thread
   - Per-channel RGB local illumination normalization (Flatbed White Paper +
     True Vivid Ink / Stamp Colours + Crisp Dark Text + Unsharp Clarity)
   - Modes: Magic Colour (default), Vibrant Colour, Original, Grayscale, B&W
   ========================================================================== */
'use strict';

function orderPoints(pts) {
  var arr = pts.map(function (p) { return { x: p.x, y: p.y }; });
  arr.sort(function (a, b) { return (a.x + a.y) - (b.x + b.y); });
  var tl = arr[0];
  var br = arr[3];
  var remain = [arr[1], arr[2]];
  remain.sort(function (a, b) { return (a.x - a.y) - (b.x - b.y); });
  var bl = remain[0];
  var tr = remain[1];
  return [tl, tr, br, bl];
}

function cross2D(o, a, b) {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

function convexHull(points) {
  if (points.length <= 3) return points.slice();
  var pts = points.slice().sort(function (a, b) {
    return a.x === b.x ? a.y - b.y : a.x - b.x;
  });
  var lower = [];
  for (var i = 0; i < pts.length; i++) {
    while (lower.length >= 2 && cross2D(lower[lower.length - 2], lower[lower.length - 1], pts[i]) <= 0) {
      lower.pop();
    }
    lower.push(pts[i]);
  }
  var upper = [];
  for (var j = pts.length - 1; j >= 0; j--) {
    while (upper.length >= 2 && cross2D(upper[upper.length - 2], upper[upper.length - 1], pts[j]) <= 0) {
      upper.pop();
    }
    upper.push(pts[j]);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

function quadArea(pts) {
  var area = 0;
  for (var i = 0; i < pts.length; i++) {
    var j = (i + 1) % pts.length;
    area += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
  }
  return Math.abs(area) * 0.5;
}

function solveLinear8(A, b) {
  var n = 8;
  var M = [];
  for (var r = 0; r < n; r++) {
    M.push(A[r].slice().concat([b[r]]));
  }
  for (var col = 0; col < n; col++) {
    var maxRow = col;
    for (var row = col + 1; row < n; row++) {
      if (Math.abs(M[row][col]) > Math.abs(M[maxRow][col])) maxRow = row;
    }
    var tmp = M[col];
    M[col] = M[maxRow];
    M[maxRow] = tmp;
    var pivot = M[col][col];
    if (Math.abs(pivot) < 1e-10) return null;
    for (var j = col; j <= n; j++) M[col][j] /= pivot;
    for (var r2 = 0; r2 < n; r2++) {
      if (r2 === col) continue;
      var factor = M[r2][col];
      for (var j2 = col; j2 <= n; j2++) M[r2][j2] -= factor * M[col][j2];
    }
  }
  var sol = new Array(n);
  for (var k = 0; k < n; k++) sol[k] = M[k][n];
  return sol;
}

// Compute best 4 corners from a convex hull by finding extreme projections + greedy area maximization
function simplifyHullToQuad(hull) {
  if (hull.length < 4) return null;
  if (hull.length === 4) return orderPoints(hull);

  var tl = hull[0], tr = hull[0], br = hull[0], bl = hull[0];
  for (var i = 0; i < hull.length; i++) {
    var p = hull[i];
    if (p.x + p.y < tl.x + tl.y) tl = p;
    if (p.x + p.y > br.x + br.y) br = p;
    if (p.x - p.y > tr.x - tr.y) tr = p;
    if (p.x - p.y < bl.x - bl.y) bl = p;
  }
  var best = [tl, tr, br, bl];
  var bestArea = quadArea(best);

  for (var pass = 0; pass < 3; pass++) {
    for (var k = 0; k < 4; k++) {
      for (var h = 0; h < hull.length; h++) {
        var cand = best.slice();
        cand[k] = hull[h];
        var a = quadArea(cand);
        if (a > bestArea) {
          bestArea = a;
          best = cand;
        }
      }
    }
  }
  return orderPoints(best);
}

// Detect ONLY the document page edges (rejects surrounding table/desk & interior text)
function detectDocumentQuad(rgba, w, h) {
  var total = w * h;
  var lum = new Float32Array(total);
  var rArr = new Float32Array(total);
  var gArr = new Float32Array(total);
  var bArr = new Float32Array(total);

  var bgR = 0, bgG = 0, bgB = 0, bgL = 0, bgCnt = 0;
  var bx = Math.max(2, Math.floor(w * 0.035));
  var by = Math.max(2, Math.floor(h * 0.035));

  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      var idx = y * w + x;
      var o = idx * 4;
      var r = rgba[o];
      var g = rgba[o + 1];
      var b = rgba[o + 2];
      var l = r * 0.299 + g * 0.587 + b * 0.114;
      rArr[idx] = r;
      gArr[idx] = g;
      bArr[idx] = b;
      lum[idx] = l;
      if (x < bx || x >= w - bx || y < by || y >= h - by) {
        bgR += r; bgG += g; bgB += b; bgL += l; bgCnt++;
      }
    }
  }
  if (bgCnt > 0) {
    bgR /= bgCnt; bgG /= bgCnt; bgB /= bgCnt; bgL /= bgCnt;
  }

  var fgR = 0, fgG = 0, fgB = 0, fgL = 0, fgCnt = 0;
  var cx0 = Math.floor(w * 0.30), cx1 = Math.floor(w * 0.70);
  var cy0 = Math.floor(h * 0.30), cy1 = Math.floor(h * 0.70);
  for (var cy = cy0; cy < cy1; cy++) {
    for (var cx = cx0; cx < cx1; cx++) {
      var cidx = cy * w + cx;
      fgR += rArr[cidx]; fgG += gArr[cidx]; fgB += bArr[cidx]; fgL += lum[cidx]; fgCnt++;
    }
  }
  if (fgCnt > 0) {
    fgR /= fgCnt; fgG /= fgCnt; fgB /= fgCnt; fgL /= fgCnt;
  }

  var bgFgDist = Math.sqrt(
    (fgR - bgR) * (fgR - bgR) +
    (fgG - bgG) * (fgG - bgG) +
    (fgB - bgB) * (fgB - bgB)
  );

  var blur = new Float32Array(total);
  for (var y2 = 1; y2 < h - 1; y2++) {
    for (var x2 = 1; x2 < w - 1; x2++) {
      var i2 = y2 * w + x2;
      blur[i2] = (
        lum[i2 - w - 1] + lum[i2 - w] * 2 + lum[i2 - w + 1] +
        lum[i2 - 1] * 2 + lum[i2] * 4 + lum[i2 + 1] * 2 +
        lum[i2 + w - 1] + lum[i2 + w] * 2 + lum[i2 + w + 1]
      ) / 16;
    }
  }

  var grad = new Float32Array(total);
  var maxGrad = 1;
  for (var y3 = 2; y3 < h - 2; y3++) {
    for (var x3 = 2; x3 < w - 2; x3++) {
      var i3 = y3 * w + x3;
      var gx = -blur[i3 - w - 1] + blur[i3 - w + 1] - 2 * blur[i3 - 1] + 2 * blur[i3 + 1] - blur[i3 + w - 1] + blur[i3 + w + 1];
      var gy = -blur[i3 - w - 1] - 2 * blur[i3 - w] - blur[i3 - w + 1] + blur[i3 + w - 1] + 2 * blur[i3 + w] + blur[i3 + w + 1];
      var mag = Math.sqrt(gx * gx + gy * gy);
      grad[i3] = mag;
      if (mag > maxGrad) maxGrad = mag;
    }
  }

  var candidates = [];

  if (bgFgDist > 24) {
    var mask = new Uint8Array(total);
    for (var p = 0; p < total; p++) {
      var dBg = Math.sqrt(
        (rArr[p] - bgR) * (rArr[p] - bgR) +
        (gArr[p] - bgG) * (gArr[p] - bgG) +
        (bArr[p] - bgB) * (bArr[p] - bgB)
      );
      var dFg = Math.sqrt(
        (rArr[p] - fgR) * (rArr[p] - fgR) +
        (gArr[p] - fgG) * (gArr[p] - fgG) +
        (bArr[p] - fgB) * (bArr[p] - fgB)
      );
      var isBrightNeutral = lum[p] > Math.max(125, bgL + 18) && (Math.max(rArr[p], gArr[p], bArr[p]) - Math.min(rArr[p], gArr[p], bArr[p])) < 55;
      if (dBg > bgFgDist * 0.44 && (dFg < dBg * 1.15 || isBrightNeutral)) {
        mask[p] = 1;
      }
    }

    var visited = new Uint8Array(total);
    var bestComp = null;
    var bestCount = 0;
    var queue = new Int32Array(total);
    var step = 2;
    for (var sy = by; sy < h - by; sy += step) {
      for (var sx = bx; sx < w - bx; sx += step) {
        var startIdx = sy * w + sx;
        if (!mask[startIdx] || visited[startIdx]) continue;
        var head = 0, tail = 0;
        queue[tail++] = startIdx;
        visited[startIdx] = 1;
        var boundaryPts = [];
        var count = 0;
        while (head < tail) {
          var cur = queue[head++];
          count++;
          var cxp = cur % w;
          var cyp = (cur - cxp) / w;
          var isEdge = false;
          var nbs = [cur - 1, cur + 1, cur - w, cur + w];
          for (var nb = 0; nb < 4; nb++) {
            var ni = nbs[nb];
            var nx = ni % w;
            var ny = (ni - nx) / w;
            if (nx <= 0 || nx >= w - 1 || ny <= 0 || ny >= h - 1 || !mask[ni]) {
              isEdge = true;
            } else if (!visited[ni]) {
              visited[ni] = 1;
              queue[tail++] = ni;
            }
          }
          if (isEdge && (count % 2 === 0)) {
            boundaryPts.push({ x: cxp, y: cyp });
          }
        }
        if (count > bestCount) {
          bestCount = count;
          bestComp = boundaryPts;
        }
      }
    }

    if (bestComp && bestCount > total * 0.14 && bestCount < total * 0.96 && bestComp.length >= 16) {
      var hullA = convexHull(bestComp);
      var quadA = simplifyHullToQuad(hullA);
      if (quadA) {
        candidates.push(quadA);
      }
    }
  }

  var edgeThresh = Math.max(28, maxGrad * 0.22);
  var edgePts = [];
  for (var ey = by; ey < h - by; ey += 2) {
    for (var ex = bx; ex < w - bx; ex += 2) {
      if (grad[ey * w + ex] >= edgeThresh) {
        edgePts.push({ x: ex, y: ey });
      }
    }
  }
  if (edgePts.length >= 24) {
    var hullB = convexHull(edgePts);
    var quadB = simplifyHullToQuad(hullB);
    if (quadB) {
      candidates.push(quadB);
    }
  }

  function scoreQuad(q) {
    var area = quadArea(q);
    var areaRatio = area / total;
    if (areaRatio < 0.16 || areaRatio > 0.96) return -1;

    var wTop = Math.hypot(q[1].x - q[0].x, q[1].y - q[0].y);
    var wBot = Math.hypot(q[2].x - q[3].x, q[2].y - q[3].y);
    var hLeft = Math.hypot(q[3].x - q[0].x, q[3].y - q[0].y);
    var hRight = Math.hypot(q[2].x - q[1].x, q[2].y - q[1].y);
    var minSide = Math.min(wTop, wBot, hLeft, hRight);
    if (minSide < Math.min(w, h) * 0.22) return -1;

    var sideSupport = 0;
    var samples = 24;
    for (var s = 0; s < 4; s++) {
      var p0 = q[s];
      var p1 = q[(s + 1) % 4];
      var hits = 0;
      for (var t = 1; t < samples; t++) {
        var frac = t / samples;
        var sx = Math.round(p0.x + (p1.x - p0.x) * frac);
        var sy = Math.round(p0.y + (p1.y - p0.y) * frac);
        var bestLocal = 0;
        for (var dy = -2; dy <= 2; dy++) {
          for (var dx = -2; dx <= 2; dx++) {
            var nx = Math.max(0, Math.min(w - 1, sx + dx));
            var ny = Math.max(0, Math.min(h - 1, sy + dy));
            if (grad[ny * w + nx] > bestLocal) bestLocal = grad[ny * w + nx];
          }
        }
        if (bestLocal >= edgeThresh * 0.65) hits++;
      }
      sideSupport += hits / (samples - 1);
    }
    sideSupport /= 4;

    var symmetry = 1 - Math.abs(wTop - wBot) / Math.max(1, Math.max(wTop, wBot)) * 0.45
                     - Math.abs(hLeft - hRight) / Math.max(1, Math.max(hLeft, hRight)) * 0.45;
    return areaRatio * 0.55 + sideSupport * 0.35 + Math.max(0.2, symmetry) * 0.1;
  }

  var bestQuad = null;
  var bestScore = -1;
  for (var c = 0; c < candidates.length; c++) {
    var sc = scoreQuad(candidates[c]);
    if (sc > bestScore) {
      bestScore = sc;
      bestQuad = candidates[c];
    }
  }

  var normCorners;
  if (bestQuad) {
    normCorners = bestQuad.map(function (pt) {
      return {
        x: Math.max(0, Math.min(1, pt.x / w)),
        y: Math.max(0, Math.min(1, pt.y / h))
      };
    });
  } else {
    normCorners = [
      { x: 0.04, y: 0.04 },
      { x: 0.96, y: 0.04 },
      { x: 0.96, y: 0.96 },
      { x: 0.04, y: 0.96 }
    ];
  }

  var topAngle = Math.atan2(normCorners[1].y - normCorners[0].y, normCorners[1].x - normCorners[0].x) * 180 / Math.PI;
  var botAngle = Math.atan2(normCorners[2].y - normCorners[3].y, normCorners[2].x - normCorners[3].x) * 180 / Math.PI;
  var skewDeg = Math.round(((topAngle + botAngle) * 0.5) * 10) / 10;

  return {
    corners: normCorners,
    detected: Boolean(bestQuad),
    skewDeg: skewDeg
  };
}

// Perspective warp (bilinear interpolation) off the main thread
function warpPerspective(srcRgba, sw, sh, corners, outW, outH) {
  var pts = orderPoints(corners.map(function (c) {
    return {
      x: Math.max(0, Math.min(sw - 1, c.x * sw)),
      y: Math.max(0, Math.min(sh - 1, c.y * sh))
    };
  }));

  var dstPts = [
    { x: 0, y: 0 },
    { x: outW - 1, y: 0 },
    { x: outW - 1, y: outH - 1 },
    { x: 0, y: outH - 1 }
  ];

  var A = [];
  var b = [];
  for (var i = 0; i < 4; i++) {
    var dx = dstPts[i].x;
    var dy = dstPts[i].y;
    var sx = pts[i].x;
    var sy = pts[i].y;
    A.push([dx, dy, 1, 0, 0, 0, -dx * sx, -dy * sx]);
    b.push(sx);
    A.push([0, 0, 0, dx, dy, 1, -dx * sy, -dy * sy]);
    b.push(sy);
  }

  var h = solveLinear8(A, b);
  var out = new Uint8ClampedArray(outW * outH * 4);
  if (!h) {
    return out;
  }

  var h0 = h[0], h1 = h[1], h2 = h[2], h3 = h[3], h4 = h[4], h5 = h[5], h6 = h[6], h7 = h[7];
  var maxX = sw - 2;
  var maxY = sh - 2;

  for (var y = 0; y < outH; y++) {
    var rowBase = y * outW * 4;
    for (var x = 0; x < outW; x++) {
      var denom = h6 * x + h7 * y + 1;
      var ux = (h0 * x + h1 * y + h2) / denom;
      var uy = (h3 * x + h4 * y + h5) / denom;

      var x0 = ux < 0 ? 0 : ux > maxX ? maxX : (ux | 0);
      var y0 = uy < 0 ? 0 : uy > maxY ? maxY : (uy | 0);
      var fx = ux - x0; if (fx < 0) fx = 0; else if (fx > 1) fx = 1;
      var fy = uy - y0; if (fy < 0) fy = 0; else if (fy > 1) fy = 1;

      var idx00 = (y0 * sw + x0) * 4;
      var idx10 = idx00 + 4;
      var idx01 = idx00 + sw * 4;
      var idx11 = idx01 + 4;

      var w00 = (1 - fx) * (1 - fy);
      var w10 = fx * (1 - fy);
      var w01 = (1 - fx) * fy;
      var w11 = fx * fy;

      var oi = rowBase + x * 4;
      out[oi]     = srcRgba[idx00]     * w00 + srcRgba[idx10]     * w10 + srcRgba[idx01]     * w01 + srcRgba[idx11]     * w11;
      out[oi + 1] = srcRgba[idx00 + 1] * w00 + srcRgba[idx10 + 1] * w10 + srcRgba[idx01 + 1] * w01 + srcRgba[idx11 + 1] * w11;
      out[oi + 2] = srcRgba[idx00 + 2] * w00 + srcRgba[idx10 + 2] * w10 + srcRgba[idx01 + 2] * w01 + srcRgba[idx11 + 2] * w11;
      out[oi + 3] = 255;
    }
  }
  return out;
}

/* --------------------------------------------------------------------------
   Studio Flatbed RGB Paper Illumination Estimator
   Estimates local paper color (R, G, B) under shadows, folds, and warm/cool
   room lighting so paper becomes pure snow-white (#FFFFFF) while preserving
   exact blue/red/green pen ink, official stamps, and crisp dark printed text.
   -------------------------------------------------------------------------- */
function morphDilateAndSmoothChannel(small, bw, bh, rad, blurRad) {
  var hMax = new Float32Array(bw * bh);
  var vMax = new Float32Array(bw * bh);
  var hBlur = new Float32Array(bw * bh);
  var out = new Float32Array(bw * bh);

  // Horizontal max (dilation removes thin dark text & lines)
  for (var y = 0; y < bh; y++) {
    var row = y * bw;
    for (var x = 0; x < bw; x++) {
      var m = 0;
      var xStart = x - rad < 0 ? 0 : x - rad;
      var xEnd = x + rad >= bw ? bw - 1 : x + rad;
      for (var k = xStart; k <= xEnd; k++) {
        var v = small[row + k];
        if (v > m) m = v;
      }
      hMax[row + x] = m;
    }
  }
  // Vertical max
  for (var y2 = 0; y2 < bh; y2++) {
    var yStart = y2 - rad < 0 ? 0 : y2 - rad;
    var yEnd = y2 + rad >= bh ? bh - 1 : y2 + rad;
    for (var x2 = 0; x2 < bw; x2++) {
      var m2 = 0;
      for (var k2 = yStart; k2 <= yEnd; k2++) {
        var v2 = hMax[k2 * bw + x2];
        if (v2 > m2) m2 = v2;
      }
      vMax[y2 * bw + x2] = m2;
    }
  }
  // Separable smooth box blur (prevents halos near dark stamps/photos)
  for (var y3 = 0; y3 < bh; y3++) {
    var r3 = y3 * bw;
    for (var x3 = 0; x3 < bw; x3++) {
      var s = 0, c = 0;
      var xs = x3 - blurRad < 0 ? 0 : x3 - blurRad;
      var xe = x3 + blurRad >= bw ? bw - 1 : x3 + blurRad;
      for (var kx = xs; kx <= xe; kx++) {
        s += vMax[r3 + kx];
        c++;
      }
      hBlur[r3 + x3] = s / c;
    }
  }
  for (var y4 = 0; y4 < bh; y4++) {
    var ys = y4 - blurRad < 0 ? 0 : y4 - blurRad;
    var ye = y4 + blurRad >= bh ? bh - 1 : y4 + blurRad;
    for (var x4 = 0; x4 < bw; x4++) {
      var s2 = 0, c2 = 0;
      for (var ky = ys; ky <= ye; ky++) {
        s2 += hBlur[ky * bw + x4];
        c2++;
      }
      out[y4 * bw + x4] = s2 / c2;
    }
  }
  return out;
}

function estimatePaperBackgroundRGB(rgba, w, h) {
  var scale = Math.min(1, 96 / Math.max(w, h));
  var bw = Math.max(16, Math.round(w * scale));
  var bh = Math.max(16, Math.round(h * scale));
  var total = bw * bh;
  var sR = new Float32Array(total);
  var sG = new Float32Array(total);
  var sB = new Float32Array(total);

  // Sample 2x2 neighborhood max per grid cell to avoid landing on thin ink strokes
  for (var sy = 0; sy < bh; sy++) {
    var oy0 = Math.min(h - 1, Math.floor(sy / scale));
    var oy1 = Math.min(h - 1, oy0 + 1);
    for (var sx = 0; sx < bw; sx++) {
      var ox0 = Math.min(w - 1, Math.floor(sx / scale));
      var ox1 = Math.min(w - 1, ox0 + 1);
      var o00 = (oy0 * w + ox0) * 4;
      var o10 = (oy0 * w + ox1) * 4;
      var o01 = (oy1 * w + ox0) * 4;
      var o11 = (oy1 * w + ox1) * 4;
      var idx = sy * bw + sx;
      sR[idx] = Math.max(rgba[o00], rgba[o10], rgba[o01], rgba[o11]);
      sG[idx] = Math.max(rgba[o00 + 1], rgba[o10 + 1], rgba[o01 + 1], rgba[o11 + 1]);
      sB[idx] = Math.max(rgba[o00 + 2], rgba[o10 + 2], rgba[o01 + 2], rgba[o11 + 2]);
    }
  }

  return {
    r: morphDilateAndSmoothChannel(sR, bw, bh, 4, 3),
    g: morphDilateAndSmoothChannel(sG, bw, bh, 4, 3),
    b: morphDilateAndSmoothChannel(sB, bw, bh, 4, 3),
    bw: bw,
    bh: bh
  };
}

function sampleBgChannel(arr, bw, bh, x, y, w, h) {
  var fx = (x / Math.max(1, w - 1)) * (bw - 1);
  var fy = (y / Math.max(1, h - 1)) * (bh - 1);
  var x0 = fx | 0;
  var y0 = fy | 0;
  var x1 = x0 + 1 < bw ? x0 + 1 : bw - 1;
  var y1 = y0 + 1 < bh ? y0 + 1 : bh - 1;
  var tx = fx - x0;
  var ty = fy - y0;
  var row0 = y0 * bw;
  var row1 = y1 * bw;
  var top = arr[row0 + x0] + (arr[row0 + x1] - arr[row0 + x0]) * tx;
  var bot = arr[row1 + x0] + (arr[row1 + x1] - arr[row1 + x0]) * tx;
  return top + (bot - top) * ty;
}

// Studio-Grade Document Colour & Flatbed White-Paper Processor
function enhanceRgba(rgba, w, h, filterMode, bright, contr, sharp) {
  var out = new Uint8ClampedArray(rgba);
  if (filterMode === 'original' && !bright && !contr && !sharp) {
    return out;
  }

  var needsBg = filterMode !== 'original';
  var bg = needsBg ? estimatePaperBackgroundRGB(out, w, h) : null;
  var contrastFactor = (259 * (contr * 2.1 + 255)) / (255 * (259 - contr * 2.1));
  var brightOffset = bright * 1.5;

  var isVivid = filterMode === 'vivid' || filterMode === 'autopro' || filterMode === 'whiteboard';
  var isMagic = filterMode === 'magic' || isVivid;
  var whiteCut = isVivid ? 0.84 : 0.87;
  var whiteSoft = isVivid ? 0.70 : 0.74;
  var inkGamma = isVivid ? 1.38 : 1.28;
  var satBoost = isVivid ? 1.60 : 1.38;

  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      var i = (y * w + x) * 4;
      var r = out[i];
      var g = out[i + 1];
      var b = out[i + 2];

      if (isMagic) {
        // 1. Per-channel local illumination division -> removes shadows, creases & yellow/gray cast
        var bgR = Math.max(46, sampleBgChannel(bg.r, bg.bw, bg.bh, x, y, w, h));
        var bgG = Math.max(46, sampleBgChannel(bg.g, bg.bw, bg.bh, x, y, w, h));
        var bgB = Math.max(46, sampleBgChannel(bg.b, bg.bw, bg.bh, x, y, w, h));

        var rr = r / bgR; if (rr > 1.0) rr = 1.0;
        var gg = g / bgG; if (gg > 1.0) gg = 1.0;
        var bb = b / bgB; if (bb > 1.0) bb = 1.0;

        var maxC = rr > gg ? (rr > bb ? rr : bb) : (gg > bb ? gg : bb);
        var minC = rr < gg ? (rr < bb ? rr : bb) : (gg < bb ? gg : bb);
        var chroma = maxC - minC;
        var lum = rr * 0.299 + gg * 0.587 + bb * 0.114;

        // 2. Crisp flatbed white-paper floor (only snaps neutral light paper; NEVER erases blue/red/green ink!)
        if (lum >= whiteCut && chroma < 0.13) {
          r = 255; g = 255; b = 255;
        } else {
          // Smooth anti-aliased paper whitening near edges & creases
          var whitePull = 0;
          if (lum > whiteSoft && chroma < 0.15) {
            var t = (lum - whiteSoft) / (whiteCut - whiteSoft);
            if (t > 1) t = 1;
            // Smoothstep curve for silk-smooth text anti-aliasing
            var smoothT = t * t * (3 - 2 * t);
            var chromaAtten = 1 - Math.min(1, chroma / 0.15);
            whitePull = smoothT * chromaAtten;
          }

          // 3. Rich ink darkening & black-point stretch (turns faint gray pen/Xerox into crisp dark ink)
          // Preserve color ratios via luminance-preserving gamma + subtle black stretch
          var cr = Math.pow(rr, inkGamma);
          var cg = Math.pow(gg, inkGamma);
          var cb = Math.pow(bb, inkGamma);

          // Gentle black-point stretch (0.04 -> 0.0, 0.94 -> 1.0) for laser-print clarity
          cr = (cr - 0.035) / 0.915; if (cr < 0) cr = 0; else if (cr > 1) cr = 1;
          cg = (cg - 0.035) / 0.915; if (cg < 0) cg = 0; else if (cg > 1) cg = 1;
          cb = (cb - 0.035) / 0.915; if (cb < 0) cb = 0; else if (cb > 1) cb = 1;

          // 4. Selective colour vibrancy boost ONLY for real colored ink/stamps (keeps black text pure black)
          if (chroma > 0.055) {
            var avg = (cr + cg + cb) / 3;
            var boost = 1 + (satBoost - 1) * Math.min(1, (chroma - 0.055) / 0.16);
            cr = avg + (cr - avg) * boost;
            cg = avg + (cg - avg) * boost;
            cb = avg + (cb - avg) * boost;
            if (cr < 0) cr = 0; else if (cr > 1) cr = 1;
            if (cg < 0) cg = 0; else if (cg > 1) cg = 1;
            if (cb < 0) cb = 0; else if (cb > 1) cb = 1;
          }

          // Blend with smooth white-paper lift
          if (whitePull > 0) {
            cr = cr + (1 - cr) * whitePull;
            cg = cg + (1 - cg) * whitePull;
            cb = cb + (1 - cb) * whitePull;
          }

          r = cr * 255;
          g = cg * 255;
          b = cb * 255;
        }
      } else if (filterMode === 'gray') {
        var gBgR = Math.max(44, sampleBgChannel(bg.r, bg.bw, bg.bh, x, y, w, h));
        var gBgG = Math.max(44, sampleBgChannel(bg.g, bg.bw, bg.bh, x, y, w, h));
        var gBgB = Math.max(44, sampleBgChannel(bg.b, bg.bw, bg.bh, x, y, w, h));
        var gLum = r * 0.299 + g * 0.587 + b * 0.114;
        var gBg = gBgR * 0.299 + gBgG * 0.587 + gBgB * 0.114;
        var gr = Math.min(1, gLum / Math.max(44, gBg));
        var gv;
        if (gr >= 0.87) gv = 255;
        else {
          var gc = Math.pow(gr, 1.32);
          gc = (gc - 0.04) / 0.88;
          if (gc < 0) gc = 0; else if (gc > 1) gc = 1;
          gv = gc * 255;
        }
        r = g = b = gv;
      } else if (filterMode === 'bw') {
        var bwBgR = Math.max(40, sampleBgChannel(bg.r, bg.bw, bg.bh, x, y, w, h));
        var bwBgG = Math.max(40, sampleBgChannel(bg.g, bg.bw, bg.bh, x, y, w, h));
        var bwBgB = Math.max(40, sampleBgChannel(bg.b, bg.bw, bg.bh, x, y, w, h));
        var bwLum = r * 0.299 + g * 0.587 + b * 0.114;
        var bwBg = bwBgR * 0.299 + bwBgG * 0.587 + bwBgB * 0.114;
        var ratio = bwLum / Math.max(40, bwBg);
        var v;
        if (ratio >= 0.83) v = 255;
        else if (ratio <= 0.58) v = 10;
        else {
          var bt = (ratio - 0.58) / 0.25;
          v = (bt * bt * (3 - 2 * bt)) * 245 + 10;
        }
        r = g = b = v;
      }

      if (bright !== 0 || contr !== 0) {
        r = contrastFactor * (r + brightOffset - 128) + 128;
        g = contrastFactor * (g + brightOffset - 128) + 128;
        b = contrastFactor * (b + brightOffset - 128) + 128;
      }

      out[i]     = r < 0 ? 0 : r > 255 ? 255 : r;
      out[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      out[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
      out[i + 3] = 255;
    }
  }

  // Automatic crisp-text unsharp mask for Magic / Vibrant / Gray + user slider sharpness
  var effectiveSharp = sharp > 0 ? sharp : (isVivid ? 48 : isMagic ? 34 : filterMode === 'gray' ? 28 : 0);
  if (effectiveSharp > 0) {
    var amt = (effectiveSharp / 100) * 0.65;
    var src = new Uint8ClampedArray(out);
    var stride = w * 4;
    for (var sy = 1; sy < h - 1; sy++) {
      var rowOff = sy * stride;
      for (var sx = 1; sx < w - 1; sx++) {
        var idx = rowOff + sx * 4;
        // Skip pure white paper pixels for speed & zero noise
        if (src[idx] >= 253 && src[idx + 1] >= 253 && src[idx + 2] >= 253) continue;
        var top = idx - stride;
        var bot = idx + stride;
        for (var ch = 0; ch < 3; ch++) {
          var center = src[idx + ch];
          var blurVal = (src[top + ch] + src[bot + ch] + src[idx - 4 + ch] + src[idx + 4 + ch]) * 0.25;
          var sharpened = center + (center - blurVal) * amt;
          out[idx + ch] = sharpened < 0 ? 0 : sharpened > 255 ? 255 : sharpened;
        }
      }
    }
  }

  return out;
}

self.onmessage = function (e) {
  var msg = e.data || {};
  var id = msg.id;
  var cmd = msg.cmd || msg.type;
  var p = msg.payload || msg;
  try {
    if (cmd === 'detectEdges') {
      var buf = p.rgba || p.buffer || msg.buffer;
      var w = p.width || msg.width;
      var h = p.height || msg.height;
      var rgba = new Uint8ClampedArray(buf);
      var res = detectDocumentQuad(rgba, w, h);
      self.postMessage({ id: id, ok: true, result: res });
    } else if (cmd === 'warpAndEnhance') {
      var srcBuf = p.rgba || p.buffer || msg.buffer;
      var srcW = p.srcW || p.srcWidth || msg.srcWidth;
      var srcH = p.srcH || p.srcHeight || msg.srcHeight;
      var corners = p.corners || msg.corners;
      var skipWarp = Boolean(p.skipWarp || p.isFullPage || msg.skipWarp);
      var outW = p.outWidth || msg.outWidth || srcW;
      var outH = p.outHeight || msg.outHeight || srcH;
      if (!skipWarp && corners && corners.length === 4 && (!p.outWidth && !msg.outWidth)) {
        var ord = orderPoints(corners.map(function (c) {
          return { x: c.x * srcW, y: c.y * srcH };
        }));
        var wTop = Math.hypot(ord[1].x - ord[0].x, ord[1].y - ord[0].y);
        var wBot = Math.hypot(ord[2].x - ord[3].x, ord[2].y - ord[3].y);
        var hLeft = Math.hypot(ord[3].x - ord[0].x, ord[3].y - ord[0].y);
        var hRight = Math.hypot(ord[2].x - ord[1].x, ord[2].y - ord[1].y);
        var targetW = Math.max(64, Math.round(Math.max(wTop, wBot)));
        var targetH = Math.max(64, Math.round(Math.max(hLeft, hRight)));
        var maxDim = Math.max(800, Number(p.maxDim || msg.maxDim) || 2400);
        var longSide = Math.max(targetW, targetH);
        if (longSide > maxDim) {
          var scale = maxDim / longSide;
          targetW = Math.max(64, Math.round(targetW * scale));
          targetH = Math.max(64, Math.round(targetH * scale));
        }
        outW = targetW;
        outH = targetH;
      }
      var src = new Uint8ClampedArray(srcBuf);
      var warped = skipWarp
        ? src
        : warpPerspective(src, srcW, srcH, corners, outW, outH);
      var finalW = skipWarp ? srcW : outW;
      var finalH = skipWarp ? srcH : outH;
      var finalRgba = enhanceRgba(
        warped,
        finalW,
        finalH,
        p.filter || msg.filter || 'magic',
        Number(p.brightness != null ? p.brightness : msg.brightness) || 0,
        Number(p.contrast != null ? p.contrast : msg.contrast) || 0,
        Number(p.sharpness != null ? p.sharpness : msg.sharpness) || 0
      );
      self.postMessage(
        {
          id: id,
          ok: true,
          width: finalW,
          height: finalH,
          buffer: finalRgba.buffer,
          result: {
            width: finalW,
            height: finalH,
            rgba: finalRgba.buffer
          }
        },
        [finalRgba.buffer]
      );
    } else {
      self.postMessage({ id: id, ok: false, error: 'Unknown worker command: ' + cmd });
    }
  } catch (err) {
    self.postMessage({ id: id, ok: false, error: err && err.message ? err.message : String(err) });
  }
};
