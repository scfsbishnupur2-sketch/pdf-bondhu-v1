(function(global) {
  "use strict";

  var GPS_NOTE_KEY = "oneora_gps_note_v1";
  var GPS_TPL_KEY = "oneora_gps_tpl_v1";
  var GPS_GEO_CACHE_KEY = "oneora_gps_geo_cache_v1";
  var COLOR_HIST_KEY = "oneora_color_history_v1";
  var MOTION_SENS_KEY = "oneora_motion_sens_v1";
  var MOTION_COOL_KEY = "oneora_motion_cool_v1";

  var SUB_IDS = ["gpscam", "color", "motion"];
  var activeSub = "gpscam";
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

  // =========================================================================
  // 1. GPS MAP CAMERA (STAGE 3 FULL-SCREEN PHONE-NATIVE REBUILD)
  // =========================================================================
  var GPS_MAP_STYLE_KEY = "oneora_gps_map_style_v1";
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
    mapStyle: (function() {
      var m = "";
      try { m = localStorage.getItem(GPS_MAP_STYLE_KEY) || "normal"; } catch (e) {}
      return ["normal", "satellite"].indexOf(m) >= 0 ? m : "normal";
    })(),
    note: (function() {
      try { return localStorage.getItem(GPS_NOTE_KEY) || ""; } catch (e) { return ""; }
    })(),
    showAddress: true,
    showMapThumb: true,
    showTelemetry: true,
    watchId: null,
    locStatus: "idle", // idle | waiting | ready | denied | unsupported
    locError: "",
    lat: null,
    lon: null,
    alt: null,
    accuracy: null,
    heading: null,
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
    captures: [], // { dataUrl, filename, timeStr, coordsStr, address }
    camError: ""
  };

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

  function buildMapTileUrl(tile, style) {
    if (style === "satellite") {
      return "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/" + tile.z + "/" + tile.y + "/" + tile.x;
    }
    return "https://a.basemaps.cartocdn.com/rastertiles/voyager/" + tile.z + "/" + tile.x + "/" + tile.y + ".png";
  }

  function loadMapThumbnail(lat, lon) {
    if (!gpsState.showMapThumb || lat == null || lon == null || !navigator.onLine) {
      gpsState.mapTileReady = false;
      updateGpsOverlay();
      return;
    }
    var tile = latLonToTileInfo(lat, lon, 16);
    gpsState.mapPinFracX = tile.fracX;
    gpsState.mapPinFracY = tile.fracY;
    var url = buildMapTileUrl(tile, gpsState.mapStyle);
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

  function reverseGeocodeCached(lat, lon) {
    if (!gpsState.showAddress || lat == null || lon == null) return;
    var key = lat.toFixed(4) + "," + lon.toFixed(4);
    if (key === gpsState.lastGeocodeKey && (gpsState.address || gpsState.headline)) return;
    gpsState.lastGeocodeKey = key;

    var cache = loadJson(GPS_GEO_CACHE_KEY, {});
    if (cache[key] && (cache[key].addr || cache[key].headline)) {
      gpsState.headline = cache[key].headline || "";
      gpsState.address = cache[key].addr || "";
      updateGpsOverlay();
      return;
    }
    if (!navigator.onLine) {
      updateGpsOverlay();
      return;
    }

    function storeGeo(headline, fullAddr) {
      if (!headline && !fullAddr) return;
      if (headline) gpsState.headline = headline;
      if (fullAddr) gpsState.address = fullAddr;
      var c = loadJson(GPS_GEO_CACHE_KEY, {});
      var keys = Object.keys(c);
      if (keys.length >= 40) delete c[keys[0]];
      c[key] = { headline: gpsState.headline, addr: gpsState.address, at: Date.now() };
      saveJson(GPS_GEO_CACHE_KEY, c);
      updateGpsOverlay();
    }

    // Fast primary: BigDataCloud CORS client reverse geocode
    var bdcUrl = "https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=" +
      encodeURIComponent(lat.toFixed(5)) + "&longitude=" + encodeURIComponent(lon.toFixed(5)) + "&localityLanguage=en";
    fetch(bdcUrl).then(function(res) {
      if (!res || !res.ok) throw new Error("BDC failed");
      return res.json();
    }).then(function(data) {
      if (!data) return;
      var headParts = [];
      if (data.city || data.locality) headParts.push(data.city || data.locality);
      if (data.principalSubdivision) headParts.push(data.principalSubdivision);
      if (data.countryName) headParts.push(data.countryName);
      var addrParts = [];
      if (data.locality) addrParts.push(data.locality);
      if (data.city && data.city !== data.locality) addrParts.push(data.city);
      if (data.postcode) addrParts.push(data.postcode);
      if (data.principalSubdivision) addrParts.push(data.principalSubdivision);
      if (data.countryName) addrParts.push(data.countryName);
      storeGeo(headParts.join(", "), addrParts.join(", "));
    }).catch(function() {});

    // Secondary street/PIN enrichment via OSM Nominatim
    var nomUrl = "https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=" +
      encodeURIComponent(lat.toFixed(6)) + "&lon=" + encodeURIComponent(lon.toFixed(6)) + "&zoom=18&addressdetails=1";
    fetch(nomUrl, { headers: { "Accept-Language": "en" } }).then(function(res) {
      if (!res || !res.ok) throw new Error("Nominatim failed");
      return res.json();
    }).then(function(data) {
      if (!data || !data.address) return;
      var a = data.address;
      var city = a.city || a.town || a.village || a.suburb || a.county || a.state_district || "";
      var state = a.state || "";
      var country = a.country || "";
      var head = [city, state, country].filter(Boolean).join(", ");
      var streetBits = [
        a.road || a.pedestrian || a.neighbourhood || a.suburb || "",
        a.city_district || a.town || a.village || "",
        city,
        a.postcode || "",
        state
      ].filter(Boolean);
      // Deduplicate adjacent identical segments
      var dedup = [];
      for (var i = 0; i < streetBits.length; i++) {
        if (dedup.indexOf(streetBits[i]) === -1) dedup.push(streetBits[i]);
      }
      if (dedup.length) storeGeo(head || gpsState.headline, dedup.join(", "));
    }).catch(function() {});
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

  function applyGpsFix(lat, lon, alt, accuracy, heading) {
    if (lat == null || lon == null || !isFinite(Number(lat)) || !isFinite(Number(lon))) return;
    gpsState.locStatus = "ready";
    gpsState.locError = "";
    gpsState.lat = Number(lat);
    gpsState.lon = Number(lon);
    if (alt != null && isFinite(Number(alt))) gpsState.alt = Number(alt);
    if (accuracy != null && isFinite(Number(accuracy))) gpsState.accuracy = Number(accuracy);
    if (heading != null && isFinite(Number(heading))) gpsState.heading = Number(heading);
    updateGpsStatusPills();
    updateGpsOverlay();
    reverseGeocodeCached(gpsState.lat, gpsState.lon);
    loadMapThumbnail(gpsState.lat, gpsState.lon);
  }

  global.onOneoraNativeLocation = function(loc) {
    if (!loc || typeof loc !== "object") return;
    applyGpsFix(loc.lat, loc.lon, loc.altitude, loc.accuracy, loc.heading);
  };

  global.onOneoraNativeLocationResult = function(granted) {
    if (granted) {
      gpsState.locStatus = "waiting";
      gpsState.locError = "";
      updateGpsStatusPills();
      startGpsLocation();
    } else {
      gpsState.locStatus = "denied";
      gpsState.locError = tr("gpsDeniedMsg", "Location permission denied. Tap to open Settings.");
      updateGpsStatusPills();
      updateGpsOverlay();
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
    gpsState.viewerIndex = -1;
    var modal = document.getElementById("oneoraGpsFullModal");
    if (modal) modal.remove();
    document.body.style.overflow = "";
  }

  function startGpsLocation(fromUserTap) {
    if (gpsState.watchId !== null && navigator && navigator.geolocation) {
      try { navigator.geolocation.clearWatch(gpsState.watchId); } catch (e) {}
      gpsState.watchId = null;
    }

    var bridge = global.AndroidBridge || null;
    var isLegacyApkWithoutLoc = !!(bridge && typeof bridge.hasLocationPermission !== "function");

    gpsState.locStatus = "waiting";
    gpsState.locError = "";
    updateGpsStatusPills();
    updateGpsOverlay();

    // 1. Native Android LocationManager path (fast, reliable on all Android WebViews)
    if (bridge && typeof bridge.hasLocationPermission === "function") {
      var hasPerm = false;
      try { hasPerm = !!bridge.hasLocationPermission(); } catch (e) {}

      if (!hasPerm) {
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
            gpsState.locStatus = "gps_off";
            gpsState.locError = "Phone Location/GPS is turned off. Tap to enable.";
            updateGpsStatusPills();
            updateGpsOverlay();
            return;
          }
        } catch (e) {}
      }

      // Immediately read cached native location for instant coordinates
      if (typeof bridge.getNativeLocationJson === "function") {
        try {
          var rawLoc = bridge.getNativeLocationJson();
          if (rawLoc) {
            var parsed = JSON.parse(rawLoc);
            if (parsed && parsed.lat != null && parsed.lon != null) {
              applyGpsFix(parsed.lat, parsed.lon, parsed.altitude, parsed.accuracy, parsed.heading);
            }
          }
        } catch (e) {}
      }

      // Subscribe to live native GPS + Network + Fused updates
      if (typeof bridge.startNativeLocationUpdates === "function") {
        try { bridge.startNativeLocationUpdates(); } catch (e) {}
      }
    }

    // 2. Standard browser Geolocation API (runs in web browsers & as secondary source in WebView)
    if (!navigator || !navigator.geolocation) {
      if (gpsState.lat == null) {
        gpsState.locStatus = "unsupported";
        gpsState.locError = tr("gpsUnsupported", "Geolocation is not supported on this device/browser.");
        updateGpsStatusPills();
      }
      return;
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
        // If native Android LocationManager already gave a valid fix, ignore WebView geolocation errors
        if (gpsState.lat != null && gpsState.lon != null) return;
        var code = err ? err.code : 0;
        if (code === 1) {
          if (isLegacyApkWithoutLoc) {
            gpsState.locStatus = "apk_update";
            gpsState.locError = "Install latest ONEORA APK for Location permission.";
          } else {
            gpsState.locStatus = "denied";
            gpsState.locError = tr("gpsDeniedMsg", "Location permission denied. Tap to open Settings.");
          }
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
  }

  function getGpsStampLines() {
    var now = new Date();
    var dateStr = formatGpsReadableDate(now);
    var hasFix = gpsState.lat != null && gpsState.lon != null && isFinite(gpsState.lat) && isFinite(gpsState.lon);
    var latStr = hasFix ? gpsState.lat.toFixed(6) + "°" : "—";
    var lonStr = hasFix ? gpsState.lon.toFixed(6) + "°" : "—";
    var decStr = hasFix ? ("Lat " + latStr + "  Long " + lonStr) : tr("gpsWaitingShort", "Acquiring GPS…");
    var rawCoords = hasFix ? (gpsState.lat.toFixed(6) + ", " + gpsState.lon.toFixed(6)) : "—";
    var dmsStr = hasFix ? (formatDmsString(gpsState.lat, true) + "  " + formatDmsString(gpsState.lon, false)) : "—";
    var altStr = gpsState.alt != null && isFinite(gpsState.alt) ? Math.round(gpsState.alt) + " m" : "—";
    var accStr = gpsState.accuracy != null && isFinite(gpsState.accuracy) ? "±" + Math.round(gpsState.accuracy) + " m" : "—";
    var hdgStr = headingDirLabel(gpsState.heading);
    return {
      dateStr: dateStr,
      hasFix: hasFix,
      latStr: latStr,
      lonStr: lonStr,
      decStr: decStr,
      rawCoords: rawCoords,
      dmsStr: dmsStr,
      altStr: altStr,
      accStr: accStr,
      hdgStr: hdgStr,
      headline: gpsState.showAddress && gpsState.headline ? gpsState.headline : "",
      address: gpsState.showAddress && gpsState.address ? gpsState.address : "",
      note: (gpsState.note || "").trim()
    };
  }

  function updateGpsStatusPills() {
    var dot = document.getElementById("oneoraGpsPillDot");
    var lbl = document.getElementById("oneoraGpsPillText");
    if (!dot || !lbl) return;
    var isErr = gpsState.locStatus === "denied" || gpsState.locStatus === "gps_off" || gpsState.locStatus === "apk_update";
    dot.className = "oneora-gps-dot" + (gpsState.locStatus === "ready" ? " is-ready" : isErr ? " is-denied" : "");
    if (gpsState.locStatus === "ready") {
      var accTxt = gpsState.accuracy != null && isFinite(gpsState.accuracy) ? (" ±" + Math.round(gpsState.accuracy) + "m") : "";
      lbl.textContent = "GPS" + accTxt;
    } else if (gpsState.locStatus === "gps_off") {
      lbl.textContent = "GPS Off · Tap";
    } else if (gpsState.locStatus === "apk_update") {
      lbl.textContent = "Update APK · GPS";
    } else if (gpsState.locStatus === "denied") {
      lbl.textContent = "Location off · Tap";
    } else if (gpsState.locStatus === "unsupported") {
      lbl.textContent = "No GPS";
    } else {
      lbl.textContent = "Locating…";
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

  function updateGpsOverlay() {
    var ov = document.getElementById("oneoraGpsStampPreview");
    if (!ov) return;
    var s = getGpsStampLines();
    var pinLeft = (gpsState.mapPinFracX * 100).toFixed(1) + "%";
    var pinTop = (gpsState.mapPinFracY * 100).toFixed(1) + "%";
    var mapAttr = gpsState.mapStyle === "satellite" ? "Esri" : "©OSM";
    var thumbHtml = "";
    if (gpsState.showMapThumb && gpsState.mapTileReady && gpsState.mapTileUrl) {
      thumbHtml =
        '<div class="w-[74px] h-[74px] sm:w-[88px] sm:h-[88px] rounded-xl overflow-hidden border border-white/30 shrink-0 relative bg-slate-900 shadow-inner">' +
          '<img src="' + escHtml(gpsState.mapTileUrl) + '" alt="Map" class="w-full h-full object-cover" crossorigin="anonymous"/>' +
          '<span style="left:' + pinLeft + ';top:' + pinTop + ';" class="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"><span class="block w-3 h-3 rounded-full bg-[#E11D48] border-2 border-white shadow-md"></span></span>' +
          '<span class="absolute bottom-0 right-0 px-1 text-[7px] font-bold bg-black/65 text-white/85">' + mapAttr + '</span>' +
        '</div>';
    } else if (gpsState.showMapThumb) {
      thumbHtml =
        '<div class="w-[74px] h-[74px] sm:w-[88px] sm:h-[88px] rounded-xl border border-white/25 shrink-0 bg-slate-900/90 relative overflow-hidden flex flex-col items-center justify-center text-[9px] text-white/80 text-center p-1">' +
          '<div class="absolute inset-y-0 left-1/2 w-px bg-white/15"></div>' +
          '<div class="absolute inset-x-0 top-1/2 h-px bg-white/15"></div>' +
          '<span class="relative z-10 w-2.5 h-2.5 rounded-full bg-[#E11D48] border-2 border-white mb-1"></span>' +
          '<span class="relative z-10 font-extrabold text-[8.5px]">' + escHtml(s.hasFix ? "GPS Lock" : "Locating") + '</span>' +
        '</div>';
    }

    if (gpsState.template === "minimal") {
      ov.className = "oneora-gps-stamp-card ml-auto max-w-[88%] rounded-2xl text-white px-3.5 py-2.5 text-[11px] leading-snug pointer-events-none";
      ov.innerHTML =
        (s.note ? '<div class="font-extrabold text-[#FBBF24] truncate">' + escHtml(s.note) + '</div>' : '') +
        (s.headline ? '<div class="font-extrabold text-white truncate">' + escHtml(s.headline) + '</div>' : '') +
        '<div class="font-bold tabular-nums text-white/95">' + escHtml(s.decStr) + '</div>' +
        (gpsState.showTelemetry ? '<div class="text-white/75 tabular-nums text-[10px]">Alt ' + escHtml(s.altStr) + ' · ' + escHtml(s.hdgStr) + '</div>' : '') +
        '<div class="text-white/75 tabular-nums text-[10px] mt-0.5">' + escHtml(s.dateStr) + '</div>';
      return;
    }

    if (gpsState.template === "field") {
      ov.className = "w-full rounded-2xl bg-slate-950/88 border border-white/18 text-white p-3 text-[11px] leading-snug pointer-events-none shadow-lg";
      ov.innerHTML =
        '<div class="flex items-center gap-3">' +
          thumbHtml +
          '<div class="min-w-0 flex-1 space-y-0.5">' +
            '<div class="flex items-center justify-between gap-2">' +
              '<span class="font-extrabold text-xs text-[#38BDF8] truncate">' + escHtml(s.note || "ONEORA Field Survey") + '</span>' +
              '<span class="text-[9.5px] font-extrabold text-white/70 shrink-0">GPS</span>' +
            '</div>' +
            (s.address ? '<div class="text-[10.5px] font-semibold text-white line-clamp-2">' + escHtml(s.address) + '</div>' : (s.headline ? '<div class="text-[11px] font-bold text-white truncate">' + escHtml(s.headline) + '</div>' : '')) +
            '<div class="font-extrabold tabular-nums text-white">' + escHtml(s.decStr) + '</div>' +
            '<div class="text-[9.5px] tabular-nums text-white/80">' + escHtml(s.dmsStr) + '</div>' +
            (gpsState.showTelemetry ? '<div class="text-[9.5px] tabular-nums text-white/80">Alt ' + escHtml(s.altStr) + ' · Acc ' + escHtml(s.accStr) + ' · ' + escHtml(s.hdgStr) + '</div>' : '') +
            '<div class="text-[9.5px] tabular-nums text-white/75">' + escHtml(s.dateStr) + '</div>' +
          '</div>' +
        '</div>';
      return;
    }

    // Default: Classic GPS Map Camera Card
    ov.className = "oneora-gps-stamp-card w-full rounded-2xl text-white p-2.5 sm:p-3 text-[11px] leading-snug pointer-events-none";
    ov.innerHTML =
      '<div class="flex items-center gap-2.5">' +
        thumbHtml +
        '<div class="min-w-0 flex-1 space-y-0.5">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<span class="font-extrabold text-[12px] text-white truncate">' + escHtml(s.headline || s.note || "GPS Map Camera") + '</span>' +
            '<span class="text-[9px] font-extrabold text-[#CBBBFF] shrink-0">ONEORA</span>' +
          '</div>' +
          (s.note && s.headline ? '<div class="text-[10.5px] font-bold text-[#FBBF24] truncate">' + escHtml(s.note) + '</div>' : '') +
          (s.address ? '<div class="text-[10.5px] font-medium text-white/90 line-clamp-2">' + escHtml(s.address) + '</div>' : '') +
          '<div class="font-extrabold tabular-nums text-[10.5px] text-white">' + escHtml(s.decStr) + '</div>' +
          (gpsState.showTelemetry ? '<div class="text-[9.5px] tabular-nums text-white/80">Alt ' + escHtml(s.altStr) + ' · ' + escHtml(s.hdgStr) + ' · ' + escHtml(s.accStr) + '</div>' : '') +
          '<div class="text-[9.5px] tabular-nums text-white/80">' + escHtml(s.dateStr) + '</div>' +
        '</div>' +
      '</div>';
  }

  function burnGpsStampOntoSource(sourceEl, srcW, srcH, mirrorX) {
    var canvas = document.createElement("canvas");
    var maxEdge = 2200;
    var downScale = Math.min(1, maxEdge / Math.max(srcW, srcH));
    var w = Math.max(320, Math.round(srcW * downScale));
    var h = Math.max(320, Math.round(srcH * downScale));
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext("2d");

    ctx.save();
    if (mirrorX) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(sourceEl, 0, 0, w, h);
    ctx.restore();

    var scale = Math.max(0.75, Math.min(w, h) / 720);
    var s = getGpsStampLines();
    var pad = Math.round(20 * scale);
    var fontFam = "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";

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
      ctx.save();
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(mx, my, size, size, Math.round(14 * scale));
      else ctx.rect(mx, my, size, size);
      ctx.clip();
      if (gpsState.mapTileReady && gpsState.mapTileImg) {
        try {
          ctx.drawImage(gpsState.mapTileImg, mx, my, size, size);
        } catch (e) {
          ctx.fillStyle = "#1E293B";
          ctx.fillRect(mx, my, size, size);
        }
      } else {
        ctx.fillStyle = "#141B2D";
        ctx.fillRect(mx, my, size, size);
        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.lineWidth = Math.max(1, scale);
        ctx.beginPath();
        ctx.moveTo(mx + size / 2, my); ctx.lineTo(mx + size / 2, my + size);
        ctx.moveTo(mx, my + size / 2); ctx.lineTo(mx + size, my + size / 2);
        ctx.stroke();
      }
      // Accurate fractional red pin position
      var px = mx + size * (gpsState.mapTileReady ? gpsState.mapPinFracX : 0.5);
      var py = my + size * (gpsState.mapTileReady ? gpsState.mapPinFracY : 0.5);
      ctx.fillStyle = "#E11D48";
      ctx.beginPath();
      ctx.arc(px, py, Math.round(6.5 * scale), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = Math.max(2, Math.round(2.5 * scale));
      ctx.stroke();

      // Subtle map attribution
      ctx.fillStyle = "rgba(0,0,0,0.62)";
      var attrW = Math.round(38 * scale);
      var attrH = Math.round(14 * scale);
      ctx.fillRect(mx + size - attrW, my + size - attrH, attrW, attrH);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = "700 " + Math.round(9.5 * scale) + "px " + fontFam;
      ctx.fillText(gpsState.mapStyle === "satellite" ? "Esri" : "©OSM", mx + size - attrW + Math.round(4 * scale), my + size - Math.round(3 * scale));
      ctx.restore();
    }

    if (gpsState.template === "minimal") {
      var boxW = Math.min(w - pad * 2, Math.round(480 * scale));
      var lines = [];
      if (s.note) lines.push({ txt: s.note, color: "#FBBF24", bold: true, sz: 20 });
      if (s.headline) lines.push({ txt: s.headline, color: "#FFFFFF", bold: true, sz: 20 });
      lines.push({ txt: s.decStr, color: "#FFFFFF", bold: true, sz: 19 });
      if (gpsState.showTelemetry) lines.push({ txt: "Alt " + s.altStr + " · " + s.hdgStr + " · " + s.accStr, color: "rgba(255,255,255,0.82)", bold: false, sz: 16 });
      lines.push({ txt: s.dateStr, color: "rgba(255,255,255,0.80)", bold: false, sz: 15.5 });
      var boxH = Math.round((lines.length * 26 + 26) * scale);
      var bx = w - boxW - pad;
      var by = h - boxH - pad;
      ctx.fillStyle = "rgba(12, 15, 24, 0.80)";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, boxW, boxH, Math.round(18 * scale));
      else ctx.rect(bx, by, boxW, boxH);
      ctx.fill();
      var ty = by + Math.round(30 * scale);
      for (var i = 0; i < lines.length; i++) {
        ctx.fillStyle = lines[i].color;
        ctx.font = (lines[i].bold ? "800 " : "600 ") + Math.round(lines[i].sz * scale) + "px " + fontFam;
        ctx.fillText(lines[i].txt, bx + Math.round(18 * scale), ty, boxW - Math.round(36 * scale));
        ty += Math.round(25 * scale);
      }
    } else {
      var isField = gpsState.template === "field";
      var barX = isField ? 0 : pad;
      var barW = isField ? w : w - pad * 2;
      var mapSize = Math.round((isField ? 128 : 124) * scale);
      var textX = barX + Math.round(18 * scale) + (gpsState.showMapThumb ? (mapSize + Math.round(16 * scale)) : 0);
      var maxTxtW = barX + barW - textX - Math.round(18 * scale);

      var rows = [];
      if (isField) {
        rows.push({ txt: s.note || "ONEORA Field Survey", color: "#38BDF8", bold: true, sz: 20 });
      } else {
        rows.push({ txt: s.headline || s.note || "GPS Map Camera", color: "#FFFFFF", bold: true, sz: 21 });
        if (s.note && s.headline) rows.push({ txt: s.note, color: "#FBBF24", bold: true, sz: 17 });
      }
      if (s.address) {
        ctx.font = "600 " + Math.round(16.5 * scale) + "px " + fontFam;
        var addrWrapped = wrapTextLines(s.address, maxTxtW, 2);
        for (var a = 0; a < addrWrapped.length; a++) {
          rows.push({ txt: addrWrapped[a], color: "rgba(255,255,255,0.92)", bold: false, sz: 16.5 });
        }
      }
      rows.push({ txt: s.decStr, color: "#FFFFFF", bold: true, sz: 18 });
      if (isField) rows.push({ txt: "DMS: " + s.dmsStr, color: "rgba(255,255,255,0.82)", bold: false, sz: 15 });
      if (gpsState.showTelemetry) {
        rows.push({ txt: "Alt " + s.altStr + " · " + s.hdgStr + " · Acc " + s.accStr, color: "rgba(255,255,255,0.82)", bold: false, sz: 15.5 });
      }
      rows.push({ txt: s.dateStr, color: "rgba(255,255,255,0.82)", bold: false, sz: 15.5 });

      var lineStep = Math.round(23.5 * scale);
      var contentH = rows.length * lineStep + Math.round(28 * scale);
      var barH = Math.max(mapSize + Math.round(28 * scale), contentH);
      var barY = isField ? (h - barH) : (h - barH - pad);

      if (isField) {
        var grad = ctx.createLinearGradient(0, barY - Math.round(24 * scale), 0, h);
        grad.addColorStop(0, "rgba(10, 14, 28, 0)");
        grad.addColorStop(0.22, "rgba(10, 14, 28, 0.88)");
        grad.addColorStop(1, "rgba(10, 14, 28, 0.96)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, barY - Math.round(24 * scale), w, barH + Math.round(24 * scale));
      } else {
        ctx.fillStyle = "rgba(12, 15, 24, 0.80)";
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(barX, barY, barW, barH, Math.round(20 * scale));
        else ctx.rect(barX, barY, barW, barH);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
        ctx.lineWidth = Math.max(1, scale);
        ctx.stroke();
      }

      if (gpsState.showMapThumb) {
        drawMiniMap(barX + Math.round(16 * scale), barY + Math.round((barH - mapSize) / 2), mapSize);
      }

      var startY = barY + Math.round((barH - (rows.length * lineStep)) / 2) + Math.round(18 * scale);
      for (var r = 0; r < rows.length; r++) {
        ctx.fillStyle = rows[r].color;
        ctx.font = (rows[r].bold ? "800 " : "600 ") + Math.round(rows[r].sz * scale) + "px " + fontFam;
        ctx.fillText(rows[r].txt, textX, startY + r * lineStep, maxTxtW);
      }
    }

    var rawJpeg = canvas.toDataURL("image/jpeg", 0.92);
    canvas.width = 0;
    canvas.height = 0;
    var exifJpeg = injectGpsExifIntoJpeg(rawJpeg, {
      lat: gpsState.lat,
      lon: gpsState.lon,
      alt: gpsState.alt,
      heading: gpsState.heading,
      note: s.note || s.headline || "ONEORA GPS Map Camera",
      date: new Date()
    });

    var stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    var filename = "ONEORA_GPS_" + stamp + ".jpg";
    saveImageDataUrl(exifJpeg, filename, "image/jpeg");

    gpsState.captures.unshift({
      dataUrl: exifJpeg,
      filename: filename,
      timeStr: s.dateStr,
      coordsStr: s.rawCoords,
      address: s.address || s.headline || ""
    });
    if (gpsState.captures.length > 12) gpsState.captures.pop();
    syncGpsThumbBadge(true);
    renderGpsRecentStrip();
    return gpsState.captures[0];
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
    burnGpsStampOntoSource(vid, vid.videoWidth, vid.videoHeight, gpsState.facingMode === "user");
  }

  function handleGpsGalleryImport(file) {
    if (!file) return;
    var url = "";
    try { url = URL.createObjectURL(file); } catch (e) {}
    var img = new Image();
    img.onload = function() {
      if (url) { try { URL.revokeObjectURL(url); } catch (e) {} }
      var nw = img.naturalWidth || img.width;
      var nh = img.naturalHeight || img.height;
      if (!nw || !nh) return;
      haptic("success");
      burnGpsStampOntoSource(img, nw, nh, false);
      if (gpsState.fullOpen) {
        closeGpsCustomizeSheet();
        openGpsPhotoViewer(0);
      }
    };
    img.onerror = function() {
      if (url) { try { URL.revokeObjectURL(url); } catch (e) {} }
      showToast("Import Failed", "Could not read selected image.", "error");
    };
    img.src = url;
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

  function openGpsPhotoViewer(idx) {
    var cap = gpsState.captures[idx];
    if (!cap) return;
    gpsState.viewerIndex = idx;
    var viewer = document.getElementById("oneoraGpsPhotoViewer");
    var vImg = document.getElementById("oneoraGpsViewerImg");
    var vMeta = document.getElementById("oneoraGpsViewerMeta");
    if (!viewer || !vImg) return;
    vImg.src = cap.dataUrl;
    if (vMeta) vMeta.textContent = (cap.address ? cap.address + " · " : "") + cap.coordsStr;
    viewer.classList.remove("hidden");
    viewer.classList.add("flex");
  }

  function closeGpsPhotoViewer() {
    gpsState.viewerIndex = -1;
    var viewer = document.getElementById("oneoraGpsPhotoViewer");
    if (viewer) {
      viewer.classList.add("hidden");
      viewer.classList.remove("flex");
    }
  }

  function openGpsCustomizeSheet() {
    var sheet = document.getElementById("oneoraGpsCustomizeSheet");
    if (!sheet) return;
    gpsState.sheetOpen = true;
    sheet.classList.remove("hidden");
    sheet.classList.add("flex");
    haptic("light");
  }

  function closeGpsCustomizeSheet() {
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
        '<div id="oneoraGpsCamFallback" class="hidden absolute inset-0 z-25 flex-col items-center justify-center px-6 text-center bg-[#141022]/92 backdrop-blur-md">' +
          '<p id="oneoraGpsCamFallbackMsg" class="text-sm text-white/85 max-w-sm leading-relaxed"></p>' +
          '<div class="flex flex-wrap items-center justify-center gap-2.5 mt-5">' +
            '<button type="button" id="oneoraGpsCamRetryBtn" class="min-h-[46px] px-5 rounded-full bg-[#5B3FD0] text-white text-sm font-extrabold">Retry Camera</button>' +
            '<button type="button" id="oneoraGpsFallbackImportBtn" class="min-h-[46px] px-5 rounded-full bg-white/15 text-white text-sm font-bold">Stamp Gallery Photo</button>' +
          '</div>' +
        '</div>' +

        // Minimal Top Bar: Close | Live GPS Pill | Torch, Flip, Grid, Timer
        '<div class="oneora-gps-topbar absolute top-0 inset-x-0 z-20 flex items-center justify-between gap-2 px-3.5 sm:px-5 pb-3">' +
          '<button type="button" id="oneoraGpsCloseFullBtn" aria-label="Close GPS Camera" class="oneora-cam-min-icon">' +
            '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>' +
          '</button>' +

          '<button type="button" id="oneoraGpsStatusPillBtn" class="oneora-gps-pill">' +
            '<span id="oneoraGpsPillDot" class="oneora-gps-dot"></span>' +
            '<span id="oneoraGpsPillText">Locating…</span>' +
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

        // Bottom Bar: Live WYSIWYG GPS Stamp Card + Thumbnail | Big Shutter | Customize
        '<div class="oneora-gps-bottombar absolute bottom-0 inset-x-0 z-20 px-3.5 sm:px-5 pt-4 space-y-3">' +
          '<div class="max-w-lg mx-auto">' +
            '<div id="oneoraGpsStampPreview"></div>' +
          '</div>' +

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
              '<span>Stamp</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      // Bottom Sheet: Stamp Template, Map Style, Custom Note & Import Photo
      '<div id="oneoraGpsCustomizeSheet" class="hidden fixed inset-0 z-[126] items-end sm:items-center justify-center">' +
        '<div id="oneoraGpsSheetBackdrop" class="absolute inset-0 bg-black/55 backdrop-blur-xs"></div>' +
        '<div class="relative z-10 w-full max-w-md bg-white dark:bg-[#1A1429] text-[#2B2236] dark:text-[#F5EEFF] rounded-t-[28px] sm:rounded-[28px] border border-[var(--oneora-border)] px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl space-y-4 max-h-[84dvh] overflow-y-auto">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<h3 class="text-base font-extrabold">GPS Stamp Options</h3>' +
            '<button type="button" id="oneoraGpsSheetCloseBtn" aria-label="Close options" class="w-9 h-9 rounded-full bg-[var(--oneora-bg)] font-extrabold inline-flex items-center justify-center">✕</button>' +
          '</div>' +

          '<div class="space-y-1.5">' +
            '<div class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">Stamp Template</div>' +
            '<div class="grid grid-cols-3 gap-2">' +
              ["classic", "minimal", "field"].map(function(t) {
                var lbl = t === "classic" ? "Classic Map" : t === "minimal" ? "Minimal" : "Field Survey";
                return '<button type="button" data-gps-tpl="' + t + '" class="oneora-gps-tpl-chip ' + (gpsState.template === t ? 'is-active' : '') + '">' + lbl + '</button>';
              }).join("") +
            '</div>' +
          '</div>' +

          '<div class="space-y-1.5">' +
            '<div class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">Map Style</div>' +
            '<div class="grid grid-cols-2 gap-2">' +
              '<button type="button" data-gps-mapstyle="normal" class="oneora-gps-tpl-chip ' + (gpsState.mapStyle === "normal" ? 'is-active' : '') + '">Normal Map</button>' +
              '<button type="button" data-gps-mapstyle="satellite" class="oneora-gps-tpl-chip ' + (gpsState.mapStyle === "satellite" ? 'is-active' : '') + '">Satellite</button>' +
            '</div>' +
          '</div>' +

          '<div class="space-y-1.5">' +
            '<label for="oneoraGpsNoteInput" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">Project / Custom Note</label>' +
            '<input id="oneoraGpsNoteInput" type="text" maxlength="80" value="' + escHtml(gpsState.note) + '" placeholder="e.g. Site Survey · Plot 14" class="w-full min-h-[44px] px-3.5 rounded-2xl border border-[var(--oneora-border)] bg-[var(--oneora-bg)] text-xs font-semibold text-[#2B2236] dark:text-[#F5EEFF]"/>' +
          '</div>' +

          '<div class="grid grid-cols-3 gap-2">' +
            '<button type="button" id="oneoraGpsAddrToggle" class="oneora-gps-tpl-chip ' + (gpsState.showAddress ? 'is-active' : '') + '">Address: ' + (gpsState.showAddress ? "ON" : "OFF") + '</button>' +
            '<button type="button" id="oneoraGpsMapToggle" class="oneora-gps-tpl-chip ' + (gpsState.showMapThumb ? 'is-active' : '') + '">Map: ' + (gpsState.showMapThumb ? "ON" : "OFF") + '</button>' +
            '<button type="button" id="oneoraGpsTelToggle" class="oneora-gps-tpl-chip ' + (gpsState.showTelemetry ? 'is-active' : '') + '">Alt/Dir: ' + (gpsState.showTelemetry ? "ON" : "OFF") + '</button>' +
          '</div>' +

          '<div class="flex items-center gap-2 pt-2 border-t border-[var(--oneora-border)]">' +
            '<button type="button" id="oneoraGpsStampGalleryBtn" class="flex-1 min-h-[44px] px-3 rounded-full bg-[#E4D9FF] dark:bg-[#2F244D] text-[#3E26A0] dark:text-[#E4D9FF] text-xs font-extrabold">Stamp Gallery Photo</button>' +
            '<button type="button" id="oneoraGpsSheetDoneBtn" class="flex-1 min-h-[44px] px-3 rounded-full bg-[#5B3FD0] text-white text-xs font-extrabold">Done</button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      // Full-Screen Captured Photo Viewer (Share via window.shareFile, Save, Copy Coords)
      '<div id="oneoraGpsPhotoViewer" class="hidden fixed inset-0 z-[128] flex-col bg-black text-white">' +
        '<div class="oneora-gps-topbar flex items-center justify-between px-4 pb-3">' +
          '<button type="button" id="oneoraGpsViewerCloseBtn" aria-label="Back to camera" class="oneora-cam-min-icon">' +
            '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>' +
          '</button>' +
          '<span id="oneoraGpsViewerMeta" class="text-xs font-bold text-white/85 truncate max-w-[65%]"></span>' +
          '<button type="button" id="oneoraGpsViewerCopyBtn" class="oneora-gps-pill">Copy GPS</button>' +
        '</div>' +
        '<div class="flex-1 flex items-center justify-center p-3 overflow-hidden">' +
          '<img id="oneoraGpsViewerImg" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="GPS Stamped Photo" class="max-w-full max-h-full object-contain rounded-2xl"/>' +
        '</div>' +
        '<div class="oneora-gps-bottombar px-4 pt-3 flex items-center justify-center gap-3">' +
          '<button type="button" id="oneoraGpsViewerSaveBtn" class="flex-1 max-w-[160px] min-h-[46px] rounded-full bg-white/15 text-white text-xs font-extrabold">Save Again</button>' +
          '<button type="button" id="oneoraGpsViewerShareBtn" class="flex-1 max-w-[160px] min-h-[46px] rounded-full bg-[#5B3FD0] text-white text-xs font-extrabold shadow-lg">Share Photo</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);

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
      stopGpsCam();
      renderGpsRecentStrip();
    });

    var statusPillBtn = document.getElementById("oneoraGpsStatusPillBtn");
    if (statusPillBtn) statusPillBtn.addEventListener("click", function() {
      haptic("light");
      if (gpsState.locStatus === "gps_off" || gpsState.locStatus === "apk_update") {
        openAndroidOrGuideLocationSettings();
      } else if (gpsState.locStatus === "denied") {
        if (global.AndroidBridge && typeof global.AndroidBridge.requestLocationPermission === "function" && !gpsState._reprompted) {
          gpsState._reprompted = true;
          startGpsLocation(true);
        } else {
          openAndroidOrGuideLocationSettings();
        }
      } else {
        startGpsLocation(true);
      }
    });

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
        gpsState.mapTileUrl = "";
        gpsState.mapTileReady = false;
        if (gpsState.lat != null && gpsState.lon != null) loadMapThumbnail(gpsState.lat, gpsState.lon);
        updateGpsOverlay();
      });
    });

    var noteIn = document.getElementById("oneoraGpsNoteInput");
    if (noteIn) noteIn.addEventListener("input", function() {
      gpsState.note = noteIn.value;
      try { localStorage.setItem(GPS_NOTE_KEY, gpsState.note); } catch (e) {}
      updateGpsOverlay();
    });

    var addrBtn = document.getElementById("oneoraGpsAddrToggle");
    if (addrBtn) addrBtn.addEventListener("click", function() {
      gpsState.showAddress = !gpsState.showAddress;
      haptic("select");
      addrBtn.textContent = "Address: " + (gpsState.showAddress ? "ON" : "OFF");
      addrBtn.classList.toggle("is-active", gpsState.showAddress);
      if (gpsState.showAddress && gpsState.lat != null) reverseGeocodeCached(gpsState.lat, gpsState.lon);
      updateGpsOverlay();
    });

    var mapBtn = document.getElementById("oneoraGpsMapToggle");
    if (mapBtn) mapBtn.addEventListener("click", function() {
      gpsState.showMapThumb = !gpsState.showMapThumb;
      haptic("select");
      mapBtn.textContent = "Map: " + (gpsState.showMapThumb ? "ON" : "OFF");
      mapBtn.classList.toggle("is-active", gpsState.showMapThumb);
      if (gpsState.showMapThumb && gpsState.lat != null) loadMapThumbnail(gpsState.lat, gpsState.lon);
      updateGpsOverlay();
    });

    var telBtn = document.getElementById("oneoraGpsTelToggle");
    if (telBtn) telBtn.addEventListener("click", function() {
      gpsState.showTelemetry = !gpsState.showTelemetry;
      haptic("select");
      telBtn.textContent = "Alt/Dir: " + (gpsState.showTelemetry ? "ON" : "OFF");
      telBtn.classList.toggle("is-active", gpsState.showTelemetry);
      updateGpsOverlay();
    });

    // Viewer controls
    var vClose = document.getElementById("oneoraGpsViewerCloseBtn");
    if (vClose) vClose.addEventListener("click", closeGpsPhotoViewer);
    var vCopy = document.getElementById("oneoraGpsViewerCopyBtn");
    if (vCopy) vCopy.addEventListener("click", function() {
      var cap = gpsState.captures[gpsState.viewerIndex];
      if (cap && cap.coordsStr) copyText(cap.coordsStr, "GPS");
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

    syncGpsThumbBadge(false);
    updateGpsStatusPills();
    updateGpsOverlay();
    startGpsCameraStream();
    startGpsCompass();
    startGpsLocation();
    gpsState.clockTimer = setInterval(updateGpsOverlay, 1000);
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
              '<div class="w-32 shrink-0 rounded-2xl overflow-hidden border border-[var(--oneora-border)] bg-black/5 dark:bg-white/5">' +
                '<img src="' + cap.dataUrl + '" alt="GPS capture" class="w-full h-24 object-cover"/>' +
                '<div class="p-1.5 flex gap-1">' +
                  '<button type="button" data-gps-dl="' + idx + '" class="flex-1 min-h-[36px] rounded-lg bg-[#5B3FD0] text-white text-[10px] font-extrabold">Save</button>' +
                  '<button type="button" data-gps-share="' + idx + '" class="flex-1 min-h-[36px] rounded-lg border border-[var(--oneora-border)] text-[10px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Share</button>' +
                '</div>' +
              '</div>'
            );
          }).join("") +
        '</div>' +
      '</div>';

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

  function renderGpsCamUi() {
    var host = document.getElementById("oneoraCamToolsPanel");
    if (!host) return;
    host.innerHTML =
      '<div class="space-y-4">' +
        '<input type="file" id="oneoraGpsInlineImport" accept="image/*" class="hidden"/>' +
        '<div class="p-6 sm:p-7 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] text-center space-y-4">' +
          '<div class="w-16 h-16 mx-auto rounded-[22px] bg-[#CCF2F4] dark:bg-[#16363A] text-[#0E7490] dark:text-[#67E8F9] flex items-center justify-center shadow-sm">' +
            '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>' +
          '</div>' +
          '<div>' +
            '<h3 class="text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">GPS Map Camera</h3>' +
            '<p class="text-xs sm:text-sm text-[#5C506B] dark:text-[#C5B9DA] mt-1 max-w-md mx-auto">Full-screen camera with live Normal/Satellite mini-map, exact coordinates, address, altitude, compass &amp; burned-in GPS EXIF tags.</p>' +
          '</div>' +
          '<div class="flex flex-wrap items-center justify-center gap-2.5">' +
            '<button type="button" id="oneoraGpsOpenFullBtn" class="min-h-[48px] px-6 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-sm font-extrabold shadow-md active:scale-95 transition">Open GPS Camera</button>' +
            '<button type="button" id="oneoraGpsInlineStampBtn" class="min-h-[48px] px-5 rounded-full border border-[var(--oneora-border)] text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] active:scale-95 transition">Stamp Gallery Photo</button>' +
          '</div>' +
        '</div>' +
        '<div id="oneoraGpsCapturesStrip"></div>' +
      '</div>';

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
      startGpsLocation();
      inlineIn.click();
    });

    renderGpsRecentStrip();
    // Auto-launch full-screen GPS Map Camera immediately when entering the tool
    openGpsFullScreenCamera();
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

  function renderSub() {
    stopAll();
    if (activeSub === "gpscam") renderGpsCamUi();
    else if (activeSub === "color") renderColorUi();
    else if (activeSub === "motion") renderMotionUi();
  }

  function render(sub) {
    var root = document.getElementById("oneoraCamToolsRoot");
    if (!root) return;
    if (sub && SUB_IDS.indexOf(sub) >= 0) activeSub = sub;

    var tabs = [
      { id: "gpscam", label: tr("camTabGps", "GPS Map Camera") },
      { id: "color", label: tr("camTabColor", "Color Detector") },
      { id: "motion", label: tr("camTabMotion", "Motion Cam") }
    ];

    root.innerHTML =
      '<div class="space-y-4 pb-6">' +
        '<div role="tablist" class="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">' +
          tabs.map(function(t) {
            var active = activeSub === t.id;
            return '<button type="button" role="tab" aria-selected="' + (active ? "true" : "false") + '" data-camtool-tab="' + t.id + '" class="min-h-[44px] px-4 rounded-2xl text-xs sm:text-sm font-extrabold whitespace-nowrap border transition ' +
              (active ? 'bg-[#5B3FD0] text-white border-[#5B3FD0] shadow-sm' : 'bg-[var(--oneora-surface)] text-[#2B2236] dark:text-[#F5EEFF] border-[var(--oneora-border)]') +
              '">' + escHtml(t.label) + '</button>';
          }).join("") +
        '</div>' +
        '<div id="oneoraCamToolsPanel"></div>' +
      '</div>';

    root.querySelectorAll("[data-camtool-tab]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var next = btn.getAttribute("data-camtool-tab");
        if (next && next !== activeSub) {
          haptic(8);
          render(next);
        }
      });
    });

    renderSub();
    mounted = true;
  }

  document.addEventListener("oneora:sectionchange", function(ev) {
    var sec = ev && ev.detail ? ev.detail.sectionId : "";
    if (sec !== "oneoraCamToolsTool") stopAll();
  });

  document.addEventListener("oneora:langchange", function() {
    if (mounted) {
      var sec = document.getElementById("oneoraCamToolsTool");
      if (sec && !sec.classList.contains("hidden")) render(activeSub);
    }
  });

  document.addEventListener("keydown", function(ev) {
    if (!ev || ev.key !== "Escape" || !gpsState.fullOpen) return;
    ev.preventDefault();
    if (gpsState.viewerIndex >= 0) {
      closeGpsPhotoViewer();
    } else if (gpsState.sheetOpen) {
      closeGpsCustomizeSheet();
    } else {
      stopGpsCam();
      renderGpsRecentStrip();
    }
  });

  document.addEventListener("visibilitychange", function() {
    if (!gpsState.fullOpen) return;
    if (document.hidden) {
      if (gpsState.torchOn && global.OneoraNative && typeof global.OneoraNative.setTorch === "function") {
        try { global.OneoraNative.setTorch(false); } catch (e) {}
      }
      gpsState.torchOn = false;
      stopStream(gpsState.stream);
      gpsState.stream = null;
      gpsState.track = null;
      try {
        if (global.AndroidBridge && typeof global.AndroidBridge.stopNativeLocationUpdates === "function") {
          global.AndroidBridge.stopNativeLocationUpdates();
        }
      } catch (e) {}
    } else {
      if (!gpsState.stream) startGpsCameraStream();
      gpsState._reprompted = false;
      startGpsLocation(false);
    }
  });

  global.addEventListener("pagehide", stopAll);

  global.OneoraCamTools = {
    render: render,
    stopAll: stopAll,
    openGpsCamera: openGpsFullScreenCamera,
    injectGpsExifIntoJpeg: injectGpsExifIntoJpeg
  };
})(window);
