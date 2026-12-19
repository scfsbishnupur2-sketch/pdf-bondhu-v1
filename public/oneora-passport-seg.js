(function (global) {
  "use strict";

  const VENDOR_BASE = "./vendor/mediapipe";
  const VISION_BUNDLE_URL = VENDOR_BASE + "/vision_bundle.mjs";
  const WASM_ROOT_URL = VENDOR_BASE + "/wasm";
  const SEGMENTER_MODEL_URL = VENDOR_BASE + "/models/selfie_segmenter.tflite";
  const FACE_MODEL_URL = VENDOR_BASE + "/models/blaze_face_short_range.tflite";

  const MAX_INFER_DIM = 1024;
  const MAX_FULLRES_DIM = 4096;
  const FG_MIN_RATIO = 0.12;
  const FG_MAX_RATIO = 0.75;
  const UNIFORM_MAX_RATIO = 0.95;

  let loaderPromise = null;
  let visionApi = null;
  let segmenterInstance = null;
  let faceDetectorInstance = null;

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp01((x - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  }

  function computeWorkSize(natW, natH, maxDim) {
    const safeW = Math.max(1, natW || 1);
    const safeH = Math.max(1, natH || 1);
    const scale = Math.min(1, maxDim / Math.max(safeW, safeH));
    return {
      w: Math.max(1, Math.round(safeW * scale)),
      h: Math.max(1, Math.round(safeH * scale)),
      scale
    };
  }

  let visionLoadPromise = null;
  let filesetPromise = null;
  let faceLoaderPromise = null;

  async function ensureVisionFileset() {
    if (filesetPromise) return filesetPromise;
    filesetPromise = (async () => {
      try {
        if (!visionLoadPromise) {
          const resolvedUrl = new URL(VISION_BUNDLE_URL, global.location.href).href;
          visionLoadPromise = import(resolvedUrl);
        }
        visionApi = await visionLoadPromise;
        const wasmUrl = new URL(WASM_ROOT_URL, global.location.href).href;
        return await visionApi.FilesetResolver.forVisionTasks(wasmUrl);
      } catch (err) {
        filesetPromise = null;
        throw err;
      }
    })();
    return filesetPromise;
  }

  async function ensureFaceDetector() {
    if (faceDetectorInstance) return faceDetectorInstance;
    if (faceLoaderPromise) return faceLoaderPromise;

    faceLoaderPromise = (async () => {
      try {
        const fileset = await ensureVisionFileset();
        const faceModelPath = new URL(FACE_MODEL_URL, global.location.href).href;
        faceDetectorInstance = await visionApi.FaceDetector.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: faceModelPath,
            delegate: "CPU"
          },
          runningMode: "IMAGE",
          minDetectionConfidence: 0.25
        });
        return faceDetectorInstance;
      } catch (err) {
        faceLoaderPromise = null;
        throw err;
      }
    })();

    return faceLoaderPromise;
  }

  async function ensureModels() {
    if (segmenterInstance && faceDetectorInstance) {
      return { segmenter: segmenterInstance, faceDetector: faceDetectorInstance };
    }
    if (loaderPromise) return loaderPromise;

    loaderPromise = (async () => {
      try {
        const fileset = await ensureVisionFileset();
        const segModelPath = new URL(SEGMENTER_MODEL_URL, global.location.href).href;

        const segPromise = segmenterInstance
          ? Promise.resolve(segmenterInstance)
          : visionApi.ImageSegmenter.createFromOptions(fileset, {
              baseOptions: {
                modelAssetPath: segModelPath,
                delegate: "CPU"
              },
              runningMode: "IMAGE",
              outputCategoryMask: false,
              outputConfidenceMasks: true
            });

        const [seg, fd] = await Promise.all([segPromise, ensureFaceDetector()]);
        segmenterInstance = seg;
        faceDetectorInstance = fd;
        return { segmenter: segmenterInstance, faceDetector: faceDetectorInstance };
      } catch (err) {
        loaderPromise = null;
        throw err;
      }
    })();

    return loaderPromise;
  }

  function createOpaqueMaskCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "rgba(255, 255, 255, 1)";
    ctx.fillRect(0, 0, w, h);
    return c;
  }

  function pickForegroundMask(result) {
    const masks = result && result.confidenceMasks ? result.confidenceMasks : [];
    if (!masks.length) return null;
    // selfie_segmenter.tflite exports 1 mask labeled "selfie" (index 0).
    // If a multiclass model were ever loaded with background at index 0, pick last/selfie.
    const idx = masks.length === 1 ? 0 : masks.length - 1;
    const m = masks[idx];
    const raw = m.getAsFloat32Array();
    return new Float32Array(raw);
  }

  function findLargestFace(detections, workW, workH) {
    if (!Array.isArray(detections) || !detections.length) return null;
    let best = null;
    let bestScore = -1;
    for (let i = 0; i < detections.length; i++) {
      const d = detections[i];
      const box = d && d.boundingBox;
      if (!box || box.width <= 0 || box.height <= 0) continue;
      const conf = d.categories && d.categories[0] ? Number(d.categories[0].score || 0) : 0.5;
      const areaFrac = (box.width * box.height) / (workW * workH);
      const metric = areaFrac * (0.5 + conf);
      if (metric > bestScore) {
        bestScore = metric;
        best = {
          originX: Math.max(0, box.originX),
          originY: Math.max(0, box.originY),
          width: Math.min(workW - Math.max(0, box.originX), box.width),
          height: Math.min(workH - Math.max(0, box.originY), box.height),
          score: conf
        };
      }
    }
    return best;
  }

  function detectFaceWithRetry(faceDetector, workCanvas, rawMask, workW, workH) {
    const res1 = faceDetector.detect(workCanvas);
    let face = findLargestFace(res1 && res1.detections, workW, workH);
    if (face) return face;

    // Retry on upper-central foreground ROI for small/distant portraits
    let minX = workW;
    let minY = workH;
    let maxX = 0;
    let maxY = 0;
    let fgCount = 0;
    for (let y = 0; y < workH; y += 2) {
      const row = y * workW;
      for (let x = 0; x < workW; x += 2) {
        if (rawMask[row + x] >= 0.45) {
          fgCount++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (fgCount < 25) return null;

    const padX = Math.round((maxX - minX) * 0.15);
    const padY = Math.round((maxY - minY) * 0.12);
    const rx = Math.max(0, minX - padX);
    const ry = Math.max(0, minY - padY);
    const rw = Math.min(workW - rx, (maxX - minX) + padX * 2);
    const rh = Math.min(workH - ry, Math.max(40, Math.round(((maxY - minY) + padY * 2) * 0.65)));
    if (rw < 40 || rh < 40) return null;

    const roiScale = Math.min(3, Math.max(1.5, 360 / Math.max(rw, rh)));
    const roiCanvas = document.createElement("canvas");
    roiCanvas.width = Math.max(64, Math.round(rw * roiScale));
    roiCanvas.height = Math.max(64, Math.round(rh * roiScale));
    const rCtx = roiCanvas.getContext("2d");
    rCtx.drawImage(workCanvas, rx, ry, rw, rh, 0, 0, roiCanvas.width, roiCanvas.height);

    const res2 = faceDetector.detect(roiCanvas);
    const roiFace = findLargestFace(res2 && res2.detections, roiCanvas.width, roiCanvas.height);
    if (!roiFace) return null;

    return {
      originX: rx + roiFace.originX / roiScale,
      originY: ry + roiFace.originY / roiScale,
      width: roiFace.width / roiScale,
      height: roiFace.height / roiScale,
      score: roiFace.score
    };
  }

  function validatePortraitMask(rawMask, workW, workH, faceBox) {
    const total = workW * workH;
    let fgCount = 0;
    for (let i = 0; i < total; i++) {
      if (rawMask[i] >= 0.5) fgCount++;
    }
    const fgRatio = fgCount / Math.max(1, total);
    if (fgRatio < FG_MIN_RATIO || fgRatio > FG_MAX_RATIO) {
      return {
        valid: false,
        reason: "coverage_out_of_range",
        fgRatio,
        faceDetected: Boolean(faceBox),
        faceCoverage: 0
      };
    }

    if (!faceBox || faceBox.width < 8 || faceBox.height < 8) {
      return {
        valid: false,
        reason: "no_face",
        fgRatio,
        faceDetected: false,
        faceCoverage: 0
      };
    }

    // Check inner 70% of detected face box contains solid foreground
    const cx0 = Math.max(0, Math.floor(faceBox.originX + faceBox.width * 0.15));
    const cx1 = Math.min(workW - 1, Math.ceil(faceBox.originX + faceBox.width * 0.85));
    const cy0 = Math.max(0, Math.floor(faceBox.originY + faceBox.height * 0.15));
    const cy1 = Math.min(workH - 1, Math.ceil(faceBox.originY + faceBox.height * 0.85));

    let samples = 0;
    let faceFg = 0;
    let confSum = 0;
    for (let y = cy0; y <= cy1; y++) {
      const row = y * workW;
      for (let x = cx0; x <= cx1; x++) {
        const c = rawMask[row + x];
        confSum += c;
        if (c >= 0.5) faceFg++;
        samples++;
      }
    }
    const faceCoverage = samples > 0 ? faceFg / samples : 0;
    const faceMeanConf = samples > 0 ? confSum / samples : 0;

    if (faceCoverage < 0.4 || faceMeanConf < 0.45) {
      return {
        valid: false,
        reason: "face_not_in_foreground",
        fgRatio,
        faceDetected: true,
        faceCoverage
      };
    }

    return {
      valid: true,
      reason: "ok",
      fgRatio,
      faceDetected: true,
      faceCoverage
    };
  }

  function refineAlphaMask(rawMask, workRgbData, workW, workH) {
    const total = workW * workH;
    const alpha = new Float32Array(total);

    // 1. Clean soft-S-curve matte suppressing tiny <0.08 background ghosts
    for (let i = 0; i < total; i++) {
      const v = rawMask[i];
      if (v <= 0.08) alpha[i] = 0;
      else if (v >= 0.92) alpha[i] = 1;
      else alpha[i] = smoothstep(0.08, 0.92, v);
    }

    // 2. Despeckle isolated 1px islands / pinholes via 3x3 binary majority check
    const cleaned = new Float32Array(alpha);
    for (let y = 1; y < workH - 1; y++) {
      const row = y * workW;
      for (let x = 1; x < workW - 1; x++) {
        const idx = row + x;
        const a = alpha[idx];
        if (a > 0.15 && a < 0.85) continue;
        let fgNeighbors = 0;
        if (alpha[idx - workW - 1] >= 0.5) fgNeighbors++;
        if (alpha[idx - workW] >= 0.5) fgNeighbors++;
        if (alpha[idx - workW + 1] >= 0.5) fgNeighbors++;
        if (alpha[idx - 1] >= 0.5) fgNeighbors++;
        if (alpha[idx + 1] >= 0.5) fgNeighbors++;
        if (alpha[idx + workW - 1] >= 0.5) fgNeighbors++;
        if (alpha[idx + workW] >= 0.5) fgNeighbors++;
        if (alpha[idx + workW + 1] >= 0.5) fgNeighbors++;

        if (a >= 0.85 && fgNeighbors <= 1) cleaned[idx] = 0;
        else if (a <= 0.15 && fgNeighbors >= 7) cleaned[idx] = 1;
      }
    }

    // 3. Edge-aware color-guided refinement on boundary band (0.04 < a < 0.96)
    const refined = new Float32Array(cleaned);
    const radius = 4;
    for (let y = radius; y < workH - radius; y++) {
      const row = y * workW;
      for (let x = radius; x < workW - radius; x++) {
        const idx = row + x;
        const a = cleaned[idx];
        if (a <= 0.04 || a >= 0.96) continue;

        let fgR = 0, fgG = 0, fgB = 0, fgW = 0;
        let bgR = 0, bgG = 0, bgB = 0, bgW = 0;

        for (let dy = -radius; dy <= radius; dy += 2) {
          const nRow = (y + dy) * workW;
          for (let dx = -radius; dx <= radius; dx += 2) {
            const nIdx = nRow + (x + dx);
            const na = cleaned[nIdx];
            const p = nIdx * 4;
            if (na >= 0.85) {
              fgR += workRgbData[p];
              fgG += workRgbData[p + 1];
              fgB += workRgbData[p + 2];
              fgW++;
            } else if (na <= 0.15) {
              bgR += workRgbData[p];
              bgG += workRgbData[p + 1];
              bgB += workRgbData[p + 2];
              bgW++;
            }
          }
        }

        if (fgW >= 2 && bgW >= 2) {
          fgR /= fgW; fgG /= fgW; fgB /= fgW;
          bgR /= bgW; bgG /= bgW; bgB /= bgW;

          const p = idx * 4;
          const r = workRgbData[p];
          const g = workRgbData[p + 1];
          const b = workRgbData[p + 2];

          const dFg = (r - fgR) * (r - fgR) + (g - fgG) * (g - fgG) + (b - fgB) * (b - fgB);
          const dBg = (r - bgR) * (r - bgR) + (g - bgG) * (g - bgG) + (b - bgB) * (b - bgB);
          const dSep = (fgR - bgR) * (fgR - bgR) + (fgG - bgG) * (fgG - bgG) + (fgB - bgB) * (fgB - bgB);

          if (dSep > 450) {
            const colorAlpha = dBg / Math.max(1, dFg + dBg);
            refined[idx] = clamp01(a * 0.65 + colorAlpha * 0.35);
          }
        }
      }
    }

    return refined;
  }

  function alphaArrayToCanvas(alphaArr, w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    const img = ctx.createImageData(w, h);
    const out = img.data;
    for (let i = 0; i < alphaArr.length; i++) {
      const p = i * 4;
      out[p] = 255;
      out[p + 1] = 255;
      out[p + 2] = 255;
      out[p + 3] = Math.max(0, Math.min(255, Math.round(alphaArr[i] * 255)));
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  async function segmentPortrait(sourceImg) {
    const natW = sourceImg.naturalWidth || sourceImg.width;
    const natH = sourceImg.naturalHeight || sourceImg.height;
    const { w: workW, h: workH } = computeWorkSize(natW, natH, MAX_INFER_DIM);

    const workCanvas = document.createElement("canvas");
    workCanvas.width = workW;
    workCanvas.height = workH;
    const workCtx = workCanvas.getContext("2d", { willReadFrequently: true });
    workCtx.imageSmoothingEnabled = true;
    workCtx.imageSmoothingQuality = "high";
    workCtx.drawImage(sourceImg, 0, 0, workW, workH);
    const workRgb = workCtx.getImageData(0, 0, workW, workH).data;

    const { segmenter, faceDetector } = await ensureModels();

    let rawMask = null;
    segmenter.segment(workCanvas, (result) => {
      rawMask = pickForegroundMask(result);
    });
    if (!rawMask || rawMask.length !== workW * workH) {
      return {
        ok: false,
        reason: "no_mask",
        fgRatio: 0,
        faceDetected: false,
        faceBox: null,
        workCanvas,
        maskCanvas: createOpaqueMaskCanvas(workW, workH),
        workW,
        workH
      };
    }

    const faceBox = detectFaceWithRetry(faceDetector, workCanvas, rawMask, workW, workH);
    const validation = validatePortraitMask(rawMask, workW, workH, faceBox);

    if (!validation.valid) {
      return {
        ok: false,
        reason: validation.reason,
        fgRatio: validation.fgRatio,
        faceDetected: validation.faceDetected,
        faceCoverage: validation.faceCoverage,
        faceBox,
        workCanvas,
        maskCanvas: createOpaqueMaskCanvas(workW, workH),
        workW,
        workH
      };
    }

    const refinedAlpha = refineAlphaMask(rawMask, workRgb, workW, workH);
    const maskCanvas = alphaArrayToCanvas(refinedAlpha, workW, workH);

    return {
      ok: true,
      reason: "ok",
      fgRatio: validation.fgRatio,
      faceDetected: true,
      faceCoverage: validation.faceCoverage,
      faceBox,
      workCanvas,
      maskCanvas,
      workW,
      workH
    };
  }

  function supportsCanvasFilter() {
    try {
      const c = document.createElement("canvas");
      const ctx = c.getContext("2d");
      return typeof ctx.filter === "string";
    } catch (e) {
      return false;
    }
  }

  function createFeatheredFullMask(workMaskCanvas, fullW, fullH, featherPx) {
    const pad = 6;
    const padded = document.createElement("canvas");
    padded.width = fullW + pad * 2;
    padded.height = fullH + pad * 2;
    const pCtx = padded.getContext("2d", { willReadFrequently: true });
    pCtx.imageSmoothingEnabled = true;
    pCtx.imageSmoothingQuality = "high";

    // Draw center + clamp 1px borders outward into pad so edge blur never leaks transparency into frame borders
    pCtx.drawImage(workMaskCanvas, pad, pad, fullW, fullH);
    pCtx.drawImage(padded, pad, pad, fullW, 1, pad, 0, fullW, pad);
    pCtx.drawImage(padded, pad, pad + fullH - 1, fullW, 1, pad, pad + fullH, fullW, pad);
    pCtx.drawImage(padded, pad, 0, 1, padded.height, 0, 0, pad, padded.height);
    pCtx.drawImage(padded, pad + fullW - 1, 0, 1, padded.height, pad + fullW, 0, pad, padded.height);

    const out = document.createElement("canvas");
    out.width = fullW;
    out.height = fullH;
    const oCtx = out.getContext("2d", { willReadFrequently: true });
    oCtx.imageSmoothingEnabled = true;
    oCtx.imageSmoothingQuality = "high";

    const fPx = Math.max(1, Math.min(2, Number(featherPx) || 1.5));
    if (supportsCanvasFilter()) {
      oCtx.filter = `blur(${fPx.toFixed(1)}px)`;
      oCtx.drawImage(padded, pad, pad, fullW, fullH, 0, 0, fullW, fullH);
      oCtx.filter = "none";
    } else {
      // Pure JS separable [0.25, 0.5, 0.25] alpha feather fallback
      oCtx.drawImage(padded, pad, pad, fullW, fullH, 0, 0, fullW, fullH);
      const id = oCtx.getImageData(0, 0, fullW, fullH);
      const d = id.data;
      const tmp = new Uint8ClampedArray(fullW * fullH);
      for (let y = 0; y < fullH; y++) {
        const r = y * fullW;
        for (let x = 0; x < fullW; x++) {
          const x0 = x > 0 ? x - 1 : 0;
          const x2 = x < fullW - 1 ? x + 1 : fullW - 1;
          tmp[r + x] = (d[(r + x0) * 4 + 3] + d[(r + x) * 4 + 3] * 2 + d[(r + x2) * 4 + 3]) >> 2;
        }
      }
      for (let y = 0; y < fullH; y++) {
        const y0 = y > 0 ? y - 1 : 0;
        const y2 = y < fullH - 1 ? y + 1 : fullH - 1;
        for (let x = 0; x < fullW; x++) {
          const val = (tmp[y0 * fullW + x] + tmp[y * fullW + x] * 2 + tmp[y2 * fullW + x]) >> 2;
          d[(y * fullW + x) * 4 + 3] = val;
        }
      }
      oCtx.putImageData(id, 0, 0);
    }
    return out;
  }

  function measureUniformColorRatio(canvas) {
    const w = canvas.width;
    const h = canvas.height;
    if (w < 4 || h < 4) return 1;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const cols = Math.min(w, 120);
    const rows = Math.min(h, 150);
    const stepX = Math.max(1, Math.floor(w / cols));
    const stepY = Math.max(1, Math.floor(h / rows));

    // Downsample read via drawImage onto small inspection grid for O(1) instant speed on 4K images
    const probeW = Math.min(w, 160);
    const probeH = Math.min(h, 200);
    const probe = document.createElement("canvas");
    probe.width = probeW;
    probe.height = probeH;
    const pCtx = probe.getContext("2d", { willReadFrequently: true });
    pCtx.drawImage(canvas, 0, 0, probeW, probeH);
    const data = pCtx.getImageData(0, 0, probeW, probeH).data;
    const total = probeW * probeH;

    // Histogram quantized into 16-value bins to locate mode color
    const bins = new Map();
    let bestKey = 0;
    let bestCount = 0;
    for (let i = 0; i < total; i++) {
      const p = i * 4;
      const key = ((data[p] >> 4) << 8) | ((data[p + 1] >> 4) << 4) | (data[p + 2] >> 4);
      const cnt = (bins.get(key) || 0) + 1;
      bins.set(key, cnt);
      if (cnt > bestCount) {
        bestCount = cnt;
        bestKey = key;
      }
    }

    // Refine exact mode center RGB inside winning bin
    let sumR = 0, sumG = 0, sumB = 0, sumN = 0;
    for (let i = 0; i < total; i++) {
      const p = i * 4;
      const key = ((data[p] >> 4) << 8) | ((data[p + 1] >> 4) << 4) | (data[p + 2] >> 4);
      if (key === bestKey) {
        sumR += data[p];
        sumG += data[p + 1];
        sumB += data[p + 2];
        sumN++;
      }
    }
    const mr = sumR / Math.max(1, sumN);
    const mg = sumG / Math.max(1, sumN);
    const mb = sumB / Math.max(1, sumN);

    let sameCount = 0;
    for (let i = 0; i < total; i++) {
      const p = i * 4;
      const dr = data[p] - mr;
      const dg = data[p + 1] - mg;
      const db = data[p + 2] - mb;
      if (dr * dr + dg * dg + db * db <= 225) {
        sameCount++;
      }
    }
    void stepX;
    void stepY;
    return sameCount / Math.max(1, total);
  }

  function compositeFullResolution(sourceImg, maskCanvas, bgHex, opts) {
    const featherPx = (opts && opts.featherPx) || 1.5;
    const natW = sourceImg.naturalWidth || sourceImg.width;
    const natH = sourceImg.naturalHeight || sourceImg.height;
    const { w: fullW, h: fullH } = computeWorkSize(natW, natH, MAX_FULLRES_DIM);

    const fullMask = createFeatheredFullMask(maskCanvas, fullW, fullH, featherPx);

    const fgCanvas = document.createElement("canvas");
    fgCanvas.width = fullW;
    fgCanvas.height = fullH;
    const fgCtx = fgCanvas.getContext("2d");
    fgCtx.imageSmoothingEnabled = true;
    fgCtx.imageSmoothingQuality = "high";
    fgCtx.drawImage(sourceImg, 0, 0, fullW, fullH);
    fgCtx.globalCompositeOperation = "destination-in";
    fgCtx.drawImage(fullMask, 0, 0, fullW, fullH);
    fgCtx.globalCompositeOperation = "source-over";

    const outCanvas = document.createElement("canvas");
    outCanvas.width = fullW;
    outCanvas.height = fullH;
    const outCtx = outCanvas.getContext("2d");
    outCtx.fillStyle = bgHex || "#ffffff";
    outCtx.fillRect(0, 0, fullW, fullH);
    outCtx.drawImage(fgCanvas, 0, 0, fullW, fullH);

    const uniformRatio = measureUniformColorRatio(outCanvas);
    if (uniformRatio > UNIFORM_MAX_RATIO) {
      return {
        ok: false,
        rejectedUniform: true,
        uniformRatio,
        canvas: null,
        fullW,
        fullH
      };
    }

    return {
      ok: true,
      rejectedUniform: false,
      uniformRatio,
      canvas: outCanvas,
      fullW,
      fullH
    };
  }

  function applyBrushStroke(maskCanvas, cx, cy, radiusPx, mode) {
    if (!maskCanvas) return;
    const ctx = maskCanvas.getContext("2d", { willReadFrequently: true });
    const r = Math.max(2, Number(radiusPx) || 18);
    ctx.save();
    const grad = ctx.createRadialGradient(cx, cy, r * 0.45, cx, cy, r);
    if (mode === "erase") {
      ctx.globalCompositeOperation = "destination-out";
      grad.addColorStop(0, "rgba(0,0,0,1)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
    } else {
      ctx.globalCompositeOperation = "source-over";
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  async function detectFaces(sourceEl) {
    try {
      const natW = sourceEl && (sourceEl.naturalWidth || sourceEl.width);
      const natH = sourceEl && (sourceEl.naturalHeight || sourceEl.height);
      if (!natW || !natH) {
        return { ok: false, faces: [], union: null, engine: "fallback" };
      }

      const workSize = computeWorkSize(natW, natH, 640);
      const workCanvas = document.createElement("canvas");
      workCanvas.width = Math.max(64, workSize.w);
      workCanvas.height = Math.max(64, workSize.h);
      const wCtx = workCanvas.getContext("2d");
      wCtx.imageSmoothingEnabled = true;
      wCtx.imageSmoothingQuality = "high";
      wCtx.drawImage(sourceEl, 0, 0, workCanvas.width, workCanvas.height);

      const fd = await ensureFaceDetector();
      let res = fd.detect(workCanvas);
      let dets = res && Array.isArray(res.detections) ? res.detections : [];

      // Retry upper-2/3 crop for distant portraits where small faces may fall below threshold
      let yOffset = 0;
      let scaleY = 1;
      if (!dets.length && workCanvas.height >= 240) {
        const subH = Math.round(workCanvas.height * 0.72);
        const subCanvas = document.createElement("canvas");
        subCanvas.width = Math.min(720, Math.round(workCanvas.width * 1.35));
        subCanvas.height = Math.round(subH * (subCanvas.width / workCanvas.width));
        const sCtx = subCanvas.getContext("2d");
        sCtx.drawImage(workCanvas, 0, 0, workCanvas.width, subH, 0, 0, subCanvas.width, subCanvas.height);
        const res2 = fd.detect(subCanvas);
        if (res2 && Array.isArray(res2.detections) && res2.detections.length) {
          dets = res2.detections;
          yOffset = 0;
          scaleY = subH / subCanvas.height;
          workCanvas.width = subCanvas.width;
          workCanvas.height = subCanvas.height;
        }
        subCanvas.width = 0;
        subCanvas.height = 0;
      }

      const faces = [];
      let minX = 1, minY = 1, maxX = 0, maxY = 0;
      const cw = Math.max(1, workSize.w);
      const ch = Math.max(1, workSize.h);

      for (let i = 0; i < dets.length; i++) {
        const d = dets[i];
        const b = d && d.boundingBox;
        if (!b || b.width <= 0 || b.height <= 0) continue;
        const fx = clamp01((b.originX * (scaleY === 1 ? 1 : scaleY)) / cw);
        const fy = clamp01(((b.originY * (scaleY === 1 ? 1 : scaleY)) + yOffset) / ch);
        const fw = clamp01((b.width * (scaleY === 1 ? 1 : scaleY)) / cw);
        const fh = clamp01((b.height * (scaleY === 1 ? 1 : scaleY)) / ch);
        if (fw < 0.02 || fh < 0.02) continue;
        const score = d.categories && d.categories[0] ? Number(d.categories[0].score || 0.5) : 0.5;
        faces.push({ x: fx, y: fy, w: fw, h: fh, score });
        if (fx < minX) minX = fx;
        if (fy < minY) minY = fy;
        if (fx + fw > maxX) maxX = fx + fw;
        if (fy + fh > maxY) maxY = fy + fh;
      }

      workCanvas.width = 0;
      workCanvas.height = 0;

      const union = faces.length
        ? { x: minX, y: minY, w: Math.max(0.01, maxX - minX), h: Math.max(0.01, maxY - minY) }
        : null;

      return { ok: true, faces, union, engine: "mediapipe" };
    } catch (err) {
      return { ok: false, faces: [], union: null, engine: "fallback", error: err && err.message ? err.message : "" };
    }
  }

  global.OneoraPassportSeg = {
    ensureModels,
    ensureFaceDetector,
    detectFaces,
    segmentPortrait,
    compositeFullResolution,
    createOpaqueMaskCanvas,
    applyBrushStroke,
    measureUniformColorRatio,
    FG_MIN_RATIO,
    FG_MAX_RATIO,
    UNIFORM_MAX_RATIO
  };
})(window);
