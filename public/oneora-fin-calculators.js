(function(global) {
  "use strict";

  var STORE_KEY = "oneora_fin_calc_v1";
  var MODAL_HOST_ID = "oneoraFinCalcModalHost";
  var RESULT_HOST_ID = "oneoraFinCalcResultHost";
  var reportWorker = null;
  var reportJobSeq = 0;

  var CALC_TABS = [
    { id: "emi", label: "Loan & EMI", bn: "ইএমআই ও লোন", desc: "Monthly EMI, interest & schedule", grad: "linear-gradient(135deg,#2563EB,#4F46E5)" },
    { id: "sip", label: "SIP", bn: "এসআইপি", desc: "Monthly mutual fund wealth plan", grad: "linear-gradient(135deg,#059669,#10B981)" },
    { id: "lumpsum", label: "Lumpsum", bn: "লাম্পসাম", desc: "One-time investment growth", grad: "linear-gradient(135deg,#0D9488,#06B6D4)" },
    { id: "gold", label: "Gold Price", bn: "সোনার দাম", desc: "24K/22K, Vori/Gram & making", grad: "linear-gradient(135deg,#D97706,#F59E0B)" },
    { id: "gst", label: "GST", bn: "জিএসটি", desc: "CGST, SGST & IGST tax billing", grad: "linear-gradient(135deg,#F59E0B,#EA580C)" },
    { id: "discount", label: "Discount", bn: "ডিসকাউন্ট", desc: "MRP & coupon offer price", grad: "linear-gradient(135deg,#EC4899,#F43F5E)" },
    { id: "brokerage", label: "Brokerage", bn: "ব্রোকারেজ", desc: "F&O charges, STT & breakeven", grad: "linear-gradient(135deg,#5B3FD0,#7C3AED)" },
    { id: "rr", label: "Risk-Reward", bn: "রিস্ক-রিওয়ার্ড", desc: "Position sizing & safe lots", grad: "linear-gradient(135deg,#7C3AED,#EC4899)" }
  ];

  var activeSingleMount = null;

  var state = {
    activeCalc: "hub",
    enteredFromHub: false,
    sipMode: "combined", // "sip" | "lumpsum" | "combined"
    goldUnit: "gram", // "gram" | "vori"
    goldRateBasis: "10g", // "10g" | "1g"
    goldMakingMode: "pct", // "pct" | "pergram" | "flat"
    emiTenureUnit: "years", // "years" | "months"
    gstSubMode: "gst", // "gst" | "discount"
    gstDirection: "add", // "add" | "remove"
    gstTaxType: "intra", // "intra" (CGST+SGST) | "inter" (IGST)
    tradingSubMode: "brokerage", // "brokerage" | "rr"
    showHistory: false,
    lastResult: null // { calcId, title, lines: [], copyText: "" }
  };

  /* -------------------- Utilities (Strict ES2017) -------------------- */

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function uid(prefix) {
    return (prefix || "fc") + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
  }

  function todayKey() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1);
    var day = String(d.getDate());
    if (m.length < 2) m = "0" + m;
    if (day.length < 2) day = "0" + day;
    return y + "-" + m + "-" + day;
  }

  function fmtIndian(num, decimals) {
    var n = Number(num);
    if (!isFinite(n)) n = 0;
    var dec = typeof decimals === "number" ? decimals : (Math.abs(n % 1) < 0.005 ? 0 : 2);
    var rounded = Math.round(Math.abs(n) * Math.pow(10, dec)) / Math.pow(10, dec);
    try {
      return rounded.toLocaleString("en-IN", {
        minimumFractionDigits: dec,
        maximumFractionDigits: dec
      });
    } catch (e) {
      var parts = rounded.toFixed(dec).split(".");
      var ip = parts[0];
      if (ip.length > 3) {
        ip = ip.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + ip.slice(-3);
      }
      return parts.length > 1 ? ip + "." + parts[1] : ip;
    }
  }

  function fmtINR(num, showSign, decimals) {
    var n = Number(num);
    if (!isFinite(n)) n = 0;
    var prefix = n < 0 ? "-₹ " : (showSign && n > 0 ? "+₹ " : "₹ ");
    return prefix + fmtIndian(n, decimals);
  }

  function fmtRsAscii(num, decimals) {
    var n = Number(num);
    if (!isFinite(n)) n = 0;
    return (n < 0 ? "-Rs. " : "Rs. ") + fmtIndian(n, decimals);
  }

  function toAsciiSafe(str) {
    return String(str == null ? "" : str)
      .replace(/₹/g, "Rs.")
      .replace(/[^\x20-\x7E]/g, " ")
      .replace(/\s+/g, " ")
      .trim() || "-";
  }

  function notifyToast(title, msg, type) {
    if (global.utils && typeof global.utils.showToast === "function") {
      global.utils.showToast(title, msg, type || "info");
    }
  }

  function haptic(ms) {
    if (typeof global.oneoraHaptic === "function") {
      global.oneoraHaptic(ms || 8);
    } else if (global.OneoraCapabilities && typeof global.OneoraCapabilities.vibrate === "function") {
      global.OneoraCapabilities.vibrate(ms || 8);
    }
  }

  function copyPlainText(text) {
    if (global.OneoraCapabilities && typeof global.OneoraCapabilities.copyText === "function") {
      global.OneoraCapabilities.copyText(text);
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function() {});
    }
    notifyToast("Copied · কপি হয়েছে", "Calculation summary copied to clipboard.", "success");
  }

  /* -------------------- IndexedDB-Backed Storage -------------------- */

  function defaultStore() {
    return {
      version: 1,
      prefs: {
        goldRate22k10g: 72500,
        goldRate24k10g: 79000,
        brokerageFlat: 20
      },
      history: [],
      updatedAtMs: Date.now()
    };
  }

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultStore();
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return defaultStore();
      var def = defaultStore();
      return {
        version: 1,
        prefs: Object.assign({}, def.prefs, parsed.prefs || {}),
        history: Array.isArray(parsed.history) ? parsed.history : [],
        updatedAtMs: Number(parsed.updatedAtMs || Date.now())
      };
    } catch (e) {
      return defaultStore();
    }
  }

  function saveStore(store) {
    var payload = {
      version: 1,
      prefs: store.prefs || defaultStore().prefs,
      history: Array.isArray(store.history) ? store.history.slice(0, 30) : [],
      updatedAtMs: Date.now()
    };
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(payload));
    } catch (e) {}
    if (global.OneoraDB && typeof global.OneoraDB.syncKeyToIndexedDb === "function") {
      global.OneoraDB.syncKeyToIndexedDb(STORE_KEY).catch(function() {});
    }
    try {
      document.dispatchEvent(new CustomEvent("oneora:fincalcchange"));
      document.dispatchEvent(new CustomEvent("oneora:moneychange"));
    } catch (e) {}
    return payload;
  }

  function saveResultToHistory(res) {
    if (!res) return;
    var store = loadStore();
    store.history.unshift({
      id: uid("hist"),
      calcId: res.calcId,
      title: res.title,
      headline: res.headline,
      copyText: res.copyText,
      dateKey: todayKey(),
      createdAtMs: Date.now()
    });
    if (store.history.length > 25) store.history = store.history.slice(0, 25);
    saveStore(store);
    haptic(10);
    notifyToast("Saved · সেভ হয়েছে", "Calculation saved to offline history.", "success");
  }

  /* -------------------- Shared SVG Visual Bar & Result/Share Sheet -------------------- */

  function renderSplitBar(leftLabel, leftPct, leftColor, rightLabel, rightPct, rightColor) {
    var lp = Math.max(0, Math.min(100, Math.round(leftPct)));
    var rp = 100 - lp;
    return (
      '<div class="space-y-1.5">' +
        '<div class="flex items-center justify-between text-[11px] font-extrabold">' +
          '<span class="text-[#2B2236] dark:text-[#F5EEFF]">' + esc(leftLabel) + " (" + lp + "%)</span>" +
          '<span class="text-[#5C506B] dark:text-[#C5B9DA]">' + esc(rightLabel) + " (" + rp + "%)</span>" +
        "</div>" +
        '<div class="h-3 w-full rounded-full overflow-hidden flex bg-[#2B2236]/10 dark:bg-[#F5EEFF]/12">' +
          '<div style="width:' + lp + "%;background:" + leftColor + ';" class="h-full transition-all duration-300"></div>' +
          '<div style="width:' + rp + "%;background:" + rightColor + ';" class="h-full transition-all duration-300"></div>' +
        "</div>" +
      "</div>"
    );
  }

  function getModalHost() {
    var host = document.getElementById(MODAL_HOST_ID);
    if (!host) {
      host = document.createElement("div");
      host.id = MODAL_HOST_ID;
      document.body.appendChild(host);
    }
    return host;
  }

  function closeModal() {
    if (global.OneoraNav) global.OneoraNav.remove("fc:modal");
    var host = document.getElementById(MODAL_HOST_ID);
    if (host) host.innerHTML = "";
  }

  function getResultHost() {
    var host = document.getElementById(RESULT_HOST_ID);
    if (!host) {
      host = document.createElement("div");
      host.id = RESULT_HOST_ID;
      document.body.appendChild(host);
    }
    return host;
  }

  function closeResultSheet() {
    if (global.OneoraNav) global.OneoraNav.remove("fc:result");
    var host = document.getElementById(RESULT_HOST_ID);
    if (host) host.innerHTML = "";
    if (document.body) document.body.style.overflow = "";
  }

  /* -------------------- Stage 4 Worker + Fallback JPG & PDF Builders -------------------- */

  function getThemePalette(theme) {
    if (theme === "emerald") {
      return { gradA: "#0F766E", gradB: "#10B981", pdfBanner: [0.06, 0.46, 0.43] };
    }
    if (theme === "amber") {
      return { gradA: "#B45309", gradB: "#F59E0B", pdfBanner: [0.71, 0.33, 0.04] };
    }
    if (theme === "blue") {
      return { gradA: "#2563EB", gradB: "#5B3FD0", pdfBanner: [0.15, 0.39, 0.92] };
    }
    return { gradA: "#5B3FD0", gradB: "#9333EA", pdfBanner: [0.36, 0.25, 0.82] };
  }

  function getToneColors(tone) {
    if (tone === "rose") return { bg: "#FFE8EC", text: "#881337", sub: "#9F1239" };
    if (tone === "mint") return { bg: "#DCFCE7", text: "#14532D", sub: "#15803D" };
    if (tone === "cream") return { bg: "#FEF3C7", text: "#78350F", sub: "#92400E" };
    if (tone === "sky") return { bg: "#E0F2FE", text: "#0C4A6E", sub: "#0369A1" };
    return { bg: "#EFE9FF", text: "#3B2396", sub: "#5B3FD0" };
  }

  function drawCanvasRoundedRect(ctx, x, y, w, h, r) {
    var radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function buildJpgFallbackBlob(report) {
    return new Promise(function(resolve, reject) {
      try {
        var W = 1080;
        var pad = 48;
        var cards = Array.isArray(report.cards) ? report.cards : [];
        var cardRows = Math.ceil(cards.length / 2);
        var hasDonut = Boolean(report.donut);
        var hasCompare = Array.isArray(report.compareTenures) && report.compareTenures.length === 3;
        var previewRows = Array.isArray(report.scheduleRows) ? report.scheduleRows.slice(0, 6) : [];
        var hasSchedule = previewRows.length > 0;
        var hasNote = Boolean(report.noteText);

        var totalH = 48 + 310 + 28;
        if (hasDonut) totalH += 270 + 24;
        if (cardRows > 0) totalH += cardRows * 124 + Math.max(0, cardRows - 1) * 16 + 24;
        if (hasNote) totalH += 76 + 20;
        if (hasCompare) totalH += 250 + 24;
        if (hasSchedule) totalH += 108 + previewRows.length * 46 + 24;
        totalH += 76;

        var canvas = document.createElement("canvas");
        canvas.width = W;
        canvas.height = totalH;
        var ctx = canvas.getContext("2d");
        var pal = getThemePalette(report.theme);

        ctx.fillStyle = "#FFF9F2";
        ctx.fillRect(0, 0, W, totalH);

        var y = 48;
        var innerW = W - pad * 2;
        var grad = ctx.createLinearGradient(pad, y, pad + innerW, y + 310);
        grad.addColorStop(0, pal.gradA);
        grad.addColorStop(1, pal.gradB);
        drawCanvasRoundedRect(ctx, pad, y, innerW, 310, 36);
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.fillStyle = "rgba(255,255,255,0.88)";
        ctx.font = "700 20px system-ui, -apple-system, sans-serif";
        ctx.fillText(String(report.badgeText || "FINANCIAL REPORT").toUpperCase(), pad + 38, y + 52);

        ctx.textAlign = "right";
        ctx.fillStyle = "rgba(255,255,255,0.82)";
        ctx.font = "600 18px system-ui, -apple-system, sans-serif";
        ctx.fillText(String(report.dateText || ""), pad + innerW - 38, y + 52);
        ctx.textAlign = "left";

        ctx.fillStyle = "#FFFFFF";
        ctx.font = "800 32px system-ui, -apple-system, sans-serif";
        ctx.fillText(String(report.title || "Calculation Report").slice(0, 44), pad + 38, y + 98);

        ctx.fillStyle = "rgba(255,255,255,0.86)";
        ctx.font = "600 22px system-ui, -apple-system, sans-serif";
        ctx.fillText(String(report.subtitle || "").slice(0, 62), pad + 38, y + 134);

        ctx.fillStyle = "rgba(255,255,255,0.82)";
        ctx.font = "700 19px system-ui, -apple-system, sans-serif";
        ctx.fillText(String(report.heroLabel || "RESULT").toUpperCase(), pad + 38, y + 190);

        ctx.fillStyle = "#FFFFFF";
        ctx.font = "800 64px system-ui, -apple-system, sans-serif";
        ctx.fillText(String(report.heroValue || ""), pad + 38, y + 258);

        if (report.heroSubValue) {
          ctx.textAlign = "right";
          ctx.fillStyle = "rgba(255,255,255,0.92)";
          ctx.font = "700 22px system-ui, -apple-system, sans-serif";
          ctx.fillText(String(report.heroSubValue), pad + innerW - 38, y + 256);
          ctx.textAlign = "left";
        }
        y += 338;

        if (hasDonut) {
          var d = report.donut;
          drawCanvasRoundedRect(ctx, pad, y, innerW, 270, 28);
          ctx.fillStyle = "#FFFFFF";
          ctx.fill();
          ctx.strokeStyle = "rgba(43,34,54,0.08)";
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = "#2B2236";
          ctx.font = "800 23px system-ui, -apple-system, sans-serif";
          ctx.fillText(String(d.title || "Breakdown"), pad + 34, y + 46);

          var cx = pad + 145;
          var cy = y + 162;
          var rad = 74;
          var lineW = 28;
          var leftPct = Math.max(0, Math.min(100, Number(d.leftPct || 0)));
          var splitAngle = (leftPct / 100) * Math.PI * 2;

          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.strokeStyle = d.rightColor || "#E11D48";
          ctx.lineWidth = lineW;
          ctx.stroke();

          if (leftPct > 0.2) {
            ctx.beginPath();
            ctx.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + splitAngle);
            ctx.strokeStyle = d.leftColor || "#5B3FD0";
            ctx.lineWidth = lineW;
            ctx.lineCap = leftPct < 99.5 ? "round" : "butt";
            ctx.stroke();
          }

          ctx.textAlign = "center";
          ctx.fillStyle = "#2B2236";
          ctx.font = "800 28px system-ui, -apple-system, sans-serif";
          ctx.fillText(Math.round(leftPct) + "%", cx, cy + 8);
          ctx.fillStyle = "#6B5E7B";
          ctx.font = "700 15px system-ui, -apple-system, sans-serif";
          ctx.fillText(String(d.centerSub || "Ratio").slice(0, 14), cx, cy + 30);
          ctx.textAlign = "left";

          var lx = pad + 290;
          ctx.fillStyle = d.leftColor || "#5B3FD0";
          ctx.beginPath();
          ctx.arc(lx + 10, y + 114, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#5C506B";
          ctx.font = "700 20px system-ui, -apple-system, sans-serif";
          ctx.fillText(String(d.leftLabel || "") + " (" + leftPct.toFixed(1) + "%)", lx + 32, y + 121);
          ctx.fillStyle = "#2B2236";
          ctx.font = "800 28px system-ui, -apple-system, sans-serif";
          ctx.fillText(String(d.leftValue || ""), lx + 32, y + 156);

          var rightPct = Math.max(0, 100 - leftPct);
          ctx.fillStyle = d.rightColor || "#E11D48";
          ctx.beginPath();
          ctx.arc(lx + 10, y + 196, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#5C506B";
          ctx.font = "700 20px system-ui, -apple-system, sans-serif";
          ctx.fillText(String(d.rightLabel || "") + " (" + rightPct.toFixed(1) + "%)", lx + 32, y + 203);
          ctx.fillStyle = "#2B2236";
          ctx.font = "800 28px system-ui, -apple-system, sans-serif";
          ctx.fillText(String(d.rightValue || ""), lx + 32, y + 238);
          y += 294;
        }

        if (cards.length > 0) {
          var colGap = 18;
          var rowGap = 16;
          var cardW = (innerW - colGap) / 2;
          var cardH = 124;
          for (var i = 0; i < cards.length; i++) {
            var c = cards[i];
            var col = i % 2;
            var row = Math.floor(i / 2);
            var spanFull = i === cards.length - 1 && cards.length % 2 === 1;
            var cw = spanFull ? innerW : cardW;
            var cxCard = pad + col * (cardW + colGap);
            var cyCard = y + row * (cardH + rowGap);
            var tc = getToneColors(c.tone);
            drawCanvasRoundedRect(ctx, cxCard, cyCard, cw, cardH, 24);
            ctx.fillStyle = tc.bg;
            ctx.fill();
            ctx.fillStyle = tc.sub;
            ctx.font = "700 19px system-ui, -apple-system, sans-serif";
            ctx.fillText(String(c.label || "").slice(0, 32), cxCard + 26, cyCard + 44);
            ctx.fillStyle = tc.text;
            ctx.font = "800 32px system-ui, -apple-system, sans-serif";
            ctx.fillText(String(c.value || "").slice(0, 32), cxCard + 26, cyCard + 92);
          }
          y += cardRows * cardH + Math.max(0, cardRows - 1) * rowGap + 24;
        }

        if (hasNote) {
          drawCanvasRoundedRect(ctx, pad, y, innerW, 76, 20);
          ctx.fillStyle = "#DCFCE7";
          ctx.fill();
          ctx.fillStyle = "#14532D";
          ctx.font = "700 20px system-ui, -apple-system, sans-serif";
          ctx.fillText(String(report.noteText).slice(0, 74), pad + 26, y + 45);
          y += 96;
        }

        if (hasCompare) {
          drawCanvasRoundedRect(ctx, pad, y, innerW, 250, 28);
          ctx.fillStyle = "#FFFFFF";
          ctx.fill();
          ctx.strokeStyle = "rgba(43,34,54,0.08)";
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = "#2B2236";
          ctx.font = "800 22px system-ui, -apple-system, sans-serif";
          ctx.fillText("Compare Tenure (3 Tenures Side by Side)", pad + 30, y + 44);

          var cmpGap = 14;
          var cmpW = (innerW - 60 - cmpGap * 2) / 3;
          for (var k = 0; k < 3; k++) {
            var item = report.compareTenures[k];
            var bx = pad + 30 + k * (cmpW + cmpGap);
            var by = y + 66;
            drawCanvasRoundedRect(ctx, bx, by, cmpW, 158, 20);
            ctx.fillStyle = item.active ? "#EFE9FF" : "#F8F5FC";
            ctx.fill();
            if (item.active) {
              ctx.strokeStyle = "#5B3FD0";
              ctx.lineWidth = 3;
              ctx.stroke();
            }
            ctx.fillStyle = item.active ? "#5B3FD0" : "#5C506B";
            ctx.font = "800 18px system-ui, -apple-system, sans-serif";
            ctx.fillText(String(item.label || ""), bx + 18, by + 34);
            ctx.fillStyle = "#2B2236";
            ctx.font = "800 28px system-ui, -apple-system, sans-serif";
            ctx.fillText(String(item.emi || ""), bx + 18, by + 74);
            ctx.fillStyle = "#6B5E7B";
            ctx.font = "600 16px system-ui, -apple-system, sans-serif";
            ctx.fillText("Int: " + String(item.interest || ""), bx + 18, by + 108);
            ctx.fillText("Tot: " + String(item.total || ""), bx + 18, by + 134);
          }
          y += 274;
        }

        if (hasSchedule) {
          var schedH = 108 + previewRows.length * 46;
          drawCanvasRoundedRect(ctx, pad, y, innerW, schedH, 28);
          ctx.fillStyle = "#FFFFFF";
          ctx.fill();
          ctx.strokeStyle = "rgba(43,34,54,0.08)";
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = "#2B2236";
          ctx.font = "800 22px system-ui, -apple-system, sans-serif";
          ctx.fillText(String(report.scheduleTitle || "Breakdown Schedule"), pad + 30, y + 42);

          var hdrs = report.scheduleHeaders || ["Item", "Col 2", "Col 3", "Col 4"];
          var colsCount = hdrs.length;
          var tableLeft = pad + 30;
          var tableW = innerW - 60;
          var rowY = y + 82;
          ctx.fillStyle = "#6B5E7B";
          ctx.font = "800 17px system-ui, -apple-system, sans-serif";
          for (var hIdx = 0; hIdx < colsCount; hIdx++) {
            var hx = tableLeft + (hIdx === 0 ? 0 : (tableW * hIdx) / (colsCount - 1));
            ctx.textAlign = hIdx === 0 ? "left" : "right";
            ctx.fillText(String(hdrs[hIdx]), hx, rowY);
          }
          ctx.textAlign = "left";
          for (var rIdx = 0; rIdx < previewRows.length; rIdx++) {
            var ry = rowY + 42 + rIdx * 46;
            ctx.strokeStyle = "rgba(43,34,54,0.07)";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(tableLeft, ry - 28);
            ctx.lineTo(tableLeft + tableW, ry - 28);
            ctx.stroke();
            var rData = previewRows[rIdx];
            ctx.font = "700 18px system-ui, -apple-system, sans-serif";
            for (var cIdx = 0; cIdx < colsCount; cIdx++) {
              var cxCell = tableLeft + (cIdx === 0 ? 0 : (tableW * cIdx) / (colsCount - 1));
              ctx.textAlign = cIdx === 0 ? "left" : "right";
              ctx.fillStyle = cIdx === 0 ? "#2B2236" : (cIdx === colsCount - 1 ? "#5B3FD0" : "#4C3F5E");
              ctx.fillText(String(rData[cIdx] != null ? rData[cIdx] : ""), cxCell, ry);
            }
          }
          ctx.textAlign = "left";
        }

        ctx.textAlign = "center";
        ctx.fillStyle = "#7D7090";
        ctx.font = "700 18px system-ui, -apple-system, sans-serif";
        ctx.fillText("ONEORA  ·  100% Offline Report", W / 2, totalH - 30);
        ctx.textAlign = "left";

        canvas.toBlob(function(blob) {
          if (blob) resolve(blob);
          else reject(new Error("Could not encode JPG image."));
        }, "image/jpeg", 0.93);
      } catch (err) {
        reject(err);
      }
    });
  }

  async function buildPdfFallbackBlob(report) {
    if (global.OneoraLoader && typeof global.OneoraLoader.load === "function") {
      await global.OneoraLoader.load("pdflib");
    }
    if (!global.PDFLib) throw new Error("Offline PDF engine unavailable.");
    var PDFLib = global.PDFLib;
    var pdfDoc = await PDFLib.PDFDocument.create();
    var font = await pdfDoc.embedFont(PDFLib.StandardFonts.Helvetica);
    var bold = await pdfDoc.embedFont(PDFLib.StandardFonts.HelveticaBold);
    var rgb = PDFLib.rgb;
    var pal = getThemePalette(report.theme);

    var W = 595.28;
    var H = 841.89;
    var margin = 40;
    var contentW = W - margin * 2;
    var page = pdfDoc.addPage([W, H]);
    var y = H - 36;

    function drawFooter(pg) {
      pg.drawText("ONEORA  |  100% Offline Financial Calculator Report", {
        x: margin,
        y: 22,
        size: 8.5,
        font: font,
        color: rgb(0.48, 0.44, 0.54)
      });
    }

    var bannerH = 112;
    page.drawRectangle({
      x: margin,
      y: y - bannerH,
      width: contentW,
      height: bannerH,
      color: rgb(pal.pdfBanner[0], pal.pdfBanner[1], pal.pdfBanner[2])
    });
    page.drawText(toAsciiSafe(String(report.badgeText || "FINANCIAL REPORT").toUpperCase()), {
      x: margin + 18, y: y - 22, size: 9, font: bold, color: rgb(0.92, 0.92, 1)
    });
    page.drawText(toAsciiSafe(report.dateText || ""), {
      x: margin + contentW - 86, y: y - 22, size: 9, font: font, color: rgb(0.92, 0.92, 1)
    });
    page.drawText(toAsciiSafe(report.title || "Calculation Report"), {
      x: margin + 18, y: y - 42, size: 16, font: bold, color: rgb(1, 1, 1)
    });
    page.drawText(toAsciiSafe(report.subtitle || ""), {
      x: margin + 18, y: y - 58, size: 10, font: font, color: rgb(0.94, 0.94, 1)
    });
    page.drawText(toAsciiSafe(String(report.heroLabel || "RESULT").toUpperCase() + ": " + String(report.heroValue || "")), {
      x: margin + 18, y: y - 90, size: 18, font: bold, color: rgb(1, 1, 1)
    });
    y -= bannerH + 18;

    if (report.donut) {
      var d = report.donut;
      var lp = Math.max(0, Math.min(100, Number(d.leftPct || 0)));
      page.drawText(toAsciiSafe(d.title || "Breakdown"), {
        x: margin, y: y, size: 11, font: bold, color: rgb(0.17, 0.13, 0.21)
      });
      y -= 14;
      page.drawText(toAsciiSafe(d.leftLabel + ": " + d.leftValue + " (" + lp.toFixed(1) + "%)   |   " + d.rightLabel + ": " + d.rightValue + " (" + (100 - lp).toFixed(1) + "%)"), {
        x: margin, y: y, size: 9.5, font: font, color: rgb(0.32, 0.28, 0.38)
      });
      y -= 12;
      var barWLeft = Math.max(2, contentW * (lp / 100));
      page.drawRectangle({
        x: margin, y: y - 8, width: barWLeft, height: 8, color: rgb(pal.pdfBanner[0], pal.pdfBanner[1], pal.pdfBanner[2])
      });
      if (contentW - barWLeft > 1) {
        page.drawRectangle({
          x: margin + barWLeft, y: y - 8, width: contentW - barWLeft, height: 8, color: rgb(0.88, 0.24, 0.38)
        });
      }
      y -= 24;
    }

    var cards = Array.isArray(report.cards) ? report.cards : [];
    if (cards.length > 0) {
      var boxGap = 10;
      var boxW = (contentW - boxGap) / 2;
      var boxH = 44;
      for (var i = 0; i < cards.length; i++) {
        var c = cards[i];
        var col = i % 2;
        var isOddLast = i === cards.length - 1 && cards.length % 2 === 1;
        var wNow = isOddLast ? contentW : boxW;
        var xNow = margin + col * (boxW + boxGap);
        page.drawRectangle({
          x: xNow, y: y - boxH, width: wNow, height: boxH,
          color: rgb(0.97, 0.96, 0.99), borderColor: rgb(0.88, 0.85, 0.94), borderWidth: 0.75
        });
        page.drawText(toAsciiSafe(c.label), { x: xNow + 10, y: y - 15, size: 8.5, font: font, color: rgb(0.40, 0.35, 0.48) });
        page.drawText(toAsciiSafe(c.value), { x: xNow + 10, y: y - 33, size: 12.5, font: bold, color: rgb(0.17, 0.13, 0.21) });
        if (col === 1 || isOddLast) y -= boxH + 8;
      }
      y -= 8;
    }

    if (report.noteText) {
      page.drawRectangle({ x: margin, y: y - 26, width: contentW, height: 26, color: rgb(0.88, 0.98, 0.92) });
      page.drawText(toAsciiSafe(report.noteText), { x: margin + 10, y: y - 17, size: 9.5, font: bold, color: rgb(0.08, 0.36, 0.22) });
      y -= 36;
    }

    if (Array.isArray(report.compareTenures) && report.compareTenures.length === 3) {
      if (y < 140) {
        drawFooter(page);
        page = pdfDoc.addPage([W, H]);
        y = H - 40;
      }
      page.drawText("Compare Tenure (3 Tenures Side by Side)", { x: margin, y: y, size: 11, font: bold, color: rgb(0.17, 0.13, 0.21) });
      y -= 16;
      var cmpColW = (contentW - 16) / 3;
      for (var k = 0; k < 3; k++) {
        var ct = report.compareTenures[k];
        var cx = margin + k * (cmpColW + 8);
        page.drawRectangle({
          x: cx, y: y - 62, width: cmpColW, height: 62,
          color: ct.active ? rgb(0.93, 0.90, 1) : rgb(0.98, 0.97, 0.99),
          borderColor: ct.active ? rgb(0.36, 0.25, 0.82) : rgb(0.88, 0.85, 0.94),
          borderWidth: ct.active ? 1.2 : 0.7
        });
        page.drawText(toAsciiSafe(ct.label + (ct.active ? " (Selected)" : "")), { x: cx + 8, y: y - 14, size: 8.5, font: bold, color: rgb(0.36, 0.25, 0.82) });
        page.drawText(toAsciiSafe("EMI: " + ct.emi), { x: cx + 8, y: y - 30, size: 10.5, font: bold, color: rgb(0.17, 0.13, 0.21) });
        page.drawText(toAsciiSafe("Int: " + ct.interest), { x: cx + 8, y: y - 43, size: 8, font: font, color: rgb(0.42, 0.36, 0.48) });
        page.drawText(toAsciiSafe("Total: " + ct.total), { x: cx + 8, y: y - 55, size: 8, font: font, color: rgb(0.42, 0.36, 0.48) });
      }
      y -= 78;
    }

    var schedRows = Array.isArray(report.scheduleRows) ? report.scheduleRows : [];
    var hdrs = Array.isArray(report.scheduleHeaders) ? report.scheduleHeaders : [];
    if (schedRows.length > 0 && hdrs.length > 0) {
      if (y < 120) {
        drawFooter(page);
        page = pdfDoc.addPage([W, H]);
        y = H - 40;
      }
      page.drawText(toAsciiSafe(report.scheduleTitle || "Schedule"), { x: margin, y: y, size: 11, font: bold, color: rgb(0.17, 0.13, 0.21) });
      y -= 16;
      var colW = contentW / hdrs.length;
      function drawHdr() {
        page.drawRectangle({ x: margin, y: y - 18, width: contentW, height: 18, color: rgb(0.93, 0.91, 0.98) });
        for (var h = 0; h < hdrs.length; h++) {
          page.drawText(toAsciiSafe(hdrs[h]), { x: margin + h * colW + 6, y: y - 12, size: 8.5, font: bold, color: rgb(0.24, 0.18, 0.38) });
        }
        y -= 22;
      }
      drawHdr();
      var maxRows = Math.min(schedRows.length, 360);
      for (var r = 0; r < maxRows; r++) {
        if (y < 48) {
          drawFooter(page);
          page = pdfDoc.addPage([W, H]);
          y = H - 40;
          drawHdr();
        }
        var row = schedRows[r];
        if (r % 2 === 1) {
          page.drawRectangle({ x: margin, y: y - 14, width: contentW, height: 15, color: rgb(0.985, 0.98, 0.995) });
        }
        for (var c2 = 0; c2 < hdrs.length; c2++) {
          page.drawText(toAsciiSafe(row[c2] != null ? row[c2] : ""), {
            x: margin + c2 * colW + 6, y: y - 10, size: 8.5, font: c2 === 0 ? bold : font, color: rgb(0.18, 0.15, 0.24)
          });
        }
        y -= 16;
      }
    }

    drawFooter(page);
    var bytes = await pdfDoc.save();
    return new Blob([bytes], { type: "application/pdf" });
  }

  function runCalcWorkerAction(action, report) {
    return new Promise(function(resolve, reject) {
      if (typeof Worker === "undefined") {
        reject(new Error("NO_WORKER"));
        return;
      }
      try {
        if (!reportWorker) {
          reportWorker = new Worker("./calc-report-worker.js");
        }
      } catch (e) {
        reject(e);
        return;
      }

      var jobId = "calcjob_" + (++reportJobSeq);
      var timer = setTimeout(function() {
        reportWorker.removeEventListener("message", onMsg);
        reportWorker.removeEventListener("error", onErr);
        reject(new Error("WORKER_TIMEOUT"));
      }, 9500);

      function onMsg(ev) {
        var d = ev && ev.data ? ev.data : {};
        if (d.id !== jobId) return;
        clearTimeout(timer);
        reportWorker.removeEventListener("message", onMsg);
        reportWorker.removeEventListener("error", onErr);
        if (d.ok && d.buffer) {
          resolve(new Blob([d.buffer], { type: d.mimeType || (action === "buildJpg" ? "image/jpeg" : "application/pdf") }));
        } else {
          reject(new Error(d.reason || "WORKER_FALLBACK"));
        }
      }

      function onErr(err) {
        clearTimeout(timer);
        if (reportWorker) {
          reportWorker.removeEventListener("message", onMsg);
          reportWorker.removeEventListener("error", onErr);
        }
        reportWorker = null;
        reject(err || new Error("WORKER_CRASH"));
      }

      reportWorker.addEventListener("message", onMsg);
      reportWorker.addEventListener("error", onErr);
      reportWorker.postMessage({ id: jobId, action: action, report: report });
    });
  }

  function generateReportBlob(action, report) {
    return runCalcWorkerAction(action, report).catch(function() {
      if (action === "buildJpg") return buildJpgFallbackBlob(report);
      return buildPdfFallbackBlob(report);
    });
  }

  function deliverSharedBlob(blob, filename, mimeType, title) {
    if (typeof global.shareFile === "function") {
      return global.shareFile(blob, filename, { mimeType: mimeType, title: title });
    }
    if (global.utils && typeof global.utils.downloadBlob === "function") {
      global.utils.downloadBlob(blob, filename);
      return Promise.resolve({ ok: true, method: "download" });
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function() { URL.revokeObjectURL(url); }, 1500);
    return Promise.resolve({ ok: true, method: "download" });
  }

  function buildScheduleTableHtml(headers, rows) {
    if (!rows || !rows.length) {
      return '<p class="text-xs font-semibold text-[#5C506B] dark:text-[#C5B9DA]">No schedule rows available.</p>';
    }
    var ths = headers.map(function(h, idx) {
      return '<th class="pb-2 ' + (idx === 0 ? "text-left" : "text-right") + '">' + esc(h) + "</th>";
    }).join("");
    var trs = rows.map(function(row) {
      return (
        '<tr class="border-t border-[var(--oneora-border)]">' +
          row.map(function(cell, idx) {
            var cls = idx === 0
              ? "py-2 pr-2 font-extrabold text-left"
              : (idx === row.length - 1 ? "py-2 pl-2 font-extrabold text-right tabular-nums" : "py-2 px-2 text-right tabular-nums");
            return '<td class="' + cls + '">' + esc(cell) + "</td>";
          }).join("") +
        "</tr>"
      );
    }).join("");
    return (
      '<div class="overflow-x-auto max-h-[320px] overflow-y-auto">' +
        '<table class="w-full text-[11px] sm:text-xs font-semibold">' +
          '<thead class="sticky top-0 bg-white dark:bg-[#221C2E] text-[#5C506B] dark:text-[#C5B9DA]"><tr>' + ths + "</tr></thead>" +
          "<tbody>" + trs + "</tbody>" +
        "</table>" +
      "</div>"
    );
  }

  function openCalcResultSheet(report, ctx) {
    if (!report) return;
    var context = ctx || {};
    var host = getResultHost();
    var schedMode = report.yearlyRows ? "yearly" : "default";

    function getActiveScheduleData() {
      if (schedMode === "monthly" && report.monthlyRows) {
        return {
          title: report.monthlyTitle || "Monthly Schedule",
          headers: report.monthlyHeaders || report.scheduleHeaders || [],
          rows: report.monthlyRows || []
        };
      }
      return {
        title: report.yearlyTitle || report.scheduleTitle || "Schedule",
        headers: report.yearlyHeaders || report.scheduleHeaders || [],
        rows: report.yearlyRows || report.scheduleRows || []
      };
    }

    var d = report.donut;
    var radius = 50;
    var circ = 2 * Math.PI * radius;
    var leftPct = d ? Math.max(0, Math.min(100, Number(d.leftPct || 0))) : 50;
    var rightPct = Math.max(0, 100 - leftPct);
    var targetDashOffset = circ * (1 - leftPct / 100);

    var cardsHtml = (report.cards || []).map(function(c) {
      var toneCls = "tone-" + (c.tone || "lavender");
      return (
        '<div class="fc-kpi-card ' + toneCls + '">' +
          '<p class="text-[11px] font-extrabold opacity-80 leading-snug">' + esc(c.label) + "</p>" +
          '<p class="text-base sm:text-lg font-extrabold tabular-nums mt-0.5">' + esc(c.value) + "</p>" +
        "</div>"
      );
    }).join("");

    var donutHtml = d
      ? '<div class="fc-donut-card space-y-3">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<h4 class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + esc(d.title || "Breakdown") + "</h4>" +
            '<span class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(leftPct.toFixed(1)) + "% vs " + esc(rightPct.toFixed(1)) + "%</span>" +
          "</div>" +
          '<div class="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">' +
            '<div class="relative w-[116px] h-[116px] sm:w-[124px] sm:h-[124px] shrink-0 mx-auto sm:mx-0 flex items-center justify-center">' +
              '<svg width="124" height="124" viewBox="0 0 124 124" aria-hidden="true">' +
                '<circle cx="62" cy="62" r="' + radius + '" fill="none" stroke="' + esc(d.rightColor || "#E11D48") + '" stroke-width="18"></circle>' +
                '<circle id="fcResultDonutArc" class="fc-donut-arc" cx="62" cy="62" r="' + radius + '" fill="none" stroke="' + esc(d.leftColor || "#5B3FD0") + '" stroke-width="18" stroke-linecap="' + (leftPct > 1 && leftPct < 99.5 ? "round" : "butt") + '" stroke-dasharray="' + circ.toFixed(2) + '" stroke-dashoffset="' + circ.toFixed(2) + '" transform="rotate(-90 62 62)"></circle>' +
              "</svg>" +
              '<div class="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">' +
                '<span class="text-lg font-extrabold tabular-nums text-[#2B2236] dark:text-[#F5EEFF]">' + Math.round(leftPct) + "%</span>" +
                '<span class="text-[10px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(d.centerSub || "Ratio") + "</span>" +
              "</div>" +
            "</div>" +
            '<div class="min-w-0 flex-1 space-y-2.5">' +
              '<div class="flex items-start gap-2">' +
                '<span class="w-3 h-3 rounded-full mt-1 shrink-0" style="background:' + esc(d.leftColor || "#5B3FD0") + ';"></span>' +
                '<div class="min-w-0">' +
                  '<p class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(d.leftLabel) + " (" + leftPct.toFixed(1) + "%)</p>" +
                  '<p class="text-sm sm:text-base font-extrabold tabular-nums text-[#2B2236] dark:text-[#F5EEFF]">' + esc(d.leftValue) + "</p>" +
                "</div>" +
              "</div>" +
              '<div class="flex items-start gap-2">' +
                '<span class="w-3 h-3 rounded-full mt-1 shrink-0" style="background:' + esc(d.rightColor || "#E11D48") + ';"></span>' +
                '<div class="min-w-0">' +
                  '<p class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">' + esc(d.rightLabel) + " (" + rightPct.toFixed(1) + "%)</p>" +
                  '<p class="text-sm sm:text-base font-extrabold tabular-nums text-[#2B2236] dark:text-[#F5EEFF]">' + esc(d.rightValue) + "</p>" +
                "</div>" +
              "</div>" +
            "</div>" +
          "</div>" +
        "</div>"
      : "";

    var compareHtml = Array.isArray(report.compareTenures) && report.compareTenures.length === 3
      ? '<div class="fc-compare-card space-y-3">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<div>' +
              '<h4 class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Compare Tenure · ৩টি মেয়াদ পাশাপাশি</h4>' +
              '<p class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA]">Tap any tenure to switch calculation</p>' +
            "</div>" +
          "</div>" +
          '<div class="grid grid-cols-3 gap-2">' +
            report.compareTenures.map(function(item, idx) {
              return (
                '<button type="button" data-fc-compare-idx="' + idx + '" class="fc-compare-col ' + (item.active ? "is-active" : "") + '">' +
                  '<div class="flex items-center justify-between gap-1">' +
                    '<span class="text-[11px] font-extrabold ' + (item.active ? "text-[#5B3FD0] dark:text-[#CBBBFF]" : "text-[#5C506B] dark:text-[#C5B9DA]") + '">' + esc(item.label) + "</span>" +
                    (item.active ? '<span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#5B3FD0] text-white">Active</span>' : "") +
                  "</div>" +
                  '<p class="text-xs sm:text-sm font-extrabold tabular-nums mt-1 text-[#2B2236] dark:text-[#F5EEFF]">' + esc(item.emi) + "/m</p>" +
                  '<p class="text-[10px] font-semibold text-[#8E1B3B] dark:text-[#FDA4AF] tabular-nums mt-1">Int: ' + esc(item.interest) + "</p>" +
                  '<p class="text-[10px] font-semibold text-[#5C506B] dark:text-[#C5B9DA] tabular-nums">Tot: ' + esc(item.total) + "</p>" +
                  (item.diffText ? '<p class="text-[10px] font-extrabold mt-1 text-[#0F766E] dark:text-[#6EE7B7]">' + esc(item.diffText) + "</p>" : "") +
                "</button>"
              );
            }).join("") +
          "</div>" +
        "</div>"
      : "";

    var initialSched = getActiveScheduleData();
    var hasMonthlySwitch = Boolean(report.yearlyRows && report.monthlyRows);
    var scheduleHtml = initialSched.rows.length
      ? '<details id="fcResultSchedDetails" class="fc-schedule-card group">' +
          '<summary class="cursor-pointer select-none list-none flex items-center justify-between gap-2 min-h-[36px]">' +
            '<div>' +
              '<span id="fcResultSchedHeading" class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + esc(initialSched.title) + " (" + initialSched.rows.length + ")</span>" +
              '<p class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA]">Tap to expand full table</p>' +
            "</div>" +
            '<span class="w-8 h-8 rounded-full bg-[var(--oneora-bg)] inline-flex items-center justify-center text-xs font-extrabold transition-transform group-open:rotate-180">▾</span>' +
          "</summary>" +
          '<div class="mt-3 pt-3 border-t border-[var(--oneora-border)] space-y-3">' +
            (hasMonthlySwitch
              ? '<div class="flex items-center gap-1.5">' +
                  '<button type="button" data-fc-sched-mode="yearly" class="pastel-pill-tab is-active">Yearly (' + report.yearlyRows.length + ")</button>" +
                  '<button type="button" data-fc-sched-mode="monthly" class="pastel-pill-tab">Monthly (' + report.monthlyRows.length + ")</button>" +
                "</div>"
              : "") +
            '<div id="fcResultSchedTableWrap">' + buildScheduleTableHtml(initialSched.headers, initialSched.rows) + "</div>" +
          "</div>" +
        "</details>"
      : "";

    host.innerHTML =
      '<div id="fcFullResultOverlay" class="fc-result-overlay" role="dialog" aria-modal="true" aria-label="' + esc(report.title || "Result") + '">' +
        '<div id="fcFullResultSheet" class="fc-result-sheet">' +
          '<div class="fc-result-scroll">' +
            '<div class="fc-result-hero theme-' + esc(report.theme || "indigo") + '">' +
              '<div class="relative z-10 flex items-start gap-3">' +
                '<button type="button" id="fcResCloseBtn" aria-label="Back to Calculator" title="Back to Calculator" class="fc-result-close-btn">' +
                  '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>' +
                "</button>" +
                '<div class="min-w-0 flex-1 pt-0.5">' +
                  '<p class="text-[11px] font-extrabold uppercase tracking-wider opacity-90">' + esc(report.badgeText || "RESULT") + " · " + esc(report.dateText || todayKey()) + "</p>" +
                  '<h2 class="text-xl sm:text-2xl font-extrabold tracking-tight mt-0.5">' + esc(report.title || "Calculation Result") + "</h2>" +
                  '<p class="text-xs sm:text-sm font-semibold opacity-90 mt-0.5">' + esc(report.subtitle || "") + "</p>" +
                "</div>" +
              "</div>" +
              '<div class="relative z-10 mt-4 pt-3 border-t border-white/20 flex flex-wrap items-end justify-between gap-2">' +
                '<div>' +
                  '<p class="text-[11px] font-extrabold uppercase tracking-wider opacity-85">' + esc(report.heroLabel) + "</p>" +
                  '<p class="text-3xl sm:text-4xl font-extrabold tabular-nums tracking-tight mt-0.5">' + esc(report.heroValue) + "</p>" +
                "</div>" +
                (report.heroSubValue ? '<p class="text-xs sm:text-sm font-extrabold opacity-95 tabular-nums">' + esc(report.heroSubValue) + "</p>" : "") +
              "</div>" +
            "</div>" +

            donutHtml +

            '<div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">' + cardsHtml + "</div>" +

            (report.noteText
              ? '<div class="rounded-[18px] px-4 py-3 bg-[#DCFCE7] dark:bg-[#1B362E] text-[#14532D] dark:text-[#A7F3D0] text-xs font-extrabold">' + esc(report.noteText) + "</div>"
              : "") +

            compareHtml +
            scheduleHtml +

            '<p class="text-center text-[11px] font-bold text-[#7D7090] dark:text-[#9D8FB8] pt-1 pb-2">ONEORA · 100% Offline Financial Report</p>' +
          "</div>" +

          '<div class="fc-result-actions-bar">' +
            '<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">' +
              '<button type="button" id="fcResShareJpgBtn" class="py-3 px-3 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[46px] shadow-sm">Share as JPG</button>' +
              '<button type="button" id="fcResSharePdfBtn" class="py-3 px-3 rounded-full bg-[#0F766E] hover:bg-[#0D625B] text-white text-xs font-extrabold min-h-[46px] shadow-sm">Share as PDF</button>' +
              '<button type="button" id="fcResSaveBtn" class="py-3 px-3 rounded-full bg-[#FFE7C2] dark:bg-[#3D2E1D] text-[#5C3400] dark:text-[#FDE68A] text-xs font-extrabold min-h-[46px]">Save</button>' +
              '<button type="button" id="fcResRecalcBtn" class="py-3 px-3 rounded-full bg-white dark:bg-[#2D2347] text-[#2B2236] dark:text-[#F5EEFF] border border-[var(--oneora-border)] text-xs font-extrabold min-h-[46px]">Recalculate</button>' +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>";

    if (document.body) document.body.style.overflow = "hidden";

    // Animate SVG donut arc on open
    var donutArc = document.getElementById("fcResultDonutArc");
    if (donutArc) {
      requestAnimationFrame(function() {
        requestAnimationFrame(function() {
          donutArc.style.strokeDashoffset = targetDashOffset.toFixed(2);
        });
      });
    }

    if (global.OneoraNav) {
      global.OneoraNav.push("fc:result", closeResultSheet, {
        kind: "result",
        checkVisible: function() {
          return Boolean(document.getElementById("fcFullResultOverlay"));
        }
      });
    }

    var closeBtn = document.getElementById("fcResCloseBtn");
    var recalcBtn = document.getElementById("fcResRecalcBtn");
    var overlayEl = document.getElementById("fcFullResultOverlay");

    if (overlayEl) {
      overlayEl.addEventListener("click", function(ev) {
        if (ev.target === overlayEl) {
          closeResultSheet();
        }
      });
    }
    if (closeBtn) {
      closeBtn.addEventListener("click", function() {
        haptic(8);
        closeResultSheet();
      });
    }
    if (recalcBtn) {
      recalcBtn.addEventListener("click", function() {
        haptic(8);
        closeResultSheet();
        if (typeof context.onRecalculate === "function") {
          context.onRecalculate();
        }
      });
    }

    // Yearly / Monthly table switch inside Result Sheet
    host.querySelectorAll("[data-fc-sched-mode]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var nextMode = btn.getAttribute("data-fc-sched-mode") || "yearly";
        if (nextMode === schedMode) return;
        schedMode = nextMode;
        haptic(6);
        host.querySelectorAll("[data-fc-sched-mode]").forEach(function(b) {
          b.classList.toggle("is-active", b.getAttribute("data-fc-sched-mode") === schedMode);
        });
        var activeData = getActiveScheduleData();
        var headEl = document.getElementById("fcResultSchedHeading");
        var tblWrap = document.getElementById("fcResultSchedTableWrap");
        if (headEl) headEl.textContent = activeData.title + " (" + activeData.rows.length + ")";
        if (tblWrap) tblWrap.innerHTML = buildScheduleTableHtml(activeData.headers, activeData.rows);
      });
    });

    // Compare tenure tap-to-switch (EMI)
    host.querySelectorAll("[data-fc-compare-idx]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var idx = Number(btn.getAttribute("data-fc-compare-idx"));
        var chosen = report.compareTenures && report.compareTenures[idx];
        if (!chosen || chosen.active) return;
        haptic(8);
        if (typeof context.onSelectTenure === "function") {
          context.onSelectTenure(chosen);
        }
      });
    });

    var saveBtn = document.getElementById("fcResSaveBtn");
    if (saveBtn) {
      saveBtn.addEventListener("click", function() {
        if (report.historyItem) {
          saveResultToHistory(report.historyItem);
          saveBtn.textContent = "Saved ✓";
        }
      });
    }

    var jpgBtn = document.getElementById("fcResShareJpgBtn");
    if (jpgBtn) {
      jpgBtn.addEventListener("click", function() {
        haptic(10);
        var origLabel = jpgBtn.textContent;
        jpgBtn.disabled = true;
        jpgBtn.textContent = "Creating JPG...";
        var activeSched = getActiveScheduleData();
        var payload = Object.assign({}, report, {
          scheduleTitle: activeSched.title,
          scheduleHeaders: activeSched.headers,
          scheduleRows: activeSched.rows
        });
        generateReportBlob("buildJpg", payload)
          .then(function(blob) {
            var fname = "ONEORA_" + String(report.calcId || "CALC").toUpperCase() + "_" + todayKey() + ".jpg";
            return deliverSharedBlob(blob, fname, "image/jpeg", "ONEORA — " + report.title);
          })
          .catch(function(err) {
            notifyToast("JPG Failed", err && err.message ? err.message : "Could not generate JPG.", "error");
          })
          .finally(function() {
            jpgBtn.disabled = false;
            jpgBtn.textContent = origLabel;
          });
      });
    }

    var pdfBtn = document.getElementById("fcResSharePdfBtn");
    if (pdfBtn) {
      pdfBtn.addEventListener("click", function() {
        haptic(10);
        var origLabel = pdfBtn.textContent;
        pdfBtn.disabled = true;
        pdfBtn.textContent = "Building PDF...";
        var activeSched = getActiveScheduleData();
        var payload = Object.assign({}, report, {
          scheduleTitle: activeSched.title,
          scheduleHeaders: activeSched.headers,
          scheduleRows: activeSched.rows
        });
        generateReportBlob("buildPdf", payload)
          .then(function(blob) {
            var fname = "ONEORA_" + String(report.calcId || "CALC").toUpperCase() + "_" + todayKey() + ".pdf";
            return deliverSharedBlob(blob, fname, "application/pdf", "ONEORA — " + report.title);
          })
          .catch(function(err) {
            notifyToast("PDF Failed", err && err.message ? err.message : "Could not generate PDF.", "error");
          })
          .finally(function() {
            pdfBtn.disabled = false;
            pdfBtn.textContent = origLabel;
          });
      });
    }
  }

  async function openSharePdfSheet(res) {
    if (!res) return;
    if (res.report) {
      openCalcResultSheet(res.report, res.ctx || {});
      return;
    }
    var host = getModalHost();
    host.innerHTML =
      '<div class="fixed inset-0 z-[112] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true">' +
        '<div id="fcModalBackdrop" class="absolute inset-0 bg-[#2B2236]/55 dark:bg-black/75"></div>' +
        '<div class="relative z-10 w-full max-w-lg bg-white dark:bg-[#221C2E] text-[#2B2236] dark:text-[#F5EEFF] rounded-t-[30px] sm:rounded-[30px] border border-[var(--oneora-border)] p-5 sm:p-6 shadow-2xl space-y-4 max-h-[88vh] overflow-y-auto animate-fade-in" style="padding-bottom: max(1.5rem, env(safe-area-inset-bottom));">' +
          '<div class="flex items-start justify-between gap-3">' +
            '<div>' +
              '<p class="text-[11px] font-extrabold uppercase tracking-wider text-[#804800] dark:text-[#FCD34D]">Calculation Result · রিপোর্ট</p>' +
              '<h3 class="text-lg font-extrabold">' + esc(res.title) + "</h3>" +
            "</div>" +
            '<button type="button" id="fcModalCloseBtn" aria-label="Close" class="w-11 h-11 rounded-full bg-[var(--oneora-bg)] font-extrabold inline-flex items-center justify-center shrink-0">✕</button>' +
          "</div>" +
          '<div class="rounded-[22px] p-4 bg-[#FFE7C2]/65 dark:bg-[#3D2E1D] space-y-1.5">' +
            '<p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + esc(res.headline) + "</p>" +
            '<pre class="text-xs font-semibold text-[#4C3F5E] dark:text-[#E2D9F3] whitespace-pre-wrap font-sans">' + esc(res.copyText) + "</pre>" +
          "</div>" +
          '<div class="grid grid-cols-2 gap-2.5">' +
            '<button type="button" id="fcSheetPdfBtn" class="py-3 px-4 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[48px] shadow-sm">Download PDF</button>' +
            '<button type="button" id="fcSheetShareBtn" class="py-3 px-4 rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] text-xs font-extrabold min-h-[48px]">Share Summary</button>' +
          "</div>" +
          '<button type="button" id="fcSheetCopyBtn" class="w-full py-3 px-4 rounded-full bg-[var(--oneora-bg)] text-xs font-extrabold min-h-[44px]">Copy Text · কপি করুন</button>' +
        "</div>" +
      "</div>";

    var bd = document.getElementById("fcModalBackdrop");
    var cb = document.getElementById("fcModalCloseBtn");
    if (bd) bd.addEventListener("click", closeModal);
    if (cb) cb.addEventListener("click", closeModal);
    if (global.OneoraNav) {
      global.OneoraNav.push("fc:modal", closeModal, {
        kind: "modal",
        checkVisible: function() {
          var h = document.getElementById(MODAL_HOST_ID);
          return Boolean(h && h.firstElementChild);
        }
      });
    }

    var copyBtn = document.getElementById("fcSheetCopyBtn");
    var shareBtn = document.getElementById("fcSheetShareBtn");
    var pdfBtn = document.getElementById("fcSheetPdfBtn");

    if (copyBtn) copyBtn.addEventListener("click", function() { copyPlainText(res.copyText); });
    if (shareBtn) {
      shareBtn.addEventListener("click", function() {
        if (navigator.share) {
          navigator.share({ title: "ONEORA — " + res.title, text: res.copyText }).catch(function() {});
        } else {
          copyPlainText(res.copyText);
        }
      });
    }
    if (pdfBtn) {
      pdfBtn.addEventListener("click", async function() {
        pdfBtn.disabled = true;
        pdfBtn.textContent = "Building PDF...";
        try {
          if (global.OneoraLoader && typeof global.OneoraLoader.load === "function") {
            await global.OneoraLoader.load("pdflib");
          }
          if (!global.PDFLib) throw new Error("Offline PDF engine unavailable.");
          var pdfDoc = await global.PDFLib.PDFDocument.create();
          var font = await pdfDoc.embedFont(global.PDFLib.StandardFonts.Helvetica);
          var bold = await pdfDoc.embedFont(global.PDFLib.StandardFonts.HelveticaBold);
          var page = pdfDoc.addPage([595.28, 841.89]);
          var y = 795;

          page.drawText(toAsciiSafe("ONEORA FINANCE — " + res.title.toUpperCase()), {
            x: 42, y: y, size: 15, font: bold, color: global.PDFLib.rgb(0.36, 0.25, 0.82)
          });
          y -= 20;
          page.drawText("Generated Offline: " + todayKey(), {
            x: 42, y: y, size: 9, font: font, color: global.PDFLib.rgb(0.36, 0.31, 0.42)
          });
          y -= 24;
          page.drawText(toAsciiSafe(res.headline), {
            x: 42, y: y, size: 12, font: bold, color: global.PDFLib.rgb(0.07, 0.37, 0.26)
          });
          y -= 22;

          var lines = res.pdfLines && res.pdfLines.length ? res.pdfLines : res.copyText.split("\n");
          for (var i = 0; i < lines.length; i++) {
            if (y < 60) {
              page = pdfDoc.addPage([595.28, 841.89]);
              y = 795;
            }
            page.drawText(toAsciiSafe(lines[i]), {
              x: 42, y: y, size: 9.5, font: i === 0 ? bold : font, color: global.PDFLib.rgb(0.17, 0.13, 0.21)
            });
            y -= 16;
          }

          var bytes = await pdfDoc.save();
          var blob = new Blob([bytes], { type: "application/pdf" });
          var fname = "ONEORA_" + res.calcId.toUpperCase() + "_" + todayKey() + ".pdf";
          await deliverSharedBlob(blob, fname, "application/pdf", "ONEORA — " + res.title);
        } catch (err) {
          notifyToast("PDF Failed", err && err.message ? err.message : "Could not build PDF.", "error");
        } finally {
          pdfBtn.disabled = false;
          pdfBtn.textContent = "Download PDF";
        }
      });
    }
  }

  /* -------------------- 1. SIP + LUMPSUM CALCULATOR -------------------- */

  function computeSip(params) {
    var monthly = params.mode === "lumpsum" ? 0 : Math.max(0, Number(params.monthly || 0));
    var lumpsum = params.mode === "sip" ? 0 : Math.max(0, Number(params.lumpsum || 0));
    var rate = Math.max(0, Number(params.rate || 0)) / 100;
    var years = Math.max(1, Math.min(50, Math.round(Number(params.years || 1))));
    var stepUp = Math.max(0, Math.min(50, Number(params.stepUp || 0))) / 100;
    var inflation = params.adjustInflation ? Math.max(0, Math.min(20, Number(params.inflation || 0))) / 100 : 0;

    var monthlyRate = rate / 12;
    var totalValue = lumpsum;
    var totalInvested = lumpsum;
    var currentMonthly = monthly;
    var schedule = [];
    var monthlySchedule = [];
    var monthCounter = 0;

    for (var yr = 1; yr <= years; yr++) {
      for (var m = 1; m <= 12; m++) {
        monthCounter += 1;
        totalValue = (totalValue + currentMonthly) * (1 + monthlyRate);
        totalInvested += currentMonthly;
        monthlySchedule.push({
          month: monthCounter,
          invested: Math.round(totalInvested),
          gain: Math.round(totalValue - totalInvested),
          value: Math.round(totalValue)
        });
      }
      var gain = totalValue - totalInvested;
      schedule.push({
        year: yr,
        invested: Math.round(totalInvested),
        gain: Math.round(gain),
        value: Math.round(totalValue)
      });
      if (stepUp > 0) {
        currentMonthly = currentMonthly * (1 + stepUp);
      }
    }

    var realValue = inflation > 0 ? totalValue / Math.pow(1 + inflation, years) : totalValue;
    return {
      invested: Math.round(totalInvested),
      gain: Math.round(totalValue - totalInvested),
      total: Math.round(totalValue),
      realValue: Math.round(realValue),
      years: years,
      schedule: schedule,
      monthlySchedule: monthlySchedule
    };
  }

  function renderSipPanel(lockedMode) {
    var modeLocked = lockedMode === "sip" || lockedMode === "lumpsum";
    if (modeLocked) state.sipMode = lockedMode;
    var headingTitle = state.sipMode === "lumpsum"
      ? "Lumpsum Calculator"
      : state.sipMode === "sip"
        ? "SIP Calculator"
        : "SIP + Lumpsum Calculator";
    return (
      '<div class="space-y-4">' +
        '<div class="pastel-stage3-card p-5 space-y-4">' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<div>' +
              '<p class="text-[11px] font-extrabold uppercase tracking-wider text-[#804800] dark:text-[#FCD34D]">Wealth Planner · এসআইপি ও লাম্পসাম</p>' +
              '<h3 class="text-base sm:text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + headingTitle + "</h3>" +
            "</div>" +
            (!modeLocked
              ? '<div class="flex items-center gap-1.5">' +
                  [
                    { id: "sip", label: "SIP" },
                    { id: "lumpsum", label: "Lumpsum" },
                    { id: "combined", label: "SIP + Lump" }
                  ].map(function(m) {
                    return '<button type="button" data-fc-sip-mode="' + m.id + '" class="pastel-pill-tab ' + (state.sipMode === m.id ? "is-active" : "") + '">' + m.label + "</button>";
                  }).join("") +
                "</div>"
              : "") +
          "</div>" +

          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
            (state.sipMode !== "lumpsum"
              ? '<div>' +
                  '<label for="fcSipMonthly" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Monthly SIP (₹) · মাসিক বিনিয়োগ</label>' +
                  '<input type="number" id="fcSipMonthly" value="5000" min="0" step="500" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                "</div>"
              : "") +
            (state.sipMode !== "sip"
              ? '<div>' +
                  '<label for="fcSipLump" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Lumpsum Amount (₹) · এককালীন</label>' +
                  '<input type="number" id="fcSipLump" value="100000" min="0" step="5000" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                "</div>"
              : "") +
            '<div>' +
              '<label for="fcSipRate" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Expected Return (% p.a.) · বার্ষিক রিটার্ন</label>' +
              '<input type="number" id="fcSipRate" value="12" min="0" max="50" step="0.5" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
            "</div>" +
            '<div>' +
              '<label for="fcSipYears" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Duration (Years) · সময়কাল (বছর)</label>' +
              '<input type="number" id="fcSipYears" value="10" min="1" max="50" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
            "</div>" +
            (state.sipMode !== "lumpsum"
              ? '<div>' +
                  '<label for="fcSipStepUp" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Annual Step-Up % (Optional)</label>' +
                  '<input type="number" id="fcSipStepUp" value="0" min="0" max="50" step="1" class="pastel-pill-input w-full text-sm font-bold tabular-nums" />' +
                "</div>"
              : "") +
            '<div>' +
              '<label for="fcSipInfl" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Inflation % (0 = Off · মুদ্রাস্ফীতি)</label>' +
              '<input type="number" id="fcSipInfl" value="0" min="0" max="20" step="0.5" class="pastel-pill-input w-full text-sm font-bold tabular-nums" />' +
            "</div>" +
          "</div>" +

          '<button type="button" id="fcSipCalcBtn" class="w-full py-3.5 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs sm:text-sm font-extrabold min-h-[48px] shadow-sm">Calculate Wealth · হিসাব করুন</button>' +
        "</div>" +
        '<div id="fcSipResultBox"></div>' +
      "</div>"
    );
  }

  /* -------------------- 2. GOLD PRICE CALCULATOR -------------------- */

  function computeGold(params) {
    var rateVal = Math.max(0, Number(params.rate || 0));
    var ratePerGram = params.rateBasis === "10g" ? rateVal / 10 : rateVal;
    var grams = 0;
    if (params.unit === "vori") {
      var vori = Math.max(0, Number(params.vori || 0));
      var ana = Math.max(0, Number(params.ana || 0));
      var roti = Math.max(0, Number(params.roti || 0));
      grams = (vori + ana / 16 + roti / 96) * 11.664;
    } else {
      grams = Math.max(0, Number(params.grams || 0));
    }

    var baseGold = grams * ratePerGram;
    var wastagePct = Math.max(0, Number(params.wastagePct || 0));
    var wastageAmt = baseGold * wastagePct / 100;

    var makingInput = Math.max(0, Number(params.making || 0));
    var makingAmt = 0;
    if (params.makingMode === "pct") makingAmt = baseGold * makingInput / 100;
    else if (params.makingMode === "pergram") makingAmt = grams * makingInput;
    else makingAmt = makingInput;

    var subtotal = baseGold + wastageAmt + makingAmt;
    var gstPct = Math.max(0, Number(params.gstPct || 0));
    var gstAmt = subtotal * gstPct / 100;
    var grandTotal = subtotal + gstAmt;
    var exchangeDed = Math.max(0, Number(params.exchangeAmt || 0));
    var netPayable = Math.max(0, grandTotal - exchangeDed);

    return {
      grams: Math.round(grams * 1000) / 1000,
      ratePerGram: Math.round(ratePerGram * 100) / 100,
      baseGold: Math.round(baseGold),
      wastageAmt: Math.round(wastageAmt),
      makingAmt: Math.round(makingAmt),
      gstAmt: Math.round(gstAmt),
      grandTotal: Math.round(grandTotal),
      exchangeDed: Math.round(exchangeDed),
      netPayable: Math.round(netPayable),
      effectivePerGram: grams > 0 ? Math.round(grandTotal / grams) : 0
    };
  }

  function renderGoldPanel(store) {
    var savedRate = store.prefs && store.prefs.goldRate22k10g ? store.prefs.goldRate22k10g : 72500;
    return (
      '<div class="space-y-4">' +
        '<div class="pastel-stage3-card p-5 space-y-4">' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<div>' +
              '<p class="text-[11px] font-extrabold uppercase tracking-wider text-[#804800] dark:text-[#FCD34D]">Jewellery Estimator · সোনার গহনার দাম</p>' +
              '<h3 class="text-base sm:text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Gold Price Calculator</h3>' +
            "</div>" +
            '<div class="flex items-center gap-1.5">' +
              '<button type="button" data-fc-gold-unit="gram" class="pastel-pill-tab ' + (state.goldUnit === "gram" ? "is-active" : "") + '">Grams · গ্রাম</button>' +
              '<button type="button" data-fc-gold-unit="vori" class="pastel-pill-tab ' + (state.goldUnit === "vori" ? "is-active" : "") + '">Vori · ভরি-আনা</button>' +
            "</div>" +
          "</div>" +

          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
            '<div>' +
              '<label for="fcGoldPurity" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Purity · ক্যারেট</label>' +
              '<select id="fcGoldPurity" class="pastel-pill-input w-full text-xs font-extrabold">' +
                '<option value="22K (91.6% Hallmark)" selected>22K · 91.6% Hallmark Jewellery</option>' +
                '<option value="24K (99.9% Pure)">24K · 99.9% Pure Coin / Bar</option>' +
                '<option value="18K (75.0%)">18K · 75.0% Studded Jewellery</option>' +
                '<option value="14K (58.5%)">14K · 58.5% Light Jewellery</option>' +
              "</select>" +
            "</div>" +
            '<div>' +
              '<label for="fcGoldRateBasis" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Rate Basis · দরের হিসাব</label>' +
              '<select id="fcGoldRateBasis" class="pastel-pill-input w-full text-xs font-extrabold">' +
                '<option value="10g"' + (state.goldRateBasis === "10g" ? " selected" : "") + ">Per 10 Grams (১০ গ্রাম)</option>" +
                '<option value="1g"' + (state.goldRateBasis === "1g" ? " selected" : "") + ">Per 1 Gram (১ গ্রাম)</option>" +
              "</select>" +
            "</div>" +
            '<div>' +
              '<label for="fcGoldRate" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Today\'s Gold Rate (₹) · আজকের দর</label>' +
              '<input type="number" id="fcGoldRate" value="' + esc(state.goldRateBasis === "10g" ? savedRate : Math.round(savedRate / 10)) + '" min="0" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
            "</div>" +
            (state.goldUnit === "gram"
              ? '<div>' +
                  '<label for="fcGoldGrams" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Weight in Grams · ওজন (গ্রাম)</label>' +
                  '<input type="number" id="fcGoldGrams" value="10" min="0" step="0.01" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                "</div>"
              : '<div class="grid grid-cols-3 gap-2">' +
                  '<div>' +
                    '<label for="fcGoldVori" class="block text-[11px] font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Vori · ভরি</label>' +
                    '<input type="number" id="fcGoldVori" value="1" min="0" step="1" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                  "</div>" +
                  '<div>' +
                    '<label for="fcGoldAna" class="block text-[11px] font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Ana · আনা</label>' +
                    '<input type="number" id="fcGoldAna" value="0" min="0" max="15" step="1" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                  "</div>" +
                  '<div>' +
                    '<label for="fcGoldRoti" class="block text-[11px] font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Roti · রতি</label>' +
                    '<input type="number" id="fcGoldRoti" value="0" min="0" max="5" step="0.5" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                  "</div>" +
                "</div>") +
            '<div>' +
              '<label for="fcGoldMakingMode" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Making Charge Type · মজুরি</label>' +
              '<select id="fcGoldMakingMode" class="pastel-pill-input w-full text-xs font-bold">' +
                '<option value="pct"' + (state.goldMakingMode === "pct" ? " selected" : "") + ">Percentage (% of gold)</option>" +
                '<option value="pergram"' + (state.goldMakingMode === "pergram" ? " selected" : "") + ">Flat per gram (₹/g)</option>" +
                '<option value="flat"' + (state.goldMakingMode === "flat" ? " selected" : "") + ">Flat total (₹)</option>" +
              "</select>" +
            "</div>" +
            '<div>' +
              '<label for="fcGoldMakingVal" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Making Charge Value</label>' +
              '<input type="number" id="fcGoldMakingVal" value="' + (state.goldMakingMode === "pct" ? "12" : state.goldMakingMode === "pergram" ? "650" : "5000") + '" min="0" step="0.5" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
            "</div>" +
            '<div>' +
              '<label for="fcGoldGst" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">GST % (India Standard 3%)</label>' +
              '<input type="number" id="fcGoldGst" value="3" min="0" max="28" step="0.5" class="pastel-pill-input w-full text-sm font-bold tabular-nums" />' +
            "</div>" +
            '<div>' +
              '<label for="fcGoldExchange" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Old Gold Exchange Deduction (₹)</label>' +
              '<input type="number" id="fcGoldExchange" value="0" min="0" class="pastel-pill-input w-full text-sm font-bold tabular-nums" />' +
            "</div>" +
          "</div>" +

          '<button type="button" id="fcGoldCalcBtn" class="w-full py-3.5 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs sm:text-sm font-extrabold min-h-[48px] shadow-sm">Calculate Gold Price · দাম হিসাব করুন</button>' +
        "</div>" +
        '<div id="fcGoldResultBox"></div>' +
      "</div>"
    );
  }

  /* -------------------- 3. LOAN & EMI CALCULATOR -------------------- */

  function computeEmi(params) {
    var principal = Math.max(0, Number(params.principal || 0));
    var annualRate = Math.max(0, Number(params.rate || 0));
    var months = params.tenureUnit === "months"
      ? Math.max(1, Math.min(600, Math.round(Number(params.tenure || 1))))
      : Math.max(1, Math.min(50, Number(params.tenure || 1))) * 12;
    months = Math.round(months);
    var extraMonthly = Math.max(0, Number(params.extraMonthly || 0));

    var r = annualRate / 100 / 12;
    var emi = r > 0
      ? principal * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1)
      : (months > 0 ? principal / months : 0);

    var baseTotalPayment = emi * months;
    var baseTotalInterest = Math.max(0, baseTotalPayment - principal);

    var balance = principal;
    var actualMonths = 0;
    var actualInterest = 0;
    var yearly = [];
    var monthly = [];
    var curYearP = 0;
    var curYearI = 0;

    while (balance > 0.5 && actualMonths < months + 12) {
      actualMonths += 1;
      var interestForMonth = balance * r;
      var principalFromEmi = Math.min(balance, Math.max(0, emi - interestForMonth));
      var extraP = Math.min(Math.max(0, balance - principalFromEmi), extraMonthly);
      var totalP = principalFromEmi + extraP;
      if (totalP <= 0 && r > 0) break;
      balance = Math.max(0, balance - totalP);
      actualInterest += interestForMonth;
      curYearP += totalP;
      curYearI += interestForMonth;

      monthly.push({
        month: actualMonths,
        principalPaid: Math.round(totalP),
        interestPaid: Math.round(interestForMonth),
        balanceLeft: Math.round(balance)
      });

      if (actualMonths % 12 === 0 || balance <= 0.5) {
        yearly.push({
          year: Math.ceil(actualMonths / 12),
          principalPaid: Math.round(curYearP),
          interestPaid: Math.round(curYearI),
          balanceLeft: Math.round(balance)
        });
        curYearP = 0;
        curYearI = 0;
      }
    }

    return {
      principal: Math.round(principal),
      emi: Math.round(emi),
      months: months,
      actualMonths: actualMonths,
      totalInterest: Math.round(actualInterest),
      totalPayment: Math.round(principal + actualInterest),
      interestSaved: Math.max(0, Math.round(baseTotalInterest - actualInterest)),
      monthsSaved: Math.max(0, months - actualMonths),
      yearly: yearly,
      monthly: monthly
    };
  }

  function computeEmiComparison(params) {
    var unit = params.tenureUnit === "months" ? "months" : "years";
    var baseVal = Math.max(1, Math.round(Number(params.tenure || (unit === "months" ? 60 : 5))));
    var candidates = [];

    if (unit === "years") {
      var lowY = baseVal <= 2 ? 1 : (baseVal <= 5 ? Math.max(1, baseVal - 2) : Math.max(1, Math.round(baseVal * 0.6)));
      var highY = baseVal <= 2 ? 5 : (baseVal <= 5 ? baseVal + 3 : Math.min(40, Math.round(baseVal * 1.4)));
      if (lowY === baseVal) lowY = Math.max(1, baseVal - 1);
      if (highY === baseVal || highY === lowY) highY = baseVal + 2;
      candidates = [lowY, baseVal, highY];
    } else {
      var lowM = baseVal >= 24 ? Math.max(6, Math.round((baseVal * 0.6) / 6) * 6) : Math.max(3, Math.floor(baseVal / 2));
      var highM = baseVal >= 24 ? Math.min(480, Math.round((baseVal * 1.5) / 6) * 6) : (baseVal + Math.max(6, Math.round(baseVal * 0.5)));
      if (lowM === baseVal) lowM = Math.max(3, baseVal - 6);
      if (highM === baseVal || highM === lowM) highM = baseVal + 12;
      candidates = [lowM, baseVal, highM];
    }

    candidates.sort(function(a, b) { return a - b; });
    if (candidates[1] === candidates[0]) candidates[1] = candidates[0] + 1;
    if (candidates[2] <= candidates[1]) candidates[2] = candidates[1] + (unit === "years" ? 2 : 12);

    var selectedRes = computeEmi(params);
    return candidates.map(function(val) {
      var r = val === baseVal
        ? selectedRes
        : computeEmi({
            principal: params.principal,
            rate: params.rate,
            tenure: val,
            tenureUnit: unit,
            extraMonthly: params.extraMonthly
          });
      var isAct = val === baseVal;
      var diff = selectedRes.totalInterest - r.totalInterest;
      var diffText = isAct
        ? "Current Choice"
        : (diff > 0 ? "Save " + fmtINR(diff) + " int." : "+" + fmtINR(Math.abs(diff)) + " int.");
      return {
        label: unit === "years" ? (val + (val === 1 ? " Yr" : " Yrs")) : (val + " Mo"),
        tenureVal: val,
        tenureUnit: unit,
        months: r.months,
        emi: fmtINR(r.emi),
        interest: fmtINR(r.totalInterest),
        total: fmtINR(r.totalPayment),
        active: isAct,
        diffText: diffText
      };
    });
  }

  function renderEmiPanel() {
    return (
      '<div class="space-y-4">' +
        '<div class="pastel-stage3-card p-5 space-y-4">' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<div>' +
              '<p class="text-[11px] font-extrabold uppercase tracking-wider text-[#804800] dark:text-[#FCD34D]">Home / Car / Personal Loan · ইএমআই</p>' +
              '<h3 class="text-base sm:text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Loan &amp; EMI Calculator</h3>' +
            "</div>" +
            '<div class="flex items-center gap-1.5">' +
              '<button type="button" data-fc-emi-unit="years" class="pastel-pill-tab ' + (state.emiTenureUnit === "years" ? "is-active" : "") + '">Years · বছর</button>' +
              '<button type="button" data-fc-emi-unit="months" class="pastel-pill-tab ' + (state.emiTenureUnit === "months" ? "is-active" : "") + '">Months · মাস</button>' +
            "</div>" +
          "</div>" +

          '<div class="flex flex-wrap gap-1.5">' +
            [
              { amt: 200000, lbl: "₹ 2L" },
              { amt: 500000, lbl: "₹ 5L" },
              { amt: 1000000, lbl: "₹ 10L" },
              { amt: 2500000, lbl: "₹ 25L" },
              { amt: 5000000, lbl: "₹ 50L" }
            ].map(function(p) {
              return '<button type="button" data-fc-emi-preset="' + p.amt + '" class="px-3 py-1.5 rounded-full bg-[var(--oneora-bg)] text-xs font-extrabold min-h-[38px]">' + p.lbl + "</button>";
            }).join("") +
          "</div>" +

          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
            '<div>' +
              '<label for="fcEmiAmt" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Loan Amount (₹) · ঋণের পরিমাণ</label>' +
              '<input type="number" id="fcEmiAmt" value="500000" min="1000" step="10000" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
            "</div>" +
            '<div>' +
              '<label for="fcEmiRate" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Interest Rate (% p.a.) · সুদের হার</label>' +
              '<input type="number" id="fcEmiRate" value="9.5" min="0" max="40" step="0.1" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
            "</div>" +
            '<div>' +
              '<label for="fcEmiTenure" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Loan Tenure (' + (state.emiTenureUnit === "years" ? "Years · বছর" : "Months · মাস") + ")</label>" +
              '<input type="number" id="fcEmiTenure" value="' + (state.emiTenureUnit === "years" ? "5" : "60") + '" min="1" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
            "</div>" +
            '<div>' +
              '<label for="fcEmiPrepay" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Extra Monthly Prepay (₹ · Optional)</label>' +
              '<input type="number" id="fcEmiPrepay" value="0" min="0" step="500" class="pastel-pill-input w-full text-sm font-bold tabular-nums" />' +
            "</div>" +
          "</div>" +

          '<button type="button" id="fcEmiCalcBtn" class="w-full py-3.5 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs sm:text-sm font-extrabold min-h-[48px] shadow-sm">Calculate EMI · কিস্তি হিসাব করুন</button>' +
        "</div>" +
        '<div id="fcEmiResultBox"></div>' +
      "</div>"
    );
  }

  /* -------------------- 4. GST & 5. DISCOUNT CALCULATORS -------------------- */

  function renderGstPanel(modeOverride) {
    var mode = modeOverride || (state.activeCalc === "discount" ? "discount" : state.gstSubMode || "gst");
    var isDiscount = mode === "discount";
    return (
      '<div class="space-y-4">' +
        '<div class="pastel-stage3-card p-5 space-y-4">' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<div>' +
              '<p class="text-[11px] font-extrabold uppercase tracking-wider text-[#804800] dark:text-[#FCD34D]">' +
                (isDiscount ? "Shop &amp; Offer Billing · ডিসকাউন্ট" : "Shop &amp; Billing · জিএসটি") +
              "</p>" +
              '<h3 class="text-base sm:text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' +
                (isDiscount ? "Discount Calculator" : "GST Calculator (CGST / SGST / IGST)") +
              "</h3>" +
            "</div>" +
          "</div>" +

          (!isDiscount
            ? '<div class="space-y-3.5">' +
                '<div class="grid grid-cols-2 gap-2">' +
                  '<button type="button" data-fc-gst-dir="add" class="py-2.5 px-3 rounded-[18px] text-xs font-extrabold min-h-[44px] border-2 ' +
                    (state.gstDirection === "add"
                      ? "bg-[#FFE7C2] dark:bg-[#3D2E1D] text-[#5C3400] dark:text-[#FDE68A] border-[#804800]/50"
                      : "bg-[var(--oneora-bg)] text-[#5C506B] dark:text-[#C5B9DA] border-transparent") +
                    '">+ Add GST (Exclusive)</button>' +
                  '<button type="button" data-fc-gst-dir="remove" class="py-2.5 px-3 rounded-[18px] text-xs font-extrabold min-h-[44px] border-2 ' +
                    (state.gstDirection === "remove"
                      ? "bg-[#FFE7C2] dark:bg-[#3D2E1D] text-[#5C3400] dark:text-[#FDE68A] border-[#804800]/50"
                      : "bg-[var(--oneora-bg)] text-[#5C506B] dark:text-[#C5B9DA] border-transparent") +
                    '">− Remove GST (Inclusive)</button>' +
                "</div>" +
                '<div class="flex flex-wrap items-center gap-1.5">' +
                  [3, 5, 12, 18, 28].map(function(slab) {
                    return '<button type="button" data-fc-gst-slab="' + slab + '" class="px-3.5 py-2 rounded-full bg-[var(--oneora-bg)] text-xs font-extrabold min-h-[40px]">' + slab + "%</button>";
                  }).join("") +
                "</div>" +
                '<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">' +
                  '<div>' +
                    '<label for="fcGstAmt" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Amount (₹) · মূল্য</label>' +
                    '<input type="number" id="fcGstAmt" value="1000" min="0" step="0.01" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                  "</div>" +
                  '<div>' +
                    '<label for="fcGstPct" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">GST Rate (%) · হার</label>' +
                    '<input type="number" id="fcGstPct" value="18" min="0" max="100" step="0.5" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                  "</div>" +
                  '<div>' +
                    '<label for="fcGstQty" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Quantity · সংখ্যা</label>' +
                    '<input type="number" id="fcGstQty" value="1" min="1" step="1" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                  "</div>" +
                "</div>" +
                '<div class="flex items-center gap-2">' +
                  '<button type="button" data-fc-gst-tax="intra" class="pastel-pill-tab ' + (state.gstTaxType === "intra" ? "is-active" : "") + '">CGST + SGST (Same State)</button>' +
                  '<button type="button" data-fc-gst-tax="inter" class="pastel-pill-tab ' + (state.gstTaxType === "inter" ? "is-active" : "") + '">IGST (Inter-State)</button>' +
                "</div>" +
                '<button type="button" id="fcGstCalcBtn" class="w-full py-3.5 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs sm:text-sm font-extrabold min-h-[48px] shadow-sm">Calculate GST · জিএসটি হিসাব করুন</button>' +
              "</div>"
            : '<div class="space-y-3.5">' +
                '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                  '<div>' +
                    '<label for="fcDiscMrp" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Original MRP (₹) · আসল দাম</label>' +
                    '<input type="number" id="fcDiscMrp" value="2499" min="0" step="1" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                  "</div>" +
                  '<div>' +
                    '<label for="fcDiscPct1" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Primary Discount (%) · ছাড়</label>' +
                    '<input type="number" id="fcDiscPct1" value="20" min="0" max="100" step="0.5" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                  "</div>" +
                  '<div>' +
                    '<label for="fcDiscPct2" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Extra / Coupon Discount (%) · অতিরিক্ত ছাড়</label>' +
                    '<input type="number" id="fcDiscPct2" value="10" min="0" max="100" step="0.5" class="pastel-pill-input w-full text-sm font-bold tabular-nums" />' +
                  "</div>" +
                  '<div>' +
                    '<label for="fcDiscTax" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">GST % After Discount (Optional)</label>' +
                    '<input type="number" id="fcDiscTax" value="0" min="0" max="28" step="0.5" class="pastel-pill-input w-full text-sm font-bold tabular-nums" />' +
                  "</div>" +
                "</div>" +
                '<button type="button" id="fcDiscCalcBtn" class="w-full py-3.5 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs sm:text-sm font-extrabold min-h-[48px] shadow-sm">Calculate Final Price · চূড়ান্ত দাম</button>' +
              "</div>") +
        "</div>" +
        '<div id="fcGstResultBox"></div>' +
      "</div>"
    );
  }

  /* -------------------- 5. OPTION / SCALPING BROKERAGE & RISK-REWARD -------------------- */

  function computeBrokerage(params) {
    var segment = params.segment || "options_nse";
    var buy = Math.max(0, Number(params.buy || 0));
    var sell = Math.max(0, Number(params.sell || 0));
    var qty = Math.max(1, Number(params.qty || 1));
    var flatPerOrder = Math.max(0, Number(params.flatBrokerage || 20));

    var buyVal = buy * qty;
    var sellVal = sell * qty;
    var turnover = buyVal + sellVal;
    var grossPnl = sellVal - buyVal;

    var brokerage = 0;
    var stt = 0;
    var exchRate = 0;
    var stampRate = 0.00003; // 0.003% on buy

    if (segment === "options_nse" || segment === "options_bse") {
      brokerage = flatPerOrder * 2;
      stt = sellVal * 0.001; // 0.1% on sell premium
      exchRate = segment === "options_nse" ? 0.0003503 : 0.000325;
      stampRate = 0.00003;
    } else if (segment === "futures_nse") {
      brokerage = Math.min(flatPerOrder, buyVal * 0.0003) + Math.min(flatPerOrder, sellVal * 0.0003);
      stt = sellVal * 0.0002; // 0.02% on sell
      exchRate = 0.0000173;
      stampRate = 0.00002;
    } else if (segment === "intraday") {
      brokerage = Math.min(flatPerOrder, buyVal * 0.0003) + Math.min(flatPerOrder, sellVal * 0.0003);
      stt = sellVal * 0.00025; // 0.025% on sell
      exchRate = 0.0000297;
      stampRate = 0.00003;
    } else {
      // Equity Delivery
      brokerage = 0;
      stt = turnover * 0.001; // 0.1% on buy & sell
      exchRate = 0.0000297;
      stampRate = 0.00015; // 0.015% on buy
    }

    var exchangeTxn = turnover * exchRate;
    var sebiFee = turnover * 0.000001; // Rs 10 per crore
    var stampDuty = buyVal * stampRate;
    var gst = (brokerage + exchangeTxn + sebiFee) * 0.18;
    var totalCharges = brokerage + stt + exchangeTxn + sebiFee + stampDuty + gst;
    var netPnl = grossPnl - totalCharges;
    var breakevenPts = qty > 0 ? totalCharges / qty : 0;

    return {
      turnover: turnover,
      grossPnl: grossPnl,
      brokerage: brokerage,
      stt: stt,
      exchangeTxn: exchangeTxn,
      sebiFee: sebiFee,
      stampDuty: stampDuty,
      gst: gst,
      totalCharges: totalCharges,
      netPnl: netPnl,
      breakevenPts: breakevenPts,
      qty: qty
    };
  }

  function renderTradingPanel(store, lockedMode) {
    var savedFlat = store.prefs && store.prefs.brokerageFlat != null ? store.prefs.brokerageFlat : 20;
    var modeLocked = lockedMode === "brokerage" || lockedMode === "rr";
    if (modeLocked) state.tradingSubMode = lockedMode;
    var isBrokerage = state.tradingSubMode === "brokerage";
    return (
      '<div class="space-y-4">' +
        '<div class="pastel-stage3-card p-5 space-y-4">' +
          '<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">' +
            '<div>' +
              '<p class="text-[11px] font-extrabold uppercase tracking-wider text-[#804800] dark:text-[#FCD34D]">' +
                (isBrokerage ? "NSE / BSE F&amp;O · ব্রোকারেজ" : "Scalping &amp; Sizing · রিস্ক-রিওয়ার্ড") +
              "</p>" +
              '<h3 class="text-base sm:text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' +
                (isBrokerage ? "Option Brokerage Calculator" : "Risk-Reward Calculator") +
              "</h3>" +
            "</div>" +
          "</div>" +

          (state.tradingSubMode === "brokerage"
            ? '<div class="space-y-3.5">' +
                '<div class="flex flex-wrap items-center gap-1.5">' +
                  [
                    { lbl: "NIFTY (75)", qty: 75 },
                    { lbl: "BANKNIFTY (30)", qty: 30 },
                    { lbl: "FINNIFTY (65)", qty: 65 },
                    { lbl: "SENSEX (20)", qty: 20 }
                  ].map(function(lot) {
                    return '<button type="button" data-fc-lot-preset="' + lot.qty + '" class="px-3 py-1.5 rounded-full bg-[var(--oneora-bg)] text-xs font-extrabold min-h-[38px]">' + lot.lbl + "</button>";
                  }).join("") +
                "</div>" +
                '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                  '<div class="sm:col-span-2">' +
                    '<label for="fcTrSegment" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Segment · সেগমেন্ট</label>' +
                    '<select id="fcTrSegment" class="pastel-pill-input w-full text-xs font-extrabold">' +
                      '<option value="options_nse" selected>F&amp;O Options (NSE)</option>' +
                      '<option value="options_bse">F&amp;O Options (BSE)</option>' +
                      '<option value="futures_nse">F&amp;O Futures (NSE)</option>' +
                      '<option value="intraday">Equity Intraday</option>' +
                      '<option value="delivery">Equity Delivery (₹0 Brokerage)</option>' +
                    "</select>" +
                  "</div>" +
                  '<div>' +
                    '<label for="fcTrBuy" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Buy Price (₹) · কেনা দাম</label>' +
                    '<input type="number" id="fcTrBuy" value="120" min="0" step="0.05" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                  "</div>" +
                  '<div>' +
                    '<label for="fcTrSell" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Sell Price (₹) · বেচা দাম</label>' +
                    '<input type="number" id="fcTrSell" value="135" min="0" step="0.05" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                  "</div>" +
                  '<div>' +
                    '<label for="fcTrQty" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Total Quantity (Lots × Size)</label>' +
                    '<input type="number" id="fcTrQty" value="75" min="1" step="1" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                  "</div>" +
                  '<div>' +
                    '<label for="fcTrBrok" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Flat Brokerage / Order (₹)</label>' +
                    '<input type="number" id="fcTrBrok" value="' + esc(savedFlat) + '" min="0" step="1" class="pastel-pill-input w-full text-sm font-bold tabular-nums" />' +
                  "</div>" +
                "</div>" +
                '<button type="button" id="fcTrBrokCalcBtn" class="w-full py-3.5 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs sm:text-sm font-extrabold min-h-[48px] shadow-sm">Calculate Net P&amp;L &amp; Charges</button>' +
              "</div>"
            : '<div class="space-y-3.5">' +
                '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                  '<div>' +
                    '<label for="fcRrCap" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Trading Capital (₹) · মূলধন</label>' +
                    '<input type="number" id="fcRrCap" value="100000" min="100" step="1000" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                  "</div>" +
                  '<div>' +
                    '<label for="fcRrRiskPct" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Max Risk per Trade (%) · ঝুঁকি</label>' +
                    '<input type="number" id="fcRrRiskPct" value="2" min="0.1" max="50" step="0.5" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                  "</div>" +
                  '<div>' +
                    '<label for="fcRrEntry" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Entry Price (₹)</label>' +
                    '<input type="number" id="fcRrEntry" value="150" min="0.05" step="0.5" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                  "</div>" +
                  '<div>' +
                    '<label for="fcRrSl" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Stop-Loss Price (₹)</label>' +
                    '<input type="number" id="fcRrSl" value="138" min="0.05" step="0.5" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                  "</div>" +
                  '<div>' +
                    '<label for="fcRrTarget" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Target Price (₹)</label>' +
                    '<input type="number" id="fcRrTarget" value="180" min="0.05" step="0.5" class="pastel-pill-input w-full text-sm font-extrabold tabular-nums" />' +
                  "</div>" +
                  '<div>' +
                    '<label for="fcRrLot" class="block text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Lot Size (1 for Stocks, 75 NIFTY)</label>' +
                    '<input type="number" id="fcRrLot" value="75" min="1" step="1" class="pastel-pill-input w-full text-sm font-bold tabular-nums" />' +
                  "</div>" +
                "</div>" +
                '<button type="button" id="fcRrCalcBtn" class="w-full py-3.5 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs sm:text-sm font-extrabold min-h-[48px] shadow-sm">Calculate Risk-Reward &amp; Safe Lots</button>' +
              "</div>") +
        "</div>" +
        '<div id="fcTradingResultBox"></div>' +
      "</div>"
    );
  }

  /* -------------------- Shared Action Bar for Result Cards -------------------- */

  function renderResultActionsHtml(prefix) {
    return (
      '<div class="grid grid-cols-3 gap-2 pt-2">' +
        '<button type="button" id="' + prefix + 'SaveBtn" class="py-2.5 px-3 rounded-full bg-[#FFE7C2] dark:bg-[#3D2E1D] text-[#5C3400] dark:text-[#FDE68A] text-xs font-extrabold min-h-[44px]">Save · সেভ</button>' +
        '<button type="button" id="' + prefix + 'CopyBtn" class="py-2.5 px-3 rounded-full bg-[var(--oneora-bg)] text-[#2B2236] dark:text-[#F5EEFF] text-xs font-extrabold min-h-[44px]">Copy · কপি</button>' +
        '<button type="button" id="' + prefix + 'ShareBtn" class="py-2.5 px-3 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[44px]">Full Report · Share</button>' +
      "</div>"
    );
  }

  function bindResultActions(root, prefix, resultObj) {
    state.lastResult = resultObj;
    var sBtn = root.querySelector("#" + prefix + "SaveBtn");
    var cBtn = root.querySelector("#" + prefix + "CopyBtn");
    var shBtn = root.querySelector("#" + prefix + "ShareBtn");
    if (sBtn) sBtn.addEventListener("click", function() { saveResultToHistory(resultObj); });
    if (cBtn) cBtn.addEventListener("click", function() { copyPlainText(resultObj.copyText); });
    if (shBtn) shBtn.addEventListener("click", function() { openSharePdfSheet(resultObj); });
  }

  /* -------------------- Stage 4 Unified Report Builders -------------------- */

  function buildSipReport(params, res, historyItem) {
    var isLump = params.mode === "lumpsum";
    var isSipOnly = params.mode === "sip";
    var invPct = res.total > 0 ? (res.invested / res.total) * 100 : 100;
    var cards = [];
    if (!isLump) cards.push({ label: "Monthly SIP", value: fmtINR(params.monthly), tone: "lavender" });
    if (!isSipOnly) cards.push({ label: "Lumpsum Invested", value: fmtINR(params.lumpsum), tone: "sky" });
    cards.push({ label: "Expected Return", value: params.rate + "% p.a. · " + res.years + " Yrs", tone: "cream" });
    cards.push({ label: "Total Invested", value: fmtINR(res.invested), tone: "lavender" });
    cards.push({ label: "Est. Returns", value: fmtINR(res.gain), tone: "mint" });
    cards.push({ label: "Maturity Value", value: fmtINR(res.total), tone: "cream" });

    var yRows = res.schedule.map(function(row) {
      return ["Yr " + row.year, fmtINR(row.invested), fmtINR(row.gain), fmtINR(row.value)];
    });
    var mRows = (res.monthlySchedule || []).map(function(row) {
      return ["Mo " + row.month, fmtINR(row.invested), fmtINR(row.gain), fmtINR(row.value)];
    });

    return {
      calcId: isLump ? "lumpsum" : "sip",
      theme: "emerald",
      badgeText: isLump ? "LUMPSUM INVESTMENT" : (isSipOnly ? "SIP WEALTH PLAN" : "SIP + LUMPSUM PLAN"),
      title: isLump ? "Lumpsum Investment Plan" : (isSipOnly ? "SIP Wealth Estimate" : "SIP + Lumpsum Plan"),
      subtitle: res.years + " Years @ " + params.rate + "% p.a." + (params.stepUp > 0 && !isLump ? " · Step-Up " + params.stepUp + "%/yr" : ""),
      dateText: todayKey(),
      heroLabel: "Total Corpus Value",
      heroValue: fmtINR(res.total),
      heroSubValue: "Gain: " + fmtINR(res.gain),
      donut: {
        title: "Invested vs Wealth Gain",
        centerSub: "Invested",
        leftLabel: "Total Invested",
        leftValue: fmtINR(res.invested),
        leftPct: invPct,
        leftColor: "#0F766E",
        rightLabel: "Wealth Gain",
        rightValue: fmtINR(res.gain),
        rightColor: "#10B981"
      },
      cards: cards,
      noteText: params.adjustInflation ? ("Inflation-Adjusted Real Value (" + params.inflation + "%): " + fmtINR(res.realValue)) : "",
      scheduleTitle: "Yearly Growth Schedule",
      yearlyTitle: "Yearly Growth Schedule",
      yearlyHeaders: ["Year", "Invested", "Gain", "Total Value"],
      yearlyRows: yRows,
      monthlyTitle: "Monthly Growth Schedule",
      monthlyHeaders: ["Month", "Invested", "Gain", "Total Value"],
      monthlyRows: mRows,
      scheduleHeaders: ["Year", "Invested", "Gain", "Total Value"],
      scheduleRows: yRows,
      historyItem: historyItem
    };
  }

  function buildGoldReport(params, res, purity, historyItem) {
    var totalCost = Math.max(1, res.grandTotal);
    var basePct = (res.baseGold / totalCost) * 100;
    var chargesAmt = res.makingAmt + res.wastageAmt + res.gstAmt;

    var cards = [
      { label: "Weight & Purity", value: res.grams + " g · " + String(purity).split(" ")[0], tone: "cream" },
      { label: "Gold Rate", value: fmtINR(res.ratePerGram) + " / g", tone: "sky" },
      { label: "Base Gold Value", value: fmtINR(res.baseGold), tone: "lavender" },
      { label: "Making Charges", value: fmtINR(res.makingAmt), tone: "rose" },
      { label: "GST (" + params.gstPct + "%)", value: fmtINR(res.gstAmt), tone: "lavender" },
      { label: "Net Payable", value: fmtINR(res.netPayable), tone: "mint" }
    ];

    var rows = [
      ["Base Gold Value", res.grams + "g × " + fmtINR(res.ratePerGram) + "/g", fmtINR(res.baseGold)],
      ["Making Charges", params.makingMode === "pct" ? params.making + "%" : (params.makingMode === "pergram" ? fmtINR(params.making) + "/g" : "Flat"), fmtINR(res.makingAmt)],
      ["GST", params.gstPct + "%", fmtINR(res.gstAmt)]
    ];
    if (res.exchangeDed > 0) {
      rows.push(["Old Gold Exchange", "Deduction", "-" + fmtINR(res.exchangeDed)]);
    }
    rows.push(["Net Payable Total", fmtINR(res.effectivePerGram) + "/g eff.", fmtINR(res.netPayable)]);

    return {
      calcId: "gold",
      theme: "amber",
      badgeText: "GOLD JEWELLERY REPORT",
      title: "Gold Price Estimate",
      subtitle: res.grams + " g · " + purity + " · " + fmtINR(res.ratePerGram) + "/g",
      dateText: todayKey(),
      heroLabel: "Final Net Payable",
      heroValue: fmtINR(res.netPayable),
      heroSubValue: "Effective: " + fmtINR(res.effectivePerGram) + "/g",
      donut: {
        title: "Gold Value vs Making & GST",
        centerSub: "Base Gold",
        leftLabel: "Base Gold Value",
        leftValue: fmtINR(res.baseGold),
        leftPct: basePct,
        leftColor: "#D97706",
        rightLabel: "Making + GST",
        rightValue: fmtINR(chargesAmt),
        rightColor: "#5B3FD0"
      },
      cards: cards,
      noteText: res.exchangeDed > 0 ? ("Old Gold Exchange Deduction Applied: -" + fmtINR(res.exchangeDed)) : "",
      scheduleTitle: "Jewellery Bill Breakdown",
      scheduleHeaders: ["Component", "Details", "Amount"],
      scheduleRows: rows,
      historyItem: historyItem
    };
  }

  function buildEmiReport(params, res, historyItem) {
    var pPct = res.totalPayment > 0 ? (res.principal / res.totalPayment) * 100 : 100;
    var tenureText = params.tenureUnit === "years"
      ? (params.tenure + (Number(params.tenure) === 1 ? " Year" : " Years") + " (" + res.months + " mo)")
      : (res.months + " Months");

    var cards = [
      { label: "Loan Amount", value: fmtINR(res.principal), tone: "lavender" },
      { label: "Interest Rate", value: params.rate + "% p.a.", tone: "sky" },
      { label: "Loan Tenure", value: tenureText, tone: "cream" },
      { label: "Total Interest", value: fmtINR(res.totalInterest), tone: "rose" },
      { label: "Total Payable", value: fmtINR(res.totalPayment), tone: "mint" }
    ];
    if (res.interestSaved > 0) {
      cards.push({ label: "Interest Saved", value: fmtINR(res.interestSaved), tone: "mint" });
    }

    var yRows = res.yearly.map(function(row) {
      return ["Yr " + row.year, fmtINR(row.principalPaid), fmtINR(row.interestPaid), fmtINR(row.balanceLeft)];
    });
    var mRows = (res.monthly || []).map(function(row) {
      return ["Mo " + row.month, fmtINR(row.principalPaid), fmtINR(row.interestPaid), fmtINR(row.balanceLeft)];
    });

    return {
      calcId: "emi",
      theme: "indigo",
      badgeText: "LOAN & EMI REPORT",
      title: "Loan & EMI Breakdown",
      subtitle: fmtINR(res.principal) + " @ " + params.rate + "% p.a. · " + tenureText,
      dateText: todayKey(),
      heroLabel: "Monthly EMI",
      heroValue: fmtINR(res.emi),
      heroSubValue: "Total: " + fmtINR(res.totalPayment),
      donut: {
        title: "Principal vs Total Interest",
        centerSub: "Principal",
        leftLabel: "Principal Amount",
        leftValue: fmtINR(res.principal),
        leftPct: pPct,
        leftColor: "#5B3FD0",
        rightLabel: "Total Interest",
        rightValue: fmtINR(res.totalInterest),
        rightColor: "#E11D48"
      },
      cards: cards,
      noteText: res.interestSaved > 0
        ? ("Prepayment saves " + fmtINR(res.interestSaved) + " in interest & finishes " + res.monthsSaved + " month(s) early!")
        : "",
      compareTenures: computeEmiComparison(params),
      scheduleTitle: "Yearly Amortization Schedule",
      yearlyTitle: "Yearly Amortization Schedule",
      yearlyHeaders: ["Year", "Principal", "Interest", "Balance"],
      yearlyRows: yRows,
      monthlyTitle: "Monthly Amortization Schedule",
      monthlyHeaders: ["Month", "Principal", "Interest", "Balance"],
      monthlyRows: mRows,
      scheduleHeaders: ["Year", "Principal", "Interest", "Balance"],
      scheduleRows: yRows,
      historyItem: historyItem
    };
  }

  function buildGstReport(gstData, historyItem) {
    var basePct = gstData.finalAmt > 0 ? (gstData.baseAmt / gstData.finalAmt) * 100 : 100;
    var cards = [
      { label: "Base / Net Price", value: fmtINR(gstData.baseAmt, false, 2), tone: "lavender" },
      { label: "GST Slab & Qty", value: gstData.pct + "% · Qty " + gstData.qty, tone: "sky" },
      { label: "Total GST", value: fmtINR(gstData.gstAmt, false, 2), tone: "rose" },
      { label: "Grand Total", value: fmtINR(gstData.finalAmt, false, 2), tone: "mint" }
    ];
    if (gstData.taxType === "intra") {
      cards.push({ label: "CGST (" + (gstData.pct / 2) + "%)", value: fmtINR(gstData.halfTax, false, 2), tone: "cream" });
      cards.push({ label: "SGST (" + (gstData.pct / 2) + "%)", value: fmtINR(gstData.halfTax, false, 2), tone: "cream" });
    } else {
      cards.push({ label: "IGST (" + gstData.pct + "%)", value: fmtINR(gstData.gstAmt, false, 2), tone: "cream" });
    }

    var rows = [
      ["Net Base Value", "Qty " + gstData.qty, fmtINR(gstData.baseAmt, false, 2)]
    ];
    if (gstData.taxType === "intra") {
      rows.push(["CGST", (gstData.pct / 2) + "%", fmtINR(gstData.halfTax, false, 2)]);
      rows.push(["SGST", (gstData.pct / 2) + "%", fmtINR(gstData.halfTax, false, 2)]);
    } else {
      rows.push(["IGST", gstData.pct + "%", fmtINR(gstData.gstAmt, false, 2)]);
    }
    rows.push(["Grand Total", gstData.direction === "add" ? "Excl. GST Added" : "Incl. GST Split", fmtINR(gstData.finalAmt, false, 2)]);

    return {
      calcId: "gst",
      theme: "blue",
      badgeText: "INDIAN GST BILLING",
      title: "GST Tax Breakdown",
      subtitle: (gstData.direction === "add" ? "Add GST (+)" : "Remove GST (-)") + " @ " + gstData.pct + "% · " + (gstData.taxType === "intra" ? "CGST + SGST" : "IGST"),
      dateText: todayKey(),
      heroLabel: "Grand Total Payable",
      heroValue: fmtINR(gstData.finalAmt, false, 2),
      heroSubValue: "GST: " + fmtINR(gstData.gstAmt, false, 2),
      donut: {
        title: "Net Value vs GST Tax",
        centerSub: "Net Price",
        leftLabel: "Net Amount",
        leftValue: fmtINR(gstData.baseAmt, false, 2),
        leftPct: basePct,
        leftColor: "#2563EB",
        rightLabel: "Total GST",
        rightValue: fmtINR(gstData.gstAmt, false, 2),
        rightColor: "#9333EA"
      },
      cards: cards,
      scheduleTitle: "Tax Breakdown Table",
      scheduleHeaders: ["Component", "Rate / Info", "Amount"],
      scheduleRows: rows,
      historyItem: historyItem
    };
  }

  /* -------------------- Compute + Render Each Output Box -------------------- */

  function runSipCalculation(root, showResultSheet) {
    var box = root.querySelector("#fcSipResultBox");
    if (!box) return;
    var mEl = root.querySelector("#fcSipMonthly");
    var lEl = root.querySelector("#fcSipLump");
    var rEl = root.querySelector("#fcSipRate");
    var yEl = root.querySelector("#fcSipYears");
    var suEl = root.querySelector("#fcSipStepUp");
    var infEl = root.querySelector("#fcSipInfl");

    var params = {
      mode: state.sipMode,
      monthly: mEl ? Number(mEl.value || 0) : 0,
      lumpsum: lEl ? Number(lEl.value || 0) : 0,
      rate: rEl ? Number(rEl.value || 0) : 12,
      years: yEl ? Number(yEl.value || 10) : 10,
      stepUp: suEl ? Number(suEl.value || 0) : 0,
      inflation: infEl ? Number(infEl.value || 0) : 0,
      adjustInflation: infEl && Number(infEl.value || 0) > 0
    };

    var res = computeSip(params);
    var invPct = res.total > 0 ? (res.invested / res.total) * 100 : 100;

    var rowsHtml = res.schedule.map(function(row) {
      return (
        '<tr class="border-t border-[var(--oneora-border)]">' +
          '<td class="py-2 pr-2 font-extrabold">Yr ' + row.year + "</td>" +
          '<td class="py-2 px-2 text-right tabular-nums">' + esc(fmtINR(row.invested)) + "</td>" +
          '<td class="py-2 px-2 text-right tabular-nums text-[#115E42] dark:text-[#6EE7B7]">' + esc(fmtINR(row.gain)) + "</td>" +
          '<td class="py-2 pl-2 text-right font-extrabold tabular-nums">' + esc(fmtINR(row.value)) + "</td>" +
        "</tr>"
      );
    }).join("");

    box.innerHTML =
      '<div class="pastel-stage3-card p-5 space-y-4 animate-fade-in">' +
        '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">' +
          '<div class="rounded-[20px] p-3.5 bg-[#FFE7C2]/70 dark:bg-[#3D2E1D]">' +
            '<p class="text-[11px] font-extrabold text-[#7C3E00] dark:text-[#FDE68A]">Total Invested · মোট বিনিয়োগ</p>' +
            '<p class="text-lg font-extrabold tabular-nums mt-0.5 text-[#2B2236] dark:text-[#F5EEFF]">' + esc(fmtINR(res.invested)) + "</p>" +
          "</div>" +
          '<div class="rounded-[20px] p-3.5 bg-[#CFF3E2]/70 dark:bg-[#1B362E]">' +
            '<p class="text-[11px] font-extrabold text-[#115E42] dark:text-[#A7F3D0]">Est. Returns · আনুমানিক লাভ</p>' +
            '<p class="text-lg font-extrabold tabular-nums mt-0.5 text-[#0F5132] dark:text-[#6EE7B7]">' + esc(fmtINR(res.gain)) + "</p>" +
          "</div>" +
          '<div class="rounded-[20px] p-3.5 bg-[#E4D9FF]/80 dark:bg-[#2D2347]">' +
            '<p class="text-[11px] font-extrabold text-[#3E26A0] dark:text-[#D5C7FF]">Total Value · মোট সম্পদ</p>' +
            '<p class="text-lg font-extrabold tabular-nums mt-0.5 text-[#2B2236] dark:text-[#F5EEFF]">' + esc(fmtINR(res.total)) + "</p>" +
          "</div>" +
        "</div>" +
        (params.adjustInflation
          ? '<p class="text-xs font-extrabold text-[#804800] dark:text-[#FCD34D] bg-[#FFE7C2]/50 dark:bg-[#3D2E1D]/60 px-3.5 py-2 rounded-[16px]">Inflation-Adjusted Real Value (' + params.inflation + "%): " + esc(fmtINR(res.realValue)) + "</p>"
          : "") +
        renderSplitBar("Invested", invPct, "#5B3FD0", "Wealth Gain", 100 - invPct, "#15803D") +
        '<details class="pastel-inset-tile p-3.5">' +
          '<summary class="text-xs font-extrabold cursor-pointer select-none min-h-[36px] flex items-center justify-between">Year-by-Year Growth Schedule (' + res.years + " yrs)<span>▾</span></summary>" +
          '<div class="overflow-x-auto mt-2.5">' +
            '<table class="w-full text-[11px] font-semibold">' +
              '<thead><tr class="text-[#5C506B] dark:text-[#C5B9DA]">' +
                '<th class="text-left pb-1.5">Year</th><th class="text-right pb-1.5">Invested</th><th class="text-right pb-1.5">Gain</th><th class="text-right pb-1.5">Total</th>' +
              "</tr></thead>" +
              "<tbody>" + rowsHtml + "</tbody>" +
            "</table>" +
          "</div>" +
        "</details>" +
        renderResultActionsHtml("fcSip") +
      "</div>";

    var summaryLines = [
      (params.mode === "lumpsum" ? "Lumpsum" : "SIP + Lumpsum") + " Wealth Estimate (" + res.years + " Years @ " + params.rate + "% p.a.)",
      "Monthly SIP: " + fmtINR(params.monthly) + (params.stepUp > 0 ? " (Step-Up " + params.stepUp + "%/yr)" : ""),
      "Lumpsum: " + fmtINR(params.lumpsum),
      "Total Invested: " + fmtINR(res.invested),
      "Estimated Returns: " + fmtINR(res.gain),
      "Final Corpus Value: " + fmtINR(res.total)
    ];
    if (params.adjustInflation) summaryLines.push("Inflation-Adjusted (" + params.inflation + "%): " + fmtINR(res.realValue));

    var historyItem = {
      calcId: params.mode === "lumpsum" ? "lumpsum" : "sip",
      title: params.mode === "lumpsum" ? "Lumpsum Plan" : "SIP + Lumpsum Plan",
      headline: "Total Value: " + fmtINR(res.total) + " (Gain: " + fmtINR(res.gain) + ")",
      copyText: summaryLines.join("\n"),
      pdfLines: summaryLines
    };
    var report = buildSipReport(params, res, historyItem);
    var ctx = {
      onRecalculate: function() {
        var inp = root.querySelector("#fcSipMonthly") || root.querySelector("#fcSipLump");
        if (inp) inp.focus();
      }
    };
    historyItem.report = report;
    historyItem.ctx = ctx;

    bindResultActions(root, "fcSip", historyItem);
    if (showResultSheet) openCalcResultSheet(report, ctx);
  }

  function runGoldCalculation(root, showResultSheet) {
    var box = root.querySelector("#fcGoldResultBox");
    if (!box) return;
    var purity = (root.querySelector("#fcGoldPurity") || {}).value || "22K";
    var rateBasis = (root.querySelector("#fcGoldRateBasis") || {}).value || "10g";
    var rate = Number((root.querySelector("#fcGoldRate") || {}).value || 0);
    var grams = Number((root.querySelector("#fcGoldGrams") || {}).value || 0);
    var vori = Number((root.querySelector("#fcGoldVori") || {}).value || 0);
    var ana = Number((root.querySelector("#fcGoldAna") || {}).value || 0);
    var roti = Number((root.querySelector("#fcGoldRoti") || {}).value || 0);
    var makingMode = (root.querySelector("#fcGoldMakingMode") || {}).value || "pct";
    var making = Number((root.querySelector("#fcGoldMakingVal") || {}).value || 0);
    var gstPct = Number((root.querySelector("#fcGoldGst") || {}).value || 3);
    var exchangeAmt = Number((root.querySelector("#fcGoldExchange") || {}).value || 0);

    if (rate > 0) {
      var st = loadStore();
      st.prefs.goldRate22k10g = rateBasis === "10g" ? rate : Math.round(rate * 10);
      saveStore(st);
    }

    var params = {
      rate: rate,
      rateBasis: rateBasis,
      unit: state.goldUnit,
      grams: grams,
      vori: vori,
      ana: ana,
      roti: roti,
      makingMode: makingMode,
      making: making,
      gstPct: gstPct,
      exchangeAmt: exchangeAmt
    };
    var res = computeGold(params);

    box.innerHTML =
      '<div class="pastel-stage3-card p-5 space-y-4 animate-fade-in">' +
        '<div class="rounded-[22px] p-4 bg-[#FFE7C2]/80 dark:bg-[#3D2E1D] flex flex-wrap items-center justify-between gap-2">' +
          '<div>' +
            '<p class="text-[11px] font-extrabold text-[#7C3E00] dark:text-[#FDE68A]">Final Payable · মোট দেয় টাকা (' + esc(purity) + ")</p>" +
            '<p class="text-2xl font-extrabold tabular-nums text-[#2B2236] dark:text-[#F5EEFF]">' + esc(fmtINR(res.netPayable)) + "</p>" +
          "</div>" +
          '<div class="text-right">' +
            '<p class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">Net Weight: ' + res.grams + " g</p>" +
            '<p class="text-xs font-extrabold text-[#804800] dark:text-[#FCD34D] tabular-nums">Effective: ' + esc(fmtINR(res.effectivePerGram)) + " / g</p>" +
          "</div>" +
        "</div>" +

        '<div class="pastel-inset-tile p-4 space-y-2 text-xs font-semibold">' +
          '<div class="flex justify-between"><span>Base Gold Value (' + res.grams + "g × " + esc(fmtINR(res.ratePerGram)) + '/g)</span><strong class="tabular-nums">' + esc(fmtINR(res.baseGold)) + "</strong></div>" +
          '<div class="flex justify-between"><span>Making Charges · মজুরি</span><strong class="tabular-nums">' + esc(fmtINR(res.makingAmt)) + "</strong></div>" +
          '<div class="flex justify-between"><span>GST (' + gstPct + '%)</span><strong class="tabular-nums">' + esc(fmtINR(res.gstAmt)) + "</strong></div>" +
          (res.exchangeDed > 0
            ? '<div class="flex justify-between text-[#115E42] dark:text-[#6EE7B7]"><span>Old Gold Exchange Deduction</span><strong class="tabular-nums">-' + esc(fmtINR(res.exchangeDed)) + "</strong></div>"
            : "") +
          '<div class="flex justify-between pt-2 border-t border-[var(--oneora-border)] text-sm font-extrabold"><span>Net Payable · মোট</span><span class="tabular-nums">' + esc(fmtINR(res.netPayable)) + "</span></div>" +
        "</div>" +
        renderResultActionsHtml("fcGold") +
      "</div>";

    var lines = [
      "Gold Jewellery Price Estimate (" + purity + ")",
      "Weight: " + res.grams + " grams | Rate: " + fmtINR(res.ratePerGram) + "/g",
      "Base Gold Value: " + fmtINR(res.baseGold),
      "Making Charges: " + fmtINR(res.makingAmt),
      "GST (" + gstPct + "%): " + fmtINR(res.gstAmt),
      res.exchangeDed > 0 ? "Old Gold Deduction: -" + fmtINR(res.exchangeDed) : "Gross Total: " + fmtINR(res.grandTotal),
      "Net Payable: " + fmtINR(res.netPayable) + " (Effective " + fmtINR(res.effectivePerGram) + "/g)"
    ];

    var historyItem = {
      calcId: "gold",
      title: "Gold Price Estimate",
      headline: "Payable: " + fmtINR(res.netPayable) + " (" + res.grams + " g · " + purity + ")",
      copyText: lines.join("\n"),
      pdfLines: lines
    };
    var report = buildGoldReport(params, res, purity, historyItem);
    var ctx = {
      onRecalculate: function() {
        var inp = root.querySelector("#fcGoldRate") || root.querySelector("#fcGoldGrams");
        if (inp) inp.focus();
      }
    };
    historyItem.report = report;
    historyItem.ctx = ctx;

    bindResultActions(root, "fcGold", historyItem);
    if (showResultSheet) openCalcResultSheet(report, ctx);
  }

  function runEmiCalculation(root, showResultSheet) {
    var box = root.querySelector("#fcEmiResultBox");
    if (!box) return;
    var principal = Number((root.querySelector("#fcEmiAmt") || {}).value || 0);
    var rate = Number((root.querySelector("#fcEmiRate") || {}).value || 0);
    var tenure = Number((root.querySelector("#fcEmiTenure") || {}).value || 1);
    var extraMonthly = Number((root.querySelector("#fcEmiPrepay") || {}).value || 0);

    var params = {
      principal: principal,
      rate: rate,
      tenure: tenure,
      tenureUnit: state.emiTenureUnit,
      extraMonthly: extraMonthly
    };
    var res = computeEmi(params);

    var pPct = res.totalPayment > 0 ? (res.principal / res.totalPayment) * 100 : 100;
    var rowsHtml = res.yearly.map(function(row) {
      return (
        '<tr class="border-t border-[var(--oneora-border)]">' +
          '<td class="py-2 pr-2 font-extrabold">Yr ' + row.year + "</td>" +
          '<td class="py-2 px-2 text-right tabular-nums">' + esc(fmtINR(row.principalPaid)) + "</td>" +
          '<td class="py-2 px-2 text-right tabular-nums text-[#8E1B3B] dark:text-[#FDA4AF]">' + esc(fmtINR(row.interestPaid)) + "</td>" +
          '<td class="py-2 pl-2 text-right font-extrabold tabular-nums">' + esc(fmtINR(row.balanceLeft)) + "</td>" +
        "</tr>"
      );
    }).join("");

    box.innerHTML =
      '<div class="pastel-stage3-card p-5 space-y-4 animate-fade-in">' +
        '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">' +
          '<div class="rounded-[20px] p-3.5 bg-[#E4D9FF]/80 dark:bg-[#2D2347]">' +
            '<p class="text-[11px] font-extrabold text-[#3E26A0] dark:text-[#D5C7FF]">Monthly EMI · মাসিক কিস্তি</p>' +
            '<p class="text-lg sm:text-xl font-extrabold tabular-nums mt-0.5 text-[#2B2236] dark:text-[#F5EEFF]">' + esc(fmtINR(res.emi)) + "</p>" +
          "</div>" +
          '<div class="rounded-[20px] p-3.5 bg-[#FFD6D6]/75 dark:bg-[#3D212B]">' +
            '<p class="text-[11px] font-extrabold text-[#8E1B3B] dark:text-[#FDA4AF]">Total Interest · মোট সুদ</p>' +
            '<p class="text-lg font-extrabold tabular-nums mt-0.5 text-[#881337] dark:text-[#FCA5A5]">' + esc(fmtINR(res.totalInterest)) + "</p>" +
          "</div>" +
          '<div class="rounded-[20px] p-3.5 bg-[#FFE7C2]/75 dark:bg-[#3D2E1D]">' +
            '<p class="text-[11px] font-extrabold text-[#7C3E00] dark:text-[#FDE68A]">Total Payment · মোট পরিশোধ</p>' +
            '<p class="text-lg font-extrabold tabular-nums mt-0.5 text-[#2B2236] dark:text-[#F5EEFF]">' + esc(fmtINR(res.totalPayment)) + "</p>" +
          "</div>" +
        "</div>" +
        (res.interestSaved > 0
          ? '<p class="text-xs font-extrabold text-[#115E42] dark:text-[#A7F3D0] bg-[#CFF3E2]/70 dark:bg-[#1B362E] px-3.5 py-2.5 rounded-[16px]">Prepayment saves ' + esc(fmtINR(res.interestSaved)) + " in interest &amp; finishes " + res.monthsSaved + " month(s) early!</p>"
          : "") +
        renderSplitBar("Principal", pPct, "#5B3FD0", "Interest", 100 - pPct, "#BE123C") +
        '<details class="pastel-inset-tile p-3.5">' +
          '<summary class="text-xs font-extrabold cursor-pointer select-none min-h-[36px] flex items-center justify-between">Yearly Amortization Schedule (' + res.yearly.length + " yrs)<span>▾</span></summary>" +
          '<div class="overflow-x-auto mt-2.5">' +
            '<table class="w-full text-[11px] font-semibold">' +
              '<thead><tr class="text-[#5C506B] dark:text-[#C5B9DA]">' +
                '<th class="text-left pb-1.5">Year</th><th class="text-right pb-1.5">Principal</th><th class="text-right pb-1.5">Interest</th><th class="text-right pb-1.5">Balance</th>' +
              "</tr></thead>" +
              "<tbody>" + rowsHtml + "</tbody>" +
            "</table>" +
          "</div>" +
        "</details>" +
        renderResultActionsHtml("fcEmi") +
      "</div>";

    var lines = [
      "Loan EMI Calculation (" + fmtINR(res.principal) + " @ " + rate + "% for " + res.months + " months)",
      "Monthly EMI: " + fmtINR(res.emi),
      "Total Interest Payable: " + fmtINR(res.totalInterest),
      "Total Payment (Principal + Interest): " + fmtINR(res.totalPayment)
    ];
    if (res.interestSaved > 0) lines.push("Prepayment Savings: " + fmtINR(res.interestSaved) + " (" + res.monthsSaved + " months saved)");

    var historyItem = {
      calcId: "emi",
      title: "Loan & EMI Breakdown",
      headline: "Monthly EMI: " + fmtINR(res.emi) + " | Total: " + fmtINR(res.totalPayment),
      copyText: lines.join("\n"),
      pdfLines: lines
    };
    var report = buildEmiReport(params, res, historyItem);
    var ctx = {
      onRecalculate: function() {
        var inp = root.querySelector("#fcEmiAmt");
        if (inp) inp.focus();
      },
      onSelectTenure: function(chosen) {
        var tEl = root.querySelector("#fcEmiTenure");
        if (tEl) tEl.value = String(chosen.tenureVal);
        runEmiCalculation(root, true);
      }
    };
    historyItem.report = report;
    historyItem.ctx = ctx;

    bindResultActions(root, "fcEmi", historyItem);
    if (showResultSheet) openCalcResultSheet(report, ctx);
  }

  function runGstCalculation(root, showResultSheet) {
    var box = root.querySelector("#fcGstResultBox");
    if (!box) return;

    if (state.gstSubMode === "gst") {
      var unitAmt = Math.max(0, Number((root.querySelector("#fcGstAmt") || {}).value || 0));
      var pct = Math.max(0, Number((root.querySelector("#fcGstPct") || {}).value || 0));
      var qty = Math.max(1, Number((root.querySelector("#fcGstQty") || {}).value || 1));
      var rawTotal = unitAmt * qty;

      var baseAmt = 0;
      var gstAmt = 0;
      var finalAmt = 0;
      if (state.gstDirection === "add") {
        baseAmt = rawTotal;
        gstAmt = rawTotal * pct / 100;
        finalAmt = baseAmt + gstAmt;
      } else {
        finalAmt = rawTotal;
        baseAmt = rawTotal / (1 + pct / 100);
        gstAmt = finalAmt - baseAmt;
      }

      var halfTax = gstAmt / 2;
      box.innerHTML =
        '<div class="pastel-stage3-card p-5 space-y-4 animate-fade-in">' +
          '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">' +
            '<div class="rounded-[20px] p-3.5 bg-[#FFE7C2]/70 dark:bg-[#3D2E1D]">' +
              '<p class="text-[11px] font-extrabold text-[#7C3E00] dark:text-[#FDE68A]">Base Amount · আসল মূল্য</p>' +
              '<p class="text-lg font-extrabold tabular-nums mt-0.5">' + esc(fmtINR(baseAmt, false, 2)) + "</p>" +
            "</div>" +
            '<div class="rounded-[20px] p-3.5 bg-[#E4D9FF]/80 dark:bg-[#2D2347]">' +
              '<p class="text-[11px] font-extrabold text-[#3E26A0] dark:text-[#D5C7FF]">Total GST (' + pct + "%)</p>" +
              '<p class="text-lg font-extrabold tabular-nums mt-0.5">' + esc(fmtINR(gstAmt, false, 2)) + "</p>" +
            "</div>" +
            '<div class="rounded-[20px] p-3.5 bg-[#CFF3E2]/75 dark:bg-[#1B362E]">' +
              '<p class="text-[11px] font-extrabold text-[#115E42] dark:text-[#A7F3D0]">Grand Total · মোট</p>' +
              '<p class="text-lg font-extrabold tabular-nums mt-0.5 text-[#0F5132] dark:text-[#6EE7B7]">' + esc(fmtINR(finalAmt, false, 2)) + "</p>" +
            "</div>" +
          "</div>" +
          '<div class="pastel-inset-tile p-4 space-y-1.5 text-xs font-semibold">' +
            (state.gstTaxType === "intra"
              ? '<div class="flex justify-between"><span>CGST (' + (pct / 2) + '%)</span><strong class="tabular-nums">' + esc(fmtINR(halfTax, false, 2)) + "</strong></div>" +
                '<div class="flex justify-between"><span>SGST (' + (pct / 2) + '%)</span><strong class="tabular-nums">' + esc(fmtINR(halfTax, false, 2)) + "</strong></div>"
              : '<div class="flex justify-between"><span>IGST (' + pct + '%)</span><strong class="tabular-nums">' + esc(fmtINR(gstAmt, false, 2)) + "</strong></div>") +
          "</div>" +
          renderResultActionsHtml("fcGst") +
        "</div>";

      var lines = [
        "GST Calculation (" + (state.gstDirection === "add" ? "Add GST" : "Remove GST") + " @ " + pct + "% × Qty " + qty + ")",
        "Base Amount: " + fmtINR(baseAmt, false, 2),
        state.gstTaxType === "intra"
          ? "CGST (" + (pct / 2) + "%): " + fmtINR(halfTax, false, 2) + " | SGST (" + (pct / 2) + "%): " + fmtINR(halfTax, false, 2)
          : "IGST (" + pct + "%): " + fmtINR(gstAmt, false, 2),
        "Total GST: " + fmtINR(gstAmt, false, 2),
        "Grand Total: " + fmtINR(finalAmt, false, 2)
      ];

      var historyItem = {
        calcId: "gst",
        title: "GST Calculation",
        headline: "Grand Total: " + fmtINR(finalAmt, false, 2) + " (GST: " + fmtINR(gstAmt, false, 2) + ")",
        copyText: lines.join("\n"),
        pdfLines: lines
      };
      var report = buildGstReport({
        baseAmt: baseAmt,
        gstAmt: gstAmt,
        finalAmt: finalAmt,
        halfTax: halfTax,
        pct: pct,
        qty: qty,
        direction: state.gstDirection,
        taxType: state.gstTaxType
      }, historyItem);
      var ctx = {
        onRecalculate: function() {
          var inp = root.querySelector("#fcGstAmt");
          if (inp) inp.focus();
        }
      };
      historyItem.report = report;
      historyItem.ctx = ctx;

      bindResultActions(root, "fcGst", historyItem);
      if (showResultSheet) openCalcResultSheet(report, ctx);
      return;
    }

    // Discount Mode
    var mrp = Math.max(0, Number((root.querySelector("#fcDiscMrp") || {}).value || 0));
    var d1 = Math.max(0, Math.min(100, Number((root.querySelector("#fcDiscPct1") || {}).value || 0)));
    var d2 = Math.max(0, Math.min(100, Number((root.querySelector("#fcDiscPct2") || {}).value || 0)));
    var tax = Math.max(0, Number((root.querySelector("#fcDiscTax") || {}).value || 0));

    var afterD1 = mrp * (1 - d1 / 100);
    var afterD2 = afterD1 * (1 - d2 / 100);
    var totalSave = mrp - afterD2;
    var effPct = mrp > 0 ? (totalSave / mrp) * 100 : 0;
    var taxAmt = afterD2 * tax / 100;
    var finalPrice = afterD2 + taxAmt;

    box.innerHTML =
      '<div class="pastel-stage3-card p-5 space-y-4 animate-fade-in">' +
        '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">' +
          '<div class="rounded-[20px] p-3.5 bg-[#CFF3E2]/75 dark:bg-[#1B362E]">' +
            '<p class="text-[11px] font-extrabold text-[#115E42] dark:text-[#A7F3D0]">Final Price · চূড়ান্ত দাম</p>' +
            '<p class="text-lg font-extrabold tabular-nums mt-0.5 text-[#0F5132] dark:text-[#6EE7B7]">' + esc(fmtINR(finalPrice, false, 2)) + "</p>" +
          "</div>" +
          '<div class="rounded-[20px] p-3.5 bg-[#FFE7C2]/75 dark:bg-[#3D2E1D]">' +
            '<p class="text-[11px] font-extrabold text-[#7C3E00] dark:text-[#FDE68A]">You Save · মোট সাশ্রয়</p>' +
            '<p class="text-lg font-extrabold tabular-nums mt-0.5">' + esc(fmtINR(totalSave, false, 2)) + "</p>" +
          "</div>" +
          '<div class="rounded-[20px] p-3.5 bg-[#E4D9FF]/80 dark:bg-[#2D2347]">' +
            '<p class="text-[11px] font-extrabold text-[#3E26A0] dark:text-[#D5C7FF]">Effective Discount</p>' +
            '<p class="text-lg font-extrabold tabular-nums mt-0.5">' + effPct.toFixed(2) + "% OFF</p>" +
          "</div>" +
        "</div>" +
        (tax > 0 ? '<p class="text-xs font-bold text-[#5C506B] dark:text-[#C5B9DA]">Includes GST (' + tax + "%): " + esc(fmtINR(taxAmt, false, 2)) + "</p>" : "") +
        renderResultActionsHtml("fcDisc") +
      "</div>";

    var dLines = [
      "Discount Calculation (MRP " + fmtINR(mrp, false, 2) + ")",
      "Discount: " + d1 + "%" + (d2 > 0 ? " + Extra " + d2 + "% (Effective " + effPct.toFixed(2) + "%)" : ""),
      "Total Savings: " + fmtINR(totalSave, false, 2),
      tax > 0 ? "GST (" + tax + "%): " + fmtINR(taxAmt, false, 2) : "GST: Rs. 0",
      "Final Payable Price: " + fmtINR(finalPrice, false, 2)
    ];

    bindResultActions(root, "fcDisc", {
      calcId: "discount",
      title: "Discount Breakdown",
      headline: "Final Price: " + fmtINR(finalPrice, false, 2) + " (Saved " + fmtINR(totalSave, false, 2) + ")",
      copyText: dLines.join("\n"),
      pdfLines: dLines
    });
  }

  function runTradingCalculation(root) {
    var box = root.querySelector("#fcTradingResultBox");
    if (!box) return;

    if (state.tradingSubMode === "brokerage") {
      var seg = (root.querySelector("#fcTrSegment") || {}).value || "options_nse";
      var buy = Number((root.querySelector("#fcTrBuy") || {}).value || 0);
      var sell = Number((root.querySelector("#fcTrSell") || {}).value || 0);
      var qty = Math.max(1, Number((root.querySelector("#fcTrQty") || {}).value || 1));
      var flatBrokerage = Math.max(0, Number((root.querySelector("#fcTrBrok") || {}).value || 20));

      var st = loadStore();
      st.prefs.brokerageFlat = flatBrokerage;
      saveStore(st);

      var res = computeBrokerage({ segment: seg, buy: buy, sell: sell, qty: qty, flatBrokerage: flatBrokerage });
      var isProfit = res.netPnl >= 0;

      box.innerHTML =
        '<div class="pastel-stage3-card p-5 space-y-4 animate-fade-in">' +
          '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">' +
            '<div class="rounded-[20px] p-3.5 ' + (isProfit ? "bg-[#CFF3E2]/80 dark:bg-[#1B362E]" : "bg-[#FFD6D6]/80 dark:bg-[#3D212B]") + '">' +
              '<p class="text-[11px] font-extrabold ' + (isProfit ? "text-[#115E42] dark:text-[#A7F3D0]" : "text-[#8E1B3B] dark:text-[#FDA4AF]") + '">Net P&amp;L · নেট লাভ/ক্ষতি</p>' +
              '<p class="text-lg sm:text-xl font-extrabold tabular-nums mt-0.5">' + esc(fmtINR(res.netPnl, true, 2)) + "</p>" +
            "</div>" +
            '<div class="rounded-[20px] p-3.5 bg-[#FFE7C2]/75 dark:bg-[#3D2E1D]">' +
              '<p class="text-[11px] font-extrabold text-[#7C3E00] dark:text-[#FDE68A]">Total Charges · মোট চার্জ</p>' +
              '<p class="text-lg font-extrabold tabular-nums mt-0.5">' + esc(fmtINR(res.totalCharges, false, 2)) + "</p>" +
            "</div>" +
            '<div class="rounded-[20px] p-3.5 bg-[#E4D9FF]/80 dark:bg-[#2D2347]">' +
              '<p class="text-[11px] font-extrabold text-[#3E26A0] dark:text-[#D5C7FF]">Breakeven Points</p>' +
              '<p class="text-lg font-extrabold tabular-nums mt-0.5">+' + res.breakevenPts.toFixed(2) + " pts</p>" +
            "</div>" +
          "</div>" +

          '<div class="pastel-inset-tile p-4 space-y-1.5 text-xs font-semibold">' +
            '<div class="flex justify-between"><span>Turnover</span><strong class="tabular-nums">' + esc(fmtINR(res.turnover, false, 2)) + "</strong></div>" +
            '<div class="flex justify-between"><span>Gross P&amp;L</span><strong class="tabular-nums">' + esc(fmtINR(res.grossPnl, true, 2)) + "</strong></div>" +
            '<div class="flex justify-between"><span>Brokerage</span><strong class="tabular-nums">' + esc(fmtINR(res.brokerage, false, 2)) + "</strong></div>" +
            '<div class="flex justify-between"><span>STT (Securities Transaction Tax)</span><strong class="tabular-nums">' + esc(fmtINR(res.stt, false, 2)) + "</strong></div>" +
            '<div class="flex justify-between"><span>Exchange Txn + SEBI Fee</span><strong class="tabular-nums">' + esc(fmtINR(res.exchangeTxn + res.sebiFee, false, 2)) + "</strong></div>" +
            '<div class="flex justify-between"><span>Stamp Duty</span><strong class="tabular-nums">' + esc(fmtINR(res.stampDuty, false, 2)) + "</strong></div>" +
            '<div class="flex justify-between"><span>GST (18% on Brokerage &amp; Txn)</span><strong class="tabular-nums">' + esc(fmtINR(res.gst, false, 2)) + "</strong></div>" +
          "</div>" +
          renderResultActionsHtml("fcBrok") +
        "</div>";

      var lines = [
        "Option / Trading Brokerage Report (" + seg.toUpperCase() + ")",
        "Buy: " + fmtINR(buy, false, 2) + " | Sell: " + fmtINR(sell, false, 2) + " | Qty: " + qty,
        "Gross P&L: " + fmtINR(res.grossPnl, true, 2),
        "Total Charges: " + fmtINR(res.totalCharges, false, 2) + " (Brok " + fmtINR(res.brokerage, false, 2) + ", STT " + fmtINR(res.stt, false, 2) + ", GST " + fmtINR(res.gst, false, 2) + ")",
        "Breakeven Points: +" + res.breakevenPts.toFixed(2) + " pts",
        "Net P&L: " + fmtINR(res.netPnl, true, 2)
      ];

      bindResultActions(root, "fcBrok", {
        calcId: "brokerage",
        title: "Brokerage & Net P&L",
        headline: "Net P&L: " + fmtINR(res.netPnl, true, 2) + " (Charges: " + fmtINR(res.totalCharges, false, 2) + ")",
        copyText: lines.join("\n"),
        pdfLines: lines
      });
      return;
    }

    // Risk-Reward & Position Sizing
    var capital = Math.max(0, Number((root.querySelector("#fcRrCap") || {}).value || 0));
    var riskPct = Math.max(0.1, Number((root.querySelector("#fcRrRiskPct") || {}).value || 1));
    var entry = Math.max(0, Number((root.querySelector("#fcRrEntry") || {}).value || 0));
    var sl = Math.max(0, Number((root.querySelector("#fcRrSl") || {}).value || 0));
    var target = Math.max(0, Number((root.querySelector("#fcRrTarget") || {}).value || 0));
    var lotSize = Math.max(1, Math.round(Number((root.querySelector("#fcRrLot") || {}).value || 1)));

    var riskPerUnit = Math.abs(entry - sl);
    var rewardPerUnit = Math.abs(target - entry);
    var rrRatio = riskPerUnit > 0 ? rewardPerUnit / riskPerUnit : 0;
    var maxRiskAmt = capital * riskPct / 100;
    var rawQty = riskPerUnit > 0 ? Math.floor(maxRiskAmt / riskPerUnit) : 0;
    var safeLots = lotSize > 1 ? Math.floor(rawQty / lotSize) : rawQty;
    var safeQty = lotSize > 1 ? safeLots * lotSize : rawQty;
    var actualRisk = safeQty * riskPerUnit;
    var expectedProfit = safeQty * rewardPerUnit;
    var minWinRate = rrRatio > 0 ? (100 / (1 + rrRatio)) : 100;

    box.innerHTML =
      '<div class="pastel-stage3-card p-5 space-y-4 animate-fade-in">' +
        '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">' +
          '<div class="rounded-[20px] p-3.5 bg-[#E4D9FF]/80 dark:bg-[#2D2347]">' +
            '<p class="text-[11px] font-extrabold text-[#3E26A0] dark:text-[#D5C7FF]">Risk : Reward Ratio</p>' +
            '<p class="text-lg sm:text-xl font-extrabold tabular-nums mt-0.5">1 : ' + rrRatio.toFixed(2) + "</p>" +
          "</div>" +
          '<div class="rounded-[20px] p-3.5 bg-[#FFE7C2]/75 dark:bg-[#3D2E1D]">' +
            '<p class="text-[11px] font-extrabold text-[#7C3E00] dark:text-[#FDE68A]">Safe Position Size</p>' +
            '<p class="text-lg font-extrabold tabular-nums mt-0.5">' + (lotSize > 1 ? safeLots + " Lots (" + safeQty + " qty)" : safeQty + " Qty") + "</p>" +
          "</div>" +
          '<div class="rounded-[20px] p-3.5 bg-[#CFF3E2]/75 dark:bg-[#1B362E]">' +
            '<p class="text-[11px] font-extrabold text-[#115E42] dark:text-[#A7F3D0]">Target Profit · লাভ</p>' +
            '<p class="text-lg font-extrabold tabular-nums mt-0.5 text-[#0F5132] dark:text-[#6EE7B7]">+' + esc(fmtINR(expectedProfit)) + "</p>" +
          "</div>" +
        "</div>" +
        '<div class="pastel-inset-tile p-4 space-y-1.5 text-xs font-semibold">' +
          '<div class="flex justify-between"><span>Risk per Unit (Entry − SL)</span><strong class="tabular-nums">' + esc(fmtINR(riskPerUnit, false, 2)) + "</strong></div>" +
          '<div class="flex justify-between"><span>Reward per Unit (Target − Entry)</span><strong class="tabular-nums">' + esc(fmtINR(rewardPerUnit, false, 2)) + "</strong></div>" +
          '<div class="flex justify-between"><span>Actual Max Loss (' + riskPct + "% cap = " + esc(fmtINR(maxRiskAmt)) + ')</span><strong class="tabular-nums text-[#8E1B3B] dark:text-[#FDA4AF]">-' + esc(fmtINR(actualRisk)) + "</strong></div>" +
          '<div class="flex justify-between"><span>Win-Rate Needed to Break Even</span><strong class="tabular-nums">' + minWinRate.toFixed(1) + "%</strong></div>" +
        "</div>" +
        renderResultActionsHtml("fcRr") +
      "</div>";

    var rrLines = [
      "Scalping Risk-Reward & Position Size Plan",
      "Capital: " + fmtINR(capital) + " | Max Risk: " + riskPct + "% (" + fmtINR(maxRiskAmt) + ")",
      "Entry: " + fmtINR(entry, false, 2) + " | SL: " + fmtINR(sl, false, 2) + " | Target: " + fmtINR(target, false, 2),
      "Risk : Reward Ratio: 1 : " + rrRatio.toFixed(2) + " (Breakeven Win-Rate: " + minWinRate.toFixed(1) + "%)",
      "Safe Size: " + (lotSize > 1 ? safeLots + " lots (" + safeQty + " qty)" : safeQty + " qty"),
      "Max Loss: -" + fmtINR(actualRisk) + " | Target Profit: +" + fmtINR(expectedProfit)
    ];

    bindResultActions(root, "fcRr", {
      calcId: "risk_reward",
      title: "Risk-Reward Trade Plan",
      headline: "R:R 1:" + rrRatio.toFixed(2) + " | Safe Size: " + safeQty + " qty",
      copyText: rrLines.join("\n"),
      pdfLines: rrLines
    });
  }

  /* -------------------- Saved History Section -------------------- */

  function renderHistoryPanel(store) {
    if (!state.showHistory) return "";
    var list = store.history || [];
    if (!list.length) {
      return (
        '<div class="pastel-stage3-card p-6 text-center space-y-1.5">' +
          '<p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">No saved calculations yet</p>' +
          '<p class="text-xs font-medium text-[#5C506B] dark:text-[#C5B9DA]">Tap <strong>Save · সেভ</strong> on any calculator result to keep it offline.</p>' +
        "</div>"
      );
    }
    return (
      '<div class="pastel-stage3-card p-4 sm:p-5 space-y-2.5">' +
        '<div class="flex items-center justify-between">' +
          '<h4 class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Saved Calculations (' + list.length + ")</h4>" +
          '<button type="button" id="fcClearHistBtn" class="px-3 py-1.5 rounded-full bg-[#FFD6D6] dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold min-h-[36px]">Clear All</button>' +
        "</div>" +
        '<div class="space-y-2">' +
          list.map(function(item) {
            return (
              '<div class="pastel-inset-tile p-3.5 flex items-center justify-between gap-2.5">' +
                '<div class="min-w-0 flex-1">' +
                  '<p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">' + esc(item.title) + " · " + esc(item.dateKey) + "</p>" +
                  '<p class="text-xs font-semibold text-[#5C506B] dark:text-[#C5B9DA] truncate">' + esc(item.headline) + "</p>" +
                "</div>" +
                '<div class="flex items-center gap-1.5 shrink-0">' +
                  '<button type="button" data-fc-hist-copy="' + esc(item.id) + '" class="px-3 py-2 rounded-full bg-white dark:bg-[#221C2E] text-[#5B3FD0] dark:text-[#CBBBFF] text-xs font-extrabold min-h-[40px]">Copy</button>' +
                  '<button type="button" data-fc-hist-del="' + esc(item.id) + '" aria-label="Delete" class="w-10 h-10 rounded-full bg-[#FFD6D6]/80 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold">✕</button>' +
                "</div>" +
              "</div>"
            );
          }).join("") +
        "</div>" +
      "</div>"
    );
  }

  var CALC_ICONS = {
    emi: '<rect width="18" height="14" x="3" y="5" rx="2"/><path d="M3 10h18"/><path d="M7 15h4"/>',
    sip: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    lumpsum: '<path d="M12 2v20"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    gold: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    gst: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M9 14l6-6"/>',
    discount: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
    brokerage: '<path d="M3 3v18h18"/><path d="M8 14v-4"/><path d="M12 17V7"/><path d="M16 15v-5"/><path d="M20 11V5"/>',
    rr: '<circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/>'
  };

  function renderFinHubHtml(store) {
    return (
      '<div class="space-y-4">' +
        '<div class="pastel-cat-header p-5 sm:p-6 flex items-center justify-between gap-3">' +
          '<div class="min-w-0">' +
            '<h2 class="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-[#2B2236] dark:text-[#F5EEFF] leading-tight">Finance Calculators</h2>' +
            '<p class="text-[13px] text-[#4B3F5C] dark:text-[#D5CBE8] mt-1">Pick a calculator to open its dedicated screen.</p>' +
          "</div>" +
          '<button type="button" id="fcToggleHistBtn" class="px-4 py-2 rounded-full bg-white/90 dark:bg-[#17131F]/80 text-[#2B2236] dark:text-[#F5EEFF] border border-black/5 dark:border-white/10 text-xs font-extrabold min-h-[44px] shrink-0">' +
            (state.showHistory ? "Hide Saved" : "Saved (" + store.history.length + ")") +
          "</button>" +
        "</div>" +
        renderHistoryPanel(store) +
        '<div class="oneora-tile-hub-grid is-wide-desktop">' +
          CALC_TABS.map(function(t) {
            return (
              '<button type="button" data-fc-tab="' + t.id + '" class="oneora-tile-hub-card">' +
                '<span class="oneora-tile-hub-icon" style="--tile-grad:' + t.grad + '">' +
                  '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + (CALC_ICONS[t.id] || CALC_ICONS.emi) + "</svg>" +
                "</span>" +
                '<div class="min-w-0 w-full">' +
                  '<div class="oneora-tile-hub-title">' + esc(t.label) + "</div>" +
                  '<div class="oneora-tile-hub-desc">' + esc(t.desc) + "</div>" +
                "</div>" +
              "</button>"
            );
          }).join("") +
        "</div>" +
      "</div>"
    );
  }

  function render(container, subCalc, opts) {
    var options = opts || {};
    var root = container || document.getElementById("oneoraFinCalcRoot");
    if (!root) return;

    var singlePanelOnly = Boolean(options.singlePanelOnly);
    if (singlePanelOnly) {
      if (activeSingleMount && activeSingleMount !== root) {
        activeSingleMount.innerHTML = "";
      }
      activeSingleMount = root;
    } else if (!container || container.id === "oneoraFinCalcRoot") {
      if (activeSingleMount && activeSingleMount !== root) {
        activeSingleMount.innerHTML = "";
      }
      activeSingleMount = null;
    }

    var resolved = subCalc;
    if (resolved === "trading") resolved = "brokerage";
    if (resolved === "hub") {
      state.activeCalc = "hub";
      state.enteredFromHub = false;
    } else if (resolved && CALC_TABS.some(function(t) { return t.id === resolved; })) {
      state.activeCalc = resolved;
      state.enteredFromHub = Boolean(options.fromHub);
    } else if (!subCalc && !singlePanelOnly && !options._preserveActive) {
      state.activeCalc = "hub";
      state.enteredFromHub = false;
    }

    if (state.activeCalc === "discount") {
      state.gstSubMode = "discount";
    } else if (state.activeCalc === "gst") {
      state.gstSubMode = "gst";
    } else if (state.activeCalc === "sip") {
      state.sipMode = "sip";
    } else if (state.activeCalc === "lumpsum") {
      state.sipMode = "lumpsum";
    } else if (state.activeCalc === "brokerage") {
      state.tradingSubMode = "brokerage";
    } else if (state.activeCalc === "rr") {
      state.tradingSubMode = "rr";
    }

    var store = loadStore();

    if (!singlePanelOnly && state.activeCalc === "hub") {
      root.innerHTML = '<div class="space-y-4" data-pastel-cat="lifemoney">' + renderFinHubHtml(store) + "</div>";
      bindEvents(root, options);
      return;
    }

    var backHeaderHtml = "";
    if (!singlePanelOnly) {
      var tabMeta = CALC_TABS.find(function(t) { return t.id === state.activeCalc; });
      backHeaderHtml =
        '<div class="oneora-subscreen-bar">' +
          '<button type="button" data-fc-back-hub="1" class="oneora-subscreen-back">' +
            '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>' +
            '<span>All Calculators</span>' +
          "</button>" +
          '<button type="button" id="fcToggleHistBtn" class="px-3.5 py-2 rounded-full bg-[var(--oneora-surface)] border border-[var(--oneora-border)] text-xs font-extrabold min-h-[40px]">' +
            (state.showHistory ? "Hide Saved" : "Saved (" + store.history.length + ")") +
          "</button>" +
        "</div>";
    }

    var panelHtml = "";
    if (state.activeCalc === "sip") panelHtml = renderSipPanel("sip");
    else if (state.activeCalc === "lumpsum") panelHtml = renderSipPanel("lumpsum");
    else if (state.activeCalc === "gold") panelHtml = renderGoldPanel(store);
    else if (state.activeCalc === "emi") panelHtml = renderEmiPanel();
    else if (state.activeCalc === "gst") panelHtml = renderGstPanel("gst");
    else if (state.activeCalc === "discount") panelHtml = renderGstPanel("discount");
    else if (state.activeCalc === "rr") panelHtml = renderTradingPanel(store, "rr");
    else panelHtml = renderTradingPanel(store, "brokerage");

    root.innerHTML =
      '<div class="space-y-4" data-pastel-cat="lifemoney">' +
        backHeaderHtml +
        (!singlePanelOnly ? renderHistoryPanel(store) : "") +
        panelHtml +
      "</div>";

    bindEvents(root, options);

    // Auto-compute initial preview for instant delight
    if (state.activeCalc === "sip" || state.activeCalc === "lumpsum") runSipCalculation(root);
    else if (state.activeCalc === "gold") runGoldCalculation(root);
    else if (state.activeCalc === "emi") runEmiCalculation(root);
    else if (state.activeCalc === "gst" || state.activeCalc === "discount") runGstCalculation(root);
    else runTradingCalculation(root);
  }

  function bindEvents(root, options) {
    var backHubBtn = root.querySelector("[data-fc-back-hub]");
    if (backHubBtn) {
      backHubBtn.addEventListener("click", function() {
        haptic(6);
        if (global.OneoraNav && typeof global.OneoraNav.peek === "function") {
          var top = global.OneoraNav.peek();
          if (top && top.id === "sub:oneoraFinCalcTool" && global.OneoraNav.pop()) return;
        }
        render(root, "hub");
      });
    }
    root.querySelectorAll("[data-fc-tab]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var nextId = btn.getAttribute("data-fc-tab") || "emi";
        haptic(8);
        render(root, nextId, Object.assign({}, options || {}, { fromHub: true }));
      });
    });

    var histBtn = root.querySelector("#fcToggleHistBtn");
    if (histBtn) {
      histBtn.addEventListener("click", function() {
        state.showHistory = !state.showHistory;
        render(root, null, Object.assign({}, options || {}, { _skipSavedLookup: true }));
      });
    }

    var clearHistBtn = root.querySelector("#fcClearHistBtn");
    if (clearHistBtn) {
      clearHistBtn.addEventListener("click", function() {
        var st = loadStore();
        st.history = [];
        saveStore(st);
        notifyToast("History Cleared", "Saved calculations removed.", "info");
        render(root, null, Object.assign({}, options || {}, { _skipSavedLookup: true }));
      });
    }

    root.querySelectorAll("[data-fc-hist-copy]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var id = btn.getAttribute("data-fc-hist-copy");
        var found = loadStore().history.find(function(x) { return x.id === id; });
        if (found) copyPlainText(found.copyText);
      });
    });

    root.querySelectorAll("[data-fc-hist-del]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var id = btn.getAttribute("data-fc-hist-del");
        var st = loadStore();
        st.history = st.history.filter(function(x) { return x.id !== id; });
        saveStore(st);
        render(root, null, options);
      });
    });

    // SIP events
    root.querySelectorAll("[data-fc-sip-mode]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        state.sipMode = btn.getAttribute("data-fc-sip-mode") || "combined";
        render(root, null, options);
      });
    });
    var sipBtn = root.querySelector("#fcSipCalcBtn");
    if (sipBtn) sipBtn.addEventListener("click", function() { haptic(8); runSipCalculation(root, true); });

    // Gold events
    root.querySelectorAll("[data-fc-gold-unit]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        state.goldUnit = btn.getAttribute("data-fc-gold-unit") || "gram";
        render(root, null, options);
      });
    });
    var gBasis = root.querySelector("#fcGoldRateBasis");
    if (gBasis) {
      gBasis.addEventListener("change", function() {
        state.goldRateBasis = gBasis.value || "10g";
        render(root, null, options);
      });
    }
    var gMaking = root.querySelector("#fcGoldMakingMode");
    if (gMaking) {
      gMaking.addEventListener("change", function() {
        state.goldMakingMode = gMaking.value || "pct";
        render(root, null, options);
      });
    }
    var goldBtn = root.querySelector("#fcGoldCalcBtn");
    if (goldBtn) goldBtn.addEventListener("click", function() { haptic(8); runGoldCalculation(root, true); });

    // EMI events
    root.querySelectorAll("[data-fc-emi-unit]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        state.emiTenureUnit = btn.getAttribute("data-fc-emi-unit") || "years";
        render(root, null, options);
      });
    });
    root.querySelectorAll("[data-fc-emi-preset]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var amtEl = root.querySelector("#fcEmiAmt");
        if (amtEl) amtEl.value = btn.getAttribute("data-fc-emi-preset");
        runEmiCalculation(root);
      });
    });
    var emiBtn = root.querySelector("#fcEmiCalcBtn");
    if (emiBtn) emiBtn.addEventListener("click", function() { haptic(8); runEmiCalculation(root, true); });

    // GST & Discount events
    root.querySelectorAll("[data-fc-gst-sub]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        state.gstSubMode = btn.getAttribute("data-fc-gst-sub") || "gst";
        render(root, null, options);
      });
    });
    root.querySelectorAll("[data-fc-gst-dir]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        state.gstDirection = btn.getAttribute("data-fc-gst-dir") || "add";
        render(root, null, options);
      });
    });
    root.querySelectorAll("[data-fc-gst-tax]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        state.gstTaxType = btn.getAttribute("data-fc-gst-tax") || "intra";
        render(root, null, options);
      });
    });
    root.querySelectorAll("[data-fc-gst-slab]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var pctEl = root.querySelector("#fcGstPct");
        if (pctEl) pctEl.value = btn.getAttribute("data-fc-gst-slab");
        runGstCalculation(root);
      });
    });
    var gstBtn = root.querySelector("#fcGstCalcBtn");
    if (gstBtn) gstBtn.addEventListener("click", function() { haptic(8); runGstCalculation(root, true); });
    var discBtn = root.querySelector("#fcDiscCalcBtn");
    if (discBtn) discBtn.addEventListener("click", function() { haptic(8); runGstCalculation(root); });

    // Trading events (single panel switches handled via hub tiles)
    root.querySelectorAll("[data-fc-tr-sub]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        state.tradingSubMode = btn.getAttribute("data-fc-tr-sub") || "brokerage";
        render(root, null, Object.assign({}, options || {}, { _skipSavedLookup: true }));
      });
    });
    root.querySelectorAll("[data-fc-lot-preset]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var qEl = root.querySelector("#fcTrQty");
        if (qEl) qEl.value = btn.getAttribute("data-fc-lot-preset");
        runTradingCalculation(root);
      });
    });
    var trBtn = root.querySelector("#fcTrBrokCalcBtn");
    if (trBtn) trBtn.addEventListener("click", function() { haptic(8); runTradingCalculation(root); });
    var rrBtn = root.querySelector("#fcRrCalcBtn");
    if (rrBtn) rrBtn.addEventListener("click", function() { haptic(8); runTradingCalculation(root); });
  }

  function openEmiResult(params) {
    var p = params || {};
    var norm = {
      principal: Math.max(0, Number(p.principal || 500000)),
      rate: Math.max(0, Number(p.rate || 9.5)),
      tenure: Math.max(1, Number(p.tenure || 60)),
      tenureUnit: p.tenureUnit === "years" ? "years" : "months",
      extraMonthly: Math.max(0, Number(p.extraMonthly || 0))
    };
    var res = computeEmi(norm);
    var lines = [
      "Loan EMI Calculation (" + fmtINR(res.principal) + " @ " + norm.rate + "% for " + res.months + " months)",
      "Monthly EMI: " + fmtINR(res.emi),
      "Total Interest Payable: " + fmtINR(res.totalInterest),
      "Total Payment (Principal + Interest): " + fmtINR(res.totalPayment)
    ];
    var historyItem = {
      calcId: "emi",
      title: "Loan & EMI Breakdown",
      headline: "Monthly EMI: " + fmtINR(res.emi) + " | Total: " + fmtINR(res.totalPayment),
      copyText: lines.join("\n"),
      pdfLines: lines
    };
    var report = buildEmiReport(norm, res, historyItem);
    openCalcResultSheet(report, {
      onRecalculate: function() {
        var el = document.getElementById("emiPrincipal") || document.getElementById("fcEmiAmt");
        if (el) el.focus();
      },
      onSelectTenure: function(chosen) {
        var next = Object.assign({}, norm, { tenure: chosen.tenureVal, tenureUnit: chosen.tenureUnit });
        var nInput = document.getElementById("emiMonths");
        if (nInput && chosen.tenureUnit === "months") {
          nInput.value = String(chosen.tenureVal);
          nInput.dispatchEvent(new Event("input", { bubbles: true }));
        }
        openEmiResult(next);
      }
    });
  }

  function openGstResult(params) {
    var p = params || {};
    var unitAmt = Math.max(0, Number(p.amount || 0));
    var pct = Math.max(0, Number(p.pct || 18));
    var qty = Math.max(1, Number(p.qty || 1));
    var direction = p.direction === "remove" ? "remove" : "add";
    var taxType = p.taxType === "inter" ? "inter" : "intra";
    var rawTotal = unitAmt * qty;
    var baseAmt = direction === "add" ? rawTotal : rawTotal / (1 + pct / 100);
    var gstAmt = direction === "add" ? rawTotal * pct / 100 : (rawTotal - baseAmt);
    var finalAmt = direction === "add" ? baseAmt + gstAmt : rawTotal;
    var halfTax = gstAmt / 2;
    var lines = [
      "GST Calculation (" + (direction === "add" ? "Add GST" : "Remove GST") + " @ " + pct + "% × Qty " + qty + ")",
      "Base Amount: " + fmtINR(baseAmt, false, 2),
      taxType === "intra"
        ? "CGST (" + (pct / 2) + "%): " + fmtINR(halfTax, false, 2) + " | SGST (" + (pct / 2) + "%): " + fmtINR(halfTax, false, 2)
        : "IGST (" + pct + "%): " + fmtINR(gstAmt, false, 2),
      "Total GST: " + fmtINR(gstAmt, false, 2),
      "Grand Total: " + fmtINR(finalAmt, false, 2)
    ];
    var historyItem = {
      calcId: "gst",
      title: "GST Calculation",
      headline: "Grand Total: " + fmtINR(finalAmt, false, 2) + " (GST: " + fmtINR(gstAmt, false, 2) + ")",
      copyText: lines.join("\n"),
      pdfLines: lines
    };
    var report = buildGstReport({
      baseAmt: baseAmt,
      gstAmt: gstAmt,
      finalAmt: finalAmt,
      halfTax: halfTax,
      pct: pct,
      qty: qty,
      direction: direction,
      taxType: taxType
    }, historyItem);
    openCalcResultSheet(report, {
      onRecalculate: function() {
        var el = document.getElementById("gstAmountInput") || document.getElementById("fcGstAmt");
        if (el) el.focus();
      }
    });
  }

  function openLoanCompareResult(params) {
    var p = params || {};
    var normA = {
      principal: Math.max(0, Number(p.principalA != null ? p.principalA : 1000000)),
      rate: Math.max(0, Number(p.rateA != null ? p.rateA : 8.8)),
      tenure: Math.max(1, Number(p.monthsA != null ? p.monthsA : 120)),
      tenureUnit: "months",
      extraMonthly: 0
    };
    var normB = {
      principal: Math.max(0, Number(p.principalB != null ? p.principalB : 1000000)),
      rate: Math.max(0, Number(p.rateB != null ? p.rateB : 9.6)),
      tenure: Math.max(1, Number(p.monthsB != null ? p.monthsB : 120)),
      tenureUnit: "months",
      extraMonthly: 0
    };
    var resA = computeEmi(normA);
    var resB = computeEmi(normB);
    var intDiff = Math.abs(resA.totalInterest - resB.totalInterest);
    var emiDiff = Math.abs(resA.emi - resB.emi);
    var betterLabel = resA.totalPayment < resB.totalPayment ? "Loan A" : (resB.totalPayment < resA.totalPayment ? "Loan B" : "Equal Cost");
    var summaryLine = resA.totalPayment === resB.totalPayment
      ? "Both loans have the exact same total interest & cost."
      : (betterLabel + " saves " + fmtINR(intDiff) + " in total interest (EMI diff " + fmtINR(emiDiff) + "/mo).");

    var lines = [
      "Loan Comparison Report",
      "Loan A: " + fmtINR(resA.principal) + " @ " + normA.rate + "% for " + resA.months + " mo -> EMI " + fmtINR(resA.emi) + " | Interest " + fmtINR(resA.totalInterest) + " | Total " + fmtINR(resA.totalPayment),
      "Loan B: " + fmtINR(resB.principal) + " @ " + normB.rate + "% for " + resB.months + " mo -> EMI " + fmtINR(resB.emi) + " | Interest " + fmtINR(resB.totalInterest) + " | Total " + fmtINR(resB.totalPayment),
      summaryLine
    ];
    var historyItem = {
      calcId: "loancompare",
      title: "Loan Comparison",
      headline: summaryLine,
      copyText: lines.join("\n"),
      pdfLines: lines
    };
    var betterRes = resA.totalPayment <= resB.totalPayment ? resA : resB;
    var pPct = betterRes.totalPayment > 0 ? (betterRes.principal / betterRes.totalPayment) * 100 : 100;
    var report = {
      calcId: "loancompare",
      theme: "indigo",
      badgeText: "LOAN COMPARISON",
      title: "Loan A vs Loan B",
      subtitle: summaryLine,
      dateText: todayKey(),
      heroLabel: "Interest Savings (" + betterLabel + ")",
      heroValue: fmtINR(intDiff),
      heroSubValue: "Monthly EMI diff: " + fmtINR(emiDiff),
      donut: {
        title: betterLabel + " Principal vs Interest",
        centerSub: "Principal",
        leftLabel: "Principal",
        leftValue: fmtINR(betterRes.principal),
        leftPct: pPct,
        leftColor: "#5B3FD0",
        rightLabel: "Total Interest",
        rightValue: fmtINR(betterRes.totalInterest),
        rightColor: "#F59E0B"
      },
      cards: [
        { label: "Loan A EMI", value: fmtINR(resA.emi), tone: "lavender" },
        { label: "Loan B EMI", value: fmtINR(resB.emi), tone: "mint" },
        { label: "Loan A Interest", value: fmtINR(resA.totalInterest), tone: "cream" },
        { label: "Loan B Interest", value: fmtINR(resB.totalInterest), tone: "rose" },
        { label: "Loan A Total", value: fmtINR(resA.totalPayment), tone: "lavender" },
        { label: "Loan B Total", value: fmtINR(resB.totalPayment), tone: "mint" }
      ],
      noteText: summaryLine,
      scheduleTitle: "Side-by-Side Comparison",
      scheduleHeaders: ["Metric", "Loan A", "Loan B"],
      scheduleRows: [
        ["Principal", fmtINR(resA.principal), fmtINR(resB.principal)],
        ["Rate (% p.a.)", normA.rate + "%", normB.rate + "%"],
        ["Tenure", resA.months + " mo", resB.months + " mo"],
        ["Monthly EMI", fmtINR(resA.emi), fmtINR(resB.emi)],
        ["Total Interest", fmtINR(resA.totalInterest), fmtINR(resB.totalInterest)],
        ["Total Payable", fmtINR(resA.totalPayment), fmtINR(resB.totalPayment)]
      ],
      historyItem: historyItem
    };
    openCalcResultSheet(report, {
      onRecalculate: function() {
        var el = document.getElementById("loanCmpAmtA");
        if (el) el.focus();
      }
    });
  }

  var DIRECT_CALC_SCREENS = {
    emi: "calcEmiScreen",
    sip: "calcSipScreen",
    lumpsum: "calcLumpsumScreen",
    gold: "calcGoldScreen",
    gst: "calcGstScreen",
    discount: "calcDiscountScreen",
    brokerage: "calcBrokerageScreen",
    trading: "calcBrokerageScreen",
    rr: "calcRiskRewardScreen",
    loancompare: "calcLoanCompareScreen"
  };

  global.OneoraFinCalc = {
    render: render,
    openEmiResult: openEmiResult,
    openGstResult: openGstResult,
    openLoanCompareResult: openLoanCompareResult,
    showResultSheet: openCalcResultSheet,
    isSubOpen: function() {
      return state.activeCalc !== "hub" && !activeSingleMount;
    },
    backToHub: function() {
      if (activeSingleMount || state.activeCalc === "hub") return false;
      render(null, "hub");
      return true;
    },
    open: function(calcId) {
      if (calcId) state.activeCalc = calcId;
      var targetScreen = calcId && DIRECT_CALC_SCREENS[calcId];
      if (targetScreen && document.getElementById(targetScreen) && typeof global.openOneoraTool === "function") {
        global.openOneoraTool(targetScreen);
        return;
      }
      if (typeof global.openOneoraTool === "function") {
        global.openOneoraTool("oneoraFinCalcTool", { sub: state.activeCalc });
      } else {
        render(null, state.activeCalc);
      }
    }
  };
})(window);
