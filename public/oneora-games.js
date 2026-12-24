(function(global) {
  "use strict";

  var SOUND_KEY = "oneora_games_sound_v1";
  var HAPTIC_KEY = "oneora_games_haptic_v1";
  var SCORES_KEY = "oneora_games_scores_v1";
  var WHEEL_OPTS_KEY = "oneora_game_wheel_opts_v1";
  var CRICKET_KEY = "oneora_game_cricket_v1";

  var GAME_IDS = [
    "arrow_flow", "block_fit", "math_grid", "word_hunt", "sudoku", "tile_merge",
    "g2048", "tictactoe", "rps", "tower", "cricket",
    "coin", "dice", "math", "tug", "wheel", "bottle"
  ];
  var activeGame = "hub";
  var mounted = false;
  var audioCtx = null;

  var prefs = {
    sound: (function() { try { return localStorage.getItem(SOUND_KEY) !== "0"; } catch (e) { return true; } })(),
    haptic: (function() { try { return localStorage.getItem(HAPTIC_KEY) !== "0"; } catch (e) { return true; } })()
  };

  // =========================================================================
  // SHARED HELPERS (ES2017, Offline Web Audio FX, High Scores)
  // =========================================================================
  function tr(key, fb) {
    try {
      if (global.OneoraI18n && typeof global.OneoraI18n.t === "function") return global.OneoraI18n.t(key, fb);
    } catch (e) {}
    return fb;
  }

  function escHtml(s) {
    return String(s != null ? s : "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function loadJson(key, fb) {
    try { var r = localStorage.getItem(key); return r ? JSON.parse(r) : fb; } catch (e) { return fb; }
  }

  function saveJson(key, v) {
    try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {}
  }

  function getScores() { return loadJson(SCORES_KEY, {}); }
  function getBest(key, fb) {
    var s = getScores();
    return typeof s[key] === "number" ? s[key] : (fb || 0);
  }
  function setBest(key, val) {
    var s = getScores();
    if (typeof s[key] !== "number" || val > s[key]) {
      s[key] = val;
      saveJson(SCORES_KEY, s);
      return true;
    }
    return false;
  }

  function haptic(ms) {
    if (!prefs.haptic) return;
    if (typeof global.haptic === "function") global.haptic(ms || "light");
  }

  function showToast(t, m, tp) {
    try { if (global.utils && typeof global.utils.showToast === "function") global.utils.showToast(t, m || "", tp || "info"); } catch (e) {}
  }

  function playTone(freq, dur, type, vol) {
    if (!prefs.sound) return;
    try {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(function() {});
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq || 440, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(vol || 0.1, audioCtx.currentTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (dur || 0.09));
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + (dur || 0.09) + 0.01);
    } catch (e) {}
  }

  function sfxClick() { playTone(520, 0.045, "triangle", 0.08); haptic(6); }
  function sfxGood() { playTone(660, 0.08, "sine", 0.1); setTimeout(function() { playTone(880, 0.12, "sine", 0.1); }, 70); haptic(14); }
  function sfxBad() { playTone(220, 0.16, "sawtooth", 0.08); haptic(28); }
  function sfxTick() { playTone(760, 0.028, "square", 0.05); haptic(4); }

  // Active game loop/timer cleanup list
  var cleanups = [];
  function registerCleanup(fn) { if (typeof fn === "function") cleanups.push(fn); }
  function runCleanups() {
    while (cleanups.length) {
      try { cleanups.pop()(); } catch (e) {}
    }
  }

  // =========================================================================
  // 1. 2048 GAME
  // =========================================================================
  var g2048 = { grid: [], score: 0, prevGrid: null, prevScore: 0, over: false, won: false };

  function init2048() {
    g2048.grid = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]];
    g2048.score = 0; g2048.prevGrid = null; g2048.prevScore = 0; g2048.over = false; g2048.won = false;
    spawn2048(); spawn2048();
  }

  function spawn2048() {
    var empty = [];
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) if (g2048.grid[r][c] === 0) empty.push([r, c]);
    if (!empty.length) return;
    var pick = empty[Math.floor(Math.random() * empty.length)];
    g2048.grid[pick[0]][pick[1]] = Math.random() < 0.9 ? 2 : 4;
  }

  function slideLine2048(line) {
    var arr = line.filter(function(v) { return v !== 0; });
    var gained = 0;
    for (var i = 0; i < arr.length - 1; i++) {
      if (arr[i] === arr[i + 1]) {
        arr[i] *= 2;
        gained += arr[i];
        if (arr[i] === 2048) g2048.won = true;
        arr.splice(i + 1, 1);
      }
    }
    while (arr.length < 4) arr.push(0);
    return { line: arr, gained: gained };
  }

  function canMove2048() {
    for (var r = 0; r < 4; r++) {
      for (var c = 0; c < 4; c++) {
        var v = g2048.grid[r][c];
        if (v === 0) return true;
        if (c < 3 && g2048.grid[r][c + 1] === v) return true;
        if (r < 3 && g2048.grid[r + 1][c] === v) return true;
      }
    }
    return false;
  }

  function move2048(dir) {
    if (g2048.over) return;
    var before = JSON.stringify(g2048.grid);
    var prevSnap = g2048.grid.map(function(row) { return row.slice(); });
    var prevSc = g2048.score;
    var gainedTotal = 0;

    for (var i = 0; i < 4; i++) {
      var line = [];
      for (var j = 0; j < 4; j++) {
        if (dir === "left") line.push(g2048.grid[i][j]);
        else if (dir === "right") line.push(g2048.grid[i][3 - j]);
        else if (dir === "up") line.push(g2048.grid[j][i]);
        else if (dir === "down") line.push(g2048.grid[3 - j][i]);
      }
      var res = slideLine2048(line);
      gainedTotal += res.gained;
      for (var k = 0; k < 4; k++) {
        if (dir === "left") g2048.grid[i][k] = res.line[k];
        else if (dir === "right") g2048.grid[i][3 - k] = res.line[k];
        else if (dir === "up") g2048.grid[k][i] = res.line[k];
        else if (dir === "down") g2048.grid[3 - k][i] = res.line[k];
      }
    }

    if (JSON.stringify(g2048.grid) !== before) {
      g2048.prevGrid = prevSnap;
      g2048.prevScore = prevSc;
      g2048.score += gainedTotal;
      setBest("g2048", g2048.score);
      spawn2048();
      if (gainedTotal > 0) sfxGood(); else sfxClick();
      if (!canMove2048()) { g2048.over = true; sfxBad(); }
      draw2048Board();
    }
  }

  function tileStyle2048(v) {
    var map = {
      0: "background:rgba(148,163,184,0.18);color:transparent;",
      2: "background:#EDE9FE;color:#2B2236;",
      4: "background:#DDD6FE;color:#2B2236;",
      8: "background:#FDBA74;color:#FFFFFF;",
      16: "background:#FB923C;color:#FFFFFF;",
      32: "background:#F87171;color:#FFFFFF;",
      64: "background:#EF4444;color:#FFFFFF;",
      128: "background:#FACC15;color:#1E293B;",
      256: "background:#EAB308;color:#FFFFFF;",
      512: "background:#10B981;color:#FFFFFF;",
      1024: "background:#0891B2;color:#FFFFFF;",
      2048: "background:#5B3FD0;color:#FFFFFF;"
    };
    return map[v] || "background:#1E1B4B;color:#FFFFFF;";
  }

  function draw2048Board() {
    var sc = document.getElementById("g2048Score");
    var bs = document.getElementById("g2048Best");
    var gridEl = document.getElementById("g2048Grid");
    var statusEl = document.getElementById("g2048Status");
    if (sc) sc.textContent = String(g2048.score);
    if (bs) bs.textContent = String(getBest("g2048", 0));
    if (statusEl) {
      statusEl.textContent = g2048.over ? "Game Over — Tap Restart!" : g2048.won ? "2048 Reached! Keep playing!" : "Swipe or use Arrow keys";
    }
    if (gridEl) {
      var cells = [];
      for (var r = 0; r < 4; r++) {
        for (var c = 0; c < 4; c++) {
          var v = g2048.grid[r][c];
          var sz = v >= 1024 ? "text-xl sm:text-2xl" : v >= 128 ? "text-2xl sm:text-3xl" : "text-3xl";
          cells.push('<div class="aspect-square rounded-2xl flex items-center justify-center font-extrabold tabular-nums select-none transition-transform duration-100 ' + sz + '" style="' + tileStyle2048(v) + '">' + (v || "") + '</div>');
        }
      }
      gridEl.innerHTML = cells.join("");
    }
  }

  function render2048(host) {
    if (!g2048.grid.length) init2048();
    host.innerHTML =
      '<div class="max-w-md mx-auto p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4">' +
        '<div class="flex items-center justify-between gap-2">' +
          '<div><h3 class="text-xl font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">2048</h3><p id="g2048Status" class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">Swipe or use Arrow keys</p></div>' +
          '<div class="flex gap-2">' +
            '<div class="px-3 py-1.5 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] text-center"><div class="text-[10px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">SCORE</div><div id="g2048Score" class="text-base font-extrabold tabular-nums">0</div></div>' +
            '<div class="px-3 py-1.5 rounded-2xl bg-[#5B3FD0]/10 text-center"><div class="text-[10px] font-bold text-[#5B3FD0] dark:text-[#CBBBFF]">BEST</div><div id="g2048Best" class="text-base font-extrabold tabular-nums text-[#5B3FD0] dark:text-[#CBBBFF]">0</div></div>' +
          '</div>' +
        '</div>' +
        '<div id="g2048Grid" class="grid grid-cols-4 gap-2.5 p-3 rounded-3xl bg-slate-900/10 dark:bg-black/35 touch-none select-none"></div>' +
        '<div class="flex items-center justify-between gap-2">' +
          '<button type="button" id="g2048Undo" class="min-h-[44px] px-4 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Undo</button>' +
          '<div class="flex gap-1.5">' +
            '<button type="button" data-g2048-dir="left" aria-label="Left" class="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--oneora-border)] font-extrabold">←</button>' +
            '<button type="button" data-g2048-dir="up" aria-label="Up" class="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--oneora-border)] font-extrabold">↑</button>' +
            '<button type="button" data-g2048-dir="down" aria-label="Down" class="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--oneora-border)] font-extrabold">↓</button>' +
            '<button type="button" data-g2048-dir="right" aria-label="Right" class="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--oneora-border)] font-extrabold">→</button>' +
          '</div>' +
          '<button type="button" id="g2048Restart" class="min-h-[44px] px-4 rounded-2xl bg-[#5B3FD0] text-white text-xs font-extrabold">Restart</button>' +
        '</div>' +
      '</div>';

    draw2048Board();

    var gridEl = document.getElementById("g2048Grid");
    var sx = 0, sy = 0;
    if (gridEl) {
      gridEl.addEventListener("pointerdown", function(e) { sx = e.clientX; sy = e.clientY; });
      gridEl.addEventListener("pointerup", function(e) {
        var dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        if (Math.abs(dx) > Math.abs(dy)) move2048(dx > 0 ? "right" : "left");
        else move2048(dy > 0 ? "down" : "up");
      });
    }

    host.querySelectorAll("[data-g2048-dir]").forEach(function(b) {
      b.addEventListener("click", function() { move2048(b.getAttribute("data-g2048-dir")); });
    });

    var undoBtn = document.getElementById("g2048Undo");
    if (undoBtn) undoBtn.addEventListener("click", function() {
      if (g2048.prevGrid) {
        g2048.grid = g2048.prevGrid; g2048.score = g2048.prevScore; g2048.prevGrid = null; g2048.over = false;
        sfxClick(); draw2048Board();
      }
    });
    var resBtn = document.getElementById("g2048Restart");
    if (resBtn) resBtn.addEventListener("click", function() { sfxClick(); init2048(); draw2048Board(); });

    var onKey = function(e) {
      if (activeGame !== "g2048") return;
      var k = e.key;
      if (k === "ArrowLeft" || k === "ArrowRight" || k === "ArrowUp" || k === "ArrowDown") {
        e.preventDefault();
        move2048(k.replace("Arrow", "").toLowerCase());
      }
    };
    global.addEventListener("keydown", onKey);
    registerCleanup(function() { global.removeEventListener("keydown", onKey); });
  }

  // =========================================================================
  // 2. TIC TAC TOE (VS FRIEND / VS COMPUTER MINIMAX AI)
  // =========================================================================
  var ttt = { board: Array(9).fill(""), turn: "X", mode: "cpu", diff: "hard", winner: null, winLine: [] };
  var TTT_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

  function checkTttWin(b) {
    for (var i = 0; i < TTT_LINES.length; i++) {
      var L = TTT_LINES[i];
      if (b[L[0]] && b[L[0]] === b[L[1]] && b[L[1]] === b[L[2]]) return { w: b[L[0]], line: L };
    }
    if (b.every(function(c) { return c !== ""; })) return { w: "D", line: [] };
    return null;
  }

  function minimaxTtt(b, isMax) {
    var r = checkTttWin(b);
    if (r) return r.w === "O" ? 10 : r.w === "X" ? -10 : 0;
    var best = isMax ? -99 : 99;
    for (var i = 0; i < 9; i++) {
      if (!b[i]) {
        b[i] = isMax ? "O" : "X";
        var sc = minimaxTtt(b, !isMax);
        b[i] = "";
        best = isMax ? Math.max(best, sc) : Math.min(best, sc);
      }
    }
    return best;
  }

  function cpuMoveTtt() {
    var empty = [];
    for (var i = 0; i < 9; i++) if (!ttt.board[i]) empty.push(i);
    if (!empty.length || ttt.winner) return;
    var chosen = empty[Math.floor(Math.random() * empty.length)];
    if (ttt.diff === "hard") {
      var bestSc = -999;
      for (var j = 0; j < empty.length; j++) {
        var idx = empty[j];
        ttt.board[idx] = "O";
        var sc = minimaxTtt(ttt.board, false);
        ttt.board[idx] = "";
        if (sc > bestSc) { bestSc = sc; chosen = idx; }
      }
    }
    playTttCell(chosen, true);
  }

  function playTttCell(idx, fromCpu) {
    if (ttt.board[idx] || ttt.winner) return;
    if (ttt.mode === "cpu" && ttt.turn === "O" && !fromCpu) return;
    ttt.board[idx] = ttt.turn;
    sfxClick();
    var res = checkTttWin(ttt.board);
    if (res) {
      ttt.winner = res.w; ttt.winLine = res.line;
      var sc = getScores();
      var k = "ttt_" + res.w;
      sc[k] = (sc[k] || 0) + 1;
      saveJson(SCORES_KEY, sc);
      if (res.w === "X" || (ttt.mode === "friend" && res.w === "O")) sfxGood(); else sfxBad();
    } else {
      ttt.turn = ttt.turn === "X" ? "O" : "X";
      if (ttt.mode === "cpu" && ttt.turn === "O") {
        var tid = setTimeout(cpuMoveTtt, 320);
        registerCleanup(function() { clearTimeout(tid); });
      }
    }
    drawTtt();
  }

  function drawTtt() {
    var boardEl = document.getElementById("tttBoard");
    var st = document.getElementById("tttStatus");
    var sc = getScores();
    var statEl = document.getElementById("tttStats");
    if (statEl) statEl.textContent = "X: " + (sc.ttt_X || 0) + "  ·  Draws: " + (sc.ttt_D || 0) + "  ·  O: " + (sc.ttt_O || 0);
    if (st) {
      st.textContent = ttt.winner === "D" ? "It's a Draw!" : ttt.winner ? "Player " + ttt.winner + " Wins!" : "Turn: " + ttt.turn + (ttt.mode === "cpu" && ttt.turn === "O" ? " (Computer)" : "");
    }
    if (boardEl) {
      boardEl.innerHTML = ttt.board.map(function(val, i) {
        var winCell = ttt.winLine.indexOf(i) >= 0;
        var color = val === "X" ? "text-[#5B3FD0] dark:text-[#CBBBFF]" : "text-[#E11D48] dark:text-[#FDA4AF]";
        return '<button type="button" data-ttt-i="' + i + '" class="aspect-square min-h-[76px] rounded-2xl border text-4xl font-extrabold flex items-center justify-center transition active:scale-95 ' +
          (winCell ? "bg-[#059669]/20 border-[#059669]" : "bg-black/[0.03] dark:bg-white/[0.05] border-[var(--oneora-border)]") + ' ' + color + '">' + escHtml(val) + '</button>';
      }).join("");
      boardEl.querySelectorAll("[data-ttt-i]").forEach(function(b) {
        b.addEventListener("click", function() { playTttCell(Number(b.getAttribute("data-ttt-i")), false); });
      });
    }
  }

  function renderTtt(host) {
    host.innerHTML =
      '<div class="max-w-md mx-auto p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4">' +
        '<div class="flex flex-wrap items-center justify-between gap-2">' +
          '<h3 class="text-xl font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Tic Tac Toe</h3>' +
          '<div class="flex gap-1.5">' +
            '<button type="button" data-ttt-mode="cpu" class="min-h-[40px] px-3 rounded-xl border text-xs font-extrabold ' + (ttt.mode === "cpu" ? "bg-[#5B3FD0] text-white border-[#5B3FD0]" : "border-[var(--oneora-border)]") + '">vs Computer</button>' +
            '<button type="button" data-ttt-mode="friend" class="min-h-[40px] px-3 rounded-xl border text-xs font-extrabold ' + (ttt.mode === "friend" ? "bg-[#5B3FD0] text-white border-[#5B3FD0]" : "border-[var(--oneora-border)]") + '">vs Friend</button>' +
          '</div>' +
        '</div>' +
        (ttt.mode === "cpu" ? '<div class="flex items-center justify-between text-xs"><span class="font-bold text-[#5C506B] dark:text-[#C5B9DA]">AI Difficulty</span><div class="flex gap-1.5">' +
          '<button type="button" data-ttt-diff="easy" class="min-h-[36px] px-3 rounded-xl border font-extrabold ' + (ttt.diff === "easy" ? "bg-[#059669] text-white border-[#059669]" : "border-[var(--oneora-border)]") + '">Casual</button>' +
          '<button type="button" data-ttt-diff="hard" class="min-h-[36px] px-3 rounded-xl border font-extrabold ' + (ttt.diff === "hard" ? "bg-[#E11D48] text-white border-[#E11D48]" : "border-[var(--oneora-border)]") + '">Unbeatable</button>' +
        '</div></div>' : '') +
        '<div class="flex items-center justify-between text-xs font-bold"><span id="tttStatus" class="text-[#5B3FD0] dark:text-[#CBBBFF]"></span><span id="tttStats" class="tabular-nums text-[#5C506B] dark:text-[#C5B9DA]"></span></div>' +
        '<div id="tttBoard" class="grid grid-cols-3 gap-2.5"></div>' +
        '<button type="button" id="tttReset" class="w-full min-h-[44px] rounded-2xl bg-[#5B3FD0] text-white text-xs font-extrabold">New Round</button>' +
      '</div>';

    host.querySelectorAll("[data-ttt-mode]").forEach(function(b) {
      b.addEventListener("click", function() {
        ttt.mode = b.getAttribute("data-ttt-mode"); ttt.board = Array(9).fill(""); ttt.turn = "X"; ttt.winner = null; ttt.winLine = [];
        sfxClick(); renderTtt(host);
      });
    });
    host.querySelectorAll("[data-ttt-diff]").forEach(function(b) {
      b.addEventListener("click", function() {
        ttt.diff = b.getAttribute("data-ttt-diff"); ttt.board = Array(9).fill(""); ttt.turn = "X"; ttt.winner = null; ttt.winLine = [];
        sfxClick(); renderTtt(host);
      });
    });
    var rst = document.getElementById("tttReset");
    if (rst) rst.addEventListener("click", function() {
      ttt.board = Array(9).fill(""); ttt.turn = "X"; ttt.winner = null; ttt.winLine = [];
      sfxClick(); drawTtt();
    });
    drawTtt();
  }

  // =========================================================================
  // 3. ROCK PAPER SCISSORS
  // =========================================================================
  var rps = { streak: 0, wins: 0, losses: 0, draws: 0, lastP: "—", lastC: "—", outcome: "Pick your move!" };
  function renderRps(host) {
    var choices = [
      { id: "rock", label: "Rock", icon: "✊" },
      { id: "paper", label: "Paper", icon: "✋" },
      { id: "scissors", label: "Scissors", icon: "✌️" }
    ];
    host.innerHTML =
      '<div class="max-w-md mx-auto p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4 text-center">' +
        '<div class="flex items-center justify-between text-xs font-bold">' +
          '<span class="text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Rock Paper Scissors</span>' +
          '<span class="tabular-nums text-[#5B3FD0] dark:text-[#CBBBFF]">Best Streak: <strong id="rpsBest">' + getBest("rps_streak", 0) + '</strong></span>' +
        '</div>' +
        '<div class="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-black/[0.03] dark:bg-white/[0.05]">' +
          '<div><div class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">YOU</div><div id="rpsYou" class="text-4xl mt-1">' + rps.lastP + '</div></div>' +
          '<div><div class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">CPU</div><div id="rpsCpu" class="text-4xl mt-1">' + rps.lastC + '</div></div>' +
        '</div>' +
        '<div id="rpsOutcome" class="text-base font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF]">' + escHtml(rps.outcome) + '</div>' +
        '<div id="rpsTally" class="text-xs font-bold tabular-nums text-[#5C506B] dark:text-[#C5B9DA]">Wins ' + rps.wins + ' · Losses ' + rps.losses + ' · Draws ' + rps.draws + ' · Streak ' + rps.streak + '</div>' +
        '<div class="grid grid-cols-3 gap-2.5">' +
          choices.map(function(c) {
            return '<button type="button" data-rps="' + c.id + '" class="min-h-[76px] rounded-2xl border border-[var(--oneora-border)] bg-black/[0.02] dark:bg-white/[0.04] hover:border-[#5B3FD0] flex flex-col items-center justify-center gap-1 active:scale-95 transition"><span class="text-3xl">' + c.icon + '</span><span class="text-xs font-extrabold">' + c.label + '</span></button>';
          }).join("") +
        '</div>' +
      '</div>';

    var iconMap = { rock: "✊", paper: "✋", scissors: "✌️" };
    host.querySelectorAll("[data-rps]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var p = btn.getAttribute("data-rps");
        var arr = ["rock", "paper", "scissors"];
        var c = arr[Math.floor(Math.random() * 3)];
        rps.lastP = iconMap[p]; rps.lastC = iconMap[c];
        if (p === c) { rps.draws++; rps.outcome = "Draw!"; sfxClick(); }
        else if ((p === "rock" && c === "scissors") || (p === "paper" && c === "rock") || (p === "scissors" && c === "paper")) {
          rps.wins++; rps.streak++; setBest("rps_streak", rps.streak); rps.outcome = "You Win!"; sfxGood();
        } else {
          rps.losses++; rps.streak = 0; rps.outcome = "CPU Wins!"; sfxBad();
        }
        renderRps(host);
      });
    });
  }

  // =========================================================================
  // 4. TOWER BLOCK (HTML5 CANVAS PRECISION STACKER)
  // =========================================================================
  function renderTower(host) {
    host.innerHTML =
      '<div class="max-w-md mx-auto p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-3">' +
        '<div class="flex items-center justify-between">' +
          '<div><h3 class="text-xl font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Tower Block</h3><p class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">Tap canvas or press Space to stack</p></div>' +
          '<div class="text-right text-xs font-extrabold tabular-nums"><div>Score: <span id="towerScore" class="text-[#5B3FD0] dark:text-[#CBBBFF]">0</span></div><div>Best: <span id="towerBest">' + getBest("tower", 0) + '</span></div></div>' +
        '</div>' +
        '<canvas id="towerCanvas" width="360" height="420" class="w-full rounded-2xl border border-[var(--oneora-border)] bg-slate-950 cursor-pointer touch-manipulation"></canvas>' +
        '<div class="flex gap-2">' +
          '<button type="button" id="towerDropBtn" class="flex-1 min-h-[48px] rounded-2xl bg-[#5B3FD0] text-white text-sm font-extrabold">Drop Block</button>' +
          '<button type="button" id="towerResetBtn" class="min-h-[48px] px-4 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold">Restart</button>' +
        '</div>' +
      '</div>';

    var canvas = document.getElementById("towerCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var W = canvas.width, H = canvas.height, BH = 26;
    var stack = [], mover = null, score = 0, over = false, raf = null, running = true;

    function resetTower() {
      stack = [{ x: 90, w: 180, hue: 250 }];
      score = 0; over = false;
      spawnMover();
      var sc = document.getElementById("towerScore");
      if (sc) sc.textContent = "0";
    }

    function spawnMover() {
      var top = stack[stack.length - 1];
      var spd = Math.min(6.2, 2.2 + stack.length * 0.14);
      mover = { x: 10, w: top.w, vx: (stack.length % 2 === 0 ? 1 : -1) * spd, hue: (250 + stack.length * 16) % 360 };
      if (mover.vx < 0) mover.x = W - mover.w - 10;
    }

    function dropBlock() {
      if (over) { resetTower(); sfxClick(); return; }
      var top = stack[stack.length - 1];
      var left = Math.max(mover.x, top.x);
      var right = Math.min(mover.x + mover.w, top.x + top.w);
      var overlap = right - left;
      if (overlap <= 4) {
        over = true;
        sfxBad();
        return;
      }
      // Snap on near-perfect drop
      if (Math.abs(mover.x - top.x) <= 5) {
        left = top.x; overlap = top.w;
        sfxGood();
      } else {
        sfxClick();
      }
      stack.push({ x: left, w: overlap, hue: mover.hue });
      score += 1;
      setBest("tower", score);
      var sc = document.getElementById("towerScore");
      var bs = document.getElementById("towerBest");
      if (sc) sc.textContent = String(score);
      if (bs) bs.textContent = String(getBest("tower", 0));
      spawnMover();
    }

    function draw() {
      if (!running) return;
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(0, 0, W, H);

      var visibleOffset = Math.max(0, (stack.length - 9) * BH);
      for (var i = 0; i < stack.length; i++) {
        var b = stack[i];
        var y = H - 30 - (i + 1) * BH + visibleOffset;
        if (y > H + 30) continue;
        ctx.fillStyle = "hsl(" + b.hue + ", 78%, 60%)";
        ctx.fillRect(b.x, y, b.w, BH - 2);
      }

      if (mover && !over) {
        mover.x += mover.vx;
        if (mover.x <= 0) { mover.x = 0; mover.vx = Math.abs(mover.vx); }
        if (mover.x + mover.w >= W) { mover.x = W - mover.w; mover.vx = -Math.abs(mover.vx); }
        var my = H - 30 - (stack.length + 1) * BH + visibleOffset;
        ctx.fillStyle = "hsl(" + mover.hue + ", 85%, 65%)";
        ctx.fillRect(mover.x, my, mover.w, BH - 2);
      }

      if (over) {
        ctx.fillStyle = "rgba(15,23,42,0.72)";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.font = "800 28px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.fillText("Tower Collapsed!", W / 2, H / 2 - 12);
        ctx.font = "700 16px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.fillText("Height: " + score + "  ·  Tap to play again", W / 2, H / 2 + 22);
        ctx.textAlign = "left";
      }
      raf = requestAnimationFrame(draw);
    }

    resetTower();
    raf = requestAnimationFrame(draw);

    canvas.addEventListener("pointerdown", dropBlock);
    var db = document.getElementById("towerDropBtn");
    if (db) db.addEventListener("click", dropBlock);
    var rb = document.getElementById("towerResetBtn");
    if (rb) rb.addEventListener("click", function() { sfxClick(); resetTower(); });
    var onKey = function(e) { if (activeGame === "tower" && e.code === "Space") { e.preventDefault(); dropBlock(); } };
    global.addEventListener("keydown", onKey);
    registerCleanup(function() { running = false; if (raf) cancelAnimationFrame(raf); global.removeEventListener("keydown", onKey); });
  }

  // =========================================================================
  // 5. CRICKET SCORER (OVERS, WICKETS, EXTRAS, SHARE SCORECARD PDF)
  // =========================================================================
  function defaultCricket() {
    return {
      teamA: "Team A", teamB: "Team B", maxOvers: 6, innings: 1,
      inn1: { runs: 0, wickets: 0, balls: 0, extras: { wd: 0, nb: 0, b: 0, lb: 0 }, log: [] },
      inn2: { runs: 0, wickets: 0, balls: 0, extras: { wd: 0, nb: 0, b: 0, lb: 0 }, log: [] }
    };
  }
  var cric = loadJson(CRICKET_KEY, null) || defaultCricket();

  function curInnings() { return cric.innings === 1 ? cric.inn1 : cric.inn2; }
  function oversText(balls) { return Math.floor(balls / 6) + "." + (balls % 6); }
  function saveCricket() { saveJson(CRICKET_KEY, cric); }

  function addCricketBall(runs, kind) {
    var inn = curInnings();
    if (inn.wickets >= 10 || inn.balls >= cric.maxOvers * 6) {
      showToast("Innings complete", "Switch innings or start a new match.", "info");
      return;
    }
    var legal = true;
    var totalRuns = runs;
    var label = String(runs);
    if (kind === "wd") { legal = false; totalRuns = 1 + runs; inn.extras.wd += totalRuns; label = totalRuns > 1 ? totalRuns + "Wd" : "Wd"; }
    else if (kind === "nb") { legal = false; totalRuns = 1 + runs; inn.extras.nb += totalRuns; label = totalRuns > 1 ? totalRuns + "Nb" : "Nb"; }
    else if (kind === "b") { inn.extras.b += runs; label = runs + "B"; }
    else if (kind === "lb") { inn.extras.lb += runs; label = runs + "Lb"; }
    else if (kind === "W") { inn.wickets += 1; label = "W"; }

    inn.runs += totalRuns;
    if (legal) inn.balls += 1;
    inn.log.push({ runs: totalRuns, kind: kind || "run", legal: legal, label: label });
    saveCricket();
    if (kind === "W") sfxBad(); else if (runs >= 4) sfxGood(); else sfxClick();
    renderCricket(document.getElementById("oneoraGamePanel"));
  }

  function undoCricketBall() {
    var inn = curInnings();
    var last = inn.log.pop();
    if (!last) return;
    inn.runs = Math.max(0, inn.runs - last.runs);
    if (last.legal) inn.balls = Math.max(0, inn.balls - 1);
    if (last.kind === "W") inn.wickets = Math.max(0, inn.wickets - 1);
    if (last.kind === "wd") inn.extras.wd = Math.max(0, inn.extras.wd - last.runs);
    if (last.kind === "nb") inn.extras.nb = Math.max(0, inn.extras.nb - last.runs);
    if (last.kind === "b") inn.extras.b = Math.max(0, inn.extras.b - last.runs);
    if (last.kind === "lb") inn.extras.lb = Math.max(0, inn.extras.lb - last.runs);
    saveCricket(); sfxClick();
    renderCricket(document.getElementById("oneoraGamePanel"));
  }

  function exportCricketPdf() {
    var summary =
      "ONEORA Cricket Scorecard\n" +
      cric.teamA + " vs " + cric.teamB + " (" + cric.maxOvers + " Overs)\n" +
      cric.teamA + ": " + cric.inn1.runs + "/" + cric.inn1.wickets + " (" + oversText(cric.inn1.balls) + " ov) | Extras: Wd " + cric.inn1.extras.wd + ", Nb " + cric.inn1.extras.nb + ", B " + cric.inn1.extras.b + ", Lb " + cric.inn1.extras.lb + "\n" +
      cric.teamB + ": " + cric.inn2.runs + "/" + cric.inn2.wickets + " (" + oversText(cric.inn2.balls) + " ov) | Extras: Wd " + cric.inn2.extras.wd + ", Nb " + cric.inn2.extras.nb + ", B " + cric.inn2.extras.b + ", Lb " + cric.inn2.extras.lb;

    if (!global.PDFLib || !global.PDFLib.PDFDocument) {
      if (global.OneoraNative && typeof global.OneoraNative.shareText === "function") {
        global.OneoraNative.shareText("ONEORA Cricket Scorecard", summary);
      } else {
        showToast("Scorecard copied", summary, "info");
      }
      return;
    }

    global.PDFLib.PDFDocument.create().then(function(doc) {
      var page = doc.addPage([595, 842]);
      return doc.embedFont(global.PDFLib.StandardFonts.HelveticaBold).then(function(fBold) {
        return doc.embedFont(global.PDFLib.StandardFonts.Helvetica).then(function(fReg) {
          var rgb = global.PDFLib.rgb;
          page.drawRectangle({ x: 0, y: 745, width: 595, height: 97, color: rgb(0.36, 0.25, 0.82) });
          page.drawText("ONEORA CRICKET SCORECARD", { x: 42, y: 798, size: 20, font: fBold, color: rgb(1, 1, 1) });
          page.drawText(cric.teamA + " vs " + cric.teamB + "  ·  " + cric.maxOvers + " Overs Match  ·  " + new Date().toLocaleDateString(), { x: 42, y: 768, size: 11, font: fReg, color: rgb(0.92, 0.9, 1) });

          var y = 695;
          [ { name: cric.teamA, inn: cric.inn1, tag: "1st Innings" }, { name: cric.teamB, inn: cric.inn2, tag: "2nd Innings" } ].forEach(function(item) {
            var exTot = item.inn.extras.wd + item.inn.extras.nb + item.inn.extras.b + item.inn.extras.lb;
            var crr = item.inn.balls > 0 ? ((item.inn.runs / item.inn.balls) * 6).toFixed(2) : "0.00";
            page.drawText(item.tag + " — " + item.name, { x: 42, y: y, size: 14, font: fBold, color: rgb(0.15, 0.13, 0.22) });
            y -= 24;
            page.drawText("Score: " + item.inn.runs + " / " + item.inn.wickets + "   Overs: " + oversText(item.inn.balls) + " / " + cric.maxOvers + "   Run Rate: " + crr, { x: 42, y: y, size: 12, font: fBold, color: rgb(0.36, 0.25, 0.82) });
            y -= 20;
            page.drawText("Extras: " + exTot + " (Wd " + item.inn.extras.wd + ", Nb " + item.inn.extras.nb + ", B " + item.inn.extras.b + ", Lb " + item.inn.extras.lb + ")", { x: 42, y: y, size: 10.5, font: fReg, color: rgb(0.35, 0.32, 0.42) });
            y -= 20;
            var timeline = item.inn.log.map(function(b) { return b.label; }).join("  ") || "No balls bowled";
            page.drawText("Balls: " + timeline.slice(0, 88), { x: 42, y: y, size: 9.5, font: fReg, color: rgb(0.25, 0.25, 0.3) });
            y -= 48;
          });

          var resultText = "Match in progress";
          if (cric.inn2.runs > cric.inn1.runs) resultText = cric.teamB + " won by " + (10 - cric.inn2.wickets) + " wickets";
          else if (cric.inn2.balls >= cric.maxOvers * 6 || cric.inn2.wickets >= 10) {
            resultText = cric.inn1.runs > cric.inn2.runs ? cric.teamA + " won by " + (cric.inn1.runs - cric.inn2.runs) + " runs" : "Match Tied!";
          }
          page.drawText("Match Status: " + resultText, { x: 42, y: y, size: 13, font: fBold, color: rgb(0.02, 0.59, 0.41) });
          page.drawText("Generated offline by ONEORA", { x: 42, y: 40, size: 9, font: fReg, color: rgb(0.5, 0.5, 0.55) });
          return doc.save();
        });
      });
    }).then(function(bytes) {
      var blob = new Blob([bytes], { type: "application/pdf" });
      var fname = "ONEORA_Cricket_Scorecard_" + new Date().toISOString().slice(0, 10) + ".pdf";
      if (typeof global.shareFile === "function") {
        global.shareFile(blob, fname, {
          title: "ONEORA Cricket Scorecard",
          text: summary,
          mimeType: "application/pdf"
        });
        sfxGood();
        return;
      }
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url; a.download = fname; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function() { URL.revokeObjectURL(url); }, 3000);
      sfxGood();
      showToast("Scorecard PDF saved", fname, "success");
    }).catch(function(err) {
      showToast("PDF export failed", String(err && err.message || err), "error");
    });
  }

  function renderCricket(host) {
    if (!host) return;
    var inn = curInnings();
    var crr = inn.balls > 0 ? ((inn.runs / inn.balls) * 6).toFixed(2) : "0.00";
    var exTot = inn.extras.wd + inn.extras.nb + inn.extras.b + inn.extras.lb;
    var targetHtml = "";
    if (cric.innings === 2) {
      var need = Math.max(0, cric.inn1.runs + 1 - inn.runs);
      var remBalls = Math.max(0, cric.maxOvers * 6 - inn.balls);
      var rrr = remBalls > 0 ? ((need / remBalls) * 6).toFixed(2) : "—";
      targetHtml = '<div class="text-xs font-extrabold text-[#059669] dark:text-[#34D399]">Target ' + (cric.inn1.runs + 1) + ' · Need ' + need + ' off ' + remBalls + ' balls (RRR ' + rrr + ')</div>';
    }
    var recentBalls = inn.log.slice(-12);

    host.innerHTML =
      '<div class="max-w-xl mx-auto p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4">' +
        '<div class="grid grid-cols-3 gap-2">' +
          '<input id="cricTeamA" type="text" value="' + escHtml(cric.teamA) + '" aria-label="Team A" class="min-h-[44px] px-3 rounded-xl border border-[var(--oneora-border)] bg-transparent text-xs font-extrabold"/>' +
          '<input id="cricTeamB" type="text" value="' + escHtml(cric.teamB) + '" aria-label="Team B" class="min-h-[44px] px-3 rounded-xl border border-[var(--oneora-border)] bg-transparent text-xs font-extrabold"/>' +
          '<select id="cricOvers" aria-label="Overs" class="min-h-[44px] px-2 rounded-xl border border-[var(--oneora-border)] bg-[var(--oneora-surface)] text-xs font-extrabold">' +
            [4, 5, 6, 8, 10, 12, 15, 20, 50].map(function(o) { return '<option value="' + o + '"' + (cric.maxOvers === o ? ' selected' : '') + '>' + o + ' Overs</option>'; }).join("") +
          '</select>' +
        '</div>' +
        '<div class="p-4 rounded-2xl bg-[#5B3FD0]/10 dark:bg-[#5B3FD0]/20 space-y-1.5">' +
          '<div class="flex items-center justify-between text-xs font-bold">' +
            '<span>' + escHtml(cric.innings === 1 ? cric.teamA + " (1st Inn)" : cric.teamB + " (2nd Inn)") + '</span>' +
            '<span class="tabular-nums">CRR ' + crr + '</span>' +
          '</div>' +
          '<div class="flex items-baseline gap-3">' +
            '<span class="text-4xl font-extrabold tabular-nums text-[#2B2236] dark:text-[#F5EEFF]">' + inn.runs + '/' + inn.wickets + '</span>' +
            '<span class="text-sm font-bold tabular-nums text-[#5C506B] dark:text-[#C5B9DA]">(' + oversText(inn.balls) + ' / ' + cric.maxOvers + ' ov)</span>' +
          '</div>' +
          '<div class="text-[11px] font-semibold tabular-nums text-[#5C506B] dark:text-[#C5B9DA]">Extras: ' + exTot + ' (Wd ' + inn.extras.wd + ', Nb ' + inn.extras.nb + ', B ' + inn.extras.b + ', Lb ' + inn.extras.lb + ')</div>' +
          targetHtml +
        '</div>' +
        '<div class="flex items-center gap-1.5 overflow-x-auto pb-1">' +
          (recentBalls.length ? recentBalls.map(function(b) {
            var bg = b.kind === "W" ? "bg-[#E11D48] text-white" : b.runs >= 4 ? "bg-[#059669] text-white" : "bg-black/[0.06] dark:bg-white/[0.08]";
            return '<span class="min-w-[34px] h-[34px] px-2 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 ' + bg + '">' + escHtml(b.label) + '</span>';
          }).join("") : '<span class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">Tap a run button below to score the first ball</span>') +
        '</div>' +
        '<div class="grid grid-cols-6 gap-2">' +
          [0, 1, 2, 3, 4, 6].map(function(r) {
            return '<button type="button" data-cric-run="' + r + '" class="min-h-[48px] rounded-2xl border border-[var(--oneora-border)] font-extrabold text-base active:scale-95 transition ' + (r >= 4 ? 'bg-[#059669]/15 text-[#059669] dark:text-[#34D399]' : '') + '">' + r + '</button>';
          }).join("") +
        '</div>' +
        '<div class="grid grid-cols-5 gap-2">' +
          '<button type="button" data-cric-ex="wd" class="min-h-[44px] rounded-xl border border-[var(--oneora-border)] text-xs font-extrabold">Wide</button>' +
          '<button type="button" data-cric-ex="nb" class="min-h-[44px] rounded-xl border border-[var(--oneora-border)] text-xs font-extrabold">No Ball</button>' +
          '<button type="button" data-cric-ex="b" class="min-h-[44px] rounded-xl border border-[var(--oneora-border)] text-xs font-extrabold">Bye +1</button>' +
          '<button type="button" data-cric-ex="lb" class="min-h-[44px] rounded-xl border border-[var(--oneora-border)] text-xs font-extrabold">Leg Bye</button>' +
          '<button type="button" data-cric-ex="W" class="min-h-[44px] rounded-xl bg-[#E11D48] text-white text-xs font-extrabold">OUT</button>' +
        '</div>' +
        '<div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">' +
          '<button type="button" id="cricUndoBtn" class="min-h-[44px] rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold">Undo Ball</button>' +
          '<button type="button" id="cricSwitchBtn" class="min-h-[44px] rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold">' + (cric.innings === 1 ? "2nd Innings" : "1st Innings") + '</button>' +
          '<button type="button" id="cricPdfBtn" class="min-h-[44px] rounded-2xl bg-[#5B3FD0] text-white text-xs font-extrabold">Share PDF</button>' +
          '<button type="button" id="cricNewBtn" class="min-h-[44px] rounded-2xl border border-[#E11D48]/40 text-[#E11D48] text-xs font-extrabold">New Match</button>' +
        '</div>' +
      '</div>';

    host.querySelectorAll("[data-cric-run]").forEach(function(b) {
      b.addEventListener("click", function() { addCricketBall(Number(b.getAttribute("data-cric-run")), "run"); });
    });
    host.querySelectorAll("[data-cric-ex]").forEach(function(b) {
      b.addEventListener("click", function() {
        var k = b.getAttribute("data-cric-ex");
        addCricketBall(k === "b" || k === "lb" ? 1 : 0, k);
      });
    });
    var tA = document.getElementById("cricTeamA");
    var tB = document.getElementById("cricTeamB");
    var ov = document.getElementById("cricOvers");
    if (tA) tA.addEventListener("change", function() { cric.teamA = tA.value.trim() || "Team A"; saveCricket(); });
    if (tB) tB.addEventListener("change", function() { cric.teamB = tB.value.trim() || "Team B"; saveCricket(); });
    if (ov) ov.addEventListener("change", function() { cric.maxOvers = Number(ov.value) || 6; saveCricket(); renderCricket(host); });
    var uBtn = document.getElementById("cricUndoBtn");
    if (uBtn) uBtn.addEventListener("click", undoCricketBall);
    var sBtn = document.getElementById("cricSwitchBtn");
    if (sBtn) sBtn.addEventListener("click", function() { cric.innings = cric.innings === 1 ? 2 : 1; saveCricket(); sfxClick(); renderCricket(host); });
    var pBtn = document.getElementById("cricPdfBtn");
    if (pBtn) pBtn.addEventListener("click", exportCricketPdf);
    var nBtn = document.getElementById("cricNewBtn");
    if (nBtn) nBtn.addEventListener("click", function() { cric = defaultCricket(); saveCricket(); sfxClick(); renderCricket(host); });
  }

  // =========================================================================
  // 6. COIN TOSS
  // =========================================================================
  var coinState = { side: "HEADS", heads: 0, tails: 0, spinning: false };
  function renderCoin(host) {
    host.innerHTML =
      '<div class="max-w-sm mx-auto p-6 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] text-center space-y-5">' +
        '<h3 class="text-xl font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Coin Toss</h3>' +
        '<div id="coinDisc" class="w-36 h-36 mx-auto rounded-full flex items-center justify-center text-2xl font-extrabold text-white shadow-xl select-none transition-transform duration-500" style="background:linear-gradient(135deg,#F59E0B,#D97706);border:6px solid #FDE68A;">' + coinState.side + '</div>' +
        '<div class="text-xs font-bold tabular-nums text-[#5C506B] dark:text-[#C5B9DA]">Heads: ' + coinState.heads + '  ·  Tails: ' + coinState.tails + '</div>' +
        '<button type="button" id="coinFlipBtn" class="w-full min-h-[48px] rounded-2xl bg-[#5B3FD0] text-white text-sm font-extrabold">Flip Coin</button>' +
      '</div>';

    var btn = document.getElementById("coinFlipBtn");
    if (btn) btn.addEventListener("click", function() {
      if (coinState.spinning) return;
      coinState.spinning = true;
      sfxClick();
      var disc = document.getElementById("coinDisc");
      if (disc) disc.style.transform = "rotateY(720deg) scale(1.08)";
      var tid = setTimeout(function() {
        coinState.spinning = false;
        if (Math.random() < 0.5) { coinState.side = "HEADS"; coinState.heads++; }
        else { coinState.side = "TAILS"; coinState.tails++; }
        sfxGood();
        renderCoin(host);
      }, 460);
      registerCleanup(function() { clearTimeout(tid); });
    });
  }

  // =========================================================================
  // 7. DICE ROLLER (1-6 DICE WITH SVG PIPS)
  // =========================================================================
  var diceState = { count: 2, vals: [4, 6] };
  function diceSvg(n) {
    var pos = {
      1: [[50,50]], 2: [[28,28],[72,72]], 3: [[28,28],[50,50],[72,72]],
      4: [[28,28],[72,28],[28,72],[72,72]], 5: [[28,28],[72,28],[50,50],[28,72],[72,72]],
      6: [[28,24],[72,24],[28,50],[72,50],[28,76],[72,76]]
    }[n] || [[50,50]];
    return '<svg viewBox="0 0 100 100" class="w-20 h-20 rounded-2xl bg-white dark:bg-[#1E1930] border-2 border-[#5B3FD0]/35 shadow-sm">' +
      pos.map(function(p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="9" fill="#5B3FD0"/>'; }).join("") + '</svg>';
  }
  function renderDice(host) {
    var sum = diceState.vals.reduce(function(a, b) { return a + b; }, 0);
    host.innerHTML =
      '<div class="max-w-md mx-auto p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] text-center space-y-4">' +
        '<div class="flex items-center justify-between">' +
          '<h3 class="text-xl font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Dice Roller</h3>' +
          '<div class="flex gap-1">' +
            [1,2,3,4,5,6].map(function(k) {
              return '<button type="button" data-dice-n="' + k + '" class="min-w-[36px] min-h-[36px] rounded-xl border text-xs font-extrabold ' + (diceState.count === k ? 'bg-[#5B3FD0] text-white border-[#5B3FD0]' : 'border-[var(--oneora-border)]') + '">' + k + '</button>';
            }).join("") +
          '</div>' +
        '</div>' +
        '<div class="flex flex-wrap justify-center gap-3 py-3">' + diceState.vals.map(diceSvg).join("") + '</div>' +
        '<div class="text-lg font-extrabold tabular-nums text-[#5B3FD0] dark:text-[#CBBBFF]">Total: ' + sum + '</div>' +
        '<button type="button" id="diceRollBtn" class="w-full min-h-[48px] rounded-2xl bg-[#5B3FD0] text-white text-sm font-extrabold">Roll Dice</button>' +
      '</div>';

    host.querySelectorAll("[data-dice-n]").forEach(function(b) {
      b.addEventListener("click", function() {
        diceState.count = Number(b.getAttribute("data-dice-n"));
        diceState.vals = [];
        for (var i = 0; i < diceState.count; i++) diceState.vals.push(Math.floor(Math.random() * 6) + 1);
        sfxClick(); renderDice(host);
      });
    });
    var rBtn = document.getElementById("diceRollBtn");
    if (rBtn) rBtn.addEventListener("click", function() {
      diceState.vals = [];
      for (var i = 0; i < diceState.count; i++) diceState.vals.push(Math.floor(Math.random() * 6) + 1);
      sfxGood(); renderDice(host);
    });
  }

  // =========================================================================
  // 8. MATH GAME (60s MENTAL SPRINT)
  // =========================================================================
  function renderMath(host) {
    var score = 0, left = 60, active = false, diff = "med", ans = 0, timer = null, streak = 0;

    function nextQ() {
      var max = diff === "easy" ? 12 : diff === "hard" ? 35 : 20;
      var ops = diff === "easy" ? ["+", "-"] : ["+", "-", "×", "÷"];
      var op = ops[Math.floor(Math.random() * ops.length)];
      var a = Math.floor(Math.random() * max) + 2;
      var b = Math.floor(Math.random() * max) + 2;
      if (op === "-" && b > a) { var t = a; a = b; b = t; }
      if (op === "÷") { ans = Math.floor(Math.random() * 11) + 2; b = Math.floor(Math.random() * 9) + 2; a = ans * b; }
      else if (op === "+") ans = a + b;
      else if (op === "-") ans = a - b;
      else { a = Math.floor(Math.random() * 12) + 2; b = Math.floor(Math.random() * 12) + 2; ans = a * b; }

      var opts = [ans];
      while (opts.length < 4) {
        var d = Math.floor(Math.random() * 15) - 7;
        var cand = Math.max(0, ans + (d === 0 ? 3 : d));
        if (opts.indexOf(cand) < 0) opts.push(cand);
      }
      opts.sort(function() { return Math.random() - 0.5; });

      var qEl = document.getElementById("mathQ");
      var optEl = document.getElementById("mathOpts");
      if (qEl) qEl.textContent = a + " " + op + " " + b + " = ?";
      if (optEl) {
        optEl.innerHTML = opts.map(function(o) {
          return '<button type="button" data-math-ans="' + o + '" class="min-h-[54px] rounded-2xl border border-[var(--oneora-border)] bg-black/[0.03] dark:bg-white/[0.05] text-lg font-extrabold tabular-nums active:scale-95 transition">' + o + '</button>';
        }).join("");
        optEl.querySelectorAll("[data-math-ans]").forEach(function(btn) {
          btn.addEventListener("click", function() {
            if (!active) return;
            var picked = Number(btn.getAttribute("data-math-ans"));
            if (picked === ans) { streak++; score += 10 + Math.min(streak * 2, 20); setBest("math", score); sfxGood(); }
            else { streak = 0; score = Math.max(0, score - 5); sfxBad(); }
            var scEl = document.getElementById("mathScore");
            var bsEl = document.getElementById("mathBest");
            if (scEl) scEl.textContent = String(score);
            if (bsEl) bsEl.textContent = String(getBest("math", 0));
            nextQ();
          });
        });
      }
    }

    host.innerHTML =
      '<div class="max-w-md mx-auto p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4 text-center">' +
        '<div class="flex items-center justify-between text-xs font-extrabold tabular-nums">' +
          '<span>Score: <strong id="mathScore" class="text-[#5B3FD0] dark:text-[#CBBBFF]">0</strong></span>' +
          '<span>Time: <strong id="mathTime">60s</strong></span>' +
          '<span>Best: <strong id="mathBest">' + getBest("math", 0) + '</strong></span>' +
        '</div>' +
        '<div class="flex justify-center gap-1.5">' +
          ["easy", "med", "hard"].map(function(d) {
            return '<button type="button" data-math-diff="' + d + '" class="min-h-[38px] px-3 rounded-xl border text-xs font-extrabold ' + (diff === d ? 'bg-[#5B3FD0] text-white border-[#5B3FD0]' : 'border-[var(--oneora-border)]') + '">' + (d === "easy" ? "Easy" : d === "med" ? "Medium" : "Hard") + '</button>';
          }).join("") +
        '</div>' +
        '<div id="mathQ" class="text-4xl font-extrabold tabular-nums py-4 text-[#2B2236] dark:text-[#F5EEFF]">Ready?</div>' +
        '<div id="mathOpts" class="grid grid-cols-2 gap-2.5"></div>' +
        '<button type="button" id="mathStartBtn" class="w-full min-h-[48px] rounded-2xl bg-[#5B3FD0] text-white text-sm font-extrabold">Start 60s Sprint</button>' +
      '</div>';

    host.querySelectorAll("[data-math-diff]").forEach(function(b) {
      b.addEventListener("click", function() {
        diff = b.getAttribute("data-math-diff");
        sfxClick();
        host.querySelectorAll("[data-math-diff]").forEach(function(x) {
          var a = x.getAttribute("data-math-diff") === diff;
          x.className = "min-h-[38px] px-3 rounded-xl border text-xs font-extrabold " + (a ? "bg-[#5B3FD0] text-white border-[#5B3FD0]" : "border-[var(--oneora-border)]");
        });
      });
    });

    var startBtn = document.getElementById("mathStartBtn");
    if (startBtn) startBtn.addEventListener("click", function() {
      if (timer) clearInterval(timer);
      score = 0; left = 60; streak = 0; active = true;
      var scEl = document.getElementById("mathScore");
      var tmEl = document.getElementById("mathTime");
      if (scEl) scEl.textContent = "0";
      if (tmEl) tmEl.textContent = "60s";
      sfxClick();
      nextQ();
      timer = setInterval(function() {
        left -= 1;
        if (tmEl) tmEl.textContent = left + "s";
        if (left <= 0) {
          clearInterval(timer); timer = null; active = false;
          var qEl = document.getElementById("mathQ");
          if (qEl) qEl.textContent = "Time Up! Score: " + score;
          sfxGood();
        }
      }, 1000);
      registerCleanup(function() { if (timer) clearInterval(timer); });
    });
  }

  // =========================================================================
  // 9. TUG OF WAR (2-PLAYER RAPID TAP OR VS BOT)
  // =========================================================================
  function renderTug(host) {
    var pos = 50, mode = "pvp", over = false, botTimer = null, w1 = 0, w2 = 0;
    function updateBar() {
      var bar = document.getElementById("tugMarker");
      var st = document.getElementById("tugStatus");
      if (bar) bar.style.left = pos + "%";
      if (st) {
        if (pos <= 5) { over = true; w1++; st.textContent = "Player 1 Wins!"; sfxGood(); stopBot(); }
        else if (pos >= 95) { over = true; w2++; st.textContent = (mode === "cpu" ? "Bot" : "Player 2") + " Wins!"; sfxBad(); stopBot(); }
        else st.textContent = "P1: " + w1 + "  ·  " + (mode === "cpu" ? "Bot" : "P2") + ": " + w2;
      }
    }
    function stopBot() { if (botTimer) { clearInterval(botTimer); botTimer = null; } }
    function resetRound() {
      pos = 50; over = false; stopBot(); updateBar();
      if (mode === "cpu") {
        botTimer = setInterval(function() { if (!over) { pos = Math.min(96, pos + 2.4); updateBar(); } }, 240);
        registerCleanup(stopBot);
      }
    }

    host.innerHTML =
      '<div class="max-w-md mx-auto p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4 text-center">' +
        '<div class="flex items-center justify-between">' +
          '<h3 class="text-xl font-extrabold">Tug of War</h3>' +
          '<div class="flex gap-1.5">' +
            '<button type="button" data-tug-m="pvp" class="min-h-[38px] px-3 rounded-xl border text-xs font-extrabold bg-[#5B3FD0] text-white border-[#5B3FD0]">2 Players</button>' +
            '<button type="button" data-tug-m="cpu" class="min-h-[38px] px-3 rounded-xl border border-[var(--oneora-border)] text-xs font-extrabold">vs Bot</button>' +
          '</div>' +
        '</div>' +
        '<button type="button" id="tugP2Btn" class="w-full min-h-[78px] rounded-2xl bg-[#E11D48] text-white text-base font-extrabold active:scale-95 transition">PLAYER 2 · TAP TO PULL ▲</button>' +
        '<div class="space-y-2 py-2">' +
          '<div id="tugStatus" class="text-xs font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF]">P1: 0 · P2: 0</div>' +
          '<div class="relative h-5 rounded-full bg-gradient-to-r from-[#5B3FD0] via-slate-300 to-[#E11D48]">' +
            '<div id="tugMarker" class="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-white border-4 border-slate-900 shadow" style="left:50%"></div>' +
          '</div>' +
        '</div>' +
        '<button type="button" id="tugP1Btn" class="w-full min-h-[78px] rounded-2xl bg-[#5B3FD0] text-white text-base font-extrabold active:scale-95 transition">PLAYER 1 · TAP TO PULL ▼</button>' +
        '<button type="button" id="tugResetBtn" class="min-h-[44px] px-5 rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold">Reset Round</button>' +
      '</div>';

    var p1 = document.getElementById("tugP1Btn");
    var p2 = document.getElementById("tugP2Btn");
    if (p1) p1.addEventListener("pointerdown", function() { if (over) return; pos = Math.max(4, pos - 4); sfxTick(); updateBar(); });
    if (p2) p2.addEventListener("pointerdown", function() { if (over || mode === "cpu") return; pos = Math.min(96, pos + 4); sfxTick(); updateBar(); });
    var rst = document.getElementById("tugResetBtn");
    if (rst) rst.addEventListener("click", function() { sfxClick(); resetRound(); });
    host.querySelectorAll("[data-tug-m]").forEach(function(b) {
      b.addEventListener("click", function() {
        mode = b.getAttribute("data-tug-m");
        if (p2) p2.textContent = mode === "cpu" ? "BOT PULLING AUTOMATICALLY" : "PLAYER 2 · TAP TO PULL ▲";
        host.querySelectorAll("[data-tug-m]").forEach(function(x) {
          var a = x.getAttribute("data-tug-m") === mode;
          x.className = "min-h-[38px] px-3 rounded-xl border text-xs font-extrabold " + (a ? "bg-[#5B3FD0] text-white border-[#5B3FD0]" : "border-[var(--oneora-border)]");
        });
        resetRound();
      });
    });
  }

  // =========================================================================
  // 10. LUCKY WHEEL (EDITABLE OPTIONS, SMOOTH SPIN, TICK FX)
  // =========================================================================
  var wheelOpts = loadJson(WHEEL_OPTS_KEY, ["Biryani", "Pizza", "Momo", "Pasta", "Dosa", "Burger"]);
  function renderWheel(host) {
    var angle = 0, spinning = false, raf = null;
    var colors = ["#5B3FD0", "#0891B2", "#059669", "#D97706", "#E11D48", "#7C3AED", "#2563EB", "#EA580C"];

    host.innerHTML =
      '<div class="max-w-xl mx-auto p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] grid grid-cols-1 md:grid-cols-2 gap-5 items-center">' +
        '<div class="flex flex-col items-center space-y-3">' +
          '<div class="relative">' +
            '<div class="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 z-10 text-xl text-[#E11D48]" aria-hidden="true">▼</div>' +
            '<canvas id="wheelCanvas" width="280" height="280" class="w-full max-w-[260px] aspect-square h-auto rounded-full mx-auto"></canvas>' +
          '</div>' +
          '<div id="wheelResult" class="text-base font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF] min-h-[24px]">Tap Spin!</div>' +
          '<button type="button" id="wheelSpinBtn" class="w-full min-h-[48px] rounded-2xl bg-[#5B3FD0] text-white text-sm font-extrabold">Spin Wheel</button>' +
        '</div>' +
        '<div class="space-y-2.5">' +
          '<label for="wheelOptsArea" class="block text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Editable Options (one per line)</label>' +
          '<textarea id="wheelOptsArea" rows="6" class="w-full p-3 rounded-2xl border border-[var(--oneora-border)] bg-transparent text-xs font-semibold">' + escHtml(wheelOpts.join("\n")) + '</textarea>' +
          '<button type="button" id="wheelApplyBtn" class="w-full min-h-[44px] rounded-2xl border border-[var(--oneora-border)] text-xs font-extrabold">Update Wheel</button>' +
        '</div>' +
      '</div>';

    var canvas = document.getElementById("wheelCanvas");
    var ctx = canvas ? canvas.getContext("2d") : null;

    function drawWheel() {
      if (!ctx || !wheelOpts.length) return;
      var cx = 140, cy = 140, r = 128;
      var n = wheelOpts.length;
      var arc = (Math.PI * 2) / n;
      ctx.clearRect(0, 0, 280, 280);
      for (var i = 0; i < n; i++) {
        var st = angle + i * arc;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, st, st + arc);
        ctx.closePath();
        ctx.fillStyle = colors[i % colors.length];
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(st + arc / 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "800 12px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(wheelOpts[i].slice(0, 14), r - 12, 4);
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fillStyle = "#FFFFFF"; ctx.fill();
    }

    drawWheel();

    var applyBtn = document.getElementById("wheelApplyBtn");
    if (applyBtn) applyBtn.addEventListener("click", function() {
      var ta = document.getElementById("wheelOptsArea");
      var lines = (ta ? ta.value : "").split("\n").map(function(s) { return s.trim(); }).filter(Boolean);
      if (lines.length < 2) { showToast("Add at least 2 options", "", "warning"); return; }
      wheelOpts = lines.slice(0, 16);
      saveJson(WHEEL_OPTS_KEY, wheelOpts);
      sfxClick(); drawWheel();
    });

    var spinBtn = document.getElementById("wheelSpinBtn");
    if (spinBtn) spinBtn.addEventListener("click", function() {
      if (spinning || wheelOpts.length < 2) return;
      spinning = true;
      var startAngle = angle;
      var extra = Math.PI * 2 * (5 + Math.random() * 4);
      var duration = 3200;
      var startTs = performance.now();
      var lastSlice = -1;

      function step(now) {
        var t = Math.min(1, (now - startTs) / duration);
        var ease = 1 - Math.pow(1 - t, 3);
        angle = startAngle + extra * ease;
        drawWheel();
        var n = wheelOpts.length;
        var pointerAngle = ((-angle - Math.PI / 2) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        var idx = Math.floor(pointerAngle / ((Math.PI * 2) / n)) % n;
        if (idx !== lastSlice) { lastSlice = idx; sfxTick(); }
        if (t < 1) { raf = requestAnimationFrame(step); }
        else {
          spinning = false;
          var resEl = document.getElementById("wheelResult");
          if (resEl) resEl.textContent = "Winner: " + wheelOpts[idx];
          sfxGood();
        }
      }
      raf = requestAnimationFrame(step);
      registerCleanup(function() { if (raf) cancelAnimationFrame(raf); });
    });
  }

  // =========================================================================
  // 11. SPIN THE BOTTLE
  // =========================================================================
  function renderBottle(host) {
    var rot = 0, spinning = false;
    host.innerHTML =
      '<div class="max-w-sm mx-auto p-6 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] text-center space-y-5">' +
        '<h3 class="text-xl font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Spin the Bottle</h3>' +
        '<div class="w-64 h-64 mx-auto rounded-full bg-black/[0.04] dark:bg-white/[0.05] border-2 border-dashed border-[#5B3FD0]/30 flex items-center justify-center relative">' +
          '<svg id="bottleSvg" viewBox="0 0 120 220" class="w-24 h-44 select-none cursor-pointer" style="transition:transform 2.8s cubic-bezier(0.12, 0.85, 0.2, 1);">' +
            '<rect x="46" y="10" width="28" height="24" rx="5" fill="#D97706"/>' +
            '<path d="M48 34 L72 34 L82 78 L88 94 L88 196 Q88 210 74 210 L46 210 Q32 210 32 196 L32 94 L38 78 Z" fill="#059669" stroke="#047857" stroke-width="3"/>' +
            '<rect x="40" y="112" width="40" height="52" rx="6" fill="#ECFDF5" opacity="0.9"/>' +
            '<text x="60" y="142" text-anchor="middle" font-size="11" font-weight="800" fill="#047857">ONEORA</text>' +
          '</svg>' +
        '</div>' +
        '<div id="bottleDeg" class="text-xs font-bold text-[#5C506B] dark:text-[#C5B9DA]">Tap the bottle or button to spin</div>' +
        '<button type="button" id="bottleSpinBtn" class="w-full min-h-[48px] rounded-2xl bg-[#5B3FD0] text-white text-sm font-extrabold">Spin Bottle</button>' +
      '</div>';

    var spin = function() {
      if (spinning) return;
      spinning = true;
      sfxClick();
      rot += 1080 + Math.floor(Math.random() * 1440);
      var svg = document.getElementById("bottleSvg");
      if (svg) svg.style.transform = "rotate(" + rot + "deg)";
      var tid = setTimeout(function() {
        spinning = false;
        var norm = ((rot % 360) + 360) % 360;
        var degEl = document.getElementById("bottleDeg");
        if (degEl) degEl.textContent = "Pointing at " + norm + "°";
        sfxGood();
      }, 2850);
      registerCleanup(function() { clearTimeout(tid); });
    };

    var svg = document.getElementById("bottleSvg");
    if (svg) svg.addEventListener("click", spin);
    var btn = document.getElementById("bottleSpinBtn");
    if (btn) btn.addEventListener("click", spin);
  }

  // =========================================================================
  // SHELL & LIFECYCLE
  // =========================================================================
  var BASE_GAME_TILES = [
    { id: "g2048", title: "2048 Puzzle", desc: "Slide tiles to combine numbers up to 2048.", bg: "#EFEAFF", fg: "#5B3FD0", badge: "2048" },
    { id: "tictactoe", title: "Tic Tac Toe", desc: "Play 3×3 X-O offline vs friend or AI bot.", bg: "#D6E8FF", fg: "#1A4B8C", badge: "X·O" },
    { id: "rps", title: "Rock Paper Scissors", desc: "Quick 3-round duel against ONEORA bot.", bg: "#FFE7C2", fg: "#804800", badge: "RPS" },
    { id: "tower", title: "Tower Block", desc: "Stack falling blocks as high as you can.", bg: "#CFF3E2", fg: "#115E42", badge: "BLK" },
    { id: "cricket", title: "Cricket Scorer", desc: "Track runs, wickets, overs and partnerships.", bg: "#CFF5FA", fg: "#0C667E", badge: "RUN" },
    { id: "coin", title: "Coin Toss", desc: "Flip a realistic Heads or Tails coin.", bg: "#FFF1A8", fg: "#6E5000", badge: "FLIP" },
    { id: "dice", title: "Dice Roller", desc: "Roll 1 to 6 Ludo & board-game dice.", bg: "#FFD6D6", fg: "#8E1B3B", badge: "D6" },
    { id: "math", title: "60s Math Sprint", desc: "Beat your high score in mental math.", bg: "#EFEAFF", fg: "#5B3FD0", badge: "+−×" },
    { id: "tug", title: "Tug of War", desc: "Fast 2-player tap duel on one phone.", bg: "#FFD6D6", fg: "#8E1B3B", badge: "2P" },
    { id: "wheel", title: "Lucky Wheel", desc: "Spin custom choices to decide anything.", bg: "#FFE7C2", fg: "#804800", badge: "SPIN" },
    { id: "bottle", title: "Spin the Bottle", desc: "Tap the bottle to spin for group games.", bg: "#CFF3E2", fg: "#115E42", badge: "360°" }
  ];

  function getAllGameTiles() {
    var plus = (global.OneoraGamesPlus && typeof global.OneoraGamesPlus.getCatalogMeta === "function")
      ? global.OneoraGamesPlus.getCatalogMeta().map(function (m) { m.isNew = true; return m; })
      : [];
    return plus.concat(BASE_GAME_TILES);
  }

  function renderActiveGame() {
    runCleanups();
    if (global.OneoraGamesPlus && typeof global.OneoraGamesPlus.stop === "function") {
      global.OneoraGamesPlus.stop();
    }
    var host = document.getElementById("oneoraGamePanel");
    if (!host) return;
    if (global.OneoraGamesPlus && global.OneoraGamesPlus.isNewGame(activeGame)) {
      global.OneoraGamesPlus.render(activeGame, host);
      return;
    }
    if (activeGame === "g2048") render2048(host);
    else if (activeGame === "tictactoe") renderTtt(host);
    else if (activeGame === "rps") renderRps(host);
    else if (activeGame === "tower") renderTower(host);
    else if (activeGame === "cricket") renderCricket(host);
    else if (activeGame === "coin") renderCoin(host);
    else if (activeGame === "dice") renderDice(host);
    else if (activeGame === "math") renderMath(host);
    else if (activeGame === "tug") renderTug(host);
    else if (activeGame === "wheel") renderWheel(host);
    else if (activeGame === "bottle") renderBottle(host);
  }

  function render(sub) {
    var root = document.getElementById("oneoraGamesRoot");
    if (!root) return;
    if (sub === "hub") {
      activeGame = "hub";
    } else if (sub && GAME_IDS.indexOf(sub) >= 0) {
      activeGame = sub;
    } else if (!mounted) {
      activeGame = "hub";
    }

    if (activeGame === "hub") {
      runCleanups();
      root.innerHTML =
        '<div class="space-y-4 pb-6">' +
          '<div class="flex items-center justify-end gap-2">' +
            '<button type="button" id="oneoraGamesSoundBtn" class="min-h-[40px] px-3 rounded-xl border text-xs font-extrabold ' + (prefs.sound ? 'bg-[#5B3FD0] text-white border-[#5B3FD0]' : 'border-[var(--oneora-border)]') + '">Sound: ' + (prefs.sound ? "ON" : "OFF") + '</button>' +
            '<button type="button" id="oneoraGamesHapticBtn" class="min-h-[40px] px-3 rounded-xl border text-xs font-extrabold ' + (prefs.haptic ? 'bg-[#5B3FD0] text-white border-[#5B3FD0]' : 'border-[var(--oneora-border)]') + '">Haptic: ' + (prefs.haptic ? "ON" : "OFF") + '</button>' +
          '</div>' +
          '<div class="oneora-tile-hub-grid is-wide-desktop">' +
            getAllGameTiles().map(function(t) {
              var newTag = t.isNew && global.OneoraGamesPlus ? '<span class="ogp-new-badge">' + escHtml(global.OneoraGamesPlus.getLabel("newBadge")) + '</span>' : '';
              var iconHtml = (t.isNew && global.OneoraGamesPlus)
                ? '<div class="ogp-hub-thumb">' + global.OneoraGamesPlus.getThumbnailSvg(t.id) + newTag + '</div>'
                : '<div class="oneora-tile-hub-icon text-sm font-black tracking-tight" style="background:' + t.bg + ';color:' + t.fg + '">' + escHtml(t.badge) + '</div>';
              return (
                '<button type="button" data-game-tile="' + t.id + '" class="oneora-tile-hub-card">' +
                  iconHtml +
                  '<div class="oneora-tile-hub-title">' + escHtml(t.title) + '</div>' +
                  '<div class="oneora-tile-hub-desc">' + escHtml(t.desc) + '</div>' +
                '</button>'
              );
            }).join("") +
          '</div>' +
        '</div>';

      var sBtn = document.getElementById("oneoraGamesSoundBtn");
      if (sBtn) sBtn.addEventListener("click", function() {
        prefs.sound = !prefs.sound;
        try { localStorage.setItem(SOUND_KEY, prefs.sound ? "1" : "0"); } catch (e) {}
        if (prefs.sound) sfxClick();
        render("hub");
      });
      var hBtn = document.getElementById("oneoraGamesHapticBtn");
      if (hBtn) hBtn.addEventListener("click", function() {
        prefs.haptic = !prefs.haptic;
        try { localStorage.setItem(HAPTIC_KEY, prefs.haptic ? "1" : "0"); } catch (e) {}
        if (prefs.haptic) haptic(10);
        render("hub");
      });
      root.querySelectorAll("[data-game-tile]").forEach(function(btn) {
        btn.addEventListener("click", function() {
          var next = btn.getAttribute("data-game-tile");
          if (next) {
            sfxClick();
            render(next);
          }
        });
      });
      mounted = true;
      return;
    }

    var allTiles = getAllGameTiles();
    var meta = allTiles.find(function(t) { return t.id === activeGame; }) || allTiles[0];
    root.innerHTML =
      '<div class="space-y-4 pb-6">' +
        '<div class="oneora-subscreen-bar">' +
          '<button type="button" id="gamesBackHubBtn" class="oneora-subscreen-back">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>' +
            '<span>Play Zone</span>' +
          '</button>' +
          '<h3 class="text-[17px] font-extrabold text-[var(--oneora-text)] truncate flex-1">' + escHtml(meta.title) + '</h3>' +
        '</div>' +
        '<div id="oneoraGamePanel"></div>' +
      '</div>';

    var backBtn = document.getElementById("gamesBackHubBtn");
    if (backBtn) {
      backBtn.addEventListener("click", function() {
        sfxClick();
        render("hub");
      });
    }

    renderActiveGame();
    mounted = true;
  }

  document.addEventListener("oneora:sectionchange", function(ev) {
    var sec = ev && ev.detail ? ev.detail.sectionId : "";
    if (sec !== "oneoraGamesTool") runCleanups();
  });

  global.OneoraGames = {
    render: render,
    isSubOpen: function() { return activeGame !== "hub"; },
    backToHub: function() { activeGame = "hub"; render("hub"); },
    stopAll: runCleanups
  };
})(window);
