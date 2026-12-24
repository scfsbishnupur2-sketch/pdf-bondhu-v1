/* ============================================================================
 * ONEORA Play Zone Plus — Stage 5
 * 6 Original Offline Glossy-Pastel Puzzle Games (EN / BN / HI)
 *   1. Arrow Flow   (arrow_flow) — directional slide-out logic puzzles
 *   2. Block Fit    (block_fit)  — 8×8 polyomino line & combo placer
 *   3. Math Grid    (math_grid)  — equation crossword tile solver
 *   4. Word Hunt    (word_hunt)  — EN / BN / HI themed word search
 *   5. Sudoku       (sudoku)     — 4 difficulties, notes & hints
 *   6. Tile Merge   (tile_merge) — pastel orb/gem slide-to-merge puzzle
 *
 * Shared engine: Web Audio soft SFX (toggle), haptics, first-launch tutorial,
 * daily challenge (date-seeded), stars (1-3), streak, local top-5 leaderboards,
 * auto-save & resume, calm 15-min "Take a break" reminder, rewardedHintHook.
 * ============================================================================ */
(function (global) {
  "use strict";

  var STORE_KEY = "oneora_games_plus_v1";
  var SOUND_KEY = "oneora_games_sound_v1";
  var HAPTIC_KEY = "oneora_games_haptic_v1";
  var BREAK_MS = 15 * 60 * 1000;
  var audioCtx = null;
  var activeCleanup = null;
  var sessionStartMs = Date.now();
  var breakDismissedAt = 0;

  var NEW_IDS = ["arrow_flow", "block_fit", "math_grid", "word_hunt", "sudoku", "tile_merge"];

  // --------------------------------------------------------------------------
  // I18N (EN / BN / HI)
  // --------------------------------------------------------------------------
  function getLang() {
    try {
      if (global.OneoraI18n && typeof global.OneoraI18n.getLang === "function") {
        var l = String(global.OneoraI18n.getLang() || "en").slice(0, 2);
        if (l === "bn" || l === "hi" || l === "en") return l;
      }
      var stored = localStorage.getItem("oneora_lang") || localStorage.getItem("app_lang") || "";
      if (stored.indexOf("bn") === 0) return "bn";
      if (stored.indexOf("hi") === 0) return "hi";
    } catch (e) {}
    return "en";
  }

  var STRINGS = {
    en: {
      newBadge: "New",
      newGamesSec: "New Puzzle Games",
      soundOn: "Sound On",
      soundOff: "Sound Off",
      daily: "Daily",
      level: "Level",
      moves: "Moves",
      score: "Score",
      best: "Best",
      streak: "Streak",
      stars: "Stars",
      undo: "Undo",
      hint: "Hint",
      reset: "Reset",
      newGame: "New",
      notes: "Notes",
      clear: "Clear",
      check: "Check",
      howToPlay: "How to play",
      gotIt: "Got it",
      playAgain: "Play again",
      nextLevel: "Next level",
      leaderboard: "Top scores",
      noScores: "No scores yet — play to set your first record.",
      solved: "Solved!",
      greatJob: "Well played!",
      gameOver: "No moves left",
      resumeSaved: "Resumed saved game",
      breakTitle: "Take a gentle break",
      breakBody: "You have been playing for a while. Rest your eyes, stretch, or sip some water.",
      breakOk: "Okay, got it",
      easy: "Easy",
      medium: "Medium",
      hard: "Hard",
      expert: "Expert",
      combo: "Combo",
      found: "Found",
      theme: "Theme",
      target: "Target",
      emptySlot: "Tap a tile below",
      hintGranted: "Hint highlighted!",
      noHint: "No hint available",
      undoDone: "Undone",
      winStreak: "day streak",
      dailyDone: "Daily done",
      arrowTitle: "Arrow Flow",
      arrowDesc: "Slide clear arrows off the board in the fewest moves.",
      arrowTut: "Tap any arrow whose straight path to the edge is completely clear. Arrows blocked by another arrow cannot move yet. Clear the whole board in fewer moves for 3 stars.",
      blockTitle: "Block Fit",
      blockDesc: "Fit pastel shapes to clear rows, columns & chain combos.",
      blockTut: "Tap a shape in the tray (or drag it) and place it on the 8×8 grid. Complete any full row or column to clear it and score combo streaks. The round ends when no piece fits.",
      mathTitle: "Math Grid",
      mathDesc: "Fill blank tiles to make every row & column equation true.",
      mathTut: "Tap an empty tile, then tap a number below to place it. Make every horizontal and vertical equation correct. Use Hint if you get stuck.",
      wordTitle: "Word Hunt",
      wordDesc: "Find hidden daily words in English, Bengali or Hindi.",
      wordTut: "Tap the first letter and then the last letter of a hidden word (horizontal, vertical or diagonal). You can switch between English, Bengali and Hindi anytime.",
      sudokuTitle: "Sudoku",
      sudokuDesc: "Classic 9×9 logic with 4 levels, pencil notes & hints.",
      sudokuTut: "Fill every row, column and 3×3 box with digits 1–9 without repeats. Toggle Notes to jot down small pencil candidates, or tap Hint to reveal a cell.",
      mergeTitle: "Tile Merge",
      mergeDesc: "Slide pastel orbs to fuse matching tiers into radiant gems.",
      mergeTut: "Swipe on the board (or use the arrow buttons / keyboard) to glide all orbs. Two matching orbs fuse into a higher tier orb. Reach the glowing Aura Orb or chase your best score!",
      blockedMsg: "Path blocked — clear the arrow in front first.",
      placeHint: "Select a shape below, then tap the grid.",
      wordTapEnd: "Now tap the last letter of the word.",
      wordWrong: "Not a hidden word — try again."
    },
    bn: {
      newBadge: "নতুন",
      newGamesSec: "নতুন পাজল গেম",
      soundOn: "সাউন্ড চালু",
      soundOff: "সাউন্ড বন্ধ",
      daily: "ডেইলি",
      level: "লেভেল",
      moves: "চাল",
      score: "স্কোর",
      best: "সেরা",
      streak: "ধারাবাহিকতা",
      stars: "তারা",
      undo: "পূর্বাবস্থা",
      hint: "ইঙ্গিত",
      reset: "রিসেট",
      newGame: "নতুন",
      notes: "নোট",
      clear: "মুছুন",
      check: "যাচাই",
      howToPlay: "কীভাবে খেলবেন",
      gotIt: "বুঝেছি",
      playAgain: "আবার খেলুন",
      nextLevel: "পরের লেভেল",
      leaderboard: "সেরা স্কোর",
      noScores: "এখনও কোনো স্কোর নেই — প্রথম রেকর্ড গড়ুন।",
      solved: "সমাধান হয়েছে!",
      greatJob: "দারুণ খেলেছেন!",
      gameOver: "আর কোনো চাল বাকি নেই",
      resumeSaved: "আগের খেলা চালু হয়েছে",
      breakTitle: "একটু বিরতি নিন",
      breakBody: "অনেকক্ষণ খেলছেন। চোখকে বিশ্রাম দিন, একটু পানি পান করুন।",
      breakOk: "ঠিক আছে",
      easy: "সহজ",
      medium: "মাঝারি",
      hard: "কঠিন",
      expert: "দক্ষ",
      combo: "কম্বো",
      found: "পাওয়া গেছে",
      theme: "বিষয়",
      target: "লক্ষ্য",
      emptySlot: "নিচের টাইল ট্যাপ করুন",
      hintGranted: "ইঙ্গিত দেখানো হয়েছে!",
      noHint: "ইঙ্গিত পাওয়া যায়নি",
      undoDone: "পিছিয়ে নেওয়া হয়েছে",
      winStreak: "দিনের ধারা",
      dailyDone: "ডেইলি সম্পন্ন",
      arrowTitle: "অ্যারো ফ্লো",
      arrowDesc: "সবচেয়ে কম চালে সব তীর বোর্ড থেকে বের করুন।",
      arrowTut: "যে তীরের সামনের পথ একদম ফাঁকা, সেটিতে ট্যাপ করলে তা বাইরে চলে যাবে। অন্য তীর আটকে থাকলে আগে সেটিকে সরান। কম চালে শেষ করলে ৩ তারা পাবেন।",
      blockTitle: "ব্লক ফিট",
      blockDesc: "আকৃতি বসিয়ে সারি ও কলাম মিলিয়ে কম্বো স্কোর করুন।",
      blockTut: "নিচে থেকে একটি আকৃতি বেছে ৮×৮ গ্রিডে বসান। সম্পূর্ণ সারি বা কলাম ভরে গেলে তা পরিষ্কার হবে এবং কম্বো বোনাস পাবেন।",
      mathTitle: "ম্যাথ গ্রিড",
      mathDesc: "ফাঁকা ঘরে সংখ্যা বসিয়ে সব সমীকরণ সত্য করুন।",
      mathTut: "একটি ফাঁকা ঘরে ট্যাপ করুন, তারপর নিচ থেকে সঠিক সংখ্যা বসান। প্রতিটি সারি ও কলামের হিসাব মিলিয়ে ফেলুন।",
      wordTitle: "ওয়ার্ড হান্ট",
      wordDesc: "ইংরেজি, বাংলা ও হিন্দিতে লুকানো শব্দ খুঁজুন।",
      wordTut: "শব্দের প্রথম অক্ষর এবং তারপর শেষ অক্ষরে ট্যাপ করুন (পাশাপাশি, ওপর-নিচ বা কোনাকুনি)। যেকোনো সময় ভাষা বদলাতে পারবেন।",
      sudokuTitle: "সুডোকু",
      sudokuDesc: "৪টি লেভেল, পেন্সিল নোট ও ইঙ্গিতসহ ৯×৯ ধাঁধা।",
      sudokuTut: "প্রতিটি সারি, কলাম ও ৩×৩ ঘরে ১–৯ সংখ্যা একবার করে বসান। সম্ভাব্য সংখ্যা লিখতে নোট চালু করুন।",
      mergeTitle: "টাইল মার্জ",
      mergeDesc: "একই রঙের অর্ব মিলিয়ে উজ্জ্বল রত্ন তৈরি করুন।",
      mergeTut: "বোর্ডে সোয়াইপ করুন বা তীর বোতাম ব্যবহার করুন। দুটি একই মানের অর্ব মিশে বড় অর্ব হবে।",
      blockedMsg: "পথ আটকে আছে — সামনের তীর আগে সরান।",
      placeHint: "নিচ থেকে একটি আকৃতি বেছে গ্রিডে ট্যাপ করুন।",
      wordTapEnd: "এবার শব্দের শেষ অক্ষরে ট্যাপ করুন।",
      wordWrong: "এটি লুকানো শব্দ নয় — আবার চেষ্টা করুন।"
    },
    hi: {
      newBadge: "नया",
      newGamesSec: "नए पज़ल गेम",
      soundOn: "ध्वनि चालू",
      soundOff: "ध्वनि बंद",
      daily: "डेली",
      level: "लेवल",
      moves: "चाल",
      score: "स्कोर",
      best: "सर्वश्रेष्ठ",
      streak: "स्ट्रीक",
      stars: "स्टार",
      undo: "पूर्ववत",
      hint: "संकेत",
      reset: "रीसेट",
      newGame: "नया",
      notes: "नोट्स",
      clear: "हटाएँ",
      check: "जाँचें",
      howToPlay: "कैसे खेलें",
      gotIt: "समझ गया",
      playAgain: "फिर खेलें",
      nextLevel: "अगला लेवल",
      leaderboard: "शीर्ष स्कोर",
      noScores: "अभी कोई स्कोर नहीं — पहला रिकॉर्ड बनाएँ।",
      solved: "हल हो गया!",
      greatJob: "शानदार!",
      gameOver: "कोई चाल नहीं बची",
      resumeSaved: "सहेजा हुआ गेम जारी है",
      breakTitle: "थोड़ा विश्राम करें",
      breakBody: "आप काफी देर से खेल रहे हैं। आँखों को आराम दें और पानी पिएँ।",
      breakOk: "ठीक है",
      easy: "आसान",
      medium: "मध्यम",
      hard: "कठिन",
      expert: "विशेषज्ञ",
      combo: "कॉम्बो",
      found: "मिले",
      theme: "विषय",
      target: "लक्ष्य",
      emptySlot: "नीचे टाइल चुनें",
      hintGranted: "संकेत दिखाया गया!",
      noHint: "संकेत उपलब्ध नहीं",
      undoDone: "वापस लिया गया",
      winStreak: "दिन की स्ट्रीक",
      dailyDone: "डेली पूर्ण",
      arrowTitle: "एरो फ़्लो",
      arrowDesc: "कम से कम चालों में सभी तीर बोर्ड से बाहर निकालें।",
      arrowTut: "जिस तीर के आगे का रास्ता खाली हो, उस पर टैप करें। यदि कोई तीर रास्ता रोके है तो पहले उसे हटाएँ। कम चालों पर 3 स्टार मिलेंगें।",
      blockTitle: "ब्लॉक फ़िट",
      blockDesc: "आकृतियाँ रखकर पंक्ति व स्तंभ हटाएँ और कॉम्बो बनाएँ।",
      blockTut: "नीचे से एक आकृति चुनें और 8×8 ग्रिड पर रखें। पूरी पंक्ति या स्तंभ भरने पर वह साफ़ हो जाएगी और कॉम्बो मिलेगा।",
      mathTitle: "मैथ ग्रिड",
      mathDesc: "खाली खानों में अंक भरकर सभी समीकरण सही करें।",
      mathTut: "खाली खाने पर टैप करें और नीचे से सही संख्या चुनें। हर पंक्ति और स्तंभ का समीकरण सही होना चाहिए।",
      wordTitle: "वर्ड हंट",
      wordDesc: "अंग्रेज़ी, बांग्ला व हिन्दी में छुपे शब्द खोजें।",
      wordTut: "किसी शब्द के पहले अक्षर और फिर अंतिम अक्षर पर टैप करें (आड़ा, खड़ा या तिरछा)। भाषा कभी भी बदल सकते हैं।",
      sudokuTitle: "सुडोकू",
      sudokuDesc: "4 स्तर, पेंसिल नोट्स और संकेत के साथ 9×9 पज़ल।",
      sudokuTut: "हर पंक्ति, स्तंभ और 3×3 बॉक्स में 1–9 तक अंक बिना दोहराए भरें। छोटे अंक लिखने के लिए नोट्स चालू करें।",
      mergeTitle: "टाइल मर्ज",
      mergeDesc: "समान रंग के ऑर्ब मिलाकर चमकते रत्न बनाएँ।",
      mergeTut: "बोर्ड पर स्वाइप करें या तीर बटन दबाएँ। दो समान ऑर्ब मिलकर बड़े ऑर्ब बनते हैं।",
      blockedMsg: "रास्ता बंद है — आगे वाला तीर पहले हटाएँ।",
      placeHint: "नीचे से आकृति चुनें, फिर ग्रिड पर टैप करें।",
      wordTapEnd: "अब शब्द के अंतिम अक्षर पर टैप करें।",
      wordWrong: "यह छुपा शब्द नहीं है — पुनः प्रयास करें।"
    }
  };

  function t(key, langOverride) {
    var l = langOverride || getLang();
    var dict = STRINGS[l] || STRINGS.en;
    return dict[key] != null ? dict[key] : (STRINGS.en[key] != null ? STRINGS.en[key] : key);
  }

  function esc(s) {
    return String(s != null ? s : "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // --------------------------------------------------------------------------
  // PERSISTENCE (localStorage only — 100% offline)
  // --------------------------------------------------------------------------
  function loadStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === "object") {
        parsed.best = parsed.best || {};
        parsed.boards = parsed.boards || {};
        parsed.stars = parsed.stars || {};
        parsed.tutorial = parsed.tutorial || {};
        parsed.saved = parsed.saved || {};
        parsed.daily = parsed.daily || {};
        parsed.streak = parsed.streak || { count: 0, lastDate: "" };
        return parsed;
      }
    } catch (e) {}
    return { best: {}, boards: {}, stars: {}, tutorial: {}, saved: {}, daily: {}, streak: { count: 0, lastDate: "" } };
  }

  function saveStore(st) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch (e) {}
  }

  function todayStr() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function hashSeed(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) || 1;
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var z = a;
      z = Math.imul(z ^ (z >>> 15), z | 1);
      z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
      return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
    };
  }

  function recordScore(gameId, score, meta) {
    var st = loadStore();
    var num = Math.max(0, Math.round(score || 0));
    var prev = st.best[gameId] || 0;
    var isBest = num > prev;
    if (isBest) st.best[gameId] = num;
    var arr = Array.isArray(st.boards[gameId]) ? st.boards[gameId] : [];
    arr.push({ s: num, d: todayStr(), m: meta || "" });
    arr.sort(function (a, b) { return b.s - a.s; });
    st.boards[gameId] = arr.slice(0, 5);
    // Daily streak update
    var td = todayStr();
    if (st.streak.lastDate !== td) {
      var yesterday = new Date(Date.now() - 86400000);
      var yd = yesterday.getFullYear() + "-" + String(yesterday.getMonth() + 1).padStart(2, "0") + "-" + String(yesterday.getDate()).padStart(2, "0");
      st.streak.count = (st.streak.lastDate === yd) ? (st.streak.count + 1) : 1;
      st.streak.lastDate = td;
    }
    saveStore(st);
    return { isBest: isBest, best: st.best[gameId], streak: st.streak.count };
  }

  function recordStars(key, stars) {
    var st = loadStore();
    var cur = st.stars[key] || 0;
    if (stars > cur) {
      st.stars[key] = stars;
      saveStore(st);
    }
    return st.stars[key];
  }

  function markDailyDone(gameId) {
    var st = loadStore();
    st.daily[gameId] = todayStr();
    saveStore(st);
  }

  function isDailyDone(gameId) {
    var st = loadStore();
    return st.daily[gameId] === todayStr();
  }

  function saveGameState(gameId, data) {
    var st = loadStore();
    if (data == null) delete st.saved[gameId];
    else st.saved[gameId] = data;
    saveStore(st);
  }

  function loadGameState(gameId) {
    var st = loadStore();
    return st.saved[gameId] || null;
  }

  // Future rewarded-ad hook (zero ads inside gameplay right now)
  var rewardedHintCallback = null;
  function rewardedHintHook(gameId, onGrant) {
    if (typeof rewardedHintCallback === "function") {
      try {
        rewardedHintCallback(gameId, onGrant);
        return;
      } catch (e) {}
    }
    if (typeof onGrant === "function") onGrant();
  }

  // --------------------------------------------------------------------------
  // SOFT WEB AUDIO & HAPTICS
  // --------------------------------------------------------------------------
  function isSoundOn() {
    try { return localStorage.getItem(SOUND_KEY) !== "0"; } catch (e) { return true; }
  }
  function toggleSound() {
    var next = !isSoundOn();
    try { localStorage.setItem(SOUND_KEY, next ? "1" : "0"); } catch (e) {}
    if (next) sfxTap();
    return next;
  }
  function isHapticOn() {
    try { return localStorage.getItem(HAPTIC_KEY) !== "0"; } catch (e) { return true; }
  }
  function haptic(kind) {
    if (!isHapticOn()) return;
    try {
      if (global.haptics && typeof global.haptics[kind] === "function") {
        global.haptics[kind]();
      } else if (typeof global.haptic === "function") {
        global.haptic(kind === "heavy" ? 28 : kind === "medium" ? 14 : 7);
      } else if (navigator && navigator.vibrate) {
        navigator.vibrate(kind === "heavy" ? 22 : kind === "medium" ? 12 : 6);
      }
    } catch (e) {}
  }

  function tone(freq, dur, type, vol, delayMs) {
    if (!isSoundOn()) return;
    try {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(function () {});
      var startAt = audioCtx.currentTime + (delayMs || 0) / 1000;
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, startAt);
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(vol || 0.08, startAt + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + (dur || 0.09));
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(startAt);
      osc.stop(startAt + (dur || 0.09) + 0.02);
    } catch (e) {}
  }

  function sfxTap() { tone(520, 0.05, "triangle", 0.06); haptic("light"); }
  function sfxSlide() { tone(610, 0.08, "sine", 0.07); tone(760, 0.07, "sine", 0.04, 45); haptic("light"); }
  function sfxCombo(level) {
    var base = 520 + Math.min(level || 1, 5) * 65;
    tone(base, 0.09, "sine", 0.08);
    tone(base * 1.25, 0.11, "sine", 0.07, 60);
    haptic("medium");
  }
  function sfxWin() {
    tone(523, 0.11, "sine", 0.09, 0);
    tone(659, 0.11, "sine", 0.09, 80);
    tone(784, 0.15, "sine", 0.09, 160);
    tone(1046, 0.22, "triangle", 0.08, 250);
    haptic("medium");
  }
  function sfxBad() { tone(240, 0.13, "triangle", 0.06); haptic("heavy"); }

  // --------------------------------------------------------------------------
  // SVG PREVIEW THUMBNAILS (tiny, crisp, offline, zero raster bloat)
  // --------------------------------------------------------------------------
  function getThumbnailSvg(gameId) {
    if (gameId === "arrow_flow") {
      return '<svg viewBox="0 0 120 72" width="120" height="72" aria-hidden="true">' +
        '<defs><linearGradient id="ogpAfBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#E7E0FF"/><stop offset="100%" stop-color="#D2E8FF"/></linearGradient></defs>' +
        '<rect width="120" height="72" rx="14" fill="url(#ogpAfBg)"/>' +
        '<g transform="translate(18,12)">' +
          '<rect x="0" y="0" width="24" height="22" rx="7" fill="#5B3FD0"/><path d="M8 11h8M13 7l4 4-4 4" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
          '<rect x="30" y="0" width="24" height="22" rx="7" fill="#0EA5E9"/><path d="M42 7v8M38 12l4 4 4-4" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
          '<rect x="60" y="0" width="24" height="22" rx="7" fill="#10B981"/><path d="M76 11h-8M71 7l-4 4 4 4" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
          '<rect x="0" y="26" width="24" height="22" rx="7" fill="#F59E0B"/><path d="M12 41v-8M8 36l4-4 4 4" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
          '<rect x="30" y="26" width="24" height="22" rx="7" fill="#EC4899"/><path d="M38 37h8M43 33l4 4-4 4" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
          '<rect x="60" y="26" width="24" height="22" rx="7" fill="#fff" opacity="0.65"/>' +
        '</g></svg>';
    }
    if (gameId === "block_fit") {
      return '<svg viewBox="0 0 120 72" width="120" height="72" aria-hidden="true">' +
        '<defs><linearGradient id="ogpBfBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#D7F5EA"/><stop offset="100%" stop-color="#CFE8FF"/></linearGradient></defs>' +
        '<rect width="120" height="72" rx="14" fill="url(#ogpBfBg)"/>' +
        '<g transform="translate(28,8)">' +
          '<rect x="0" y="0" width="14" height="14" rx="4" fill="#fff" opacity="0.75"/>' +
          '<rect x="16" y="0" width="14" height="14" rx="4" fill="#7C3AED"/>' +
          '<rect x="32" y="0" width="14" height="14" rx="4" fill="#7C3AED"/>' +
          '<rect x="48" y="0" width="14" height="14" rx="4" fill="#fff" opacity="0.75"/>' +
          '<rect x="0" y="16" width="14" height="14" rx="4" fill="#10B981"/>' +
          '<rect x="16" y="16" width="14" height="14" rx="4" fill="#10B981"/>' +
          '<rect x="32" y="16" width="14" height="14" rx="4" fill="#7C3AED"/>' +
          '<rect x="48" y="16" width="14" height="14" rx="4" fill="#F59E0B"/>' +
          '<rect x="0" y="32" width="14" height="14" rx="4" fill="#10B981"/>' +
          '<rect x="16" y="32" width="14" height="14" rx="4" fill="#fff" opacity="0.75"/>' +
          '<rect x="32" y="32" width="14" height="14" rx="4" fill="#F59E0B"/>' +
          '<rect x="48" y="32" width="14" height="14" rx="4" fill="#F59E0B"/>' +
          '<rect x="0" y="48" width="14" height="8" rx="3" fill="#EC4899" opacity="0.9"/>' +
          '<rect x="16" y="48" width="14" height="8" rx="3" fill="#EC4899" opacity="0.9"/>' +
          '<rect x="32" y="48" width="14" height="8" rx="3" fill="#EC4899" opacity="0.9"/>' +
          '<rect x="48" y="48" width="14" height="8" rx="3" fill="#fff" opacity="0.7"/>' +
        '</g></svg>';
    }
    if (gameId === "math_grid") {
      return '<svg viewBox="0 0 120 72" width="120" height="72" aria-hidden="true">' +
        '<defs><linearGradient id="ogpMgBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFF0C8"/><stop offset="100%" stop-color="#FFE0E8"/></linearGradient></defs>' +
        '<rect width="120" height="72" rx="14" fill="url(#ogpMgBg)"/>' +
        '<g transform="translate(13,16)" font-family="Inter,sans-serif" font-weight="800" font-size="11" text-anchor="middle">' +
          '<rect x="0" y="0" width="22" height="20" rx="6" fill="#fff"/><text x="11" y="14" fill="#5B3FD0">4</text>' +
          '<text x="29" y="14" fill="#B45309">+</text>' +
          '<rect x="36" y="0" width="22" height="20" rx="6" fill="#5B3FD0"/><text x="47" y="14" fill="#fff">?</text>' +
          '<text x="65" y="14" fill="#B45309">=</text>' +
          '<rect x="72" y="0" width="22" height="20" rx="6" fill="#fff"/><text x="83" y="14" fill="#115E42">9</text>' +
          '<rect x="0" y="25" width="94" height="14" rx="7" fill="#fff" opacity="0.75"/>' +
          '<text x="22" y="36" fill="#1A4B8C" font-size="9">6 − 2 = 4</text>' +
          '<text x="70" y="36" fill="#8E1B3B" font-size="9">3 × 3 = 9</text>' +
        '</g></svg>';
    }
    if (gameId === "word_hunt") {
      return '<svg viewBox="0 0 120 72" width="120" height="72" aria-hidden="true">' +
        '<defs><linearGradient id="ogpWhBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFE1EE"/><stop offset="100%" stop-color="#EDE3FF"/></linearGradient></defs>' +
        '<rect width="120" height="72" rx="14" fill="url(#ogpWhBg)"/>' +
        '<g font-family="Inter,sans-serif" font-weight="800" font-size="11" text-anchor="middle">' +
          '<rect x="18" y="13" width="84" height="16" rx="8" fill="#5B3FD0" opacity="0.18"/>' +
          '<text x="30" y="25" fill="#5B3FD0">S</text><text x="46" y="25" fill="#5B3FD0">U</text><text x="62" y="25" fill="#5B3FD0">N</text><text x="78" y="25" fill="#6B5D7A">P</text><text x="94" y="25" fill="#6B5D7A">Q</text>' +
          '<rect x="20" y="32" width="54" height="16" rx="8" fill="#10B981" opacity="0.24"/>' +
          '<text x="30" y="44" fill="#065F46">সূ</text><text x="46" y="44" fill="#065F46">র্য</text><text x="62" y="44" fill="#6B5D7A">ক</text><text x="78" y="44" fill="#6B5D7A">ম</text><text x="94" y="44" fill="#6B5D7A">ল</text>' +
          '<text x="30" y="61" fill="#8E1B3B">त</text><text x="46" y="61" fill="#8E1B3B">र</text><text x="62" y="61" fill="#6B5D7A">ज</text><text x="78" y="61" fill="#0C667E">A</text><text x="94" y="61" fill="#0C667E">R</text>' +
        '</g></svg>';
    }
    if (gameId === "sudoku") {
      return '<svg viewBox="0 0 120 72" width="120" height="72" aria-hidden="true">' +
        '<defs><linearGradient id="ogpSuBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#D7EEFF"/><stop offset="100%" stop-color="#E7E0FF"/></linearGradient></defs>' +
        '<rect width="120" height="72" rx="14" fill="url(#ogpSuBg)"/>' +
        '<rect x="33" y="9" width="54" height="54" rx="10" fill="#fff"/>' +
        '<g stroke="#C5B9DA" stroke-width="1">' +
          '<line x1="51" y1="9" x2="51" y2="63"/><line x1="69" y1="9" x2="69" y2="63"/>' +
          '<line x1="33" y1="27" x2="87" y2="27"/><line x1="33" y1="45" x2="87" y2="45"/>' +
        '</g>' +
        '<g font-family="Inter,sans-serif" font-weight="800" font-size="11" text-anchor="middle">' +
          '<text x="42" y="22" fill="#2B2236">5</text><text x="60" y="22" fill="#5B3FD0">3</text><text x="78" y="22" fill="#2B2236">7</text>' +
          '<text x="42" y="40" fill="#0284C7">9</text><text x="60" y="40" fill="#2B2236">6</text><text x="78" y="40" fill="#059669">4</text>' +
          '<text x="42" y="58" fill="#2B2236">1</text><text x="60" y="58" fill="#E11D48">8</text><text x="78" y="58" fill="#2B2236">2</text>' +
        '</g></svg>';
    }
    // tile_merge (pastel orb/gem theme)
    return '<svg viewBox="0 0 120 72" width="120" height="72" aria-hidden="true">' +
      '<defs><linearGradient id="ogpTmBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FCE4EC"/><stop offset="50%" stop-color="#EDE7F6"/><stop offset="100%" stop-color="#E0F7FA"/></linearGradient>' +
      '<radialGradient id="orbA" cx="35%" cy="30%" r="65%"><stop offset="0%" stop-color="#fff" stop-opacity="0.9"/><stop offset="100%" stop-color="#7C3AED"/></radialGradient>' +
      '<radialGradient id="orbB" cx="35%" cy="30%" r="65%"><stop offset="0%" stop-color="#fff" stop-opacity="0.9"/><stop offset="100%" stop-color="#10B981"/></radialGradient>' +
      '<radialGradient id="orbC" cx="35%" cy="30%" r="65%"><stop offset="0%" stop-color="#fff" stop-opacity="0.95"/><stop offset="100%" stop-color="#F59E0B"/></radialGradient></defs>' +
      '<rect width="120" height="72" rx="14" fill="url(#ogpTmBg)"/>' +
      '<circle cx="34" cy="36" r="16" fill="url(#orbB)"/><text x="34" y="40" text-anchor="middle" font-family="Inter,sans-serif" font-weight="800" font-size="11" fill="#fff">8</text>' +
      '<circle cx="62" cy="24" r="14" fill="url(#orbA)"/><text x="62" y="28" text-anchor="middle" font-family="Inter,sans-serif" font-weight="800" font-size="10" fill="#fff">16</text>' +
      '<circle cx="88" cy="40" r="19" fill="url(#orbC)"/><text x="88" y="44" text-anchor="middle" font-family="Inter,sans-serif" font-weight="800" font-size="12" fill="#fff">64</text>' +
      '</svg>';
  }

  function getCatalogMeta() {
    var l = getLang();
    return [
      { id: "arrow_flow", title: t("arrowTitle", l), desc: t("arrowDesc", l), bg: "#EFEAFF", fg: "#5B3FD0", badge: "→", grad: "linear-gradient(135deg,#5B3FD0 0%,#0EA5E9 100%)" },
      { id: "block_fit", title: t("blockTitle", l), desc: t("blockDesc", l), bg: "#CFF3E2", fg: "#115E42", badge: "▦", grad: "linear-gradient(135deg,#10B981 0%,#3B82F6 100%)" },
      { id: "math_grid", title: t("mathTitle", l), desc: t("mathDesc", l), bg: "#FFE7C2", fg: "#804800", badge: "+=", grad: "linear-gradient(135deg,#F59E0B 0%,#EC4899 100%)" },
      { id: "word_hunt", title: t("wordTitle", l), desc: t("wordDesc", l), bg: "#FFD6E7", fg: "#8E1B3B", badge: "ABC", grad: "linear-gradient(135deg,#EC4899 0%,#7C3AED 100%)" },
      { id: "sudoku", title: t("sudokuTitle", l), desc: t("sudokuDesc", l), bg: "#D6E8FF", fg: "#1A4B8C", badge: "9×9", grad: "linear-gradient(135deg,#2563EB 0%,#7C3AED 100%)" },
      { id: "tile_merge", title: t("mergeTitle", l), desc: t("mergeDesc", l), bg: "#E0F7FA", fg: "#0C667E", badge: "◉", grad: "linear-gradient(135deg,#06B6D4 0%,#F59E0B 100%)" }
    ];
  }

  // --------------------------------------------------------------------------
  // SHARED UI CHROME (Tutorial, Break Reminder, Top HUD, Leaderboard Drawer)
  // --------------------------------------------------------------------------
  function renderStars(n) {
    var out = "";
    for (var i = 1; i <= 3; i++) {
      out += '<span class="ogp-star ' + (i <= n ? "is-lit" : "") + '">★</span>';
    }
    return out;
  }

  function maybeBreakBannerHtml() {
    var now = Date.now();
    if (now - sessionStartMs >= BREAK_MS && now - breakDismissedAt >= BREAK_MS) {
      return '<div class="ogp-break-banner" id="ogpBreakBanner">' +
        '<div><strong>' + esc(t("breakTitle")) + '</strong><p>' + esc(t("breakBody")) + '</p></div>' +
        '<button type="button" id="ogpBreakOkBtn">' + esc(t("breakOk")) + '</button>' +
      '</div>';
    }
    return "";
  }

  function wireBreakBanner(host) {
    var btn = host.querySelector("#ogpBreakOkBtn");
    if (btn) {
      btn.addEventListener("click", function () {
        breakDismissedAt = Date.now();
        var el = host.querySelector("#ogpBreakBanner");
        if (el && el.parentNode) el.parentNode.removeChild(el);
      });
    }
  }

  function showTutorialIfNeeded(host, gameId, title, body, force) {
    var st = loadStore();
    if (!force && st.tutorial[gameId]) return;
    var existing = host.querySelector(".ogp-modal-scrim");
    if (existing) existing.parentNode.removeChild(existing);
    var scrim = document.createElement("div");
    scrim.className = "ogp-modal-scrim";
    scrim.innerHTML =
      '<div class="ogp-modal-card">' +
        '<div class="ogp-modal-thumb">' + getThumbnailSvg(gameId) + '</div>' +
        '<h4>' + esc(title) + '</h4>' +
        '<p>' + esc(body) + '</p>' +
        '<button type="button" class="ogp-primary-btn" id="ogpTutGotIt">' + esc(t("gotIt")) + '</button>' +
      '</div>';
    host.appendChild(scrim);
    scrim.querySelector("#ogpTutGotIt").addEventListener("click", function () {
      sfxTap();
      var s2 = loadStore();
      s2.tutorial[gameId] = true;
      saveStore(s2);
      if (scrim.parentNode) scrim.parentNode.removeChild(scrim);
    });
  }

  function showLeaderboardModal(host, gameId, title) {
    var st = loadStore();
    var arr = Array.isArray(st.boards[gameId]) ? st.boards[gameId] : [];
    var rows = arr.length
      ? arr.map(function (it, i) {
          return '<div class="ogp-lb-row"><span class="ogp-lb-rank">#' + (i + 1) + '</span><span class="ogp-lb-val">' + esc(it.s) + '</span><span class="ogp-lb-date">' + esc(it.m ? it.m + " · " : "") + esc(it.d) + '</span></div>';
        }).join("")
      : '<div class="ogp-lb-empty">' + esc(t("noScores")) + '</div>';
    var scrim = document.createElement("div");
    scrim.className = "ogp-modal-scrim";
    scrim.innerHTML =
      '<div class="ogp-modal-card">' +
        '<h4>' + esc(title) + ' · ' + esc(t("leaderboard")) + '</h4>' +
        '<div class="ogp-lb-meta">' + esc(t("best")) + ': <strong>' + esc(st.best[gameId] || 0) + '</strong> · ' + esc(t("streak")) + ': <strong>' + esc(st.streak.count || 0) + ' ' + esc(t("winStreak")) + '</strong></div>' +
        '<div class="ogp-lb-list">' + rows + '</div>' +
        '<button type="button" class="ogp-primary-btn" id="ogpLbClose">' + esc(t("gotIt")) + '</button>' +
      '</div>';
    host.appendChild(scrim);
    scrim.querySelector("#ogpLbClose").addEventListener("click", function () {
      if (scrim.parentNode) scrim.parentNode.removeChild(scrim);
    });
  }

  function chromeBarHtml(gameId, onDaily) {
    var sound = isSoundOn();
    var st = loadStore();
    var dailyDone = isDailyDone(gameId);
    return '<div class="ogp-chrome-bar">' +
      (onDaily ? '<button type="button" class="ogp-chip-btn ' + (dailyDone ? "is-done" : "") + '" id="ogpDailyBtn">📅 ' + esc(dailyDone ? t("dailyDone") : t("daily")) + '</button>' : '') +
      '<button type="button" class="ogp-chip-btn" id="ogpSoundToggle">' + (sound ? "🔊" : "🔇") + '</button>' +
      '<button type="button" class="ogp-chip-btn" id="ogpLbBtn">🏆 ' + esc(st.best[gameId] || 0) + '</button>' +
      '<button type="button" class="ogp-chip-btn" id="ogpHelpBtn">?</button>' +
    '</div>';
  }

  function wireChromeBar(host, gameId, title, tutKey, onDaily) {
    var sBtn = host.querySelector("#ogpSoundToggle");
    if (sBtn) sBtn.addEventListener("click", function () {
      var on = toggleSound();
      sBtn.textContent = on ? "🔊" : "🔇";
    });
    var hBtn = host.querySelector("#ogpHelpBtn");
    if (hBtn) hBtn.addEventListener("click", function () {
      sfxTap();
      showTutorialIfNeeded(host, gameId, title, t(tutKey), true);
    });
    var lBtn = host.querySelector("#ogpLbBtn");
    if (lBtn) lBtn.addEventListener("click", function () {
      sfxTap();
      showLeaderboardModal(host, gameId, title);
    });
    var dBtn = host.querySelector("#ogpDailyBtn");
    if (dBtn && typeof onDaily === "function") dBtn.addEventListener("click", function () {
      sfxTap();
      onDaily();
    });
  }

  function toastMsg(host, msg) {
    var el = host.querySelector("#ogpGameToast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(el._tid);
    el._tid = setTimeout(function () { el.classList.remove("is-show"); }, 1700);
  }

  // ==========================================================================
  // GAME 1: ARROW FLOW (guaranteed solvable by reverse-peeling construction)
  // ==========================================================================
  var DIRS = [
    { id: "R", dr: 0, dc: 1, sym: "→", color: "#5B3FD0" },
    { id: "D", dr: 1, dc: 0, sym: "↓", color: "#0EA5E9" },
    { id: "L", dr: 0, dc: -1, sym: "←", color: "#10B981" },
    { id: "U", dr: -1, dc: 0, sym: "↑", color: "#F59E0B" }
  ];

  function genArrowLevel(level, seedStr) {
    var size = level <= 2 ? 4 : level <= 5 ? 5 : 6;
    var rng = mulberry32(hashSeed(seedStr || ("arrow_L" + level)));
    // Build a guaranteed-solvable board: pick peel order; each placed arrow must have clear ray to edge from already-placed cells
    var grid = [];
    for (var r = 0; r < size; r++) {
      var row = [];
      for (var c = 0; c < size; c++) row.push(null);
      grid.push(row);
    }
    var targetCount = Math.min(size * size - 1, Math.floor(size * size * (0.68 + Math.min(level, 6) * 0.04)));
    var cells = [];
    for (var rr = 0; rr < size; rr++) for (var cc = 0; cc < size; cc++) cells.push([rr, cc]);

    function rayClear(g, r0, c0, dir) {
      var r = r0 + dir.dr, c = c0 + dir.dc;
      while (r >= 0 && r < size && c >= 0 && c < size) {
        if (g[r][c] !== null) return false;
        r += dir.dr; c += dir.dc;
      }
      return true;
    }

    var placed = 0;
    var guard = 0;
    while (placed < targetCount && guard < 400) {
      guard++;
      var empty = cells.filter(function (p) { return grid[p[0]][p[1]] === null; });
      if (!empty.length) break;
      var pick = empty[Math.floor(rng() * empty.length)];
      var validDirs = DIRS.filter(function (d) { return rayClear(grid, pick[0], pick[1], d); });
      if (!validDirs.length) continue;
      var dPick = validDirs[Math.floor(rng() * validDirs.length)];
      grid[pick[0]][pick[1]] = { dir: dPick.id, sym: dPick.sym, color: dPick.color };
      placed++;
    }
    return { size: size, grid: grid, total: placed };
  }

  function arrowDirById(id) {
    for (var i = 0; i < DIRS.length; i++) if (DIRS[i].id === id) return DIRS[i];
    return DIRS[0];
  }

  function isArrowClear(grid, r0, c0) {
    var cell = grid[r0][c0];
    if (!cell) return false;
    var d = arrowDirById(cell.dir);
    var size = grid.length;
    var r = r0 + d.dr, c = c0 + d.dc;
    while (r >= 0 && r < size && c >= 0 && c < size) {
      if (grid[r][c] !== null) return false;
      r += d.dr; c += d.dc;
    }
    return true;
  }

  function renderArrowFlow(host) {
    var saved = loadGameState("arrow_flow");
    var state = saved && saved.grid ? saved : { level: 1, daily: false, moves: 0, wrong: 0, hintCell: null, history: [] };
    if (!state.grid) {
      var lv = genArrowLevel(state.level, state.daily ? ("arrow_daily_" + todayStr()) : null);
      state.size = lv.size; state.grid = lv.grid; state.total = lv.total; state.moves = 0; state.wrong = 0; state.history = [];
    }

    function save() { saveGameState("arrow_flow", { level: state.level, daily: state.daily, size: state.size, grid: state.grid, total: state.total, moves: state.moves, wrong: state.wrong, history: state.history.slice(-20) }); }

    function remaining() {
      var n = 0;
      for (var r = 0; r < state.size; r++) for (var c = 0; c < state.size; c++) if (state.grid[r][c]) n++;
      return n;
    }

    function loadLevel(lvl, isDaily) {
      var lv = genArrowLevel(lvl, isDaily ? ("arrow_daily_" + todayStr()) : ("arrow_L" + lvl));
      state = { level: lvl, daily: !!isDaily, size: lv.size, grid: lv.grid, total: lv.total, moves: 0, wrong: 0, hintCell: null, history: [] };
      save();
      draw();
    }

    function draw(winInfo) {
      var rem = remaining();
      var gridHtml = "";
      for (var r = 0; r < state.size; r++) {
        for (var c = 0; c < state.size; c++) {
          var cell = state.grid[r][c];
          if (!cell) {
            gridHtml += '<div class="ogp-af-cell is-empty"></div>';
          } else {
            var isHint = state.hintCell && state.hintCell[0] === r && state.hintCell[1] === c;
            var clearNow = isArrowClear(state.grid, r, c);
            gridHtml += '<button type="button" class="ogp-af-cell is-filled ' + (isHint ? "is-hint" : "") + (clearNow ? " is-ready" : "") + '" data-r="' + r + '" data-c="' + c + '" style="--af-col:' + cell.color + '">' + esc(cell.sym) + '</button>';
          }
        }
      }
      var stStars = loadStore().stars["arrow_" + state.level] || 0;
      host.innerHTML =
        '<div class="ogp-shell">' +
          maybeBreakBannerHtml() +
          chromeBarHtml("arrow_flow", function () {}) +
          '<div class="ogp-stats-row">' +
            '<div class="ogp-stat"><span>' + esc(state.daily ? t("daily") : (t("level") + " " + state.level)) + '</span><strong>' + renderStars(stStars) + '</strong></div>' +
            '<div class="ogp-stat"><span>' + esc(t("moves")) + '</span><strong>' + state.moves + '</strong></div>' +
            '<div class="ogp-stat"><span>' + esc(t("clear")) + '</span><strong>' + (state.total - rem) + '/' + state.total + '</strong></div>' +
          '</div>' +
          '<div class="ogp-af-board" style="grid-template-columns:repeat(' + state.size + ',1fr)">' + gridHtml + '</div>' +
          '<div class="ogp-controls-row">' +
            '<button type="button" class="ogp-ctrl-btn" id="afUndoBtn" ' + (state.history.length ? "" : "disabled") + '>↩ ' + esc(t("undo")) + '</button>' +
            '<button type="button" class="ogp-ctrl-btn is-accent" id="afHintBtn">💡 ' + esc(t("hint")) + '</button>' +
            '<button type="button" class="ogp-ctrl-btn" id="afResetBtn">↻ ' + esc(t("reset")) + '</button>' +
          '</div>' +
          '<div class="ogp-lvl-strip">' +
            [1,2,3,4,5,6].map(function (n) {
              var s = loadStore().stars["arrow_" + n] || 0;
              return '<button type="button" class="ogp-lvl-pill ' + (!state.daily && state.level === n ? "is-active" : "") + '" data-lvl="' + n + '">' + n + (s ? "★".repeat(s) : "") + '</button>';
            }).join("") +
          '</div>' +
          '<div class="ogp-toast" id="ogpGameToast"></div>' +
          (winInfo ? '<div class="ogp-win-card"><div class="ogp-win-stars">' + renderStars(winInfo.stars) + '</div><h4>' + esc(t("solved")) + '</h4><p>' + esc(t("moves")) + ': ' + state.moves + ' · ' + esc(t("score")) + ': ' + winInfo.score + '</p><button type="button" class="ogp-primary-btn" id="afNextBtn">' + esc(t("nextLevel")) + ' →</button></div>' : '') +
        '</div>';

      wireBreakBanner(host);
      wireChromeBar(host, "arrow_flow", t("arrowTitle"), "arrowTut", function () { loadLevel(Math.max(3, state.level), true); });

      host.querySelectorAll(".ogp-af-cell.is-filled").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var r = parseInt(btn.getAttribute("data-r"), 10);
          var c = parseInt(btn.getAttribute("data-c"), 10);
          if (!state.grid[r][c]) return;
          if (!isArrowClear(state.grid, r, c)) {
            state.wrong++;
            sfxBad();
            btn.classList.remove("is-shake");
            void btn.offsetWidth;
            btn.classList.add("is-shake");
            toastMsg(host, t("blockedMsg"));
            save();
            return;
          }
          var d = arrowDirById(state.grid[r][c].dir);
          state.history.push({ r: r, c: c, cell: state.grid[r][c] });
          state.grid[r][c] = null;
          state.moves++;
          state.hintCell = null;
          sfxSlide();
          btn.style.transform = "translate(" + (d.dc * 90) + "px," + (d.dr * 90) + "px) scale(0.85)";
          btn.style.opacity = "0";
          setTimeout(function () {
            if (remaining() === 0) {
              var stars = state.wrong === 0 ? 3 : state.wrong <= 2 ? 2 : 1;
              var score = state.total * 20 + stars * 100 - state.wrong * 15;
              if (state.daily) markDailyDone("arrow_flow");
              else recordStars("arrow_" + state.level, stars);
              recordScore("arrow_flow", Math.max(50, score), state.daily ? "Daily" : ("L" + state.level));
              saveGameState("arrow_flow", null);
              sfxWin();
              draw({ stars: stars, score: Math.max(50, score) });
            } else {
              save();
              draw();
            }
          }, 155);
        });
      });

      var uBtn = host.querySelector("#afUndoBtn");
      if (uBtn) uBtn.addEventListener("click", function () {
        var last = state.history.pop();
        if (!last) return;
        state.grid[last.r][last.c] = last.cell;
        state.moves = Math.max(0, state.moves - 1);
        sfxTap();
        save();
        draw();
      });

      var hBtn = host.querySelector("#afHintBtn");
      if (hBtn) hBtn.addEventListener("click", function () {
        rewardedHintHook("arrow_flow", function () {
          for (var r = 0; r < state.size; r++) {
            for (var c = 0; c < state.size; c++) {
              if (state.grid[r][c] && isArrowClear(state.grid, r, c)) {
                state.hintCell = [r, c];
                sfxCombo(1);
                draw();
                toastMsg(host, t("hintGranted"));
                return;
              }
            }
          }
        });
      });

      var rBtn = host.querySelector("#afResetBtn");
      if (rBtn) rBtn.addEventListener("click", function () { sfxTap(); loadLevel(state.level, state.daily); });

      var nBtn = host.querySelector("#afNextBtn");
      if (nBtn) nBtn.addEventListener("click", function () { sfxTap(); loadLevel((state.level % 6) + 1, false); });

      host.querySelectorAll("[data-lvl]").forEach(function (b) {
        b.addEventListener("click", function () { sfxTap(); loadLevel(parseInt(b.getAttribute("data-lvl"), 10), false); });
      });
    }

    draw();
    showTutorialIfNeeded(host, "arrow_flow", t("arrowTitle"), t("arrowTut"), false);
  }

  // ==========================================================================
  // GAME 2: BLOCK FIT (8×8 polyomino line clearer with combos & streak)
  // ==========================================================================
  var SHAPES = [
    { cells: [[0,0]], color: "#EC4899" },
    { cells: [[0,0],[0,1]], color: "#0EA5E9" },
    { cells: [[0,0],[1,0]], color: "#0EA5E9" },
    { cells: [[0,0],[0,1],[0,2]], color: "#10B981" },
    { cells: [[0,0],[1,0],[2,0]], color: "#10B981" },
    { cells: [[0,0],[0,1],[1,0],[1,1]], color: "#F59E0B" },
    { cells: [[0,0],[1,0],[1,1]], color: "#7C3AED" },
    { cells: [[0,0],[0,1],[1,0]], color: "#7C3AED" },
    { cells: [[0,0],[0,1],[0,2],[1,1]], color: "#5B3FD0" },
    { cells: [[0,0],[0,1],[0,2],[0,3]], color: "#06B6D4" },
    { cells: [[0,0],[1,0],[2,0],[3,0]], color: "#06B6D4" },
    { cells: [[0,0],[1,0],[2,0],[2,1]], color: "#F43F5E" }
  ];

  function renderBlockFit(host) {
    var saved = loadGameState("block_fit");
    function emptyGrid() {
      var g = [];
      for (var r = 0; r < 8; r++) g.push(["","","","","","","",""]);
      return g;
    }
    function randomTray() {
      var out = [];
      for (var i = 0; i < 3; i++) {
        var s = SHAPES[Math.floor(Math.random() * SHAPES.length)];
        out.push({ cells: s.cells, color: s.color, used: false });
      }
      return out;
    }

    var state = saved && saved.grid ? saved : { grid: emptyGrid(), tray: randomTray(), score: 0, combo: 0, selected: 0 };
    if (typeof state.selected !== "number") state.selected = 0;

    function canPlace(shape, r0, c0) {
      if (!shape || shape.used) return false;
      for (var i = 0; i < shape.cells.length; i++) {
        var r = r0 + shape.cells[i][0];
        var c = c0 + shape.cells[i][1];
        if (r < 0 || r >= 8 || c < 0 || c >= 8) return false;
        if (state.grid[r][c]) return false;
      }
      return true;
    }

    function anyMoveLeft() {
      for (var tIdx = 0; tIdx < state.tray.length; tIdx++) {
        var sh = state.tray[tIdx];
        if (!sh || sh.used) continue;
        for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) if (canPlace(sh, r, c)) return true;
      }
      return false;
    }

    function save() { saveGameState("block_fit", state); }

    function placeAt(r0, c0) {
      var sh = state.tray[state.selected];
      if (!canPlace(sh, r0, c0)) { sfxBad(); return; }
      for (var i = 0; i < sh.cells.length; i++) {
        state.grid[r0 + sh.cells[i][0]][c0 + sh.cells[i][1]] = sh.color;
      }
      sh.used = true;
      state.score += sh.cells.length * 5;
      // Clear complete rows & columns
      var fullRows = [], fullCols = [];
      for (var r = 0; r < 8; r++) {
        if (state.grid[r].every(function (v) { return !!v; })) fullRows.push(r);
      }
      for (var c = 0; c < 8; c++) {
        var ok = true;
        for (var rr = 0; rr < 8; rr++) if (!state.grid[rr][c]) { ok = false; break; }
        if (ok) fullCols.push(c);
      }
      var lines = fullRows.length + fullCols.length;
      var flashMsg = "";
      if (lines > 0) {
        fullRows.forEach(function (rr) { for (var cc = 0; cc < 8; cc++) state.grid[rr][cc] = ""; });
        fullCols.forEach(function (cc) { for (var rr = 0; rr < 8; rr++) state.grid[rr][cc] = ""; });
        state.combo++;
        var bonus = lines * 40 + (lines > 1 ? lines * 25 : 0) + state.combo * 15;
        state.score += bonus;
        sfxCombo(state.combo);
        flashMsg = t("combo") + " ×" + state.combo + " · +" + bonus;
      } else {
        state.combo = 0;
        sfxSlide();
      }
      // Refill tray when all used
      if (state.tray.every(function (x) { return x.used; })) state.tray = randomTray();
      // Auto-select next available piece
      state.selected = state.tray.findIndex(function (x) { return !x.used; });
      if (state.selected < 0) state.selected = 0;
      var best = recordScore("block_fit", state.score, "");
      var over = !anyMoveLeft();
      if (over) { sfxBad(); saveGameState("block_fit", null); }
      else save();
      draw(over, flashMsg, best.best);
    }

    function miniShapeSvg(sh) {
      var maxR = 0, maxC = 0;
      sh.cells.forEach(function (p) { if (p[0] > maxR) maxR = p[0]; if (p[1] > maxC) maxC = p[1]; });
      var w = (maxC + 1) * 14 + 4;
      var h = (maxR + 1) * 14 + 4;
      var rects = sh.cells.map(function (p) {
        return '<rect x="' + (p[1] * 14 + 2) + '" y="' + (p[0] * 14 + 2) + '" width="12" height="12" rx="3" fill="' + sh.color + '"/>';
      }).join("");
      return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + rects + '</svg>';
    }

    function draw(over, flashMsg, bestOverride) {
      var best = typeof bestOverride === "number" ? bestOverride : (loadStore().best.block_fit || 0);
      var gridHtml = "";
      for (var r = 0; r < 8; r++) {
        for (var c = 0; c < 8; c++) {
          var col = state.grid[r][c];
          gridHtml += '<button type="button" class="ogp-bf-cell ' + (col ? "is-filled" : "") + '" data-r="' + r + '" data-c="' + c + '"' + (col ? ' style="background:' + col + '"' : "") + '></button>';
        }
      }
      var trayHtml = state.tray.map(function (sh, idx) {
        return '<button type="button" class="ogp-bf-piece ' + (sh.used ? "is-used" : "") + (!sh.used && state.selected === idx ? " is-selected" : "") + '" data-idx="' + idx + '"' + (sh.used ? " disabled" : "") + '>' +
          (sh.used ? "" : miniShapeSvg(sh)) + '</button>';
      }).join("");

      host.innerHTML =
        '<div class="ogp-shell">' +
          maybeBreakBannerHtml() +
          chromeBarHtml("block_fit", null) +
          '<div class="ogp-stats-row">' +
            '<div class="ogp-stat"><span>' + esc(t("score")) + '</span><strong>' + state.score + '</strong></div>' +
            '<div class="ogp-stat"><span>' + esc(t("best")) + '</span><strong>' + best + '</strong></div>' +
            '<div class="ogp-stat"><span>' + esc(t("combo")) + '</span><strong>×' + Math.max(1, state.combo) + '</strong></div>' +
          '</div>' +
          '<div class="ogp-bf-board" id="bfBoard">' + gridHtml + '</div>' +
          '<p class="ogp-mini-hint">' + esc(t("placeHint")) + '</p>' +
          '<div class="ogp-bf-tray">' + trayHtml + '</div>' +
          '<div class="ogp-controls-row">' +
            '<button type="button" class="ogp-ctrl-btn" id="bfResetBtn">↻ ' + esc(t("newGame")) + '</button>' +
          '</div>' +
          '<div class="ogp-toast" id="ogpGameToast"></div>' +
          (over ? '<div class="ogp-win-card"><h4>' + esc(t("gameOver")) + '</h4><p>' + esc(t("score")) + ': ' + state.score + ' · ' + esc(t("best")) + ': ' + best + '</p><button type="button" class="ogp-primary-btn" id="bfAgainBtn">' + esc(t("playAgain")) + '</button></div>' : '') +
        '</div>';

      wireBreakBanner(host);
      wireChromeBar(host, "block_fit", t("blockTitle"), "blockTut", null);
      if (flashMsg) toastMsg(host, flashMsg);

      host.querySelectorAll(".ogp-bf-piece").forEach(function (b) {
        b.addEventListener("click", function () {
          state.selected = parseInt(b.getAttribute("data-idx"), 10);
          sfxTap();
          save();
          draw(false, "");
        });
      });
      host.querySelectorAll(".ogp-bf-cell").forEach(function (b) {
        b.addEventListener("click", function () {
          var r = parseInt(b.getAttribute("data-r"), 10);
          var c = parseInt(b.getAttribute("data-c"), 10);
          placeAt(r, c);
        });
      });
      var resetFn = function () {
        sfxTap();
        state = { grid: emptyGrid(), tray: randomTray(), score: 0, combo: 0, selected: 0 };
        save();
        draw(false, "");
      };
      var rBtn = host.querySelector("#bfResetBtn"); if (rBtn) rBtn.addEventListener("click", resetFn);
      var aBtn = host.querySelector("#bfAgainBtn"); if (aBtn) aBtn.addEventListener("click", resetFn);
    }

    draw(false, "");
    showTutorialIfNeeded(host, "block_fit", t("blockTitle"), t("blockTut"), false);
  }

  // ==========================================================================
  // GAME 3: MATH GRID (verified 2×2 equation crossword, 3 difficulties)
  // ==========================================================================
  function evalOp(a, op, b) {
    if (op === "+") return a + b;
    if (op === "−") return a - b;
    return a * b;
  }

  function genMathGrid(diff, seedStr) {
    var rng = mulberry32(hashSeed(seedStr || ("mg_" + diff + "_" + Math.floor(Math.random() * 999999))));
    var maxN = diff === "easy" ? 9 : diff === "medium" ? 12 : 15;
    var ops = diff === "easy" ? ["+", "+"] : diff === "medium" ? ["+", "−"] : ["+", "×"];
    var opR1 = ops[Math.floor(rng() * ops.length)];
    var opR2 = ops[0];
    var a = 2 + Math.floor(rng() * (maxN - 2));
    var b = 1 + Math.floor(rng() * Math.min(8, maxN - 2));
    var c = 2 + Math.floor(rng() * (maxN - 2));
    var d = 1 + Math.floor(rng() * Math.min(7, maxN - 2));
    if (opR1 === "−" && a <= b) { var tmp = a; a = b + 2; b = tmp; }
    // Ensure positive column results
    var r1 = evalOp(a, opR1, b);
    var r2 = evalOp(c, opR2, d);
    var c1 = a + c;
    var c2 = b + d;
    var rt = r1 + r2;
    // Choose blanks based on difficulty
    var blanks = diff === "easy" ? ["b", "c", "rt"] : diff === "medium" ? ["a", "d", "r1", "c2"] : ["a", "b", "c", "d", "r2"];
    var solution = { a: a, b: b, c: c, d: d, r1: r1, r2: r2, c1: c1, c2: c2, rt: rt };
    var tiles = blanks.map(function (k) { return solution[k]; });
    // Shuffle tiles
    for (var i = tiles.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tx = tiles[i]; tiles[i] = tiles[j]; tiles[j] = tx;
    }
    return { opR1: opR1, opR2: opR2, solution: solution, blanks: blanks, tiles: tiles };
  }

  function renderMathGrid(host) {
    var diff = "easy";
    var isDaily = false;
    var puzzle = genMathGrid(diff);
    var filled = {};
    var selectedSlot = puzzle.blanks[0];
    var selectedTileIdx = -1;
    var moves = 0;

    function newPuzzle(d, daily) {
      diff = d || diff;
      isDaily = !!daily;
      puzzle = genMathGrid(diff, daily ? ("mg_daily_" + todayStr()) : null);
      filled = {};
      selectedSlot = puzzle.blanks[0];
      selectedTileIdx = -1;
      moves = 0;
      draw();
    }

    function cellHtml(key) {
      var isBlank = puzzle.blanks.indexOf(key) >= 0;
      if (!isBlank) {
        return '<div class="ogp-mg-cell is-fixed">' + puzzle.solution[key] + '</div>';
      }
      var val = filled[key];
      var isSel = selectedSlot === key;
      var ok = val !== undefined && val === puzzle.solution[key];
      return '<button type="button" class="ogp-mg-cell is-blank ' + (isSel ? "is-sel" : "") + (val !== undefined ? (ok ? " is-ok" : " is-wrong") : "") + '" data-slot="' + key + '">' + (val !== undefined ? val : "?") + '</button>';
    }

    function draw(won) {
      var usedIdx = {};
      var usedList = Object.keys(filled);
      // Map filled values cleanly
      var avail = puzzle.tiles.map(function (v) { return { v: v, used: false }; });
      usedList.forEach(function (k) {
        var idx = avail.findIndex(function (x) { return !x.used && x.v === filled[k]; });
        if (idx >= 0) avail[idx].used = true;
      });
      var board =
        '<div class="ogp-mg-grid">' +
          cellHtml("a") + '<div class="ogp-mg-op">' + puzzle.opR1 + '</div>' + cellHtml("b") + '<div class="ogp-mg-op">=</div>' + cellHtml("r1") +
          '<div class="ogp-mg-op">+</div><div></div><div class="ogp-mg-op">+</div><div></div><div class="ogp-mg-op">+</div>' +
          cellHtml("c") + '<div class="ogp-mg-op">' + puzzle.opR2 + '</div>' + cellHtml("d") + '<div class="ogp-mg-op">=</div>' + cellHtml("r2") +
          '<div class="ogp-mg-op">=</div><div></div><div class="ogp-mg-op">=</div><div></div><div class="ogp-mg-op">=</div>' +
          cellHtml("c1") + '<div class="ogp-mg-op">+</div>' + cellHtml("c2") + '<div class="ogp-mg-op">=</div>' + cellHtml("rt") +
        '</div>';

      var bank = avail.map(function (item, idx) {
        return '<button type="button" class="ogp-mg-tile ' + (item.used ? "is-used" : "") + (selectedTileIdx === idx ? " is-sel" : "") + '" data-tval="' + item.v + '" data-tidx="' + idx + '"' + (item.used ? " disabled" : "") + '>' + item.v + '</button>';
      }).join("");

      host.innerHTML =
        '<div class="ogp-shell">' +
          maybeBreakBannerHtml() +
          chromeBarHtml("math_grid", function () {}) +
          '<div class="ogp-lvl-strip">' +
            ["easy","medium","hard"].map(function (d) {
              return '<button type="button" class="ogp-lvl-pill ' + (!isDaily && diff === d ? "is-active" : "") + '" data-diff="' + d + '">' + esc(t(d)) + '</button>';
            }).join("") +
          '</div>' +
          board +
          '<p class="ogp-mini-hint">' + esc(t("emptySlot")) + '</p>' +
          '<div class="ogp-mg-bank">' + bank + '</div>' +
          '<div class="ogp-controls-row">' +
            '<button type="button" class="ogp-ctrl-btn" id="mgClearBtn">✕ ' + esc(t("clear")) + '</button>' +
            '<button type="button" class="ogp-ctrl-btn is-accent" id="mgHintBtn">💡 ' + esc(t("hint")) + '</button>' +
            '<button type="button" class="ogp-ctrl-btn" id="mgNewBtn">↻ ' + esc(t("newGame")) + '</button>' +
          '</div>' +
          '<div class="ogp-toast" id="ogpGameToast"></div>' +
          (won ? '<div class="ogp-win-card"><div class="ogp-win-stars">' + renderStars(won.stars) + '</div><h4>' + esc(t("solved")) + '</h4><p>' + esc(t("score")) + ': ' + won.score + '</p><button type="button" class="ogp-primary-btn" id="mgAgainBtn">' + esc(t("nextLevel")) + ' →</button></div>' : '') +
        '</div>';

      wireBreakBanner(host);
      wireChromeBar(host, "math_grid", t("mathTitle"), "mathTut", function () { newPuzzle("medium", true); });

      host.querySelectorAll("[data-diff]").forEach(function (b) {
        b.addEventListener("click", function () { sfxTap(); newPuzzle(b.getAttribute("data-diff"), false); });
      });
      host.querySelectorAll("[data-slot]").forEach(function (b) {
        b.addEventListener("click", function () {
          selectedSlot = b.getAttribute("data-slot");
          sfxTap();
          draw();
        });
      });
      host.querySelectorAll(".ogp-mg-tile").forEach(function (b) {
        b.addEventListener("click", function () {
          if (!selectedSlot) return;
          var val = parseInt(b.getAttribute("data-tval"), 10);
          filled[selectedSlot] = val;
          moves++;
          if (val === puzzle.solution[selectedSlot]) sfxCombo(1); else sfxTap();
          // Advance to next blank
          var nextEmpty = puzzle.blanks.find(function (k) { return filled[k] === undefined; });
          if (nextEmpty) selectedSlot = nextEmpty;
          var allDone = puzzle.blanks.every(function (k) { return filled[k] === puzzle.solution[k]; });
          if (allDone) {
            var bonus = diff === "hard" ? 260 : diff === "medium" ? 180 : 120;
            var stars = moves <= puzzle.blanks.length + 1 ? 3 : moves <= puzzle.blanks.length + 3 ? 2 : 1;
            if (isDaily) markDailyDone("math_grid");
            recordScore("math_grid", bonus + stars * 40, isDaily ? "Daily" : t(diff));
            sfxWin();
            draw({ stars: stars, score: bonus + stars * 40 });
          } else draw();
        });
      });
      var cBtn = host.querySelector("#mgClearBtn");
      if (cBtn) cBtn.addEventListener("click", function () { if (selectedSlot) { delete filled[selectedSlot]; sfxTap(); draw(); } });
      var hBtn = host.querySelector("#mgHintBtn");
      if (hBtn) hBtn.addEventListener("click", function () {
        rewardedHintHook("math_grid", function () {
          var target = puzzle.blanks.find(function (k) { return filled[k] !== puzzle.solution[k]; });
          if (!target) return;
          filled[target] = puzzle.solution[target];
          sfxCombo(2);
          toastMsg(host, t("hintGranted"));
          var allDone = puzzle.blanks.every(function (k) { return filled[k] === puzzle.solution[k]; });
          if (allDone) {
            recordScore("math_grid", 140, "Hint");
            sfxWin();
            draw({ stars: 2, score: 140 });
          } else draw();
        });
      });
      var nBtn = host.querySelector("#mgNewBtn"); if (nBtn) nBtn.addEventListener("click", function () { sfxTap(); newPuzzle(diff, false); });
      var aBtn = host.querySelector("#mgAgainBtn"); if (aBtn) aBtn.addEventListener("click", function () { sfxTap(); newPuzzle(diff, false); });
    }

    draw();
    showTutorialIfNeeded(host, "math_grid", t("mathTitle"), t("mathTut"), false);
  }

  // ==========================================================================
  // GAME 4: WORD HUNT (EN / BN / HI with grapheme-safe splitting & daily theme)
  // ==========================================================================
  var WORD_BANKS = {
    en: {
      themes: [
        { name: "Nature", words: ["SUN", "RIVER", "LEAF", "RAIN", "CLOUD", "TREE"] },
        { name: "Home", words: ["LAMP", "BOOK", "DOOR", "WALL", "DESK", "CUP"] },
        { name: "India", words: ["LOTUS", "PEACOCK", "MANGO", "RICE", "TEA", "KITE"] }
      ],
      fill: "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")
    },
    bn: {
      themes: [
        { name: "প্রকৃতি", words: ["জল", "নদী", "মেঘ", "ফুল", "গাছ", "চাঁদ"] },
        { name: "পরিবার", words: ["মা", "বাবা", "ঘর", "বই", "চা", "আলো"] },
        { name: "ভারত", words: ["আম", "ধান", "পদ্ম", "দেশ", "মন", "রং"] }
      ],
      fill: ["ক","খ","গ","ঘ","চ","ছ","জ","ট","ড","ত","দ","ন","প","ফ","ব","ভ","ম","য","র","ল","শ","স","হ"]
    },
    hi: {
      themes: [
        { name: "प्रकृति", words: ["जल", "वन", "फूल", "धूप", "हवा", "नदी"] },
        { name: "घर", words: ["घर", "दीप", "मन", "दिन", "रात", "चाय"] },
        { name: "भारत", words: ["आम", "कमल", "देश", "रंग", "फल", "गमला"] }
      ],
      fill: ["क","ख","ग","घ","च","ज","ट","ड","त","द","न","प","ब","भ","म","य","र","ल","व","श","स","ह"]
    }
  };

  function splitGraphemes(str) {
    try {
      if (typeof Intl !== "undefined" && Intl.Segmenter) {
        var seg = new Intl.Segmenter("en", { granularity: "grapheme" });
        return Array.from(seg.segment(str), function (s) { return s.segment; });
      }
    } catch (e) {}
    // Fallback combine Indic vowel signs / virama with preceding base char
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var ch = str[i];
      var code = str.charCodeAt(i);
      if (out.length && ((code >= 0x0980 && code <= 0x0983) || (code >= 0x09BC && code <= 0x09D7) || (code >= 0x0900 && code <= 0x0903) || (code >= 0x093A && code <= 0x094F))) {
        out[out.length - 1] += ch;
      } else {
        out.push(ch);
      }
    }
    return out;
  }

  function genWordHunt(lang, seedStr) {
    var bank = WORD_BANKS[lang] || WORD_BANKS.en;
    var rng = mulberry32(hashSeed(seedStr || ("wh_" + lang + "_" + todayStr())));
    var theme = bank.themes[Math.floor(rng() * bank.themes.length)];
    var size = 7;
    var grid = [];
    for (var r = 0; r < size; r++) {
      var row = [];
      for (var c = 0; c < size; c++) row.push("");
      grid.push(row);
    }
    var dirs = [[0,1],[1,0],[1,1]];
    var placedWords = [];
    theme.words.forEach(function (word) {
      var chars = splitGraphemes(word);
      if (chars.length > size) return;
      for (var tries = 0; tries < 60; tries++) {
        var d = dirs[Math.floor(rng() * dirs.length)];
        var r0 = Math.floor(rng() * size);
        var c0 = Math.floor(rng() * size);
        var rEnd = r0 + d[0] * (chars.length - 1);
        var cEnd = c0 + d[1] * (chars.length - 1);
        if (rEnd < 0 || rEnd >= size || cEnd < 0 || cEnd >= size) continue;
        var ok = true;
        for (var i = 0; i < chars.length; i++) {
          var existing = grid[r0 + d[0] * i][c0 + d[1] * i];
          if (existing && existing !== chars[i]) { ok = false; break; }
        }
        if (!ok) continue;
        var coords = [];
        for (var j = 0; j < chars.length; j++) {
          var rr = r0 + d[0] * j, cc = c0 + d[1] * j;
          grid[rr][cc] = chars[j];
          coords.push(rr + "," + cc);
        }
        placedWords.push({ word: word, coords: coords, found: false });
        break;
      }
    });
    for (var r2 = 0; r2 < size; r2++) {
      for (var c2 = 0; c2 < size; c2++) {
        if (!grid[r2][c2]) grid[r2][c2] = bank.fill[Math.floor(rng() * bank.fill.length)];
      }
    }
    return { lang: lang, theme: theme.name, size: size, grid: grid, words: placedWords };
  }

  function renderWordHunt(host) {
    var lang = getLang();
    var p = genWordHunt(lang, "wh_daily_" + lang + "_" + todayStr());
    var startCell = null;
    var hintKey = null;
    var hintsUsed = 0;

    function regenerate(nextLang, randomSeed) {
      lang = nextLang || lang;
      p = genWordHunt(lang, randomSeed ? ("wh_" + lang + "_" + Date.now()) : ("wh_daily_" + lang + "_" + todayStr()));
      startCell = null;
      hintKey = null;
      hintsUsed = 0;
      draw();
    }

    function cellIsFound(r, c) {
      var k = r + "," + c;
      return p.words.some(function (w) { return w.found && w.coords.indexOf(k) >= 0; });
    }

    function draw(won) {
      var foundCount = p.words.filter(function (w) { return w.found; }).length;
      var gridHtml = "";
      for (var r = 0; r < p.size; r++) {
        for (var c = 0; c < p.size; c++) {
          var k = r + "," + c;
          var isStart = startCell && startCell[0] === r && startCell[1] === c;
          var isFound = cellIsFound(r, c);
          var isHint = hintKey === k;
          gridHtml += '<button type="button" class="ogp-wh-cell ' + (isStart ? "is-start" : "") + (isFound ? " is-found" : "") + (isHint ? " is-hint" : "") + '" data-r="' + r + '" data-c="' + c + '">' + esc(p.grid[r][c]) + '</button>';
        }
      }
      var listHtml = p.words.map(function (w) {
        return '<span class="ogp-wh-word ' + (w.found ? "is-found" : "") + '">' + esc(w.word) + '</span>';
      }).join("");

      host.innerHTML =
        '<div class="ogp-shell">' +
          maybeBreakBannerHtml() +
          chromeBarHtml("word_hunt", function () {}) +
          '<div class="ogp-lvl-strip">' +
            [["en","English"],["bn","বাংলা"],["hi","हिन्दी"]].map(function (x) {
              return '<button type="button" class="ogp-lvl-pill ' + (lang === x[0] ? "is-active" : "") + '" data-wl="' + x[0] + '">' + x[1] + '</button>';
            }).join("") +
          '</div>' +
          '<div class="ogp-stats-row">' +
            '<div class="ogp-stat"><span>' + esc(t("theme")) + '</span><strong>' + esc(p.theme) + '</strong></div>' +
            '<div class="ogp-stat"><span>' + esc(t("found")) + '</span><strong>' + foundCount + '/' + p.words.length + '</strong></div>' +
          '</div>' +
          '<div class="ogp-wh-board" style="grid-template-columns:repeat(' + p.size + ',1fr)">' + gridHtml + '</div>' +
          '<div class="ogp-wh-words">' + listHtml + '</div>' +
          '<div class="ogp-controls-row">' +
            '<button type="button" class="ogp-ctrl-btn is-accent" id="whHintBtn">💡 ' + esc(t("hint")) + '</button>' +
            '<button type="button" class="ogp-ctrl-btn" id="whNewBtn">↻ ' + esc(t("newGame")) + '</button>' +
          '</div>' +
          '<div class="ogp-toast" id="ogpGameToast"></div>' +
          (won ? '<div class="ogp-win-card"><div class="ogp-win-stars">' + renderStars(won.stars) + '</div><h4>' + esc(t("solved")) + '</h4><p>' + esc(t("score")) + ': ' + won.score + '</p><button type="button" class="ogp-primary-btn" id="whAgainBtn">' + esc(t("playAgain")) + '</button></div>' : '') +
        '</div>';

      wireBreakBanner(host);
      wireChromeBar(host, "word_hunt", t("wordTitle"), "wordTut", function () { regenerate(lang, false); });

      host.querySelectorAll("[data-wl]").forEach(function (b) {
        b.addEventListener("click", function () { sfxTap(); regenerate(b.getAttribute("data-wl"), false); });
      });
      host.querySelectorAll(".ogp-wh-cell").forEach(function (b) {
        b.addEventListener("click", function () {
          var r = parseInt(b.getAttribute("data-r"), 10);
          var c = parseInt(b.getAttribute("data-c"), 10);
          if (!startCell) {
            startCell = [r, c];
            sfxTap();
            toastMsg(host, t("wordTapEnd"));
            draw();
            return;
          }
          var sk = startCell[0] + "," + startCell[1];
          var ek = r + "," + c;
          startCell = null;
          var hit = p.words.find(function (w) {
            if (w.found) return false;
            return (w.coords[0] === sk && w.coords[w.coords.length - 1] === ek) ||
                   (w.coords[w.coords.length - 1] === sk && w.coords[0] === ek);
          });
          if (hit) {
            hit.found = true;
            hintKey = null;
            sfxCombo(2);
            var done = p.words.every(function (w) { return w.found; });
            if (done) {
              var stars = hintsUsed === 0 ? 3 : hintsUsed === 1 ? 2 : 1;
              var score = p.words.length * 40 + stars * 60;
              markDailyDone("word_hunt");
              recordScore("word_hunt", score, lang.toUpperCase());
              sfxWin();
              draw({ stars: stars, score: score });
            } else draw();
          } else {
            sfxBad();
            toastMsg(host, t("wordWrong"));
            draw();
          }
        });
      });
      var hBtn = host.querySelector("#whHintBtn");
      if (hBtn) hBtn.addEventListener("click", function () {
        rewardedHintHook("word_hunt", function () {
          var rem = p.words.find(function (w) { return !w.found; });
          if (!rem) return;
          hintKey = rem.coords[0];
          hintsUsed++;
          sfxCombo(1);
          draw();
          toastMsg(host, t("hintGranted"));
        });
      });
      var nBtn = host.querySelector("#whNewBtn"); if (nBtn) nBtn.addEventListener("click", function () { sfxTap(); regenerate(lang, true); });
      var aBtn = host.querySelector("#whAgainBtn"); if (aBtn) aBtn.addEventListener("click", function () { sfxTap(); regenerate(lang, true); });
    }

    draw();
    showTutorialIfNeeded(host, "word_hunt", t("wordTitle"), t("wordTut"), false);
  }

  // ==========================================================================
  // GAME 5: SUDOKU (4 difficulties, notes/pencil mode, undo, hints, resume)
  // ==========================================================================
  var BASE_SUDOKU = [
    5,3,4,6,7,8,9,1,2,
    6,7,2,1,9,5,3,4,8,
    1,9,8,3,4,2,5,6,7,
    8,5,9,7,6,1,4,2,3,
    4,2,6,8,5,3,7,9,1,
    7,1,3,9,2,4,8,5,6,
    9,6,1,5,3,7,2,8,4,
    2,8,7,4,1,9,6,3,5,
    3,4,5,2,8,6,1,7,9
  ];

  function genSudoku(diff, seedStr) {
    var rng = mulberry32(hashSeed(seedStr || ("su_" + diff + "_" + Math.floor(Math.random() * 999999))));
    // Relabel digits 1..9 randomly + swap bands/stacks for thousands of valid puzzles instantly
    var map = [1,2,3,4,5,6,7,8,9];
    for (var i = 8; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tx = map[i]; map[i] = map[j]; map[j] = tx;
    }
    var solved = BASE_SUDOKU.map(function (v) { return map[v - 1]; });
    // Swap two rows within each band
    for (var b = 0; b < 3; b++) {
      var r1 = b * 3 + Math.floor(rng() * 3);
      var r2 = b * 3 + Math.floor(rng() * 3);
      if (r1 !== r2) {
        for (var c = 0; c < 9; c++) {
          var tmp = solved[r1 * 9 + c];
          solved[r1 * 9 + c] = solved[r2 * 9 + c];
          solved[r2 * 9 + c] = tmp;
        }
      }
    }
    var removeCount = diff === "easy" ? 32 : diff === "medium" ? 42 : diff === "hard" ? 50 : 55;
    var puzzle = solved.slice();
    var idxs = [];
    for (var k = 0; k < 81; k++) idxs.push(k);
    for (var m = 80; m > 0; m--) {
      var n = Math.floor(rng() * (m + 1));
      var t2 = idxs[m]; idxs[m] = idxs[n]; idxs[n] = t2;
    }
    for (var q = 0; q < removeCount; q++) puzzle[idxs[q]] = 0;
    return { solved: solved, puzzle: puzzle, diff: diff };
  }

  function renderSudoku(host) {
    var saved = loadGameState("sudoku");
    var state;
    if (saved && Array.isArray(saved.board) && saved.board.length === 81) {
      state = saved;
    } else {
      var g = genSudoku("easy");
      state = { diff: "easy", daily: false, solved: g.solved, fixed: g.puzzle.map(function (v) { return v !== 0; }), board: g.puzzle.slice(), notes: {}, selected: 0, noteMode: false, hints: 0, history: [] };
    }

    function save() { saveGameState("sudoku", { diff: state.diff, daily: state.daily, solved: state.solved, fixed: state.fixed, board: state.board, notes: state.notes, selected: state.selected, noteMode: state.noteMode, hints: state.hints, history: (state.history || []).slice(-25) }); }

    function newGame(diff, daily) {
      var g = genSudoku(diff, daily ? ("su_daily_" + todayStr()) : null);
      state = { diff: diff, daily: !!daily, solved: g.solved, fixed: g.puzzle.map(function (v) { return v !== 0; }), board: g.puzzle.slice(), notes: {}, selected: g.puzzle.indexOf(0), noteMode: false, hints: 0, history: [] };
      if (state.selected < 0) state.selected = 0;
      save();
      draw();
    }

    function draw(won) {
      var selR = Math.floor(state.selected / 9), selC = state.selected % 9;
      var cellsHtml = "";
      for (var i = 0; i < 81; i++) {
        var r = Math.floor(i / 9), c = i % 9;
        var v = state.board[i];
        var isFix = state.fixed[i];
        var isSel = i === state.selected;
        var samePeer = !isSel && (r === selR || c === selC || (Math.floor(r / 3) === Math.floor(selR / 3) && Math.floor(c / 3) === Math.floor(selC / 3)));
        var isErr = v !== 0 && !isFix && v !== state.solved[i];
        var cls = "ogp-su-cell" +
          (isFix ? " is-fixed" : "") +
          (isSel ? " is-sel" : samePeer ? " is-peer" : "") +
          (isErr ? " is-err" : "") +
          (c === 2 || c === 5 ? " b-right" : "") +
          (r === 2 || r === 5 ? " b-bottom" : "");
        var inner = v ? String(v) : (state.notes[i] && state.notes[i].length ? '<span class="ogp-su-notes">' + state.notes[i].slice().sort().join("") + '</span>' : "");
        cellsHtml += '<button type="button" class="' + cls + '" data-i="' + i + '">' + inner + '</button>';
      }

      var pad = "";
      for (var d = 1; d <= 9; d++) pad += '<button type="button" class="ogp-su-num" data-n="' + d + '">' + d + '</button>';

      host.innerHTML =
        '<div class="ogp-shell">' +
          maybeBreakBannerHtml() +
          chromeBarHtml("sudoku", function () {}) +
          '<div class="ogp-lvl-strip">' +
            ["easy","medium","hard","expert"].map(function (lv) {
              return '<button type="button" class="ogp-lvl-pill ' + (!state.daily && state.diff === lv ? "is-active" : "") + '" data-sd="' + lv + '">' + esc(t(lv)) + '</button>';
            }).join("") +
          '</div>' +
          '<div class="ogp-su-board">' + cellsHtml + '</div>' +
          '<div class="ogp-su-pad">' + pad + '</div>' +
          '<div class="ogp-controls-row">' +
            '<button type="button" class="ogp-ctrl-btn ' + (state.noteMode ? "is-accent" : "") + '" id="suNoteBtn">✎ ' + esc(t("notes")) + '</button>' +
            '<button type="button" class="ogp-ctrl-btn" id="suUndoBtn">↩ ' + esc(t("undo")) + '</button>' +
            '<button type="button" class="ogp-ctrl-btn" id="suEraseBtn">✕ ' + esc(t("clear")) + '</button>' +
            '<button type="button" class="ogp-ctrl-btn is-accent" id="suHintBtn">💡 ' + esc(t("hint")) + '</button>' +
          '</div>' +
          '<div class="ogp-toast" id="ogpGameToast"></div>' +
          (won ? '<div class="ogp-win-card"><div class="ogp-win-stars">' + renderStars(won.stars) + '</div><h4>' + esc(t("solved")) + '</h4><p>' + esc(t("score")) + ': ' + won.score + '</p><button type="button" class="ogp-primary-btn" id="suAgainBtn">' + esc(t("newGame")) + '</button></div>' : '') +
        '</div>';

      wireBreakBanner(host);
      wireChromeBar(host, "sudoku", t("sudokuTitle"), "sudokuTut", function () { newGame("medium", true); });

      host.querySelectorAll("[data-sd]").forEach(function (b) {
        b.addEventListener("click", function () { sfxTap(); newGame(b.getAttribute("data-sd"), false); });
      });
      host.querySelectorAll(".ogp-su-cell").forEach(function (b) {
        b.addEventListener("click", function () {
          state.selected = parseInt(b.getAttribute("data-i"), 10);
          sfxTap();
          draw();
        });
      });
      host.querySelectorAll(".ogp-su-num").forEach(function (b) {
        b.addEventListener("click", function () {
          var idx = state.selected;
          if (state.fixed[idx]) return;
          var n = parseInt(b.getAttribute("data-n"), 10);
          if (state.noteMode) {
            var arr = Array.isArray(state.notes[idx]) ? state.notes[idx].slice() : [];
            var pos = arr.indexOf(n);
            if (pos >= 0) arr.splice(pos, 1); else arr.push(n);
            state.notes[idx] = arr;
            sfxTap();
            save();
            draw();
            return;
          }
          state.history.push({ i: idx, v: state.board[idx] });
          state.board[idx] = n;
          delete state.notes[idx];
          if (n === state.solved[idx]) sfxCombo(1); else sfxBad();
          var allDone = state.board.every(function (val, k) { return val === state.solved[k]; });
          if (allDone) {
            var base = state.diff === "expert" ? 400 : state.diff === "hard" ? 300 : state.diff === "medium" ? 200 : 120;
            var stars = state.hints === 0 ? 3 : state.hints <= 2 ? 2 : 1;
            var score = Math.max(80, base + stars * 50 - state.hints * 20);
            if (state.daily) markDailyDone("sudoku");
            recordScore("sudoku", score, state.daily ? "Daily" : t(state.diff));
            saveGameState("sudoku", null);
            sfxWin();
            draw({ stars: stars, score: score });
          } else { save(); draw(); }
        });
      });
      var nBtn = host.querySelector("#suNoteBtn");
      if (nBtn) nBtn.addEventListener("click", function () { state.noteMode = !state.noteMode; sfxTap(); save(); draw(); });
      var uBtn = host.querySelector("#suUndoBtn");
      if (uBtn) uBtn.addEventListener("click", function () {
        var last = (state.history || []).pop();
        if (!last) return;
        state.board[last.i] = last.v;
        sfxTap(); save(); draw();
      });
      var eBtn = host.querySelector("#suEraseBtn");
      if (eBtn) eBtn.addEventListener("click", function () {
        if (state.fixed[state.selected]) return;
        state.board[state.selected] = 0;
        delete state.notes[state.selected];
        sfxTap(); save(); draw();
      });
      var hBtn = host.querySelector("#suHintBtn");
      if (hBtn) hBtn.addEventListener("click", function () {
        rewardedHintHook("sudoku", function () {
          var target = (!state.fixed[state.selected] && state.board[state.selected] !== state.solved[state.selected]) ? state.selected : -1;
          if (target < 0) target = state.board.findIndex(function (val, k) { return val !== state.solved[k]; });
          if (target < 0) return;
          state.selected = target;
          state.board[target] = state.solved[target];
          delete state.notes[target];
          state.hints++;
          sfxCombo(2);
          save();
          draw();
          toastMsg(host, t("hintGranted"));
        });
      });
      var aBtn = host.querySelector("#suAgainBtn"); if (aBtn) aBtn.addEventListener("click", function () { sfxTap(); newGame(state.diff, false); });
    }

    draw();
    showTutorialIfNeeded(host, "sudoku", t("sudokuTitle"), t("sudokuTut"), false);
  }

  // ==========================================================================
  // GAME 6: TILE MERGE (Pastel Orb Fusion — visually distinct from 2048)
  // ==========================================================================
  var ORB_STYLES = {
    2:    { label: "2",   bg: "radial-gradient(circle at 32% 28%, #fff 0%, #E0F2FE 55%, #7DD3FC 100%)", fg: "#0C4A6E" },
    4:    { label: "4",   bg: "radial-gradient(circle at 32% 28%, #fff 0%, #D1FAE5 55%, #34D399 100%)", fg: "#064E3B" },
    8:    { label: "8",   bg: "radial-gradient(circle at 32% 28%, #fff 0%, #EDE9FE 55%, #A78BFA 100%)", fg: "#4C1D95" },
    16:   { label: "16",  bg: "radial-gradient(circle at 32% 28%, #fff 0%, #FCE7F3 55%, #F472B6 100%)", fg: "#831843" },
    32:   { label: "32",  bg: "radial-gradient(circle at 32% 28%, #fff 0%, #FEF3C7 55%, #FBBF24 100%)", fg: "#78350F" },
    64:   { label: "64",  bg: "radial-gradient(circle at 32% 28%, #fff 0%, #FFEDD5 45%, #FB7185 100%)", fg: "#881337" },
    128:  { label: "128", bg: "radial-gradient(circle at 30% 25%, #fff 0%, #7C3AED 70%, #4C1D95 100%)", fg: "#FFFFFF" },
    256:  { label: "256", bg: "radial-gradient(circle at 30% 25%, #fff 0%, #0EA5E9 70%, #1D4ED8 100%)", fg: "#FFFFFF" },
    512:  { label: "512", bg: "radial-gradient(circle at 30% 25%, #fff 0%, #10B981 70%, #047857 100%)", fg: "#FFFFFF" },
    1024: { label: "1K",  bg: "radial-gradient(circle at 30% 25%, #fff 0%, #EC4899 68%, #7C3AED 100%)", fg: "#FFFFFF" },
    2048: { label: "★",   bg: "radial-gradient(circle at 30% 25%, #fff 0%, #F59E0B 60%, #E11D48 100%)", fg: "#FFFFFF" }
  };

  function renderTileMerge(host) {
    var saved = loadGameState("tile_merge");
    function emptyGrid() { return [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]]; }
    function spawn(g) {
      var emp = [];
      for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) if (g[r][c] === 0) emp.push([r, c]);
      if (!emp.length) return;
      var pick = emp[Math.floor(Math.random() * emp.length)];
      g[pick[0]][pick[1]] = Math.random() < 0.85 ? 2 : 4;
    }

    var state = saved && saved.grid ? saved : { grid: emptyGrid(), score: 0, prev: null };
    if (state.grid.every(function (row) { return row.every(function (v) { return v === 0; }); })) {
      spawn(state.grid); spawn(state.grid);
    }

    function save() { saveGameState("tile_merge", state); }

    function slideLine(line) {
      var arr = line.filter(function (v) { return v !== 0; });
      var gained = 0;
      for (var i = 0; i < arr.length - 1; i++) {
        if (arr[i] === arr[i + 1]) {
          arr[i] *= 2;
          gained += arr[i];
          arr.splice(i + 1, 1);
        }
      }
      while (arr.length < 4) arr.push(0);
      return { line: arr, gained: gained };
    }

    function canMove() {
      for (var r = 0; r < 4; r++) {
        for (var c = 0; c < 4; c++) {
          if (state.grid[r][c] === 0) return true;
          if (c < 3 && state.grid[r][c] === state.grid[r][c + 1]) return true;
          if (r < 3 && state.grid[r][c] === state.grid[r + 1][c]) return true;
        }
      }
      return false;
    }

    function move(dir) {
      var before = JSON.stringify(state.grid);
      var prevState = { grid: state.grid.map(function (r) { return r.slice(); }), score: state.score };
      var totalGain = 0;
      for (var i = 0; i < 4; i++) {
        var line = [];
        for (var j = 0; j < 4; j++) {
          if (dir === "left") line.push(state.grid[i][j]);
          else if (dir === "right") line.push(state.grid[i][3 - j]);
          else if (dir === "up") line.push(state.grid[j][i]);
          else line.push(state.grid[3 - j][i]);
        }
        var res = slideLine(line);
        totalGain += res.gained;
        for (var k = 0; k < 4; k++) {
          if (dir === "left") state.grid[i][k] = res.line[k];
          else if (dir === "right") state.grid[i][3 - k] = res.line[k];
          else if (dir === "up") state.grid[k][i] = res.line[k];
          else state.grid[3 - k][i] = res.line[k];
        }
      }
      if (JSON.stringify(state.grid) === before) return;
      state.prev = prevState;
      state.score += totalGain;
      spawn(state.grid);
      if (totalGain > 0) sfxCombo(totalGain >= 32 ? 3 : 1); else sfxSlide();
      recordScore("tile_merge", state.score, "");
      var over = !canMove();
      if (over) { sfxBad(); saveGameState("tile_merge", null); } else save();
      draw(over);
    }

    function draw(over) {
      var best = loadStore().best.tile_merge || 0;
      var orbs = "";
      for (var r = 0; r < 4; r++) {
        for (var c = 0; c < 4; c++) {
          var v = state.grid[r][c];
          if (!v) {
            orbs += '<div class="ogp-tm-slot"></div>';
          } else {
            var st = ORB_STYLES[v] || ORB_STYLES[2048];
            orbs += '<div class="ogp-tm-slot"><div class="ogp-tm-orb" style="background:' + st.bg + ';color:' + st.fg + '">' + esc(st.label) + '</div></div>';
          }
        }
      }
      host.innerHTML =
        '<div class="ogp-shell">' +
          maybeBreakBannerHtml() +
          chromeBarHtml("tile_merge", null) +
          '<div class="ogp-stats-row">' +
            '<div class="ogp-stat"><span>' + esc(t("score")) + '</span><strong>' + state.score + '</strong></div>' +
            '<div class="ogp-stat"><span>' + esc(t("best")) + '</span><strong>' + best + '</strong></div>' +
          '</div>' +
          '<div class="ogp-tm-board" id="tmBoard">' + orbs + '</div>' +
          '<div class="ogp-tm-dpad">' +
            '<button type="button" class="ogp-ctrl-btn" data-dir="left">←</button>' +
            '<button type="button" class="ogp-ctrl-btn" data-dir="up">↑</button>' +
            '<button type="button" class="ogp-ctrl-btn" data-dir="down">↓</button>' +
            '<button type="button" class="ogp-ctrl-btn" data-dir="right">→</button>' +
          '</div>' +
          '<div class="ogp-controls-row">' +
            '<button type="button" class="ogp-ctrl-btn" id="tmUndoBtn" ' + (state.prev ? "" : "disabled") + '>↩ ' + esc(t("undo")) + '</button>' +
            '<button type="button" class="ogp-ctrl-btn is-accent" id="tmNewBtn">↻ ' + esc(t("newGame")) + '</button>' +
          '</div>' +
          (over ? '<div class="ogp-win-card"><h4>' + esc(t("gameOver")) + '</h4><p>' + esc(t("score")) + ': ' + state.score + '</p><button type="button" class="ogp-primary-btn" id="tmAgainBtn">' + esc(t("playAgain")) + '</button></div>' : '') +
        '</div>';

      wireBreakBanner(host);
      wireChromeBar(host, "tile_merge", t("mergeTitle"), "mergeTut", null);

      host.querySelectorAll("[data-dir]").forEach(function (b) {
        b.addEventListener("click", function () { move(b.getAttribute("data-dir")); });
      });
      var boardEl = host.querySelector("#tmBoard");
      if (boardEl) {
        var sx = 0, sy = 0;
        boardEl.addEventListener("touchstart", function (e) {
          if (!e.touches[0]) return;
          sx = e.touches[0].clientX; sy = e.touches[0].clientY;
        }, { passive: true });
        boardEl.addEventListener("touchend", function (e) {
          if (!e.changedTouches[0]) return;
          var dx = e.changedTouches[0].clientX - sx;
          var dy = e.changedTouches[0].clientY - sy;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
          if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "right" : "left");
          else move(dy > 0 ? "down" : "up");
        }, { passive: true });
      }
      var uBtn = host.querySelector("#tmUndoBtn");
      if (uBtn) uBtn.addEventListener("click", function () {
        if (!state.prev) return;
        state.grid = state.prev.grid;
        state.score = state.prev.score;
        state.prev = null;
        sfxTap(); save(); draw();
      });
      var resetFn = function () {
        state = { grid: emptyGrid(), score: 0, prev: null };
        spawn(state.grid); spawn(state.grid);
        sfxTap(); save(); draw();
      };
      var nBtn = host.querySelector("#tmNewBtn"); if (nBtn) nBtn.addEventListener("click", resetFn);
      var aBtn = host.querySelector("#tmAgainBtn"); if (aBtn) aBtn.addEventListener("click", resetFn);
    }

    var onKey = function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); move("left"); }
      else if (e.key === "ArrowRight") { e.preventDefault(); move("right"); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move("up"); }
      else if (e.key === "ArrowDown") { e.preventDefault(); move("down"); }
    };
    document.addEventListener("keydown", onKey);
    activeCleanup = function () { document.removeEventListener("keydown", onKey); };

    draw();
    showTutorialIfNeeded(host, "tile_merge", t("mergeTitle"), t("mergeTut"), false);
  }

  // --------------------------------------------------------------------------
  // PUBLIC API
  // --------------------------------------------------------------------------
  function render(gameId, host) {
    if (activeCleanup) {
      try { activeCleanup(); } catch (e) {}
      activeCleanup = null;
    }
    if (!host) return;
    if (gameId === "arrow_flow") renderArrowFlow(host);
    else if (gameId === "block_fit") renderBlockFit(host);
    else if (gameId === "math_grid") renderMathGrid(host);
    else if (gameId === "word_hunt") renderWordHunt(host);
    else if (gameId === "sudoku") renderSudoku(host);
    else if (gameId === "tile_merge") renderTileMerge(host);
  }

  global.OneoraGamesPlus = {
    NEW_IDS: NEW_IDS,
    isNewGame: function (id) { return NEW_IDS.indexOf(id) >= 0; },
    getCatalogMeta: getCatalogMeta,
    getThumbnailSvg: getThumbnailSvg,
    getLabel: t,
    render: render,
    stop: function () { if (activeCleanup) { try { activeCleanup(); } catch (e) {} activeCleanup = null; } },
    setRewardedHintHandler: function (fn) { rewardedHintCallback = fn; },
    rewardedHintHook: rewardedHintHook,
    forceBreakReminderTest: function () { sessionStartMs = 0; breakDismissedAt = 0; }
  };
})(window);
