(function(global) {
  "use strict";

  var GPS_NOTE_KEY = "oneora_gps_note_v1";
  var GPS_TPL_KEY = "oneora_gps_tpl_v1";
  var GPS_GEO_CACHE_KEY = "oneora_gps_geo_cache_v1";
  var GPS_LAST_FIX_KEY = "oneora_gps_last_fix_v1";
  var COLOR_HIST_KEY = "oneora_color_history_v1";
  var MOTION_SENS_KEY = "oneora_motion_sens_v1";
  var MOTION_COOL_KEY = "oneora_motion_cool_v1";

  var SUB_IDS = ["gpscam", "color", "motion"];
  var activeSub = "hub";
  var mounted = false;

  // =========================================================================
  // SHARED UTILITIES (ES2017, Android WebView Safe)
  // =========================================================================
  function tr(key, fallback) {
    try {
      if (global.OneoraI18n && typeof global.OneoraI18n.t === "function") {
        return global.OneoraI18n.t(key, fallback);
      }
    } catch (e) {}
    return fallback;
  }

  function escHtml(s) {
    return String(s != null ? s : "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function haptic(ms) {
    if (typeof global.haptic === "function") global.haptic(ms || "light");
  }

  function showToast(title, msg, type) {
    try {
      if (global.utils && typeof global.utils.showToast === "function") {
        global.utils.showToast(title, msg || "", type || "info");
      }
    } catch (e) {}
  }

  function loadJson(key, fb) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fb;
    } catch (e) {
      return fb;
    }
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function hasMediaDevices() {
    return Boolean(navigator && navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === "function");
  }

  function stopStream(stream) {
    if (!stream) return;
    try {
      var tracks = stream.getTracks ? stream.getTracks() : [];
      for (var i = 0; i < tracks.length; i++) {
        try {
          if (tracks[i].kind === "video" && typeof tracks[i].applyConstraints === "function") {
            tracks[i].applyConstraints({ advanced: [{ torch: false }] }).catch(function() {});
          }
        } catch (e1) {}
        try { tracks[i].stop(); } catch (e2) {}
      }
    } catch (e) {}
  }

  function copyText(text, label) {
    var done = function() {
      haptic(8);
      showToast(tr("copiedLabel", "Copied"), (label ? label + ": " : "") + text, "success");
    };
    if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(text).then(done, function() {
        fallbackCopy(text, done);
      });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, cb) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;opacity:0;left:-9999px;";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      if (cb) cb();
    } catch (e) {}
  }

  function dataUrlToBlob(dataUrl) {
    var parts = dataUrl.split(",");
    var mimeMatch = (parts[0] || "").match(/:(.*?);/);
    var mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
    var bin = atob(parts[1] || "");
    var len = bin.length;
    var arr = new Uint8Array(len);
    for (var i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  function saveImageDataUrl(dataUrl, filename, mimeType) {
    var mime = mimeType || "image/jpeg";
    var base64 = (dataUrl.split(",")[1]) || "";
    try {
      if (global.OneoraMyFiles && typeof global.OneoraMyFiles.recordDataUrl === "function") {
        global.OneoraMyFiles.recordDataUrl(dataUrl, filename, {
          toolId: "oneoraCamToolsTool",
          mimeType: mime
        });
      }
    } catch (e) {}
    if (global.OneoraNative && typeof global.OneoraNative.saveToGallery === "function") {
      var ok = global.OneoraNative.saveToGallery(base64, filename, mime);
      if (ok) {
        haptic(14);
        showToast(tr("camSavedGallery", "Saved to gallery"), filename, "success");
        return true;
      }
    }
    try {
      var a = document.createElement("a");
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      haptic(14);
      showToast(tr("camSavedDownload", "Image downloaded"), filename, "success");
      return true;
    } catch (e) {
      showToast(tr("camSaveFailed", "Could not save image"), String(e && e.message || e), "error");
      return false;
    }
  }

  function shareImageDataUrl(dataUrl, filename, title, text) {
    try {
      var blob = dataUrlToBlob(dataUrl);
      if (typeof global.shareFile === "function") {
        global.shareFile(blob, filename, {
          title: title || "ONEORA",
          text: text || "",
          mimeType: blob.type || "image/jpeg"
        });
        return;
      }
    } catch (e) {}
    saveImageDataUrl(dataUrl, filename, "image/jpeg");
  }

  // =========================================================================
  // PURE-ES2017 JPEG GPS EXIF WRITER (TIFF Big-Endian 'MM' APP1 Segment)
  // =========================================================================
  function writeU16BE(arr, offset, val) {
    arr[offset] = (val >> 8) & 0xFF;
    arr[offset + 1] = val & 0xFF;
  }

  function writeU32BE(arr, offset, val) {
    arr[offset] = (val >>> 24) & 0xFF;
    arr[offset + 1] = (val >>> 16) & 0xFF;
    arr[offset + 2] = (val >>> 8) & 0xFF;
    arr[offset + 3] = val & 0xFF;
  }

  function degToDmsParts(val) {
    var abs = Math.abs(val);
    var d = Math.floor(abs);
    var mFloat = (abs - d) * 60;
    var m = Math.floor(mFloat);
    var s = (mFloat - m) * 60;
    return { d: d, m: m, s: s };
  }

  function formatDmsString(val, isLat) {
    if (val == null || !isFinite(val)) return "—";
    var p = degToDmsParts(val);
    var hemi = isLat ? (val >= 0 ? "N" : "S") : (val >= 0 ? "E" : "W");
    return p.d + "°" + pad2(p.m) + "'" + p.s.toFixed(2) + '"' + hemi;
  }

  function buildExifApp1Bytes(gps) {
    // Build a minimal, spec-compliant TIFF/EXIF APP1 block with IFD0 + GPS IFD
    var chunks = [];
    var dataValues = [];

    function strBytes(s) {
      var out = [];
      var clean = String(s || "");
      for (var i = 0; i < clean.length; i++) {
        var c = clean.charCodeAt(i);
        out.push(c < 128 ? c : 63);
      }
      out.push(0);
      return out;
    }

    function rationalBytes(pairs) {
      var out = [];
      for (var i = 0; i < pairs.length; i++) {
        var num = Math.max(0, Math.round(pairs[i][0]));
        var den = Math.max(1, Math.round(pairs[i][1]));
        out.push((num >>> 24) & 0xFF, (num >>> 16) & 0xFF, (num >>> 8) & 0xFF, num & 0xFF);
        out.push((den >>> 24) & 0xFF, (den >>> 16) & 0xFF, (den >>> 8) & 0xFF, den & 0xFF);
      }
      return out;
    }

    var now = gps.date instanceof Date ? gps.date : new Date();
    var dtStr = now.getFullYear() + ":" + pad2(now.getMonth() + 1) + ":" + pad2(now.getDate()) + " " +
      pad2(now.getHours()) + ":" + pad2(now.getMinutes()) + ":" + pad2(now.getSeconds());
    var gpsDateStr = now.getUTCFullYear() + ":" + pad2(now.getUTCMonth() + 1) + ":" + pad2(now.getUTCDate());

    // IFD0 entries (sorted by tag ascending)
    var ifd0 = [
      { tag: 0x010E, type: 2, bytes: strBytes(gps.note || "ONEORA GPS Map Camera") }, // ImageDescription
      { tag: 0x010F, type: 2, bytes: strBytes("ONEORA") },                          // Make
      { tag: 0x0110, type: 2, bytes: strBytes("ONEORA GPS Camera") },               // Model
      { tag: 0x0131, type: 2, bytes: strBytes("ONEORA 3.6") },                      // Software
      { tag: 0x0132, type: 2, bytes: strBytes(dtStr) },                             // DateTime
      { tag: 0x8825, type: 4, isGpsPtr: true }                                      // GPSInfoIFDPointer
    ];

    // GPS IFD entries (sorted by tag ascending)
    var gpsIfd = [
      { tag: 0x0000, type: 1, inline: [2, 2, 0, 0], count: 4 } // GPSVersionID 2.2.0.0
    ];

    if (gps.lat != null && isFinite(gps.lat) && gps.lon != null && isFinite(gps.lon)) {
      var latP = degToDmsParts(gps.lat);
      var lonP = degToDmsParts(gps.lon);
      gpsIfd.push({ tag: 0x0001, type: 2, inline: [gps.lat >= 0 ? 78 : 83, 0, 0, 0], count: 2 }); // N/S
      gpsIfd.push({ tag: 0x0002, type: 5, count: 3, bytes: rationalBytes([[latP.d, 1], [latP.m, 1], [Math.round(latP.s * 1000), 1000]]) });
      gpsIfd.push({ tag: 0x0003, type: 2, inline: [gps.lon >= 0 ? 69 : 87, 0, 0, 0], count: 2 }); // E/W
      gpsIfd.push({ tag: 0x0004, type: 5, count: 3, bytes: rationalBytes([[lonP.d, 1], [lonP.m, 1], [Math.round(lonP.s * 1000), 1000]]) });
    }
    if (gps.alt != null && isFinite(gps.alt)) {
      gpsIfd.push({ tag: 0x0005, type: 1, inline: [gps.alt < 0 ? 1 : 0, 0, 0, 0], count: 1 });
      gpsIfd.push({ tag: 0x0006, type: 5, count: 1, bytes: rationalBytes([[Math.round(Math.abs(gps.alt) * 100), 100]]) });
    }
    gpsIfd.push({ tag: 0x0007, type: 5, count: 3, bytes: rationalBytes([[now.getUTCHours(), 1], [now.getUTCMinutes(), 1], [now.getUTCSeconds(), 1]]) });
    if (gps.heading != null && isFinite(gps.heading)) {
      var hdg = ((gps.heading % 360) + 360) % 360;
      gpsIfd.push({ tag: 0x0010, type: 2, inline: [77, 0, 0, 0], count: 2 }); // 'M' Magnetic
      gpsIfd.push({ tag: 0x0011, type: 5, count: 1, bytes: rationalBytes([[Math.round(hdg * 10), 10]]) });
    }
    gpsIfd.push({ tag: 0x001D, type: 2, bytes: strBytes(gpsDateStr) });

    // Layout inside TIFF header (starts at offset 0):
    // 0..7: TIFF Header (MM, 0x002A, offset to IFD0 = 8)
    // 8.. : IFD0 (2 + 12*N + 4)
    // next: IFD0 extra data
    // next: GPS IFD (2 + 12*M + 4)
    // next: GPS IFD extra data
    var ifd0Offset = 8;
    var ifd0Size = 2 + ifd0.length * 12 + 4;
    var cursor = ifd0Offset + ifd0Size;

    for (var i = 0; i < ifd0.length; i++) {
      if (ifd0[i].bytes && ifd0[i].bytes.length > 4) {
        ifd0[i].offset = cursor;
        cursor += ifd0[i].bytes.length;
        if (cursor % 2 !== 0) cursor += 1;
      }
    }

    var gpsIfdOffset = cursor;
    var gpsIfdSize = 2 + gpsIfd.length * 12 + 4;
    cursor = gpsIfdOffset + gpsIfdSize;

    for (var j = 0; j < gpsIfd.length; j++) {
      if (gpsIfd[j].bytes && gpsIfd[j].bytes.length > 4) {
        gpsIfd[j].offset = cursor;
        cursor += gpsIfd[j].bytes.length;
        if (cursor % 2 !== 0) cursor += 1;
      }
    }

    var tiffLen = cursor;
    var tiff = new Uint8Array(tiffLen);
    // TIFF header: 'M','M', 0x002A, 0x00000008
    tiff[0] = 0x4D; tiff[1] = 0x4D;
    writeU16BE(tiff, 2, 0x002A);
    writeU32BE(tiff, 4, ifd0Offset);

    function writeIfd(entries, startOff) {
      writeU16BE(tiff, startOff, entries.length);
      var p = startOff + 2;
      for (var k = 0; k < entries.length; k++) {
        var e = entries[k];
        writeU16BE(tiff, p, e.tag);
        writeU16BE(tiff, p + 2, e.type);
        if (e.isGpsPtr) {
          writeU32BE(tiff, p + 4, 1);
          writeU32BE(tiff, p + 8, gpsIfdOffset);
        } else if (e.inline) {
          writeU32BE(tiff, p + 4, e.count || e.inline.length);
          for (var b = 0; b < 4; b++) tiff[p + 8 + b] = e.inline[b] || 0;
        } else if (e.bytes) {
          var cnt = e.count != null ? e.count : e.bytes.length;
          writeU32BE(tiff, p + 4, cnt);
          if (e.bytes.length <= 4) {
            for (var b2 = 0; b2 < e.bytes.length; b2++) tiff[p + 8 + b2] = e.bytes[b2];
          } else {
            writeU32BE(tiff, p + 8, e.offset);
            for (var b3 = 0; b3 < e.bytes.length; b3++) tiff[e.offset + b3] = e.bytes[b3];
          }
        }
        p += 12;
      }
      writeU32BE(tiff, p, 0); // next IFD = 0
    }

    writeIfd(ifd0, ifd0Offset);
    writeIfd(gpsIfd, gpsIfdOffset);

    // Wrap in JPEG APP1: FF E1 [lenHi lenLo] 'E','x','i','f',0,0 + tiff
    var app1PayloadLen = 2 + 6 + tiffLen;
    var app1 = new Uint8Array(2 + app1PayloadLen);
    app1[0] = 0xFF; app1[1] = 0xE1;
    writeU16BE(app1, 2, app1PayloadLen);
    app1[4] = 0x45; app1[5] = 0x78; app1[6] = 0x69; app1[7] = 0x66; app1[8] = 0x00; app1[9] = 0x00;
    app1.set(tiff, 10);
    return app1;
  }

  function injectGpsExifIntoJpeg(dataUrl, gps) {
    try {
      if (!dataUrl || dataUrl.indexOf("data:image/jpeg;base64,") !== 0) return dataUrl;
      var bin = atob(dataUrl.slice(23));
      var orig = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) orig[i] = bin.charCodeAt(i);
      if (orig.length < 4 || orig[0] !== 0xFF || orig[1] !== 0xD8) return dataUrl;

      var app1 = buildExifApp1Bytes(gps || {});
      var merged = new Uint8Array(2 + app1.length + (orig.length - 2));
      merged[0] = 0xFF;
      merged[1] = 0xD8;
      merged.set(app1, 2);
      merged.set(orig.subarray(2), 2 + app1.length);

      // Encode Uint8Array -> base64 in chunks (safe for large photos)
      var chunkSize = 0x8000;
      var strs = [];
      for (var off = 0; off < merged.length; off += chunkSize) {
        var slice = merged.subarray(off, Math.min(off + chunkSize, merged.length));
        strs.push(String.fromCharCode.apply(null, slice));
      }
      return "data:image/jpeg;base64," + btoa(strs.join(""));
    } catch (e) {
      return dataUrl;
    }
  }

  function readBlobSliceBuffer(slice) {
    if (!slice) return Promise.resolve(null);
    if (typeof slice.arrayBuffer === "function") {
      return slice.arrayBuffer();
    }
    return new Promise(function(resolve) {
      try {
        var fr = new FileReader();
        fr.onload = function() { resolve(fr.result || null); };
        fr.onerror = function() { resolve(null); };
        fr.readAsArrayBuffer(slice);
      } catch (e) {
        resolve(null);
      }
    });
  }

  function parseExifGpsFromBlob(blob) {
    if (!blob || !blob.size) return Promise.resolve(null);
    return readBlobSliceBuffer(blob.slice(0, Math.min(blob.size, 131072))).then(function(buf) {
      if (!buf || buf.byteLength < 24) return null;
      try {
        var view = new DataView(buf);
        if (view.getUint16(0, false) !== 0xFFD8) return null;
        var pos = 2;
        while (pos + 4 <= view.byteLength) {
          var marker = view.getUint16(pos, false);
          if (marker === 0xFFDA || marker === 0xFFD9) break;
          if ((marker & 0xFF00) !== 0xFF00) break;
          var segLen = view.getUint16(pos + 2, false);
          if (segLen < 2) break;
          if (marker === 0xFFE1 && pos + 10 <= view.byteLength) {
            var hdr = String.fromCharCode(
              view.getUint8(pos + 4),
              view.getUint8(pos + 5),
              view.getUint8(pos + 6),
              view.getUint8(pos + 7)
            );
            if (hdr === "Exif" && view.getUint16(pos + 8, false) === 0x0000) {
              var tiffStart = pos + 10;
              if (tiffStart + 8 > view.byteLength) return null;
              var endianTag = view.getUint16(tiffStart, false);
              var le = endianTag === 0x4949;
              if (!le && endianTag !== 0x4D4D) return null;
              var firstIfdOff = view.getUint32(tiffStart + 4, le);
              var ifd0 = tiffStart + firstIfdOff;
              if (ifd0 + 2 > view.byteLength) return null;
              var count0 = view.getUint16(ifd0, le);
              var gpsIfdPtr = 0;
              for (var i = 0; i < count0; i++) {
                var eOff = ifd0 + 2 + i * 12;
                if (eOff + 12 > view.byteLength) break;
                if (view.getUint16(eOff, le) === 0x8825) {
                  gpsIfdPtr = view.getUint32(eOff + 8, le);
                  break;
                }
              }
              if (!gpsIfdPtr) return null;
              var gpsIfd = tiffStart + gpsIfdPtr;
              if (gpsIfd + 2 > view.byteLength) return null;
              var gCount = view.getUint16(gpsIfd, le);
              var latRef = "N";
              var lonRef = "E";
              var altRef = 0;
              var latDms = null;
              var lonDms = null;
              var altVal = null;

              function readRationals(entryOff, expectedCount) {
                var valOff = tiffStart + view.getUint32(entryOff + 8, le);
                if (valOff + expectedCount * 8 > view.byteLength) return null;
                var out = [];
                for (var r = 0; r < expectedCount; r++) {
                  var num = view.getUint32(valOff + r * 8, le);
                  var den = view.getUint32(valOff + r * 8 + 4, le);
                  out.push(den ? num / den : 0);
                }
                return out;
              }

              for (var g = 0; g < gCount; g++) {
                var ge = gpsIfd + 2 + g * 12;
                if (ge + 12 > view.byteLength) break;
                var tag = view.getUint16(ge, le);
                if (tag === 0x0001) {
                  var ch1 = String.fromCharCode(view.getUint8(ge + 8));
                  if (ch1 === "S" || ch1 === "N") latRef = ch1;
                } else if (tag === 0x0002) {
                  latDms = readRationals(ge, 3);
                } else if (tag === 0x0003) {
                  var ch3 = String.fromCharCode(view.getUint8(ge + 8));
                  if (ch3 === "W" || ch3 === "E") lonRef = ch3;
                } else if (tag === 0x0004) {
                  lonDms = readRationals(ge, 3);
                } else if (tag === 0x0005) {
                  altRef = view.getUint8(ge + 8);
                } else if (tag === 0x0006) {
                  var ar = readRationals(ge, 1);
                  if (ar && ar.length) altVal = altRef === 1 ? -ar[0] : ar[0];
                }
              }

              if (latDms && lonDms) {
                var lat = latDms[0] + latDms[1] / 60 + latDms[2] / 3600;
                var lon = lonDms[0] + lonDms[1] / 60 + lonDms[2] / 3600;
                if (latRef === "S") lat = -lat;
                if (lonRef === "W") lon = -lon;
                if (isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (Math.abs(lat) > 0.0001 || Math.abs(lon) > 0.0001)) {
                  return { lat: lat, lon: lon, alt: altVal };
                }
              }
              return null;
            }
          }
          pos += 2 + segLen;
        }
      } catch (e) {}
      return null;
    }).catch(function() { return null; });
  }

  // =========================================================================
  // 1. GPS MAP CAMERA (STAGE 6: VILLAGE STAMP, GEOCODER PROXY & BRANDING)
  // =========================================================================
  var GPS_MAP_STYLE_KEY = "oneora_gps_map_style_v1";
  var GPS_POS_KEY = "oneora_gps_pos_v1";
  var GPS_SIZE_KEY = "oneora_gps_size_v1";
  var GPS_MANUAL_PLACE_KEY = "oneora_gps_manual_place_v1";
  var GPS_BRAND_POS_KEY = "oneora_gps_brand_pos_v1";
  var GPS_BRAND_SIZE_KEY = "oneora_gps_brand_size_v1";
  var GPS_BRAND_HIDE_KEY = "oneora_gps_brand_hide_v1";
  var gpsState = {
    stream: null,
    track: null,
    facingMode: "environment", // environment | user
    gridOn: false,
    torchOn: false,
    timerSec: 0, // 0 | 3 | 5 | 10
    countdownTimer: null,
    countdownLeft: 0,
    template: (function() {
      var t = "";
      try { t = localStorage.getItem(GPS_TPL_KEY) || "classic"; } catch (e) {}
      return ["classic", "minimal", "field"].indexOf(t) >= 0 ? t : "classic";
    })(),
    position: (function() {
      var p = "";
      try { p = localStorage.getItem(GPS_POS_KEY) || "bottom"; } catch (e) {}
      return ["bottom", "top"].indexOf(p) >= 0 ? p : "bottom";
    })(),
    stampSize: (function() {
      var s = "";
      try { s = localStorage.getItem(GPS_SIZE_KEY) || "medium"; } catch (e) {}
      return ["small", "medium", "large"].indexOf(s) >= 0 ? s : "medium";
    })(),
    mapStyle: (function() {
      var m = "";
      try { m = localStorage.getItem(GPS_MAP_STYLE_KEY) || "normal"; } catch (e) {}
      return ["normal", "satellite"].indexOf(m) >= 0 ? m : "normal";
    })(),
    brandPos: (function() {
      var bp = "";
      try { bp = localStorage.getItem(GPS_BRAND_POS_KEY) || "top-right"; } catch (e) {}
      return ["top-left", "top-right", "bottom-left", "bottom-right"].indexOf(bp) >= 0 ? bp : "top-right";
    })(),
    brandSize: (function() {
      var bs = "";
      try { bs = localStorage.getItem(GPS_BRAND_SIZE_KEY) || "medium"; } catch (e) {}
      return ["small", "medium", "large"].indexOf(bs) >= 0 ? bs : "medium";
    })(),
    hideBrand: (function() {
      try { return localStorage.getItem(GPS_BRAND_HIDE_KEY) === "1"; } catch (e) { return false; }
    })(),
    note: (function() {
      try { return localStorage.getItem(GPS_NOTE_KEY) || ""; } catch (e) { return ""; }
    })(),
    manualPlace: (function() {
      try { return localStorage.getItem(GPS_MANUAL_PLACE_KEY) || ""; } catch (e) { return ""; }
    })(),
    showAddress: true,
    showMapThumb: true,
    showTelemetry: true,
    watchId: null,
    watchActive: false,
    lastWatchStartAt: 0,
    locStatus: "idle", // idle | waiting | ready | denied | gps_off | apk_update | unsupported
    locError: "",
    lat: null,
    lon: null,
    alt: null,
    accuracy: null,
    heading: null,
    lastFixAt: 0,
    staleCachedFix: null,
    pendingAutoCamAt: 0,
    fixWaiters: [],
    processingCapture: false,
    village: "",
    district: "",
    state: "",
    country: "",
    headline: "",
    address: "",
    lastGeocodeKey: "",
    mapTileImg: null,
    mapTileUrl: "",
    mapTileReady: false,
    mapPinFracX: 0.5,
    mapPinFracY: 0.5,
    orientHandler: null,
    clockTimer: null,
    focusTimer: null,
    fullOpen: false,
    sheetOpen: false,
    viewerIndex: -1,
    viewerEditing: false,
    captures: [], // { id, dataUrl, origDataUrl, width, height, filename, timeStr, coordsStr, address, meta }
    camError: ""
  };

  function getActiveLangCode() {
    try {
      if (global.OneoraI18n && typeof global.OneoraI18n.getLang === "function") {
        var l = String(global.OneoraI18n.getLang() || "en").toLowerCase();
        if (l === "bn" || l === "hi") return l;
      }
    } catch (e) {}
    return "en";
  }

  function getCanvasFontFamily() {
    return "'Noto Sans Bengali', 'Noto Sans Devanagari', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";
  }

  function canHideOneoraBrand() {
    try {
      if (!global.OneoraMonetization) return false;
      var subOn = typeof global.OneoraMonetization.isSubscriptionEnabled === "function" && global.OneoraMonetization.isSubscriptionEnabled();
      var entitled = typeof global.OneoraMonetization.hasFeature === "function" && global.OneoraMonetization.hasFeature("no_watermark");
      return Boolean(subOn && entitled);
    } catch (e) {
      return false;
    }
  }

  function shouldShowOneoraBrand(overrideHide) {
    if (!canHideOneoraBrand()) return true;
    var flag = overrideHide !== undefined ? Boolean(overrideHide) : Boolean(gpsState.hideBrand);
    return !flag;
  }

  function setManualPlaceAndPersist(val) {
    gpsState.manualPlace = String(val || "").slice(0, 90);
    try {
      if (gpsState.manualPlace.trim()) localStorage.setItem(GPS_MANUAL_PLACE_KEY, gpsState.manualPlace);
      else localStorage.removeItem(GPS_MANUAL_PLACE_KEY);
    } catch (e) {}
  }

  function buildOneoraBrandSvg(sizePx) {
    var sz = sizePx || 16;
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + sz + '" height="' + sz + '" viewBox="0 0 512 512" fill="none" class="shrink-0">' +
        '<rect width="512" height="512" rx="118" fill="#10152A"/>' +
        '<path d="M256 106L114 248C104.6 257.4 104.6 272.6 114 282L238 406C247.4 415.4 262.6 415.4 272 406L302 376L218 292C205.5 279.5 205.5 259.2 218 246.7L294 170.7L256 106Z" fill="#6D72F6"/>' +
        '<path d="M240 106C249.4 96.6 264.6 96.6 274 106L398 230C407.4 239.4 407.4 254.6 398 264L256 406L218 341.3L294 265.3C306.5 252.8 306.5 232.5 294 220L210 136L240 106Z" fill="#E6ECFF"/>' +
        '<path d="M256 218L294 256L256 294L218 256L256 218Z" fill="#10152A"/>' +
        '<path d="M256 234L278 256L256 278L234 256L256 234Z" fill="#7457E8"/>' +
      '</svg>'
    );
  }

  function drawOneoraNexusIconCanvas(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    var s = size / 512;
    ctx.scale(s, s);
    // Squircle badge
    ctx.fillStyle = "#10152A";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(0, 0, 512, 512, 118);
    else ctx.rect(0, 0, 512, 512);
    ctx.fill();
    // Left facet
    ctx.fillStyle = "#6D72F6";
    ctx.beginPath();
    ctx.moveTo(256, 106);
    ctx.lineTo(114, 248);
    ctx.quadraticCurveTo(104.6, 265, 114, 282);
    ctx.lineTo(238, 406);
    ctx.quadraticCurveTo(255, 415.4, 272, 406);
    ctx.lineTo(302, 376);
    ctx.lineTo(218, 292);
    ctx.quadraticCurveTo(205.5, 269, 218, 246.7);
    ctx.lineTo(294, 170.7);
    ctx.closePath();
    ctx.fill();
    // Right facet
    ctx.fillStyle = "#E6ECFF";
    ctx.beginPath();
    ctx.moveTo(240, 106);
    ctx.quadraticCurveTo(257, 96.6, 274, 106);
    ctx.lineTo(398, 230);
    ctx.quadraticCurveTo(407.4, 247, 398, 264);
    ctx.lineTo(256, 406);
    ctx.lineTo(218, 341.3);
    ctx.lineTo(294, 265.3);
    ctx.quadraticCurveTo(306.5, 242.6, 294, 220);
    ctx.lineTo(210, 136);
    ctx.closePath();
    ctx.fill();
    // Inner aperture + nexus core
    ctx.fillStyle = "#10152A";
    ctx.beginPath();
    ctx.moveTo(256, 218); ctx.lineTo(294, 256); ctx.lineTo(256, 294); ctx.lineTo(218, 256); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#7457E8";
    ctx.beginPath();
    ctx.moveTo(256, 234); ctx.lineTo(278, 256); ctx.lineTo(256, 278); ctx.lineTo(234, 256); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function headingDirLabel(deg) {
    if (deg == null || !isFinite(deg)) return "—";
    var dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    var norm = ((deg % 360) + 360) % 360;
    return Math.round(norm) + "° " + dirs[Math.round(norm / 45) % 8];
  }

  function latLonToTileInfo(lat, lon, zoom) {
    var clampedLat = clamp(lat, -85.0511, 85.0511);
    var latRad = clampedLat * Math.PI / 180;
    var n = Math.pow(2, zoom);
    var xFloat = (lon + 180) / 360 * n;
    var yFloat = (1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2 * n;
    var x = Math.floor(xFloat);
    var y = Math.floor(yFloat);
    return {
      x: x,
      y: y,
      z: zoom,
      fracX: clamp(xFloat - x, 0.08, 0.92),
      fracY: clamp(yFloat - y, 0.08, 0.92)
    };
  }

  function buildMapTileUrl(tile) {
    // Stage 4: NEVER load unconfigured Carto/Esri tiles that return "API KEY REQUIRED".
    // Real map tiles load ONLY when MAP_TILE_URL / proxy provider is explicitly configured.
    if (global.OneoraGpsPro && typeof global.OneoraGpsPro.getTileUrl === "function") {
      return global.OneoraGpsPro.getTileUrl(tile) || "";
    }
    return "";
  }

  function loadMapThumbnail(lat, lon) {
    if (!gpsState.showMapThumb || lat == null || lon == null || !navigator.onLine) {
      gpsState.mapTileUrl = "";
      gpsState.mapTileReady = false;
      updateGpsOverlay();
      return;
    }
    var tile = latLonToTileInfo(lat, lon, 16);
    gpsState.mapPinFracX = tile.fracX;
    gpsState.mapPinFracY = tile.fracY;
    var url = buildMapTileUrl(tile, gpsState.mapStyle);
    if (!url) {
      gpsState.mapTileUrl = "";
      gpsState.mapTileImg = null;
      gpsState.mapTileReady = false;
      updateGpsOverlay();
      return;
    }
    var cached = global.OneoraGpsPro && typeof global.OneoraGpsPro.getCachedTile === "function"
      ? global.OneoraGpsPro.getCachedTile(url)
      : null;
    if (cached) {
      gpsState.mapTileUrl = url;
      gpsState.mapTileImg = cached;
      gpsState.mapTileReady = true;
      updateGpsOverlay();
      return;
    }
    if (url === gpsState.mapTileUrl && gpsState.mapTileReady) {
      updateGpsOverlay();
      return;
    }
    gpsState.mapTileUrl = url;
    gpsState.mapTileReady = false;

    var img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = function() {
      if (gpsState.mapTileUrl !== url) return;
      if (global.OneoraGpsPro && typeof global.OneoraGpsPro.cacheTile === "function") {
        global.OneoraGpsPro.cacheTile(url, img);
      }
      gpsState.mapTileImg = img;
      gpsState.mapTileReady = true;
      updateGpsOverlay();
    };
    img.onerror = function() {
      if (gpsState.mapTileUrl !== url) return;
      gpsState.mapTileReady = false;
      updateGpsOverlay();
    };
    img.src = url;
  }

  function resolveGeocoderEndpointUrl(lat, lon, lang) {
    var base = "";
    try {
      if (global.OneoraConfig && typeof global.OneoraConfig.getGeocoderUrl === "function") {
        base = global.OneoraConfig.getGeocoderUrl();
      } else if (global.GEOCODER_URL) {
        base = String(global.GEOCODER_URL);
      }
    } catch (e) {}
    if (!base) {
      if (global.OneoraConfig && typeof global.OneoraConfig.isInstalledAppContext === "function" && global.OneoraConfig.isInstalledAppContext()) {
        return "";
      }
      base = "/api/geocode/reverse";
    }
    var rLat = Number(lat).toFixed(4);
    var rLon = Number(lon).toFixed(4);
    if (base.indexOf("{lat}") >= 0 || base.indexOf("{lon}") >= 0) {
      return base
        .replace(/\{lat\}/g, encodeURIComponent(rLat))
        .replace(/\{lon\}/g, encodeURIComponent(rLon))
        .replace(/\{lang\}/g, encodeURIComponent(lang));
    }
    var sep = base.indexOf("?") >= 0 ? "&" : "?";
    return base + sep + "lat=" + encodeURIComponent(rLat) + "&lon=" + encodeURIComponent(rLon) + "&lang=" + encodeURIComponent(lang);
  }

  function normalizeClientGeoResponse(data) {
    if (!data || typeof data !== "object") return null;
    var a = data.address && typeof data.address === "object" ? data.address : {};
    var village = String(
      data.village || data.locality ||
      a.village || a.hamlet || a.town || a.suburb || a.neighbourhood || a.quarter || a.city_district || a.city || ""
    ).trim();
    var district = String(
      data.district || a.state_district || a.county || a.district ||
      (a.city && a.city !== village ? a.city : "") || ""
    ).trim();
    if (district && village && district.toLowerCase() === village.toLowerCase()) district = "";
    var state = String(data.state || a.state || a.region || "").trim();
    var country = String(data.country || a.country || "").trim();
    var road = String(data.road || a.road || "").trim();
    var headParts = [village, district, state].filter(Boolean);
    var dedupHead = [];
    for (var i = 0; i < headParts.length; i++) {
      if (dedupHead.indexOf(headParts[i]) === -1) dedupHead.push(headParts[i]);
    }
    var headline = String(data.headline || dedupHead.join(", ")).trim();
    var fullAddr = typeof data.address === "string"
      ? data.address.trim()
      : String(data.display_name || dedupHead.concat(country ? [country] : []).join(", ")).trim();
    if (!village && !district && !state && !fullAddr) return null;
    return {
      village: village,
      district: district,
      state: state,
      country: country,
      road: road,
      headline: headline,
      addr: fullAddr,
      at: Date.now()
    };
  }

  function fetchReverseGeocodeForCoords(lat, lon) {
    if (lat == null || lon == null || !isFinite(Number(lat)) || !isFinite(Number(lon))) {
      return Promise.resolve(null);
    }
    var lang = getActiveLangCode();
    var key = Number(lat).toFixed(4) + "," + Number(lon).toFixed(4) + ":" + lang;
    var cache = loadJson(GPS_GEO_CACHE_KEY, {});
    if (cache[key] && (cache[key].village || cache[key].district || cache[key].state || cache[key].addr)) {
      return Promise.resolve(cache[key]);
    }
    if (navigator && navigator.onLine === false) {
      return Promise.resolve(null);
    }
    var url = resolveGeocoderEndpointUrl(lat, lon, lang);
    if (!url) return Promise.resolve(null);

    var fetcher = (global.OneoraConfig && typeof global.OneoraConfig.apiFetch === "function")
      ? global.OneoraConfig.apiFetch(url, { retries: 1, timeoutMs: 8500 }).then(function(res) {
          return res && res.ok ? res.data : null;
        })
      : fetch(url, { headers: { Accept: "application/json" } }).then(function(res) {
          return res && res.ok ? res.json() : null;
        });

    return fetcher.then(function(raw) {
      var norm = normalizeClientGeoResponse(raw);
      if (!norm) return null;
      var c = loadJson(GPS_GEO_CACHE_KEY, {});
      var keys = Object.keys(c);
      if (keys.length >= 60) delete c[keys[0]];
      c[key] = norm;
      saveJson(GPS_GEO_CACHE_KEY, c);
      return norm;
    }).catch(function() {
      return null;
    });
  }

  function reverseGeocodeCached(lat, lon) {
    if (!gpsState.showAddress || lat == null || lon == null) return;
    var lang = getActiveLangCode();
    var key = Number(lat).toFixed(4) + "," + Number(lon).toFixed(4) + ":" + lang;
    if (key === gpsState.lastGeocodeKey && (gpsState.village || gpsState.address || gpsState.headline)) return;
    gpsState.lastGeocodeKey = key;

    fetchReverseGeocodeForCoords(lat, lon).then(function(info) {
      if (!info) {
        updateGpsOverlay();
        return;
      }
      gpsState.village = info.village || "";
      gpsState.district = info.district || "";
      gpsState.state = info.state || "";
      gpsState.country = info.country || "";
      gpsState.headline = info.headline || "";
      gpsState.address = info.addr || "";
      saveLastGpsFix();
      updateGpsStatusPills();
      updateGpsOverlay();
    });
  }

  function formatGpsReadableDate(now) {
    var days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var hr24 = now.getHours();
    var ampm = hr24 >= 12 ? "PM" : "AM";
    var hr12 = hr24 % 12 || 12;
    var tzMin = -now.getTimezoneOffset();
    var tzSign = tzMin >= 0 ? "+" : "-";
    var tzH = pad2(Math.floor(Math.abs(tzMin) / 60));
    var tzM = pad2(Math.abs(tzMin) % 60);
    return days[now.getDay()] + ", " + pad2(now.getDate()) + " " + months[now.getMonth()] + " " + now.getFullYear() +
      " " + pad2(hr12) + ":" + pad2(now.getMinutes()) + ":" + pad2(now.getSeconds()) + " " + ampm +
      " GMT" + tzSign + tzH + ":" + tzM;
  }

  function openAndroidOrGuideLocationSettings() {
    try {
      if (gpsState.locStatus === "gps_off" && global.AndroidBridge && typeof global.AndroidBridge.openLocationSettings === "function") {
        global.AndroidBridge.openLocationSettings();
        return;
      }
      if (gpsState.locStatus === "apk_update") {
        showToast(
          "Update ONEORA APK Required",
          "Your installed APK does not include Android Location permission yet. Download and install the latest ONEORA APK from GitHub Releases.",
          "warning"
        );
        return;
      }
      if (global.AndroidBridge && typeof global.AndroidBridge.openAppSettings === "function") {
        global.AndroidBridge.openAppSettings();
        return;
      }
      if (global.OneoraNative && typeof global.OneoraNative.call === "function" && global.OneoraNative.has("openAppSettings")) {
        global.OneoraNative.call("openAppSettings");
        return;
      }
    } catch (e) {}
    showToast(
      tr("gpsSettingsTitle", "Enable Location Permission"),
      tr("gpsSettingsSteps", "Open Phone Settings -> Apps -> ONEORA (or Browser Site Settings) -> Permissions -> Location -> Allow."),
      "info"
    );
  }

  function closeGpsPermissionSheet() {
    if (global.OneoraNav) global.OneoraNav.remove("sheet:gpsPerm");
    var el = document.getElementById("oneoraGpsPermSheet");
    if (el) el.remove();
  }

  function openGpsPermissionSheet(forceRetryHint) {
    closeGpsPermissionSheet();
    var bridge = global.AndroidBridge || null;
    var isNativeApk = Boolean(bridge && typeof bridge.hasLocationPermission === "function");
    var isGpsOff = gpsState.locStatus === "gps_off";

    var titleTxt = tr("gpsPermTitle", "Location Access Needed");
    var subTxt = tr("gpsPermSubtitle", "Required to stamp accurate coordinates on your photo.");
    var closeLabel = tr("gpsPermClose", "Close");
    var retryLabel = tr("gpsPermRetry", "Retry");

    var bodyHtml = "";
    var primaryBtnHtml = "";
    if (isNativeApk) {
      var nativeMsg = isGpsOff
        ? tr("gpsPermGpsOffBody", "Turn on Phone Location / GPS to stamp live coordinates.")
        : tr("gpsPermNativeBody", "Allow Location permission in the Android dialog so ONEORA can stamp your coordinates.");
      var primaryTxt = isGpsOff
        ? tr("gpsPermOpenSettings", "Open Settings")
        : (gpsState._nativePermBlocked ? tr("gpsPermOpenSettings", "Open Settings") : tr("gpsPermEnableNative", "Allow Location"));
      bodyHtml =
        '<div class="rounded-2xl bg-[#E6F7FA] dark:bg-[#133238] border border-[#0E7490]/20 p-3.5 text-xs font-semibold text-[#164E63] dark:text-[#BAE6FD] leading-relaxed">' +
          escHtml(nativeMsg) +
        '</div>';
      primaryBtnHtml =
        '<button type="button" id="oneoraGpsPermSheetPrimaryBtn" class="w-full min-h-[46px] px-4 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold shadow-sm active:scale-95 transition">' +
          escHtml(primaryTxt) +
        '</button>' +
        '<button type="button" id="oneoraGpsPermSheetRetryBtn" class="w-full min-h-[44px] px-4 rounded-full border border-[var(--oneora-border)] bg-white dark:bg-[#221C35] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] active:scale-95 transition">' +
          escHtml(retryLabel) +
        '</button>';
    } else {
      var browserSteps = tr("gpsPermBrowserSteps", "Tap the lock icon in the address bar and allow Location");
      bodyHtml =
        '<div class="rounded-2xl bg-[#E6F7FA] dark:bg-[#133238] border border-[#0E7490]/20 p-3.5 flex items-start gap-2.5">' +
          '<span class="w-8 h-8 rounded-xl bg-white dark:bg-[#1D464D] text-[#0E7490] dark:text-[#67E8F9] flex items-center justify-center shrink-0 shadow-xs">' +
            '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>' +
          '</span>' +
          '<p class="text-xs font-bold text-[#164E63] dark:text-[#BAE6FD] leading-relaxed">' + escHtml(browserSteps) + '</p>' +
        '</div>';
      primaryBtnHtml =
        '<button type="button" id="oneoraGpsPermSheetRetryBtn" class="w-full min-h-[46px] px-4 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold shadow-sm active:scale-95 transition">' +
          escHtml(retryLabel) +
        '</button>';
    }

    var sheet = document.createElement("div");
    sheet.id = "oneoraGpsPermSheet";
    sheet.className = "fixed inset-0 z-[144] pastel-sheet-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4";
    sheet.setAttribute("data-oneora-sheet", "1");
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.setAttribute("aria-label", titleTxt);
    sheet.innerHTML =
      '<div id="oneoraGpsPermSheetBackdrop" class="absolute inset-0 bg-black/55 backdrop-blur-xs"></div>' +
      '<div class="pastel-sheet relative z-10 w-full max-w-md bg-[var(--oneora-surface)] text-[#2B2236] dark:text-[#F5EEFF] rounded-t-[28px] sm:rounded-[28px] border border-[var(--oneora-border)] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl space-y-4">' +
        '<div class="w-10 h-1 rounded-full bg-[#D9D0EA] dark:bg-[#3A2E5C] mx-auto -mt-1"></div>' +
        '<div class="flex items-start justify-between gap-3">' +
          '<div class="flex items-center gap-3 min-w-0">' +
            '<span class="w-11 h-11 rounded-2xl bg-[#CCF2F4] dark:bg-[#16363A] text-[#0E7490] dark:text-[#67E8F9] flex items-center justify-center shrink-0">' +
              '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>' +
            '</span>' +
            '<div class="min-w-0">' +
              '<h3 class="text-base font-extrabold leading-snug">' + escHtml(titleTxt) + '</h3>' +
              '<p class="text-xs font-semibold text-[#5C506B] dark:text-[#C5B9DA] mt-0.5 leading-snug">' + escHtml(subTxt) + '</p>' +
            '</div>' +
          '</div>' +
          '<button type="button" id="oneoraGpsPermSheetCloseBtn" aria-label="' + escHtml(closeLabel) + '" class="min-w-[44px] min-h-[44px] w-11 h-11 rounded-full bg-[var(--oneora-bg)] border border-[var(--oneora-border)] text-[#2B2236] dark:text-[#F5EEFF] font-extrabold inline-flex items-center justify-center shrink-0 active:scale-95 transition">✕</button>' +
        '</div>' +
        bodyHtml +
        '<p id="oneoraGpsPermSheetHint" class="' + (forceRetryHint ? "" : "hidden ") + 'text-[11px] font-bold text-amber-700 dark:text-amber-300 leading-snug">' +
          escHtml(gpsState.locError || tr("gpsDeniedMsg", "Location permission is still blocked.")) +
        '</p>' +
        '<div class="space-y-2">' +
          primaryBtnHtml +
          '<button type="button" id="oneoraGpsPermSheetDismissBtn" class="w-full min-h-[44px] px-4 rounded-full border border-[var(--oneora-border)] text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] active:scale-95 transition">' +
            escHtml(closeLabel) +
          '</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(sheet);
    if (global.OneoraNav) {
      global.OneoraNav.push("sheet:gpsPerm", closeGpsPermissionSheet, { kind: "sheet", elementId: "oneoraGpsPermSheet" });
    }

    var backdrop = document.getElementById("oneoraGpsPermSheetBackdrop");
    var closeBtn = document.getElementById("oneoraGpsPermSheetCloseBtn");
    var dismissBtn = document.getElementById("oneoraGpsPermSheetDismissBtn");
    if (backdrop) backdrop.addEventListener("click", closeGpsPermissionSheet);
    if (closeBtn) closeBtn.addEventListener("click", closeGpsPermissionSheet);
    if (dismissBtn) dismissBtn.addEventListener("click", closeGpsPermissionSheet);

    var primaryBtn = document.getElementById("oneoraGpsPermSheetPrimaryBtn");
    if (primaryBtn) primaryBtn.addEventListener("click", function() {
      haptic("light");
      if (isGpsOff || gpsState._nativePermBlocked) {
        openAndroidOrGuideLocationSettings();
      } else if (bridge && typeof bridge.requestLocationPermission === "function") {
        gpsState._nativePermAsked = true;
        bridge.requestLocationPermission();
      } else {
        openAndroidOrGuideLocationSettings();
      }
    });

    var retryBtn = document.getElementById("oneoraGpsPermSheetRetryBtn");
    if (retryBtn) retryBtn.addEventListener("click", function() {
      haptic("light");
      var hintEl = document.getElementById("oneoraGpsPermSheetHint");
      if (hintEl) hintEl.classList.add("hidden");
      if (isNativeApk) {
        gpsState._nativePermAsked = false;
        gpsState.watchActive = false;
        startGpsLocation(true);
        return;
      }
      if (!navigator || !navigator.geolocation) {
        if (hintEl) {
          hintEl.textContent = tr("gpsUnsupported", "Geolocation is not supported on this device/browser.");
          hintEl.classList.remove("hidden");
        }
        return;
      }
      retryBtn.disabled = true;
      navigator.geolocation.getCurrentPosition(
        function(pos) {
          retryBtn.disabled = false;
          if (pos && pos.coords) {
            applyGpsFix(pos.coords.latitude, pos.coords.longitude, pos.coords.altitude, pos.coords.accuracy, pos.coords.heading);
            closeGpsPermissionSheet();
          }
          startGpsLocation(true);
        },
        function(err) {
          retryBtn.disabled = false;
          if (err && err.code === 1) {
            gpsState.locStatus = "denied";
            gpsState.locError = tr("gpsBrowserSteps", "Tap the lock icon in the address bar and allow Location");
          } else {
            gpsState.locStatus = "waiting";
            gpsState.locError = tr("gpsTimeoutMsg", "Waiting for GPS lock…");
          }
          updateGpsStatusPills();
          if (hintEl) {
            hintEl.textContent = gpsState.locError;
            hintEl.classList.remove("hidden");
          }
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 }
      );
    });
  }

  function saveLastGpsFix() {
    if (gpsState.lat == null || gpsState.lon == null) return;
    saveJson(GPS_LAST_FIX_KEY, {
      lat: gpsState.lat,
      lon: gpsState.lon,
      alt: gpsState.alt,
      accuracy: gpsState.accuracy,
      heading: gpsState.heading,
      village: gpsState.village || "",
      district: gpsState.district || "",
      state: gpsState.state || "",
      country: gpsState.country || "",
      headline: gpsState.headline || "",
      address: gpsState.address || "",
      ts: gpsState.lastFixAt || Date.now()
    });
  }

  function loadCachedGpsFixFallback() {
    var cached = loadJson(GPS_LAST_FIX_KEY, null);
    if (!cached || cached.lat == null || cached.lon == null) return;
    var ageMs = Date.now() - Number(cached.ts || 0);
    if (ageMs <= 48 * 60 * 60 * 1000) {
      gpsState.staleCachedFix = cached;
    }
    if (gpsState.lat != null && gpsState.lon != null) return;
    if (ageMs > 15 * 60 * 1000) return;
    gpsState.lat = Number(cached.lat);
    gpsState.lon = Number(cached.lon);
    if (cached.alt != null) gpsState.alt = Number(cached.alt);
    if (cached.accuracy != null) gpsState.accuracy = Number(cached.accuracy);
    if (cached.heading != null) gpsState.heading = Number(cached.heading);
    if (cached.village && !gpsState.village) gpsState.village = String(cached.village);
    if (cached.district && !gpsState.district) gpsState.district = String(cached.district);
    if (cached.state && !gpsState.state) gpsState.state = String(cached.state);
    if (cached.country && !gpsState.country) gpsState.country = String(cached.country);
    if (cached.headline && !gpsState.headline) gpsState.headline = String(cached.headline);
    if (cached.address && !gpsState.address) gpsState.address = String(cached.address);
    gpsState.lastFixAt = Number(cached.ts || 0);
    gpsState.locStatus = "ready";
    reverseGeocodeCached(gpsState.lat, gpsState.lon);
    loadMapThumbnail(gpsState.lat, gpsState.lon);
  }

  function pollNativeLocationOnce() {
    var bridge = global.AndroidBridge || null;
    if (!bridge || typeof bridge.getNativeLocationJson !== "function") return false;
    try {
      var rawLoc = bridge.getNativeLocationJson();
      if (rawLoc) {
        var parsed = JSON.parse(rawLoc);
        if (parsed && parsed.lat != null && parsed.lon != null) {
          applyGpsFix(parsed.lat, parsed.lon, parsed.altitude, parsed.accuracy, parsed.heading);
          return gpsState.lat != null && gpsState.lon != null;
        }
      }
    } catch (e) {}
    return false;
  }

  function flushGpsFixWaiters() {
    if (!gpsState.fixWaiters || !gpsState.fixWaiters.length) return;
    var list = gpsState.fixWaiters.slice();
    gpsState.fixWaiters = [];
    for (var i = 0; i < list.length; i++) {
      try { list[i](gpsState.lat != null && gpsState.lon != null); } catch (e) {}
    }
  }

  function waitForGpsFixIfNeeded(maxWaitMs, photoFileOpt) {
    loadCachedGpsFixFallback();
    var hasFresh = gpsState.lat != null && gpsState.lon != null && (Date.now() - (gpsState.lastFixAt || 0) < 120000);
    if (hasFresh) return Promise.resolve(true);

    pollNativeLocationOnce();
    if (gpsState.lat != null && gpsState.lon != null) return Promise.resolve(true);

    var exifPromise = photoFileOpt
      ? parseExifGpsFromBlob(photoFileOpt).then(function(exifGps) {
          if (exifGps && exifGps.lat != null && exifGps.lon != null && gpsState.lat == null) {
            applyGpsFix(exifGps.lat, exifGps.lon, exifGps.alt, null, null);
          }
          return Boolean(exifGps && exifGps.lat != null);
        })
      : Promise.resolve(false);

    startGpsLocation(false);

    if (gpsState.locStatus === "denied" || gpsState.locStatus === "gps_off" || gpsState.locStatus === "apk_update" || gpsState.locStatus === "unsupported") {
      return exifPromise.then(function() {
        return gpsState.lat != null && gpsState.lon != null;
      });
    }

    return new Promise(function(resolve) {
      var settled = false;
      var pollTimer = null;
      var statusTimer = null;
      var maxTimer = null;
      var done = function() {
        if (settled) return;
        settled = true;
        clearTimeout(maxTimer);
        clearTimeout(statusTimer);
        clearInterval(pollTimer);
        resolve(gpsState.lat != null && gpsState.lon != null);
      };
      gpsState.fixWaiters.push(done);
      exifPromise.then(function(gotExif) {
        if (gotExif && gpsState.lat != null) done();
      });
      pollTimer = setInterval(function() {
        if (pollNativeLocationOnce() || (gpsState.lat != null && gpsState.lon != null)) {
          done();
        }
      }, 350);
      statusTimer = setTimeout(function() {
        var txt = document.getElementById("oneoraGpsBusyText");
        if (txt && !settled) txt.textContent = "Checking Network, GPS & photo EXIF…";
      }, 2200);
      maxTimer = setTimeout(done, maxWaitMs || 7000);
    });
  }

  function applyGpsFix(lat, lon, alt, accuracy, heading) {
    if (lat == null || lon == null || !isFinite(Number(lat)) || !isFinite(Number(lon))) return;
    var nLat = Number(lat);
    var nLon = Number(lon);
    if (Math.abs(nLat) < 0.0001 && Math.abs(nLon) < 0.0001) return;
    var nAcc = (accuracy != null && isFinite(Number(accuracy))) ? Number(accuracy) : null;

    // Ignore much noisier coarse cell-tower updates if a tight fresh GPS fix arrived within 15s
    if (
      gpsState.lat != null &&
      gpsState.accuracy != null &&
      gpsState.accuracy <= 60 &&
      nAcc != null &&
      nAcc > Math.max(180, gpsState.accuracy * 3) &&
      (Date.now() - (gpsState.lastFixAt || 0) < 15000)
    ) {
      if (heading != null && isFinite(Number(heading))) gpsState.heading = Number(heading);
      return;
    }

    gpsState.locStatus = "ready";
    gpsState.locError = "";
    gpsState.lat = nLat;
    gpsState.lon = nLon;
    if (alt != null && isFinite(Number(alt))) gpsState.alt = Number(alt);
    if (nAcc != null) gpsState.accuracy = nAcc;
    if (heading != null && isFinite(Number(heading))) gpsState.heading = Number(heading);
    gpsState.lastFixAt = Date.now();
    // Preserve any remembered manual Village / Place entry so manual entry always overrides
    saveLastGpsFix();
    closeGpsPermissionSheet();
    updateGpsStatusPills();
    updateGpsOverlay();
    flushGpsFixWaiters();
    reverseGeocodeCached(gpsState.lat, gpsState.lon);
    loadMapThumbnail(gpsState.lat, gpsState.lon);
  }

  global.onOneoraNativeLocation = function(loc) {
    if (!loc || typeof loc !== "object") return;
    applyGpsFix(loc.lat, loc.lon, loc.altitude, loc.accuracy, loc.heading);
  };

  global.onOneoraNativeLocationResult = function(granted) {
    if (granted) {
      gpsState._nativePermAsked = true;
      gpsState._nativePermBlocked = false;
      gpsState.locStatus = gpsState.lat != null ? "ready" : "waiting";
      gpsState.locError = "";
      gpsState.watchActive = false;
      closeGpsPermissionSheet();
      updateGpsStatusPills();
      startGpsLocation(true);
      if (gpsState.pendingAutoCamAt && (Date.now() - gpsState.pendingAutoCamAt < 30000)) {
        gpsState.pendingAutoCamAt = 0;
        var tries = 0;
        var waitWarm = function() {
          tries += 1;
          pollNativeLocationOnce();
          if ((gpsState.lat != null && gpsState.lon != null) || tries >= 5) {
            triggerGpsSystemCamera();
          } else {
            setTimeout(waitWarm, 130);
          }
        };
        setTimeout(waitWarm, 150);
      }
    } else {
      gpsState.pendingAutoCamAt = 0;
      gpsState._nativePermBlocked = true;
      gpsState.locStatus = "denied";
      gpsState.locError = tr("gpsDeniedMsg", "Location permission denied. Tap to open Settings.");
      updateGpsStatusPills();
      updateGpsOverlay();
      flushGpsFixWaiters();
      openGpsPermissionSheet(true);
    }
  };

  function stopGpsCam() {
    if (gpsState.countdownTimer) {
      clearInterval(gpsState.countdownTimer);
      gpsState.countdownTimer = null;
      gpsState.countdownLeft = 0;
    }
    if (gpsState.clockTimer) {
      clearInterval(gpsState.clockTimer);
      gpsState.clockTimer = null;
    }
    if (gpsState.focusTimer) {
      clearTimeout(gpsState.focusTimer);
      gpsState.focusTimer = null;
    }
    if (gpsState.watchId !== null && navigator && navigator.geolocation) {
      try { navigator.geolocation.clearWatch(gpsState.watchId); } catch (e) {}
      gpsState.watchId = null;
    }
    gpsState.watchActive = false;
    try {
      if (global.AndroidBridge && typeof global.AndroidBridge.stopNativeLocationUpdates === "function") {
        global.AndroidBridge.stopNativeLocationUpdates();
      }
    } catch (e) {}
    if (gpsState.orientHandler) {
      global.removeEventListener("deviceorientationabsolute", gpsState.orientHandler, true);
      global.removeEventListener("deviceorientation", gpsState.orientHandler, true);
      gpsState.orientHandler = null;
    }
    if (gpsState.torchOn && global.OneoraNative && typeof global.OneoraNative.setTorch === "function") {
      try { global.OneoraNative.setTorch(false); } catch (e) {}
    }
    stopStream(gpsState.stream);
    gpsState.stream = null;
    gpsState.track = null;
    gpsState.torchOn = false;
    gpsState.fullOpen = false;
    gpsState.sheetOpen = false;
    closeGpsNoFixModal();
    closeGpsPermissionSheet();
    closeGpsCustomizeSheet();
    closeGpsPhotoViewer();
    if (global.OneoraNav) global.OneoraNav.remove("viewer:gpsFull");
    var modal = document.getElementById("oneoraGpsFullModal");
    if (modal) modal.remove();
    document.body.style.overflow = "";
  }

  function startGpsLocation(fromUserTap) {
    if (
      !fromUserTap &&
      gpsState.watchActive &&
      (Date.now() - gpsState.lastWatchStartAt < 8000) &&
      gpsState.locStatus !== "denied" &&
      gpsState.locStatus !== "gps_off"
    ) {
      if (gpsState.lat == null) pollNativeLocationOnce();
      return;
    }

    if (gpsState.watchId !== null && navigator && navigator.geolocation) {
      try { navigator.geolocation.clearWatch(gpsState.watchId); } catch (e) {}
      gpsState.watchId = null;
    }

    var bridge = global.AndroidBridge || null;
    var isLegacyApkWithoutLoc = !!(bridge && typeof bridge.hasLocationPermission !== "function");

    gpsState.lastWatchStartAt = Date.now();
    gpsState.locStatus = (gpsState.lat != null && gpsState.lon != null) ? "ready" : "waiting";
    gpsState.locError = "";
    updateGpsStatusPills();
    updateGpsOverlay();

    // 1. Native Android LocationManager path (fast, reliable on all Android WebViews)
    if (bridge && typeof bridge.hasLocationPermission === "function") {
      var hasPerm = false;
      try { hasPerm = !!bridge.hasLocationPermission(); } catch (e) {}

      if (!hasPerm) {
        gpsState.watchActive = false;
        if (typeof bridge.requestLocationPermission === "function") {
          try {
            if (!gpsState._nativePermAsked || fromUserTap) {
              gpsState._nativePermAsked = true;
              bridge.requestLocationPermission();
              return;
            }
          } catch (e) {}
        }
        gpsState.locStatus = "denied";
        gpsState.locError = tr("gpsDeniedMsg", "Location permission denied. Tap to open Settings.");
        updateGpsStatusPills();
        updateGpsOverlay();
        return;
      }

      // Permission granted: check if Phone GPS / Location toggle is ON
      if (typeof bridge.isDeviceLocationEnabled === "function") {
        try {
          if (!bridge.isDeviceLocationEnabled()) {
            gpsState.watchActive = false;
            gpsState.locStatus = "gps_off";
            gpsState.locError = "Phone Location/GPS is turned off. Tap to enable.";
            updateGpsStatusPills();
            updateGpsOverlay();
            return;
          }
        } catch (e) {}
      }

      // Immediately read cached native location for instant coordinates
      pollNativeLocationOnce();

      // Subscribe to live native GPS + Network + Fused updates
      if (typeof bridge.startNativeLocationUpdates === "function") {
        try { bridge.startNativeLocationUpdates(); } catch (e) {}
      }
    }

    // 2. Standard browser Geolocation API (runs in web browsers & as secondary source in WebView)
    if (!navigator || !navigator.geolocation) {
      if (gpsState.lat == null && !bridge) {
        gpsState.locStatus = "unsupported";
        gpsState.locError = tr("gpsUnsupported", "Geolocation is not supported on this device/browser.");
        updateGpsStatusPills();
      }
      gpsState.watchActive = Boolean(bridge);
      return;
    }

    gpsState.watchActive = true;

    // Fast parallel coarse/network fix (<600ms indoors) when no live fix exists yet
    if (gpsState.lat == null) {
      try {
        navigator.geolocation.getCurrentPosition(
          function(pos) {
            if (!pos || !pos.coords) return;
            applyGpsFix(pos.coords.latitude, pos.coords.longitude, pos.coords.altitude, pos.coords.accuracy, pos.coords.heading);
          },
          function() {},
          { enableHighAccuracy: false, maximumAge: 120000, timeout: 4500 }
        );
      } catch (eGeo) {}
    }

    gpsState.watchId = navigator.geolocation.watchPosition(
      function(pos) {
        if (!pos || !pos.coords) return;
        applyGpsFix(
          pos.coords.latitude,
          pos.coords.longitude,
          pos.coords.altitude,
          pos.coords.accuracy,
          pos.coords.heading
        );
      },
      function(err) {
        // If native Android LocationManager or coarse lock already gave a valid fix, ignore WebView errors
        if (gpsState.lat != null && gpsState.lon != null) return;
        var code = err ? err.code : 0;
        if (code === 1) {
          if (isLegacyApkWithoutLoc) {
            gpsState.locStatus = "apk_update";
            gpsState.locError = "Install latest ONEORA APK for Location permission.";
          } else {
            gpsState.locStatus = "denied";
            gpsState.locError = bridge
              ? tr("gpsDeniedMsg", "Location permission denied. Tap to open Settings.")
              : tr("gpsBrowserSteps", "Tap the lock icon in the address bar and allow Location");
          }
          gpsState.watchActive = false;
          if (!bridge && fromUserTap) openGpsPermissionSheet(true);
        } else if (code === 2) {
          gpsState.locStatus = "waiting";
          gpsState.locError = tr("gpsUnavailableMsg", "Searching for GPS signal…");
        } else {
          gpsState.locStatus = "waiting";
          gpsState.locError = tr("gpsTimeoutMsg", "Waiting for GPS lock…");
        }
        updateGpsStatusPills();
        updateGpsOverlay();
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
  }

  function startGpsCompass() {
    if (gpsState.orientHandler) return;
    gpsState.orientHandler = function(ev) {
      if (!ev) return;
      if (typeof ev.webkitCompassHeading === "number" && isFinite(ev.webkitCompassHeading)) {
        gpsState.heading = ev.webkitCompassHeading;
      } else if (typeof ev.alpha === "number" && isFinite(ev.alpha)) {
        gpsState.heading = (360 - ev.alpha) % 360;
      }
      updateGpsOverlay();
    };
    global.addEventListener("deviceorientationabsolute", gpsState.orientHandler, true);
    global.addEventListener("deviceorientation", gpsState.orientHandler, true);
  }

  function startGpsCameraStream() {
    stopStream(gpsState.stream);
    gpsState.stream = null;
    gpsState.track = null;
    gpsState.camError = "";
    updateGpsCamErrorOverlay();

    if (!hasMediaDevices()) {
      gpsState.camError = tr("camUnsupported", "Camera is not supported in this browser. You can still Stamp an existing Gallery photo.");
      updateGpsCamErrorOverlay();
      return;
    }

    var openStream = function() {
      navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: gpsState.facingMode }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false
      }).then(function(stream) {
        if (!gpsState.fullOpen || activeSub !== "gpscam") {
          stopStream(stream);
          return;
        }
        gpsState.stream = stream;
        gpsState.track = stream.getVideoTracks()[0] || null;
        var vid = document.getElementById("oneoraGpsVideo");
        if (vid) {
          vid.srcObject = stream;
          vid.style.transform = gpsState.facingMode === "user" ? "scaleX(-1)" : "none";
          vid.play().catch(function() {});
        }
        updateGpsCamErrorOverlay();
      }).catch(function(err) {
        var name = err && err.name ? err.name : "";
        gpsState.camError = (name === "NotAllowedError" || name === "PermissionDeniedError")
          ? tr("camPermDenied", "Camera permission denied. Allow camera access or import a Gallery photo to stamp.")
          : tr("camError", "Camera unavailable: ") + (err && err.message ? err.message : "No camera");
        updateGpsCamErrorOverlay();
      });
    };

    if (global.OneoraPermissions && typeof global.OneoraPermissions.explain === "function") {
      global.OneoraPermissions.explain("camera").then(function(res) {
        if (!gpsState.fullOpen || activeSub !== "gpscam") return;
        if (res && res.proceed) {
          openStream();
        } else {
          gpsState.camError = tr("camPermDenied", "Camera permission skipped. You can still import a Gallery photo to stamp.");
          updateGpsCamErrorOverlay();
        }
      }).catch(openStream);
      return;
    }
    openStream();
  }

  function getGpsStampLines(forCapture, metaOverride) {
    var m = metaOverride || {};
    var now = m.capturedAt ? new Date(Number(m.capturedAt)) : new Date();
    var dateStr = formatGpsReadableDate(now);
    var lat = m.lat !== undefined ? m.lat : gpsState.lat;
    var lon = m.lon !== undefined ? m.lon : gpsState.lon;
    var alt = m.alt !== undefined ? m.alt : gpsState.alt;
    var acc = m.accuracy !== undefined ? m.accuracy : gpsState.accuracy;
    var hdg = m.heading !== undefined ? m.heading : gpsState.heading;
    var showAddr = m.showAddress !== undefined ? Boolean(m.showAddress) : Boolean(gpsState.showAddress);
    var showMapThumb = m.showMapThumb !== undefined ? Boolean(m.showMapThumb) : Boolean(gpsState.showMapThumb);
    var showTelemetry = m.showTelemetry !== undefined ? Boolean(m.showTelemetry) : Boolean(gpsState.showTelemetry);
    var mapStyle = m.mapStyle || gpsState.mapStyle;
    var template = m.template || gpsState.template;
    var position = m.position || gpsState.position;
    var stampSize = m.stampSize || gpsState.stampSize;
    var brandPos = m.brandPos || gpsState.brandPos;
    var brandSize = m.brandSize || gpsState.brandSize;
    var showBrand = shouldShowOneoraBrand(m.hideBrand);

    var hasFix = lat != null && lon != null && isFinite(Number(lat)) && isFinite(Number(lon));
    var nLat = hasFix ? Number(lat) : null;
    var nLon = hasFix ? Number(lon) : null;

    var manualPlace = String(m.manualPlace !== undefined ? m.manualPlace : (gpsState.manualPlace || "")).trim();
    var autoVillage = String(m.village !== undefined ? m.village : (gpsState.village || "")).trim();
    var district = String(m.district !== undefined ? m.district : (gpsState.district || "")).trim();
    var state = String(m.state !== undefined ? m.state : (gpsState.state || "")).trim();
    var rawAddr = String(m.fullAddress !== undefined ? m.fullAddress : (gpsState.address || "")).trim();
    var rawHeadline = String(m.headline !== undefined ? m.headline : (gpsState.headline || "")).trim();
    var note = String(m.note !== undefined ? m.note : (gpsState.note || "")).trim();

    // Manual Village / Place entry ALWAYS overrides auto-geocoded village/locality
    var villageName = manualPlace || (showAddr ? autoVillage : "");
    var districtState = showAddr ? [district, state].filter(Boolean).join(", ") : "";
    if (!villageName && !districtState && showAddr && rawHeadline) {
      villageName = rawHeadline;
    }

    var villagePrefix = tr("gpsVillageLinePrefix", "Village / Locality");
    var villageLine = villageName
      ? (villagePrefix + ": " + villageName)
      : (hasFix && !forCapture ? (navigator && navigator.onLine === false ? tr("gpsOfflineManualTag", "Offline · Coordinates Only") : tr("gpsLocating", "Locating…")) : (hasFix ? tr("gpsOfflineManualTag", "Offline · Coordinates Only") : tr("gpsVillageLabel", "Village / Place")));
    var headline = villageName || districtState || rawHeadline || "";

    var latShort = tr("gpsCoordLatShort", "Lat");
    var lonShort = tr("gpsCoordLonShort", "Long");
    var latStr = hasFix ? nLat.toFixed(6) + "°" : "";
    var lonStr = hasFix ? nLon.toFixed(6) + "°" : "";
    var decStr = hasFix
      ? (latShort + " " + latStr + "  " + lonShort + " " + lonStr)
      : (forCapture ? (manualPlace || tr("gpsNoGps", "No GPS")) : tr("gpsWaitingShort", "Acquiring GPS…"));
    var rawCoords = hasFix ? (nLat.toFixed(6) + ", " + nLon.toFixed(6)) : (manualPlace || "");
    var dmsStr = hasFix ? (formatDmsString(nLat, true) + "  " + formatDmsString(nLon, false)) : "";
    var altStr = alt != null && isFinite(Number(alt)) ? Math.round(Number(alt)) + " m" : "—";
    var accStr = acc != null && isFinite(Number(acc)) ? "±" + Math.round(Number(acc)) + " m" : "—";
    var hdgStr = headingDirLabel(hdg);
    var brandText = "ONEORA GPS Map Camera";

    var extraAddress = "";
    if (showAddr && rawAddr) {
      if (rawAddr !== villageName && rawAddr !== districtState && rawAddr !== headline) {
        extraAddress = rawAddr;
      }
    }

    var pro = global.OneoraGpsPro;
    var projectName = m.project || (pro ? pro.getActiveProjectName() : "Default Project");
    var preset = pro ? pro.getPreset(projectName) : null;
    var plusCode = (hasFix && pro) ? pro.encodePlusCode(nLat, nLon, 10) : "";
    var tzStr = pro ? pro.getTimeZoneShort() : "";
    var sensors = pro ? pro.readHardwareSensors() : { magUt: null, pressureHpa: null };
    var weatherStr = (hasFix && pro && preset && preset.showWeather) ? pro.getCachedWeatherString(nLat, nLon) : "";
    var photoNumber = m.photoNumber || (preset ? preset.nextNumber : 1);
    var personName = m.person !== undefined ? String(m.person || "") : (preset ? String(preset.person || "") : "");
    var effectiveTpl = m.template || (preset ? preset.template : template);
    if (effectiveTpl === "field") effectiveTpl = "report";
    var effectiveTheme = m.theme || (preset ? preset.theme : "dark");
    var effectiveNote = note || (preset && preset.keepSameNote ? String(preset.note || "") : "");
    var effectiveSize = m.stampSize || (preset ? preset.stampSize : stampSize);
    var effectivePos = m.position || (preset ? preset.position : position);
    var coordFmt = preset ? preset.coordFormat : "dec";
    if (coordFmt === "dms" && dmsStr) decStr = dmsStr;
    else if (coordFmt === "both" && dmsStr) decStr = decStr + "  ·  " + dmsStr;

    return {
      capturedAt: now.getTime(),
      dateStr: dateStr,
      tzStr: tzStr,
      plusCode: plusCode,
      project: projectName,
      person: personName,
      photoNumber: photoNumber,
      weatherStr: weatherStr,
      magUt: sensors.magUt,
      pressureHpa: sensors.pressureHpa,
      preset: preset,
      theme: effectiveTheme,
      hasFix: hasFix,
      lat: nLat,
      lon: nLon,
      alt: alt,
      accuracy: acc,
      heading: hdg,
      latStr: latStr,
      lonStr: lonStr,
      decStr: decStr,
      rawCoords: rawCoords,
      dmsStr: dmsStr,
      altStr: altStr,
      accStr: accStr,
      hdgStr: hdgStr,
      manualPlace: manualPlace,
      villageName: villageName,
      villageLine: villageLine,
      district: district,
      state: state,
      districtState: districtState,
      headline: headline,
      address: extraAddress,
      fullAddress: rawAddr,
      note: effectiveNote,
      template: effectiveTpl,
      position: effectivePos,
      stampSize: effectiveSize,
      mapStyle: mapStyle,
      showAddress: showAddr,
      showMapThumb: showMapThumb,
      showTelemetry: showTelemetry,
      showBrand: showBrand,
      brandPos: brandPos,
      brandSize: brandSize,
      brandText: brandText
    };
  }

  function updateGpsStatusPills() {
    var dot = document.getElementById("oneoraGpsPillDot");
    var lbl = document.getElementById("oneoraGpsPillText");
    var studioDot = document.getElementById("oneoraGpsStudioPillDot");
    var studioLbl = document.getElementById("oneoraGpsStudioPillText");
    var studioLocLine = document.getElementById("oneoraGpsStudioLocLine");

    var isErr = gpsState.locStatus === "denied" || gpsState.locStatus === "gps_off" || gpsState.locStatus === "apk_update";
    var dotCls = "oneora-gps-dot" + (gpsState.locStatus === "ready" ? " is-ready" : isErr ? " is-denied" : "");
    var pillTxt = tr("gpsLocating", "Locating…");
    if (gpsState.locStatus === "ready") {
      var accTxt = gpsState.accuracy != null && isFinite(gpsState.accuracy) ? (" ±" + Math.round(gpsState.accuracy) + "m") : "";
      pillTxt = tr("gpsReadyPrefix", "GPS Ready") + accTxt;
    } else if (gpsState.locStatus === "gps_off") {
      pillTxt = tr("gpsOffTap", "GPS Off · Tap");
    } else if (gpsState.locStatus === "apk_update") {
      pillTxt = tr("gpsUpdateApk", "Update APK · GPS");
    } else if (gpsState.locStatus === "denied") {
      pillTxt = tr("gpsDeniedTap", "Location off · Tap");
    } else if (gpsState.locStatus === "unsupported") {
      pillTxt = tr("gpsNoGps", "No GPS");
    }

    if (dot) dot.className = dotCls;
    if (lbl) lbl.textContent = pillTxt;
    if (studioDot) studioDot.className = dotCls;
    if (studioLbl) studioLbl.textContent = pillTxt;
    if (studioLocLine) {
      var placeSummary = [gpsState.manualPlace.trim() || gpsState.village, gpsState.district, gpsState.state].filter(Boolean).join(", ");
      if (gpsState.lat != null && gpsState.lon != null) {
        studioLocLine.textContent =
          (placeSummary ? placeSummary + " · " : "") +
          gpsState.lat.toFixed(6) + ", " + gpsState.lon.toFixed(6);
      } else {
        studioLocLine.textContent = (placeSummary ? placeSummary + " · " : "") + (gpsState.locError || tr("gpsWatchActive", "High-accuracy GPS watch active…"));
      }
    }

    var permAlert = document.getElementById("oneoraGpsPermissionAlert");
    var permAlertText = document.getElementById("oneoraGpsPermissionAlertText");
    var permOpenSettingsBtn = document.getElementById("oneoraGpsPermOpenSettingsBtn");
    var permRetryBtn = document.getElementById("oneoraGpsPermRetryBtn");
    if (permAlert) {
      if (gpsState.locStatus === "denied" || gpsState.locStatus === "gps_off" || gpsState.locStatus === "apk_update") {
        permAlert.classList.remove("hidden");
        if (permAlertText) {
          permAlertText.textContent = gpsState.locStatus === "gps_off"
            ? tr("gpsPermGpsOffBody", "Phone GPS / Location is turned off. Turn it on to capture live coordinates.")
            : gpsState.locStatus === "apk_update"
              ? "Installed APK requires Location permission support. You can still take & stamp photos with cached coordinates."
              : tr("gpsPermNativeBody", "Allow location permission in the prompt or app settings to attach live GPS coordinates to your photo.");
        }
        if (permOpenSettingsBtn) {
          permOpenSettingsBtn.textContent = tr("gpsPermOpenSettings", "Open Settings");
        }
        if (permRetryBtn) {
          permRetryBtn.textContent = tr("gpsPermRetry", "Retry");
          permRetryBtn.classList.toggle("hidden", gpsState.locStatus !== "denied");
        }
      } else {
        permAlert.classList.add("hidden");
      }
    }
  }

  function updateGpsCamErrorOverlay() {
    var box = document.getElementById("oneoraGpsCamFallback");
    var msg = document.getElementById("oneoraGpsCamFallbackMsg");
    if (!box) return;
    if (gpsState.camError) {
      if (msg) msg.textContent = gpsState.camError;
      box.classList.remove("hidden");
      box.classList.add("flex");
    } else {
      box.classList.add("hidden");
      box.classList.remove("flex");
    }
  }

  function renderBrandTagHtml(s, inLiveViewport) {
    if (!s.showBrand) return "";
    var szIcon = s.brandSize === "small" ? 13 : s.brandSize === "large" ? 18 : 15;
    var szCls = s.brandSize === "small" ? "text-[9px] px-2 py-0.5 gap-1" : s.brandSize === "large" ? "text-[11px] px-3 py-1.5 gap-2" : "text-[10px] px-2.5 py-1 gap-1.5";
    var cornerPos = "";
    if (inLiveViewport) {
      var topOff = "max(4.4rem, calc(env(safe-area-inset-top) + 3.6rem))";
      var botOff = "max(6.8rem, calc(env(safe-area-inset-bottom) + 6.0rem))";
      if (s.brandPos === "top-left") cornerPos = "top:" + topOff + ";left:14px;";
      else if (s.brandPos === "top-right") cornerPos = "top:" + topOff + ";right:14px;";
      else if (s.brandPos === "bottom-left") cornerPos = "bottom:" + botOff + ";left:14px;";
      else cornerPos = "bottom:" + botOff + ";right:14px;";
    } else {
      if (s.brandPos === "top-left") cornerPos = "top:8px;left:8px;";
      else if (s.brandPos === "top-right") cornerPos = "top:8px;right:8px;";
      else if (s.brandPos === "bottom-left") cornerPos = "bottom:8px;left:8px;";
      else cornerPos = "bottom:8px;right:8px;";
    }
    return (
      '<div style="' + cornerPos + '" class="absolute z-20 pointer-events-none inline-flex items-center rounded-full bg-[#0F1324]/82 border border-white/25 text-white font-extrabold tracking-tight shadow-md backdrop-blur-sm ' + szCls + '">' +
        buildOneoraBrandSvg(szIcon) +
        '<span class="whitespace-nowrap">' + escHtml(s.brandText) + '</span>' +
      '</div>'
    );
  }

  function updateGpsOverlay() {
    var s = getGpsStampLines(false);
    var modalOv = document.getElementById("oneoraGpsStampPreview");
    var studioOv = document.getElementById("oneoraGpsStudioStampPreview");
    var modalWrap = document.getElementById("oneoraGpsStampPreviewWrap");
    var modalBrandEl = document.getElementById("oneoraGpsModalBrandCorner");
    var studioBrandEl = document.getElementById("oneoraGpsStudioBrandCorner");

    if (modalWrap) {
      if (gpsState.position === "top") {
        modalWrap.style.top = (s.showBrand && (s.brandPos === "top-left" || s.brandPos === "top-right"))
          ? "max(6.8rem, calc(env(safe-area-inset-top) + 5.8rem))"
          : "max(4.5rem, calc(env(safe-area-inset-top) + 3.8rem))";
        modalWrap.style.bottom = "auto";
      } else {
        modalWrap.style.top = "auto";
        modalWrap.style.bottom = (s.showBrand && (s.brandPos === "bottom-left" || s.brandPos === "bottom-right"))
          ? "max(9.2rem, calc(env(safe-area-inset-bottom) + 8.4rem))"
          : "max(7.2rem, calc(env(safe-area-inset-bottom) + 6.4rem))";
      }
    }
    if (modalBrandEl) modalBrandEl.innerHTML = renderBrandTagHtml(s, true);
    if (studioBrandEl) studioBrandEl.innerHTML = renderBrandTagHtml(s, false);

    var studioMetaLbl = document.getElementById("oneoraGpsStudioMetaLabel");
    if (studioMetaLbl) {
      studioMetaLbl.textContent =
        tr("gpsPositionWord", "Position") + ": " + tr(gpsState.position === "top" ? "gpsPosTop" : "gpsPosBottom", gpsState.position.toUpperCase()) +
        " · " + tr("gpsSizeWord", "Size") + ": " + tr(gpsState.stampSize === "small" ? "gpsSizeSmall" : gpsState.stampSize === "large" ? "gpsSizeLarge" : "gpsSizeMedium", gpsState.stampSize.toUpperCase());
    }

    var targets = [];
    if (modalOv) targets.push(modalOv);
    if (studioOv) targets.push(studioOv);
    if (!targets.length) return;

    var pinLeft = (gpsState.mapPinFracX * 100).toFixed(1) + "%";
    var pinTop = (gpsState.mapPinFracY * 100).toFixed(1) + "%";
    var mapAttr = gpsState.mapStyle === "satellite" ? "Esri" : "Map";
    var thumbHtml = "";
    var activeTheme = s.theme || "dark";
    if (gpsState.showMapThumb && gpsState.mapTileReady && gpsState.mapTileUrl) {
      thumbHtml =
        '<div class="w-[72px] h-[72px] sm:w-[84px] sm:h-[84px] rounded-xl overflow-hidden border border-white/30 shrink-0 relative bg-slate-900 shadow-inner">' +
          '<img src="' + escHtml(gpsState.mapTileUrl) + '" alt="Map" class="w-full h-full object-cover" crossorigin="anonymous"/>' +
          '<span style="left:' + pinLeft + ';top:' + pinTop + ';" class="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"><span class="block w-3 h-3 rounded-full bg-[#E11D48] border-2 border-white shadow-md"></span></span>' +
          '<span class="absolute bottom-0 right-0 px-1 text-[7px] font-bold bg-black/65 text-white/85">' + mapAttr + '</span>' +
        '</div>';
    } else if (global.OneoraGpsPro && typeof global.OneoraGpsPro.buildLocationCardHtml === "function") {
      thumbHtml = global.OneoraGpsPro.buildLocationCardHtml(s, activeTheme, 74);
    }

    var th = (global.OneoraGpsPro && global.OneoraGpsPro.getThemePalette(activeTheme)) || { bg: "rgba(12,16,28,0.86)", border: "rgba(255,255,255,0.2)", text: "#FFFFFF", accent: "#67E8F9", sub: "rgba(255,255,255,0.8)", note: "#FBBF24" };
    var pr = s.preset || {};
    var sizeScaleCls = s.stampSize === "small"
      ? " text-[10px] opacity-95"
      : s.stampSize === "large"
        ? " text-[12px]"
        : " text-[11px]";
    var nextClass = "";
    var nextHtml = "";
    var brandInlineChip = s.showBrand
      ? '<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-white/12 text-[8.5px] font-extrabold shrink-0" style="color:' + th.text + '">' + buildOneoraBrandSvg(11) + '<span>ONEORA</span></span>'
      : '';
    var numChip = (pr.showNumbering !== false && global.OneoraGpsPro)
      ? '<span class="font-extrabold tabular-nums text-[10px]" style="color:' + th.accent + '">' + escHtml(global.OneoraGpsPro.formatPhotoNumber(s.photoNumber || 1)) + '</span>'
      : '';

    var styleAttr = ' style="background:' + th.bg + ';border:1px solid ' + th.border + ';color:' + th.text + ';"';

    if (s.template === "minimal") {
      nextClass = "ml-auto max-w-[92%] rounded-2xl px-3.5 py-2.5 leading-snug pointer-events-none shadow-lg" + sizeScaleCls;
      nextHtml =
        '<div' + styleAttr + ' class="rounded-2xl px-3 py-2 space-y-0.5">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<span class="font-extrabold truncate" style="color:' + th.accent + '">' + escHtml(s.villageName || s.villageLine) + '</span>' +
            brandInlineChip +
          '</div>' +
          (s.note ? '<div class="font-extrabold truncate" style="color:' + th.note + '">' + escHtml(s.note) + '</div>' : '') +
          '<div class="font-bold tabular-nums">' + escHtml(s.decStr) + '</div>' +
          (s.plusCode && pr.showPlusCode !== false ? '<div class="text-[9.5px] font-bold tabular-nums" style="color:' + th.sub + '">' + escHtml(s.plusCode) + '</div>' : '') +
          '<div class="text-[10px] tabular-nums" style="color:' + th.sub + '">' + escHtml(s.dateStr + (s.tzStr && pr.showTz !== false ? " " + s.tzStr : "")) + '</div>' +
        '</div>';
    } else if (s.template === "compact") {
      nextClass = "w-full rounded-2xl leading-snug pointer-events-none shadow-lg" + sizeScaleCls;
      nextHtml =
        '<div' + styleAttr + ' class="rounded-xl px-3 py-2 flex items-center justify-between gap-2">' +
          '<div class="min-w-0 flex-1">' +
            '<div class="flex items-center gap-1.5">' + numChip + '<span class="font-extrabold truncate">' + escHtml(s.villageName || s.villageLine) + '</span></div>' +
            '<div class="text-[9.5px] tabular-nums truncate" style="color:' + th.sub + '">' + escHtml(s.decStr + (s.plusCode && pr.showPlusCode !== false ? " · " + s.plusCode : "")) + '</div>' +
          '</div>' +
          '<div class="text-right shrink-0">' +
            brandInlineChip +
            '<div class="text-[9px] tabular-nums mt-0.5" style="color:' + th.sub + '">' + escHtml(s.dateStr) + '</div>' +
          '</div>' +
        '</div>';
    } else if (s.template === "report" || s.template === "field") {
      nextClass = "w-full rounded-2xl leading-snug pointer-events-none shadow-lg" + sizeScaleCls;
      nextHtml =
        '<div' + styleAttr + ' class="rounded-2xl p-3 flex items-center gap-3">' +
          thumbHtml +
          '<div class="min-w-0 flex-1 space-y-0.5">' +
            '<div class="flex items-center justify-between gap-2">' +
              '<span class="font-extrabold text-[11px] truncate" style="color:' + th.accent + '">' + escHtml((pr.showProject !== false ? s.project : "") + (pr.showNumbering !== false && global.OneoraGpsPro ? " " + global.OneoraGpsPro.formatPhotoNumber(s.photoNumber || 1) : "")) + '</span>' +
              brandInlineChip +
            '</div>' +
            '<div class="font-extrabold text-[11.5px] truncate">' + escHtml(s.villageLine) + '</div>' +
            (s.districtState && pr.showShortAddr !== false ? '<div class="text-[10px] font-bold truncate" style="color:' + th.sub + '">' + escHtml(s.districtState) + '</div>' : '') +
            (s.address && pr.showFullAddr ? '<div class="text-[9.5px] line-clamp-1" style="color:' + th.sub + '">' + escHtml(s.address) + '</div>' : '') +
            (s.note && pr.showNote !== false ? '<div class="text-[10px] font-bold truncate" style="color:' + th.note + '">' + escHtml(s.note) + '</div>' : '') +
            (s.person && pr.showPerson !== false ? '<div class="text-[9.5px] font-bold truncate" style="color:' + th.sub + '">' + escHtml(s.person) + '</div>' : '') +
            '<div class="font-extrabold tabular-nums text-[10.5px]">' + escHtml(s.decStr) + '</div>' +
            (s.plusCode && pr.showPlusCode !== false ? '<div class="text-[9.5px] font-bold tabular-nums" style="color:' + th.accent + '">Plus: ' + escHtml(s.plusCode) + '</div>' : '') +
            '<div class="text-[9.5px] tabular-nums" style="color:' + th.sub + '">' + escHtml(s.dateStr + (s.tzStr && pr.showTz !== false ? " " + s.tzStr : "") + (s.weatherStr ? " · " + s.weatherStr : "")) + '</div>' +
          '</div>' +
        '</div>';
    } else {
      nextClass = "w-full rounded-2xl leading-snug pointer-events-none shadow-lg" + sizeScaleCls;
      nextHtml =
        '<div' + styleAttr + ' class="rounded-2xl p-2.5 sm:p-3 flex items-center gap-2.5">' +
          thumbHtml +
          '<div class="min-w-0 flex-1 space-y-0.5">' +
            '<div class="flex items-center justify-between gap-2">' +
              '<div class="flex items-center gap-1.5 min-w-0">' + numChip + '<span class="font-extrabold text-[11.5px] truncate">' + escHtml(s.villageLine) + '</span></div>' +
              brandInlineChip +
            '</div>' +
            (s.districtState && pr.showShortAddr !== false ? '<div class="text-[10px] font-bold truncate" style="color:' + th.accent + '">' + escHtml(s.districtState) + '</div>' : '') +
            (s.note && pr.showNote !== false ? '<div class="text-[10px] font-bold truncate" style="color:' + th.note + '">' + escHtml(s.note) + '</div>' : '') +
            (s.person && pr.showPerson !== false ? '<div class="text-[9.5px] font-bold truncate" style="color:' + th.sub + '">' + escHtml(s.person) + '</div>' : '') +
            '<div class="font-extrabold tabular-nums text-[10.5px]">' + escHtml(s.decStr) + '</div>' +
            (s.plusCode && pr.showPlusCode !== false ? '<div class="text-[9.5px] font-bold tabular-nums" style="color:' + th.sub + '">' + escHtml(s.plusCode) + '</div>' : '') +
            '<div class="text-[9.5px] tabular-nums" style="color:' + th.sub + '">' + escHtml(s.dateStr + (s.tzStr && pr.showTz !== false ? " " + s.tzStr : "") + (s.weatherStr ? " · " + s.weatherStr : "")) + '</div>' +
          '</div>' +
        '</div>';
    }

    for (var t = 0; t < targets.length; t++) {
      targets[t].className = nextClass;
      targets[t].innerHTML = nextHtml;
    }
  }

  function burnGpsStampOntoSource(sourceEl, srcW, srcH, mirrorX, burnOpts) {
    var opts = burnOpts && typeof burnOpts === "object" ? burnOpts : {};
    var pro = global.OneoraGpsPro;
    // Stage 4: Full high-res output — NEVER below 2400px long edge, capped at 4000px.
    // Graceful downscale ladder runs ONLY if memory allocation fails on low-RAM phones.
    var natLong = Math.max(srcW || 1, srcH || 1);
    var targetLong = Math.min(4000, Math.max(2400, natLong));
    var ladder = [targetLong, 3200, 2400, 1600];
    var w = Math.max(320, Math.round(srcW * (targetLong / natLong)));
    var h = Math.max(320, Math.round(srcH * (targetLong / natLong)));
    var canvas = null;
    var ctx = null;
    for (var li = 0; li < ladder.length; li++) {
      var tryLong = Math.min(targetLong, ladder[li]);
      var tryScale = tryLong / natLong;
      var tw = Math.max(320, Math.round(srcW * tryScale));
      var th = Math.max(320, Math.round(srcH * tryScale));
      try {
        var cTry = document.createElement("canvas");
        cTry.width = tw;
        cTry.height = th;
        var ctxTry = cTry.getContext("2d");
        if (!ctxTry) throw new Error("2D context unavailable");
        ctxTry.save();
        if (mirrorX && !opts.reuseOriginalDataUrl) {
          ctxTry.translate(tw, 0);
          ctxTry.scale(-1, 1);
        }
        ctxTry.drawImage(sourceEl, 0, 0, tw, th);
        ctxTry.restore();
        canvas = cTry;
        ctx = ctxTry;
        w = tw;
        h = th;
        break;
      } catch (memErr) {
        if (li === ladder.length - 1) throw memErr;
      }
    }

    // Preserve unstamped high-resolution original for clean "Update location / Edit stamp" & post-capture sheet
    var origDataUrl = opts.reuseOriginalDataUrl || "";
    if (!origDataUrl) {
      try {
        origDataUrl = canvas.toDataURL("image/jpeg", 0.92);
      } catch (e) {
        origDataUrl = "";
      }
    }

    var metaIn = opts.metaOverride ? Object.assign({}, opts.metaOverride) : {};
    if (typeof opts.updateCaptureIndex !== "number" && pro && metaIn.photoNumber == null) {
      metaIn.photoNumber = pro.consumeNextPhotoNumber(metaIn.project || pro.getActiveProjectName());
    }
    var s = getGpsStampLines(true, metaIn);
    var pr = s.preset || {};
    var themePal = pro ? pro.getThemePalette(s.theme) : { bg: "rgba(12,16,28,0.86)", border: "rgba(255,255,255,0.20)", text: "#FFFFFF", accent: "#67E8F9", sub: "rgba(255,255,255,0.82)", note: "#FBBF24" };
    var sizeMul = s.stampSize === "small" ? 0.80 : s.stampSize === "large" ? 1.24 : 1.0;
    var baseScale = Math.max(0.9, Math.min(w, h) / 720);
    var scale = baseScale * sizeMul;
    var pad = Math.round(20 * scale);
    var isTop = s.position === "top";
    var fontFam = getCanvasFontFamily();
    var hasConfiguredTile = Boolean(s.hasFix && s.showMapThumb && gpsState.mapTileReady && gpsState.mapTileImg && (!opts.metaOverride || (opts.metaOverride.lat === gpsState.lat && opts.metaOverride.lon === gpsState.lon)));
    var canDrawThumb = Boolean(hasConfiguredTile || (s.template !== "compact" && s.template !== "minimal" && pro));

    function wrapTextLines(text, maxW, maxLines) {
      if (!text) return [];
      var words = String(text).split(/\s+/);
      var out = [];
      var cur = "";
      for (var i = 0; i < words.length; i++) {
        var test = cur ? (cur + " " + words[i]) : words[i];
        if (ctx.measureText(test).width <= maxW || !cur) {
          cur = test;
        } else {
          out.push(cur);
          cur = words[i];
          if (out.length >= maxLines - 1) break;
        }
      }
      if (cur && out.length < maxLines) out.push(cur);
      return out;
    }

    function drawMiniMap(mx, my, size) {
      if (hasConfiguredTile) {
        ctx.save();
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(mx, my, size, size, Math.round(14 * scale));
        else ctx.rect(mx, my, size, size);
        ctx.clip();
        try {
          ctx.drawImage(gpsState.mapTileImg, mx, my, size, size);
        } catch (e) {
          if (pro) pro.drawLocationCardCanvas(ctx, mx, my, size, s, s.theme, scale, fontFam);
        }
        var px = mx + size * gpsState.mapPinFracX;
        var py = my + size * gpsState.mapPinFracY;
        ctx.fillStyle = "#E11D48";
        ctx.beginPath();
        ctx.arc(px, py, Math.round(6.5 * scale), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = Math.max(2, Math.round(2.5 * scale));
        ctx.stroke();
        ctx.restore();
      } else if (pro && typeof pro.drawLocationCardCanvas === "function") {
        pro.drawLocationCardCanvas(ctx, mx, my, size, s, s.theme, scale, fontFam);
      }
    }

    // Reserve clean clearance when ONEORA brand corner tag sits on the same edge as the stamp bar
    var brandMul = s.brandSize === "small" ? 0.80 : s.brandSize === "large" ? 1.28 : 1.02;
    var brandPillH = Math.round(32 * baseScale * brandMul);
    var brandMargin = Math.round(18 * baseScale);
    var brandOnTop = s.showBrand && (s.brandPos === "top-left" || s.brandPos === "top-right");
    var brandOnBottom = s.showBrand && (s.brandPos === "bottom-left" || s.brandPos === "bottom-right");
    var stampEdgeGap = (isTop && brandOnTop) || (!isTop && brandOnBottom)
      ? (brandMargin + brandPillH + Math.round(12 * baseScale))
      : pad;

    var stampRect = { x: 0, y: 0, w: w, h: 0 };

    if (s.template === "minimal") {
      var boxW = Math.min(w - pad * 2, Math.round(540 * scale));
      var lines = [];
      if (pr.showVillage !== false) lines.push({ txt: s.villageLine, color: themePal.accent, bold: true, sz: 19.5 });
      if (s.districtState && pr.showShortAddr !== false) lines.push({ txt: s.districtState, color: themePal.text, bold: true, sz: 17 });
      if (s.note && pr.showNote !== false) lines.push({ txt: s.note, color: themePal.note, bold: true, sz: 17 });
      if (s.decStr && pr.showCoords !== false) lines.push({ txt: s.decStr, color: themePal.text, bold: true, sz: 18 });
      if (s.plusCode && pr.showPlusCode !== false) lines.push({ txt: "Plus: " + s.plusCode, color: themePal.sub, bold: false, sz: 15.5 });
      if (pr.showDateTime !== false) lines.push({ txt: s.dateStr + (s.tzStr && pr.showTz !== false ? " " + s.tzStr : ""), color: themePal.sub, bold: false, sz: 15 });
      var lineStepMin = Math.round(25 * scale);
      var boxH = Math.round(Math.max(1, lines.length) * lineStepMin + 26 * scale);
      var bx = s.position === "bottom-left" ? pad : (w - boxW - pad);
      var by = isTop ? stampEdgeGap : (h - boxH - stampEdgeGap);
      stampRect = { x: bx, y: by, w: boxW, h: boxH };
      ctx.fillStyle = themePal.bg;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, boxW, boxH, Math.round(18 * scale));
      else ctx.rect(bx, by, boxW, boxH);
      ctx.fill();
      ctx.strokeStyle = themePal.border;
      ctx.lineWidth = Math.max(1, scale);
      ctx.stroke();
      var ty = by + Math.round(30 * scale);
      for (var i = 0; i < lines.length; i++) {
        ctx.fillStyle = lines[i].color;
        ctx.font = (lines[i].bold ? "800 " : "600 ") + Math.round(lines[i].sz * scale) + "px " + fontFam;
        ctx.fillText(lines[i].txt, bx + Math.round(18 * scale), ty, boxW - Math.round(36 * scale));
        ty += lineStepMin;
      }
    } else if (s.template === "compact") {
      var cBarW = w - pad * 2;
      var cBarH = Math.round(78 * scale);
      var cBarX = pad;
      var cBarY = isTop ? stampEdgeGap : (h - cBarH - stampEdgeGap);
      stampRect = { x: cBarX, y: cBarY, w: cBarW, h: cBarH };
      ctx.fillStyle = themePal.bg;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(cBarX, cBarY, cBarW, cBarH, Math.round(16 * scale));
      else ctx.rect(cBarX, cBarY, cBarW, cBarH);
      ctx.fill();
      ctx.strokeStyle = themePal.border;
      ctx.lineWidth = Math.max(1, scale);
      ctx.stroke();
      var cLeft = (pr.showNumbering !== false && pro ? pro.formatPhotoNumber(s.photoNumber) + " · " : "") + (s.villageName || s.villageLine);
      ctx.fillStyle = themePal.text;
      ctx.font = "800 " + Math.round(19 * scale) + "px " + fontFam;
      ctx.fillText(cLeft, cBarX + Math.round(18 * scale), cBarY + Math.round(32 * scale), cBarW * 0.65);
      ctx.fillStyle = themePal.sub;
      ctx.font = "600 " + Math.round(15 * scale) + "px " + fontFam;
      ctx.fillText(s.decStr + (s.plusCode && pr.showPlusCode !== false ? "  ·  " + s.plusCode : ""), cBarX + Math.round(18 * scale), cBarY + Math.round(58 * scale), cBarW * 0.68);
      ctx.textAlign = "right";
      ctx.fillStyle = themePal.accent;
      ctx.font = "700 " + Math.round(14.5 * scale) + "px " + fontFam;
      ctx.fillText(s.dateStr, cBarX + cBarW - Math.round(18 * scale), cBarY + Math.round(48 * scale), cBarW * 0.28);
      ctx.textAlign = "left";
    } else {
      var isField = s.template === "report" || s.template === "field";
      var barX = isField ? 0 : pad;
      var barW = isField ? w : w - pad * 2;
      var mapSize = Math.round((isField ? 132 : 126) * scale);
      var textX = barX + Math.round(18 * scale) + (canDrawThumb ? (mapSize + Math.round(16 * scale)) : 0);
      var maxTxtW = barX + barW - textX - Math.round(18 * scale);

      var rows = [];
      if (pr.showProject !== false || (pr.showNumbering !== false && pro)) {
        var hdrParts = [];
        if (pr.showProject !== false && s.project) hdrParts.push(s.project);
        if (pr.showNumbering !== false && pro) hdrParts.push(pro.formatPhotoNumber(s.photoNumber));
        if (hdrParts.length) rows.push({ txt: hdrParts.join("  ·  "), color: themePal.accent, bold: true, sz: 17 });
      }
      if (pr.showVillage !== false) rows.push({ txt: s.villageLine, color: themePal.text, bold: true, sz: 20 });
      if (s.districtState && pr.showShortAddr !== false) rows.push({ txt: s.districtState, color: themePal.accent, bold: true, sz: 16.5 });
      if (s.note && pr.showNote !== false) rows.push({ txt: s.note, color: themePal.note, bold: true, sz: 16.5 });
      if (s.person && pr.showPerson !== false) rows.push({ txt: (pro ? pro.t("inspectorLabel") : "Inspector") + ": " + s.person, color: themePal.sub, bold: true, sz: 15 });
      if (s.address && pr.showFullAddr) {
        ctx.font = "600 " + Math.round(15.5 * scale) + "px " + fontFam;
        var addrWrapped = wrapTextLines(s.address, maxTxtW, 1);
        for (var a = 0; a < addrWrapped.length; a++) {
          rows.push({ txt: addrWrapped[a], color: themePal.sub, bold: false, sz: 15 });
        }
      }
      if (s.decStr && pr.showCoords !== false) rows.push({ txt: s.decStr, color: themePal.text, bold: true, sz: 17.5 });
      if (s.plusCode && pr.showPlusCode !== false) rows.push({ txt: "Plus Code: " + s.plusCode, color: themePal.accent, bold: true, sz: 15 });
      var sensorParts = [];
      if (s.showTelemetry && s.hasFix) {
        if (pr.showAltitude !== false) sensorParts.push(tr("gpsAltShort", "Alt") + " " + s.altStr);
        if (pr.showAccuracy !== false) sensorParts.push(tr("gpsAccShort", "Acc") + " " + s.accStr);
        if (pr.showCompass !== false) sensorParts.push(s.hdgStr);
      }
      if (pr.showMagField !== false && s.magUt != null) sensorParts.push("Mag " + s.magUt + "µT");
      if (pr.showPressure !== false && s.pressureHpa != null) sensorParts.push(s.pressureHpa + " hPa");
      if (s.weatherStr) sensorParts.push(s.weatherStr);
      if (sensorParts.length) rows.push({ txt: sensorParts.join(" · "), color: themePal.sub, bold: false, sz: 14.5 });
      if (pr.showDateTime !== false) rows.push({ txt: s.dateStr + (s.tzStr && pr.showTz !== false ? " " + s.tzStr : ""), color: themePal.sub, bold: false, sz: 14.5 });

      var lineStep = Math.round(23 * scale);
      var contentH = Math.max(1, rows.length) * lineStep + Math.round(28 * scale);
      var barH = Math.max((canDrawThumb ? mapSize : 76 * scale) + Math.round(28 * scale), contentH);
      var barY = isField
        ? (isTop ? 0 : (h - barH))
        : (isTop ? stampEdgeGap : (h - barH - stampEdgeGap));
      stampRect = { x: barX, y: barY, w: barW, h: barH };

      if (isField) {
        ctx.fillStyle = themePal.bg;
        ctx.fillRect(0, barY, w, barH);
        ctx.fillStyle = themePal.accent;
        ctx.fillRect(0, isTop ? barH - Math.max(2, Math.round(3 * scale)) : barY, w, Math.max(2, Math.round(3 * scale)));
      } else {
        ctx.fillStyle = themePal.bg;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(barX, barY, barW, barH, Math.round(20 * scale));
        else ctx.rect(barX, barY, barW, barH);
        ctx.fill();
        ctx.strokeStyle = themePal.border;
        ctx.lineWidth = Math.max(1, scale);
        ctx.stroke();
      }

      if (canDrawThumb) {
        drawMiniMap(barX + Math.round(16 * scale), barY + Math.round((barH - mapSize) / 2), mapSize);
      }

      var startY = barY + Math.round((barH - (rows.length * lineStep)) / 2) + Math.round(17 * scale);
      for (var r = 0; r < rows.length; r++) {
        ctx.fillStyle = rows[r].color;
        ctx.font = (rows[r].bold ? "800 " : "600 ") + Math.round(rows[r].sz * scale) + "px " + fontFam;
        ctx.fillText(rows[r].txt, textX, startY + r * lineStep, maxTxtW);
      }
    }

    // Draw ONEORA logo + "ONEORA GPS Map Camera" tag at configurable fixed corner
    if (s.showBrand) {
      var bScale = baseScale * brandMul;
      var iconSz = Math.round(22 * bScale);
      var bFontPx = Math.round(13.5 * bScale);
      var bPadX = Math.round(12 * bScale);
      var bGap = Math.round(8 * bScale);
      ctx.font = "800 " + bFontPx + "px " + fontFam;
      var txtW = Math.round(ctx.measureText(s.brandText).width);
      var pillW = bPadX * 2 + iconSz + bGap + txtW;
      var pillH = Math.max(iconSz + Math.round(10 * bScale), Math.round(32 * bScale));
      var bxTag = (s.brandPos === "top-left" || s.brandPos === "bottom-left") ? brandMargin : (w - pillW - brandMargin);
      var byTag = (s.brandPos === "top-left" || s.brandPos === "top-right") ? brandMargin : (h - pillH - brandMargin);

      // For full-width field template on same edge as brand corner, float tag safely just outside the banner
      if (s.template === "field") {
        if (isTop && (s.brandPos === "top-left" || s.brandPos === "top-right")) {
          byTag = Math.min(h - pillH - brandMargin, stampRect.y + stampRect.h + Math.round(14 * bScale));
        } else if (!isTop && (s.brandPos === "bottom-left" || s.brandPos === "bottom-right")) {
          byTag = Math.max(brandMargin, stampRect.y - pillH - Math.round(14 * bScale));
        }
      }

      ctx.save();
      ctx.fillStyle = "rgba(15, 19, 36, 0.84)";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bxTag, byTag, pillW, pillH, Math.round(pillH / 2));
      else ctx.rect(bxTag, byTag, pillW, pillH);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
      ctx.lineWidth = Math.max(1, Math.round(1.2 * bScale));
      ctx.stroke();

      drawOneoraNexusIconCanvas(ctx, bxTag + bPadX, byTag + Math.round((pillH - iconSz) / 2), iconSz);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 " + bFontPx + "px " + fontFam;
      ctx.textBaseline = "middle";
      ctx.fillText(s.brandText, bxTag + bPadX + iconSz + bGap, byTag + Math.round(pillH / 2) + 1);
      ctx.restore();
    }

    var rawJpeg = canvas.toDataURL("image/jpeg", 0.92);
    canvas.width = 0;
    canvas.height = 0;
    var capDate = new Date(s.capturedAt);
    var exifJpeg = injectGpsExifIntoJpeg(rawJpeg, {
      lat: s.lat,
      lon: s.lon,
      alt: s.alt,
      heading: s.heading,
      note: s.note || s.villageName || s.headline || "ONEORA GPS Map Camera",
      date: capDate
    });
    var outputBytes = pro ? pro.dataUrlByteSize(exifJpeg) : Math.round((exifJpeg.length * 3) / 4);

    var stamp = capDate.toISOString().replace(/[:.]/g, "-").slice(0, 19);
    var filename = (typeof opts.updateCaptureIndex === "number" && gpsState.captures[opts.updateCaptureIndex])
      ? gpsState.captures[opts.updateCaptureIndex].filename
      : ("ONEORA_GPS_" + stamp + ".jpg");
    if (!opts.skipAutoSave) {
      saveImageDataUrl(exifJpeg, filename, "image/jpeg");
    }

    var capMeta = {
      lat: s.lat,
      lon: s.lon,
      alt: s.alt,
      accuracy: s.accuracy,
      heading: s.heading,
      capturedAt: s.capturedAt,
      village: s.villageName && !s.manualPlace ? s.villageName : (opts.metaOverride && opts.metaOverride.village !== undefined ? opts.metaOverride.village : gpsState.village),
      district: s.district,
      state: s.state,
      fullAddress: s.fullAddress,
      manualPlace: s.manualPlace,
      note: s.note,
      person: s.person,
      project: s.project,
      photoNumber: s.photoNumber,
      theme: s.theme,
      template: s.template,
      position: s.position,
      stampSize: s.stampSize,
      mapStyle: s.mapStyle,
      showAddress: s.showAddress,
      showMapThumb: s.showMapThumb,
      showTelemetry: s.showTelemetry,
      brandPos: s.brandPos,
      brandSize: s.brandSize,
      hideBrand: !s.showBrand
    };

    var newRec = {
      id: (typeof opts.updateCaptureIndex === "number" && gpsState.captures[opts.updateCaptureIndex])
        ? gpsState.captures[opts.updateCaptureIndex].id
        : ("gpscap_" + Date.now() + "_" + Math.floor(Math.random() * 1000)),
      project: s.project,
      photoNumber: s.photoNumber,
      plusCode: s.plusCode,
      outputBytes: outputBytes,
      dataUrl: exifJpeg,
      origDataUrl: origDataUrl,
      width: w,
      height: h,
      filename: filename,
      timeStr: s.dateStr,
      coordsStr: s.rawCoords || s.dateStr,
      address: s.villageName || s.districtState || s.fullAddress || "",
      meta: capMeta
    };

    if (pro && typeof pro.saveCaptureToCollection === "function") {
      pro.saveCaptureToCollection(newRec);
    }

    if (typeof opts.updateCaptureIndex === "number" && gpsState.captures[opts.updateCaptureIndex]) {
      gpsState.captures[opts.updateCaptureIndex] = newRec;
      syncGpsThumbBadge(false);
      renderGpsRecentStrip();
      return gpsState.captures[opts.updateCaptureIndex];
    }

    gpsState.captures.unshift(newRec);
    if (gpsState.captures.length > 8) gpsState.captures.pop();
    syncGpsThumbBadge(true);
    renderGpsRecentStrip();
    return gpsState.captures[0];
  }

  function releaseDecodedBitmap(decoded) {
    if (decoded && typeof decoded.close === "function") {
      try { decoded.close(); } catch (e) {}
    }
  }

  function closeGpsNoFixModal(keepBitmap) {
    if (global.OneoraNav) global.OneoraNav.remove("modal:gpsNoFix");
    var existing = document.getElementById("oneoraGpsNoFixModal");
    if (existing) {
      if (!keepBitmap && existing._pendingBitmap) {
        releaseDecodedBitmap(existing._pendingBitmap);
        existing._pendingBitmap = null;
      }
      existing.remove();
    }
  }

  function finalizeGpsBurnAndView(decoded, nw, nh, mirrorX) {
    var cap = burnGpsStampOntoSource(decoded, nw, nh, Boolean(mirrorX));
    releaseDecodedBitmap(decoded);
    setGpsStudioBusy(false);
    haptic("success");
    closeGpsCustomizeSheet();
    openGpsPhotoViewer(0);
    // Stage 4: Ask for note, person name & project AFTER the photo is taken (with remembered values)
    if (cap && global.OneoraGpsPro && typeof global.OneoraGpsPro.openPostCaptureSheet === "function") {
      global.OneoraGpsPro.openPostCaptureSheet(cap, function(details) {
        if (!cap.origDataUrl) return;
        var nextMeta = Object.assign({}, cap.meta || {}, {
          note: details.note,
          person: details.person,
          project: details.project
        });
        decodeDataUrlAsImage(cap.origDataUrl).then(function(origImg) {
          var updated = burnGpsStampOntoSource(origImg, origImg.naturalWidth || cap.width, origImg.naturalHeight || cap.height, false, {
            metaOverride: nextMeta,
            reuseOriginalDataUrl: cap.origDataUrl,
            updateCaptureIndex: 0,
            skipAutoSave: true
          });
          var vImg = document.getElementById("oneoraGpsViewerImg");
          var vMeta = document.getElementById("oneoraGpsViewerMeta");
          if (vImg && updated) vImg.src = updated.dataUrl;
          if (vMeta && updated && global.OneoraGpsPro) {
            vMeta.textContent = global.OneoraGpsPro.formatResolutionAndSize(updated.width, updated.height, updated.outputBytes);
          }
          updateGpsOverlay();
        }).catch(function() {});
      });
    }
    return cap;
  }

  function openGpsNoFixModal(decoded, nw, nh, mirrorX) {
    return new Promise(function(resolve) {
      closeGpsNoFixModal(false);
      var stale = gpsState.staleCachedFix;
      var statusMsg = gpsState.locStatus === "denied"
        ? "Location permission was denied. Allow Location so coordinates are stamped onto your photo."
        : gpsState.locStatus === "gps_off"
          ? "Phone GPS / Location is turned off. Turn it on to capture live coordinates."
          : "Could not lock GPS signal yet (common indoors). Retry near a window or enter a place name.";

      var cachedText = stale && stale.lat != null && stale.lon != null
        ? ((stale.headline ? stale.headline + " · " : "") + Number(stale.lat).toFixed(5) + ", " + Number(stale.lon).toFixed(5))
        : "";

      var modal = document.createElement("div");
      modal.id = "oneoraGpsNoFixModal";
      modal._pendingBitmap = decoded;
      modal.className = "fixed inset-0 z-[142] flex items-end sm:items-center justify-center p-0 sm:p-4";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-label", "GPS Signal Needed");
      modal.innerHTML =
        '<div id="oneoraGpsNoFixBackdrop" class="absolute inset-0 bg-black/60 backdrop-blur-xs"></div>' +
        '<div class="relative z-10 w-full max-w-md bg-white dark:bg-[#1E1930] text-[#2B2236] dark:text-[#F5EEFF] rounded-t-[28px] sm:rounded-[28px] border border-[var(--oneora-border)] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl space-y-4">' +
          '<div class="flex items-start justify-between gap-3">' +
            '<div>' +
              '<p class="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">Location Needed</p>' +
              '<h3 class="text-lg font-extrabold leading-snug">Waiting for GPS Signal</h3>' +
            '</div>' +
            '<button type="button" id="oneoraGpsNoFixCloseBtn" aria-label="Cancel" class="w-10 h-10 rounded-full bg-[var(--oneora-bg)] font-extrabold inline-flex items-center justify-center shrink-0">✕</button>' +
          '</div>' +
          '<p id="oneoraGpsNoFixDesc" class="text-xs font-semibold text-[#5C506B] dark:text-[#C5B9DA] leading-relaxed">' + escHtml(statusMsg) + '</p>' +
          '<div class="space-y-1.5">' +
            '<label for="oneoraGpsNoFixManualInput" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsNoFixManualLabel", "Village / Place (or Lat, Lon)")) + '</label>' +
            '<input id="oneoraGpsNoFixManualInput" type="text" maxlength="90" value="' + escHtml(gpsState.manualPlace || "") + '" placeholder="' + escHtml(tr("gpsNoFixManualHint", "e.g. Debipur  or  22.5726, 88.4310")) + '" class="w-full min-h-[44px] px-3.5 rounded-2xl border border-[var(--oneora-border)] bg-[var(--oneora-bg)] text-xs font-semibold text-[#2B2236] dark:text-[#F5EEFF]"/>' +
          '</div>' +
          '<div class="space-y-2">' +
            ((gpsState.locStatus === "denied" || gpsState.locStatus === "gps_off")
              ? '<button type="button" id="oneoraGpsNoFixPermBtn" class="w-full min-h-[46px] px-4 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold">' +
                  (gpsState.locStatus === "gps_off" ? "Enable Phone GPS" : "Allow Location Permission") +
                '</button>'
              : '') +
            '<button type="button" id="oneoraGpsNoFixRetryBtn" class="w-full min-h-[46px] px-4 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold shadow-sm">' + escHtml(tr("gpsNoFixRetryBtn", "Retry GPS Lock")) + '</button>' +
            (cachedText
              ? '<button type="button" id="oneoraGpsNoFixCachedBtn" class="w-full min-h-[44px] px-4 rounded-full bg-[#EFE9FF] dark:bg-[#2F244D] text-[#3E26A0] dark:text-[#E4D9FF] text-xs font-extrabold truncate">' + escHtml(tr("gpsNoFixUseCached", "Use Last Saved")) + ': ' + escHtml(cachedText) + '</button>'
              : '') +
            '<button type="button" id="oneoraGpsNoFixDateOnlyBtn" class="w-full min-h-[44px] px-4 rounded-full border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("gpsNoFixDateOnly", "Stamp Photo Now")) + '</button>' +
          '</div>' +
        '</div>';

      document.body.appendChild(modal);

      var settled = false;
      function finish(cap) {
        if (settled) return;
        settled = true;
        closeGpsNoFixModal(Boolean(cap));
        resolve(cap || null);
      }

      if (global.OneoraNav) {
        global.OneoraNav.push("modal:gpsNoFix", function() {
          finish(null);
        }, { kind: "modal", elementId: "oneoraGpsNoFixModal" });
      }

      var closeBtn = document.getElementById("oneoraGpsNoFixCloseBtn");
      var backdrop = document.getElementById("oneoraGpsNoFixBackdrop");
      if (closeBtn) closeBtn.addEventListener("click", function() { finish(null); });
      if (backdrop) backdrop.addEventListener("click", function() { finish(null); });

      var permBtn = document.getElementById("oneoraGpsNoFixPermBtn");
      if (permBtn) permBtn.addEventListener("click", function() {
        haptic("light");
        if (!global.AndroidBridge) {
          openGpsPermissionSheet();
        } else if (gpsState.locStatus === "gps_off") {
          openAndroidOrGuideLocationSettings();
        } else if (typeof global.AndroidBridge.requestLocationPermission === "function" && !gpsState._reprompted) {
          gpsState._reprompted = true;
          startGpsLocation(true);
        } else {
          openGpsPermissionSheet();
        }
      });

      var retryBtn = document.getElementById("oneoraGpsNoFixRetryBtn");
      if (retryBtn) retryBtn.addEventListener("click", function() {
        haptic("light");
        retryBtn.disabled = true;
        retryBtn.textContent = "Locking GPS (up to 5s)…";
        gpsState._nativePermAsked = false;
        gpsState.watchActive = false;
        startGpsLocation(true);
        waitForGpsFixIfNeeded(5000, null).then(function(ok) {
          if (ok && gpsState.lat != null) {
            var cap = finalizeGpsBurnAndView(decoded, nw, nh, mirrorX);
            finish(cap);
          } else {
            retryBtn.disabled = false;
            retryBtn.textContent = tr("gpsNoFixRetryBtn", "Retry GPS Lock");
            var descEl = document.getElementById("oneoraGpsNoFixDesc");
            if (descEl) {
              descEl.textContent = gpsState.locStatus === "gps_off"
                ? tr("gpsPermGpsOffBody", "Phone GPS / Location is turned off. Turn it on to capture live coordinates.")
                : "Still no live GPS fix indoors. Try stepping near a window or enter a Village / Place or Lat, Lon below.";
            }
          }
        });
      });

      var cachedBtn = document.getElementById("oneoraGpsNoFixCachedBtn");
      if (cachedBtn && stale) cachedBtn.addEventListener("click", function() {
        haptic("select");
        applyGpsFix(stale.lat, stale.lon, stale.alt, stale.accuracy, stale.heading);
        if (stale.village && !gpsState.village) gpsState.village = String(stale.village);
        if (stale.district && !gpsState.district) gpsState.district = String(stale.district);
        if (stale.state && !gpsState.state) gpsState.state = String(stale.state);
        if (stale.headline && !gpsState.headline) gpsState.headline = String(stale.headline);
        if (stale.address && !gpsState.address) gpsState.address = String(stale.address);
        var cap = finalizeGpsBurnAndView(decoded, nw, nh, mirrorX);
        finish(cap);
      });

      var dateOnlyBtn = document.getElementById("oneoraGpsNoFixDateOnlyBtn");
      if (dateOnlyBtn) dateOnlyBtn.addEventListener("click", function() {
        haptic("select");
        var manualEl = document.getElementById("oneoraGpsNoFixManualInput");
        var rawManual = manualEl ? manualEl.value.trim() : "";
        var coordMatch = rawManual.match(/^\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$/);
        if (coordMatch) {
          var mLat = Number(coordMatch[1]);
          var mLon = Number(coordMatch[2]);
          if (isFinite(mLat) && isFinite(mLon) && Math.abs(mLat) <= 90 && Math.abs(mLon) <= 180) {
            applyGpsFix(mLat, mLon, null, null, null);
          } else {
            setManualPlaceAndPersist(rawManual);
          }
        } else {
          setManualPlaceAndPersist(rawManual);
        }
        var cap = finalizeGpsBurnAndView(decoded, nw, nh, mirrorX);
        finish(cap);
      });
    });
  }

  function burnGpsPhotoAndSave() {
    var vid = document.getElementById("oneoraGpsVideo");
    if (!vid || !vid.videoWidth || !vid.videoHeight) {
      showToast(tr("camNotReady", "Camera not ready"), "", "warning");
      return;
    }
    var flash = document.getElementById("oneoraGpsFlashEl");
    if (flash) {
      flash.style.opacity = "0.78";
      setTimeout(function() { flash.style.opacity = "0"; }, 110);
    }
    if (gpsState.lat != null && gpsState.lon != null) {
      burnGpsStampOntoSource(vid, vid.videoWidth, vid.videoHeight, gpsState.facingMode === "user");
      return;
    }
    // Snapshot video frame immediately so the user can lock GPS or choose fallback without losing the shot
    var snap = document.createElement("canvas");
    snap.width = vid.videoWidth;
    snap.height = vid.videoHeight;
    var sCtx = snap.getContext("2d");
    if (gpsState.facingMode === "user") {
      sCtx.translate(snap.width, 0);
      sCtx.scale(-1, 1);
    }
    sCtx.drawImage(vid, 0, 0, snap.width, snap.height);
    waitForGpsFixIfNeeded(3500, null).then(function(ok) {
      if (ok && gpsState.lat != null) {
        burnGpsStampOntoSource(snap, snap.width, snap.height, false);
        snap.width = 0;
        snap.height = 0;
      } else {
        openGpsNoFixModal(snap, snap.width, snap.height, false).then(function() {
          snap.width = 0;
          snap.height = 0;
        });
      }
    });
  }

  function setGpsStudioBusy(busy, label) {
    gpsState.processingCapture = Boolean(busy);
    var banner = document.getElementById("oneoraGpsBusyBanner");
    var txt = document.getElementById("oneoraGpsBusyText");
    if (txt && label) txt.textContent = label;
    if (banner) banner.classList.toggle("hidden", !busy);
  }

  function decodeGpsImageFileSafely(file) {
    // Stage 6: preserve full natural resolution (up to browser/WebView canvas limit)
    if (typeof createImageBitmap === "function") {
      return createImageBitmap(file, { imageOrientation: "from-image" }).catch(function() {
        return createImageBitmap(file);
      });
    }
    return new Promise(function(resolve, reject) {
      var url = "";
      try { url = URL.createObjectURL(file); } catch (e) {}
      var img = new Image();
      img.onload = function() {
        if (url) { try { URL.revokeObjectURL(url); } catch (e) {} }
        resolve(img);
      };
      img.onerror = function() {
        if (url) { try { URL.revokeObjectURL(url); } catch (e) {} }
        reject(new Error("Could not decode image"));
      };
      img.src = url;
    });
  }

  function decodeDataUrlAsImage(dataUrl) {
    return new Promise(function(resolve, reject) {
      var img = new Image();
      img.onload = function() { resolve(img); };
      img.onerror = function() { reject(new Error("Could not load original photo")); };
      img.src = dataUrl;
    });
  }

  function processIncomingGpsPhotoFile(file, fromSystemCamera) {
    if (!file) return Promise.resolve(null);
    if (fromSystemCamera) {
      try { localStorage.removeItem("oneora_sys_cam_target_v1"); } catch (e) {}
    }
    setGpsStudioBusy(true, "Locking GPS coordinates…");
    var fixPromise = waitForGpsFixIfNeeded(7000, file);
    var decodePromise = decodeGpsImageFileSafely(file);

    return Promise.all([fixPromise, decodePromise]).then(function(results) {
      var hasFixNow = Boolean(results[0] && gpsState.lat != null && gpsState.lon != null);
      var decoded = results[1];
      if (!decoded) throw new Error("Empty photo");
      var nw = decoded.naturalWidth || decoded.width || 0;
      var nh = decoded.naturalHeight || decoded.height || 0;
      if (!nw || !nh) {
        releaseDecodedBitmap(decoded);
        throw new Error("Invalid dimensions");
      }

      if (!hasFixNow && (gpsState.lat == null || gpsState.lon == null)) {
        setGpsStudioBusy(false);
        return openGpsNoFixModal(decoded, nw, nh, false);
      }

      // Brief pause up to 400ms if we just got coords online and mini-map/address hasn't arrived yet
      var needsGeoWait = gpsState.lat != null && gpsState.lon != null && navigator.onLine &&
        ((gpsState.showAddress && !gpsState.address) || (gpsState.showMapThumb && !gpsState.mapTileReady));
      var settleGeo = needsGeoWait
        ? new Promise(function(r) { setTimeout(r, 400); })
        : Promise.resolve();

      return settleGeo.then(function() {
        return finalizeGpsBurnAndView(decoded, nw, nh, false);
      });
    }).catch(function(err) {
      console.error("GPS photo stamp error:", err);
      setGpsStudioBusy(false);
      showToast("Stamp Failed", "Could not read photo. Please try again.", "error");
      return null;
    });
  }

  function handleGpsGalleryImport(file) {
    return processIncomingGpsPhotoFile(file, false);
  }

  function triggerGpsSystemCamera() {
    startGpsLocation(false);
    startGpsCompass();
    var sysIn = document.getElementById("oneoraGpsSystemCamInput");
    if (!sysIn) {
      renderGpsCamUi({ noAutoCam: true });
      sysIn = document.getElementById("oneoraGpsSystemCamInput");
    }
    if (sysIn) {
      try {
        try {
          localStorage.setItem("oneora_sys_cam_target_v1", JSON.stringify({ target: "gpscam", ts: Date.now() }));
        } catch (e0) {}
        sysIn.value = "";
        sysIn.click();
        return true;
      } catch (e) {
        console.warn("GPS system camera trigger failed:", e);
      }
    }
    return false;
  }

  function triggerGpsShutter() {
    if (gpsState.countdownTimer) return;
    if (!gpsState.timerSec) {
      haptic("medium");
      burnGpsPhotoAndSave();
      return;
    }
    gpsState.countdownLeft = gpsState.timerSec;
    var badge = document.getElementById("oneoraGpsCountdown");
    if (badge) {
      badge.textContent = String(gpsState.countdownLeft);
      badge.classList.remove("hidden");
    }
    haptic("light");
    gpsState.countdownTimer = setInterval(function() {
      gpsState.countdownLeft -= 1;
      if (gpsState.countdownLeft <= 0) {
        clearInterval(gpsState.countdownTimer);
        gpsState.countdownTimer = null;
        if (badge) badge.classList.add("hidden");
        haptic("medium");
        burnGpsPhotoAndSave();
      } else {
        if (badge) badge.textContent = String(gpsState.countdownLeft);
        haptic("light");
      }
    }, 1000);
  }

  function syncGpsThumbBadge(bump) {
    var imgEl = document.getElementById("oneoraGpsLastThumbImg");
    var badgeEl = document.getElementById("oneoraGpsThumbCount");
    var emptyIcon = document.getElementById("oneoraGpsThumbEmptyIcon");
    var btn = document.getElementById("oneoraGpsThumbBtn");
    var count = gpsState.captures.length;
    if (count > 0 && gpsState.captures[0]) {
      if (imgEl) {
        imgEl.src = gpsState.captures[0].dataUrl;
        imgEl.classList.remove("hidden");
      }
      if (emptyIcon) emptyIcon.classList.add("hidden");
      if (badgeEl) {
        badgeEl.textContent = String(count);
        badgeEl.classList.remove("hidden");
      }
      if (bump && btn) {
        btn.classList.remove("is-badge-bumping");
        void btn.offsetWidth;
        btn.classList.add("is-badge-bumping");
        setTimeout(function() { btn.classList.remove("is-badge-bumping"); }, 340);
      }
    } else {
      if (imgEl) imgEl.classList.add("hidden");
      if (emptyIcon) emptyIcon.classList.remove("hidden");
      if (badgeEl) badgeEl.classList.add("hidden");
    }
  }

  function buildViewerEditPanelHtml(cap) {
    var m = (cap && cap.meta) || {};
    var tpl = m.template || gpsState.template;
    var pos = m.position || gpsState.position;
    var sz = m.stampSize || gpsState.stampSize;
    var bp = m.brandPos || gpsState.brandPos;
    var bs = m.brandSize || gpsState.brandSize;
    var hideB = Boolean(m.hideBrand);
    var canHide = canHideOneoraBrand();

    return (
      '<div class="space-y-3">' +
        '<div class="flex items-center justify-between gap-2">' +
          '<h4 class="text-sm font-extrabold text-white">' + escHtml(tr("gpsViewerEditTitle", "Update Location / Edit Stamp")) + '</h4>' +
          '<button type="button" id="oneoraGpsViewerEditCloseBtn" class="px-3 py-1 rounded-full bg-white/10 text-xs font-extrabold text-white/85">' + escHtml(tr("gpsViewerCancelEdit", "Cancel")) + '</button>' +
        '</div>' +

        '<button type="button" id="oneoraGpsViewerFetchGpsBtn" class="w-full min-h-[40px] px-3 rounded-xl bg-[#5B3FD0]/85 hover:bg-[#5B3FD0] text-white text-xs font-extrabold">' + escHtml(tr("gpsViewerFetchGpsBtn", "Use Current GPS & Fetch Place")) + '</button>' +

        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">' +
          '<div>' +
            '<label for="oneoraGpsVEditVillage" class="block text-[10px] font-bold text-white/75 mb-1">' + escHtml(tr("gpsVillageLabel", "Village / Place (Manual Override)")) + '</label>' +
            '<input id="oneoraGpsVEditVillage" type="text" maxlength="90" value="' + escHtml(m.manualPlace || m.village || "") + '" placeholder="' + escHtml(tr("gpsVillagePlaceholder", "Type village, hamlet, town or locality…")) + '" class="w-full min-h-[40px] px-3 rounded-xl bg-white/10 border border-white/20 text-xs font-semibold text-white"/>' +
          '</div>' +
          '<div>' +
            '<label for="oneoraGpsVEditNote" class="block text-[10px] font-bold text-white/75 mb-1">' + escHtml(tr("gpsNoteLabel", "Project / Custom Note")) + '</label>' +
            '<input id="oneoraGpsVEditNote" type="text" maxlength="80" value="' + escHtml(m.note || "") + '" placeholder="' + escHtml(tr("gpsNotePlaceholder", "e.g. Site Survey · Plot 14")) + '" class="w-full min-h-[40px] px-3 rounded-xl bg-white/10 border border-white/20 text-xs font-semibold text-white"/>' +
          '</div>' +
          '<div>' +
            '<label for="oneoraGpsVEditDistrict" class="block text-[10px] font-bold text-white/75 mb-1">' + escHtml(tr("gpsDistrictLabel", "District")) + '</label>' +
            '<input id="oneoraGpsVEditDistrict" type="text" maxlength="60" value="' + escHtml(m.district || "") + '" class="w-full min-h-[40px] px-3 rounded-xl bg-white/10 border border-white/20 text-xs font-semibold text-white"/>' +
          '</div>' +
          '<div>' +
            '<label for="oneoraGpsVEditState" class="block text-[10px] font-bold text-white/75 mb-1">' + escHtml(tr("gpsStateLabel", "State")) + '</label>' +
            '<input id="oneoraGpsVEditState" type="text" maxlength="60" value="' + escHtml(m.state || "") + '" class="w-full min-h-[40px] px-3 rounded-xl bg-white/10 border border-white/20 text-xs font-semibold text-white"/>' +
          '</div>' +
          '<div>' +
            '<label for="oneoraGpsVEditLat" class="block text-[10px] font-bold text-white/75 mb-1">' + escHtml(tr("gpsCoordLatShort", "Lat")) + '</label>' +
            '<input id="oneoraGpsVEditLat" type="text" value="' + escHtml(m.lat != null ? Number(m.lat).toFixed(6) : "") + '" placeholder="22.572600" class="w-full min-h-[40px] px-3 rounded-xl bg-white/10 border border-white/20 text-xs font-semibold text-white tabular-nums"/>' +
          '</div>' +
          '<div>' +
            '<label for="oneoraGpsVEditLon" class="block text-[10px] font-bold text-white/75 mb-1">' + escHtml(tr("gpsCoordLonShort", "Long")) + '</label>' +
            '<input id="oneoraGpsVEditLon" type="text" value="' + escHtml(m.lon != null ? Number(m.lon).toFixed(6) : "") + '" placeholder="88.363900" class="w-full min-h-[40px] px-3 rounded-xl bg-white/10 border border-white/20 text-xs font-semibold text-white tabular-nums"/>' +
          '</div>' +
        '</div>' +

        '<div class="grid grid-cols-3 gap-1.5">' +
          ["classic", "minimal", "field"].map(function(t) {
            var lbl = t === "classic" ? tr("gpsTplClassic", "Classic Map") : t === "minimal" ? tr("gpsTplMinimal", "Minimal") : tr("gpsTplField", "Field Survey");
            return '<button type="button" data-vedit-tpl="' + t + '" class="oneora-gps-tpl-chip !bg-white/10 !text-white !border-white/20 ' + (tpl === t ? '!bg-[#5B3FD0] !border-[#CBBBFF]' : '') + '">' + escHtml(lbl) + '</button>';
          }).join("") +
        '</div>' +

        '<div class="grid grid-cols-2 gap-2">' +
          '<div class="grid grid-cols-2 gap-1">' +
            '<button type="button" data-vedit-pos="bottom" class="oneora-gps-tpl-chip !bg-white/10 !text-white !border-white/20 ' + (pos === "bottom" ? '!bg-[#5B3FD0] !border-[#CBBBFF]' : '') + '">' + escHtml(tr("gpsPosBottom", "Bottom")) + '</button>' +
            '<button type="button" data-vedit-pos="top" class="oneora-gps-tpl-chip !bg-white/10 !text-white !border-white/20 ' + (pos === "top" ? '!bg-[#5B3FD0] !border-[#CBBBFF]' : '') + '">' + escHtml(tr("gpsPosTop", "Top")) + '</button>' +
          '</div>' +
          '<div class="grid grid-cols-3 gap-1">' +
            '<button type="button" data-vedit-size="small" class="oneora-gps-tpl-chip !px-1 !bg-white/10 !text-white !border-white/20 ' + (sz === "small" ? '!bg-[#5B3FD0] !border-[#CBBBFF]' : '') + '">' + escHtml(tr("gpsSizeSmall", "S")) + '</button>' +
            '<button type="button" data-vedit-size="medium" class="oneora-gps-tpl-chip !px-1 !bg-white/10 !text-white !border-white/20 ' + (sz === "medium" ? '!bg-[#5B3FD0] !border-[#CBBBFF]' : '') + '">' + escHtml(tr("gpsSizeMedium", "M")) + '</button>' +
            '<button type="button" data-vedit-size="large" class="oneora-gps-tpl-chip !px-1 !bg-white/10 !text-white !border-white/20 ' + (sz === "large" ? '!bg-[#5B3FD0] !border-[#CBBBFF]' : '') + '">' + escHtml(tr("gpsSizeLarge", "L")) + '</button>' +
          '</div>' +
        '</div>' +

        '<div class="grid grid-cols-2 gap-2">' +
          '<div class="space-y-1">' +
            '<div class="text-[10px] font-bold text-white/75">' + escHtml(tr("gpsBrandPosLabel", "Logo Corner")) + '</div>' +
            '<div class="grid grid-cols-4 gap-1">' +
              [["top-left", "TL"], ["top-right", "TR"], ["bottom-left", "BL"], ["bottom-right", "BR"]].map(function(c) {
                return '<button type="button" data-vedit-bpos="' + c[0] + '" class="oneora-gps-tpl-chip !px-1 !text-[10px] !bg-white/10 !text-white !border-white/20 ' + (bp === c[0] ? '!bg-[#5B3FD0] !border-[#CBBBFF]' : '') + '">' + c[1] + '</button>';
              }).join("") +
            '</div>' +
          '</div>' +
          '<div class="space-y-1">' +
            '<div class="text-[10px] font-bold text-white/75">' + escHtml(tr("gpsBrandSizeLabel", "Tag Size")) + '</div>' +
            '<div class="grid grid-cols-3 gap-1">' +
              [["small", "S"], ["medium", "M"], ["large", "L"]].map(function(sItem) {
                return '<button type="button" data-vedit-bsize="' + sItem[0] + '" class="oneora-gps-tpl-chip !px-1 !text-[10px] !bg-white/10 !text-white !border-white/20 ' + (bs === sItem[0] ? '!bg-[#5B3FD0] !border-[#CBBBFF]' : '') + '">' + sItem[1] + '</button>';
              }).join("") +
            '</div>' +
          '</div>' +
        '</div>' +

        '<button type="button" id="oneoraGpsVEditBrandToggle" class="w-full min-h-[38px] px-3 rounded-xl border border-white/20 text-xs font-extrabold text-white/90 bg-white/8">' +
          escHtml(canHide ? (hideB ? (tr("gpsBrandShowBtn", "ONEORA Tag") + ": " + tr("gpsOff", "OFF")) : (tr("gpsBrandShowBtn", "ONEORA Tag") + ": " + tr("gpsOn", "ON"))) : tr("gpsBrandHideBtn", "Hide Tag (ONEORA Plus)")) +
        '</button>' +

        '<button type="button" id="oneoraGpsViewerApplyBtn" class="w-full min-h-[44px] px-4 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold shadow-lg">' + escHtml(tr("gpsViewerApplyBtn", "Apply Stamp")) + '</button>' +
      '</div>'
    );
  }

  function toggleViewerEditPanel(forceShow) {
    var cap = gpsState.captures[gpsState.viewerIndex];
    var panel = document.getElementById("oneoraGpsViewerEditPanel");
    if (!panel || !cap) return;
    var show = forceShow !== undefined ? Boolean(forceShow) : !gpsState.viewerEditing;
    gpsState.viewerEditing = show;
    if (!show) {
      panel.classList.add("hidden");
      panel.innerHTML = "";
      return;
    }

    var draft = Object.assign({}, cap.meta || {});
    panel.innerHTML = buildViewerEditPanelHtml(cap);
    panel.classList.remove("hidden");

    var closeEditBtn = document.getElementById("oneoraGpsViewerEditCloseBtn");
    if (closeEditBtn) closeEditBtn.addEventListener("click", function() { toggleViewerEditPanel(false); });

    panel.querySelectorAll("[data-vedit-tpl]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        draft.template = btn.getAttribute("data-vedit-tpl") || "classic";
        panel.querySelectorAll("[data-vedit-tpl]").forEach(function(b) {
          var active = b.getAttribute("data-vedit-tpl") === draft.template;
          b.classList.toggle("!bg-[#5B3FD0]", active);
          b.classList.toggle("!border-[#CBBBFF]", active);
        });
      });
    });

    panel.querySelectorAll("[data-vedit-pos]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        draft.position = btn.getAttribute("data-vedit-pos") || "bottom";
        panel.querySelectorAll("[data-vedit-pos]").forEach(function(b) {
          var active = b.getAttribute("data-vedit-pos") === draft.position;
          b.classList.toggle("!bg-[#5B3FD0]", active);
          b.classList.toggle("!border-[#CBBBFF]", active);
        });
      });
    });

    panel.querySelectorAll("[data-vedit-size]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        draft.stampSize = btn.getAttribute("data-vedit-size") || "medium";
        panel.querySelectorAll("[data-vedit-size]").forEach(function(b) {
          var active = b.getAttribute("data-vedit-size") === draft.stampSize;
          b.classList.toggle("!bg-[#5B3FD0]", active);
          b.classList.toggle("!border-[#CBBBFF]", active);
        });
      });
    });

    panel.querySelectorAll("[data-vedit-bpos]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        draft.brandPos = btn.getAttribute("data-vedit-bpos") || "top-right";
        panel.querySelectorAll("[data-vedit-bpos]").forEach(function(b) {
          var active = b.getAttribute("data-vedit-bpos") === draft.brandPos;
          b.classList.toggle("!bg-[#5B3FD0]", active);
          b.classList.toggle("!border-[#CBBBFF]", active);
        });
      });
    });

    panel.querySelectorAll("[data-vedit-bsize]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        draft.brandSize = btn.getAttribute("data-vedit-bsize") || "medium";
        panel.querySelectorAll("[data-vedit-bsize]").forEach(function(b) {
          var active = b.getAttribute("data-vedit-bsize") === draft.brandSize;
          b.classList.toggle("!bg-[#5B3FD0]", active);
          b.classList.toggle("!border-[#CBBBFF]", active);
        });
      });
    });

    var brandTog = document.getElementById("oneoraGpsVEditBrandToggle");
    if (brandTog) brandTog.addEventListener("click", function() {
      if (!canHideOneoraBrand()) {
        showToast("ONEORA Plus", tr("gpsBrandPlusHint", "On by default. ONEORA Plus (when subscriptions go live) lets you hide the ONEORA tag."), "info");
        return;
      }
      draft.hideBrand = !Boolean(draft.hideBrand);
      brandTog.textContent = tr("gpsBrandShowBtn", "ONEORA Tag") + ": " + (draft.hideBrand ? tr("gpsOff", "OFF") : tr("gpsOn", "ON"));
    });

    var fetchBtn = document.getElementById("oneoraGpsViewerFetchGpsBtn");
    if (fetchBtn) fetchBtn.addEventListener("click", function() {
      fetchBtn.disabled = true;
      startGpsLocation(true);
      waitForGpsFixIfNeeded(4500, null).then(function() {
        var useLat = gpsState.lat != null ? gpsState.lat : Number((document.getElementById("oneoraGpsVEditLat") || {}).value);
        var useLon = gpsState.lon != null ? gpsState.lon : Number((document.getElementById("oneoraGpsVEditLon") || {}).value);
        if (!isFinite(useLat) || !isFinite(useLon)) {
          fetchBtn.disabled = false;
          showToast(tr("gpsNoGps", "No GPS"), tr("gpsOfflineManualTag", "Offline · Coordinates Only"), "warning");
          return;
        }
        var latIn = document.getElementById("oneoraGpsVEditLat");
        var lonIn = document.getElementById("oneoraGpsVEditLon");
        if (latIn) latIn.value = Number(useLat).toFixed(6);
        if (lonIn) lonIn.value = Number(useLon).toFixed(6);
        fetchReverseGeocodeForCoords(useLat, useLon).then(function(info) {
          fetchBtn.disabled = false;
          if (!info) return;
          var vIn = document.getElementById("oneoraGpsVEditVillage");
          var dIn = document.getElementById("oneoraGpsVEditDistrict");
          var sIn = document.getElementById("oneoraGpsVEditState");
          if (vIn && info.village) vIn.value = info.village;
          if (dIn && info.district) dIn.value = info.district;
          if (sIn && info.state) sIn.value = info.state;
          draft.fullAddress = info.addr || "";
        });
      });
    });

    var applyBtn = document.getElementById("oneoraGpsViewerApplyBtn");
    if (applyBtn) applyBtn.addEventListener("click", function() {
      var idx = gpsState.viewerIndex;
      var curCap = gpsState.captures[idx];
      if (!curCap || !curCap.origDataUrl) return;
      applyBtn.disabled = true;

      var vVal = String((document.getElementById("oneoraGpsVEditVillage") || {}).value || "").trim();
      var dVal = String((document.getElementById("oneoraGpsVEditDistrict") || {}).value || "").trim();
      var sVal = String((document.getElementById("oneoraGpsVEditState") || {}).value || "").trim();
      var nVal = String((document.getElementById("oneoraGpsVEditNote") || {}).value || "").trim();
      var latRaw = String((document.getElementById("oneoraGpsVEditLat") || {}).value || "").trim();
      var lonRaw = String((document.getElementById("oneoraGpsVEditLon") || {}).value || "").trim();
      var latNum = latRaw !== "" ? Number(latRaw) : curCap.meta.lat;
      var lonNum = lonRaw !== "" ? Number(lonRaw) : curCap.meta.lon;

      draft.manualPlace = vVal;
      draft.village = vVal;
      draft.district = dVal;
      draft.state = sVal;
      draft.note = nVal;
      draft.lat = (latNum != null && isFinite(latNum) && Math.abs(latNum) <= 90) ? latNum : null;
      draft.lon = (lonNum != null && isFinite(lonNum) && Math.abs(lonNum) <= 180) ? lonNum : null;

      if (vVal) setManualPlaceAndPersist(vVal);

      decodeDataUrlAsImage(curCap.origDataUrl).then(function(origImg) {
        var iw = origImg.naturalWidth || curCap.width || origImg.width;
        var ih = origImg.naturalHeight || curCap.height || origImg.height;
        var updated = burnGpsStampOntoSource(origImg, iw, ih, false, {
          metaOverride: draft,
          reuseOriginalDataUrl: curCap.origDataUrl,
          updateCaptureIndex: idx,
          skipAutoSave: true
        });
        applyBtn.disabled = false;
        toggleViewerEditPanel(false);
        var vImg = document.getElementById("oneoraGpsViewerImg");
        var vMeta = document.getElementById("oneoraGpsViewerMeta");
        if (vImg && updated) vImg.src = updated.dataUrl;
        if (vMeta && updated) vMeta.textContent = (updated.address ? updated.address + " · " : "") + updated.coordsStr;
        haptic("success");
        showToast(tr("gpsStampUpdatedTitle", "Stamp Updated"), tr("gpsStampUpdatedMsg", "Re-stamped cleanly from original photo at full resolution."), "success");
      }).catch(function() {
        applyBtn.disabled = false;
        showToast(tr("camSaveFailed", "Could not update stamp"), "", "error");
      });
    });
  }

  function ensureStandaloneGpsViewer() {
    var existing = document.getElementById("oneoraGpsPhotoViewer");
    if (existing) return existing;

    var viewer = document.createElement("div");
    viewer.id = "oneoraGpsPhotoViewer";
    viewer.className = "hidden fixed inset-0 z-[135] flex-col bg-black text-white";
    viewer.setAttribute("role", "dialog");
    viewer.setAttribute("aria-modal", "true");
    viewer.setAttribute("aria-label", "GPS Photo Result");
    viewer.innerHTML =
      '<div class="oneora-gps-topbar flex items-center justify-between gap-2 px-4 pb-3">' +
        '<button type="button" id="oneoraGpsViewerCloseBtn" aria-label="Close photo" class="oneora-cam-min-icon">' +
          '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>' +
        '</button>' +
        '<span id="oneoraGpsViewerMeta" class="text-xs font-bold text-white/85 truncate max-w-[44%]"></span>' +
        '<div class="flex items-center gap-1.5">' +
          '<button type="button" id="oneoraGpsViewerEditBtn" class="oneora-gps-pill">' + escHtml(tr("gpsViewerEditBtn", "Edit Stamp")) + '</button>' +
          '<button type="button" id="oneoraGpsViewerCopyBtn" class="oneora-gps-pill">' + escHtml(tr("gpsViewerCopyGps", "Copy GPS")) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="flex-1 flex items-center justify-center p-3 overflow-hidden relative">' +
        '<img id="oneoraGpsViewerImg" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="GPS Stamped Photo" class="max-w-full max-h-full object-contain rounded-2xl"/>' +
        '<div id="oneoraGpsViewerEditPanel" class="hidden absolute inset-x-3 bottom-3 z-20 max-w-lg mx-auto rounded-3xl bg-[#141022]/96 border border-white/20 p-4 shadow-2xl max-h-[72vh] overflow-y-auto backdrop-blur-md"></div>' +
      '</div>' +
      '<div class="oneora-gps-bottombar px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex items-center justify-center gap-2">' +
        '<button type="button" id="oneoraGpsViewerRetakeBtn" class="flex-1 max-w-[130px] min-h-[46px] rounded-full bg-white/15 text-white text-xs font-extrabold">' + escHtml(tr("gpsViewerRetake", "Take Another")) + '</button>' +
        '<button type="button" id="oneoraGpsViewerSaveBtn" class="flex-1 max-w-[130px] min-h-[46px] rounded-full bg-white/15 text-white text-xs font-extrabold">' + escHtml(tr("gpsViewerSaveAgain", "Save Again")) + '</button>' +
        '<button type="button" id="oneoraGpsViewerShareBtn" class="flex-1 max-w-[140px] min-h-[46px] rounded-full bg-[#5B3FD0] text-white text-xs font-extrabold shadow-lg">' + escHtml(tr("gpsViewerSharePhoto", "Share Photo")) + '</button>' +
      '</div>';

    document.body.appendChild(viewer);

    var vClose = document.getElementById("oneoraGpsViewerCloseBtn");
    if (vClose) vClose.addEventListener("click", closeGpsPhotoViewer);
    var vEdit = document.getElementById("oneoraGpsViewerEditBtn");
    if (vEdit) vEdit.addEventListener("click", function() {
      haptic("light");
      toggleViewerEditPanel();
    });
    var vCopy = document.getElementById("oneoraGpsViewerCopyBtn");
    if (vCopy) vCopy.addEventListener("click", function() {
      var cap = gpsState.captures[gpsState.viewerIndex];
      if (cap && cap.coordsStr) copyText(cap.coordsStr, "GPS");
    });
    var vRetake = document.getElementById("oneoraGpsViewerRetakeBtn");
    if (vRetake) vRetake.addEventListener("click", function() {
      closeGpsPhotoViewer();
      if (!gpsState.fullOpen) {
        haptic("medium");
        triggerGpsSystemCamera();
      }
    });
    var vSave = document.getElementById("oneoraGpsViewerSaveBtn");
    if (vSave) vSave.addEventListener("click", function() {
      var cap = gpsState.captures[gpsState.viewerIndex];
      if (cap) saveImageDataUrl(cap.dataUrl, cap.filename, "image/jpeg");
    });
    var vShare = document.getElementById("oneoraGpsViewerShareBtn");
    if (vShare) vShare.addEventListener("click", function() {
      var cap = gpsState.captures[gpsState.viewerIndex];
      if (cap) shareImageDataUrl(cap.dataUrl, cap.filename, "ONEORA GPS Photo", cap.coordsStr);
    });

    return viewer;
  }

  function openGpsPhotoViewer(idx) {
    var cap = gpsState.captures[idx];
    if (!cap) return;
    gpsState.viewerIndex = idx;
    gpsState.viewerEditing = false;
    var viewer = ensureStandaloneGpsViewer();
    var editPanel = document.getElementById("oneoraGpsViewerEditPanel");
    if (editPanel) {
      editPanel.classList.add("hidden");
      editPanel.innerHTML = "";
    }
    var vImg = document.getElementById("oneoraGpsViewerImg");
    var vMeta = document.getElementById("oneoraGpsViewerMeta");
    var vRetake = document.getElementById("oneoraGpsViewerRetakeBtn");
    if (!viewer || !vImg) return;
    vImg.src = cap.dataUrl;
    if (vMeta) {
      var resInfo = (global.OneoraGpsPro && typeof global.OneoraGpsPro.formatResolutionAndSize === "function")
        ? global.OneoraGpsPro.formatResolutionAndSize(cap.width, cap.height, cap.outputBytes)
        : (cap.width + " × " + cap.height);
      vMeta.textContent = resInfo;
    }
    if (vRetake) vRetake.textContent = gpsState.fullOpen ? tr("gpsViewerLiveCam", "Live Camera") : tr("gpsViewerRetake", "Take Another");
    viewer.classList.remove("hidden");
    viewer.classList.add("flex");
    if (global.OneoraNav) {
      global.OneoraNav.push("viewer:gpsPhoto", closeGpsPhotoViewer, { kind: "viewer", elementId: "oneoraGpsPhotoViewer" });
    }
  }

  function closeGpsPhotoViewer() {
    if (global.OneoraNav) global.OneoraNav.remove("viewer:gpsPhoto");
    gpsState.viewerIndex = -1;
    gpsState.viewerEditing = false;
    var viewer = document.getElementById("oneoraGpsPhotoViewer");
    if (viewer) {
      viewer.classList.add("hidden");
      viewer.classList.remove("flex");
      if (!gpsState.fullOpen && viewer.parentElement === document.body) {
        viewer.remove();
      }
    }
  }

  function openGpsCustomizeSheet() {
    var sheet = document.getElementById("oneoraGpsCustomizeSheet");
    if (!sheet) return;
    gpsState.sheetOpen = true;
    sheet.classList.remove("hidden");
    sheet.classList.add("flex");
    if (global.OneoraNav) {
      global.OneoraNav.push("sheet:oneoraGpsCustomizeSheet", closeGpsCustomizeSheet, { kind: "sheet", elementId: "oneoraGpsCustomizeSheet" });
    }
    haptic("light");
  }

  function closeGpsCustomizeSheet() {
    if (global.OneoraNav) global.OneoraNav.remove("sheet:oneoraGpsCustomizeSheet");
    var sheet = document.getElementById("oneoraGpsCustomizeSheet");
    if (!sheet) return;
    gpsState.sheetOpen = false;
    sheet.classList.add("hidden");
    sheet.classList.remove("flex");
  }

  function openGpsFullScreenCamera() {
    var existing = document.getElementById("oneoraGpsFullModal");
    if (existing) existing.remove();

    gpsState.fullOpen = true;
    document.body.style.overflow = "hidden";

    var modal = document.createElement("div");
    modal.id = "oneoraGpsFullModal";
    modal.className = "oneora-gps-fullscreen";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "GPS Map Camera");

    modal.innerHTML =
      '<input type="file" id="oneoraGpsImportInput" accept="image/*" class="hidden"/>' +
      '<div id="oneoraGpsViewport" class="relative flex-1 w-full h-full overflow-hidden bg-black">' +
        '<video id="oneoraGpsVideo" autoplay playsinline muted class="absolute inset-0 w-full h-full object-cover"></video>' +
        '<div id="oneoraGpsGrid" class="pointer-events-none absolute inset-0 ' + (gpsState.gridOn ? '' : 'hidden') + '">' +
          '<div class="absolute inset-y-0 left-1/3 w-px bg-white/30"></div>' +
          '<div class="absolute inset-y-0 left-2/3 w-px bg-white/30"></div>' +
          '<div class="absolute inset-x-0 top-1/3 h-px bg-white/30"></div>' +
          '<div class="absolute inset-x-0 top-2/3 h-px bg-white/30"></div>' +
        '</div>' +
        '<div id="oneoraGpsFocusRing" class="hidden pointer-events-none absolute z-10 w-16 h-16 -ml-8 -mt-8 rounded-full border-2 border-white/90 shadow-[0_0_0_2px_rgba(0,0,0,0.35)] transition-transform duration-150"></div>' +
        '<div id="oneoraGpsCountdown" class="hidden absolute inset-0 z-20 flex items-center justify-center bg-black/35 text-white text-7xl font-extrabold tabular-nums pointer-events-none"></div>' +
        '<div id="oneoraGpsFlashEl" class="pointer-events-none absolute inset-0 z-30 bg-white opacity-0 transition-opacity duration-150"></div>' +

        // Camera Fallback Overlay
        '<div id="oneoraGpsCamFallback" class="hidden absolute inset-0 z-15 flex-col items-center justify-center px-6 text-center bg-[#141022]/92 backdrop-blur-md">' +
          '<p id="oneoraGpsCamFallbackMsg" class="text-sm text-white/85 max-w-sm leading-relaxed"></p>' +
          '<div class="flex flex-wrap items-center justify-center gap-2.5 mt-5">' +
            '<button type="button" id="oneoraGpsCamRetryBtn" class="min-h-[46px] px-5 rounded-full bg-[#5B3FD0] text-white text-sm font-extrabold">' + escHtml(tr("gpsCamRetryBtn", "Retry Camera")) + '</button>' +
            '<button type="button" id="oneoraGpsFallbackImportBtn" class="min-h-[46px] px-5 rounded-full bg-white/15 text-white text-sm font-bold">' + escHtml(tr("gpsStampGallery", "Stamp Gallery Photo")) + '</button>' +
          '</div>' +
        '</div>' +

        // Minimal Top Bar: Close | Live GPS Pill | Torch, Flip, Grid, Timer
        '<div class="oneora-gps-topbar absolute top-0 inset-x-0 z-20 flex items-center justify-between gap-2 px-3.5 sm:px-5 pb-3">' +
          '<button type="button" id="oneoraGpsCloseFullBtn" aria-label="Close GPS Camera" class="oneora-cam-min-icon">' +
            '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>' +
          '</button>' +

          '<button type="button" id="oneoraGpsStatusPillBtn" class="oneora-gps-pill">' +
            '<span id="oneoraGpsPillDot" class="oneora-gps-dot"></span>' +
            '<span id="oneoraGpsPillText">' + escHtml(tr("gpsLocating", "Locating…")) + '</span>' +
          '</button>' +

          '<div class="flex items-center gap-1.5">' +
            '<button type="button" id="oneoraGpsFlashBtn" aria-label="Toggle flash" class="oneora-cam-min-icon !w-10 !h-10">' +
              '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>' +
            '</button>' +
            '<button type="button" id="oneoraGpsFlipBtn" aria-label="Flip camera" class="oneora-cam-min-icon !w-10 !h-10">' +
              '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>' +
            '</button>' +
            '<button type="button" id="oneoraGpsGridBtn" aria-label="Toggle grid" class="oneora-cam-min-icon !w-10 !h-10 ' + (gpsState.gridOn ? 'is-torch-on' : '') + '">' +
              '<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/></svg>' +
            '</button>' +
            '<button type="button" id="oneoraGpsTimerBtn" aria-label="Self timer" class="oneora-cam-min-icon !w-10 !h-10 text-[11px] font-extrabold">' +
              (gpsState.timerSec ? (gpsState.timerSec + "s") : '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M9 2h6"/></svg>') +
            '</button>' +
          '</div>' +
        '</div>' +

        // Fixed Corner ONEORA GPS Map Camera Branding Tag Preview
        '<div id="oneoraGpsModalBrandCorner" class="absolute inset-0 pointer-events-none z-20"></div>' +

        // Positionable Live WYSIWYG GPS Stamp Card Overlay
        '<div id="oneoraGpsStampPreviewWrap" class="absolute inset-x-3.5 sm:inset-x-5 z-20 pointer-events-none">' +
          '<div class="max-w-lg mx-auto">' +
            '<div id="oneoraGpsStampPreview"></div>' +
          '</div>' +
        '</div>' +

        // Bottom Bar: Thumbnail | Big Shutter | Customize
        '<div class="oneora-gps-bottombar absolute bottom-0 inset-x-0 z-20 px-3.5 sm:px-5 pt-4">' +
          '<div class="flex items-center justify-between max-w-sm mx-auto pt-1">' +
            '<button type="button" id="oneoraGpsThumbBtn" aria-label="Captured photos or stamp gallery image" class="oneora-cam-mini-thumb !w-13 !h-13 !rounded-2xl flex items-center justify-center">' +
              '<img id="oneoraGpsLastThumbImg" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="Last GPS photo" class="hidden w-full h-full object-cover rounded-[13px]"/>' +
              '<span id="oneoraGpsThumbEmptyIcon" class="text-white/90 flex items-center justify-center">' +
                '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>' +
              '</span>' +
              '<span id="oneoraGpsThumbCount" class="hidden oneora-cam-mini-badge tabular-nums">0</span>' +
            '</button>' +

            '<button type="button" id="oneoraGpsShutterBtn" aria-label="Capture GPS Photo" class="oneora-gps-shutter">' +
              '<span class="oneora-gps-shutter-core"></span>' +
            '</button>' +

            '<button type="button" id="oneoraGpsCustomizeBtn" aria-label="Stamp style and map options" class="oneora-cam-side-min">' +
              '<svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>' +
              '<span>' + escHtml(tr("gpsStampWord", "Stamp")) + '</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      // Bottom Sheet: Stamp Template, Position, Size, Village Override, ONEORA Branding & Import Photo
      '<div id="oneoraGpsCustomizeSheet" class="hidden fixed inset-0 z-[126] items-end sm:items-center justify-center">' +
        '<div id="oneoraGpsSheetBackdrop" class="absolute inset-0 bg-black/55 backdrop-blur-xs"></div>' +
        '<div class="relative z-10 w-full max-w-md bg-white dark:bg-[#1A1429] text-[#2B2236] dark:text-[#F5EEFF] rounded-t-[28px] sm:rounded-[28px] border border-[var(--oneora-border)] px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl space-y-4 max-h-[84dvh] overflow-y-auto">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<h3 class="text-base font-extrabold">' + escHtml(tr("gpsCustomSheetTitle", "GPS Stamp Options")) + '</h3>' +
            '<button type="button" id="oneoraGpsSheetCloseBtn" aria-label="Close options" class="w-9 h-9 rounded-full bg-[var(--oneora-bg)] font-extrabold inline-flex items-center justify-center">✕</button>' +
          '</div>' +

          '<div class="space-y-1.5">' +
            '<div class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsStampTemplateLabel", "Stamp Template")) + '</div>' +
            '<div class="grid grid-cols-3 gap-2">' +
              ["classic", "minimal", "field"].map(function(t) {
                var lbl = t === "classic" ? tr("gpsTplClassic", "Classic Map") : t === "minimal" ? tr("gpsTplMinimal", "Minimal") : tr("gpsTplField", "Field Survey");
                return '<button type="button" data-gps-tpl="' + t + '" class="oneora-gps-tpl-chip ' + (gpsState.template === t ? 'is-active' : '') + '">' + escHtml(lbl) + '</button>';
              }).join("") +
            '</div>' +
          '</div>' +

          '<div class="grid grid-cols-2 gap-3">' +
            '<div class="space-y-1.5">' +
              '<div class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsStampPosLabel", "Stamp Position")) + '</div>' +
              '<div class="grid grid-cols-2 gap-1.5">' +
                '<button type="button" data-gps-pos="bottom" class="oneora-gps-tpl-chip ' + (gpsState.position === "bottom" ? 'is-active' : '') + '">' + escHtml(tr("gpsPosBottom", "Bottom")) + '</button>' +
                '<button type="button" data-gps-pos="top" class="oneora-gps-tpl-chip ' + (gpsState.position === "top" ? 'is-active' : '') + '">' + escHtml(tr("gpsPosTop", "Top")) + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="space-y-1.5">' +
              '<div class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsStampSizeLabel", "Stamp Size")) + '</div>' +
              '<div class="grid grid-cols-3 gap-1">' +
                '<button type="button" data-gps-size="small" class="oneora-gps-tpl-chip !px-1 ' + (gpsState.stampSize === "small" ? 'is-active' : '') + '">S</button>' +
                '<button type="button" data-gps-size="medium" class="oneora-gps-tpl-chip !px-1 ' + (gpsState.stampSize === "medium" ? 'is-active' : '') + '">M</button>' +
                '<button type="button" data-gps-size="large" class="oneora-gps-tpl-chip !px-1 ' + (gpsState.stampSize === "large" ? 'is-active' : '') + '">L</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="space-y-1.5">' +
            '<div class="flex items-center justify-between gap-2">' +
              '<label for="oneoraGpsManualPlaceInput" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsVillageLabel", "Village / Place (Manual Override)")) + '</label>' +
              '<button type="button" id="oneoraGpsManualClearBtn" class="text-[11px] font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF]">' + escHtml(tr("clearBtn", "Clear")) + '</button>' +
            '</div>' +
            '<input id="oneoraGpsManualPlaceInput" type="text" maxlength="90" value="' + escHtml(gpsState.manualPlace) + '" placeholder="' + escHtml(tr("gpsVillagePlaceholder", "Type village, hamlet, town or locality…")) + '" class="w-full min-h-[44px] px-3.5 rounded-2xl border border-[var(--oneora-border)] bg-[var(--oneora-bg)] text-xs font-semibold text-[#2B2236] dark:text-[#F5EEFF]"/>' +
            '<p class="text-[10.5px] font-medium text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsVillageHint", "Remembered automatically & always overrides auto-location (great offline).")) + '</p>' +
          '</div>' +

          '<div class="space-y-1.5">' +
            '<div class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsMapStyleLabel", "Mini-Map Style (Online only)")) + '</div>' +
            '<div class="grid grid-cols-2 gap-2">' +
              '<button type="button" data-gps-mapstyle="normal" class="oneora-gps-tpl-chip ' + (gpsState.mapStyle === "normal" ? 'is-active' : '') + '">' + escHtml(tr("gpsMapNormal", "Normal Map")) + '</button>' +
              '<button type="button" data-gps-mapstyle="satellite" class="oneora-gps-tpl-chip ' + (gpsState.mapStyle === "satellite" ? 'is-active' : '') + '">' + escHtml(tr("gpsMapSatellite", "Satellite")) + '</button>' +
            '</div>' +
          '</div>' +

          '<div class="space-y-1.5">' +
            '<label for="oneoraGpsNoteInput" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsNoteLabel", "Project / Custom Note")) + '</label>' +
            '<input id="oneoraGpsNoteInput" type="text" maxlength="80" value="' + escHtml(gpsState.note) + '" placeholder="' + escHtml(tr("gpsNotePlaceholder", "e.g. Site Survey · Plot 14")) + '" class="w-full min-h-[44px] px-3.5 rounded-2xl border border-[var(--oneora-border)] bg-[var(--oneora-bg)] text-xs font-semibold text-[#2B2236] dark:text-[#F5EEFF]"/>' +
          '</div>' +

          '<div class="grid grid-cols-3 gap-2">' +
            '<button type="button" id="oneoraGpsAddrToggle" class="oneora-gps-tpl-chip ' + (gpsState.showAddress ? 'is-active' : '') + '">' + escHtml(tr("gpsToggleAddress", "Address")) + ': ' + escHtml(gpsState.showAddress ? tr("gpsOn", "ON") : tr("gpsOff", "OFF")) + '</button>' +
            '<button type="button" id="oneoraGpsMapToggle" class="oneora-gps-tpl-chip ' + (gpsState.showMapThumb ? 'is-active' : '') + '">' + escHtml(tr("gpsToggleMap", "Map")) + ': ' + escHtml(gpsState.showMapThumb ? tr("gpsOn", "ON") : tr("gpsOff", "OFF")) + '</button>' +
            '<button type="button" id="oneoraGpsTelToggle" class="oneora-gps-tpl-chip ' + (gpsState.showTelemetry ? 'is-active' : '') + '">' + escHtml(tr("gpsToggleTelemetry", "Alt/Dir")) + ': ' + escHtml(gpsState.showTelemetry ? tr("gpsOn", "ON") : tr("gpsOff", "OFF")) + '</button>' +
          '</div>' +

          '<div class="p-3 rounded-2xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)] space-y-2.5">' +
            '<div class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("gpsBrandSectionLabel", "ONEORA Branding Tag")) + '</div>' +
            '<div class="grid grid-cols-2 gap-2.5">' +
              '<div class="space-y-1">' +
                '<div class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsBrandPosLabel", "Logo Corner")) + '</div>' +
                '<div class="grid grid-cols-4 gap-1">' +
                  [["top-left", "TL"], ["top-right", "TR"], ["bottom-left", "BL"], ["bottom-right", "BR"]].map(function(c) {
                    return '<button type="button" data-gps-brandpos="' + c[0] + '" class="oneora-gps-tpl-chip !px-1 !text-[10px] ' + (gpsState.brandPos === c[0] ? 'is-active' : '') + '">' + c[1] + '</button>';
                  }).join("") +
                '</div>' +
              '</div>' +
              '<div class="space-y-1">' +
                '<div class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsBrandSizeLabel", "Tag Size")) + '</div>' +
                '<div class="grid grid-cols-3 gap-1">' +
                  '<button type="button" data-gps-brandsize="small" class="oneora-gps-tpl-chip !px-1 !text-[10px] ' + (gpsState.brandSize === "small" ? 'is-active' : '') + '">S</button>' +
                  '<button type="button" data-gps-brandsize="medium" class="oneora-gps-tpl-chip !px-1 !text-[10px] ' + (gpsState.brandSize === "medium" ? 'is-active' : '') + '">M</button>' +
                  '<button type="button" data-gps-brandsize="large" class="oneora-gps-tpl-chip !px-1 !text-[10px] ' + (gpsState.brandSize === "large" ? 'is-active' : '') + '">L</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<button type="button" id="oneoraGpsBrandToggle" class="w-full min-h-[38px] px-3 rounded-xl border border-[var(--oneora-border)] text-xs font-extrabold ' + (!canHideOneoraBrand() || !gpsState.hideBrand ? 'is-active bg-[#5B3FD0]/10 text-[#5B3FD0] dark:text-[#CBBBFF]' : 'text-[#5C506B] dark:text-[#C5B9DA]') + '">' +
              escHtml(canHideOneoraBrand() ? (tr("gpsBrandShowBtn", "ONEORA Tag") + ": " + (gpsState.hideBrand ? tr("gpsOff", "OFF") : tr("gpsOn", "ON"))) : tr("gpsBrandHideBtn", "Hide Tag (ONEORA Plus)")) +
            '</button>' +
            '<p class="text-[10px] font-medium text-[#5C506B] dark:text-[#C5B9DA] leading-snug">' + escHtml(tr("gpsBrandPlusHint", "On by default. ONEORA Plus (when subscriptions go live) lets you hide the ONEORA tag.")) + '</p>' +
          '</div>' +

          '<div class="flex items-center gap-2 pt-2 border-t border-[var(--oneora-border)]">' +
            '<button type="button" id="oneoraGpsStampGalleryBtn" class="flex-1 min-h-[44px] px-3 rounded-full bg-[#E4D9FF] dark:bg-[#2F244D] text-[#3E26A0] dark:text-[#E4D9FF] text-xs font-extrabold">' + escHtml(tr("gpsStampGallery", "Stamp Gallery Photo")) + '</button>' +
            '<button type="button" id="oneoraGpsSheetDoneBtn" class="flex-1 min-h-[44px] px-3 rounded-full bg-[#5B3FD0] text-white text-xs font-extrabold">' + escHtml(tr("gpsDoneBtn", "Done")) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var staleViewer = document.getElementById("oneoraGpsPhotoViewer");
    if (staleViewer) staleViewer.remove();
    document.body.appendChild(modal);
    if (global.OneoraNav) {
      global.OneoraNav.push("viewer:gpsFull", function() {
        stopGpsCam();
        renderGpsRecentStrip();
      }, { kind: "viewer", elementId: "oneoraGpsFullModal" });
    }

    // Wire events
    var importInput = document.getElementById("oneoraGpsImportInput");
    if (importInput) importInput.addEventListener("change", function(e) {
      var f = e.target && e.target.files && e.target.files[0];
      if (f) handleGpsGalleryImport(f);
      importInput.value = "";
    });

    var closeFullBtn = document.getElementById("oneoraGpsCloseFullBtn");
    if (closeFullBtn) closeFullBtn.addEventListener("click", function() {
      haptic("light");
      if (global.OneoraNav && global.OneoraNav.has("viewer:gpsFull")) {
        global.OneoraNav.pop();
        return;
      }
      stopGpsCam();
      renderGpsRecentStrip();
    });

    var statusPillBtn = document.getElementById("oneoraGpsStatusPillBtn");
    if (statusPillBtn) statusPillBtn.addEventListener("click", handleGpsStatusPillTap);

    var vid = document.getElementById("oneoraGpsVideo");
    if (vid) vid.addEventListener("click", function(e) {
      var vp = document.getElementById("oneoraGpsViewport");
      var ring = document.getElementById("oneoraGpsFocusRing");
      if (!vp || !ring) return;
      var r = vp.getBoundingClientRect();
      var rx = e.clientX - r.left;
      var ry = e.clientY - r.top;
      ring.style.left = Math.round(rx) + "px";
      ring.style.top = Math.round(ry) + "px";
      ring.classList.remove("hidden");
      ring.style.transform = "scale(1.2)";
      setTimeout(function() { ring.style.transform = "scale(0.95)"; }, 30);
      clearTimeout(gpsState.focusTimer);
      gpsState.focusTimer = setTimeout(function() { ring.classList.add("hidden"); }, 800);
      if (gpsState.track && typeof gpsState.track.applyConstraints === "function") {
        try {
          var caps = typeof gpsState.track.getCapabilities === "function" ? gpsState.track.getCapabilities() : null;
          if (caps && caps.pointsOfInterest) {
            gpsState.track.applyConstraints({
              advanced: [{ pointsOfInterest: [{ x: clamp(rx / r.width, 0.05, 0.95), y: clamp(ry / r.height, 0.05, 0.95) }] }]
            }).catch(function() {});
          }
        } catch (err) {}
      }
    });

    var flipBtn = document.getElementById("oneoraGpsFlipBtn");
    if (flipBtn) flipBtn.addEventListener("click", function() {
      haptic("light");
      gpsState.facingMode = gpsState.facingMode === "environment" ? "user" : "environment";
      startGpsCameraStream();
    });

    var gridBtn = document.getElementById("oneoraGpsGridBtn");
    if (gridBtn) gridBtn.addEventListener("click", function() {
      haptic("select");
      gpsState.gridOn = !gpsState.gridOn;
      gridBtn.classList.toggle("is-torch-on", gpsState.gridOn);
      var g = document.getElementById("oneoraGpsGrid");
      if (g) g.classList.toggle("hidden", !gpsState.gridOn);
    });

    var flashBtn = document.getElementById("oneoraGpsFlashBtn");
    if (flashBtn) flashBtn.addEventListener("click", function() {
      haptic("light");
      var next = !gpsState.torchOn;
      if (global.OneoraNative && typeof global.OneoraNative.setTorch === "function") {
        var r = global.OneoraNative.setTorch(next);
        if (r && r.supported) {
          gpsState.torchOn = next;
          flashBtn.classList.toggle("is-torch-on", next);
          return;
        }
      }
      if (gpsState.track && typeof gpsState.track.getCapabilities === "function") {
        var caps = gpsState.track.getCapabilities();
        if (caps && caps.torch) {
          gpsState.track.applyConstraints({ advanced: [{ torch: next }] }).then(function() {
            gpsState.torchOn = next;
            flashBtn.classList.toggle("is-torch-on", next);
          }).catch(function() {
            showToast(tr("flashUnsupported", "Flash unsupported on this camera"), "", "warning");
          });
          return;
        }
      }
      showToast(tr("flashUnsupported", "Flash unsupported on this camera"), "", "warning");
    });

    var timerBtn = document.getElementById("oneoraGpsTimerBtn");
    if (timerBtn) timerBtn.addEventListener("click", function() {
      haptic("select");
      var seq = [0, 3, 5, 10];
      gpsState.timerSec = seq[(seq.indexOf(gpsState.timerSec) + 1) % seq.length];
      timerBtn.innerHTML = gpsState.timerSec
        ? (gpsState.timerSec + "s")
        : '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M9 2h6"/></svg>';
      timerBtn.classList.toggle("is-torch-on", gpsState.timerSec > 0);
    });

    var shutter = document.getElementById("oneoraGpsShutterBtn");
    if (shutter) shutter.addEventListener("click", triggerGpsShutter);

    var thumbBtn = document.getElementById("oneoraGpsThumbBtn");
    if (thumbBtn) thumbBtn.addEventListener("click", function() {
      haptic("light");
      if (gpsState.captures.length > 0) {
        openGpsPhotoViewer(0);
      } else if (importInput) {
        importInput.click();
      }
    });

    var customBtn = document.getElementById("oneoraGpsCustomizeBtn");
    if (customBtn) customBtn.addEventListener("click", openGpsCustomizeSheet);
    var sheetBg = document.getElementById("oneoraGpsSheetBackdrop");
    if (sheetBg) sheetBg.addEventListener("click", closeGpsCustomizeSheet);
    var sheetClose = document.getElementById("oneoraGpsSheetCloseBtn");
    if (sheetClose) sheetClose.addEventListener("click", closeGpsCustomizeSheet);
    var sheetDone = document.getElementById("oneoraGpsSheetDoneBtn");
    if (sheetDone) sheetDone.addEventListener("click", closeGpsCustomizeSheet);

    var retryBtn = document.getElementById("oneoraGpsCamRetryBtn");
    if (retryBtn) retryBtn.addEventListener("click", startGpsCameraStream);
    var fbImportBtn = document.getElementById("oneoraGpsFallbackImportBtn");
    if (fbImportBtn && importInput) fbImportBtn.addEventListener("click", function() { importInput.click(); });
    var stampGalBtn = document.getElementById("oneoraGpsStampGalleryBtn");
    if (stampGalBtn && importInput) stampGalBtn.addEventListener("click", function() { importInput.click(); });

    modal.querySelectorAll("[data-gps-tpl]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        haptic("select");
        gpsState.template = btn.getAttribute("data-gps-tpl") || "classic";
        try { localStorage.setItem(GPS_TPL_KEY, gpsState.template); } catch (e) {}
        modal.querySelectorAll("[data-gps-tpl]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-gps-tpl") === gpsState.template);
        });
        document.querySelectorAll("[data-gps-studio-tpl]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-gps-studio-tpl") === gpsState.template);
        });
        updateGpsOverlay();
      });
    });

    modal.querySelectorAll("[data-gps-pos]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        haptic("select");
        gpsState.position = btn.getAttribute("data-gps-pos") || "bottom";
        try { localStorage.setItem(GPS_POS_KEY, gpsState.position); } catch (e) {}
        modal.querySelectorAll("[data-gps-pos]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-gps-pos") === gpsState.position);
        });
        document.querySelectorAll("[data-gps-studio-pos]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-gps-studio-pos") === gpsState.position);
        });
        updateGpsOverlay();
      });
    });

    modal.querySelectorAll("[data-gps-size]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        haptic("select");
        gpsState.stampSize = btn.getAttribute("data-gps-size") || "medium";
        try { localStorage.setItem(GPS_SIZE_KEY, gpsState.stampSize); } catch (e) {}
        modal.querySelectorAll("[data-gps-size]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-gps-size") === gpsState.stampSize);
        });
        document.querySelectorAll("[data-gps-studio-size]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-gps-studio-size") === gpsState.stampSize);
        });
        updateGpsOverlay();
      });
    });

    modal.querySelectorAll("[data-gps-mapstyle]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        haptic("select");
        gpsState.mapStyle = btn.getAttribute("data-gps-mapstyle") || "normal";
        try { localStorage.setItem(GPS_MAP_STYLE_KEY, gpsState.mapStyle); } catch (e) {}
        modal.querySelectorAll("[data-gps-mapstyle]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-gps-mapstyle") === gpsState.mapStyle);
        });
        document.querySelectorAll("[data-gps-studio-mapstyle]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-gps-studio-mapstyle") === gpsState.mapStyle);
        });
        gpsState.mapTileUrl = "";
        gpsState.mapTileReady = false;
        if (gpsState.lat != null && gpsState.lon != null) loadMapThumbnail(gpsState.lat, gpsState.lon);
        updateGpsOverlay();
      });
    });

    var manualIn = document.getElementById("oneoraGpsManualPlaceInput");
    var manualClearBtn = document.getElementById("oneoraGpsManualClearBtn");
    if (manualIn) manualIn.addEventListener("input", function() {
      setManualPlaceAndPersist(manualIn.value);
      var sManual = document.getElementById("oneoraGpsStudioManualPlaceInput");
      if (sManual && sManual.value !== gpsState.manualPlace) sManual.value = gpsState.manualPlace;
      updateGpsStatusPills();
      updateGpsOverlay();
    });
    if (manualClearBtn) manualClearBtn.addEventListener("click", function() {
      haptic("light");
      setManualPlaceAndPersist("");
      if (manualIn) manualIn.value = "";
      var sManual = document.getElementById("oneoraGpsStudioManualPlaceInput");
      if (sManual) sManual.value = "";
      updateGpsStatusPills();
      updateGpsOverlay();
    });

    var noteIn = document.getElementById("oneoraGpsNoteInput");
    if (noteIn) noteIn.addEventListener("input", function() {
      gpsState.note = noteIn.value;
      try { localStorage.setItem(GPS_NOTE_KEY, gpsState.note); } catch (e) {}
      var sNote = document.getElementById("oneoraGpsStudioNoteInput");
      if (sNote && sNote.value !== gpsState.note) sNote.value = gpsState.note;
      updateGpsOverlay();
    });

    var addrBtn = document.getElementById("oneoraGpsAddrToggle");
    if (addrBtn) addrBtn.addEventListener("click", function() {
      gpsState.showAddress = !gpsState.showAddress;
      haptic("select");
      var txt = tr("gpsToggleAddress", "Address") + ": " + (gpsState.showAddress ? tr("gpsOn", "ON") : tr("gpsOff", "OFF"));
      addrBtn.textContent = txt;
      addrBtn.classList.toggle("is-active", gpsState.showAddress);
      var sAddr = document.getElementById("oneoraGpsStudioAddrToggle");
      if (sAddr) { sAddr.textContent = txt; sAddr.classList.toggle("is-active", gpsState.showAddress); }
      if (gpsState.showAddress && gpsState.lat != null) reverseGeocodeCached(gpsState.lat, gpsState.lon);
      updateGpsOverlay();
    });

    var mapBtn = document.getElementById("oneoraGpsMapToggle");
    if (mapBtn) mapBtn.addEventListener("click", function() {
      gpsState.showMapThumb = !gpsState.showMapThumb;
      haptic("select");
      var txt = tr("gpsToggleMap", "Map") + ": " + (gpsState.showMapThumb ? tr("gpsOn", "ON") : tr("gpsOff", "OFF"));
      mapBtn.textContent = txt;
      mapBtn.classList.toggle("is-active", gpsState.showMapThumb);
      var sMap = document.getElementById("oneoraGpsStudioMapToggle");
      if (sMap) { sMap.textContent = txt; sMap.classList.toggle("is-active", gpsState.showMapThumb); }
      if (gpsState.showMapThumb && gpsState.lat != null) loadMapThumbnail(gpsState.lat, gpsState.lon);
      updateGpsOverlay();
    });

    var telBtn = document.getElementById("oneoraGpsTelToggle");
    if (telBtn) telBtn.addEventListener("click", function() {
      gpsState.showTelemetry = !gpsState.showTelemetry;
      haptic("select");
      var txt = tr("gpsToggleTelemetry", "Alt/Dir") + ": " + (gpsState.showTelemetry ? tr("gpsOn", "ON") : tr("gpsOff", "OFF"));
      telBtn.textContent = txt;
      telBtn.classList.toggle("is-active", gpsState.showTelemetry);
      var sTel = document.getElementById("oneoraGpsStudioTelToggle");
      if (sTel) { sTel.textContent = txt; sTel.classList.toggle("is-active", gpsState.showTelemetry); }
      updateGpsOverlay();
    });

    modal.querySelectorAll("[data-gps-brandpos]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        haptic("select");
        gpsState.brandPos = btn.getAttribute("data-gps-brandpos") || "top-right";
        try { localStorage.setItem(GPS_BRAND_POS_KEY, gpsState.brandPos); } catch (e) {}
        modal.querySelectorAll("[data-gps-brandpos]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-gps-brandpos") === gpsState.brandPos);
        });
        document.querySelectorAll("[data-gps-studio-brandpos]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-gps-studio-brandpos") === gpsState.brandPos);
        });
        updateGpsOverlay();
      });
    });

    modal.querySelectorAll("[data-gps-brandsize]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        haptic("select");
        gpsState.brandSize = btn.getAttribute("data-gps-brandsize") || "medium";
        try { localStorage.setItem(GPS_BRAND_SIZE_KEY, gpsState.brandSize); } catch (e) {}
        modal.querySelectorAll("[data-gps-brandsize]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-gps-brandsize") === gpsState.brandSize);
        });
        document.querySelectorAll("[data-gps-studio-brandsize]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-gps-studio-brandsize") === gpsState.brandSize);
        });
        updateGpsOverlay();
      });
    });

    var modalBrandToggle = document.getElementById("oneoraGpsBrandToggle");
    if (modalBrandToggle) modalBrandToggle.addEventListener("click", function() {
      haptic("select");
      if (!canHideOneoraBrand()) {
        showToast("ONEORA Plus", tr("gpsBrandPlusHint", "On by default. ONEORA Plus (when subscriptions go live) lets you hide the ONEORA tag."), "info");
        return;
      }
      gpsState.hideBrand = !gpsState.hideBrand;
      try { localStorage.setItem(GPS_BRAND_HIDE_KEY, gpsState.hideBrand ? "1" : "0"); } catch (e) {}
      var txt = tr("gpsBrandShowBtn", "ONEORA Tag") + ": " + (gpsState.hideBrand ? tr("gpsOff", "OFF") : tr("gpsOn", "ON"));
      modalBrandToggle.textContent = txt;
      modalBrandToggle.classList.toggle("is-active", !gpsState.hideBrand);
      var sBrandTog = document.getElementById("oneoraGpsStudioBrandToggle");
      if (sBrandTog) {
        sBrandTog.textContent = txt;
        sBrandTog.classList.toggle("is-active", !gpsState.hideBrand);
      }
      updateGpsOverlay();
    });

    syncGpsThumbBadge(false);
    updateGpsStatusPills();
    updateGpsOverlay();
    startGpsCameraStream();
    startGpsCompass();
    startGpsLocation();
    if (!gpsState.clockTimer) gpsState.clockTimer = setInterval(updateGpsOverlay, 1000);
  }

  function renderGpsRecentStrip() {
    var wrap = document.getElementById("oneoraGpsCapturesStrip");
    if (!wrap) return;
    if (!gpsState.captures.length) {
      wrap.innerHTML = "";
      return;
    }
    wrap.innerHTML =
      '<div class="p-4 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-2.5">' +
        '<div class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("gpsRecentCaptures", "Recent GPS Photos (with EXIF)")) + ' (' + gpsState.captures.length + ')</div>' +
        '<div class="flex gap-2.5 overflow-x-auto pb-1">' +
          gpsState.captures.map(function(cap, idx) {
            return (
              '<div class="w-36 shrink-0 rounded-2xl overflow-hidden border border-[var(--oneora-border)] bg-black/5 dark:bg-white/5">' +
                '<button type="button" data-gps-view="' + idx + '" class="block w-full focus:outline-none">' +
                  '<img src="' + cap.dataUrl + '" alt="GPS capture" class="w-full h-24 object-cover"/>' +
                '</button>' +
                '<div class="p-1.5 flex gap-1">' +
                  '<button type="button" data-gps-dl="' + idx + '" class="flex-1 min-h-[36px] rounded-lg bg-[#5B3FD0] text-white text-[10px] font-extrabold">' + escHtml(tr("gpsSaveBtn", "Save")) + '</button>' +
                  '<button type="button" data-gps-share="' + idx + '" class="flex-1 min-h-[36px] rounded-lg border border-[var(--oneora-border)] text-[10px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("gpsShareBtn", "Share")) + '</button>' +
                '</div>' +
              '</div>'
            );
          }).join("") +
        '</div>' +
      '</div>';

    wrap.querySelectorAll("[data-gps-view]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        openGpsPhotoViewer(Number(btn.getAttribute("data-gps-view")));
      });
    });
    wrap.querySelectorAll("[data-gps-dl]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var cap = gpsState.captures[Number(btn.getAttribute("data-gps-dl"))];
        if (cap) saveImageDataUrl(cap.dataUrl, cap.filename, "image/jpeg");
      });
    });
    wrap.querySelectorAll("[data-gps-share]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var cap = gpsState.captures[Number(btn.getAttribute("data-gps-share"))];
        if (cap) shareImageDataUrl(cap.dataUrl, cap.filename, "ONEORA GPS Photo", cap.coordsStr);
      });
    });
  }

  function isDesktopEnvironment() {
    return Boolean(document.body && document.body.classList.contains("oneora-desktop"));
  }

  function handleGpsStatusPillTap() {
    haptic("light");
    if (gpsState.locStatus === "apk_update") {
      openAndroidOrGuideLocationSettings();
    } else if (gpsState.locStatus === "gps_off") {
      if (global.AndroidBridge) openGpsPermissionSheet();
      else openGpsPermissionSheet();
    } else if (gpsState.locStatus === "denied") {
      if (global.AndroidBridge && typeof global.AndroidBridge.requestLocationPermission === "function" && !gpsState._reprompted && !gpsState._nativePermBlocked) {
        gpsState._reprompted = true;
        startGpsLocation(true);
      } else {
        openGpsPermissionSheet();
      }
    } else {
      startGpsLocation(true);
    }
  }

  function renderGpsCamUi(opts) {
    var host = document.getElementById("oneoraCamToolsPanel");
    if (!host) return;
    loadCachedGpsFixFallback();

    host.innerHTML =
      '<div class="space-y-4">' +
        '<input type="file" id="oneoraGpsSystemCamInput" accept="image/*" capture="environment" class="hidden"/>' +
        '<input type="file" id="oneoraGpsInlineImport" accept="image/*" class="hidden"/>' +

        // Hero Studio Card: System Camera Primary + Live GPS Watch Status
        '<div class="p-5 sm:p-6 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4 shadow-sm">' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<button type="button" id="oneoraGpsStudioStatusBtn" class="oneora-gps-pill !bg-[#1A1429]/90 !text-white border border-white/15">' +
              '<span id="oneoraGpsStudioPillDot" class="oneora-gps-dot"></span>' +
              '<span id="oneoraGpsStudioPillText">' + escHtml(tr("gpsLocating", "Locating…")) + '</span>' +
            '</button>' +
            '<button type="button" id="oneoraGpsRefreshLocBtn" class="min-h-[36px] px-3 rounded-full border border-[var(--oneora-border)] text-[11px] font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF] active:scale-95 transition">' + escHtml(tr("gpsRefreshBtn", "Refresh GPS")) + '</button>' +
          '</div>' +

          '<div class="flex items-start gap-3">' +
            '<div class="w-12 h-12 rounded-2xl bg-[#CCF2F4] dark:bg-[#16363A] text-[#0E7490] dark:text-[#67E8F9] flex items-center justify-center shrink-0 shadow-xs">' +
              '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>' +
            '</div>' +
            '<div class="min-w-0 flex-1">' +
              '<h3 class="text-base sm:text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF] leading-tight">' + escHtml(tr("tool_gpscam_name", "GPS Map Camera")) + '</h3>' +
              '<p id="oneoraGpsStudioLocLine" class="text-xs font-semibold text-[#5C506B] dark:text-[#C5B9DA] mt-0.5 truncate tabular-nums">' + escHtml(tr("gpsWatchActive", "High-accuracy GPS watch active…")) + '</p>' +
            '</div>' +
          '</div>' +

          // Clear Permission / GPS Signal Alert Banner + Open Settings fallback
          '<div id="oneoraGpsPermissionAlert" class="hidden rounded-2xl bg-amber-50 dark:bg-amber-950/45 border border-amber-300/70 dark:border-amber-700/60 p-3.5 space-y-2.5">' +
            '<p id="oneoraGpsPermissionAlertText" class="text-xs font-bold text-amber-900 dark:text-amber-200 leading-snug"></p>' +
            '<div class="flex flex-wrap items-center gap-2">' +
              '<button type="button" id="oneoraGpsPermOpenSettingsBtn" class="min-h-[38px] px-3.5 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold">' + escHtml(tr("gpsPermOpenSettings", "Open Settings")) + '</button>' +
              '<button type="button" id="oneoraGpsPermRetryBtn" class="min-h-[38px] px-3.5 rounded-full bg-white dark:bg-[#221C35] border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs font-extrabold">' + escHtml(tr("gpsPermRetry", "Retry")) + '</button>' +
            '</div>' +
          '</div>' +

          // Busy Processing Banner (while waiting briefly for GPS lock or stamping JPEG)
          '<div id="oneoraGpsBusyBanner" class="hidden rounded-2xl bg-[#F3EFFF] dark:bg-[#2A2044] border border-[#5B3FD0]/25 px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF]">' +
            '<span class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin shrink-0"></span>' +
            '<span id="oneoraGpsBusyText"></span>' +
          '</div>' +

          // Live WYSIWYG Stamp + ONEORA Corner Branding Preview Stage
          '<div class="rounded-2xl p-3 bg-gradient-to-br from-[#14182B] via-[#1C233D] to-[#0F172A] border border-white/10 shadow-inner space-y-2">' +
            '<div class="flex flex-wrap items-center justify-between gap-2">' +
              '<span class="text-[10px] font-bold uppercase tracking-wider text-white/60">' + escHtml(tr("gpsLivePreview", "Live Stamp Preview")) + '</span>' +
              '<span id="oneoraGpsStudioMetaLabel" class="text-[10px] font-bold text-[#CBBBFF]">' +
                escHtml(tr("gpsPositionWord", "Position")) + ': ' + escHtml(tr(gpsState.position === "top" ? "gpsPosTop" : "gpsPosBottom", gpsState.position.toUpperCase())) +
                ' · ' + escHtml(tr("gpsSizeWord", "Size")) + ': ' + escHtml(tr(gpsState.stampSize === "small" ? "gpsSizeSmall" : gpsState.stampSize === "large" ? "gpsSizeLarge" : "gpsSizeMedium", gpsState.stampSize.toUpperCase())) +
              '</span>' +
            '</div>' +
            '<div class="relative rounded-xl bg-black/25 border border-white/10 px-2.5 pt-9 pb-9">' +
              '<div id="oneoraGpsStudioBrandCorner" class="absolute inset-0 pointer-events-none z-20"></div>' +
              '<div id="oneoraGpsStudioStampPreview"></div>' +
            '</div>' +
          '</div>' +

          // Primary System Camera + Gallery + Optional Live Beta
          '<div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">' +
            '<button type="button" id="oneoraGpsSysCamBtn" class="flex-1 min-w-0 min-h-[50px] px-5 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-sm font-extrabold shadow-lg shadow-[#5B3FD0]/25 active:scale-95 transition flex items-center justify-center gap-2">' +
              '<svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>' +
              '<span>' + escHtml(tr("gpsTakePhoto", "Take GPS Photo")) + '</span>' +
            '</button>' +
            '<button type="button" id="oneoraGpsInlineStampBtn" class="flex-1 min-w-0 min-h-[50px] px-4 rounded-full border border-[var(--oneora-border)] bg-white dark:bg-[#221C35] text-xs sm:text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] active:scale-95 transition">' + escHtml(tr("gpsStampGallery", "Stamp Gallery Photo")) + '</button>' +
          '</div>' +

          '<div class="flex flex-wrap items-center justify-center gap-2 pt-0.5">' +
            '<button type="button" id="oneoraGpsOpenProCustomizeBtn" class="px-3.5 py-1.5 rounded-full bg-[#EFE9FF] dark:bg-[#2F244D] text-xs font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF] min-h-[38px]">' + escHtml(global.OneoraGpsPro ? global.OneoraGpsPro.t("customizeBtn") : "Customize Stamp") + '</button>' +
            '<button type="button" id="oneoraGpsOpenCollectionsBtn" class="px-3.5 py-1.5 rounded-full border border-[var(--oneora-border)] bg-white dark:bg-[#221C35] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] min-h-[38px]">' + escHtml(global.OneoraGpsPro ? global.OneoraGpsPro.t("collectionsBtn") : "Collections") + '</button>' +
            '<button type="button" id="oneoraGpsOpenFullBtn" class="px-3.5 py-1.5 rounded-full text-xs font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF] hover:bg-[#E4D9FF]/45 dark:hover:bg-white/10 transition min-h-[38px]">' + escHtml(tr("gpsLiveCamBeta", "Live Camera (Beta) & Viewfinder")) + '</button>' +
          '</div>' +
        '</div>' +

        // Stamp Style, Village Override & ONEORA Branding Options Card
        '<div class="p-4 sm:p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-3.5">' +
          '<div class="space-y-1.5">' +
            '<div class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsStampTemplateLabel", "Stamp Template")) + '</div>' +
            '<div class="grid grid-cols-3 gap-2">' +
              ["classic", "minimal", "field"].map(function(t) {
                var lbl = t === "classic" ? tr("gpsTplClassic", "Classic Map") : t === "minimal" ? tr("gpsTplMinimal", "Minimal") : tr("gpsTplField", "Field Survey");
                return '<button type="button" data-gps-studio-tpl="' + t + '" class="oneora-gps-tpl-chip ' + (gpsState.template === t ? 'is-active' : '') + '">' + escHtml(lbl) + '</button>';
              }).join("") +
            '</div>' +
          '</div>' +

          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
            '<div class="space-y-1.5">' +
              '<div class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsStampPosLabel", "Stamp Position")) + '</div>' +
              '<div class="grid grid-cols-2 gap-2">' +
                '<button type="button" data-gps-studio-pos="bottom" class="oneora-gps-tpl-chip ' + (gpsState.position === "bottom" ? 'is-active' : '') + '">' + escHtml(tr("gpsPosBottom", "Bottom")) + '</button>' +
                '<button type="button" data-gps-studio-pos="top" class="oneora-gps-tpl-chip ' + (gpsState.position === "top" ? 'is-active' : '') + '">' + escHtml(tr("gpsPosTop", "Top")) + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="space-y-1.5">' +
              '<div class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsStampSizeLabel", "Stamp Size")) + '</div>' +
              '<div class="grid grid-cols-3 gap-1.5">' +
                '<button type="button" data-gps-studio-size="small" class="oneora-gps-tpl-chip ' + (gpsState.stampSize === "small" ? 'is-active' : '') + '">' + escHtml(tr("gpsSizeSmall", "Small")) + '</button>' +
                '<button type="button" data-gps-studio-size="medium" class="oneora-gps-tpl-chip ' + (gpsState.stampSize === "medium" ? 'is-active' : '') + '">' + escHtml(tr("gpsSizeMedium", "Medium")) + '</button>' +
                '<button type="button" data-gps-studio-size="large" class="oneora-gps-tpl-chip ' + (gpsState.stampSize === "large" ? 'is-active' : '') + '">' + escHtml(tr("gpsSizeLarge", "Large")) + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="space-y-1.5">' +
            '<div class="flex items-center justify-between gap-2">' +
              '<label for="oneoraGpsStudioManualPlaceInput" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsVillageLabel", "Village / Place (Manual Override)")) + '</label>' +
              '<button type="button" id="oneoraGpsStudioManualClearBtn" class="text-[11px] font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF]">' + escHtml(tr("clearBtn", "Clear")) + '</button>' +
            '</div>' +
            '<input id="oneoraGpsStudioManualPlaceInput" type="text" maxlength="90" value="' + escHtml(gpsState.manualPlace) + '" placeholder="' + escHtml(tr("gpsVillagePlaceholder", "Type village, hamlet, town or locality…")) + '" class="w-full min-h-[44px] px-3.5 rounded-2xl border border-[var(--oneora-border)] bg-[var(--oneora-bg)] text-xs font-semibold text-[#2B2236] dark:text-[#F5EEFF]"/>' +
            '<p class="text-[10.5px] font-medium text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsVillageHint", "Remembered automatically & always overrides auto-location (great offline).")) + '</p>' +
          '</div>' +

          '<div class="space-y-1.5">' +
            '<div class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsMapStyleLabel", "Mini-Map Style (Online only)")) + '</div>' +
            '<div class="grid grid-cols-2 gap-2">' +
              '<button type="button" data-gps-studio-mapstyle="normal" class="oneora-gps-tpl-chip ' + (gpsState.mapStyle === "normal" ? 'is-active' : '') + '">' + escHtml(tr("gpsMapNormal", "Normal Map")) + '</button>' +
              '<button type="button" data-gps-studio-mapstyle="satellite" class="oneora-gps-tpl-chip ' + (gpsState.mapStyle === "satellite" ? 'is-active' : '') + '">' + escHtml(tr("gpsMapSatellite", "Satellite")) + '</button>' +
            '</div>' +
          '</div>' +

          '<div class="space-y-1.5">' +
            '<label for="oneoraGpsStudioNoteInput" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsNoteLabel", "Project / Custom Note")) + '</label>' +
            '<input id="oneoraGpsStudioNoteInput" type="text" maxlength="80" value="' + escHtml(gpsState.note) + '" placeholder="' + escHtml(tr("gpsNotePlaceholder", "e.g. Site Survey · Plot 14")) + '" class="w-full min-h-[44px] px-3.5 rounded-2xl border border-[var(--oneora-border)] bg-[var(--oneora-bg)] text-xs font-semibold text-[#2B2236] dark:text-[#F5EEFF]"/>' +
          '</div>' +

          '<div class="grid grid-cols-3 gap-2">' +
            '<button type="button" id="oneoraGpsStudioAddrToggle" class="oneora-gps-tpl-chip ' + (gpsState.showAddress ? 'is-active' : '') + '">' + escHtml(tr("gpsToggleAddress", "Address")) + ': ' + escHtml(gpsState.showAddress ? tr("gpsOn", "ON") : tr("gpsOff", "OFF")) + '</button>' +
            '<button type="button" id="oneoraGpsStudioMapToggle" class="oneora-gps-tpl-chip ' + (gpsState.showMapThumb ? 'is-active' : '') + '">' + escHtml(tr("gpsToggleMap", "Map")) + ': ' + escHtml(gpsState.showMapThumb ? tr("gpsOn", "ON") : tr("gpsOff", "OFF")) + '</button>' +
            '<button type="button" id="oneoraGpsStudioTelToggle" class="oneora-gps-tpl-chip ' + (gpsState.showTelemetry ? 'is-active' : '') + '">' + escHtml(tr("gpsToggleTelemetry", "Alt/Dir")) + ': ' + escHtml(gpsState.showTelemetry ? tr("gpsOn", "ON") : tr("gpsOff", "OFF")) + '</button>' +
          '</div>' +

          '<div class="p-3.5 rounded-2xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)] space-y-2.5">' +
            '<div class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("gpsBrandSectionLabel", "ONEORA Branding Tag")) + '</div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
              '<div class="space-y-1.5">' +
                '<div class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsBrandPosLabel", "Logo Corner")) + '</div>' +
                '<div class="grid grid-cols-2 gap-1.5">' +
                  [["top-left", tr("gpsCornerTL", "Top Left")], ["top-right", tr("gpsCornerTR", "Top Right")], ["bottom-left", tr("gpsCornerBL", "Bottom Left")], ["bottom-right", tr("gpsCornerBR", "Bottom Right")]].map(function(c) {
                    return '<button type="button" data-gps-studio-brandpos="' + c[0] + '" class="oneora-gps-tpl-chip !px-2 !text-[10.5px] ' + (gpsState.brandPos === c[0] ? 'is-active' : '') + '">' + escHtml(c[1]) + '</button>';
                  }).join("") +
                '</div>' +
              '</div>' +
              '<div class="space-y-1.5">' +
                '<div class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("gpsBrandSizeLabel", "Tag Size")) + '</div>' +
                '<div class="grid grid-cols-3 gap-1.5">' +
                  '<button type="button" data-gps-studio-brandsize="small" class="oneora-gps-tpl-chip !px-1 ' + (gpsState.brandSize === "small" ? 'is-active' : '') + '">' + escHtml(tr("gpsSizeSmall", "Small")) + '</button>' +
                  '<button type="button" data-gps-studio-brandsize="medium" class="oneora-gps-tpl-chip !px-1 ' + (gpsState.brandSize === "medium" ? 'is-active' : '') + '">' + escHtml(tr("gpsSizeMedium", "Medium")) + '</button>' +
                  '<button type="button" data-gps-studio-brandsize="large" class="oneora-gps-tpl-chip !px-1 ' + (gpsState.brandSize === "large" ? 'is-active' : '') + '">' + escHtml(tr("gpsSizeLarge", "Large")) + '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<button type="button" id="oneoraGpsStudioBrandToggle" class="w-full min-h-[40px] px-3 rounded-xl border border-[var(--oneora-border)] text-xs font-extrabold ' + (!canHideOneoraBrand() || !gpsState.hideBrand ? 'is-active bg-[#5B3FD0]/10 text-[#5B3FD0] dark:text-[#CBBBFF]' : 'text-[#5C506B] dark:text-[#C5B9DA]') + '">' +
              escHtml(canHideOneoraBrand() ? (tr("gpsBrandShowBtn", "ONEORA Tag") + ": " + (gpsState.hideBrand ? tr("gpsOff", "OFF") : tr("gpsOn", "ON"))) : tr("gpsBrandHideBtn", "Hide Tag (ONEORA Plus)")) +
            '</button>' +
            '<p class="text-[10.5px] font-medium text-[#5C506B] dark:text-[#C5B9DA] leading-snug">' + escHtml(tr("gpsBrandPlusHint", "On by default. ONEORA Plus (when subscriptions go live) lets you hide the ONEORA tag.")) + '</p>' +
          '</div>' +
        '</div>' +

        '<div id="oneoraGpsCapturesStrip"></div>' +
      '</div>';

    var sysCamIn = document.getElementById("oneoraGpsSystemCamInput");
    if (sysCamIn) sysCamIn.addEventListener("change", function(e) {
      var f = e.target && e.target.files && e.target.files[0];
      if (f) processIncomingGpsPhotoFile(f, true);
      sysCamIn.value = "";
    });

    var sysCamBtn = document.getElementById("oneoraGpsSysCamBtn");
    if (sysCamBtn) sysCamBtn.addEventListener("click", function() {
      haptic("medium");
      triggerGpsSystemCamera();
    });

    var proCustomBtn = document.getElementById("oneoraGpsOpenProCustomizeBtn");
    if (proCustomBtn) proCustomBtn.addEventListener("click", function() {
      haptic("light");
      if (global.OneoraGpsPro && typeof global.OneoraGpsPro.openCustomizeSheet === "function") {
        global.OneoraGpsPro.openCustomizeSheet(function(preset) {
          gpsState.template = preset.template === "report" ? "field" : preset.template;
          gpsState.stampSize = preset.stampSize;
          gpsState.position = preset.position === "top" ? "top" : "bottom";
          updateGpsOverlay();
        });
      }
    });
    var proColBtn = document.getElementById("oneoraGpsOpenCollectionsBtn");
    if (proColBtn) proColBtn.addEventListener("click", function() {
      haptic("light");
      if (global.OneoraGpsPro && typeof global.OneoraGpsPro.openCollectionsSheet === "function") {
        global.OneoraGpsPro.openCollectionsSheet();
      }
    });

    var studioStatusBtn = document.getElementById("oneoraGpsStudioStatusBtn");
    if (studioStatusBtn) studioStatusBtn.addEventListener("click", handleGpsStatusPillTap);

    var permOpenSettingsBtn = document.getElementById("oneoraGpsPermOpenSettingsBtn");
    if (permOpenSettingsBtn) permOpenSettingsBtn.addEventListener("click", function() {
      haptic("light");
      if (global.AndroidBridge) {
        openAndroidOrGuideLocationSettings();
      } else {
        openGpsPermissionSheet();
      }
    });

    var permRetryBtn = document.getElementById("oneoraGpsPermRetryBtn");
    if (permRetryBtn) permRetryBtn.addEventListener("click", function() {
      haptic("light");
      gpsState._nativePermAsked = false;
      startGpsLocation(true);
    });

    var refreshLocBtn = document.getElementById("oneoraGpsRefreshLocBtn");
    if (refreshLocBtn) refreshLocBtn.addEventListener("click", function() {
      haptic("light");
      startGpsLocation(true);
    });

    var openBtn = document.getElementById("oneoraGpsOpenFullBtn");
    if (openBtn) openBtn.addEventListener("click", function() {
      haptic("medium");
      openGpsFullScreenCamera();
    });

    var inlineIn = document.getElementById("oneoraGpsInlineImport");
    if (inlineIn) inlineIn.addEventListener("change", function(e) {
      var f = e.target && e.target.files && e.target.files[0];
      if (f) handleGpsGalleryImport(f);
      inlineIn.value = "";
    });
    var inlineStampBtn = document.getElementById("oneoraGpsInlineStampBtn");
    if (inlineStampBtn && inlineIn) inlineStampBtn.addEventListener("click", function() {
      startGpsLocation(false);
      inlineIn.click();
    });

    host.querySelectorAll("[data-gps-studio-tpl]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        haptic("select");
        gpsState.template = btn.getAttribute("data-gps-studio-tpl") || "classic";
        try { localStorage.setItem(GPS_TPL_KEY, gpsState.template); } catch (e) {}
        host.querySelectorAll("[data-gps-studio-tpl]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-gps-studio-tpl") === gpsState.template);
        });
        updateGpsOverlay();
      });
    });

    host.querySelectorAll("[data-gps-studio-pos]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        haptic("select");
        gpsState.position = btn.getAttribute("data-gps-studio-pos") || "bottom";
        try { localStorage.setItem(GPS_POS_KEY, gpsState.position); } catch (e) {}
        host.querySelectorAll("[data-gps-studio-pos]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-gps-studio-pos") === gpsState.position);
        });
        updateGpsOverlay();
      });
    });

    host.querySelectorAll("[data-gps-studio-size]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        haptic("select");
        gpsState.stampSize = btn.getAttribute("data-gps-studio-size") || "medium";
        try { localStorage.setItem(GPS_SIZE_KEY, gpsState.stampSize); } catch (e) {}
        host.querySelectorAll("[data-gps-studio-size]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-gps-studio-size") === gpsState.stampSize);
        });
        updateGpsOverlay();
      });
    });

    host.querySelectorAll("[data-gps-studio-mapstyle]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        haptic("select");
        gpsState.mapStyle = btn.getAttribute("data-gps-studio-mapstyle") || "normal";
        try { localStorage.setItem(GPS_MAP_STYLE_KEY, gpsState.mapStyle); } catch (e) {}
        host.querySelectorAll("[data-gps-studio-mapstyle]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-gps-studio-mapstyle") === gpsState.mapStyle);
        });
        gpsState.mapTileUrl = "";
        gpsState.mapTileReady = false;
        if (gpsState.lat != null && gpsState.lon != null) loadMapThumbnail(gpsState.lat, gpsState.lon);
        updateGpsOverlay();
      });
    });

    var sManualIn = document.getElementById("oneoraGpsStudioManualPlaceInput");
    var sManualClear = document.getElementById("oneoraGpsStudioManualClearBtn");
    if (sManualIn) sManualIn.addEventListener("input", function() {
      setManualPlaceAndPersist(sManualIn.value);
      updateGpsStatusPills();
      updateGpsOverlay();
    });
    if (sManualClear) sManualClear.addEventListener("click", function() {
      haptic("light");
      setManualPlaceAndPersist("");
      if (sManualIn) sManualIn.value = "";
      updateGpsStatusPills();
      updateGpsOverlay();
    });

    var studioNote = document.getElementById("oneoraGpsStudioNoteInput");
    if (studioNote) studioNote.addEventListener("input", function() {
      gpsState.note = studioNote.value;
      try { localStorage.setItem(GPS_NOTE_KEY, gpsState.note); } catch (e) {}
      updateGpsOverlay();
    });

    var sAddrBtn = document.getElementById("oneoraGpsStudioAddrToggle");
    if (sAddrBtn) sAddrBtn.addEventListener("click", function() {
      gpsState.showAddress = !gpsState.showAddress;
      haptic("select");
      sAddrBtn.textContent = tr("gpsToggleAddress", "Address") + ": " + (gpsState.showAddress ? tr("gpsOn", "ON") : tr("gpsOff", "OFF"));
      sAddrBtn.classList.toggle("is-active", gpsState.showAddress);
      if (gpsState.showAddress && gpsState.lat != null) reverseGeocodeCached(gpsState.lat, gpsState.lon);
      updateGpsOverlay();
    });

    var sMapBtn = document.getElementById("oneoraGpsStudioMapToggle");
    if (sMapBtn) sMapBtn.addEventListener("click", function() {
      gpsState.showMapThumb = !gpsState.showMapThumb;
      haptic("select");
      sMapBtn.textContent = tr("gpsToggleMap", "Map") + ": " + (gpsState.showMapThumb ? tr("gpsOn", "ON") : tr("gpsOff", "OFF"));
      sMapBtn.classList.toggle("is-active", gpsState.showMapThumb);
      if (gpsState.showMapThumb && gpsState.lat != null) loadMapThumbnail(gpsState.lat, gpsState.lon);
      updateGpsOverlay();
    });

    var sTelBtn = document.getElementById("oneoraGpsStudioTelToggle");
    if (sTelBtn) sTelBtn.addEventListener("click", function() {
      gpsState.showTelemetry = !gpsState.showTelemetry;
      haptic("select");
      sTelBtn.textContent = tr("gpsToggleTelemetry", "Alt/Dir") + ": " + (gpsState.showTelemetry ? tr("gpsOn", "ON") : tr("gpsOff", "OFF"));
      sTelBtn.classList.toggle("is-active", gpsState.showTelemetry);
      updateGpsOverlay();
    });

    host.querySelectorAll("[data-gps-studio-brandpos]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        haptic("select");
        gpsState.brandPos = btn.getAttribute("data-gps-studio-brandpos") || "top-right";
        try { localStorage.setItem(GPS_BRAND_POS_KEY, gpsState.brandPos); } catch (e) {}
        host.querySelectorAll("[data-gps-studio-brandpos]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-gps-studio-brandpos") === gpsState.brandPos);
        });
        updateGpsOverlay();
      });
    });

    host.querySelectorAll("[data-gps-studio-brandsize]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        haptic("select");
        gpsState.brandSize = btn.getAttribute("data-gps-studio-brandsize") || "medium";
        try { localStorage.setItem(GPS_BRAND_SIZE_KEY, gpsState.brandSize); } catch (e) {}
        host.querySelectorAll("[data-gps-studio-brandsize]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-gps-studio-brandsize") === gpsState.brandSize);
        });
        updateGpsOverlay();
      });
    });

    var sBrandTog = document.getElementById("oneoraGpsStudioBrandToggle");
    if (sBrandTog) sBrandTog.addEventListener("click", function() {
      haptic("select");
      if (!canHideOneoraBrand()) {
        showToast("ONEORA Plus", tr("gpsBrandPlusHint", "On by default. ONEORA Plus (when subscriptions go live) lets you hide the ONEORA tag."), "info");
        return;
      }
      gpsState.hideBrand = !gpsState.hideBrand;
      try { localStorage.setItem(GPS_BRAND_HIDE_KEY, gpsState.hideBrand ? "1" : "0"); } catch (e) {}
      sBrandTog.textContent = tr("gpsBrandShowBtn", "ONEORA Tag") + ": " + (gpsState.hideBrand ? tr("gpsOff", "OFF") : tr("gpsOn", "ON"));
      sBrandTog.classList.toggle("is-active", !gpsState.hideBrand);
      updateGpsOverlay();
    });

    var willAutoSysCam = Boolean(opts && opts.fromSectionOpen && opts.instantCamera !== false && !opts.noAutoCam && (opts.forceSystemCamera || !isDesktopEnvironment()));
    var bridge = global.AndroidBridge || null;
    var needsNativePerm = Boolean(willAutoSysCam && bridge && typeof bridge.hasLocationPermission === "function" && !bridge.hasLocationPermission());

    renderGpsRecentStrip();
    if (needsNativePerm) {
      gpsState.pendingAutoCamAt = Date.now();
      startGpsLocation(true);
    } else {
      startGpsLocation(false);
    }
    startGpsCompass();
    updateGpsStatusPills();
    updateGpsOverlay();
    if (!gpsState.clockTimer) gpsState.clockTimer = setInterval(updateGpsOverlay, 1000);

    // Default GPS Map Camera flow: resolve location permission & warm up GPS BEFORE launching System Camera
    if (willAutoSysCam && !needsNativePerm) {
      if (gpsState.lat == null) {
        setTimeout(function() {
          pollNativeLocationOnce();
          triggerGpsSystemCamera();
        }, 420);
      } else {
        triggerGpsSystemCamera();
      }
    }
  }

  // =========================================================================
  // 2. COLOR DETECTOR (LIVE CAMERA OR IMAGE, HEX/RGB/HSL/CMYK, NAME, PALETTE)
  // =========================================================================
  var NAMED_COLORS = [
    ["Black", 0, 0, 0], ["Charcoal", 54, 69, 79], ["Slate Gray", 112, 128, 144], ["Silver", 192, 192, 192],
    ["Light Gray", 211, 211, 211], ["Ivory", 255, 255, 240], ["Cream", 255, 253, 208], ["White", 255, 255, 255],
    ["Crimson", 220, 20, 60], ["Scarlet", 255, 36, 0], ["Red", 239, 68, 68], ["Dark Red", 139, 0, 0],
    ["Maroon", 128, 0, 0], ["Burgundy", 128, 0, 32], ["Rose", 244, 63, 94], ["Coral", 255, 127, 80],
    ["Salmon", 250, 128, 114], ["Pink", 255, 192, 203], ["Hot Pink", 255, 105, 180], ["Magenta", 255, 0, 255],
    ["Fuchsia", 217, 70, 239], ["Peach", 255, 218, 185], ["Orange", 249, 115, 22], ["Burnt Orange", 204, 85, 0],
    ["Tangerine", 242, 133, 0], ["Amber", 245, 158, 11], ["Gold", 255, 215, 0], ["Yellow", 250, 204, 21],
    ["Lemon", 255, 247, 0], ["Mustard", 225, 173, 1], ["Khaki", 240, 230, 140], ["Beige", 245, 245, 220],
    ["Tan", 210, 180, 140], ["Sand", 194, 178, 128], ["Sienna", 160, 82, 45], ["Chocolate", 123, 63, 0],
    ["Brown", 139, 69, 19], ["Espresso", 78, 52, 46], ["Lime", 132, 204, 22], ["Chartreuse", 127, 255, 0],
    ["Olive", 128, 128, 0], ["Sage", 156, 175, 136], ["Mint", 152, 255, 152], ["Emerald", 16, 185, 129],
    ["Green", 34, 197, 94], ["Forest Green", 34, 139, 34], ["Dark Green", 0, 100, 0], ["Pine", 1, 121, 111],
    ["Teal", 20, 184, 166], ["Turquoise", 64, 224, 208], ["Aqua", 0, 255, 255], ["Cyan", 6, 182, 212],
    ["Sky Blue", 56, 189, 248], ["Cerulean", 0, 123, 167], ["Azure", 0, 127, 255], ["Blue", 59, 130, 246],
    ["Royal Blue", 65, 105, 225], ["Cobalt", 0, 71, 171], ["Indigo", 79, 70, 229], ["Navy Blue", 0, 0, 128],
    ["Midnight Blue", 25, 25, 112], ["Periwinkle", 204, 204, 255], ["Lavender", 230, 230, 250],
    ["Lilac", 200, 162, 200], ["Violet", 139, 92, 246], ["Purple", 147, 51, 234], ["Plum", 142, 69, 133],
    ["Orchid", 218, 112, 214], ["Mauve", 224, 176, 255], ["Terracotta", 226, 114, 91], ["Copper", 184, 115, 51],
    ["Bronze", 205, 127, 50], ["Rust", 183, 65, 14], ["Jade", 0, 168, 107], ["Seafoam", 159, 226, 191]
  ];

  function rgbToHex(r, g, b) {
    var h = function(n) { return ("0" + clamp(Math.round(n), 0, 255).toString(16)).slice(-2); };
    return ("#" + h(r) + h(g) + h(b)).toUpperCase();
  }

  function rgbToHsl(r, g, b) {
    var rn = r / 255, gn = g / 255, bn = b / 255;
    var max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    var h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h /= 6;
    }
    return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
  }

  function rgbToCmyk(r, g, b) {
    var rn = r / 255, gn = g / 255, bn = b / 255;
    var k = 1 - Math.max(rn, gn, bn);
    if (k >= 0.999) return { c: 0, m: 0, y: 0, k: 100 };
    var c = (1 - rn - k) / (1 - k);
    var m = (1 - gn - k) / (1 - k);
    var y = (1 - bn - k) / (1 - k);
    return { c: Math.round(c * 100), m: Math.round(m * 100), y: Math.round(y * 100), k: Math.round(k * 100) };
  }

  function nearestColorName(r, g, b) {
    var best = "Custom Color";
    var bestDist = Infinity;
    for (var i = 0; i < NAMED_COLORS.length; i++) {
      var nc = NAMED_COLORS[i];
      var dr = r - nc[1], dg = g - nc[2], db = b - nc[3];
      // Weighted perceptual distance
      var d = dr * dr * 2 + dg * dg * 4 + db * db * 3;
      if (d < bestDist) {
        bestDist = d;
        best = nc[0];
      }
    }
    return best;
  }

  function extractPaletteFromCanvas(canvas, count) {
    var w = canvas.width, h = canvas.height;
    if (!w || !h) return [];
    var sw = 64, sh = 64;
    var tmp = document.createElement("canvas");
    tmp.width = sw; tmp.height = sh;
    var tctx = tmp.getContext("2d");
    tctx.drawImage(canvas, 0, 0, sw, sh);
    var data = tctx.getImageData(0, 0, sw, sh).data;

    var buckets = {};
    for (var i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      var qr = (data[i] >> 4) << 4;
      var qg = (data[i + 1] >> 4) << 4;
      var qb = (data[i + 2] >> 4) << 4;
      var key = qr + "," + qg + "," + qb;
      if (!buckets[key]) buckets[key] = { r: 0, g: 0, b: 0, n: 0 };
      buckets[key].r += data[i];
      buckets[key].g += data[i + 1];
      buckets[key].b += data[i + 2];
      buckets[key].n += 1;
    }

    var sorted = Object.keys(buckets).map(function(k) {
      var b = buckets[k];
      return { r: Math.round(b.r / b.n), g: Math.round(b.g / b.n), b: Math.round(b.b / b.n), n: b.n };
    }).sort(function(a, b) { return b.n - a.n; });

    var picked = [];
    for (var j = 0; j < sorted.length && picked.length < (count || 6); j++) {
      var cand = sorted[j];
      var tooClose = false;
      for (var p = 0; p < picked.length; p++) {
        var dist = Math.abs(cand.r - picked[p].r) + Math.abs(cand.g - picked[p].g) + Math.abs(cand.b - picked[p].b);
        if (dist < 68) { tooClose = true; break; }
      }
      if (!tooClose) picked.push(cand);
    }
    return picked.map(function(c) {
      return { r: c.r, g: c.g, b: c.b, hex: rgbToHex(c.r, c.g, c.b), name: nearestColorName(c.r, c.g, c.b) };
    });
  }

  var colorState = {
    mode: "camera", // camera | image
    stream: null,
    rafId: null,
    frozen: false,
    imgObj: null,
    sampleX: 0.5,
    sampleY: 0.5,
    r: 91,
    g: 63,
    b: 208,
    palette: [],
    history: loadJson(COLOR_HIST_KEY, []),
    sampleCanvas: null,
    camError: ""
  };

  function stopColorDetector() {
    if (colorState.rafId) {
      cancelAnimationFrame(colorState.rafId);
      colorState.rafId = null;
    }
    stopStream(colorState.stream);
    colorState.stream = null;
  }

  function updateColorReadout() {
    var r = colorState.r, g = colorState.g, b = colorState.b;
    var hex = rgbToHex(r, g, b);
    var rgbStr = "rgb(" + r + ", " + g + ", " + b + ")";
    var hsl = rgbToHsl(r, g, b);
    var hslStr = "hsl(" + hsl.h + ", " + hsl.s + "%, " + hsl.l + "%)";
    var cmyk = rgbToCmyk(r, g, b);
    var cmykStr = "cmyk(" + cmyk.c + "%, " + cmyk.m + "%, " + cmyk.y + "%, " + cmyk.k + "%)";
    var name = nearestColorName(r, g, b);

    var sw = document.getElementById("oneoraColorSwatch");
    var nm = document.getElementById("oneoraColorName");
    var hexEl = document.getElementById("oneoraColorHex");
    var rgbEl = document.getElementById("oneoraColorRgb");
    var hslEl = document.getElementById("oneoraColorHsl");
    var cmykEl = document.getElementById("oneoraColorCmyk");
    var cross = document.getElementById("oneoraColorCrosshair");

    if (sw) sw.style.backgroundColor = hex;
    if (nm) nm.textContent = name;
    if (hexEl) hexEl.textContent = hex;
    if (rgbEl) rgbEl.textContent = rgbStr;
    if (hslEl) hslEl.textContent = hslStr;
    if (cmykEl) cmykEl.textContent = cmykStr;
    if (cross) {
      cross.style.left = (colorState.sampleX * 100).toFixed(1) + "%";
      cross.style.top = (colorState.sampleY * 100).toFixed(1) + "%";
      cross.style.borderColor = (r * 0.299 + g * 0.587 + b * 0.114) > 150 ? "#111827" : "#FFFFFF";
    }
  }

  function pushColorHistory(r, g, b) {
    var hex = rgbToHex(r, g, b);
    var name = nearestColorName(r, g, b);
    colorState.history = colorState.history.filter(function(item) { return item.hex !== hex; });
    colorState.history.unshift({ hex: hex, r: r, g: g, b: b, name: name });
    colorState.history = colorState.history.slice(0, 16);
    saveJson(COLOR_HIST_KEY, colorState.history);
    renderColorHistoryAndPalette();
  }

  function sampleFromCurrentSource() {
    if (!colorState.sampleCanvas) {
      colorState.sampleCanvas = document.createElement("canvas");
      colorState.sampleCanvas.width = 240;
      colorState.sampleCanvas.height = 180;
    }
    var sc = colorState.sampleCanvas;
    var sctx = sc.getContext("2d");

    if (colorState.mode === "camera") {
      var vid = document.getElementById("oneoraColorVideo");
      if (!vid || vid.readyState < 2 || !vid.videoWidth) return false;
      sctx.drawImage(vid, 0, 0, sc.width, sc.height);
    } else if (colorState.mode === "image" && colorState.imgObj) {
      sctx.drawImage(colorState.imgObj, 0, 0, sc.width, sc.height);
    } else {
      return false;
    }

    var px = clamp(Math.floor(colorState.sampleX * sc.width), 1, sc.width - 2);
    var py = clamp(Math.floor(colorState.sampleY * sc.height), 1, sc.height - 2);
    // Average 3x3 pixel patch to reduce sensor noise
    var patch = sctx.getImageData(px - 1, py - 1, 3, 3).data;
    var sr = 0, sg = 0, sb = 0;
    for (var i = 0; i < patch.length; i += 4) {
      sr += patch[i]; sg += patch[i + 1]; sb += patch[i + 2];
    }
    colorState.r = Math.round(sr / 9);
    colorState.g = Math.round(sg / 9);
    colorState.b = Math.round(sb / 9);
    updateColorReadout();
    return true;
  }

  function renderColorHistoryAndPalette() {
    var palWrap = document.getElementById("oneoraColorPaletteWrap");
    if (palWrap) {
      if (!colorState.palette.length) {
        palWrap.innerHTML = '<p class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("colorPalEmpty", "Tap Extract Palette to pull the top 6 colors from the camera or photo.")) + '</p>';
      } else {
        palWrap.innerHTML =
          '<div class="grid grid-cols-3 sm:grid-cols-6 gap-2">' +
            colorState.palette.map(function(c, idx) {
              return (
                '<button type="button" data-pal-idx="' + idx + '" class="min-h-[64px] rounded-2xl border border-[var(--oneora-border)] overflow-hidden text-left transition active:scale-95">' +
                  '<div class="h-10 w-full" style="background:' + c.hex + '"></div>' +
                  '<div class="px-1.5 py-1 text-[10px] font-extrabold tabular-nums text-[#2B2236] dark:text-[#F5EEFF] truncate">' + c.hex + '</div>' +
                '</button>'
              );
            }).join("") +
          '</div>';
        palWrap.querySelectorAll("[data-pal-idx]").forEach(function(btn) {
          btn.addEventListener("click", function() {
            var c = colorState.palette[Number(btn.getAttribute("data-pal-idx"))];
            if (!c) return;
            colorState.r = c.r; colorState.g = c.g; colorState.b = c.b;
            updateColorReadout();
            copyText(c.hex, c.name);
          });
        });
      }
    }

    var histWrap = document.getElementById("oneoraColorHistoryWrap");
    if (histWrap) {
      if (!colorState.history.length) {
        histWrap.innerHTML = '<p class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("colorHistEmpty", "No saved swatches yet. Tap Save Color to keep colors here.")) + '</p>';
      } else {
        histWrap.innerHTML =
          '<div class="flex flex-wrap gap-2">' +
            colorState.history.map(function(c, idx) {
              return (
                '<button type="button" data-hist-idx="' + idx + '" class="min-h-[44px] pl-2 pr-3 rounded-2xl border border-[var(--oneora-border)] flex items-center gap-2 text-xs font-bold text-[#2B2236] dark:text-[#F5EEFF]">' +
                  '<span class="w-6 h-6 rounded-lg border border-black/15 shrink-0" style="background:' + c.hex + '"></span>' +
                  '<span class="tabular-nums">' + c.hex + '</span>' +
                '</button>'
              );
            }).join("") +
          '</div>';
        histWrap.querySelectorAll("[data-hist-idx]").forEach(function(btn) {
          btn.addEventListener("click", function() {
            var c = colorState.history[Number(btn.getAttribute("data-hist-idx"))];
            if (!c) return;
            colorState.r = c.r; colorState.g = c.g; colorState.b = c.b;
            updateColorReadout();
            copyText(c.hex, c.name);
          });
        });
      }
    }
  }

  function startColorCamera() {
    stopColorDetector();
    colorState.mode = "camera";
    colorState.frozen = false;
    colorState.camError = "";

    var vid = document.getElementById("oneoraColorVideo");
    var img = document.getElementById("oneoraColorPickedImg");
    if (vid) vid.classList.remove("hidden");
    if (img) img.classList.add("hidden");

    if (!hasMediaDevices()) {
      colorState.camError = tr("camUnsupported", "Camera unavailable. Pick an image from your device to detect colors.");
      renderColorNotice();
      return;
    }

    navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false
    }).then(function(stream) {
      if (activeSub !== "color" || colorState.mode !== "camera") {
        stopStream(stream);
        return;
      }
      colorState.stream = stream;
      if (vid) {
        vid.srcObject = stream;
        vid.play().catch(function() {});
      }
      var lastTs = 0;
      function loop(ts) {
        if (activeSub !== "color" || colorState.mode !== "camera") return;
        if (!colorState.frozen && (!lastTs || ts - lastTs >= 120)) {
          lastTs = ts;
          sampleFromCurrentSource();
        }
        colorState.rafId = requestAnimationFrame(loop);
      }
      colorState.rafId = requestAnimationFrame(loop);
    }).catch(function(err) {
      var name = err && err.name ? err.name : "";
      colorState.camError = (name === "NotAllowedError" || name === "PermissionDeniedError")
        ? tr("colorCamDenied", "Camera permission denied. You can still pick any image to detect colors and extract palettes.")
        : tr("colorCamFallback", "Camera unavailable — tap Pick Image to sample colors from any photo.");
      renderColorNotice();
    });
  }

  function renderColorNotice() {
    var box = document.getElementById("oneoraColorNotice");
    if (!box) return;
    if (colorState.camError) {
      box.innerHTML =
        '<div class="p-3 rounded-2xl bg-[#FFF3CD]/85 dark:bg-[#3A2E14]/85 border border-[#D97706]/30 text-xs text-[#2B2236] dark:text-[#F5EEFF]">' +
          escHtml(colorState.camError) +
        '</div>';
    } else {
      box.innerHTML = "";
    }
  }

  function renderColorUi() {
    var host = document.getElementById("oneoraCamToolsPanel");
    if (!host) return;
    host.innerHTML =
      '<div class="space-y-4">' +
        '<div id="oneoraColorNotice"></div>' +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
          '<div class="space-y-3">' +
            '<div id="oneoraColorStage" class="rounded-3xl overflow-hidden bg-slate-950 border border-[var(--oneora-border)] relative aspect-[4/3] w-full flex items-center justify-center cursor-crosshair touch-none">' +
              '<video id="oneoraColorVideo" autoplay playsinline muted class="w-full h-full object-cover"></video>' +
              '<img id="oneoraColorPickedImg" alt="Picked color image" class="hidden w-full h-full object-contain"/>' +
              '<div id="oneoraColorCrosshair" class="absolute w-9 h-9 -ml-4.5 -mt-4.5 rounded-full border-2 border-white shadow-md pointer-events-none flex items-center justify-center" style="left:50%;top:50%;transform:translate(-50%,-50%)">' +
                '<div class="w-1.5 h-1.5 rounded-full bg-white shadow"></div>' +
              '</div>' +
              '<div class="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-xl bg-black/60 text-white text-[11px] font-bold pointer-events-none">' +
                escHtml(tr("colorTapHint", "Tap anywhere to sample color")) +
              '</div>' +
            '</div>' +
            '<div class="flex flex-wrap gap-2">' +
              '<button type="button" id="oneoraColorCamBtn" class="flex-1 min-h-[44px] px-3 rounded-2xl bg-[#5B3FD0] text-white text-xs font-extrabold whitespace-nowrap">' + escHtml(tr("colorLiveCamBtn", "Live Camera")) + '</button>' +
              '<label class="flex-1 min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] flex items-center justify-center cursor-pointer whitespace-nowrap">' +
                escHtml(tr("colorPickImgBtn", "Pick Image")) +
                '<input id="oneoraColorFileIn" type="file" accept="image/*" class="hidden"/>' +
              '</label>' +
              '<button type="button" id="oneoraColorFreezeBtn" class="min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] whitespace-nowrap">' + escHtml(tr("magFreezeBtn", "Hold")) + '</button>' +
            '</div>' +
          '</div>' +

          '<div class="p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4">' +
            '<div class="flex items-center gap-4">' +
              '<div id="oneoraColorSwatch" class="w-20 h-20 rounded-2xl border border-black/15 dark:border-white/15 shadow-inner shrink-0" style="background:#5B3FD0"></div>' +
              '<div class="min-w-0 flex-1">' +
                '<div class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("colorNearestLbl", "Nearest Color Name")) + '</div>' +
                '<div id="oneoraColorName" class="text-2xl font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">Indigo</div>' +
                '<div class="flex gap-2 mt-2">' +
                  '<button type="button" id="oneoraColorSaveBtn" class="min-h-[40px] px-3.5 rounded-xl bg-[#5B3FD0] text-white text-xs font-extrabold">' + escHtml(tr("colorSaveBtn", "Save Color")) + '</button>' +
                  '<button type="button" id="oneoraColorPaletteBtn" class="min-h-[40px] px-3.5 rounded-xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("colorExtractBtn", "Extract Palette")) + '</button>' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="space-y-2 text-xs">' +
              [
                { id: "oneoraColorHex", lbl: "HEX" },
                { id: "oneoraColorRgb", lbl: "RGB" },
                { id: "oneoraColorHsl", lbl: "HSL" },
                { id: "oneoraColorCmyk", lbl: "CMYK" }
              ].map(function(row) {
                return (
                  '<div class="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04]">' +
                    '<div class="min-w-0"><span class="font-bold text-[#5C506B] dark:text-[#C5B9DA] mr-2">' + row.lbl + '</span><span id="' + row.id + '" class="font-extrabold tabular-nums text-[#2B2236] dark:text-[#F5EEFF]">—</span></div>' +
                    '<button type="button" data-copy-cid="' + row.id + '" data-copy-lbl="' + row.lbl + '" class="min-h-[36px] px-3 rounded-xl border border-[var(--oneora-border)] text-[11px] font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF] shrink-0">Copy</button>' +
                  '</div>'
                );
              }).join("") +
            '</div>' +
          '</div>' +
        '</div>' +

        // Palette & History
        '<div class="p-4 sm:p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4">' +
          '<div class="space-y-2">' +
            '<div class="flex items-center justify-between"><span class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("colorPalTitle", "Extracted Palette")) + '</span><button type="button" id="oneoraCopyAllPalBtn" class="min-h-[36px] px-3 rounded-xl border border-[var(--oneora-border)] text-[11px] font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF]">Copy HEX List</button></div>' +
            '<div id="oneoraColorPaletteWrap"></div>' +
          '</div>' +
          '<div class="pt-3 border-t border-[var(--oneora-border)] space-y-2">' +
            '<div class="flex items-center justify-between"><span class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("colorHistTitle", "Color History")) + '</span><button type="button" id="oneoraClearColorHistBtn" class="min-h-[36px] px-3 rounded-xl text-[11px] font-extrabold text-[#E11D48]">Clear</button></div>' +
            '<div id="oneoraColorHistoryWrap"></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var stage = document.getElementById("oneoraColorStage");
    if (stage) {
      var pickPoint = function(ev) {
        var rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var cx = ev.clientX != null ? ev.clientX : (ev.touches && ev.touches[0] ? ev.touches[0].clientX : 0);
        var cy = ev.clientY != null ? ev.clientY : (ev.touches && ev.touches[0] ? ev.touches[0].clientY : 0);
        colorState.sampleX = clamp((cx - rect.left) / rect.width, 0.02, 0.98);
        colorState.sampleY = clamp((cy - rect.top) / rect.height, 0.02, 0.98);
        sampleFromCurrentSource();
      };
      stage.addEventListener("pointerdown", function(ev) { haptic(6); pickPoint(ev); });
      stage.addEventListener("pointermove", function(ev) { if (ev.buttons === 1) pickPoint(ev); });
    }

    var camBtn = document.getElementById("oneoraColorCamBtn");
    if (camBtn) camBtn.addEventListener("click", function() { haptic(8); startColorCamera(); });

    var fileIn = document.getElementById("oneoraColorFileIn");
    if (fileIn) fileIn.addEventListener("change", function() {
      var f = fileIn.files && fileIn.files[0];
      if (!f) return;
      stopColorDetector();
      colorState.mode = "image";
      colorState.camError = "";
      renderColorNotice();
      var reader = new FileReader();
      reader.onload = function() {
        var imgEl = document.getElementById("oneoraColorPickedImg");
        var vid = document.getElementById("oneoraColorVideo");
        var loader = new Image();
        loader.onload = function() {
          colorState.imgObj = loader;
          if (vid) vid.classList.add("hidden");
          if (imgEl) {
            imgEl.src = reader.result;
            imgEl.classList.remove("hidden");
          }
          colorState.sampleX = 0.5;
          colorState.sampleY = 0.5;
          sampleFromCurrentSource();
          if (colorState.sampleCanvas) {
            colorState.palette = extractPaletteFromCanvas(colorState.sampleCanvas, 6);
            renderColorHistoryAndPalette();
          }
        };
        loader.src = reader.result;
      };
      reader.readAsDataURL(f);
    });

    var freezeBtn = document.getElementById("oneoraColorFreezeBtn");
    if (freezeBtn) freezeBtn.addEventListener("click", function() {
      colorState.frozen = !colorState.frozen;
      haptic(8);
      freezeBtn.textContent = colorState.frozen ? tr("magUnfreezeBtn", "Resume") : tr("magFreezeBtn", "Hold");
    });

    var saveBtn = document.getElementById("oneoraColorSaveBtn");
    if (saveBtn) saveBtn.addEventListener("click", function() {
      haptic(10);
      pushColorHistory(colorState.r, colorState.g, colorState.b);
      showToast(tr("colorSavedToast", "Color added to history"), rgbToHex(colorState.r, colorState.g, colorState.b), "success");
    });

    var palBtn = document.getElementById("oneoraColorPaletteBtn");
    if (palBtn) palBtn.addEventListener("click", function() {
      haptic(10);
      if (sampleFromCurrentSource() && colorState.sampleCanvas) {
        colorState.palette = extractPaletteFromCanvas(colorState.sampleCanvas, 6);
        renderColorHistoryAndPalette();
        showToast(tr("colorPalDone", "Palette extracted"), colorState.palette.length + " colors", "success");
      }
    });

    var copyPalBtn = document.getElementById("oneoraCopyAllPalBtn");
    if (copyPalBtn) copyPalBtn.addEventListener("click", function() {
      if (!colorState.palette.length) return;
      copyText(colorState.palette.map(function(c) { return c.hex; }).join(", "), "Palette");
    });

    var clearHistBtn = document.getElementById("oneoraClearColorHistBtn");
    if (clearHistBtn) clearHistBtn.addEventListener("click", function() {
      colorState.history = [];
      saveJson(COLOR_HIST_KEY, []);
      renderColorHistoryAndPalette();
    });

    host.querySelectorAll("[data-copy-cid]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var el = document.getElementById(btn.getAttribute("data-copy-cid"));
        if (el) copyText(el.textContent, btn.getAttribute("data-copy-lbl"));
      });
    });

    updateColorReadout();
    renderColorHistoryAndPalette();
    startColorCamera();
  }

  // =========================================================================
  // 3. MOTION CAM (FRAME DIFF, SENSITIVITY, AUTO-CAPTURE, GALLERY, WAKE LOCK)
  // =========================================================================
  var motionState = {
    stream: null,
    facingMode: "environment",
    armed: false,
    armCountdown: 0,
    armTimer: null,
    rafId: null,
    sensitivity: (function() {
      var v = parseInt(localStorage.getItem(MOTION_SENS_KEY) || "6", 10);
      return isFinite(v) ? clamp(v, 1, 10) : 6;
    })(),
    cooldownSec: (function() {
      var v = parseInt(localStorage.getItem(MOTION_COOL_KEY) || "3", 10);
      return [1, 2, 3, 5, 10].indexOf(v) >= 0 ? v : 3;
    })(),
    soundOn: true,
    keepAwake: true,
    wakeLock: null,
    prevFrame: null,
    diffCanvas: null,
    motionPct: 0,
    lastCaptureAt: 0,
    captures: [], // { id, dataUrl, filename, timeStr, score }
    camError: ""
  };

  function releaseWakeLock() {
    if (motionState.wakeLock) {
      try { motionState.wakeLock.release().catch(function() {}); } catch (e) {}
      motionState.wakeLock = null;
    }
    if (global.OneoraNative && global.OneoraNative.has("setKeepScreenOn")) {
      global.OneoraNative.call("setKeepScreenOn", false);
    }
  }

  function requestWakeLock() {
    if (!motionState.keepAwake) {
      releaseWakeLock();
      return;
    }
    if (global.OneoraNative && global.OneoraNative.has("setKeepScreenOn")) {
      global.OneoraNative.call("setKeepScreenOn", true);
    }
    if (navigator && navigator.wakeLock && typeof navigator.wakeLock.request === "function") {
      navigator.wakeLock.request("screen").then(function(sentinel) {
        motionState.wakeLock = sentinel;
        sentinel.addEventListener("release", function() { motionState.wakeLock = null; });
      }).catch(function() {});
    }
  }

  function playMotionShutterBeep() {
    if (!motionState.soundOn) return;
    try {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      var ctx = new AC();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.09);
      setTimeout(function() { try { ctx.close(); } catch (e) {} }, 250);
    } catch (e) {}
  }

  function stopMotionCam() {
    motionState.armed = false;
    motionState.armCountdown = 0;
    if (motionState.armTimer) {
      clearInterval(motionState.armTimer);
      motionState.armTimer = null;
    }
    if (motionState.rafId) {
      cancelAnimationFrame(motionState.rafId);
      motionState.rafId = null;
    }
    motionState.prevFrame = null;
    stopStream(motionState.stream);
    motionState.stream = null;
    releaseWakeLock();
  }

  function captureMotionPhoto(scorePct) {
    var vid = document.getElementById("oneoraMotionVideo");
    if (!vid || !vid.videoWidth || !vid.videoHeight) return;
    var w = vid.videoWidth;
    var h = vid.videoHeight;
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    var ctx = c.getContext("2d");
    ctx.drawImage(vid, 0, 0, w, h);

    var now = new Date();
    var timeStr = now.getFullYear() + "-" + pad2(now.getMonth() + 1) + "-" + pad2(now.getDate()) + " " +
      pad2(now.getHours()) + ":" + pad2(now.getMinutes()) + ":" + pad2(now.getSeconds());
    var scale = Math.max(0.85, Math.min(w, h) / 720);
    var barH = Math.round(46 * scale);
    ctx.fillStyle = "rgba(15, 17, 28, 0.78)";
    ctx.fillRect(0, h - barH, w, barH);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 " + Math.round(20 * scale) + "px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("ONEORA Motion Cam · " + timeStr + " · Motion " + scorePct.toFixed(1) + "%", Math.round(18 * scale), h - Math.round(14 * scale));

    var dataUrl = c.toDataURL("image/jpeg", 0.85);
    var stamp = now.toISOString().replace(/[:.]/g, "-").slice(0, 19);
    var filename = "ONEORA_Motion_" + stamp + ".jpg";

    motionState.captures.unshift({
      id: Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      dataUrl: dataUrl,
      filename: filename,
      timeStr: timeStr,
      score: scorePct.toFixed(1) + "%"
    });
    if (motionState.captures.length > 24) motionState.captures.pop();

    haptic(16);
    playMotionShutterBeep();
    renderMotionGallery();
  }

  function startMotionLoop() {
    if (!motionState.diffCanvas) {
      motionState.diffCanvas = document.createElement("canvas");
      motionState.diffCanvas.width = 96;
      motionState.diffCanvas.height = 72;
    }
    var dc = motionState.diffCanvas;
    var dctx = dc.getContext("2d");
    var lastTick = 0;

    function tick(ts) {
      if (activeSub !== "motion") return;
      if (!lastTick || ts - lastTick >= 180) {
        lastTick = ts;
        var vid = document.getElementById("oneoraMotionVideo");
        if (vid && vid.readyState >= 2 && vid.videoWidth) {
          dctx.drawImage(vid, 0, 0, dc.width, dc.height);
          var img = dctx.getImageData(0, 0, dc.width, dc.height).data;
          var totalPx = dc.width * dc.height;
          var gray = new Uint8Array(totalPx);
          for (var i = 0, p = 0; i < img.length; i += 4, p++) {
            gray[p] = (img[i] * 77 + img[i + 1] * 150 + img[i + 2] * 29) >> 8;
          }

          if (motionState.prevFrame && motionState.prevFrame.length === totalPx) {
            // Higher sensitivity -> lower pixel diff threshold and lower area trigger %
            var pxThresh = 46 - motionState.sensitivity * 3; // 43 down to 16
            var changed = 0;
            for (var k = 0; k < totalPx; k++) {
              if (Math.abs(gray[k] - motionState.prevFrame[k]) > pxThresh) changed++;
            }
            var pct = (changed / totalPx) * 100;
            motionState.motionPct = pct;

            var triggerPct = Math.max(0.8, 12.5 - motionState.sensitivity * 1.15);
            var bar = document.getElementById("oneoraMotionBar");
            var valLbl = document.getElementById("oneoraMotionPctVal");
            var trig = pct >= triggerPct;
            if (bar) {
              bar.style.width = clamp(pct * 4, 0, 100).toFixed(1) + "%";
              bar.style.background = trig ? "#E11D48" : "#0891B2";
            }
            if (valLbl) {
              valLbl.textContent = pct.toFixed(1) + "%" + (trig ? " · MOTION" : "");
              valLbl.style.color = trig ? "#E11D48" : "";
            }

            if (motionState.armed && trig) {
              var nowMs = Date.now();
              if (nowMs - motionState.lastCaptureAt >= motionState.cooldownSec * 1000) {
                motionState.lastCaptureAt = nowMs;
                captureMotionPhoto(pct);
              }
            }
          }
          motionState.prevFrame = gray;
        }
      }
      motionState.rafId = requestAnimationFrame(tick);
    }
    motionState.rafId = requestAnimationFrame(tick);
  }

  function startMotionCamera() {
    stopStream(motionState.stream);
    motionState.stream = null;
    motionState.prevFrame = null;
    motionState.camError = "";
    renderMotionNotice();

    if (!hasMediaDevices()) {
      motionState.camError = tr("camUnsupported", "Camera is not supported in this browser.");
      renderMotionNotice();
      return;
    }

    navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: motionState.facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false
    }).then(function(stream) {
      if (activeSub !== "motion") {
        stopStream(stream);
        return;
      }
      motionState.stream = stream;
      var vid = document.getElementById("oneoraMotionVideo");
      if (vid) {
        vid.srcObject = stream;
        vid.play().catch(function() {});
      }
      startMotionLoop();
    }).catch(function(err) {
      var name = err && err.name ? err.name : "";
      motionState.camError = (name === "NotAllowedError" || name === "PermissionDeniedError")
        ? tr("camPermDenied", "Camera permission denied. Allow camera access in settings to use Motion Cam.")
        : tr("camError", "Camera unavailable: ") + (err && err.message ? err.message : "No camera");
      renderMotionNotice();
    });
  }

  function renderMotionNotice() {
    var box = document.getElementById("oneoraMotionNotice");
    if (!box) return;
    if (motionState.camError) {
      box.innerHTML =
        '<div class="p-3.5 rounded-2xl bg-[#FFE4E6] dark:bg-[#3B1822] border border-[#E11D48]/30 flex flex-wrap items-center justify-between gap-2 text-xs text-[#2B2236] dark:text-[#F5EEFF]">' +
          '<span>' + escHtml(motionState.camError) + '</span>' +
          '<button type="button" id="oneoraMotionRetryBtn" class="min-h-[44px] px-4 rounded-xl bg-[#5B3FD0] text-white font-extrabold">' + escHtml(tr("sensorRetryBtn", "Retry")) + '</button>' +
        '</div>';
      var r = document.getElementById("oneoraMotionRetryBtn");
      if (r) r.addEventListener("click", startMotionCamera);
    } else {
      box.innerHTML = "";
    }
  }

  function renderMotionGallery() {
    var wrap = document.getElementById("oneoraMotionGallery");
    if (!wrap) return;
    if (!motionState.captures.length) {
      wrap.innerHTML = '<p class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("motionGalleryEmpty", "No motion captures yet. Tap Arm Motion Cam to auto-capture movement with timestamps.")) + '</p>';
      return;
    }
    wrap.innerHTML =
      '<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">' +
        motionState.captures.map(function(cap, idx) {
          return (
            '<div class="rounded-2xl overflow-hidden border border-[var(--oneora-border)] bg-black/[0.03] dark:bg-white/[0.04] flex flex-col">' +
              '<img src="' + cap.dataUrl + '" alt="Motion capture" class="w-full h-28 object-cover"/>' +
              '<div class="p-2 space-y-1.5">' +
                '<div class="text-[10px] font-bold tabular-nums text-[#5C506B] dark:text-[#C5B9DA] truncate">' + escHtml(cap.timeStr) + '</div>' +
                '<div class="flex gap-1">' +
                  '<button type="button" data-m-save="' + idx + '" class="flex-1 min-h-[36px] rounded-lg bg-[#5B3FD0] text-white text-[10px] font-extrabold">Save</button>' +
                  '<button type="button" data-m-del="' + idx + '" class="min-h-[36px] px-2.5 rounded-lg border border-[var(--oneora-border)] text-[10px] font-extrabold text-[#E11D48]">✕</button>' +
                '</div>' +
              '</div>' +
            '</div>'
          );
        }).join("") +
      '</div>';

    wrap.querySelectorAll("[data-m-save]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var cap = motionState.captures[Number(btn.getAttribute("data-m-save"))];
        if (cap) saveImageDataUrl(cap.dataUrl, cap.filename, "image/jpeg");
      });
    });
    wrap.querySelectorAll("[data-m-del]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var idx = Number(btn.getAttribute("data-m-del"));
        motionState.captures.splice(idx, 1);
        renderMotionGallery();
      });
    });
  }

  function updateMotionArmUi() {
    var btn = document.getElementById("oneoraMotionArmBtn");
    var badge = document.getElementById("oneoraMotionStateTag");
    if (btn) {
      btn.textContent = motionState.armCountdown > 0
        ? tr("motionArming", "Arming in ") + motionState.armCountdown + "s…"
        : motionState.armed
          ? tr("motionStopBtn", "Disarm Motion Cam")
          : tr("motionArmBtn", "Arm Motion Cam");
      btn.className = "flex-1 min-h-[48px] px-5 rounded-2xl text-xs sm:text-sm font-extrabold text-white transition " +
        (motionState.armed ? "bg-[#E11D48]" : "bg-[#5B3FD0]");
    }
    if (badge) {
      badge.textContent = motionState.armed
        ? tr("motionStatusArmed", "ARMED · AUTO-CAPTURING")
        : motionState.armCountdown > 0
          ? "ARMING (" + motionState.armCountdown + "s)"
          : tr("motionStatusStandby", "STANDBY");
      badge.style.background = motionState.armed ? "rgba(225,29,72,0.88)" : "rgba(15,23,42,0.72)";
    }
  }

  function renderMotionUi() {
    var host = document.getElementById("oneoraCamToolsPanel");
    if (!host) return;
    host.innerHTML =
      '<div class="space-y-4">' +
        '<div class="p-3 rounded-2xl bg-[#FFF3CD]/85 dark:bg-[#3A2E14]/85 border border-[#D97706]/30 text-xs text-[#2B2236] dark:text-[#F5EEFF] leading-relaxed">' +
          '<strong>' + escHtml(tr("motionBatteryTitle", "Battery & Screen Awake Notice")) + ':</strong> ' +
          escHtml(tr("motionBatteryDesc", "Continuous camera monitoring keeps the screen awake and uses extra battery. Connect a charger for long sessions.")) +
        '</div>' +
        '<div id="oneoraMotionNotice"></div>' +
        '<div class="rounded-3xl overflow-hidden bg-slate-950 border border-[var(--oneora-border)] relative aspect-[4/3] max-h-[440px] w-full flex items-center justify-center">' +
          '<video id="oneoraMotionVideo" autoplay playsinline muted class="w-full h-full object-cover"></video>' +
          '<div id="oneoraMotionStateTag" class="absolute top-3 left-3 px-3 py-1.5 rounded-xl bg-slate-900/75 text-white text-[11px] font-extrabold backdrop-blur-sm">STANDBY</div>' +
          '<button type="button" id="oneoraMotionFlipBtn" class="absolute top-3 right-3 min-h-[44px] px-3 rounded-xl bg-black/60 text-white text-xs font-extrabold backdrop-blur-sm">' + escHtml(tr("gpsFlipCam", "Flip")) + '</button>' +
        '</div>' +

        '<div class="p-4 sm:p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4">' +
          '<div class="space-y-1">' +
            '<div class="flex items-center justify-between text-xs font-bold">' +
              '<span class="text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("motionMeterLbl", "Frame Motion Activity")) + '</span>' +
              '<span id="oneoraMotionPctVal" class="tabular-nums text-[#2B2236] dark:text-[#F5EEFF]">0.0%</span>' +
            '</div>' +
            '<div class="w-full h-3 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">' +
              '<div id="oneoraMotionBar" class="h-full rounded-full transition-[width] duration-100" style="width:0%;background:#0891B2"></div>' +
            '</div>' +
          '</div>' +

          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">' +
            '<div>' +
              '<div class="flex justify-between text-xs font-bold mb-1"><span>' + escHtml(tr("motionSensLbl", "Sensitivity")) + '</span><span id="oneoraMotionSensVal" class="tabular-nums text-[#5B3FD0] dark:text-[#CBBBFF]">' + motionState.sensitivity + ' / 10</span></div>' +
              '<input id="oneoraMotionSensIn" type="range" min="1" max="10" step="1" value="' + motionState.sensitivity + '" class="w-full accent-[#5B3FD0] min-h-[44px]"/>' +
            '</div>' +
            '<div>' +
              '<div class="flex justify-between text-xs font-bold mb-1"><span>' + escHtml(tr("motionCooldownLbl", "Capture Cooldown")) + '</span></div>' +
              '<div class="grid grid-cols-5 gap-1.5">' +
                [1, 2, 3, 5, 10].map(function(sec) {
                  var act = motionState.cooldownSec === sec;
                  return '<button type="button" data-m-cool="' + sec + '" class="min-h-[44px] rounded-xl border text-xs font-extrabold ' + (act ? 'bg-[#5B3FD0] text-white border-[#5B3FD0]' : 'border-[var(--oneora-border)] text-[#2B2236] dark:text-[#F5EEFF]') + '">' + sec + 's</button>';
                }).join("") +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="flex flex-wrap gap-2">' +
            '<button type="button" id="oneoraMotionArmBtn" class="flex-1 min-h-[48px] px-5 rounded-2xl bg-[#5B3FD0] text-white text-xs sm:text-sm font-extrabold">' + escHtml(tr("motionArmBtn", "Arm Motion Cam")) + '</button>' +
            '<button type="button" id="oneoraMotionAwakeBtn" class="min-h-[48px] px-4 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Awake: ' + (motionState.keepAwake ? "ON" : "OFF") + '</button>' +
            '<button type="button" id="oneoraMotionSoundBtn" class="min-h-[48px] px-4 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Beep: ' + (motionState.soundOn ? "ON" : "OFF") + '</button>' +
          '</div>' +
        '</div>' +

        '<div class="p-4 sm:p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-3">' +
          '<div class="flex items-center justify-between">' +
            '<span class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("motionGalleryTitle", "Captured Motion Gallery")) + '</span>' +
            '<button type="button" id="oneoraMotionClearBtn" class="min-h-[36px] px-3 rounded-xl text-[11px] font-extrabold text-[#E11D48]">Clear All</button>' +
          '</div>' +
          '<div id="oneoraMotionGallery"></div>' +
        '</div>' +
      '</div>';

    var flipBtn = document.getElementById("oneoraMotionFlipBtn");
    if (flipBtn) flipBtn.addEventListener("click", function() {
      haptic(8);
      motionState.facingMode = motionState.facingMode === "environment" ? "user" : "environment";
      startMotionCamera();
    });

    var sensIn = document.getElementById("oneoraMotionSensIn");
    var sensVal = document.getElementById("oneoraMotionSensVal");
    if (sensIn) sensIn.addEventListener("input", function() {
      motionState.sensitivity = clamp(parseInt(sensIn.value, 10) || 6, 1, 10);
      try { localStorage.setItem(MOTION_SENS_KEY, String(motionState.sensitivity)); } catch (e) {}
      if (sensVal) sensVal.textContent = motionState.sensitivity + " / 10";
    });

    host.querySelectorAll("[data-m-cool]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        motionState.cooldownSec = parseInt(btn.getAttribute("data-m-cool"), 10) || 3;
        try { localStorage.setItem(MOTION_COOL_KEY, String(motionState.cooldownSec)); } catch (e) {}
        haptic(6);
        host.querySelectorAll("[data-m-cool]").forEach(function(b) {
          var act = parseInt(b.getAttribute("data-m-cool"), 10) === motionState.cooldownSec;
          b.className = "min-h-[44px] rounded-xl border text-xs font-extrabold " +
            (act ? "bg-[#5B3FD0] text-white border-[#5B3FD0]" : "border-[var(--oneora-border)] text-[#2B2236] dark:text-[#F5EEFF]");
        });
      });
    });

    var armBtn = document.getElementById("oneoraMotionArmBtn");
    if (armBtn) armBtn.addEventListener("click", function() {
      haptic(14);
      if (motionState.armed || motionState.armCountdown > 0) {
        motionState.armed = false;
        motionState.armCountdown = 0;
        if (motionState.armTimer) { clearInterval(motionState.armTimer); motionState.armTimer = null; }
        releaseWakeLock();
        updateMotionArmUi();
        return;
      }
      // 3-second countdown before arming so user can steady the phone
      motionState.armCountdown = 3;
      updateMotionArmUi();
      motionState.armTimer = setInterval(function() {
        motionState.armCountdown -= 1;
        if (motionState.armCountdown <= 0) {
          clearInterval(motionState.armTimer);
          motionState.armTimer = null;
          motionState.armed = true;
          motionState.prevFrame = null;
          requestWakeLock();
          haptic(20);
        }
        updateMotionArmUi();
      }, 1000);
    });

    var awakeBtn = document.getElementById("oneoraMotionAwakeBtn");
    if (awakeBtn) awakeBtn.addEventListener("click", function() {
      motionState.keepAwake = !motionState.keepAwake;
      haptic(6);
      awakeBtn.textContent = "Awake: " + (motionState.keepAwake ? "ON" : "OFF");
      if (motionState.armed) {
        if (motionState.keepAwake) requestWakeLock();
        else releaseWakeLock();
      }
    });

    var sndBtn = document.getElementById("oneoraMotionSoundBtn");
    if (sndBtn) sndBtn.addEventListener("click", function() {
      motionState.soundOn = !motionState.soundOn;
      haptic(6);
      sndBtn.textContent = "Beep: " + (motionState.soundOn ? "ON" : "OFF");
    });

    var clrBtn = document.getElementById("oneoraMotionClearBtn");
    if (clrBtn) clrBtn.addEventListener("click", function() {
      motionState.captures = [];
      renderMotionGallery();
    });

    updateMotionArmUi();
    renderMotionGallery();
    startMotionCamera();
  }

  // =========================================================================
  // MAIN SHELL & LIFECYCLE
  // =========================================================================
  function stopAll() {
    stopGpsCam();
    stopColorDetector();
    stopMotionCam();
  }

  var CAMTOOL_TILES = [
    {
      id: "gpscam",
      title: "GPS Map Camera",
      desc: "Stamp live GPS coordinates, address & mini-map onto photos.",
      bg: "#D6E8FF", fg: "#1A4B8C",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>'
    },
    {
      id: "color",
      title: "Color Detector",
      desc: "Inspect live HEX, RGB & palette from camera or photo.",
      bg: "#EFEAFF", fg: "#5B3FD0",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>'
    },
    {
      id: "motion",
      title: "Motion Cam",
      desc: "Detect movement and auto-capture timestamped frames.",
      bg: "#FFD6D6", fg: "#8E1B3B",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>'
    }
  ];

  function renderSub(opts) {
    stopAll();
    if (activeSub === "gpscam") renderGpsCamUi(opts);
    else if (activeSub === "color") renderColorUi();
    else if (activeSub === "motion") renderMotionUi();
  }

  function render(sub, opts) {
    var root = document.getElementById("oneoraCamToolsRoot");
    if (!root) return;
    if (sub === "hub") {
      activeSub = "hub";
    } else if (sub && SUB_IDS.indexOf(sub) >= 0) {
      activeSub = sub;
    } else if (!mounted) {
      activeSub = "hub";
    }

    if (activeSub === "hub") {
      stopAll();
      root.innerHTML =
        '<div class="oneora-tile-hub-grid is-wide-desktop pb-6">' +
          CAMTOOL_TILES.map(function(t) {
            return (
              '<button type="button" data-camtool-tile="' + t.id + '" class="oneora-tile-hub-card">' +
                '<div class="oneora-tile-hub-icon" style="background:' + t.bg + ';color:' + t.fg + '">' + t.icon + '</div>' +
                '<div class="oneora-tile-hub-title">' + escHtml(t.title) + '</div>' +
                '<div class="oneora-tile-hub-desc">' + escHtml(t.desc) + '</div>' +
              '</button>'
            );
          }).join("") +
        '</div>';

      root.querySelectorAll("[data-camtool-tile]").forEach(function(btn) {
        btn.addEventListener("click", function() {
          var next = btn.getAttribute("data-camtool-tile");
          if (next) {
            haptic("light");
            render(next, { fromTabSwitch: true });
          }
        });
      });
      mounted = true;
      return;
    }

    var meta = CAMTOOL_TILES.find(function(t) { return t.id === activeSub; }) || CAMTOOL_TILES[0];
    root.innerHTML =
      '<div class="space-y-4 pb-6">' +
        '<div class="oneora-subscreen-bar">' +
          '<button type="button" id="camToolsBackHubBtn" class="oneora-subscreen-back">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>' +
            '<span>Camera Studio</span>' +
          '</button>' +
          '<h3 class="text-[17px] font-extrabold text-[var(--oneora-text)] truncate">' + escHtml(meta.title) + '</h3>' +
        '</div>' +
        '<div id="oneoraCamToolsPanel"></div>' +
      '</div>';

    var backBtn = document.getElementById("camToolsBackHubBtn");
    if (backBtn) {
      backBtn.addEventListener("click", function() {
        haptic("light");
        render("hub");
      });
    }

    renderSub(opts);
    mounted = true;
  }

  function handleRecoveredGpsPhoto(localUrl) {
    if (!localUrl) return Promise.resolve(false);
    return fetch(localUrl, { cache: "no-store" })
      .then(function(resp) {
        if (!resp || !resp.ok) throw new Error("Recovery fetch failed");
        return resp.blob();
      })
      .then(function(blob) {
        return processIncomingGpsPhotoFile(blob, true);
      })
      .then(function(cap) {
        return Boolean(cap);
      })
      .catch(function(err) {
        console.error("GPS photo recovery failed:", err);
        return false;
      });
  }

  function isGpsSectionVisible() {
    var sec = document.getElementById("oneoraCamToolsTool");
    return Boolean(sec && !sec.classList.contains("hidden") && activeSub === "gpscam");
  }

  document.addEventListener("oneora:sectionchange", function(ev) {
    var sec = ev && ev.detail ? ev.detail.sectionId : "";
    if (sec !== "oneoraCamToolsTool") stopAll();
  });

  document.addEventListener("oneora:langchange", function() {
    if (mounted) {
      var sec = document.getElementById("oneoraCamToolsTool");
      if (sec && !sec.classList.contains("hidden")) render(activeSub, { noAutoCam: true });
    }
  });

  document.addEventListener("visibilitychange", function() {
    var gpsVisible = isGpsSectionVisible();
    if (!gpsState.fullOpen && !gpsVisible) return;
    if (document.hidden) {
      if (gpsState.torchOn && global.OneoraNative && typeof global.OneoraNative.setTorch === "function") {
        try { global.OneoraNative.setTorch(false); } catch (e) {}
      }
      gpsState.torchOn = false;
      stopStream(gpsState.stream);
      gpsState.stream = null;
      gpsState.track = null;
      if (gpsState.fullOpen) {
        try {
          if (global.AndroidBridge && typeof global.AndroidBridge.stopNativeLocationUpdates === "function") {
            global.AndroidBridge.stopNativeLocationUpdates();
          }
        } catch (e) {}
      }
    } else {
      if (gpsState.fullOpen && !gpsState.stream) startGpsCameraStream();
      gpsState._reprompted = false;
      startGpsLocation(false);
    }
  });

  global.addEventListener("pagehide", stopAll);

  global.OneoraCamTools = {
    render: render,
    isSubOpen: function() { return activeSub !== "hub"; },
    backToHub: function() { activeSub = "hub"; render("hub"); },
    stopAll: stopAll,
    openGpsCamera: openGpsFullScreenCamera,
    triggerGpsSystemCamera: triggerGpsSystemCamera,
    handleRecoveredGpsPhoto: handleRecoveredGpsPhoto,
    injectGpsExifIntoJpeg: injectGpsExifIntoJpeg
  };
})(window);
