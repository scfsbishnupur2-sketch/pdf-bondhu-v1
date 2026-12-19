(function(global) {
  "use strict";

  var SOUND_CAL_KEY = "oneora_sound_cal_v1";
  var METAL_THRESH_KEY = "oneora_metal_thresh_v1";
  var LIGHT_CAL_KEY = "oneora_light_cal_v1";

  var SUB_IDS = ["compass", "metal", "sound", "light", "flashlight", "magnifier", "mirror"];
  var activeSub = "hub";
  var mounted = false;

  // =========================================================================
  // SHARED HELPERS (ES2017, Android WebView Safe)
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

  function isDarkMode() {
    try {
      return document.documentElement.classList.contains("dark");
    } catch (e) {
      return false;
    }
  }

  function prefersReducedMotion() {
    try {
      return Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) {
      return false;
    }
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

  function loadNum(key, fallback, minVal, maxVal) {
    try {
      var v = parseFloat(localStorage.getItem(key));
      if (isFinite(v)) {
        if (typeof minVal === "number" && v < minVal) return minVal;
        if (typeof maxVal === "number" && v > maxVal) return maxVal;
        return v;
      }
    } catch (e) {}
    return fallback;
  }

  function saveNum(key, val) {
    try {
      localStorage.setItem(key, String(val));
    } catch (e) {}
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function formatTimestamp() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " +
      pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds());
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

  function saveCanvasPng(canvas, prefix) {
    if (!canvas) return;
    try {
      var dataUrl = canvas.toDataURL("image/png");
      var base64 = dataUrl.split(",")[1] || "";
      var stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
      var filename = "ONEORA_" + prefix + "_" + stamp + ".png";

      if (global.OneoraNative && typeof global.OneoraNative.saveToGallery === "function") {
        var savedNative = global.OneoraNative.saveToGallery(base64, filename, "image/png");
        if (savedNative) {
          haptic(14);
          showToast(tr("sensorSavedTitle", "Screenshot saved"), filename, "success");
          return;
        }
      }

      var a = document.createElement("a");
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      haptic(14);
      showToast(tr("sensorSavedTitle", "Screenshot saved"), filename, "success");
    } catch (e) {
      showToast(tr("sensorSaveError", "Could not save screenshot"), String(e && e.message || e), "error");
    }
  }

  function renderInstrumentReportCanvas(opts) {
    var w = 1080;
    var h = 1320;
    var canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext("2d");
    var dark = isDarkMode();

    ctx.fillStyle = dark ? "#141022" : "#F8F5FF";
    ctx.fillRect(0, 0, w, h);

    // Header band
    var grad = ctx.createLinearGradient(0, 0, w, 190);
    grad.addColorStop(0, opts.accentStart || "#5B3FD0");
    grad.addColorStop(1, opts.accentEnd || "#0891B2");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, 190);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 44px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("ONEORA · " + (opts.title || "Smart Sensor"), 56, 86);
    ctx.font = "600 24px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.fillText((opts.subtitle || "") + "  ·  " + formatTimestamp(), 56, 138);

    // Primary readout card
    ctx.fillStyle = dark ? "#1E1930" : "#FFFFFF";
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(56, 232, w - 112, 260, 32);
    } else {
      ctx.rect(56, 232, w - 112, 260);
    }
    ctx.fill();
    ctx.strokeStyle = dark ? "rgba(255,255,255,0.10)" : "rgba(43,34,54,0.08)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = dark ? "#F5EEFF" : "#2B2236";
    ctx.font = "800 108px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(opts.primaryValue || "—", 96, 372);

    ctx.fillStyle = dark ? "#C5B9DA" : "#5C506B";
    ctx.font = "700 32px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(opts.primaryMeta || "", 96, 442);

    // Optional live graph canvas snapshot
    var nextY = 532;
    if (opts.graphCanvas && opts.graphCanvas.width > 0 && opts.graphCanvas.height > 0) {
      ctx.fillStyle = dark ? "#1E1930" : "#FFFFFF";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(56, nextY, w - 112, 320, 28);
      else ctx.rect(56, nextY, w - 112, 320);
      ctx.fill();
      ctx.drawImage(opts.graphCanvas, 80, nextY + 24, w - 160, 272);
      nextY += 356;
    }

    // Key-value metric grid
    var rows = opts.metrics || [];
    var colW = (w - 112 - 24) / 2;
    for (var i = 0; i < rows.length; i++) {
      var col = i % 2;
      var row = Math.floor(i / 2);
      var bx = 56 + col * (colW + 24);
      var by = nextY + row * 136;
      if (by + 116 > h - 80) break;
      ctx.fillStyle = dark ? "#1E1930" : "#FFFFFF";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, colW, 114, 22);
      else ctx.rect(bx, by, colW, 114);
      ctx.fill();
      ctx.fillStyle = dark ? "#C5B9DA" : "#5C506B";
      ctx.font = "700 22px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(rows[i].label || "", bx + 28, by + 44);
      ctx.fillStyle = dark ? "#F5EEFF" : "#2B2236";
      ctx.font = "800 34px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(rows[i].value || "—", bx + 28, by + 90);
    }

    // Footer disclaimer
    ctx.fillStyle = dark ? "#A5ADC2" : "#5C506B";
    ctx.font = "600 22px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(opts.footer || "Generated offline with ONEORA Smart Lab", 56, h - 42);

    return canvas;
  }

  // Helper to build SVG arc path for gauges
  function polarToCartesian(cx, cy, r, angleDeg) {
    var rad = (angleDeg - 90) * Math.PI / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function describeArc(cx, cy, r, startAngle, endAngle) {
    var start = polarToCartesian(cx, cy, r, endAngle);
    var end = polarToCartesian(cx, cy, r, startAngle);
    var largeArcFlag = (endAngle - startAngle) <= 180 ? "0" : "1";
    return "M " + start.x.toFixed(2) + " " + start.y.toFixed(2) +
      " A " + r + " " + r + " 0 " + largeArcFlag + " 0 " + end.x.toFixed(2) + " " + end.y.toFixed(2);
  }

  // =========================================================================
  // 1. COMPASS STATE & LOGIC
  // =========================================================================
  var compassState = {
    active: false,
    source: "none", // native | web | none
    heading: 0,
    displayHeading: 0,
    tiltX: 0, // gamma (-90..90)
    tiltY: 0, // beta (-180..180)
    lockedHeading: null,
    unsupported: false,
    permissionNeeded: false,
    handler: null,
    absHandler: null,
    nativeTimer: null,
    detectTimer: null,
    lastAlignedHaptic: 0
  };

  function headingToCardinal(deg) {
    var dirs = [
      { code: "N", name: tr("dirNorth", "North") },
      { code: "NE", name: tr("dirNE", "North-East") },
      { code: "E", name: tr("dirEast", "East") },
      { code: "SE", name: tr("dirSE", "South-East") },
      { code: "S", name: tr("dirSouth", "South") },
      { code: "SW", name: tr("dirSW", "South-West") },
      { code: "W", name: tr("dirWest", "West") },
      { code: "NW", name: tr("dirNW", "North-West") }
    ];
    var norm = ((deg % 360) + 360) % 360;
    var idx = Math.round(norm / 45) % 8;
    return dirs[idx];
  }

  function shortestAngleDelta(fromDeg, toDeg) {
    var diff = ((toDeg - fromDeg + 540) % 360) - 180;
    return diff;
  }

  function stopCompass() {
    compassState.active = false;
    if (compassState.handler) {
      global.removeEventListener("deviceorientation", compassState.handler, true);
      compassState.handler = null;
    }
    if (compassState.absHandler) {
      global.removeEventListener("deviceorientationabsolute", compassState.absHandler, true);
      compassState.absHandler = null;
    }
    if (compassState.nativeTimer) {
      clearInterval(compassState.nativeTimer);
      compassState.nativeTimer = null;
    }
    if (compassState.detectTimer) {
      clearTimeout(compassState.detectTimer);
      compassState.detectTimer = null;
    }
  }

  function updateCompassDisplay() {
    var deg = Math.round(((compassState.heading % 360) + 360) % 360) % 360;
    var card = headingToCardinal(deg);
    var dial = document.getElementById("oneoraCompassDialG");
    if (dial) {
      var delta = shortestAngleDelta(compassState.displayHeading, compassState.heading);
      compassState.displayHeading += delta * (prefersReducedMotion() ? 1 : 0.32);
      dial.setAttribute("transform", "rotate(" + (-compassState.displayHeading).toFixed(2) + " 150 150)");
    }

    var lockMarker = document.getElementById("oneoraCompassLockMarker");
    if (lockMarker) {
      if (compassState.lockedHeading !== null) {
        lockMarker.style.display = "block";
        lockMarker.setAttribute("transform", "rotate(" + compassState.lockedHeading.toFixed(1) + " 150 150)");
      } else {
        lockMarker.style.display = "none";
      }
    }

    var bubble = document.getElementById("oneoraCompassTiltDot");
    if (bubble) {
      var bx = clamp(compassState.tiltX / 45, -1, 1) * 18;
      var by = clamp(compassState.tiltY / 45, -1, 1) * 18;
      bubble.setAttribute("cx", (150 + bx).toFixed(1));
      bubble.setAttribute("cy", (150 + by).toFixed(1));
    }

    var degEl = document.getElementById("oneoraCompassDegVal");
    var cardEl = document.getElementById("oneoraCompassCardVal");
    var tiltEl = document.getElementById("oneoraCompassTiltVal");
    var lockInfo = document.getElementById("oneoraCompassLockInfo");
    var srcEl = document.getElementById("oneoraCompassSource");

    if (degEl) degEl.textContent = deg + "°";
    if (cardEl) cardEl.textContent = card.code + " · " + card.name;
    if (tiltEl) {
      var flat = Math.abs(compassState.tiltX) <= 5 && Math.abs(compassState.tiltY) <= 5;
      tiltEl.textContent = "X " + Math.round(compassState.tiltX) + "° · Y " + Math.round(compassState.tiltY) + "°" + (flat ? " · Level" : "");
    }
    if (srcEl) {
      srcEl.textContent = compassState.source === "native"
        ? tr("sensorSrcNative", "Native Sensor")
        : compassState.source === "web"
          ? tr("sensorSrcWeb", "Device Orientation")
          : tr("sensorSrcWaiting", "Waiting for sensor");
    }
    if (lockInfo) {
      if (compassState.lockedHeading !== null) {
        var diff = Math.round(shortestAngleDelta(deg, compassState.lockedHeading));
        var aligned = Math.abs(diff) <= 2;
        lockInfo.textContent = tr("compassLockedTo", "Locked") + ": " + Math.round(compassState.lockedHeading) + "° (" + (diff > 0 ? "+" + diff : diff) + "°)";
        if (aligned && Date.now() - compassState.lastAlignedHaptic > 1200) {
          compassState.lastAlignedHaptic = Date.now();
          haptic(12);
        }
      } else {
        lockInfo.textContent = tr("compassLockHint", "Tap Lock to hold a target bearing");
      }
    }
  }

  function startCompassSensors(userInitiated) {
    stopCompass();
    compassState.unsupported = false;
    compassState.permissionNeeded = false;
    compassState.source = "none";

    // 1. Native bridge check
    if (global.OneoraNative && typeof global.OneoraNative.hasNativeSensor === "function" && global.OneoraNative.hasNativeSensor("compass")) {
      compassState.active = true;
      compassState.source = "native";
      compassState.nativeTimer = setInterval(function() {
        var r = global.OneoraNative.getSensorReading("compass");
        if (r != null) {
          if (typeof r === "number") {
            compassState.heading = ((r % 360) + 360) % 360;
          } else if (typeof r === "object") {
            if (isFinite(Number(r.heading))) compassState.heading = ((Number(r.heading) % 360) + 360) % 360;
            if (isFinite(Number(r.tiltX))) compassState.tiltX = Number(r.tiltX);
            if (isFinite(Number(r.tiltY))) compassState.tiltY = Number(r.tiltY);
          }
          updateCompassDisplay();
        }
      }, 90);
      return;
    }

    // 2. Web DeviceOrientation API
    if (!("DeviceOrientationEvent" in global)) {
      compassState.unsupported = true;
      renderCompassNotice();
      return;
    }

    if (typeof global.DeviceOrientationEvent.requestPermission === "function" && !userInitiated) {
      compassState.permissionNeeded = true;
      renderCompassNotice();
      return;
    }

    function attachListeners() {
      var receivedAny = false;
      var hasAbs = false;

      compassState.absHandler = function(ev) {
        if (ev && typeof ev.alpha === "number" && isFinite(ev.alpha)) {
          hasAbs = true;
          receivedAny = true;
          compassState.active = true;
          compassState.source = "web";
          compassState.heading = (360 - ev.alpha) % 360;
          if (typeof ev.gamma === "number") compassState.tiltX = ev.gamma;
          if (typeof ev.beta === "number") compassState.tiltY = ev.beta;
          compassState.unsupported = false;
          renderCompassNotice();
          updateCompassDisplay();
        }
      };

      compassState.handler = function(ev) {
        if (hasAbs) {
          if (ev && typeof ev.gamma === "number") compassState.tiltX = ev.gamma;
          if (ev && typeof ev.beta === "number") compassState.tiltY = ev.beta;
          return;
        }
        var h = null;
        if (ev && typeof ev.webkitCompassHeading === "number" && isFinite(ev.webkitCompassHeading)) {
          h = ev.webkitCompassHeading;
        } else if (ev && typeof ev.alpha === "number" && isFinite(ev.alpha)) {
          h = (360 - ev.alpha) % 360;
        }
        if (h !== null) {
          receivedAny = true;
          compassState.active = true;
          compassState.source = "web";
          compassState.heading = ((h % 360) + 360) % 360;
          if (typeof ev.gamma === "number") compassState.tiltX = ev.gamma;
          if (typeof ev.beta === "number") compassState.tiltY = ev.beta;
          compassState.unsupported = false;
          renderCompassNotice();
          updateCompassDisplay();
        }
      };

      global.addEventListener("deviceorientationabsolute", compassState.absHandler, true);
      global.addEventListener("deviceorientation", compassState.handler, true);

      compassState.detectTimer = setTimeout(function() {
        if (!receivedAny && activeSub === "compass") {
          compassState.unsupported = true;
          renderCompassNotice();
        }
      }, 2200);
    }

    if (typeof global.DeviceOrientationEvent.requestPermission === "function") {
      global.DeviceOrientationEvent.requestPermission().then(function(state) {
        if (state === "granted") {
          compassState.permissionNeeded = false;
          renderCompassNotice();
          attachListeners();
        } else {
          compassState.unsupported = true;
          showToast(tr("sensorPermDenied", "Permission denied"), tr("compassPermMsg", "Allow motion & orientation sensor access in browser settings."), "warning");
          renderCompassNotice();
        }
      }).catch(function() {
        compassState.unsupported = true;
        renderCompassNotice();
      });
    } else {
      attachListeners();
    }
  }

  function renderCompassNotice() {
    var box = document.getElementById("oneoraCompassNotice");
    if (!box) return;
    if (compassState.permissionNeeded) {
      box.innerHTML =
        '<div class="p-3.5 rounded-2xl bg-[#FFF3CD] dark:bg-[#3A2E14] border border-[#D97706]/30 flex flex-wrap items-center justify-between gap-3">' +
          '<p class="text-xs font-semibold text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("compassTapEnable", "Tap below to grant orientation sensor permission for the live compass.")) + '</p>' +
          '<button type="button" id="oneoraCompassPermBtn" class="min-h-[44px] px-4 rounded-xl bg-[#5B3FD0] text-white text-xs font-extrabold whitespace-nowrap">' + escHtml(tr("sensorEnableBtn", "Enable Sensor")) + '</button>' +
        '</div>';
      var btn = document.getElementById("oneoraCompassPermBtn");
      if (btn) btn.addEventListener("click", function() { startCompassSensors(true); });
      return;
    }
    if (compassState.unsupported) {
      box.innerHTML =
        '<div class="p-3.5 rounded-2xl bg-[#FFE4E6] dark:bg-[#3B1822] border border-[#E11D48]/30 text-xs text-[#2B2236] dark:text-[#F5EEFF] leading-relaxed">' +
          '<strong>' + escHtml(tr("sensorUnsupportedTitle", "Compass sensor unavailable")) + ':</strong> ' +
          escHtml(tr("compassUnsupportedDesc", "This device or browser does not report magnetic heading (common on desktops or phones without a magnetometer). Try on a mobile device with compass hardware and move it in a figure-8 to calibrate.")) +
        '</div>';
      return;
    }
    box.innerHTML = "";
  }

  function buildCompassSvg() {
    var ticks = [];
    for (var deg = 0; deg < 360; deg += 5) {
      var isMajor = deg % 30 === 0;
      var isMid = deg % 15 === 0;
      var r1 = isMajor ? 102 : isMid ? 109 : 114;
      var r2 = 122;
      var p1 = polarToCartesian(150, 150, r1, deg);
      var p2 = polarToCartesian(150, 150, r2, deg);
      ticks.push(
        '<line x1="' + p1.x.toFixed(1) + '" y1="' + p1.y.toFixed(1) + '" x2="' + p2.x.toFixed(1) + '" y2="' + p2.y.toFixed(1) + '" ' +
        'stroke="' + (deg === 0 ? "#E11D48" : isMajor ? "currentColor" : "currentColor") + '" ' +
        'stroke-opacity="' + (deg === 0 ? "1" : isMajor ? "0.75" : "0.28") + '" ' +
        'stroke-width="' + (deg === 0 ? "3" : isMajor ? "2" : "1.2") + '" stroke-linecap="round"/>'
      );
      if (deg % 30 === 0 && deg % 90 !== 0) {
        var pt = polarToCartesian(150, 150, 88, deg);
        ticks.push(
          '<text x="' + pt.x.toFixed(1) + '" y="' + (pt.y + 4).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="700" fill="currentColor" opacity="0.6">' + deg + '</text>'
        );
      }
    }
    var cardinals = [
      { deg: 0, label: "N", color: "#E11D48", size: 17 },
      { deg: 90, label: "E", color: "currentColor", size: 15 },
      { deg: 180, label: "S", color: "currentColor", size: 15 },
      { deg: 270, label: "W", color: "currentColor", size: 15 }
    ];
    for (var c = 0; c < cardinals.length; c++) {
      var cp = polarToCartesian(150, 150, 82, cardinals[c].deg);
      ticks.push(
        '<text x="' + cp.x.toFixed(1) + '" y="' + (cp.y + 6).toFixed(1) + '" text-anchor="middle" font-size="' + cardinals[c].size + '" font-weight="800" fill="' + cardinals[c].color + '">' + cardinals[c].label + '</text>'
      );
    }

    return (
      '<svg viewBox="0 0 300 300" class="w-full max-w-[290px] h-auto mx-auto text-[#2B2236] dark:text-[#F5EEFF] select-none" role="img" aria-label="Compass Dial">' +
        '<defs>' +
          '<radialGradient id="oneoraCompassFace" cx="50%" cy="45%" r="55%">' +
            '<stop offset="0%" stop-color="currentColor" stop-opacity="0.03"/>' +
            '<stop offset="100%" stop-color="currentColor" stop-opacity="0.09"/>' +
          '</radialGradient>' +
        '</defs>' +
        '<circle cx="150" cy="150" r="136" fill="url(#oneoraCompassFace)" stroke="currentColor" stroke-opacity="0.14" stroke-width="2"/>' +
        '<circle cx="150" cy="150" r="126" fill="none" stroke="currentColor" stroke-opacity="0.1" stroke-width="1"/>' +
        // Fixed top lubber marker
        '<polygon points="150,8 142,24 158,24" fill="#5B3FD0"/>' +
        // Rotating rose
        '<g id="oneoraCompassDialG">' +
          ticks.join("") +
          // North/South compass needle inside rose
          '<polygon points="150,52 141,150 159,150" fill="#E11D48" opacity="0.88"/>' +
          '<polygon points="150,248 141,150 159,150" fill="currentColor" opacity="0.22"/>' +
          // Locked target bearing marker
          '<g id="oneoraCompassLockMarker" style="display:none">' +
            '<polygon points="150,28 143,43 157,43" fill="#D97706"/>' +
            '<circle cx="150" cy="36" r="2.5" fill="#FFFFFF"/>' +
          '</g>' +
        '</g>' +
        // Center tilt bullseye
        '<circle cx="150" cy="150" r="26" fill="var(--oneora-surface, #ffffff)" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.5"/>' +
        '<circle cx="150" cy="150" r="8" fill="none" stroke="#5B3FD0" stroke-opacity="0.5" stroke-width="1.2" stroke-dasharray="2 2"/>' +
        '<circle id="oneoraCompassTiltDot" cx="150" cy="150" r="5.5" fill="#0891B2"/>' +
      '</svg>'
    );
  }

  function renderCompassUi() {
    var host = document.getElementById("oneoraSensorsPanel");
    if (!host) return;
    host.innerHTML =
      '<div class="space-y-4">' +
        '<div id="oneoraCompassNotice"></div>' +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">' +
          '<div class="p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] flex flex-col items-center justify-center">' +
            buildCompassSvg() +
          '</div>' +
          '<div class="p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4">' +
            '<div class="flex items-center justify-between gap-2 text-xs font-semibold text-[#5C506B] dark:text-[#C5B9DA]">' +
              '<span>' + escHtml(tr("sensorCompassTitle", "Magnetic Compass")) + '</span>' +
              '<span id="oneoraCompassSource">—</span>' +
            '</div>' +
            '<div>' +
              '<div id="oneoraCompassDegVal" class="text-5xl font-extrabold tracking-tight tabular-nums text-[#2B2236] dark:text-[#F5EEFF]">0°</div>' +
              '<div id="oneoraCompassCardVal" class="text-base font-bold text-[#5B3FD0] dark:text-[#CBBBFF] mt-1">N · North</div>' +
            '</div>' +
            '<div class="pt-3 border-t border-[var(--oneora-border)] space-y-2 text-xs">' +
              '<div class="flex items-center justify-between gap-2">' +
                '<span class="text-[#5C506B] dark:text-[#C5B9DA] font-semibold">' + escHtml(tr("compassTiltLabel", "Device Tilt")) + '</span>' +
                '<span id="oneoraCompassTiltVal" class="font-bold tabular-nums text-[#2B2236] dark:text-[#F5EEFF]">X 0° · Y 0°</span>' +
              '</div>' +
              '<div class="flex items-center justify-between gap-2">' +
                '<span class="text-[#5C506B] dark:text-[#C5B9DA] font-semibold">' + escHtml(tr("compassBearingLabel", "Target Bearing")) + '</span>' +
                '<span id="oneoraCompassLockInfo" class="font-bold tabular-nums text-[#D97706] dark:text-[#FBBF24]">' + escHtml(tr("compassLockHint", "Tap Lock to hold a target bearing")) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="flex flex-wrap gap-2 pt-2">' +
              '<button type="button" id="oneoraCompassLockBtn" class="flex-1 min-h-[44px] px-4 rounded-2xl bg-[#5B3FD0] text-white text-xs font-extrabold whitespace-nowrap">' +
                escHtml(compassState.lockedHeading !== null ? tr("compassUnlockBtn", "Unlock Bearing") : tr("compassLockBtn", "Lock Bearing")) +
              '</button>' +
              '<button type="button" id="oneoraCompassShotBtn" class="min-h-[44px] px-4 rounded-2xl bg-[var(--oneora-surface-2,rgba(91,63,208,0.08))] border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] whitespace-nowrap">' +
                escHtml(tr("sensorSaveShotBtn", "Save Screenshot")) +
              '</button>' +
            '</div>' +
            '<p class="text-[11px] leading-relaxed text-[#5C506B] dark:text-[#C5B9DA]">' +
              escHtml(tr("compassTip", "Tip: Keep the device flat and away from magnets or metal tables. Move in a figure-8 motion to calibrate.")) +
            '</p>' +
          '</div>' +
        '</div>' +
      '</div>';

    var lockBtn = document.getElementById("oneoraCompassLockBtn");
    if (lockBtn) {
      lockBtn.addEventListener("click", function() {
        haptic(12);
        if (compassState.lockedHeading !== null) {
          compassState.lockedHeading = null;
          lockBtn.textContent = tr("compassLockBtn", "Lock Bearing");
        } else {
          compassState.lockedHeading = Math.round(((compassState.heading % 360) + 360) % 360) % 360;
          lockBtn.textContent = tr("compassUnlockBtn", "Unlock Bearing");
        }
        updateCompassDisplay();
      });
    }

    var shotBtn = document.getElementById("oneoraCompassShotBtn");
    if (shotBtn) {
      shotBtn.addEventListener("click", function() {
        var deg = Math.round(((compassState.heading % 360) + 360) % 360) % 360;
        var card = headingToCardinal(deg);
        var c = renderInstrumentReportCanvas({
          title: tr("sensorCompassTitle", "Compass"),
          subtitle: tr("sensorCompassSub", "Magnetic Heading & Tilt"),
          accentStart: "#4F46E5",
          accentEnd: "#0891B2",
          primaryValue: deg + "° " + card.code,
          primaryMeta: card.name + (compassState.lockedHeading !== null ? "  ·  Locked: " + compassState.lockedHeading + "°" : ""),
          metrics: [
            { label: "Heading", value: deg + "° (" + card.code + ")" },
            { label: "Tilt (X / Y)", value: Math.round(compassState.tiltX) + "° / " + Math.round(compassState.tiltY) + "°" },
            { label: "Target Lock", value: compassState.lockedHeading !== null ? compassState.lockedHeading + "°" : "Unlocked" },
            { label: "Source", value: compassState.source === "native" ? "Native Bridge" : compassState.source === "web" ? "Web Sensor" : "Unavailable" }
          ]
        });
        saveCanvasPng(c, "Compass");
      });
    }

    startCompassSensors(false);
    updateCompassDisplay();
  }

  // =========================================================================
  // 2. METAL DETECTOR STATE & LOGIC
  // =========================================================================
  var metalState = {
    active: false,
    source: "none",
    unsupported: false,
    errorMsg: "",
    x: 0,
    y: 0,
    z: 0,
    total: 0,
    baseline: 0,
    peak: 0,
    threshold: loadNum(METAL_THRESH_KEY, 85, 50, 180),
    beepOn: true,
    vibOn: true,
    history: [],
    sensorObj: null,
    nativeTimer: null,
    audioCtx: null,
    lastAlertAt: 0
  };

  function stopMetalDetector() {
    metalState.active = false;
    if (metalState.sensorObj) {
      try { metalState.sensorObj.stop(); } catch (e) {}
      metalState.sensorObj = null;
    }
    if (metalState.nativeTimer) {
      clearInterval(metalState.nativeTimer);
      metalState.nativeTimer = null;
    }
    if (metalState.audioCtx) {
      try { metalState.audioCtx.close(); } catch (e) {}
      metalState.audioCtx = null;
    }
  }

  function playMetalBeep(intensity) {
    if (!metalState.beepOn) return;
    try {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      if (!metalState.audioCtx) metalState.audioCtx = new AC();
      if (metalState.audioCtx.state === "suspended") {
        metalState.audioCtx.resume().catch(function() {});
      }
      var osc = metalState.audioCtx.createOscillator();
      var gain = metalState.audioCtx.createGain();
      var freq = 520 + clamp(intensity, 0, 1) * 880;
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, metalState.audioCtx.currentTime);
      gain.gain.setValueAtTime(0.001, metalState.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.14, metalState.audioCtx.currentTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, metalState.audioCtx.currentTime + 0.09);
      osc.connect(gain);
      gain.connect(metalState.audioCtx.destination);
      osc.start();
      osc.stop(metalState.audioCtx.currentTime + 0.1);
    } catch (e) {}
  }

  function drawMetalGraph() {
    var canvas = document.getElementById("oneoraMetalCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var w = canvas.width;
    var h = canvas.height;
    var dark = isDarkMode();

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = dark ? "#161224" : "#F8F6FC";
    ctx.fillRect(0, 0, w, h);

    // Grid lines
    ctx.strokeStyle = dark ? "rgba(255,255,255,0.08)" : "rgba(43,34,54,0.08)";
    ctx.lineWidth = 1;
    var maxScale = 200;
    for (var g = 50; g <= 150; g += 50) {
      var gy = h - (g / maxScale) * h;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    // Threshold line
    var ty = h - (clamp(metalState.threshold, 0, maxScale) / maxScale) * h;
    ctx.save();
    ctx.strokeStyle = "#E11D48";
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, ty);
    ctx.lineTo(w, ty);
    ctx.stroke();
    ctx.restore();

    // Waveform
    var arr = metalState.history;
    if (arr.length < 2) return;
    ctx.beginPath();
    var step = w / 119;
    for (var i = 0; i < arr.length; i++) {
      var px = i * step;
      var py = h - (clamp(arr[i], 0, maxScale) / maxScale) * (h - 8) - 4;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = metalState.total >= metalState.threshold ? "#E11D48" : "#0891B2";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  function updateMetalDisplay() {
    var val = Math.max(0, metalState.total - metalState.baseline);
    if (val > metalState.peak) metalState.peak = val;
    metalState.history.push(val);
    if (metalState.history.length > 120) metalState.history.shift();

    var valEl = document.getElementById("oneoraMetalVal");
    var statusEl = document.getElementById("oneoraMetalStatus");
    var xyzEl = document.getElementById("oneoraMetalXyz");
    var peakEl = document.getElementById("oneoraMetalPeak");
    var barEl = document.getElementById("oneoraMetalBar");
    var arcEl = document.getElementById("oneoraMetalGaugeArc");
    var needleEl = document.getElementById("oneoraMetalNeedle");

    var detected = val >= metalState.threshold;
    var elevated = val >= metalState.threshold * 0.72;
    var pct = clamp(val / 200, 0, 1);

    if (valEl) valEl.textContent = val.toFixed(1) + " µT";
    if (xyzEl) xyzEl.textContent = "X " + metalState.x.toFixed(1) + " · Y " + metalState.y.toFixed(1) + " · Z " + metalState.z.toFixed(1) + " µT";
    if (peakEl) peakEl.textContent = metalState.peak.toFixed(1) + " µT";
    if (barEl) {
      barEl.style.width = (pct * 100).toFixed(1) + "%";
      barEl.style.background = detected ? "#E11D48" : elevated ? "#D97706" : "#059669";
    }
    if (statusEl) {
      statusEl.textContent = detected
        ? tr("metalStatusDetected", "Metal / Strong Field Detected")
        : elevated
          ? tr("metalStatusNear", "Elevated Magnetic Field")
          : tr("metalStatusNormal", "Normal Earth Field (~25–65 µT)");
      statusEl.style.color = detected ? "#E11D48" : elevated ? "#D97706" : "#059669";
    }

    var sweepAngle = -120 + pct * 240;
    if (arcEl) {
      arcEl.setAttribute("d", describeArc(130, 130, 96, -120, Math.max(-119.5, sweepAngle)));
      arcEl.setAttribute("stroke", detected ? "#E11D48" : elevated ? "#D97706" : "#059669");
    }
    if (needleEl) {
      needleEl.setAttribute("transform", "rotate(" + sweepAngle.toFixed(1) + " 130 130)");
    }

    drawMetalGraph();

    if (detected && metalState.active) {
      var intensity = clamp((val - metalState.threshold) / 90, 0, 1);
      var interval = 520 - intensity * 380;
      if (Date.now() - metalState.lastAlertAt >= interval) {
        metalState.lastAlertAt = Date.now();
        playMetalBeep(intensity);
        if (metalState.vibOn) haptic(22);
      }
    }
  }

  function startMetalSensors() {
    stopMetalDetector();
    metalState.unsupported = false;
    metalState.errorMsg = "";
    metalState.source = "none";

    // 1. Native bridge magnetometer
    if (global.OneoraNative && typeof global.OneoraNative.hasNativeSensor === "function" && global.OneoraNative.hasNativeSensor("magnetometer")) {
      metalState.active = true;
      metalState.source = "native";
      metalState.nativeTimer = setInterval(function() {
        var r = global.OneoraNative.getSensorReading("magnetometer");
        if (r != null) {
          if (typeof r === "number") {
            metalState.total = Math.abs(r);
          } else if (typeof r === "object") {
            metalState.x = Number(r.x) || 0;
            metalState.y = Number(r.y) || 0;
            metalState.z = Number(r.z) || 0;
            metalState.total = isFinite(Number(r.total))
              ? Number(r.total)
              : Math.sqrt(metalState.x * metalState.x + metalState.y * metalState.y + metalState.z * metalState.z);
          }
          updateMetalDisplay();
        }
      }, 100);
      renderMetalNotice();
      return;
    }

    // 2. Web Generic Sensor Magnetometer
    if (typeof global.Magnetometer === "function") {
      try {
        var mag = new global.Magnetometer({ frequency: 12 });
        mag.addEventListener("reading", function() {
          metalState.active = true;
          metalState.source = "web";
          metalState.x = Number(mag.x) || 0;
          metalState.y = Number(mag.y) || 0;
          metalState.z = Number(mag.z) || 0;
          metalState.total = Math.sqrt(metalState.x * metalState.x + metalState.y * metalState.y + metalState.z * metalState.z);
          updateMetalDisplay();
        });
        mag.addEventListener("error", function(ev) {
          metalState.active = false;
          metalState.unsupported = true;
          var errName = ev && ev.error ? ev.error.name : "";
          metalState.errorMsg = errName === "NotAllowedError"
            ? tr("metalPermDenied", "Magnetometer permission was denied by the browser.")
            : tr("metalUnsupportedDesc", "This browser or device does not expose a live magnetometer sensor. Ferromagnetic metal detection requires a magnetometer via ONEORA Android bridge or a supported mobile browser.");
          renderMetalNotice();
        });
        mag.start();
        metalState.sensorObj = mag;
        renderMetalNotice();
        return;
      } catch (e) {
        metalState.unsupported = true;
        metalState.errorMsg = tr("metalUnsupportedDesc", "This browser or device does not expose a live magnetometer sensor. Ferromagnetic metal detection requires a magnetometer via ONEORA Android bridge or a supported mobile browser.");
        renderMetalNotice();
        return;
      }
    }

    // 3. Unsupported
    metalState.unsupported = true;
    metalState.errorMsg = tr("metalUnsupportedDesc", "This browser or device does not expose a live magnetometer sensor. Ferromagnetic metal detection requires a magnetometer via ONEORA Android bridge or a supported mobile browser.");
    renderMetalNotice();
  }

  function renderMetalNotice() {
    var box = document.getElementById("oneoraMetalNotice");
    if (!box) return;
    if (metalState.unsupported) {
      box.innerHTML =
        '<div class="p-3.5 rounded-2xl bg-[#FFE4E6] dark:bg-[#3B1822] border border-[#E11D48]/30 text-xs text-[#2B2236] dark:text-[#F5EEFF] leading-relaxed">' +
          '<strong>' + escHtml(tr("metalUnsupportedTitle", "Magnetometer unavailable")) + ':</strong> ' +
          escHtml(metalState.errorMsg) +
        '</div>';
    } else {
      box.innerHTML = "";
    }
  }

  function renderMetalUi() {
    var host = document.getElementById("oneoraSensorsPanel");
    if (!host) return;
    host.innerHTML =
      '<div class="space-y-4">' +
        '<div id="oneoraMetalNotice"></div>' +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
          '<div class="p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] flex flex-col items-center">' +
            '<svg viewBox="0 0 260 220" class="w-full max-w-[260px] h-auto text-[#2B2236] dark:text-[#F5EEFF]" role="img" aria-label="Magnetic Field Gauge">' +
              '<path d="' + describeArc(130, 130, 96, -120, 120) + '" fill="none" stroke="currentColor" stroke-opacity="0.12" stroke-width="16" stroke-linecap="round"/>' +
              '<path id="oneoraMetalGaugeArc" d="' + describeArc(130, 130, 96, -120, -118) + '" fill="none" stroke="#059669" stroke-width="16" stroke-linecap="round"/>' +
              '<g id="oneoraMetalNeedle" transform="rotate(-120 130 130)">' +
                '<line x1="130" y1="130" x2="130" y2="48" stroke="#E11D48" stroke-width="3.5" stroke-linecap="round"/>' +
                '<circle cx="130" cy="130" r="8" fill="#5B3FD0"/>' +
              '</g>' +
              '<text x="34" y="198" font-size="11" font-weight="700" fill="currentColor" opacity="0.6">0 µT</text>' +
              '<text x="130" y="22" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor" opacity="0.6">100 µT</text>' +
              '<text x="226" y="198" text-anchor="end" font-size="11" font-weight="700" fill="currentColor" opacity="0.6">200 µT</text>' +
            '</svg>' +
            '<div id="oneoraMetalVal" class="text-4xl font-extrabold tabular-nums text-[#2B2236] dark:text-[#F5EEFF] -mt-2">0.0 µT</div>' +
            '<div id="oneoraMetalStatus" class="text-xs font-extrabold mt-1 text-[#059669]">' + escHtml(tr("metalStatusNormal", "Normal Earth Field (~25–65 µT)")) + '</div>' +
            '<div class="w-full h-3 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden mt-3">' +
              '<div id="oneoraMetalBar" class="h-full rounded-full transition-[width] duration-100" style="width:0%;background:#059669"></div>' +
            '</div>' +
            '<div id="oneoraMetalXyz" class="text-[11px] font-semibold tabular-nums text-[#5C506B] dark:text-[#C5B9DA] mt-2">X 0.0 · Y 0.0 · Z 0.0 µT</div>' +
          '</div>' +
          '<div class="p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4">' +
            '<div class="flex items-center justify-between text-xs font-bold text-[#5C506B] dark:text-[#C5B9DA]">' +
              '<span>' + escHtml(tr("metalGraphLabel", "Live Magnetic Field (µT)")) + '</span>' +
              '<span>' + escHtml(tr("metalPeakLabel", "Peak")) + ': <strong id="oneoraMetalPeak" class="tabular-nums text-[#2B2236] dark:text-[#F5EEFF]">0.0 µT</strong></span>' +
            '</div>' +
            '<canvas id="oneoraMetalCanvas" width="460" height="150" class="w-full h-[140px] rounded-2xl border border-[var(--oneora-border)]"></canvas>' +
            '<div class="space-y-1.5">' +
              '<div class="flex items-center justify-between text-xs font-bold">' +
                '<label for="oneoraMetalThresh" class="text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("metalThreshLabel", "Alert Threshold")) + '</label>' +
                '<span id="oneoraMetalThreshVal" class="tabular-nums text-[#E11D48]">' + Math.round(metalState.threshold) + ' µT</span>' +
              '</div>' +
              '<input id="oneoraMetalThresh" type="range" min="50" max="180" step="5" value="' + Math.round(metalState.threshold) + '" class="w-full accent-[#5B3FD0] min-h-[44px]"/>' +
            '</div>' +
            '<div class="grid grid-cols-2 gap-2">' +
              '<button type="button" id="oneoraMetalBeepBtn" class="min-h-[44px] px-3 rounded-2xl border text-xs font-extrabold ' + (metalState.beepOn ? 'bg-[#5B3FD0] text-white border-[#5B3FD0]' : 'bg-[var(--oneora-surface)] text-[#2B2236] dark:text-[#F5EEFF] border-[var(--oneora-border)]') + '">' +
                escHtml(tr("metalBeepBtn", "Beep")) + ': ' + (metalState.beepOn ? "ON" : "OFF") +
              '</button>' +
              '<button type="button" id="oneoraMetalVibBtn" class="min-h-[44px] px-3 rounded-2xl border text-xs font-extrabold ' + (metalState.vibOn ? 'bg-[#5B3FD0] text-white border-[#5B3FD0]' : 'bg-[var(--oneora-surface)] text-[#2B2236] dark:text-[#F5EEFF] border-[var(--oneora-border)]') + '">' +
                escHtml(tr("metalVibBtn", "Vibrate")) + ': ' + (metalState.vibOn ? "ON" : "OFF") +
              '</button>' +
              '<button type="button" id="oneoraMetalZeroBtn" class="min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' +
                escHtml(tr("metalZeroBtn", "Zero / Reset")) +
              '</button>' +
              '<button type="button" id="oneoraMetalShotBtn" class="min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' +
                escHtml(tr("sensorSaveShotBtn", "Save Screenshot")) +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var threshIn = document.getElementById("oneoraMetalThresh");
    var threshOut = document.getElementById("oneoraMetalThreshVal");
    if (threshIn) {
      threshIn.addEventListener("input", function() {
        metalState.threshold = Number(threshIn.value) || 85;
        saveNum(METAL_THRESH_KEY, metalState.threshold);
        if (threshOut) threshOut.textContent = Math.round(metalState.threshold) + " µT";
        drawMetalGraph();
      });
    }

    var beepBtn = document.getElementById("oneoraMetalBeepBtn");
    if (beepBtn) {
      beepBtn.addEventListener("click", function() {
        metalState.beepOn = !metalState.beepOn;
        haptic(8);
        beepBtn.textContent = tr("metalBeepBtn", "Beep") + ": " + (metalState.beepOn ? "ON" : "OFF");
        beepBtn.className = "min-h-[44px] px-3 rounded-2xl border text-xs font-extrabold " + (metalState.beepOn ? "bg-[#5B3FD0] text-white border-[#5B3FD0]" : "bg-[var(--oneora-surface)] text-[#2B2236] dark:text-[#F5EEFF] border-[var(--oneora-border)]");
      });
    }

    var vibBtn = document.getElementById("oneoraMetalVibBtn");
    if (vibBtn) {
      vibBtn.addEventListener("click", function() {
        metalState.vibOn = !metalState.vibOn;
        haptic(8);
        vibBtn.textContent = tr("metalVibBtn", "Vibrate") + ": " + (metalState.vibOn ? "ON" : "OFF");
        vibBtn.className = "min-h-[44px] px-3 rounded-2xl border text-xs font-extrabold " + (metalState.vibOn ? "bg-[#5B3FD0] text-white border-[#5B3FD0]" : "bg-[var(--oneora-surface)] text-[#2B2236] dark:text-[#F5EEFF] border-[var(--oneora-border)]");
      });
    }

    var zeroBtn = document.getElementById("oneoraMetalZeroBtn");
    if (zeroBtn) {
      zeroBtn.addEventListener("click", function() {
        haptic(10);
        metalState.baseline = metalState.baseline > 0 ? 0 : metalState.total;
        metalState.peak = 0;
        metalState.history = [];
        updateMetalDisplay();
      });
    }

    var shotBtn = document.getElementById("oneoraMetalShotBtn");
    if (shotBtn) {
      shotBtn.addEventListener("click", function() {
        var val = Math.max(0, metalState.total - metalState.baseline);
        var c = renderInstrumentReportCanvas({
          title: tr("sensorMetalTitle", "Metal Detector"),
          subtitle: tr("sensorMetalSub", "Magnetic Field Microtesla (µT)"),
          accentStart: "#D97706",
          accentEnd: "#E11D48",
          primaryValue: val.toFixed(1) + " µT",
          primaryMeta: val >= metalState.threshold ? "Metal / Strong Field Detected" : "Normal Background Field",
          graphCanvas: document.getElementById("oneoraMetalCanvas"),
          metrics: [
            { label: "Peak Reading", value: metalState.peak.toFixed(1) + " µT" },
            { label: "Alert Threshold", value: Math.round(metalState.threshold) + " µT" },
            { label: "Axis X / Y", value: metalState.x.toFixed(1) + " / " + metalState.y.toFixed(1) + " µT" },
            { label: "Axis Z", value: metalState.z.toFixed(1) + " µT" }
          ]
        });
        saveCanvasPng(c, "MetalDetector");
      });
    }

    startMetalSensors();
    drawMetalGraph();
  }

  // =========================================================================
  // 3. SOUND METER STATE & LOGIC
  // =========================================================================
  var soundState = {
    active: false,
    paused: false,
    stream: null,
    audioCtx: null,
    analyser: null,
    rafId: null,
    currentDb: 0,
    minDb: Infinity,
    maxDb: 0,
    sumDb: 0,
    countDb: 0,
    calOffset: loadNum(SOUND_CAL_KEY, 0, -25, 25),
    history: [],
    errorMsg: ""
  };

  function stopSoundMeter() {
    soundState.active = false;
    soundState.paused = false;
    if (soundState.rafId) {
      cancelAnimationFrame(soundState.rafId);
      soundState.rafId = null;
    }
    stopStream(soundState.stream);
    soundState.stream = null;
    if (soundState.audioCtx) {
      try { soundState.audioCtx.close(); } catch (e) {}
      soundState.audioCtx = null;
    }
    soundState.analyser = null;
  }

  function describeDbLevel(db) {
    if (db < 35) return { text: tr("soundQuiet", "Very Quiet · Library / Whisper"), color: "#059669" };
    if (db < 55) return { text: tr("soundNormal", "Moderate · Quiet Room / Office"), color: "#0891B2" };
    if (db < 75) return { text: tr("soundBusy", "Noticeable · Conversation / Street"), color: "#D97706" };
    if (db < 90) return { text: tr("soundLoud", "Loud · Heavy Traffic / Machinery"), color: "#EA580C" };
    return { text: tr("soundDanger", "Very Loud · Hearing Caution"), color: "#E11D48" };
  }

  function drawSoundGraph() {
    var canvas = document.getElementById("oneoraSoundCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var w = canvas.width;
    var h = canvas.height;
    var dark = isDarkMode();

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = dark ? "#161224" : "#F8F6FC";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = dark ? "rgba(255,255,255,0.08)" : "rgba(43,34,54,0.08)";
    ctx.lineWidth = 1;
    var guides = [40, 70, 100];
    for (var g = 0; g < guides.length; g++) {
      var gy = h - ((guides[g] - 20) / 100) * h;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    var arr = soundState.history;
    if (arr.length < 2) return;
    var step = w / 119;
    ctx.beginPath();
    for (var i = 0; i < arr.length; i++) {
      var px = i * step;
      var py = h - (clamp((arr[i] - 20) / 100, 0, 1)) * (h - 10) - 5;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    var lvl = describeDbLevel(soundState.currentDb);
    ctx.strokeStyle = lvl.color;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  function updateSoundDisplay() {
    var curEl = document.getElementById("oneoraSoundCur");
    var minEl = document.getElementById("oneoraSoundMin");
    var avgEl = document.getElementById("oneoraSoundAvg");
    var maxEl = document.getElementById("oneoraSoundMax");
    var descEl = document.getElementById("oneoraSoundDesc");
    var arcEl = document.getElementById("oneoraSoundArc");
    var needleEl = document.getElementById("oneoraSoundNeedle");

    var db = soundState.currentDb;
    var avg = soundState.countDb > 0 ? soundState.sumDb / soundState.countDb : 0;
    var lvl = describeDbLevel(db);
    var pct = clamp((db - 20) / 100, 0, 1);
    var angle = -120 + pct * 240;

    if (curEl) curEl.textContent = soundState.countDb > 0 ? db.toFixed(1) : "—";
    if (minEl) minEl.textContent = isFinite(soundState.minDb) ? soundState.minDb.toFixed(1) + " dB" : "—";
    if (avgEl) avgEl.textContent = soundState.countDb > 0 ? avg.toFixed(1) + " dB" : "—";
    if (maxEl) maxEl.textContent = soundState.maxDb > 0 ? soundState.maxDb.toFixed(1) + " dB" : "—";
    if (descEl) {
      descEl.textContent = soundState.countDb > 0 ? lvl.text : tr("soundTapStart", "Tap Start Mic to measure approximate dB");
      descEl.style.color = soundState.countDb > 0 ? lvl.color : "";
    }
    if (arcEl) {
      arcEl.setAttribute("d", describeArc(130, 130, 96, -120, Math.max(-119.5, angle)));
      arcEl.setAttribute("stroke", lvl.color);
    }
    if (needleEl) {
      needleEl.setAttribute("transform", "rotate(" + angle.toFixed(1) + " 130 130)");
    }
    drawSoundGraph();
  }

  function startSoundMeter() {
    if (!hasMediaDevices()) {
      soundState.errorMsg = tr("soundUnsupported", "Microphone API is not available in this browser or WebView.");
      renderSoundNotice();
      return;
    }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) {
      soundState.errorMsg = tr("soundUnsupported", "Web Audio API is not supported on this device.");
      renderSoundNotice();
      return;
    }

    soundState.errorMsg = "";
    renderSoundNotice();

    navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
    }).then(function(stream) {
      if (activeSub !== "sound") {
        stopStream(stream);
        return;
      }
      soundState.stream = stream;
      soundState.audioCtx = new AC();
      if (soundState.audioCtx.state === "suspended") {
        soundState.audioCtx.resume().catch(function() {});
      }
      var source = soundState.audioCtx.createMediaStreamSource(stream);
      var analyser = soundState.audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.65;
      source.connect(analyser);
      soundState.analyser = analyser;
      soundState.active = true;
      soundState.paused = false;

      var bufFloat = typeof analyser.getFloatTimeDomainData === "function" ? new Float32Array(analyser.fftSize) : null;
      var bufByte = new Uint8Array(analyser.fftSize);
      var lastSample = 0;

      function tick(ts) {
        if (!soundState.active || !soundState.analyser) return;
        if (!soundState.paused && (!lastSample || ts - lastSample >= 85)) {
          lastSample = ts;
          var sumSq = 0;
          if (bufFloat) {
            soundState.analyser.getFloatTimeDomainData(bufFloat);
            for (var i = 0; i < bufFloat.length; i++) sumSq += bufFloat[i] * bufFloat[i];
          } else {
            soundState.analyser.getByteTimeDomainData(bufByte);
            for (var j = 0; j < bufByte.length; j++) {
              var norm = (bufByte[j] - 128) / 128;
              sumSq += norm * norm;
            }
          }
          var rms = Math.sqrt(sumSq / soundState.analyser.fftSize);
          var rawDb = rms > 0.00001 ? 94 + 20 * Math.log10(rms) : 22;
          var estDb = clamp(rawDb + soundState.calOffset, 20, 125);
          soundState.currentDb = soundState.countDb === 0 ? estDb : soundState.currentDb * 0.55 + estDb * 0.45;
          if (soundState.currentDb < soundState.minDb) soundState.minDb = soundState.currentDb;
          if (soundState.currentDb > soundState.maxDb) soundState.maxDb = soundState.currentDb;
          soundState.sumDb += soundState.currentDb;
          soundState.countDb += 1;
          soundState.history.push(soundState.currentDb);
          if (soundState.history.length > 120) soundState.history.shift();
          updateSoundDisplay();
        }
        soundState.rafId = requestAnimationFrame(tick);
      }

      updateSoundButtons();
      soundState.rafId = requestAnimationFrame(tick);
    }).catch(function(err) {
      var name = err && err.name ? err.name : "";
      soundState.errorMsg = (name === "NotAllowedError" || name === "PermissionDeniedError")
        ? tr("soundPermDenied", "Microphone permission denied. Please allow microphone access in your browser or app settings and try again.")
        : tr("soundMicError", "Could not access microphone: ") + (err && err.message ? err.message : "Unavailable");
      renderSoundNotice();
      updateSoundButtons();
    });
  }

  function renderSoundNotice() {
    var box = document.getElementById("oneoraSoundNotice");
    if (!box) return;
    if (soundState.errorMsg) {
      box.innerHTML =
        '<div class="p-3.5 rounded-2xl bg-[#FFE4E6] dark:bg-[#3B1822] border border-[#E11D48]/30 text-xs text-[#2B2236] dark:text-[#F5EEFF] leading-relaxed">' +
          escHtml(soundState.errorMsg) +
        '</div>';
    } else {
      box.innerHTML = "";
    }
  }

  function updateSoundButtons() {
    var startBtn = document.getElementById("oneoraSoundStartBtn");
    var pauseBtn = document.getElementById("oneoraSoundPauseBtn");
    if (startBtn) {
      startBtn.textContent = soundState.active ? tr("soundStopBtn", "Stop Mic") : tr("soundStartBtn", "Start Mic");
      startBtn.className = "flex-1 min-h-[44px] px-4 rounded-2xl text-xs font-extrabold whitespace-nowrap " +
        (soundState.active ? "bg-[#E11D48] text-white" : "bg-[#5B3FD0] text-white");
    }
    if (pauseBtn) {
      pauseBtn.disabled = !soundState.active;
      pauseBtn.textContent = soundState.paused ? tr("soundResumeBtn", "Resume") : tr("soundPauseBtn", "Pause");
    }
  }

  function renderSoundUi() {
    var host = document.getElementById("oneoraSensorsPanel");
    if (!host) return;
    host.innerHTML =
      '<div class="space-y-4">' +
        '<div class="p-3 rounded-2xl bg-[#FFF3CD]/80 dark:bg-[#3A2E14]/80 border border-[#D97706]/25 text-xs text-[#2B2236] dark:text-[#F5EEFF] leading-relaxed">' +
          '<strong>' + escHtml(tr("soundApproxTitle", "Approximate dB Estimate")) + '</strong> — ' +
          escHtml(tr("soundApproxDesc", "Smartphone microphones vary by model. Use the calibration offset below to match a known reference. Not a certified SPL meter.")) +
        '</div>' +
        '<div id="oneoraSoundNotice"></div>' +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
          '<div class="p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] flex flex-col items-center">' +
            '<svg viewBox="0 0 260 220" class="w-full max-w-[260px] h-auto text-[#2B2236] dark:text-[#F5EEFF]" role="img" aria-label="Decibel Gauge">' +
              '<path d="' + describeArc(130, 130, 96, -120, 120) + '" fill="none" stroke="currentColor" stroke-opacity="0.12" stroke-width="16" stroke-linecap="round"/>' +
              '<path id="oneoraSoundArc" d="' + describeArc(130, 130, 96, -120, -118) + '" fill="none" stroke="#0891B2" stroke-width="16" stroke-linecap="round"/>' +
              '<g id="oneoraSoundNeedle" transform="rotate(-120 130 130)">' +
                '<line x1="130" y1="130" x2="130" y2="48" stroke="#5B3FD0" stroke-width="3.5" stroke-linecap="round"/>' +
                '<circle cx="130" cy="130" r="8" fill="#5B3FD0"/>' +
              '</g>' +
              '<text x="34" y="198" font-size="11" font-weight="700" fill="currentColor" opacity="0.6">20 dB</text>' +
              '<text x="130" y="22" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor" opacity="0.6">70 dB</text>' +
              '<text x="226" y="198" text-anchor="end" font-size="11" font-weight="700" fill="currentColor" opacity="0.6">120 dB</text>' +
            '</svg>' +
            '<div class="flex items-baseline gap-1.5 -mt-2">' +
              '<span id="oneoraSoundCur" class="text-5xl font-extrabold tabular-nums text-[#2B2236] dark:text-[#F5EEFF]">—</span>' +
              '<span class="text-sm font-bold text-[#5C506B] dark:text-[#C5B9DA]">dB (Approx.)</span>' +
            '</div>' +
            '<div id="oneoraSoundDesc" class="text-xs font-bold mt-1.5 text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("soundTapStart", "Tap Start Mic to measure approximate dB")) + '</div>' +
            '<div class="grid grid-cols-3 gap-2 w-full mt-4 pt-3 border-t border-[var(--oneora-border)] text-center">' +
              '<div><div class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("soundMinLabel", "Min")) + '</div><div id="oneoraSoundMin" class="text-sm font-extrabold tabular-nums text-[#2B2236] dark:text-[#F5EEFF]">—</div></div>' +
              '<div><div class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("soundAvgLabel", "Avg")) + '</div><div id="oneoraSoundAvg" class="text-sm font-extrabold tabular-nums text-[#2B2236] dark:text-[#F5EEFF]">—</div></div>' +
              '<div><div class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("soundMaxLabel", "Max")) + '</div><div id="oneoraSoundMax" class="text-sm font-extrabold tabular-nums text-[#2B2236] dark:text-[#F5EEFF]">—</div></div>' +
            '</div>' +
          '</div>' +
          '<div class="p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4">' +
            '<div class="text-xs font-bold text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("soundGraphLabel", "Live Sound Level Graph (Approx. dB)")) + '</div>' +
            '<canvas id="oneoraSoundCanvas" width="460" height="150" class="w-full h-[140px] rounded-2xl border border-[var(--oneora-border)]"></canvas>' +
            '<div class="space-y-1.5">' +
              '<div class="flex items-center justify-between text-xs font-bold">' +
                '<label for="oneoraSoundCal" class="text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("soundCalLabel", "Calibration Offset")) + '</label>' +
                '<span id="oneoraSoundCalVal" class="tabular-nums text-[#5B3FD0] dark:text-[#CBBBFF]">' + (soundState.calOffset > 0 ? "+" : "") + soundState.calOffset.toFixed(1) + ' dB</span>' +
              '</div>' +
              '<input id="oneoraSoundCal" type="range" min="-25" max="25" step="0.5" value="' + soundState.calOffset + '" class="w-full accent-[#5B3FD0] min-h-[44px]"/>' +
            '</div>' +
            '<div class="flex flex-wrap gap-2">' +
              '<button type="button" id="oneoraSoundStartBtn" class="flex-1 min-h-[44px] px-4 rounded-2xl bg-[#5B3FD0] text-white text-xs font-extrabold whitespace-nowrap">' + escHtml(tr("soundStartBtn", "Start Mic")) + '</button>' +
              '<button type="button" id="oneoraSoundPauseBtn" disabled class="min-h-[44px] px-4 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] disabled:opacity-40 whitespace-nowrap">' + escHtml(tr("soundPauseBtn", "Pause")) + '</button>' +
            '</div>' +
            '<div class="grid grid-cols-2 gap-2">' +
              '<button type="button" id="oneoraSoundResetBtn" class="min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("soundResetBtn", "Reset Stats")) + '</button>' +
              '<button type="button" id="oneoraSoundShotBtn" class="min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("sensorSaveShotBtn", "Save Screenshot")) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var calIn = document.getElementById("oneoraSoundCal");
    var calVal = document.getElementById("oneoraSoundCalVal");
    if (calIn) {
      calIn.addEventListener("input", function() {
        soundState.calOffset = parseFloat(calIn.value) || 0;
        saveNum(SOUND_CAL_KEY, soundState.calOffset);
        if (calVal) calVal.textContent = (soundState.calOffset > 0 ? "+" : "") + soundState.calOffset.toFixed(1) + " dB";
      });
    }

    var startBtn = document.getElementById("oneoraSoundStartBtn");
    if (startBtn) {
      startBtn.addEventListener("click", function() {
        haptic(10);
        if (soundState.active) {
          stopSoundMeter();
          updateSoundButtons();
        } else {
          startSoundMeter();
        }
      });
    }

    var pauseBtn = document.getElementById("oneoraSoundPauseBtn");
    if (pauseBtn) {
      pauseBtn.addEventListener("click", function() {
        if (!soundState.active) return;
        soundState.paused = !soundState.paused;
        haptic(8);
        updateSoundButtons();
      });
    }

    var resetBtn = document.getElementById("oneoraSoundResetBtn");
    if (resetBtn) {
      resetBtn.addEventListener("click", function() {
        haptic(8);
        soundState.minDb = Infinity;
        soundState.maxDb = 0;
        soundState.sumDb = 0;
        soundState.countDb = 0;
        soundState.history = [];
        updateSoundDisplay();
      });
    }

    var shotBtn = document.getElementById("oneoraSoundShotBtn");
    if (shotBtn) {
      shotBtn.addEventListener("click", function() {
        var avg = soundState.countDb > 0 ? soundState.sumDb / soundState.countDb : 0;
        var c = renderInstrumentReportCanvas({
          title: tr("sensorSoundTitle", "Sound Meter"),
          subtitle: tr("soundApproxTitle", "Approximate dB Estimate"),
          accentStart: "#059669",
          accentEnd: "#0891B2",
          primaryValue: soundState.countDb > 0 ? soundState.currentDb.toFixed(1) + " dB" : "—",
          primaryMeta: describeDbLevel(soundState.currentDb).text + " · Approximate",
          graphCanvas: document.getElementById("oneoraSoundCanvas"),
          metrics: [
            { label: "Minimum", value: isFinite(soundState.minDb) ? soundState.minDb.toFixed(1) + " dB" : "—" },
            { label: "Average", value: soundState.countDb > 0 ? avg.toFixed(1) + " dB" : "—" },
            { label: "Maximum", value: soundState.maxDb > 0 ? soundState.maxDb.toFixed(1) + " dB" : "—" },
            { label: "Calibration Offset", value: (soundState.calOffset > 0 ? "+" : "") + soundState.calOffset.toFixed(1) + " dB" }
          ],
          footer: "Approximate microphone reading · Not a certified SPL meter · ONEORA"
        });
        saveCanvasPng(c, "SoundMeter");
      });
    }

    updateSoundButtons();
    updateSoundDisplay();
  }

  // =========================================================================
  // 4. LIGHT METER STATE & LOGIC
  // =========================================================================
  var lightState = {
    active: false,
    source: "none", // native | sensor | camera | none
    lux: 0,
    minLux: Infinity,
    maxLux: 0,
    calFactor: loadNum(LIGHT_CAL_KEY, 1.0, 0.2, 4.0),
    sensorObj: null,
    nativeTimer: null,
    stream: null,
    camTimer: null,
    sampleCanvas: null,
    errorMsg: ""
  };

  function stopLightMeter() {
    lightState.active = false;
    if (lightState.sensorObj) {
      try { lightState.sensorObj.stop(); } catch (e) {}
      lightState.sensorObj = null;
    }
    if (lightState.nativeTimer) {
      clearInterval(lightState.nativeTimer);
      lightState.nativeTimer = null;
    }
    if (lightState.camTimer) {
      clearInterval(lightState.camTimer);
      lightState.camTimer = null;
    }
    stopStream(lightState.stream);
    lightState.stream = null;
  }

  function describeLux(lx) {
    if (lx < 15) return { text: tr("lightDark", "Very Dark · Night / Dim"), color: "#4F46E5" };
    if (lx < 120) return { text: tr("lightDim", "Dim Indoor · Bedroom / Hall"), color: "#7C3AED" };
    if (lx < 400) return { text: tr("lightIndoor", "Indoor Living · Soft Room Light"), color: "#0891B2" };
    if (lx < 1200) return { text: tr("lightOffice", "Office / Study · Good Reading Light"), color: "#059669" };
    if (lx < 10000) return { text: tr("lightOvercast", "Bright Indoor / Overcast Outdoor"), color: "#D97706" };
    return { text: tr("lightSunlight", "Direct Daylight / Sunlight"), color: "#EA580C" };
  }

  function updateLightDisplay() {
    var lx = Math.max(0, lightState.lux);
    if (lightState.active) {
      if (lx < lightState.minLux) lightState.minLux = lx;
      if (lx > lightState.maxLux) lightState.maxLux = lx;
    }
    var fc = lx / 10.7639;
    var ev100 = lx > 0.5 ? (Math.log(lx / 2.5) / Math.LN2) : 0;
    var lvl = describeLux(lx);
    // Logarithmic gauge mapping: log10(lx + 1) / 5 -> 0..100,000 lux
    var pct = clamp(Math.log10(lx + 1) / 5, 0, 1);
    var angle = -120 + pct * 240;

    var valEl = document.getElementById("oneoraLightVal");
    var descEl = document.getElementById("oneoraLightDesc");
    var srcEl = document.getElementById("oneoraLightSource");
    var fcEl = document.getElementById("oneoraLightFc");
    var evEl = document.getElementById("oneoraLightEv");
    var minEl = document.getElementById("oneoraLightMin");
    var maxEl = document.getElementById("oneoraLightMax");
    var arcEl = document.getElementById("oneoraLightArc");
    var needleEl = document.getElementById("oneoraLightNeedle");

    if (valEl) valEl.textContent = lx >= 1000 ? Math.round(lx).toLocaleString("en-IN") : lx.toFixed(1);
    if (descEl) {
      descEl.textContent = lightState.active ? lvl.text : tr("lightIdleHint", "Sensor idle — tap Camera Estimate or check ambient sensor");
      descEl.style.color = lightState.active ? lvl.color : "";
    }
    if (srcEl) {
      srcEl.textContent = lightState.source === "native"
        ? tr("lightSrcNative", "Native Light Sensor")
        : lightState.source === "sensor"
          ? tr("lightSrcWeb", "Ambient Light Sensor")
          : lightState.source === "camera"
            ? tr("lightSrcCamera", "Camera Luma Estimate")
            : tr("sensorSrcWaiting", "Standby");
    }
    if (fcEl) fcEl.textContent = fc.toFixed(1) + " fc";
    if (evEl) evEl.textContent = "EV " + ev100.toFixed(1);
    if (minEl) minEl.textContent = isFinite(lightState.minLux) ? Math.round(lightState.minLux) + " lx" : "—";
    if (maxEl) maxEl.textContent = lightState.maxLux > 0 ? Math.round(lightState.maxLux) + " lx" : "—";
    if (arcEl) {
      arcEl.setAttribute("d", describeArc(130, 130, 96, -120, Math.max(-119.5, angle)));
      arcEl.setAttribute("stroke", lvl.color);
    }
    if (needleEl) {
      needleEl.setAttribute("transform", "rotate(" + angle.toFixed(1) + " 130 130)");
    }
  }

  function startLightCameraFallback() {
    stopLightMeter();
    if (!hasMediaDevices()) {
      lightState.errorMsg = tr("lightUnsupported", "Neither an Ambient Light Sensor nor Camera is available on this device.");
      renderLightNotice();
      return;
    }
    lightState.errorMsg = "";
    renderLightNotice();

    navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" }, width: { ideal: 320 }, height: { ideal: 240 } },
      audio: false
    }).then(function(stream) {
      if (activeSub !== "light") {
        stopStream(stream);
        return;
      }
      lightState.stream = stream;
      lightState.active = true;
      lightState.source = "camera";
      var video = document.getElementById("oneoraLightCamVid");
      if (video) {
        video.srcObject = stream;
        video.classList.remove("hidden");
        video.play().catch(function() {});
      }
      if (!lightState.sampleCanvas) {
        lightState.sampleCanvas = document.createElement("canvas");
        lightState.sampleCanvas.width = 48;
        lightState.sampleCanvas.height = 36;
      }
      var sctx = lightState.sampleCanvas.getContext("2d");
      lightState.camTimer = setInterval(function() {
        var v = document.getElementById("oneoraLightCamVid");
        if (!v || v.readyState < 2) return;
        try {
          sctx.drawImage(v, 0, 0, 48, 36);
          var imgData = sctx.getImageData(0, 0, 48, 36).data;
          var sum = 0;
          var pxCount = imgData.length / 4;
          for (var i = 0; i < imgData.length; i += 4) {
            sum += 0.2126 * imgData[i] + 0.7152 * imgData[i + 1] + 0.0722 * imgData[i + 2];
          }
          var avgLuma = sum / pxCount; // 0..255
          // Nonlinear photographic brightness estimate (approx 2..20000 lx)
          var norm = avgLuma / 255;
          var estLux = (Math.pow(norm, 2.4) * 3200 + norm * 120) * lightState.calFactor;
          lightState.lux = lightState.lux === 0 ? estLux : lightState.lux * 0.65 + estLux * 0.35;
          updateLightDisplay();
        } catch (e) {}
      }, 200);
      renderLightNotice();
      updateLightDisplay();
    }).catch(function(err) {
      var name = err && err.name ? err.name : "";
      lightState.errorMsg = (name === "NotAllowedError" || name === "PermissionDeniedError")
        ? tr("lightCamPermDenied", "Camera permission denied. Allow camera access to estimate brightness (lux).")
        : tr("lightUnsupported", "No ambient light sensor or camera available on this device.");
      renderLightNotice();
    });
  }

  function startLightAuto() {
    stopLightMeter();
    lightState.errorMsg = "";
    lightState.source = "none";

    // 1. Native light sensor
    if (global.OneoraNative && typeof global.OneoraNative.hasNativeSensor === "function" && global.OneoraNative.hasNativeSensor("light")) {
      lightState.active = true;
      lightState.source = "native";
      lightState.nativeTimer = setInterval(function() {
        var r = global.OneoraNative.getSensorReading("light");
        var val = typeof r === "number" ? r : (r && isFinite(Number(r.lux)) ? Number(r.lux) : null);
        if (val !== null) {
          lightState.lux = Math.max(0, val * lightState.calFactor);
          updateLightDisplay();
        }
      }, 180);
      renderLightNotice();
      return;
    }

    // 2. Web AmbientLightSensor
    if (typeof global.AmbientLightSensor === "function") {
      try {
        var als = new global.AmbientLightSensor({ frequency: 5 });
        als.addEventListener("reading", function() {
          lightState.active = true;
          lightState.source = "sensor";
          lightState.lux = Math.max(0, (Number(als.illuminance) || 0) * lightState.calFactor);
          updateLightDisplay();
        });
        als.addEventListener("error", function() {
          lightState.sensorObj = null;
          lightState.active = false;
          renderLightNotice();
        });
        als.start();
        lightState.sensorObj = als;
        renderLightNotice();
        return;
      } catch (e) {}
    }

    // 3. No hardware sensor exposed -> prompt user to start Camera Estimate (avoids unexpected camera prompt on tab switch)
    renderLightNotice();
  }

  function renderLightNotice() {
    var box = document.getElementById("oneoraLightNotice");
    if (!box) return;
    if (lightState.errorMsg) {
      box.innerHTML =
        '<div class="p-3.5 rounded-2xl bg-[#FFE4E6] dark:bg-[#3B1822] border border-[#E11D48]/30 text-xs text-[#2B2236] dark:text-[#F5EEFF] leading-relaxed">' +
          escHtml(lightState.errorMsg) +
        '</div>';
      return;
    }
    if (lightState.source === "camera") {
      box.innerHTML =
        '<div class="p-3 rounded-2xl bg-[#CFF5FA]/80 dark:bg-[#183640]/90 border border-[#0891B2]/25 text-xs text-[#2B2236] dark:text-[#F5EEFF]">' +
          '<strong>' + escHtml(tr("lightCamEstBadge", "Camera Brightness Estimate")) + '</strong> — ' +
          escHtml(tr("lightCamEstNote", "Hardware light sensor is unavailable in this browser, so brightness is estimated from camera exposure.")) +
        '</div>';
      return;
    }
    if (!lightState.active) {
      box.innerHTML =
        '<div class="p-3.5 rounded-2xl bg-[#FFF3CD]/85 dark:bg-[#3A2E14]/85 border border-[#D97706]/25 flex flex-wrap items-center justify-between gap-3">' +
          '<p class="text-xs font-semibold text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("lightFallbackPrompt", "Hardware light sensor not exposed by browser. Use your camera to estimate Lux.")) + '</p>' +
          '<button type="button" id="oneoraLightStartCamBtn" class="min-h-[44px] px-4 rounded-xl bg-[#5B3FD0] text-white text-xs font-extrabold whitespace-nowrap">' + escHtml(tr("lightUseCamBtn", "Use Camera Estimate")) + '</button>' +
        '</div>';
      var btn = document.getElementById("oneoraLightStartCamBtn");
      if (btn) btn.addEventListener("click", function() { haptic(10); startLightCameraFallback(); });
      return;
    }
    box.innerHTML = "";
  }

  function renderLightUi() {
    var host = document.getElementById("oneoraSensorsPanel");
    if (!host) return;
    host.innerHTML =
      '<div class="space-y-4">' +
        '<div id="oneoraLightNotice"></div>' +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
          '<div class="p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] flex flex-col items-center">' +
            '<svg viewBox="0 0 260 220" class="w-full max-w-[260px] h-auto text-[#2B2236] dark:text-[#F5EEFF]" role="img" aria-label="Light Meter Lux Gauge">' +
              '<path d="' + describeArc(130, 130, 96, -120, 120) + '" fill="none" stroke="currentColor" stroke-opacity="0.12" stroke-width="16" stroke-linecap="round"/>' +
              '<path id="oneoraLightArc" d="' + describeArc(130, 130, 96, -120, -118) + '" fill="none" stroke="#D97706" stroke-width="16" stroke-linecap="round"/>' +
              '<g id="oneoraLightNeedle" transform="rotate(-120 130 130)">' +
                '<line x1="130" y1="130" x2="130" y2="48" stroke="#D97706" stroke-width="3.5" stroke-linecap="round"/>' +
                '<circle cx="130" cy="130" r="8" fill="#D97706"/>' +
              '</g>' +
              '<text x="32" y="198" font-size="11" font-weight="700" fill="currentColor" opacity="0.6">0 lx</text>' +
              '<text x="130" y="22" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor" opacity="0.6">300 lx</text>' +
              '<text x="230" y="198" text-anchor="end" font-size="11" font-weight="700" fill="currentColor" opacity="0.6">100k lx</text>' +
            '</svg>' +
            '<div class="flex items-baseline gap-1.5 -mt-2">' +
              '<span id="oneoraLightVal" class="text-5xl font-extrabold tabular-nums text-[#2B2236] dark:text-[#F5EEFF]">0.0</span>' +
              '<span class="text-sm font-bold text-[#5C506B] dark:text-[#C5B9DA]">lux</span>' +
            '</div>' +
            '<div id="oneoraLightDesc" class="text-xs font-bold mt-1.5 text-center text-[#5C506B] dark:text-[#C5B9DA]">—</div>' +
          '</div>' +
          '<div class="p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4">' +
            '<div class="flex items-center justify-between text-xs font-semibold text-[#5C506B] dark:text-[#C5B9DA]">' +
              '<span>' + escHtml(tr("sensorLightTitle", "Illuminance Metrics")) + '</span>' +
              '<span id="oneoraLightSource">Standby</span>' +
            '</div>' +
            '<video id="oneoraLightCamVid" autoplay playsinline muted class="hidden w-full h-28 object-cover rounded-2xl border border-[var(--oneora-border)]"></video>' +
            '<div class="grid grid-cols-2 gap-3 text-xs">' +
              '<div class="p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04]"><div class="text-[#5C506B] dark:text-[#C5B9DA] font-semibold">Foot-Candles</div><div id="oneoraLightFc" class="text-base font-extrabold tabular-nums text-[#2B2236] dark:text-[#F5EEFF] mt-0.5">0.0 fc</div></div>' +
              '<div class="p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04]"><div class="text-[#5C506B] dark:text-[#C5B9DA] font-semibold">Exposure (ISO 100)</div><div id="oneoraLightEv" class="text-base font-extrabold tabular-nums text-[#2B2236] dark:text-[#F5EEFF] mt-0.5">EV 0.0</div></div>' +
              '<div class="p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04]"><div class="text-[#5C506B] dark:text-[#C5B9DA] font-semibold">Min</div><div id="oneoraLightMin" class="text-base font-extrabold tabular-nums text-[#2B2236] dark:text-[#F5EEFF] mt-0.5">—</div></div>' +
              '<div class="p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04]"><div class="text-[#5C506B] dark:text-[#C5B9DA] font-semibold">Max</div><div id="oneoraLightMax" class="text-base font-extrabold tabular-nums text-[#2B2236] dark:text-[#F5EEFF] mt-0.5">—</div></div>' +
            '</div>' +
            '<div class="space-y-1">' +
              '<div class="flex items-center justify-between text-xs font-bold">' +
                '<label for="oneoraLightCal" class="text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("lightCalLabel", "Calibration Multiplier")) + '</label>' +
                '<span id="oneoraLightCalVal" class="tabular-nums text-[#5B3FD0] dark:text-[#CBBBFF]">' + lightState.calFactor.toFixed(2) + '×</span>' +
              '</div>' +
              '<input id="oneoraLightCal" type="range" min="0.2" max="4.0" step="0.05" value="' + lightState.calFactor + '" class="w-full accent-[#5B3FD0] min-h-[44px]"/>' +
            '</div>' +
            '<div class="grid grid-cols-2 gap-2">' +
              '<button type="button" id="oneoraLightCamToggleBtn" class="min-h-[44px] px-3 rounded-2xl bg-[#5B3FD0] text-white text-xs font-extrabold whitespace-nowrap">' + escHtml(tr("lightUseCamBtn", "Camera Estimate")) + '</button>' +
              '<button type="button" id="oneoraLightShotBtn" class="min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] whitespace-nowrap">' + escHtml(tr("sensorSaveShotBtn", "Save Screenshot")) + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var calIn = document.getElementById("oneoraLightCal");
    var calVal = document.getElementById("oneoraLightCalVal");
    if (calIn) {
      calIn.addEventListener("input", function() {
        lightState.calFactor = parseFloat(calIn.value) || 1.0;
        saveNum(LIGHT_CAL_KEY, lightState.calFactor);
        if (calVal) calVal.textContent = lightState.calFactor.toFixed(2) + "×";
      });
    }

    var camBtn = document.getElementById("oneoraLightCamToggleBtn");
    if (camBtn) {
      camBtn.addEventListener("click", function() {
        haptic(10);
        if (lightState.source === "camera" && lightState.active) {
          stopLightMeter();
          var v = document.getElementById("oneoraLightCamVid");
          if (v) v.classList.add("hidden");
          lightState.source = "none";
          renderLightNotice();
          updateLightDisplay();
        } else {
          startLightCameraFallback();
        }
      });
    }

    var shotBtn = document.getElementById("oneoraLightShotBtn");
    if (shotBtn) {
      shotBtn.addEventListener("click", function() {
        var lx = Math.max(0, lightState.lux);
        var c = renderInstrumentReportCanvas({
          title: tr("sensorLightTitle", "Light Meter"),
          subtitle: lightState.source === "camera" ? "Camera Luma Estimate" : "Ambient Illuminance (Lux)",
          accentStart: "#D97706",
          accentEnd: "#F59E0B",
          primaryValue: (lx >= 1000 ? Math.round(lx).toLocaleString("en-IN") : lx.toFixed(1)) + " lux",
          primaryMeta: describeLux(lx).text,
          metrics: [
            { label: "Foot-Candles", value: (lx / 10.7639).toFixed(1) + " fc" },
            { label: "Exposure (ISO 100)", value: "EV " + (lx > 0.5 ? (Math.log(lx / 2.5) / Math.LN2).toFixed(1) : "0.0") },
            { label: "Minimum", value: isFinite(lightState.minLux) ? Math.round(lightState.minLux) + " lx" : "—" },
            { label: "Maximum", value: lightState.maxLux > 0 ? Math.round(lightState.maxLux) + " lx" : "—" }
          ]
        });
        saveCanvasPng(c, "LightMeter");
      });
    }

    startLightAuto();
    updateLightDisplay();
  }

  // =========================================================================
  // 5. FLASHLIGHT (TORCH, SOS, STROBE + SCREEN LIGHT FALLBACK)
  // =========================================================================
  var flashState = {
    on: false,
    mode: "torch", // torch | sos | strobe
    strobeHz: 4,
    backend: "auto", // native | web | screen
    stream: null,
    videoTrack: null,
    timerId: null,
    sosIdx: 0,
    strobeLit: false,
    screenColor: "#FFFFFF",
    statusMsg: ""
  };

  // SOS Morse durations in ms: odd indices = OFF gap, even indices = ON flash
  var SOS_SEQ = [
    200, 200, 200, 200, 200, 600,
    600, 200, 600, 200, 600, 600,
    200, 200, 200, 200, 200, 1400
  ];

  function applyHardwareTorch(lit) {
    // 1. Native bridge
    if (global.OneoraNative && typeof global.OneoraNative.setTorch === "function") {
      var res = global.OneoraNative.setTorch(Boolean(lit));
      if (res && res.supported) {
        flashState.backend = "native";
        return Promise.resolve(true);
      }
    }
    // 2. Existing Web MediaStream track
    if (flashState.videoTrack && typeof flashState.videoTrack.applyConstraints === "function") {
      return flashState.videoTrack.applyConstraints({ advanced: [{ torch: Boolean(lit) }] }).then(
        function() {
          flashState.backend = "web";
          return true;
        },
        function() { return false; }
      );
    }
    if (!lit) return Promise.resolve(true);

    // Acquire rear camera track for torch
    if (!hasMediaDevices()) return Promise.resolve(false);
    return navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false
    }).then(function(stream) {
      var track = stream.getVideoTracks()[0];
      if (!track) {
        stopStream(stream);
        return false;
      }
      var caps = typeof track.getCapabilities === "function" ? track.getCapabilities() : {};
      if (!caps || !caps.torch) {
        stopStream(stream);
        return false;
      }
      flashState.stream = stream;
      flashState.videoTrack = track;
      return track.applyConstraints({ advanced: [{ torch: true }] }).then(
        function() {
          flashState.backend = "web";
          return true;
        },
        function() {
          stopStream(stream);
          flashState.stream = null;
          flashState.videoTrack = null;
          return false;
        }
      );
    }).catch(function() {
      return false;
    });
  }

  function setScreenFlashOverlay(visible, lit) {
    var ov = document.getElementById("oneoraScreenFlashOverlay");
    if (!visible) {
      if (ov) ov.remove();
      return;
    }
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "oneoraScreenFlashOverlay";
      ov.style.cssText = "position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:32px;transition:background-color 60ms linear;";
      ov.innerHTML =
        '<button type="button" id="oneoraCloseScreenFlash" style="min-height:48px;padding:12px 28px;border-radius:999px;background:rgba(15,23,42,0.88);color:#fff;font-weight:800;font-size:14px;border:1px solid rgba(255,255,255,0.2);">' +
          escHtml(tr("flashTurnOff", "Turn Off Screen Light")) +
        '</button>';
      document.body.appendChild(ov);
      var btn = document.getElementById("oneoraCloseScreenFlash");
      if (btn) btn.addEventListener("click", function() { stopFlashlight(); updateFlashlightUi(); });
    }
    ov.style.backgroundColor = lit ? flashState.screenColor : "#090B12";
  }

  function stopFlashlight() {
    flashState.on = false;
    flashState.strobeLit = false;
    if (flashState.timerId) {
      clearTimeout(flashState.timerId);
      clearInterval(flashState.timerId);
      flashState.timerId = null;
    }
    if (global.OneoraNative && typeof global.OneoraNative.setTorch === "function") {
      try { global.OneoraNative.setTorch(false); } catch (e) {}
    }
    stopStream(flashState.stream);
    flashState.stream = null;
    flashState.videoTrack = null;
    setScreenFlashOverlay(false, false);
  }

  function runFlashPattern(useScreenFallback) {
    if (flashState.timerId) {
      clearTimeout(flashState.timerId);
      clearInterval(flashState.timerId);
      flashState.timerId = null;
    }
    if (!flashState.on) return;

    function setOutput(lit) {
      flashState.strobeLit = lit;
      var ind = document.getElementById("oneoraFlashLiveDot");
      if (ind) ind.style.opacity = lit ? "1" : "0.2";
      if (useScreenFallback) {
        setScreenFlashOverlay(true, lit);
      } else {
        applyHardwareTorch(lit);
      }
    }

    if (flashState.mode === "torch") {
      setOutput(true);
      return;
    }

    if (flashState.mode === "sos") {
      flashState.sosIdx = 0;
      var stepSos = function() {
        if (!flashState.on || flashState.mode !== "sos") return;
        var lit = flashState.sosIdx % 2 === 0;
        var dur = SOS_SEQ[flashState.sosIdx];
        setOutput(lit);
        flashState.sosIdx = (flashState.sosIdx + 1) % SOS_SEQ.length;
        flashState.timerId = setTimeout(stepSos, dur);
      };
      stepSos();
      return;
    }

    if (flashState.mode === "strobe") {
      var halfMs = Math.max(50, Math.round(500 / clamp(flashState.strobeHz, 1, 10)));
      var litNow = true;
      setOutput(true);
      flashState.timerId = setInterval(function() {
        if (!flashState.on || flashState.mode !== "strobe") return;
        litNow = !litNow;
        setOutput(litNow);
      }, halfMs);
    }
  }

  function toggleFlashlight(forceScreen) {
    haptic(16);
    if (flashState.on) {
      stopFlashlight();
      updateFlashlightUi();
      return;
    }
    flashState.on = true;
    if (forceScreen) {
      flashState.backend = "screen";
      flashState.statusMsg = tr("flashScreenActive", "Screen light active");
      updateFlashlightUi();
      runFlashPattern(true);
      return;
    }
    applyHardwareTorch(true).then(function(hwOk) {
      if (!flashState.on) return;
      if (hwOk) {
        flashState.statusMsg = flashState.backend === "native"
          ? tr("flashNativeActive", "Rear LED Torch active (Native)")
          : tr("flashWebActive", "Rear LED Torch active");
        updateFlashlightUi();
        if (flashState.mode !== "torch") runFlashPattern(false);
      } else {
        flashState.backend = "screen";
        flashState.statusMsg = tr("flashFallbackMsg", "Hardware LED torch is unavailable on this browser/device. Switched to bright Screen Light fallback.");
        updateFlashlightUi();
        runFlashPattern(true);
      }
    });
  }

  function updateFlashlightUi() {
    var powerBtn = document.getElementById("oneoraFlashPowerBtn");
    var stateLbl = document.getElementById("oneoraFlashStateLbl");
    var msgBox = document.getElementById("oneoraFlashMsg");
    if (powerBtn) {
      powerBtn.setAttribute("aria-pressed", flashState.on ? "true" : "false");
      powerBtn.style.background = flashState.on
        ? "linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)"
        : "linear-gradient(135deg, #334155 0%, #1E293B 100%)";
      powerBtn.style.boxShadow = flashState.on
        ? "0 0 0 12px rgba(245, 158, 11, 0.22), 0 18px 34px rgba(234, 88, 12, 0.35)"
        : "0 10px 24px rgba(15, 23, 42, 0.25)";
    }
    if (stateLbl) {
      stateLbl.textContent = flashState.on
        ? (flashState.mode === "sos" ? "SOS ··· --- ···" : flashState.mode === "strobe" ? "STROBE " + flashState.strobeHz + " Hz" : tr("flashOn", "TORCH ON"))
        : tr("flashOff", "TAP TO TURN ON");
    }
    if (msgBox) {
      msgBox.textContent = flashState.statusMsg || tr("flashReady", "Uses rear LED flash via Native bridge or Web Camera torch, with Screen Light fallback.");
    }
  }

  function renderFlashlightUi() {
    var host = document.getElementById("oneoraSensorsPanel");
    if (!host) return;
    host.innerHTML =
      '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
        '<div class="p-6 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] flex flex-col items-center justify-center space-y-5">' +
          '<button type="button" id="oneoraFlashPowerBtn" aria-pressed="' + (flashState.on ? "true" : "false") + '" class="w-40 h-40 rounded-full text-white flex flex-col items-center justify-center transition-transform active:scale-95 focus:outline-none">' +
            '<svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>' +
            '<span id="oneoraFlashLiveDot" class="text-[11px] font-extrabold tracking-wider mt-1.5" style="opacity:0.9">LED</span>' +
          '</button>' +
          '<div id="oneoraFlashStateLbl" class="text-sm font-extrabold tracking-wide text-[#2B2236] dark:text-[#F5EEFF]">TAP TO TURN ON</div>' +
          '<p id="oneoraFlashMsg" class="text-xs text-center text-[#5C506B] dark:text-[#C5B9DA] max-w-xs leading-relaxed"></p>' +
        '</div>' +
        '<div class="p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4">' +
          '<div class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("flashModeLabel", "Flashlight Mode")) + '</div>' +
          '<div class="grid grid-cols-3 gap-2">' +
            ["torch", "sos", "strobe"].map(function(m) {
              var active = flashState.mode === m;
              var lbl = m === "torch" ? tr("flashModeTorch", "Torch") : m === "sos" ? "SOS" : tr("flashModeStrobe", "Strobe");
              return '<button type="button" data-flash-mode="' + m + '" class="min-h-[44px] px-3 rounded-2xl border text-xs font-extrabold transition ' + (active ? 'bg-[#5B3FD0] text-white border-[#5B3FD0]' : 'bg-[var(--oneora-surface)] text-[#2B2236] dark:text-[#F5EEFF] border-[var(--oneora-border)]') + '">' + escHtml(lbl) + '</button>';
            }).join("") +
          '</div>' +
          '<div class="space-y-1.5">' +
            '<div class="flex items-center justify-between text-xs font-bold">' +
              '<label for="oneoraStrobeHz" class="text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("flashStrobeSpeed", "Strobe Speed")) + '</label>' +
              '<span id="oneoraStrobeHzVal" class="tabular-nums text-[#5B3FD0] dark:text-[#CBBBFF]">' + flashState.strobeHz + ' Hz</span>' +
            '</div>' +
            '<input id="oneoraStrobeHz" type="range" min="1" max="10" step="1" value="' + flashState.strobeHz + '" class="w-full accent-[#5B3FD0] min-h-[44px]"/>' +
            '<p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA]">' + escHtml(tr("flashStrobeWarn", "Caution: Strobe flashing may affect photosensitive individuals.")) + '</p>' +
          '</div>' +
          '<div class="pt-2 border-t border-[var(--oneora-border)] flex flex-wrap gap-2">' +
            '<button type="button" id="oneoraScreenLightBtn" class="flex-1 min-h-[44px] px-4 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] whitespace-nowrap">' + escHtml(tr("flashScreenBtn", "Screen Light Mode")) + '</button>' +
            '<button type="button" id="oneoraFlashShotBtn" class="min-h-[44px] px-4 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] whitespace-nowrap">' + escHtml(tr("sensorSaveShotBtn", "Save Screenshot")) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var powerBtn = document.getElementById("oneoraFlashPowerBtn");
    if (powerBtn) powerBtn.addEventListener("click", function() { toggleFlashlight(false); });

    var screenBtn = document.getElementById("oneoraScreenLightBtn");
    if (screenBtn) screenBtn.addEventListener("click", function() { toggleFlashlight(true); });

    host.querySelectorAll("[data-flash-mode]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        flashState.mode = btn.getAttribute("data-flash-mode") || "torch";
        haptic(8);
        if (flashState.on) {
          runFlashPattern(flashState.backend === "screen");
        }
        renderFlashlightUi();
      });
    });

    var hzIn = document.getElementById("oneoraStrobeHz");
    var hzOut = document.getElementById("oneoraStrobeHzVal");
    if (hzIn) {
      hzIn.addEventListener("input", function() {
        flashState.strobeHz = Number(hzIn.value) || 4;
        if (hzOut) hzOut.textContent = flashState.strobeHz + " Hz";
        if (flashState.on && flashState.mode === "strobe") {
          runFlashPattern(flashState.backend === "screen");
        }
      });
    }

    var shotBtn = document.getElementById("oneoraFlashShotBtn");
    if (shotBtn) {
      shotBtn.addEventListener("click", function() {
        var c = renderInstrumentReportCanvas({
          title: tr("sensorFlashTitle", "Flashlight"),
          subtitle: "Torch · SOS · Strobe",
          accentStart: "#F59E0B",
          accentEnd: "#EA580C",
          primaryValue: flashState.on ? "ON (" + flashState.mode.toUpperCase() + ")" : "STANDBY",
          primaryMeta: flashState.statusMsg || "Ready",
          metrics: [
            { label: "Selected Mode", value: flashState.mode.toUpperCase() },
            { label: "Strobe Rate", value: flashState.strobeHz + " Hz" },
            { label: "Hardware Backend", value: flashState.backend.toUpperCase() },
            { label: "SOS Signal", value: "··· --- ··· (Morse)" }
          ]
        });
        saveCanvasPng(c, "Flashlight");
      });
    }

    updateFlashlightUi();
  }

  // =========================================================================
  // 6. MAGNIFIER (ZOOM, FREEZE, FLASH, CONTRAST, SNAPSHOT)
  // =========================================================================
  var magState = {
    stream: null,
    track: null,
    zoom: 2.0,
    hwZoomMin: 1,
    hwZoomMax: 1,
    frozen: false,
    torchOn: false,
    filter: "none", // none | contrast | invert
    errorMsg: ""
  };

  function stopMagnifier() {
    if (magState.torchOn && global.OneoraNative && typeof global.OneoraNative.setTorch === "function") {
      try { global.OneoraNative.setTorch(false); } catch (e) {}
    }
    stopStream(magState.stream);
    magState.stream = null;
    magState.track = null;
    magState.frozen = false;
    magState.torchOn = false;
  }

  function applyMagnifierTransform() {
    var vid = document.getElementById("oneoraMagVideo");
    var frz = document.getElementById("oneoraMagFrozenCanvas");
    var zLbl = document.getElementById("oneoraMagZoomVal");
    var cssZoom = magState.zoom;

    if (magState.track && magState.hwZoomMax > 1 && !magState.frozen) {
      var hwTarget = clamp(magState.zoom, magState.hwZoomMin, magState.hwZoomMax);
      try {
        magState.track.applyConstraints({ advanced: [{ zoom: hwTarget }] }).catch(function() {});
      } catch (e) {}
      cssZoom = magState.zoom / hwTarget;
    }

    var filterCss = magState.filter === "contrast"
      ? "contrast(1.45) brightness(1.06)"
      : magState.filter === "invert"
        ? "invert(1) contrast(1.2)"
        : "none";

    if (vid) {
      vid.style.transform = "scale(" + cssZoom.toFixed(2) + ")";
      vid.style.filter = filterCss;
    }
    if (frz) {
      frz.style.transform = "scale(" + (magState.frozen ? clamp(magState.zoom / 2, 1, 4).toFixed(2) : "1") + ")";
      frz.style.filter = filterCss;
    }
    if (zLbl) zLbl.textContent = magState.zoom.toFixed(1) + "×";
  }

  function startMagnifierCamera() {
    stopMagnifier();
    if (!hasMediaDevices()) {
      magState.errorMsg = tr("camUnsupported", "Camera is not supported in this browser.");
      renderMagNotice();
      return;
    }
    magState.errorMsg = "";
    renderMagNotice();

    navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false
    }).then(function(stream) {
      if (activeSub !== "magnifier") {
        stopStream(stream);
        return;
      }
      magState.stream = stream;
      magState.track = stream.getVideoTracks()[0] || null;
      if (magState.track && typeof magState.track.getCapabilities === "function") {
        var caps = magState.track.getCapabilities();
        if (caps && caps.zoom) {
          magState.hwZoomMin = Number(caps.zoom.min) || 1;
          magState.hwZoomMax = Number(caps.zoom.max) || 1;
        }
      }
      var vid = document.getElementById("oneoraMagVideo");
      if (vid) {
        vid.srcObject = stream;
        vid.play().catch(function() {});
      }
      applyMagnifierTransform();
    }).catch(function(err) {
      var name = err && err.name ? err.name : "";
      magState.errorMsg = (name === "NotAllowedError" || name === "PermissionDeniedError")
        ? tr("camPermDenied", "Camera permission denied. Please allow camera access in settings and retry.")
        : tr("camError", "Could not start rear camera: ") + (err && err.message ? err.message : "Unavailable");
      renderMagNotice();
    });
  }

  function renderMagNotice() {
    var box = document.getElementById("oneoraMagNotice");
    if (!box) return;
    if (magState.errorMsg) {
      box.innerHTML =
        '<div class="p-3.5 rounded-2xl bg-[#FFE4E6] dark:bg-[#3B1822] border border-[#E11D48]/30 flex flex-wrap items-center justify-between gap-2 text-xs text-[#2B2236] dark:text-[#F5EEFF]">' +
          '<span>' + escHtml(magState.errorMsg) + '</span>' +
          '<button type="button" id="oneoraMagRetryBtn" class="min-h-[44px] px-4 rounded-xl bg-[#5B3FD0] text-white font-extrabold">' + escHtml(tr("sensorRetryBtn", "Retry")) + '</button>' +
        '</div>';
      var r = document.getElementById("oneoraMagRetryBtn");
      if (r) r.addEventListener("click", startMagnifierCamera);
    } else {
      box.innerHTML = "";
    }
  }

  function captureMagnifierFrame(targetCanvas) {
    var vid = document.getElementById("oneoraMagVideo");
    if (!vid || !vid.videoWidth || !vid.videoHeight) return false;
    var vw = vid.videoWidth;
    var vh = vid.videoHeight;
    var effectiveDigital = magState.hwZoomMax > 1 ? Math.max(1, magState.zoom / clamp(magState.zoom, magState.hwZoomMin, magState.hwZoomMax)) : magState.zoom;
    var cropW = vw / effectiveDigital;
    var cropH = vh / effectiveDigital;
    var sx = (vw - cropW) / 2;
    var sy = (vh - cropH) / 2;
    targetCanvas.width = vw;
    targetCanvas.height = vh;
    var ctx = targetCanvas.getContext("2d");
    if (magState.filter === "contrast") ctx.filter = "contrast(1.45) brightness(1.06)";
    else if (magState.filter === "invert") ctx.filter = "invert(1) contrast(1.2)";
    else ctx.filter = "none";
    ctx.drawImage(vid, sx, sy, cropW, cropH, 0, 0, vw, vh);
    return true;
  }

  function renderMagnifierUi() {
    var host = document.getElementById("oneoraSensorsPanel");
    if (!host) return;
    host.innerHTML =
      '<div class="space-y-4">' +
        '<div id="oneoraMagNotice"></div>' +
        '<div class="rounded-3xl overflow-hidden bg-slate-950 border border-[var(--oneora-border)] relative aspect-[4/3] max-h-[460px] w-full flex items-center justify-center">' +
          '<video id="oneoraMagVideo" autoplay playsinline muted class="w-full h-full object-cover transition-transform duration-75"></video>' +
          '<canvas id="oneoraMagFrozenCanvas" class="hidden w-full h-full object-cover"></canvas>' +
          '<div class="absolute top-3 left-3 px-3 py-1 rounded-xl bg-black/60 text-white text-xs font-extrabold tabular-nums backdrop-blur-sm">' +
            '<span id="oneoraMagZoomVal">' + magState.zoom.toFixed(1) + '×</span>' +
            '<span id="oneoraMagFrozenTag" class="hidden ml-2 text-[#FBBF24]">· FROZEN</span>' +
          '</div>' +
          '<div class="absolute inset-0 pointer-events-none flex items-center justify-center">' +
            '<div class="w-12 h-12 rounded-full border border-white/45"></div>' +
          '</div>' +
        '</div>' +
        '<div class="p-4 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-3">' +
          '<div class="flex items-center gap-2">' +
            '<button type="button" id="oneoraMagZoomOut" aria-label="Zoom out" class="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--oneora-border)] font-extrabold text-lg text-[#2B2236] dark:text-[#F5EEFF]">−</button>' +
            '<input id="oneoraMagZoomSlider" type="range" min="1" max="8" step="0.1" value="' + magState.zoom + '" class="flex-1 accent-[#5B3FD0] min-h-[44px]"/>' +
            '<button type="button" id="oneoraMagZoomIn" aria-label="Zoom in" class="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--oneora-border)] font-extrabold text-lg text-[#2B2236] dark:text-[#F5EEFF]">+</button>' +
          '</div>' +
          '<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">' +
            '<button type="button" id="oneoraMagFreezeBtn" class="min-h-[44px] px-3 rounded-2xl bg-[#5B3FD0] text-white text-xs font-extrabold whitespace-nowrap">' + escHtml(tr("magFreezeBtn", "Freeze Frame")) + '</button>' +
            '<button type="button" id="oneoraMagFlashBtn" class="min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] whitespace-nowrap">' + escHtml(tr("magFlashBtn", "Flash: OFF")) + '</button>' +
            '<button type="button" id="oneoraMagFilterBtn" class="min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] whitespace-nowrap">' + escHtml(tr("magFilterBtn", "Contrast: Normal")) + '</button>' +
            '<button type="button" id="oneoraMagShotBtn" class="min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] whitespace-nowrap">' + escHtml(tr("sensorSaveShotBtn", "Save Snapshot")) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var slider = document.getElementById("oneoraMagZoomSlider");
    if (slider) {
      slider.addEventListener("input", function() {
        magState.zoom = parseFloat(slider.value) || 1;
        applyMagnifierTransform();
      });
    }
    var zOut = document.getElementById("oneoraMagZoomOut");
    var zIn = document.getElementById("oneoraMagZoomIn");
    if (zOut) zOut.addEventListener("click", function() {
      magState.zoom = clamp(magState.zoom - 0.5, 1, 8);
      if (slider) slider.value = magState.zoom;
      haptic(6);
      applyMagnifierTransform();
    });
    if (zIn) zIn.addEventListener("click", function() {
      magState.zoom = clamp(magState.zoom + 0.5, 1, 8);
      if (slider) slider.value = magState.zoom;
      haptic(6);
      applyMagnifierTransform();
    });

    var freezeBtn = document.getElementById("oneoraMagFreezeBtn");
    if (freezeBtn) {
      freezeBtn.addEventListener("click", function() {
        haptic(12);
        var vid = document.getElementById("oneoraMagVideo");
        var frz = document.getElementById("oneoraMagFrozenCanvas");
        var tag = document.getElementById("oneoraMagFrozenTag");
        if (!magState.frozen) {
          if (frz && captureMagnifierFrame(frz)) {
            magState.frozen = true;
            if (vid) vid.classList.add("hidden");
            frz.classList.remove("hidden");
            if (tag) tag.classList.remove("hidden");
            freezeBtn.textContent = tr("magUnfreezeBtn", "Unfreeze");
          } else {
            showToast("Camera not ready", "", "warning");
          }
        } else {
          magState.frozen = false;
          if (vid) vid.classList.remove("hidden");
          if (frz) frz.classList.add("hidden");
          if (tag) tag.classList.add("hidden");
          freezeBtn.textContent = tr("magFreezeBtn", "Freeze Frame");
          applyMagnifierTransform();
        }
      });
    }

    var flashBtn = document.getElementById("oneoraMagFlashBtn");
    if (flashBtn) {
      flashBtn.addEventListener("click", function() {
        haptic(10);
        var next = !magState.torchOn;
        if (global.OneoraNative && typeof global.OneoraNative.setTorch === "function") {
          var nr = global.OneoraNative.setTorch(next);
          if (nr && nr.supported) {
            magState.torchOn = next;
            flashBtn.textContent = tr("scanFlash", "Flash") + ": " + (next ? "ON" : "OFF");
            return;
          }
        }
        if (magState.track && typeof magState.track.getCapabilities === "function") {
          var caps = magState.track.getCapabilities();
          if (caps && caps.torch) {
            magState.track.applyConstraints({ advanced: [{ torch: next }] }).then(function() {
              magState.torchOn = next;
              flashBtn.textContent = tr("scanFlash", "Flash") + ": " + (next ? "ON" : "OFF");
            }).catch(function() {
              showToast(tr("flashUnsupported", "Torch unsupported on this camera"), "", "warning");
            });
            return;
          }
        }
        showToast(tr("flashUnsupported", "Torch unsupported on this camera"), "", "warning");
      });
    }

    var fltBtn = document.getElementById("oneoraMagFilterBtn");
    if (fltBtn) {
      fltBtn.addEventListener("click", function() {
        haptic(8);
        magState.filter = magState.filter === "none" ? "contrast" : magState.filter === "contrast" ? "invert" : "none";
        fltBtn.textContent = magState.filter === "contrast"
          ? tr("magFilterHigh", "Contrast: High")
          : magState.filter === "invert"
            ? tr("magFilterInvert", "Contrast: Invert")
            : tr("magFilterBtn", "Contrast: Normal");
        applyMagnifierTransform();
      });
    }

    var shotBtn = document.getElementById("oneoraMagShotBtn");
    if (shotBtn) {
      shotBtn.addEventListener("click", function() {
        var frz = document.getElementById("oneoraMagFrozenCanvas");
        if (magState.frozen && frz && frz.width > 0) {
          saveCanvasPng(frz, "Magnifier");
          return;
        }
        var out = document.createElement("canvas");
        if (captureMagnifierFrame(out)) {
          saveCanvasPng(out, "Magnifier");
        } else {
          showToast(tr("camNotReady", "Camera not ready"), "", "warning");
        }
      });
    }

    startMagnifierCamera();
  }

  // =========================================================================
  // 7. MIRROR (FRONT CAMERA, FLIP, RING LIGHT, BRIGHTNESS, FREEZE, SNAPSHOT)
  // =========================================================================
  var mirrorState = {
    stream: null,
    mirrored: true,
    frozen: false,
    zoom: 1.0,
    brightness: 105,
    ringMode: "off", // off | soft | bright | warm
    errorMsg: ""
  };

  function stopMirror() {
    stopStream(mirrorState.stream);
    mirrorState.stream = null;
    mirrorState.frozen = false;
  }

  function applyMirrorStyle() {
    var vid = document.getElementById("oneoraMirrorVideo");
    var frame = document.getElementById("oneoraMirrorFrame");
    var flipX = mirrorState.mirrored ? -1 : 1;
    var transform = "scaleX(" + flipX + ") scale(" + mirrorState.zoom.toFixed(2) + ")";
    var filter = "brightness(" + mirrorState.brightness + "%)";
    if (vid) {
      vid.style.transform = transform;
      vid.style.filter = filter;
    }
    if (frame) {
      if (mirrorState.ringMode === "bright") {
        frame.style.boxShadow = "inset 0 0 0 18px rgba(255,255,255,0.96)";
      } else if (mirrorState.ringMode === "soft") {
        frame.style.boxShadow = "inset 0 0 0 14px rgba(255,255,255,0.68)";
      } else if (mirrorState.ringMode === "warm") {
        frame.style.boxShadow = "inset 0 0 0 16px rgba(255,232,190,0.92)";
      } else {
        frame.style.boxShadow = "none";
      }
    }
  }

  function startMirrorCamera() {
    stopMirror();
    if (!hasMediaDevices()) {
      mirrorState.errorMsg = tr("camUnsupported", "Front camera is not supported in this browser.");
      renderMirrorNotice();
      return;
    }
    mirrorState.errorMsg = "";
    renderMirrorNotice();

    navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "user" }, width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false
    }).then(function(stream) {
      if (activeSub !== "mirror") {
        stopStream(stream);
        return;
      }
      mirrorState.stream = stream;
      var vid = document.getElementById("oneoraMirrorVideo");
      if (vid) {
        vid.srcObject = stream;
        vid.play().catch(function() {});
      }
      applyMirrorStyle();
    }).catch(function(err) {
      var name = err && err.name ? err.name : "";
      mirrorState.errorMsg = (name === "NotAllowedError" || name === "PermissionDeniedError")
        ? tr("camPermDenied", "Camera permission denied. Please allow front camera access in settings.")
        : tr("mirrorError", "Front camera unavailable: ") + (err && err.message ? err.message : "No front camera detected");
      renderMirrorNotice();
    });
  }

  function renderMirrorNotice() {
    var box = document.getElementById("oneoraMirrorNotice");
    if (!box) return;
    if (mirrorState.errorMsg) {
      box.innerHTML =
        '<div class="p-3.5 rounded-2xl bg-[#FFE4E6] dark:bg-[#3B1822] border border-[#E11D48]/30 flex flex-wrap items-center justify-between gap-2 text-xs text-[#2B2236] dark:text-[#F5EEFF]">' +
          '<span>' + escHtml(mirrorState.errorMsg) + '</span>' +
          '<button type="button" id="oneoraMirrorRetryBtn" class="min-h-[44px] px-4 rounded-xl bg-[#5B3FD0] text-white font-extrabold">' + escHtml(tr("sensorRetryBtn", "Retry")) + '</button>' +
        '</div>';
      var r = document.getElementById("oneoraMirrorRetryBtn");
      if (r) r.addEventListener("click", startMirrorCamera);
    } else {
      box.innerHTML = "";
    }
  }

  function captureMirrorFrame(targetCanvas) {
    var vid = document.getElementById("oneoraMirrorVideo");
    if (!vid || !vid.videoWidth || !vid.videoHeight) return false;
    var vw = vid.videoWidth;
    var vh = vid.videoHeight;
    var cropW = vw / mirrorState.zoom;
    var cropH = vh / mirrorState.zoom;
    var sx = (vw - cropW) / 2;
    var sy = (vh - cropH) / 2;
    targetCanvas.width = vw;
    targetCanvas.height = vh;
    var ctx = targetCanvas.getContext("2d");
    ctx.save();
    ctx.filter = "brightness(" + mirrorState.brightness + "%)";
    if (mirrorState.mirrored) {
      ctx.translate(vw, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(vid, sx, sy, cropW, cropH, 0, 0, vw, vh);
    ctx.restore();
    return true;
  }

  function renderMirrorUi() {
    var host = document.getElementById("oneoraSensorsPanel");
    if (!host) return;
    host.innerHTML =
      '<div class="space-y-4">' +
        '<div id="oneoraMirrorNotice"></div>' +
        '<div id="oneoraMirrorFrame" class="rounded-3xl overflow-hidden bg-slate-950 border border-[var(--oneora-border)] relative aspect-[3/4] max-h-[480px] max-w-md mx-auto w-full flex items-center justify-center transition-shadow">' +
          '<video id="oneoraMirrorVideo" autoplay playsinline muted class="w-full h-full object-cover"></video>' +
          '<canvas id="oneoraMirrorFrozenCanvas" class="hidden w-full h-full object-cover"></canvas>' +
          '<div class="absolute top-3 left-3 px-3 py-1 rounded-xl bg-black/55 text-white text-xs font-extrabold backdrop-blur-sm">' +
            '<span id="oneoraMirrorModeLbl">' + escHtml(mirrorState.mirrored ? tr("mirrorMirrored", "Mirrored") : tr("mirrorTrueView", "True View")) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="p-4 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-3 max-w-2xl mx-auto">' +
          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
            '<div>' +
              '<div class="flex justify-between text-xs font-bold mb-1"><span>' + escHtml(tr("mirrorBrightLabel", "Brightness")) + '</span><span id="oneoraMirrorBrightVal" class="tabular-nums">' + mirrorState.brightness + '%</span></div>' +
              '<input id="oneoraMirrorBright" type="range" min="70" max="160" step="5" value="' + mirrorState.brightness + '" class="w-full accent-[#5B3FD0] min-h-[44px]"/>' +
            '</div>' +
            '<div>' +
              '<div class="flex justify-between text-xs font-bold mb-1"><span>' + escHtml(tr("mirrorZoomLabel", "Zoom")) + '</span><span id="oneoraMirrorZoomVal" class="tabular-nums">' + mirrorState.zoom.toFixed(1) + '×</span></div>' +
              '<input id="oneoraMirrorZoom" type="range" min="1" max="3" step="0.1" value="' + mirrorState.zoom + '" class="w-full accent-[#5B3FD0] min-h-[44px]"/>' +
            '</div>' +
          '</div>' +
          '<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">' +
            '<button type="button" id="oneoraMirrorRingBtn" class="min-h-[44px] px-3 rounded-2xl bg-[#5B3FD0] text-white text-xs font-extrabold whitespace-nowrap">' + escHtml(tr("mirrorLightBtn", "Ring Light: Off")) + '</button>' +
            '<button type="button" id="oneoraMirrorFlipBtn" class="min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] whitespace-nowrap">' + escHtml(tr("mirrorFlipBtn", "Flip View")) + '</button>' +
            '<button type="button" id="oneoraMirrorFreezeBtn" class="min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] whitespace-nowrap">' + escHtml(tr("magFreezeBtn", "Freeze")) + '</button>' +
            '<button type="button" id="oneoraMirrorShotBtn" class="min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] whitespace-nowrap">' + escHtml(tr("sensorSaveShotBtn", "Save Photo")) + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var bIn = document.getElementById("oneoraMirrorBright");
    var bVal = document.getElementById("oneoraMirrorBrightVal");
    if (bIn) bIn.addEventListener("input", function() {
      mirrorState.brightness = Number(bIn.value) || 100;
      if (bVal) bVal.textContent = mirrorState.brightness + "%";
      applyMirrorStyle();
    });

    var zIn = document.getElementById("oneoraMirrorZoom");
    var zVal = document.getElementById("oneoraMirrorZoomVal");
    if (zIn) zIn.addEventListener("input", function() {
      mirrorState.zoom = parseFloat(zIn.value) || 1;
      if (zVal) zVal.textContent = mirrorState.zoom.toFixed(1) + "×";
      applyMirrorStyle();
    });

    var ringBtn = document.getElementById("oneoraMirrorRingBtn");
    if (ringBtn) ringBtn.addEventListener("click", function() {
      haptic(8);
      var seq = ["off", "soft", "bright", "warm"];
      mirrorState.ringMode = seq[(seq.indexOf(mirrorState.ringMode) + 1) % seq.length];
      ringBtn.textContent = tr("mirrorLightPrefix", "Ring Light") + ": " + mirrorState.ringMode.toUpperCase();
      applyMirrorStyle();
    });

    var flipBtn = document.getElementById("oneoraMirrorFlipBtn");
    if (flipBtn) flipBtn.addEventListener("click", function() {
      haptic(8);
      mirrorState.mirrored = !mirrorState.mirrored;
      var lbl = document.getElementById("oneoraMirrorModeLbl");
      if (lbl) lbl.textContent = mirrorState.mirrored ? tr("mirrorMirrored", "Mirrored") : tr("mirrorTrueView", "True View");
      applyMirrorStyle();
    });

    var freezeBtn = document.getElementById("oneoraMirrorFreezeBtn");
    if (freezeBtn) freezeBtn.addEventListener("click", function() {
      haptic(10);
      var vid = document.getElementById("oneoraMirrorVideo");
      var frz = document.getElementById("oneoraMirrorFrozenCanvas");
      if (!mirrorState.frozen) {
        if (frz && captureMirrorFrame(frz)) {
          mirrorState.frozen = true;
          if (vid) vid.classList.add("hidden");
          frz.classList.remove("hidden");
          freezeBtn.textContent = tr("magUnfreezeBtn", "Unfreeze");
        }
      } else {
        mirrorState.frozen = false;
        if (vid) vid.classList.remove("hidden");
        if (frz) frz.classList.add("hidden");
        freezeBtn.textContent = tr("magFreezeBtn", "Freeze");
      }
    });

    var shotBtn = document.getElementById("oneoraMirrorShotBtn");
    if (shotBtn) shotBtn.addEventListener("click", function() {
      var frz = document.getElementById("oneoraMirrorFrozenCanvas");
      if (mirrorState.frozen && frz && frz.width > 0) {
        saveCanvasPng(frz, "Mirror");
        return;
      }
      var out = document.createElement("canvas");
      if (captureMirrorFrame(out)) {
        saveCanvasPng(out, "Mirror");
      } else {
        showToast(tr("camNotReady", "Camera not ready"), "", "warning");
      }
    });

    startMirrorCamera();
  }

  // =========================================================================
  // LIFECYCLE & MAIN SHELL
  // =========================================================================
  function stopAll() {
    stopCompass();
    stopMetalDetector();
    stopSoundMeter();
    stopLightMeter();
    stopFlashlight();
    stopMagnifier();
    stopMirror();
  }

  var SENSOR_TILES = [
    {
      id: "compass",
      title: "Compass",
      desc: "True magnetic heading and cardinal direction.",
      bg: "#D6E8FF", fg: "#1A4B8C",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>'
    },
    {
      id: "metal",
      title: "Metal Detector",
      desc: "Detect magnetic fields and metallic spikes nearby.",
      bg: "#FFF1A8", fg: "#6E5000",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m6 15-4-4 6.75-6.77a7.79 7.79 0 0 1 11 11L13 22l-4-4 6.39-6.36a2.14 2.14 0 0 0-3-3L6 15"/></svg>'
    },
    {
      id: "sound",
      title: "Sound Meter",
      desc: "Measure ambient noise levels in decibels.",
      bg: "#FFD6D6", fg: "#8E1B3B",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>'
    },
    {
      id: "light",
      title: "Light Meter",
      desc: "Check brightness levels in lux for reading & plants.",
      bg: "#FFE7C2", fg: "#804800",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/></svg>'
    },
    {
      id: "flashlight",
      title: "Flashlight & SOS",
      desc: "LED torch, screen light, strobe and SOS beacon.",
      bg: "#CFF3E2", fg: "#115E42",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6c0 2-2 2-2 4v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4V2h12z"/><line x1="6" y1="6" x2="18" y2="6"/></svg>'
    },
    {
      id: "magnifier",
      title: "Magnifier",
      desc: "Zoom camera with freeze frame and high contrast.",
      bg: "#EFEAFF", fg: "#5B3FD0",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>'
    },
    {
      id: "mirror",
      title: "Mirror",
      desc: "Front camera mirror with zoom and ring light.",
      bg: "#CFF5FA", fg: "#0C667E",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="10" r="7"/><path d="M12 17v5"/><path d="M8 22h8"/></svg>'
    }
  ];

  function renderActiveSub() {
    stopAll();
    if (activeSub === "compass") renderCompassUi();
    else if (activeSub === "metal") renderMetalUi();
    else if (activeSub === "sound") renderSoundUi();
    else if (activeSub === "light") renderLightUi();
    else if (activeSub === "flashlight") renderFlashlightUi();
    else if (activeSub === "magnifier") renderMagnifierUi();
    else if (activeSub === "mirror") renderMirrorUi();
  }

  function render(sub) {
    var root = document.getElementById("oneoraSensorsRoot");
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
          SENSOR_TILES.map(function(t) {
            return (
              '<button type="button" data-sensor-tile="' + t.id + '" class="oneora-tile-hub-card">' +
                '<div class="oneora-tile-hub-icon" style="background:' + t.bg + ';color:' + t.fg + '">' + t.icon + '</div>' +
                '<div class="oneora-tile-hub-title">' + escHtml(t.title) + '</div>' +
                '<div class="oneora-tile-hub-desc">' + escHtml(t.desc) + '</div>' +
              '</button>'
            );
          }).join("") +
        '</div>';

      root.querySelectorAll("[data-sensor-tile]").forEach(function(btn) {
        btn.addEventListener("click", function() {
          var next = btn.getAttribute("data-sensor-tile");
          if (next) {
            haptic("light");
            render(next);
          }
        });
      });
      mounted = true;
      return;
    }

    var meta = SENSOR_TILES.find(function(t) { return t.id === activeSub; }) || SENSOR_TILES[0];
    root.innerHTML =
      '<div class="space-y-4 pb-6">' +
        '<div class="oneora-subscreen-bar">' +
          '<button type="button" id="sensorsBackHubBtn" class="oneora-subscreen-back">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>' +
            '<span>Sensors</span>' +
          '</button>' +
          '<h3 class="text-[17px] font-extrabold text-[var(--oneora-text)] truncate">' + escHtml(meta.title) + '</h3>' +
        '</div>' +
        '<div id="oneoraSensorsPanel"></div>' +
      '</div>';

    var backBtn = document.getElementById("sensorsBackHubBtn");
    if (backBtn) {
      backBtn.addEventListener("click", function() {
        haptic("light");
        render("hub");
      });
    }

    renderActiveSub();
    mounted = true;
  }

  document.addEventListener("oneora:sectionchange", function(ev) {
    var sec = ev && ev.detail ? ev.detail.sectionId : "";
    if (sec !== "oneoraSensorsTool") {
      stopAll();
    }
  });

  document.addEventListener("oneora:langchange", function() {
    if (mounted) {
      var sec = document.getElementById("oneoraSensorsTool");
      if (sec && !sec.classList.contains("hidden")) render(activeSub);
    }
  });

  global.addEventListener("pagehide", stopAll);

  global.OneoraSensors = {
    render: render,
    isSubOpen: function() { return activeSub !== "hub"; },
    backToHub: function() { activeSub = "hub"; render("hub"); },
    stopAll: stopAll
  };
})(window);
