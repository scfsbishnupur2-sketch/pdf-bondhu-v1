/* ============================================================================
 * ONEORA Feature Reel — Stage 6
 * 10-second slow-motion looping showcase on Home (6 scenes × ~1.67s)
 * Pure HTML/CSS/SVG animated mock-ups — ZERO video files, 100% offline.
 * Respects IntersectionObserver visibility, tab visibility, section changes,
 * tap-to-pause, and prefers-reduced-motion. Localized in EN / BN / HI.
 * ============================================================================ */
(function (global) {
  "use strict";

  var LOOP_MS = 10000;
  var SCENE_COUNT = 6;
  var SCENE_MS = LOOP_MS / SCENE_COUNT; // ~1666.7ms

  function getLang() {
    try {
      if (global.OneoraI18n && typeof global.OneoraI18n.getLang === "function") {
        var l = String(global.OneoraI18n.getLang() || "en").slice(0, 2);
        if (l === "bn" || l === "hi" || l === "en") return l;
      }
      var s = localStorage.getItem("oneora_lang") || localStorage.getItem("app_lang") || "";
      if (s.indexOf("bn") === 0) return "bn";
      if (s.indexOf("hi") === 0) return "hi";
    } catch (e) {}
    return "en";
  }

  var COPY = {
    en: {
      heading: "See what ONEORA can do",
      sub: "Tap to pause · 10s offline preview",
      paused: "Paused",
      tryIt: "Open",
      reducedNote: "Motion reduced · tap scenes to preview",
      scenes: [
        { id: "scan", title: "Scan to PDF", cap: "Edge detection, straighten & crisp cleanup", tool: "pdfScanner", sub: "" },
        { id: "gps", title: "GPS Map Camera", cap: "Full-res photo with live stamp & ONEORA tag", tool: "oneoraCamToolsTool", sub: "gpscam" },
        { id: "pdf", title: "PDF Studio", cap: "Merge, split, compress, lock & sign offline", tool: "pdfMerge", sub: "" },
        { id: "passport", title: "Passport Photo", cap: "Auto-size sheets for exams, visa & ID", tool: "idCardMaker", sub: "" },
        { id: "emi", title: "EMI Report", cap: "Loan split, interest chart & instant PDF", tool: "oneoraFinCalcTool", sub: "emi" },
        { id: "games", title: "Play Zone", cap: "Relax with 17 offline pastel puzzle games", tool: "oneoraGamesTool", sub: "arrow_flow" }
      ],
      mock: {
        scanDoc: "CLEAN PDF",
        gpsLoc: "Kolkata, WB · 22.57° N",
        gpsTime: "10:24 AM · #001",
        pdfBadge: "Merged · 3 files",
        passSize: "35 × 45 mm",
        passReady: "Print-ready",
        emiTitle: "Monthly EMI",
        emiSub: "Principal 72% · Interest 28%",
        gamesTag: "New Puzzles"
      }
    },
    bn: {
      heading: "ONEORA দিয়ে কী কী করা যায়",
      sub: "থামাতে ট্যাপ করুন · ১০ সেকেন্ড প্রিভিউ",
      paused: "বিরতি",
      tryIt: "খুলুন",
      reducedNote: "অ্যানিমেশন কমানো আছে · দৃশ্য ট্যাপ করুন",
      scenes: [
        { id: "scan", title: "স্ক্যান টু PDF", cap: "পাতার কোণ শনাক্ত করে পরিষ্কার PDF", tool: "pdfScanner", sub: "" },
        { id: "gps", title: "GPS ম্যাপ ক্যামেরা", cap: "উচ্চ মানের ছবিতে স্ট্যাম্প ও ONEORA ট্যাগ", tool: "oneoraCamToolsTool", sub: "gpscam" },
        { id: "pdf", title: "PDF স্টুডিও", cap: "অফলাইনে মার্জ, স্প্লিট, কম্প্রেস ও সই", tool: "pdfMerge", sub: "" },
        { id: "passport", title: "পাসপোর্ট ছবি", cap: "ভিসা, পরীক্ষা ও আইডির সঠিক মাপে শিট", tool: "idCardMaker", sub: "" },
        { id: "emi", title: "EMI রিপোর্ট", cap: "ঋণ, সুদ চার্ট ও তাৎক্ষণিক PDF রিপোর্ট", tool: "oneoraFinCalcTool", sub: "emi" },
        { id: "games", title: "প্লে জোন", cap: "১৭টি অফলাইন প্যাস্টেল পাজল গেম খেলুন", tool: "oneoraGamesTool", sub: "arrow_flow" }
      ],
      mock: {
        scanDoc: "পরিষ্কার PDF",
        gpsLoc: "কলকাতা · 22.57° N",
        gpsTime: "10:24 AM · #001",
        pdfBadge: "মার্জ সম্পন্ন · ৩ ফাইল",
        passSize: "35 × 45 mm",
        passReady: "প্রিন্ট রেডি",
        emiTitle: "মাসিক EMI",
        emiSub: "আসল ৭২% · সুদ ২৮%",
        gamesTag: "নতুন পাজল"
      }
    },
    hi: {
      heading: "देखें ONEORA क्या कर सकता है",
      sub: "रोकने के लिए टैप करें · 10 सेकंड झलक",
      paused: "रुका हुआ",
      tryIt: "खोलें",
      reducedNote: "एनिमेशन कम है · दृश्य टैप करें",
      scenes: [
        { id: "scan", title: "स्कैन टू PDF", cap: "किनारे पहचानकर साफ़ और सीधा PDF", tool: "pdfScanner", sub: "" },
        { id: "gps", title: "GPS मैप कैमरा", cap: "फ़ुल-रेज़ फ़ोटो पर स्टैम्प व ONEORA टैग", tool: "oneoraCamToolsTool", sub: "gpscam" },
        { id: "pdf", title: "PDF स्टूडियो", cap: "ऑफ़लाइन मर्ज, स्प्लिट, कम्प्रेस और साइन", tool: "pdfMerge", sub: "" },
        { id: "passport", title: "पासपोर्ट फ़ोटो", cap: "वीज़ा, परीक्षा व आईडी के लिए सटीक शीट", tool: "idCardMaker", sub: "" },
        { id: "emi", title: "EMI रिपोर्ट", cap: "लोन, ब्याज चार्ट व तुरंत PDF रिपोर्ट", tool: "oneoraFinCalcTool", sub: "emi" },
        { id: "games", title: "प्ले ज़ोन", cap: "17 ऑफ़लाइन पेस्टल पज़ल गेम खेलें", tool: "oneoraGamesTool", sub: "arrow_flow" }
      ],
      mock: {
        scanDoc: "साफ़ PDF",
        gpsLoc: "कोलकाता · 22.57° N",
        gpsTime: "10:24 AM · #001",
        pdfBadge: "मर्ज पूर्ण · 3 फ़ाइल",
        passSize: "35 × 45 mm",
        passReady: "प्रिंट तैयार",
        emiTitle: "मासिक EMI",
        emiSub: "मूलधन 72% · ब्याज 28%",
        gamesTag: "नए पज़ल"
      }
    }
  };

  var ICONS = {
    scan: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><rect x="7" y="6" width="10" height="12" rx="1.5"/></svg>',
    gps: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    pdf: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
    passport: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="12" cy="10" r="3"/><path d="M7 18c1.5-2.5 8.5-2.5 10 0"/></svg>',
    emi: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>',
    games: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="3"/><path d="M6 12h4"/><path d="M8 10v4"/><circle cx="15.5" cy="12" r="1"/><circle cx="18" cy="10.5" r="1"/></svg>'
  };

  function esc(s) {
    return String(s != null ? s : "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function sceneMockHtml(id, mock) {
    if (id === "scan") {
      return '<div class="ofr-mock ofr-mock-scan">' +
        '<div class="ofr-scan-sheet">' +
          '<span class="ofr-corner tl"></span><span class="ofr-corner tr"></span>' +
          '<span class="ofr-corner bl"></span><span class="ofr-corner br"></span>' +
          '<div class="ofr-scan-lines"><i></i><i></i><i></i><i></i></div>' +
          '<div class="ofr-scan-laser"></div>' +
          '<span class="ofr-scan-pill">' + esc(mock.scanDoc) + '</span>' +
        '</div>' +
      '</div>';
    }
    if (id === "gps") {
      return '<div class="ofr-mock ofr-mock-gps">' +
        '<div class="ofr-gps-photo">' +
          '<div class="ofr-gps-sun"></div>' +
          '<div class="ofr-gps-hill h1"></div>' +
          '<div class="ofr-gps-hill h2"></div>' +
          '<div class="ofr-gps-stamp">' +
            '<img src="./icon.svg" alt="" width="20" height="20" class="ofr-gps-logo" />' +
            '<div class="ofr-gps-txt">' +
              '<strong>' + esc(mock.gpsLoc) + '</strong>' +
              '<span>' + esc(mock.gpsTime) + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }
    if (id === "pdf") {
      return '<div class="ofr-mock ofr-mock-pdf">' +
        '<div class="ofr-pdf-stack">' +
          '<div class="ofr-pdf-pg p1"><i></i><i></i><i></i></div>' +
          '<div class="ofr-pdf-pg p2"><i></i><i></i><i></i></div>' +
          '<div class="ofr-pdf-pg p3"><b>PDF</b><i></i><i></i></div>' +
          '<span class="ofr-pdf-chip">✓ ' + esc(mock.pdfBadge) + '</span>' +
        '</div>' +
      '</div>';
    }
    if (id === "passport") {
      return '<div class="ofr-mock ofr-mock-pass">' +
        '<div class="ofr-pass-sheet">' +
          '<div class="ofr-pass-frame"><div class="ofr-pass-head"></div><div class="ofr-pass-body"></div></div>' +
          '<div class="ofr-pass-frame f2"><div class="ofr-pass-head"></div><div class="ofr-pass-body"></div></div>' +
          '<span class="ofr-pass-tag">' + esc(mock.passSize) + ' · ' + esc(mock.passReady) + '</span>' +
        '</div>' +
      '</div>';
    }
    if (id === "emi") {
      return '<div class="ofr-mock ofr-mock-emi">' +
        '<div class="ofr-emi-card">' +
          '<div class="ofr-emi-donut"><span>72%</span></div>' +
          '<div class="ofr-emi-info">' +
            '<strong>' + esc(mock.emiTitle) + '</strong>' +
            '<div class="ofr-emi-bars"><i class="b1"></i><i class="b2"></i><i class="b3"></i></div>' +
            '<span>' + esc(mock.emiSub) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>';
    }
    return '<div class="ofr-mock ofr-mock-games">' +
      '<div class="ofr-gm-stage">' +
        '<span class="ofr-gm-tile t1">→</span>' +
        '<span class="ofr-gm-tile t2">▦</span>' +
        '<span class="ofr-gm-orb">64</span>' +
        '<span class="ofr-gm-tag">★ ' + esc(mock.gamesTag) + '</span>' +
      '</div>' +
    '</div>';
  }

  var state = {
    idx: 0,
    elapsedInScene: 0,
    userPaused: false,
    visible: false,
    onHome: true,
    reduced: false,
    rafId: 0,
    lastTs: 0,
    host: null,
    observer: null
  };

  try {
    state.reduced = !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (state.reduced) state.userPaused = true;
  } catch (e) {}

  function isPlaying() {
    return !state.userPaused && state.visible && state.onHome && !document.hidden;
  }

  function updateUI() {
    var host = state.host;
    if (!host) return;
    var scenes = host.querySelectorAll(".ofr-scene");
    scenes.forEach(function (el, i) {
      el.classList.toggle("is-active", i === state.idx);
    });
    var fills = host.querySelectorAll(".ofr-seg-fill");
    var pct = Math.max(0, Math.min(100, (state.elapsedInScene / SCENE_MS) * 100));
    fills.forEach(function (f, i) {
      if (i < state.idx) f.style.transform = "scaleX(1)";
      else if (i === state.idx) f.style.transform = "scaleX(" + (pct / 100).toFixed(3) + ")";
      else f.style.transform = "scaleX(0)";
    });
    var stage = host.querySelector(".ofr-stage");
    if (stage) {
      stage.classList.toggle("is-paused", !isPlaying());
    }
    var pauseBadge = host.querySelector("#ofrPauseBadge");
    if (pauseBadge) {
      pauseBadge.classList.toggle("is-show", state.userPaused);
    }
    var dot = host.querySelector("#ofrPlayToggle");
    if (dot) {
      dot.textContent = state.userPaused ? "▶" : "❚❚";
      dot.setAttribute("aria-label", state.userPaused ? "Play reel" : "Pause reel");
    }
  }

  function tick(ts) {
    if (!isPlaying()) {
      state.rafId = 0;
      state.lastTs = 0;
      updateUI();
      return;
    }
    if (!state.lastTs) state.lastTs = ts;
    var dt = Math.min(80, Math.max(0, ts - state.lastTs));
    state.lastTs = ts;
    state.elapsedInScene += dt;
    if (state.elapsedInScene >= SCENE_MS) {
      state.elapsedInScene = state.elapsedInScene - SCENE_MS;
      state.idx = (state.idx + 1) % SCENE_COUNT;
    }
    updateUI();
    state.rafId = requestAnimationFrame(tick);
  }

  function syncLoop() {
    if (isPlaying()) {
      if (!state.rafId) {
        state.lastTs = 0;
        state.rafId = requestAnimationFrame(tick);
      }
    } else if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
      state.lastTs = 0;
    }
    updateUI();
  }

  function render() {
    var host = document.getElementById("oneoraFeatureReelHost");
    if (!host) return;
    state.host = host;
    var c = COPY[getLang()] || COPY.en;

    var segHtml = c.scenes.map(function (s, i) {
      return '<button type="button" class="ofr-seg" data-ofr-seg="' + i + '" aria-label="' + esc(s.title) + '"><span class="ofr-seg-fill"></span></button>';
    }).join("");

    var scenesHtml = c.scenes.map(function (s, i) {
      return '<div class="ofr-scene ofr-bg-' + esc(s.id) + (i === state.idx ? " is-active" : "") + '" data-ofr-scene="' + i + '">' +
        '<div class="ofr-kenburns">' +
          '<div class="ofr-orb o1" aria-hidden="true"></div>' +
          '<div class="ofr-orb o2" aria-hidden="true"></div>' +
          sceneMockHtml(s.id, c.mock) +
        '</div>' +
        '<div class="ofr-caption-glass">' +
          '<div class="ofr-cap-icon" aria-hidden="true">' + (ICONS[s.id] || "") + '</div>' +
          '<div class="ofr-cap-text">' +
            '<div class="ofr-cap-title">' + esc(s.title) + '</div>' +
            '<div class="ofr-cap-sub">' + esc(s.cap) + '</div>' +
          '</div>' +
          '<button type="button" class="ofr-try-btn" data-ofr-tool="' + esc(s.tool) + '" data-ofr-sub="' + esc(s.sub) + '">' + esc(c.tryIt) + ' →</button>' +
        '</div>' +
      '</div>';
    }).join("");

    host.innerHTML =
      '<div class="ofr-card">' +
        '<div class="ofr-head">' +
          '<div class="ofr-head-left">' +
            '<img src="./icon.svg" alt="" width="24" height="24" class="ofr-head-logo" />' +
            '<div>' +
              '<h2 class="ofr-heading">' + esc(c.heading) + '</h2>' +
              '<p class="ofr-sub">' + esc(state.reduced ? c.reducedNote : c.sub) + '</p>' +
            '</div>' +
          '</div>' +
          '<button type="button" id="ofrPlayToggle" class="ofr-play-btn" aria-label="Pause reel">' + (state.userPaused ? "▶" : "❚❚") + '</button>' +
        '</div>' +
        '<div class="ofr-stage' + (state.reduced ? " is-reduced" : "") + '" role="region" aria-label="' + esc(c.heading) + '">' +
          '<div class="ofr-progress">' + segHtml + '</div>' +
          scenesHtml +
          '<div id="ofrPauseBadge" class="ofr-pause-badge' + (state.userPaused ? " is-show" : "") + '">❚❚ ' + esc(c.paused) + '</div>' +
        '</div>' +
      '</div>';

    var stage = host.querySelector(".ofr-stage");
    if (stage) {
      stage.addEventListener("click", function (ev) {
        if (ev.target.closest(".ofr-seg") || ev.target.closest(".ofr-try-btn")) return;
        state.userPaused = !state.userPaused;
        syncLoop();
      });
    }
    var pBtn = host.querySelector("#ofrPlayToggle");
    if (pBtn) {
      pBtn.addEventListener("click", function () {
        state.userPaused = !state.userPaused;
        syncLoop();
      });
    }
    host.querySelectorAll("[data-ofr-seg]").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        state.idx = parseInt(btn.getAttribute("data-ofr-seg"), 10) || 0;
        state.elapsedInScene = 0;
        updateUI();
      });
    });
    host.querySelectorAll("[data-ofr-tool]").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var tid = btn.getAttribute("data-ofr-tool");
        var sub = btn.getAttribute("data-ofr-sub") || "";
        try {
          if (typeof global.openOneoraTool === "function") {
            global.openOneoraTool(tid, sub ? { sub: sub } : undefined);
          }
        } catch (e) {}
      });
    });

    // IntersectionObserver — autoplay only when visible
    if (state.observer) {
      try { state.observer.disconnect(); } catch (e) {}
    }
    if ("IntersectionObserver" in global) {
      state.observer = new IntersectionObserver(function (entries) {
        state.visible = !!(entries[0] && entries[0].isIntersecting);
        syncLoop();
      }, { threshold: 0.25 });
      state.observer.observe(host);
    } else {
      state.visible = true;
    }
    syncLoop();
  }

  document.addEventListener("oneora:langchange", function () { render(); });
  document.addEventListener("oneora:sectionchange", function (ev) {
    var sec = ev && ev.detail ? ev.detail.sectionId : "";
    state.onHome = (sec === "homeDashboard");
    syncLoop();
  });
  document.addEventListener("visibilitychange", function () { syncLoop(); });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else {
    render();
  }

  global.OneoraFeatureReel = {
    render: render,
    goTo: function (i) { state.idx = Math.max(0, Math.min(SCENE_COUNT - 1, i || 0)); state.elapsedInScene = 0; updateUI(); },
    togglePause: function () { state.userPaused = !state.userPaused; syncLoop(); },
    getState: function () { return { idx: state.idx, paused: state.userPaused, playing: isPlaying(), visible: state.visible }; }
  };
})(window);
