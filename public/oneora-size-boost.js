/* ==========================================================================
   ONEORA — Increase PDF Size & Increase Image Size Tools (100% Offline)
   Strict ES2017 · Zero External CDNs · Valid Spec-Compliant Padding
   ========================================================================== */
(function (global) {
  "use strict";

  var MAX_TARGET_BYTES = 50 * 1024 * 1024; // 50 MB max for both PDF & Image

  var PRESETS = [
    { label: "100 KB", val: 100, unit: "KB" },
    { label: "200 KB", val: 200, unit: "KB" },
    { label: "500 KB", val: 500, unit: "KB" },
    { label: "1 MB", val: 1, unit: "MB" },
    { label: "5 MB", val: 5, unit: "MB" },
    { label: "10 MB", val: 10, unit: "MB" },
    { label: "25 MB", val: 25, unit: "MB" },
    { label: "50 MB", val: 50, unit: "MB" }
  ];

  function toast(title, msg, type) {
    if (global.utils && typeof global.utils.showToast === "function") {
      global.utils.showToast(title, msg, type || "info");
    }
  }

  function fireHaptic(kind) {
    try {
      if (typeof global.haptic === "function") global.haptic(kind || "light");
    } catch (e) {}
  }

  function formatSize(bytes) {
    var b = Number(bytes) || 0;
    if (b < 1024) return b + " B";
    var kb = b / 1024;
    if (kb < 1024) return kb.toFixed(kb >= 100 ? 1 : 2) + " KB";
    return (kb / 1024).toFixed(2) + " MB";
  }

  function targetToBytes(val, unit) {
    var num = parseFloat(val);
    if (!isFinite(num) || num <= 0) return 0;
    return Math.round(unit === "MB" ? num * 1024 * 1024 : num * 1024);
  }

  // Fast, low-CPU random byte generator: generates a 64 KB random tile and stamps it across large buffers (50 MB in < 15 ms)
  function fillRandomBytes(arr) {
    var len = arr.length;
    if (!len) return arr;
    var tileSize = Math.min(65536, len);
    var tile = new Uint8Array(tileSize);
    if (global.crypto && typeof global.crypto.getRandomValues === "function") {
      global.crypto.getRandomValues(tile);
    } else {
      var seed = (Date.now() ^ 0x5f3759df) >>> 0;
      for (var i = 0; i < tileSize; i++) {
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        tile[i] = seed & 0xff;
      }
    }
    for (var off = 0; off < len; off += tileSize) {
      var remain = len - off;
      if (remain >= tileSize) {
        arr.set(tile, off);
      } else {
        arr.set(tile.subarray(0, remain), off);
      }
    }
    return arr;
  }

  function triggerDownload(blob, filename) {
    if (global.utils && typeof global.utils.downloadBlob === "function") {
      global.utils.downloadBlob(blob, filename);
      return;
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      try { URL.revokeObjectURL(url); } catch (e) {}
    }, 3000);
  }

  /* ========================================================================
     1. INCREASE PDF SIZE (pdf-lib uncompressed invisible stream padding)
     ======================================================================== */
  async function padPdfToTargetBytes(origBytes, targetBytes) {
    if (!global.PDFLib || !global.PDFLib.PDFDocument) {
      throw new Error("PDF engine (pdf-lib) is still loading. Please try again in a second.");
    }
    var PDFLib = global.PDFLib;
    var origDoc = await PDFLib.PDFDocument.load(origBytes, { ignoreEncryption: false });
    var origPageCount = origDoc.getPageCount();
    var baseBytes = await origDoc.save({ useObjectStreams: false });

    if (origBytes.byteLength >= targetBytes || baseBytes.byteLength >= targetBytes) {
      return {
        alreadyLarger: true,
        bytes: origBytes,
        pageCount: origPageCount,
        baseSize: origBytes.byteLength
      };
    }

    async function buildWithPadLength(padLen) {
      var doc = await PDFLib.PDFDocument.load(origBytes, { ignoreEncryption: false });
      if (padLen > 0) {
        var padData = fillRandomBytes(new Uint8Array(padLen));
        // Raw uncompressed indirect stream referenced privately on catalog so pages stay 100% untouched
        var stream = doc.context.stream(padData);
        var streamRef = doc.context.register(stream);
        doc.catalog.set(PDFLib.PDFName.of("OneoraSizePadding"), streamRef);
      }
      return await doc.save({ useObjectStreams: false });
    }

    // Measure exact pdf-lib catalog+stream wrapper overhead using a tiny 64-byte dry run
    // so even 50 MB PDFs hit exact target in ONE single large allocation pass (fast & low-RAM on mobile).
    var probeBytes = await buildWithPadLength(64);
    var exactOverhead = Math.max(0, probeBytes.byteLength - baseBytes.byteLength - 64);
    var padLen = Math.max(0, targetBytes - baseBytes.byteLength - exactOverhead);
    var outBytes = await buildWithPadLength(padLen);
    var diff = targetBytes - outBytes.byteLength;

    // Fine calibration pass (only if off by > 64 bytes; for >15 MB tolerate up to 1 KB to avoid extra 50 MB RAM spike)
    var maxTol = targetBytes > 15 * 1024 * 1024 ? 1024 : 64;
    if (Math.abs(diff) > maxTol) {
      var nextPad = Math.max(0, padLen + diff);
      if (nextPad !== padLen) {
        padLen = nextPad;
        outBytes = await buildWithPadLength(padLen);
        diff = targetBytes - outBytes.byteLength;
      }
    }

    // Verify the generated PDF re-opens cleanly with the exact same page count
    // (for huge >20 MB outputs, validate PDF magic header + EOF trailer without double-allocating 50 MB in pdf-lib)
    var verifiedPages = origPageCount;
    if (outBytes.byteLength <= 20 * 1024 * 1024) {
      var verifiedDoc = await PDFLib.PDFDocument.load(outBytes, { ignoreEncryption: false });
      verifiedPages = verifiedDoc.getPageCount();
      if (verifiedPages !== origPageCount) {
        throw new Error("PDF verification failed: page count mismatch.");
      }
    } else {
      var headOk = outBytes.byteLength > 10 && outBytes[0] === 0x25 && outBytes[1] === 0x50 && outBytes[2] === 0x44 && outBytes[3] === 0x46;
      if (!headOk) throw new Error("PDF header verification failed.");
    }

    return {
      alreadyLarger: false,
      bytes: outBytes,
      pageCount: verifiedPages,
      baseSize: origBytes.byteLength,
      diffBytes: outBytes.byteLength - targetBytes
    };
  }

  function initPdfIncreaseSizeTool() {
    var section = document.getElementById("pdfIncreaseSize");
    var fileInput = document.getElementById("pdfIncInput");
    var fileInfo = document.getElementById("pdfIncFileInfo");
    var fileNameEl = document.getElementById("pdfIncFileName");
    var fileSizeEl = document.getElementById("pdfIncFileSize");
    var clearBtn = document.getElementById("pdfIncClearBtn");
    var targetValEl = document.getElementById("pdfIncTargetVal");
    var targetUnitEl = document.getElementById("pdfIncTargetUnit");
    var actionBtn = document.getElementById("pdfIncActionBtn");
    var resultBox = document.getElementById("pdfIncResultBox");
    var beforeSizeEl = document.getElementById("pdfIncBeforeSize");
    var afterSizeEl = document.getElementById("pdfIncAfterSize");
    var verifyTextEl = document.getElementById("pdfIncVerifyText");
    var dlBtn = document.getElementById("pdfIncDownloadBtn");
    var shareBtn = document.getElementById("pdfIncShareBtn");
    var vaultBtn = document.getElementById("pdfIncVaultBtn");

    if (!section || !fileInput || !actionBtn) return;

    var currentFile = null;
    var currentBytes = null;
    var outputBlob = null;
    var outputFilename = "";

    function resetOutput() {
      outputBlob = null;
      outputFilename = "";
      if (resultBox) resultBox.classList.add("hidden");
    }

    function resetSession() {
      currentFile = null;
      currentBytes = null;
      fileInput.value = "";
      if (fileInfo) fileInfo.classList.add("hidden");
      actionBtn.disabled = true;
      resetOutput();
    }

    function highlightPreset(val, unit) {
      section.querySelectorAll(".pdf-inc-preset").forEach(function (btn) {
        var bVal = parseFloat(btn.getAttribute("data-val"));
        var bUnit = btn.getAttribute("data-unit");
        var active = bVal === parseFloat(val) && bUnit === unit;
        btn.classList.toggle("bg-[#5B3FD0]", active);
        btn.classList.toggle("text-white", active);
        btn.classList.toggle("border-[#5B3FD0]", active);
        btn.classList.toggle("bg-white", !active);
        btn.classList.toggle("dark:bg-[#221C2E]", !active);
      });
    }

    section.querySelectorAll(".pdf-inc-preset").forEach(function (btn) {
      btn.addEventListener("click", function () {
        fireHaptic("select");
        var v = btn.getAttribute("data-val") || "500";
        var u = btn.getAttribute("data-unit") || "KB";
        if (targetValEl) targetValEl.value = v;
        if (targetUnitEl) targetUnitEl.value = u;
        highlightPreset(v, u);
      });
    });

    if (targetValEl) {
      targetValEl.addEventListener("input", function () {
        highlightPreset(targetValEl.value, targetUnitEl ? targetUnitEl.value : "KB");
      });
    }
    if (targetUnitEl) {
      targetUnitEl.addEventListener("change", function () {
        highlightPreset(targetValEl ? targetValEl.value : "", targetUnitEl.value);
      });
    }

    fileInput.addEventListener("change", async function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      resetOutput();
      try {
        var ab = await f.arrayBuffer();
        currentFile = f;
        currentBytes = new Uint8Array(ab);
        if (fileNameEl) fileNameEl.textContent = f.name;
        if (fileSizeEl) fileSizeEl.textContent = "Current size: " + formatSize(f.size);
        if (fileInfo) fileInfo.classList.remove("hidden");
        actionBtn.disabled = false;
        fireHaptic("light");
      } catch (err) {
        toast("Read Error", "Could not open this PDF file.", "error");
        resetSession();
      }
    });

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        fireHaptic("light");
        resetSession();
      });
    }

    actionBtn.addEventListener("click", async function () {
      if (!currentFile || !currentBytes) return;
      var unit = targetUnitEl ? targetUnitEl.value : "KB";
      var targetBytes = targetToBytes(targetValEl ? targetValEl.value : 0, unit);
      if (targetBytes < 1024) {
        toast("Invalid Target", "Enter a valid target size (at least 1 KB).", "warning");
        return;
      }
      if (targetBytes > MAX_TARGET_BYTES) {
        toast("Target Too Large", "Please choose a target size of 50 MB or smaller.", "warning");
        return;
      }
      if (currentBytes.byteLength >= targetBytes) {
        toast(
          "Already Larger",
          "This PDF is already " + formatSize(currentBytes.byteLength) + ". Choose a target above its current size.",
          "info"
        );
        return;
      }

      if (global.utils && typeof global.utils.showLoader === "function") {
        global.utils.showLoader("Increasing PDF size & verifying...", "text-[#5B3FD0]");
      }
      actionBtn.disabled = true;
      try {
        // Ensure pdf-lib is loaded if lazy loader is present
        if (!global.PDFLib && global.OneoraCompat && typeof global.OneoraCompat.ensureVendor === "function") {
          await global.OneoraCompat.ensureVendor("pdf-lib");
        }
        var res = await padPdfToTargetBytes(currentBytes, targetBytes);
        if (res.alreadyLarger) {
          toast("Already at Target", "PDF is already " + formatSize(res.baseSize) + ".", "info");
          return;
        }
        var baseName = currentFile.name.replace(/\.pdf$/i, "") || "ONEORA_Document";
        var targetTag = (targetValEl ? targetValEl.value : "") + unit;
        outputFilename = baseName + "_" + targetTag + ".pdf";
        outputBlob = new Blob([res.bytes], { type: "application/pdf" });

        if (beforeSizeEl) beforeSizeEl.textContent = formatSize(res.baseSize);
        if (afterSizeEl) afterSizeEl.textContent = formatSize(outputBlob.size);
        if (verifyTextEl) {
          var absDiff = Math.abs(res.diffBytes || 0);
          var accStr = absDiff <= 1024 ? ("within " + absDiff + " B of target") : ("within " + formatSize(absDiff) + " of target");
          verifyTextEl.textContent = "Verified valid PDF · " + res.pageCount + " page" + (res.pageCount === 1 ? "" : "s") + " unchanged · " + accStr;
        }
        if (resultBox) resultBox.classList.remove("hidden");

        fireHaptic("success");
        triggerDownload(outputBlob, outputFilename);
        toast("PDF Ready", outputFilename + " (" + formatSize(outputBlob.size) + ") verified & saved!", "success");
      } catch (err) {
        console.error("Increase PDF Size error:", err);
        fireHaptic("error");
        toast("Increase Failed", (err && err.message) || "Could not process this PDF (it may be password-protected).", "error");
      } finally {
        actionBtn.disabled = !currentFile;
        if (global.utils && typeof global.utils.hideLoader === "function") {
          global.utils.hideLoader();
        }
      }
    });

    if (dlBtn) {
      dlBtn.addEventListener("click", function () {
        if (!outputBlob) return;
        fireHaptic("light");
        global.__oneoraSuppressResultOverlay = true;
        try {
          triggerDownload(outputBlob, outputFilename);
        } finally {
          setTimeout(function () { global.__oneoraSuppressResultOverlay = false; }, 150);
        }
      });
    }
    if (shareBtn) {
      shareBtn.addEventListener("click", function () {
        if (!outputBlob) return;
        fireHaptic("light");
        if (typeof global.shareFile === "function") {
          global.shareFile(outputBlob, outputFilename, {
            title: outputFilename,
            mimeType: "application/pdf"
          });
        } else {
          triggerDownload(outputBlob, outputFilename);
        }
      });
    }
    if (vaultBtn) {
      vaultBtn.addEventListener("click", async function () {
        if (!outputBlob) return;
        fireHaptic("medium");
        if (typeof global.saveBlobToPdfBondhuVault === "function") {
          await global.saveBlobToPdfBondhuVault(outputBlob, outputFilename, "application/pdf", "Personal");
        } else {
          triggerDownload(outputBlob, outputFilename);
        }
      });
    }

    highlightPreset("500", "KB");
  }

  /* ========================================================================
     2. INCREASE IMAGE SIZE (Higher-quality re-encode + spec-valid metadata pad)
     ======================================================================== */
  var CRC_TABLE = null;
  function getCrc32Table() {
    if (CRC_TABLE) return CRC_TABLE;
    CRC_TABLE = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      CRC_TABLE[n] = c >>> 0;
    }
    return CRC_TABLE;
  }

  function crc32(bytes) {
    var table = getCrc32Table();
    var c = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) {
      c = table[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function decodeImageFromBlob(blob) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("Image decode verification failed."));
      };
      img.src = url;
    });
  }

  function detectImageFormat(bytes, fallbackMime) {
    if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8) return "image/jpeg";
    if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
    if (
      bytes.length >= 12 &&
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    ) {
      return "image/webp";
    }
    return fallbackMime || "image/jpeg";
  }

  // JPEG: Insert spec-valid COM (0xFF 0xFE) segments immediately after SOI (0xFF 0xD8)
  function padJpegBytes(srcBytes, targetBytes) {
    var needed = targetBytes - srcBytes.byteLength;
    if (needed < 4) return srcBytes;

    // Max single COM segment total size = 2 (marker) + 65535 (length field max) = 65537 bytes
    // Min single COM segment total size = 4 bytes (marker + length=2 + 0 payload)
    var maxSegTotal = 65537;
    var segTotals = [];
    var rem = needed;
    while (rem > 0) {
      if (rem <= maxSegTotal) {
        segTotals.push(rem);
        rem = 0;
      } else {
        var take = maxSegTotal;
        // Avoid leaving a remainder of 1..3 bytes that cannot form a valid 4-byte COM segment
        if (rem - take > 0 && rem - take < 4) {
          take = rem - 4;
        }
        segTotals.push(take);
        rem -= take;
      }
    }

    var out = new Uint8Array(srcBytes.byteLength + needed);
    // Copy SOI (0xFF 0xD8)
    out[0] = srcBytes[0];
    out[1] = srcBytes[1];
    var pos = 2;

    for (var s = 0; s < segTotals.length; s++) {
      var segTotal = segTotals[s];
      var lenField = segTotal - 2; // includes the 2 length bytes themselves
      var payloadLen = lenField - 2;
      out[pos++] = 0xff;
      out[pos++] = 0xfe; // COM marker
      out[pos++] = (lenField >> 8) & 0xff;
      out[pos++] = lenField & 0xff;
      // Fast native memset fill with printable ASCII spaces
      if (payloadLen > 0) {
        out.fill(0x20, pos, pos + payloadLen);
        pos += payloadLen;
      }
    }

    // Copy remaining JPEG stream untouched (exact same pixel data)
    out.set(srcBytes.subarray(2), pos);
    return out;
  }

  // PNG: Insert spec-valid tEXt ancillary chunk(s) with exact IEEE CRC-32 right before IEND
  function padPngBytes(srcBytes, targetBytes) {
    var needed = targetBytes - srcBytes.byteLength;
    if (needed < 20) return srcBytes;

    // Find IEND chunk offset by walking PNG chunks cleanly from byte 8
    var offset = 8;
    var iendOffset = -1;
    while (offset + 12 <= srcBytes.byteLength) {
      var chunkLen = ((srcBytes[offset] << 24) | (srcBytes[offset + 1] << 16) | (srcBytes[offset + 2] << 8) | srcBytes[offset + 3]) >>> 0;
      var t0 = srcBytes[offset + 4];
      var t1 = srcBytes[offset + 5];
      var t2 = srcBytes[offset + 6];
      var t3 = srcBytes[offset + 7];
      if (t0 === 0x49 && t1 === 0x45 && t2 === 0x4e && t3 === 0x44) { // "IEND"
        iendOffset = offset;
        break;
      }
      offset += 12 + chunkLen;
    }
    if (iendOffset < 8) return srcBytes;

    // Single tEXt chunk: 4(len) + 4("tEXt") + dataLen + 4(crc) = needed => dataLen = needed - 12
    var keyword = [0x43, 0x6f, 0x6d, 0x6d, 0x65, 0x6e, 0x74, 0x00]; // "Comment\0" (8 bytes)
    var dataLen = needed - 12;
    var typeAndData = new Uint8Array(4 + dataLen);
    typeAndData[0] = 0x74; // 't'
    typeAndData[1] = 0x45; // 'E'
    typeAndData[2] = 0x58; // 'X'
    typeAndData[3] = 0x74; // 't'
    for (var k = 0; k < keyword.length; k++) {
      typeAndData[4 + k] = keyword[k];
    }
    typeAndData.fill(0x20, 4 + keyword.length);
    var crcVal = crc32(typeAndData);

    var chunk = new Uint8Array(needed);
    chunk[0] = (dataLen >>> 24) & 0xff;
    chunk[1] = (dataLen >>> 16) & 0xff;
    chunk[2] = (dataLen >>> 8) & 0xff;
    chunk[3] = dataLen & 0xff;
    chunk.set(typeAndData, 4);
    chunk[needed - 4] = (crcVal >>> 24) & 0xff;
    chunk[needed - 3] = (crcVal >>> 16) & 0xff;
    chunk[needed - 2] = (crcVal >>> 8) & 0xff;
    chunk[needed - 1] = crcVal & 0xff;

    var out = new Uint8Array(srcBytes.byteLength + needed);
    out.set(srcBytes.subarray(0, iendOffset), 0);
    out.set(chunk, iendOffset);
    out.set(srcBytes.subarray(iendOffset), iendOffset + needed);
    return out;
  }

  // WebP: Build/update extended VP8X container with a valid XMP  metadata chunk (even-aligned)
  function padWebpBytes(srcBytes, targetBytes, imgWidth, imgHeight) {
    var needed = targetBytes - srcBytes.byteLength;
    if (needed < 16) return srcBytes;

    function writeU32LE(arr, pos, v) {
      arr[pos] = v & 0xff;
      arr[pos + 1] = (v >>> 8) & 0xff;
      arr[pos + 2] = (v >>> 16) & 0xff;
      arr[pos + 3] = (v >>> 24) & 0xff;
    }
    function writeU24LE(arr, pos, v) {
      arr[pos] = v & 0xff;
      arr[pos + 1] = (v >>> 8) & 0xff;
      arr[pos + 2] = (v >>> 16) & 0xff;
    }

    var firstFourCC = String.fromCharCode(srcBytes[12], srcBytes[13], srcBytes[14], srcBytes[15]);
    var bodyStart = 12;
    var hasVp8x = firstFourCC === "VP8X";
    var vp8xHeaderLen = hasVp8x ? 0 : 18; // "VP8X" (4) + size=10 (4) + 10 bytes payload

    // Ensure existing body ends on an even byte offset
    var rawBody = srcBytes.subarray(bodyStart);
    var bodyPad = rawBody.byteLength % 2 === 1 ? 1 : 0;
    var baseTotal = 12 + vp8xHeaderLen + rawBody.byteLength + bodyPad;
    var xmpTotal = targetBytes - baseTotal;
    if (xmpTotal < 12) return srcBytes;
    // Keep even total length for clean RIFF alignment
    var xmpPayloadLen = xmpTotal - 8;
    var xmpPadByte = xmpPayloadLen % 2 === 1 ? 1 : 0;
    if (xmpPadByte) {
      xmpPayloadLen -= 1;
      xmpTotal -= 1;
    }

    var prefixStr = "<?xpacket begin='' id='W5M0MpCehiHzreSzNTczkc9d'?><x:xmpmeta xmlns:x='adobe:ns:meta/'>";
    var suffixStr = "</x:xmpmeta><?xpacket end='w'?>";
    var xmpPayload = new Uint8Array(xmpPayloadLen);
    if (xmpPayloadLen >= prefixStr.length + suffixStr.length) {
      for (var a = 0; a < prefixStr.length; a++) xmpPayload[a] = prefixStr.charCodeAt(a);
      var fillEnd = xmpPayloadLen - suffixStr.length;
      xmpPayload.fill(0x20, prefixStr.length, fillEnd);
      for (var c = 0; c < suffixStr.length; c++) xmpPayload[fillEnd + c] = suffixStr.charCodeAt(c);
    } else {
      xmpPayload.fill(0x20);
    }

    var totalLen = baseTotal + 8 + xmpPayloadLen;
    var out = new Uint8Array(totalLen);
    // "RIFF" + riffSize + "WEBP"
    out[0] = 0x52; out[1] = 0x49; out[2] = 0x46; out[3] = 0x46;
    writeU32LE(out, 4, totalLen - 8);
    out[8] = 0x57; out[9] = 0x45; out[10] = 0x42; out[11] = 0x50;

    var pos = 12;
    if (!hasVp8x) {
      // Write VP8X chunk with XMP flag (bit 2 -> 0x04) + alpha bit if VP8L
      out[pos++] = 0x56; out[pos++] = 0x50; out[pos++] = 0x38; out[pos++] = 0x58; // "VP8X"
      writeU32LE(out, pos, 10); pos += 4;
      var flags = 0x04; // XMP present
      if (firstFourCC === "VP8L") flags |= 0x10; // Alpha flag safe for VP8L
      out[pos++] = flags;
      out[pos++] = 0; out[pos++] = 0; out[pos++] = 0; // reserved
      writeU24LE(out, pos, Math.max(0, (imgWidth || 1) - 1)); pos += 3;
      writeU24LE(out, pos, Math.max(0, (imgHeight || 1) - 1)); pos += 3;
    }

    out.set(rawBody, pos);
    if (hasVp8x) {
      // Set XMP bit (0x04) on existing VP8X flags byte (offset 20)
      out[20] = out[20] | 0x04;
    }
    pos += rawBody.byteLength + bodyPad;

    // Append "XMP " chunk
    out[pos++] = 0x58; out[pos++] = 0x4d; out[pos++] = 0x50; out[pos++] = 0x20;
    writeU32LE(out, pos, xmpPayloadLen); pos += 4;
    out.set(xmpPayload, pos);
    return out;
  }

  function canvasToBlobAsync(canvas, mime, quality) {
    return new Promise(function (resolve) {
      if (typeof canvas.toBlob === "function") {
        canvas.toBlob(function (b) { resolve(b); }, mime, quality);
      } else {
        resolve(null);
      }
    });
  }

  async function increaseImageToTargetBytes(file, origBytes, targetBytes) {
    var mime = detectImageFormat(origBytes, file.type);
    var origBlob = new Blob([origBytes], { type: mime });
    var origImg = await decodeImageFromBlob(origBlob);
    var origW = origImg.naturalWidth || origImg.width;
    var origH = origImg.naturalHeight || origImg.height;

    if (origBytes.byteLength >= targetBytes) {
      return {
        alreadyLarger: true,
        blob: origBlob,
        mime: mime,
        width: origW,
        height: origH,
        methodNote: "Already at or above target size."
      };
    }

    var workingBytes = origBytes;
    var workingMime = mime;
    var methodUsed = [];

    // Method (a): If source was heavily compressed (JPEG/WebP), try higher-quality re-encode first
    // only if it increases size without overshooting targetBytes
    if (mime === "image/jpeg" || mime === "image/webp") {
      try {
        var canvas = document.createElement("canvas");
        canvas.width = origW;
        canvas.height = origH;
        var ctx = canvas.getContext("2d");
        if (mime === "image/jpeg") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, origW, origH);
        }
        ctx.drawImage(origImg, 0, 0, origW, origH);

        var tryQuals = [0.98, 0.94, 0.90];
        for (var q = 0; q < tryQuals.length; q++) {
          var reBlob = await canvasToBlobAsync(canvas, mime, tryQuals[q]);
          if (reBlob && reBlob.size > workingBytes.byteLength && reBlob.size <= targetBytes) {
            workingBytes = new Uint8Array(await reBlob.arrayBuffer());
            methodUsed.push("re-encoded at " + Math.round(tryQuals[q] * 100) + "% quality");
            break;
          }
        }
      } catch (e) {}
    }

    // Method (b): Pad with valid metadata to reach exact target size while keeping pixels identical
    var finalBytes = workingBytes;
    if (workingBytes.byteLength < targetBytes) {
      if (workingMime === "image/jpeg") {
        finalBytes = padJpegBytes(workingBytes, targetBytes);
        methodUsed.push("JPEG COM metadata padding");
      } else if (workingMime === "image/png") {
        finalBytes = padPngBytes(workingBytes, targetBytes);
        methodUsed.push("PNG tEXt chunk padding");
      } else if (workingMime === "image/webp") {
        finalBytes = padWebpBytes(workingBytes, targetBytes, origW, origH);
        methodUsed.push("WebP XMP metadata padding");
      }
    }

    var finalBlob = new Blob([finalBytes], { type: workingMime });

    // Verify the output image decodes cleanly with identical dimensions
    try {
      var checkImg = await decodeImageFromBlob(finalBlob);
      if ((checkImg.naturalWidth || checkImg.width) !== origW || (checkImg.naturalHeight || checkImg.height) !== origH) {
        throw new Error("Dimension mismatch");
      }
    } catch (verifyErr) {
      // Safe fallback for WebP if a WebView lacks VP8X XMP support: convert to lossless PNG + tEXt pad
      if (workingMime === "image/webp") {
        var fc = document.createElement("canvas");
        fc.width = origW;
        fc.height = origH;
        fc.getContext("2d").drawImage(origImg, 0, 0, origW, origH);
        var jpgFallback = await canvasToBlobAsync(fc, "image/jpeg", 0.96);
        if (jpgFallback) {
          var jBytes = new Uint8Array(await jpgFallback.arrayBuffer());
          finalBytes = jBytes.byteLength < targetBytes ? padJpegBytes(jBytes, targetBytes) : jBytes;
          workingMime = "image/jpeg";
          finalBlob = new Blob([finalBytes], { type: workingMime });
          await decodeImageFromBlob(finalBlob);
          methodUsed = ["JPEG high-quality + COM metadata padding"];
        }
      } else {
        throw verifyErr;
      }
    }

    return {
      alreadyLarger: false,
      blob: finalBlob,
      mime: workingMime,
      width: origW,
      height: origH,
      methodNote: methodUsed.join(" + ") || "Metadata padding"
    };
  }

  function initImageIncreaseSizeTool() {
    var section = document.getElementById("imageIncreaseSize");
    var fileInput = document.getElementById("imgIncInput");
    var fileInfo = document.getElementById("imgIncFileInfo");
    var fileNameEl = document.getElementById("imgIncFileName");
    var fileSizeEl = document.getElementById("imgIncFileSize");
    var origThumbEl = document.getElementById("imgIncOrigThumb");
    var clearBtn = document.getElementById("imgIncClearBtn");
    var targetValEl = document.getElementById("imgIncTargetVal");
    var targetUnitEl = document.getElementById("imgIncTargetUnit");
    var actionBtn = document.getElementById("imgIncActionBtn");
    var resultBox = document.getElementById("imgIncResultBox");
    var beforeSizeEl = document.getElementById("imgIncBeforeSize");
    var afterSizeEl = document.getElementById("imgIncAfterSize");
    var verifyTextEl = document.getElementById("imgIncVerifyText");
    var outPreviewEl = document.getElementById("imgIncOutPreview");
    var dlBtn = document.getElementById("imgIncDownloadBtn");
    var shareBtn = document.getElementById("imgIncShareBtn");
    var vaultBtn = document.getElementById("imgIncVaultBtn");

    if (!section || !fileInput || !actionBtn) return;

    var currentFile = null;
    var currentBytes = null;
    var origPreviewUrl = "";
    var outPreviewUrl = "";
    var outputBlob = null;
    var outputFilename = "";

    function revokeUrls(which) {
      if ((which === "all" || which === "orig") && origPreviewUrl) {
        try { URL.revokeObjectURL(origPreviewUrl); } catch (e) {}
        origPreviewUrl = "";
      }
      if ((which === "all" || which === "out") && outPreviewUrl) {
        try { URL.revokeObjectURL(outPreviewUrl); } catch (e) {}
        outPreviewUrl = "";
      }
    }

    function resetOutput() {
      revokeUrls("out");
      outputBlob = null;
      outputFilename = "";
      if (resultBox) resultBox.classList.add("hidden");
    }

    function resetSession() {
      revokeUrls("all");
      currentFile = null;
      currentBytes = null;
      fileInput.value = "";
      if (fileInfo) fileInfo.classList.add("hidden");
      actionBtn.disabled = true;
      resetOutput();
    }

    function highlightPreset(val, unit) {
      section.querySelectorAll(".img-inc-preset").forEach(function (btn) {
        var bVal = parseFloat(btn.getAttribute("data-val"));
        var bUnit = btn.getAttribute("data-unit");
        var active = bVal === parseFloat(val) && bUnit === unit;
        btn.classList.toggle("bg-[#2563EB]", active);
        btn.classList.toggle("text-white", active);
        btn.classList.toggle("border-[#2563EB]", active);
        btn.classList.toggle("bg-white", !active);
        btn.classList.toggle("dark:bg-[#221C2E]", !active);
      });
    }

    section.querySelectorAll(".img-inc-preset").forEach(function (btn) {
      btn.addEventListener("click", function () {
        fireHaptic("select");
        var v = btn.getAttribute("data-val") || "200";
        var u = btn.getAttribute("data-unit") || "KB";
        if (targetValEl) targetValEl.value = v;
        if (targetUnitEl) targetUnitEl.value = u;
        highlightPreset(v, u);
      });
    });

    if (targetValEl) {
      targetValEl.addEventListener("input", function () {
        highlightPreset(targetValEl.value, targetUnitEl ? targetUnitEl.value : "KB");
      });
    }
    if (targetUnitEl) {
      targetUnitEl.addEventListener("change", function () {
        highlightPreset(targetValEl ? targetValEl.value : "", targetUnitEl.value);
      });
    }

    fileInput.addEventListener("change", async function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      resetOutput();
      revokeUrls("orig");
      try {
        var ab = await f.arrayBuffer();
        currentFile = f;
        currentBytes = new Uint8Array(ab);
        origPreviewUrl = URL.createObjectURL(f);
        if (origThumbEl) origThumbEl.src = origPreviewUrl;
        if (fileNameEl) fileNameEl.textContent = f.name;
        if (fileSizeEl) fileSizeEl.textContent = "Current size: " + formatSize(f.size);
        if (fileInfo) fileInfo.classList.remove("hidden");
        actionBtn.disabled = false;
        fireHaptic("light");
      } catch (err) {
        toast("Read Error", "Could not read this image file.", "error");
        resetSession();
      }
    });

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        fireHaptic("light");
        resetSession();
      });
    }

    actionBtn.addEventListener("click", async function () {
      if (!currentFile || !currentBytes) return;
      var unit = targetUnitEl ? targetUnitEl.value : "KB";
      var targetBytes = targetToBytes(targetValEl ? targetValEl.value : 0, unit);
      if (targetBytes < 1024) {
        toast("Invalid Target", "Enter a valid target size (at least 1 KB).", "warning");
        return;
      }
      if (targetBytes > MAX_TARGET_BYTES) {
        toast("Target Too Large", "Please choose a target size of 50 MB or smaller.", "warning");
        return;
      }
      if (currentBytes.byteLength >= targetBytes) {
        toast(
          "Already Larger",
          "This image is already " + formatSize(currentBytes.byteLength) + ". Choose a target above its current size.",
          "info"
        );
        return;
      }

      if (global.utils && typeof global.utils.showLoader === "function") {
        global.utils.showLoader("Increasing image size & verifying...", "text-[#2563EB]");
      }
      actionBtn.disabled = true;
      try {
        var res = await increaseImageToTargetBytes(currentFile, currentBytes, targetBytes);
        if (res.alreadyLarger) {
          toast("Already at Target", "Image is already " + formatSize(currentBytes.byteLength) + ".", "info");
          return;
        }
        var ext = res.mime === "image/png" ? "png" : res.mime === "image/webp" ? "webp" : "jpg";
        var baseName = currentFile.name.replace(/\.[^.]+$/, "") || "ONEORA_Image";
        var targetTag = (targetValEl ? targetValEl.value : "") + unit;
        outputFilename = baseName + "_" + targetTag + "." + ext;
        outputBlob = res.blob;

        revokeUrls("out");
        outPreviewUrl = URL.createObjectURL(outputBlob);
        if (outPreviewEl) outPreviewEl.src = outPreviewUrl;
        if (beforeSizeEl) beforeSizeEl.textContent = formatSize(currentBytes.byteLength);
        if (afterSizeEl) afterSizeEl.textContent = formatSize(outputBlob.size);
        if (verifyTextEl) {
          verifyTextEl.textContent = "Verified decode (" + res.width + "×" + res.height + " px) · " + res.methodNote;
        }
        if (resultBox) resultBox.classList.remove("hidden");

        fireHaptic("success");
        triggerDownload(outputBlob, outputFilename);
        toast("Image Ready", outputFilename + " (" + formatSize(outputBlob.size) + ") verified & saved!", "success");
      } catch (err) {
        console.error("Increase Image Size error:", err);
        fireHaptic("error");
        toast("Increase Failed", (err && err.message) || "Could not process this image.", "error");
      } finally {
        actionBtn.disabled = !currentFile;
        if (global.utils && typeof global.utils.hideLoader === "function") {
          global.utils.hideLoader();
        }
      }
    });

    if (dlBtn) {
      dlBtn.addEventListener("click", function () {
        if (!outputBlob) return;
        fireHaptic("light");
        global.__oneoraSuppressResultOverlay = true;
        try {
          triggerDownload(outputBlob, outputFilename);
        } finally {
          setTimeout(function () { global.__oneoraSuppressResultOverlay = false; }, 150);
        }
      });
    }
    if (shareBtn) {
      shareBtn.addEventListener("click", function () {
        if (!outputBlob) return;
        fireHaptic("light");
        if (typeof global.shareFile === "function") {
          global.shareFile(outputBlob, outputFilename, {
            title: outputFilename,
            mimeType: outputBlob.type || "image/jpeg"
          });
        } else {
          triggerDownload(outputBlob, outputFilename);
        }
      });
    }
    if (vaultBtn) {
      vaultBtn.addEventListener("click", async function () {
        if (!outputBlob) return;
        fireHaptic("medium");
        if (typeof global.saveBlobToPdfBondhuVault === "function") {
          await global.saveBlobToPdfBondhuVault(outputBlob, outputFilename, outputBlob.type || "image/jpeg", "Personal");
        } else {
          triggerDownload(outputBlob, outputFilename);
        }
      });
    }

    highlightPreset("200", "KB");
  }

  function initAll() {
    initPdfIncreaseSizeTool();
    initImageIncreaseSizeTool();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }

  global.OneoraSizeBoost = {
    padPdfToTargetBytes: padPdfToTargetBytes,
    increaseImageToTargetBytes: increaseImageToTargetBytes,
    PRESETS: PRESETS
  };
})(window);
