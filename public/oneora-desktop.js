(function (global) {
  "use strict";

  var CATEGORIES = [
    { key: "pdf", label: "PDF Studio", shortcut: "Alt+1", tint: "var(--pastel-pdf)", accent: "var(--pastel-pdf-accent)" },
    { key: "image", label: "Photo Lab", shortcut: "Alt+2", tint: "var(--pastel-image)", accent: "var(--pastel-image-accent)" },
    { key: "office", label: "Work Desk", shortcut: "Alt+3", tint: "var(--pastel-office)", accent: "var(--pastel-office-accent)" },
    { key: "lifemoney", label: "Everyday Hub", shortcut: "Alt+4", tint: "var(--pastel-lifemoney)", accent: "var(--pastel-lifemoney-accent)" },
    { key: "india", label: "Bharat Desk", shortcut: "Alt+5", tint: "var(--pastel-india)", accent: "var(--pastel-india-accent)" },
    { key: "vault", label: "Private Vault", shortcut: "Alt+6", tint: "var(--pastel-vault)", accent: "var(--pastel-vault-accent)" },
    { key: "smarttools", label: "Smart Lab", shortcut: "Alt+7", tint: "var(--pastel-smarttools)", accent: "var(--pastel-smarttools-accent)" },
    { key: "games", label: "Play Zone", shortcut: "Alt+8", tint: "var(--pastel-games)", accent: "var(--pastel-games-accent)" }
  ];

  var PHONE_ADAPT_MESSAGES = {
    pdfScanner: {
      title: "Desktop Scanner Mode",
      body: "No rear phone camera? Drag & drop photos or click Upload from Computer to auto-crop, enhance, and build multi-page PDFs locally — or use a connected webcam.",
      actionLabel: "Upload Photos",
      actionType: "scannerUpload"
    },
    oneoraMeasureTool: {
      title: "Desktop Measure Mode",
      body: "Photo Ruler, Volume Helper, and Unit Converter Pro work smoothly with mouse & keyboard on desktop. Tilt-based Height & Bubble Level need phone motion sensors.",
      actionLabel: "Open Photo Ruler",
      actionType: "openSub:photo"
    },
    oneoraSensorsTool: {
      title: "Phone Sensor Hardware Notice",
      body: "Compass, Metal Detector, and rear LED Torch require mobile hardware sensors. Sound Meter (microphone), Magnifier/Mirror (webcam), and Screen Light still work on desktop.",
      actionLabel: "Try Sound Meter",
      actionType: "openSub:sound"
    },
    oneoraCamToolsTool: {
      title: "Desktop Camera & Location Note",
      body: "Color Detector works great with any uploaded image or screenshot on desktop. GPS Map Camera & Motion Cam work with a webcam (desktop GPS is approximate via browser location).",
      actionLabel: "Open Color Detector",
      actionType: "openSub:color"
    }
  };

  var TWO_PANEL_TOOLS = [
    "pdfMerge",
    "pdfCompress",
    "pdfWatermark",
    "pdfOrganize",
    "pdfSign",
    "pdfMetadataTool",
    "pdfRepair",
    "pdfToImgTool",
    "imageCompress",
    "imgToPdf",
    "imgResize",
    "imgCropTool",
    "imgConvert",
    "ocrScanner",
    "passportMaker",
    "excelMerge",
    "zipStudioTool"
  ];

  var cmdModal = null;
  var cmdInput = null;
  var cmdList = null;
  var cmdMode = "search";
  var cmdFiltered = [];
  var cmdActiveIdx = 0;
  var deferredPwaPrompt = null;
  var dragDepth = 0;
  var dropOverlay = null;
  var activeSectionId = "homeDashboard";

  function tr(key, fallback) {
    try {
      if (global.OneoraI18n && typeof global.OneoraI18n.t === "function") {
        return global.OneoraI18n.t(key, fallback);
      }
    } catch (_) {}
    return fallback;
  }

  function esc(s) {
    return String(s != null ? s : "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toast(title, msg, type) {
    try {
      if (global.utils && typeof global.utils.showToast === "function") {
        global.utils.showToast(title, msg, type || "info");
      }
    } catch (_) {}
  }

  function isNativeAndroid() {
    return Boolean(
      global.AndroidBridge ||
      (global.OneoraNative && typeof global.OneoraNative.isNative === "function" && global.OneoraNative.isNative())
    );
  }

  function isDesktopMode() {
    if (isNativeAndroid()) return false;
    try {
      var wide = window.innerWidth >= 1024;
      var finePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
      var mobileUa = /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent || "");
      return wide && (finePointer || !mobileUa);
    } catch (_) {
      return window.innerWidth >= 1024;
    }
  }

  function syncDesktopBodyClass() {
    var desktop = isDesktopMode();
    document.body.classList.toggle("oneora-desktop", desktop);
    return desktop;
  }

  function openTool(toolId, opts) {
    var fn = global.openOneoraTool;
    if (typeof fn === "function") {
      fn(toolId, opts || {});
    }
  }

  function openCat(catKey) {
    if (typeof global.openOneoraPastelCategory === "function") {
      global.openOneoraPastelCategory(catKey);
    } else if (typeof global.openPastelCategory === "function") {
      global.openPastelCategory(catKey);
    }
  }

  function isTypingTarget(el) {
    if (!el) return false;
    var tag = (el.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    if (el.isContentEditable) return true;
    return false;
  }

  /* =====================================================================
     1. COMMAND PALETTE (Ctrl+K / Cmd+K / '/') + KEYBOARD SHORTCUTS VIEW
     ===================================================================== */
  function buildCommandItems(query) {
    var q = String(query || "").trim().toLowerCase();
    var items = [];

    var quickActions = [
      {
        type: "Action",
        title: tr("scanNow", "Scan Now (Document Scanner)"),
        sub: "Open scanner · Drag-and-drop or webcam · Alt+S",
        badge: "Alt+S",
        keywords: "scan camera document pdf scanner",
        run: function () { openTool("pdfScanner", { instantCamera: !isDesktopMode() }); }
      },
      {
        type: "Action",
        title: tr("desktopToggleTheme", "Toggle Light / Dark Mode"),
        sub: "Switch appearance instantly · Alt+D",
        badge: "Alt+D",
        keywords: "theme dark light mode night appearance",
        run: function () {
          var btn = document.getElementById("themeToggleBtn");
          if (btn) btn.click();
        }
      },
      {
        type: "Action",
        title: tr("printPageAction", "Print Current Page / Document"),
        sub: "Clean print layout without toolbars · Alt+P",
        badge: "Alt+P",
        keywords: "print paper pdf invoice scorecard table",
        run: function () { setTimeout(function () { window.print(); }, 120); }
      },
      {
        type: "Action",
        title: tr("cmdShortcutsTitle", "Keyboard Shortcuts Cheat-Sheet"),
        sub: "View all desktop shortcuts · Press ?",
        badge: "?",
        keywords: "keyboard shortcuts hotkeys help keys",
        run: function () { openCommandPalette("shortcuts"); }
      },
      {
        type: "Action",
        title: "Profile, Language & Settings",
        sub: "English, বাংলা, हिन्दी · Backup & Offline Cache",
        badge: "Settings",
        keywords: "settings profile language bengali hindi backup cloud",
        run: function () { openTool("profileSettingsTab"); }
      },
      {
        type: "Website",
        title: "ONEORA Website & All Tools Directory",
        sub: "Open landing page, About, Privacy, Terms & Contact",
        badge: "Web",
        keywords: "website landing about privacy terms contact seo",
        run: function () {
          var isApk = !!(global.OneoraNative && typeof global.OneoraNative.isAndroidApp === "function" && global.OneoraNative.isAndroidApp());
          window.location.href = isApk ? "./landing.html" : "/";
        }
      }
    ];

    CATEGORIES.forEach(function (c) {
      items.push({
        type: "Category",
        title: c.label + " Category",
        sub: "Browse all tools in " + c.label,
        badge: c.shortcut,
        keywords: "category " + c.key + " " + c.label,
        run: function () { openCat(c.key); }
      });
    });

    var catalog = typeof global.getOneoraToolCatalog === "function" ? global.getOneoraToolCatalog() : [];
    var seen = {};
    catalog.forEach(function (t) {
      var uniq = t.id + ":" + (t.sub || "");
      if (seen[uniq]) return;
      seen[uniq] = true;
      var badge = t.needsInternet ? "Needs internet" : "Offline";
      items.push({
        type: String(t.cat || "tool").toUpperCase(),
        title: t.name,
        sub: t.desc || "",
        badge: badge,
        keywords: (t.name + " " + (t.desc || "") + " " + (t.keywords || "") + " " + t.cat).toLowerCase(),
        run: function () { openTool(t.id, t.sub ? { sub: t.sub } : {}); }
      });
    });

    quickActions.forEach(function (a) { items.push(a); });

    if (!q) {
      return items.slice(0, 14);
    }

    var terms = q.split(/\s+/).filter(Boolean);
    var scored = [];
    items.forEach(function (item) {
      var hay = (item.title + " " + item.sub + " " + item.type + " " + (item.keywords || "")).toLowerCase();
      var ok = true;
      for (var i = 0; i < terms.length; i++) {
        if (hay.indexOf(terms[i]) === -1) {
          ok = false;
          break;
        }
      }
      if (!ok) return;
      var score = 0;
      var tLow = item.title.toLowerCase();
      if (tLow === q) score += 100;
      else if (tLow.indexOf(q) === 0) score += 60;
      else if (tLow.indexOf(q) !== -1) score += 30;
      if (item.type !== "Category" && item.type !== "Website") score += 10;
      scored.push({ item: item, score: score });
    });

    scored.sort(function (a, b) { return b.score - a.score; });
    return scored.slice(0, 18).map(function (x) { return x.item; });
  }

  function ensureCommandPalette() {
    if (cmdModal) return;
    cmdModal = document.createElement("div");
    cmdModal.id = "oneoraCmdPaletteModal";
    cmdModal.className = "oneora-cmd-backdrop hidden";
    cmdModal.setAttribute("role", "dialog");
    cmdModal.setAttribute("aria-modal", "true");
    cmdModal.setAttribute("aria-label", "ONEORA Command Palette");
    cmdModal.innerHTML =
      '<div class="oneora-cmd-dialog">' +
        '<div class="oneora-cmd-head">' +
          '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.7;flex-shrink:0;"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
          '<input id="oneoraCmdInput" type="search" autocomplete="off" spellcheck="false" placeholder="' + esc(tr("cmdSearchPlaceholder", "Search 85+ tools, categories, or commands...")) + '" />' +
          '<div class="oneora-cmd-tabs">' +
            '<button type="button" id="oneoraCmdTabSearch" class="oneora-cmd-tab is-active">Search</button>' +
            '<button type="button" id="oneoraCmdTabShortcuts" class="oneora-cmd-tab">Shortcuts</button>' +
          '</div>' +
          '<button type="button" id="oneoraCmdCloseBtn" class="oneora-cmd-close" aria-label="Close Command Palette">Esc</button>' +
        '</div>' +
        '<div id="oneoraCmdBody" class="oneora-cmd-body"></div>' +
        '<div class="oneora-cmd-foot">' +
          '<span><kbd class="oneora-kbd">↑</kbd> <kbd class="oneora-kbd">↓</kbd> Navigate · <kbd class="oneora-kbd">Enter</kbd> Open · <kbd class="oneora-kbd">Esc</kbd> Close</span>' +
          '<span>Drag &amp; drop any PDF, Image, Excel, or ZIP anywhere</span>' +
        '</div>' +
      '</div>';

    document.body.appendChild(cmdModal);
    cmdInput = document.getElementById("oneoraCmdInput");
    cmdList = document.getElementById("oneoraCmdBody");

    cmdModal.addEventListener("click", function (e) {
      if (e.target === cmdModal) closeCommandPalette();
    });
    document.getElementById("oneoraCmdCloseBtn").addEventListener("click", closeCommandPalette);
    document.getElementById("oneoraCmdTabSearch").addEventListener("click", function () {
      cmdMode = "search";
      renderCommandPalette();
      if (cmdInput) cmdInput.focus();
    });
    document.getElementById("oneoraCmdTabShortcuts").addEventListener("click", function () {
      cmdMode = "shortcuts";
      renderCommandPalette();
    });

    cmdInput.addEventListener("input", function () {
      cmdMode = "search";
      cmdActiveIdx = 0;
      renderCommandPalette();
    });

    cmdInput.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (cmdFiltered.length) {
          cmdActiveIdx = (cmdActiveIdx + 1) % cmdFiltered.length;
          updateActiveCmdRow();
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (cmdFiltered.length) {
          cmdActiveIdx = (cmdActiveIdx - 1 + cmdFiltered.length) % cmdFiltered.length;
          updateActiveCmdRow();
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (cmdMode === "search" && cmdFiltered[cmdActiveIdx]) {
          var target = cmdFiltered[cmdActiveIdx];
          closeCommandPalette();
          target.run();
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        if (global.OneoraNav) global.OneoraNav.pop();
        else closeCommandPalette();
      }
    });
  }

  function updateActiveCmdRow() {
    if (!cmdList) return;
    var rows = cmdList.querySelectorAll(".oneora-cmd-item");
    rows.forEach(function (row, idx) {
      var active = idx === cmdActiveIdx;
      row.classList.toggle("is-selected", active);
      if (active && typeof row.scrollIntoView === "function") {
        row.scrollIntoView({ block: "nearest" });
      }
    });
  }

  function renderShortcutsHtml() {
    var rows = [
      ["Ctrl + K  /  ⌘ + K  /  /", "Open Command Palette & Quick Search"],
      ["Alt + H", "Go to Home Dashboard"],
      ["Alt + 1 … Alt + 8", "Jump directly to Categories (PDF Studio, Photo Lab, Work Desk, Everyday Hub, Bharat Desk, Private Vault, Smart Lab, Play Zone)"],
      ["Alt + S", "Open Document Scanner"],
      ["Alt + D", "Toggle Light / Dark Theme"],
      ["Alt + P", "Print current document, table, invoice, or scorecard"],
      ["Esc", "Close dialog or return to previous screen"],
      ["?", "Show Keyboard Shortcuts"]
    ];
    return (
      '<div class="oneora-shortcuts-grid">' +
        rows.map(function (r) {
          return (
            '<div class="oneora-shortcut-row">' +
              '<span class="oneora-shortcut-desc">' + esc(r[1]) + '</span>' +
              '<kbd class="oneora-kbd">' + esc(r[0]) + '</kbd>' +
            '</div>'
          );
        }).join("") +
      '</div>'
    );
  }

  function renderCommandPalette() {
    if (!cmdList) return;
    var tabS = document.getElementById("oneoraCmdTabSearch");
    var tabK = document.getElementById("oneoraCmdTabShortcuts");
    if (tabS) tabS.classList.toggle("is-active", cmdMode === "search");
    if (tabK) tabK.classList.toggle("is-active", cmdMode === "shortcuts");

    if (cmdMode === "shortcuts") {
      cmdFiltered = [];
      cmdList.innerHTML = renderShortcutsHtml();
      return;
    }

    cmdFiltered = buildCommandItems(cmdInput ? cmdInput.value : "");
    if (cmdActiveIdx >= cmdFiltered.length) cmdActiveIdx = 0;

    if (!cmdFiltered.length) {
      cmdList.innerHTML = '<div class="oneora-cmd-empty">No matching tools found. Try "Merge PDF", "Bijoy", "Khata", "Excel", or "2048".</div>';
      return;
    }

    cmdList.innerHTML = cmdFiltered.map(function (item, idx) {
      return (
        '<button type="button" class="oneora-cmd-item' + (idx === cmdActiveIdx ? ' is-selected' : '') + '" data-cmd-idx="' + idx + '">' +
          '<div class="oneora-cmd-item-main">' +
            '<div class="oneora-cmd-item-title">' + esc(item.title) + '</div>' +
            '<div class="oneora-cmd-item-sub">' + esc(item.sub) + '</div>' +
          '</div>' +
          '<div class="oneora-cmd-item-meta">' +
            '<span class="oneora-cmd-type">' + esc(item.type) + '</span>' +
            '<span class="oneora-cmd-badge">' + esc(item.badge) + '</span>' +
          '</div>' +
        '</button>'
      );
    }).join("");

    cmdList.querySelectorAll(".oneora-cmd-item").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = Number(btn.getAttribute("data-cmd-idx"));
        var target = cmdFiltered[idx];
        closeCommandPalette();
        if (target && typeof target.run === "function") target.run();
      });
      btn.addEventListener("mouseenter", function () {
        cmdActiveIdx = Number(btn.getAttribute("data-cmd-idx")) || 0;
        updateActiveCmdRow();
      });
    });
  }

  function openCommandPalette(mode) {
    ensureCommandPalette();
    cmdMode = mode === "shortcuts" ? "shortcuts" : "search";
    cmdActiveIdx = 0;
    cmdModal.classList.remove("hidden");
    if (global.OneoraNav) {
      global.OneoraNav.push("modal:oneoraDesktopCmdModal", closeCommandPalette, { kind: "modal", elementId: "oneoraDesktopCmdModal" });
    }
    if (cmdInput && cmdMode === "search") {
      cmdInput.value = "";
    }
    renderCommandPalette();
    if (cmdInput && cmdMode === "search") {
      setTimeout(function () { cmdInput.focus(); }, 20);
    }
  }

  function closeCommandPalette() {
    if (global.OneoraNav) global.OneoraNav.remove("modal:oneoraDesktopCmdModal");
    if (!cmdModal) return;
    cmdModal.classList.add("hidden");
  }

  /* =====================================================================
     2. GLOBAL DRAG-AND-DROP EVERYWHERE
     ===================================================================== */
  function ensureDropOverlay() {
    if (dropOverlay) return;
    dropOverlay = document.createElement("div");
    dropOverlay.id = "oneoraDropOverlay";
    dropOverlay.className = "oneora-drop-overlay hidden";
    dropOverlay.setAttribute("aria-hidden", "true");
    dropOverlay.innerHTML =
      '<div class="oneora-drop-card">' +
        '<div class="oneora-drop-icon">' +
          '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>' +
        '</div>' +
        '<h3>' + esc(tr("dropOverlayTitle", "Drop files anywhere to open offline")) + '</h3>' +
        '<p>' + esc(tr("dropOverlaySub", "PDF, Images (JPG/PNG/WebP), Word, Excel, CSV, or ZIP — routed automatically to the right tool.")) + '</p>' +
      '</div>';
    document.body.appendChild(dropOverlay);
  }

  function assignFilesToInput(inputEl, files) {
    if (!inputEl || !files || !files.length) return false;
    try {
      var dt = new DataTransfer();
      var limit = inputEl.multiple ? files.length : 1;
      for (var i = 0; i < limit; i++) {
        dt.items.add(files[i]);
      }
      inputEl.files = dt.files;
      inputEl.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    } catch (err) {
      console.warn("Global drop assign failed:", err);
      return false;
    }
  }

  function fileMatchesInput(file, acceptStr) {
    if (!acceptStr) return true;
    var name = (file.name || "").toLowerCase();
    var mime = (file.type || "").toLowerCase();
    var tokens = acceptStr.toLowerCase().split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    if (!tokens.length) return true;
    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i];
      if (t === "*/*") return true;
      if (t.charAt(0) === "." && name.slice(-t.length) === t) return true;
      if (t.slice(-2) === "/*" && mime.indexOf(t.slice(0, -1)) === 0) return true;
      if (mime === t) return true;
    }
    return false;
  }

  function handleGlobalDroppedFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) return;

    // 1. If the currently active tool section has a compatible file input, feed directly into it
    var visibleSec = document.querySelector(".tab-content:not(.hidden)");
    if (visibleSec && visibleSec.id !== "homeDashboard" && visibleSec.id !== "pastelCategoryScreen" && visibleSec.id !== "allToolsHub") {
      var inputs = visibleSec.querySelectorAll('input[type="file"]');
      for (var i = 0; i < inputs.length; i++) {
        if (fileMatchesInput(files[0], inputs[i].getAttribute("accept") || "")) {
          if (assignFilesToInput(inputs[i], files)) {
            toast("Files Loaded", files.length + " file(s) added offline.", "success");
            return;
          }
        }
      }
    }

    // 2. Smart auto-routing based on file extension / MIME
    var first = files[0];
    var lower = (first.name || "").toLowerCase();
    var mime = (first.type || "").toLowerCase();
    var allPdf = files.every(function (f) { return /\.pdf$/i.test(f.name) || f.type === "application/pdf"; });
    var allImg = files.every(function (f) { return /\.(jpe?g|png|webp|bmp|gif)$/i.test(f.name) || (f.type || "").indexOf("image/") === 0; });

    var targetTool = "pdfReaderTool";
    var targetInputId = "pdfReaderFileInput";

    if (allPdf && files.length > 1) {
      targetTool = "pdfMerge";
      targetInputId = "pdfMergeInput";
    } else if (allPdf) {
      targetTool = "pdfReaderTool";
      targetInputId = "pdfReaderFileInput";
    } else if (/\.(xlsx|xls|csv)$/i.test(lower)) {
      targetTool = "csvViewerTool";
      targetInputId = "csvToolInput";
    } else if (/\.zip$/i.test(lower)) {
      targetTool = "zipStudioTool";
      targetInputId = "zipExtractInput";
    } else if (/\.(docx|doc|pptx|ppt|txt|rtf)$/i.test(lower)) {
      targetTool = "pdfReaderTool";
      targetInputId = "pdfReaderFileInput";
    } else if (allImg && files.length > 1) {
      targetTool = "imgToPdf";
      targetInputId = "imgToPdfInput";
    } else if (allImg || mime.indexOf("image/") === 0) {
      targetTool = "imageCompress";
      targetInputId = "imgCompressInput";
    }

    openTool(targetTool);
    setTimeout(function () {
      var inp = document.getElementById(targetInputId) || document.querySelector("#" + targetTool + ' input[type="file"]');
      if (inp && assignFilesToInput(inp, files)) {
        toast("Opened Offline", 'Loaded "' + first.name + '"' + (files.length > 1 ? " (+" + (files.length - 1) + " more)" : "") + ".", "success");
      }
    }, 180);
  }

  function initGlobalDragDrop() {
    ensureDropOverlay();
    function hasFiles(e) {
      if (!e || !e.dataTransfer) return false;
      var types = e.dataTransfer.types;
      if (!types) return true;
      for (var i = 0; i < types.length; i++) {
        if (types[i] === "Files") return true;
      }
      return false;
    }

    window.addEventListener("dragenter", function (e) {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepth += 1;
      if (dropOverlay) dropOverlay.classList.remove("hidden");
    });

    window.addEventListener("dragover", function (e) {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
    });

    window.addEventListener("dragleave", function (e) {
      if (!hasFiles(e)) return;
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0 && dropOverlay) {
        dropOverlay.classList.add("hidden");
      }
    });

    window.addEventListener("drop", function (e) {
      if (!hasFiles(e)) return;
      // Ignore if an inner specific dropzone already handled it
      dragDepth = 0;
      if (dropOverlay) dropOverlay.classList.add("hidden");
      if (e.defaultPrevented) return;
      e.preventDefault();
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        handleGlobalDroppedFiles(e.dataTransfer.files);
      }
    });
  }

  /* =====================================================================
     3. DESKTOP KEYBOARD SHORTCUTS
     ===================================================================== */
  function initKeyboardShortcuts() {
    document.addEventListener("keydown", function (e) {
      var key = e.key || "";
      var lower = key.toLowerCase();

      // Ctrl+K / Cmd+K always toggles Command Palette
      if ((e.ctrlKey || e.metaKey) && lower === "k") {
        e.preventDefault();
        if (cmdModal && !cmdModal.classList.contains("hidden")) {
          closeCommandPalette();
        } else {
          openCommandPalette("search");
        }
        return;
      }

      if (isTypingTarget(e.target)) return;

      if (key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        openCommandPalette("search");
        return;
      }

      if (key === "?" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        openCommandPalette("shortcuts");
        return;
      }

      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (lower === "h") {
          e.preventDefault();
          openTool("homeDashboard");
          return;
        }
        if (lower === "s") {
          e.preventDefault();
          openTool("pdfScanner", { instantCamera: !isDesktopMode() });
          return;
        }
        if (lower === "d") {
          e.preventDefault();
          var themeBtn = document.getElementById("themeToggleBtn");
          if (themeBtn) themeBtn.click();
          return;
        }
        if (lower === "p") {
          e.preventDefault();
          window.print();
          return;
        }
        var num = parseInt(key, 10);
        if (num >= 1 && num <= CATEGORIES.length) {
          e.preventDefault();
          openCat(CATEGORIES[num - 1].key);
        }
      }
    });
  }

  /* =====================================================================
     4. TWO-PANEL DESKTOP TOOL LAYOUT ENHANCEMENT (>= 1024px)
     ===================================================================== */
  function enhanceTwoPanelTools() {
    TWO_PANEL_TOOLS.forEach(function (secId) {
      var sec = document.getElementById(secId);
      if (!sec || sec.dataset.desktopTwoPanel === "1") return;
      sec.dataset.desktopTwoPanel = "1";
      sec.classList.add("oneora-twopanel-section");

      // Find primary white tool card inside section
      var card = null;
      for (var i = 0; i < sec.children.length; i++) {
        var ch = sec.children[i];
        if (ch.tagName === "DIV" && !ch.classList.contains("pastel-legacy-tool-heading") && !ch.classList.contains("oneora-desktop-adapt-banner")) {
          card = ch;
          break;
        }
      }
      if (!card) return;

      // If pastel-tool-template injected an upload zone directly inside the section before the card,
      // group the upload zone (left panel) and the card (right panel) inside a responsive 2-col wrapper!
      var injectedZone = null;
      for (var z = 0; z < sec.children.length; z++) {
        if (sec.children[z].classList && sec.children[z].classList.contains("pastel-injected-upload")) {
          injectedZone = sec.children[z];
          break;
        }
      }
      if (injectedZone && card && injectedZone !== card) {
        var gridWrap = document.createElement("div");
        gridWrap.className = "oneora-desktop-split";
        sec.insertBefore(gridWrap, injectedZone);
        gridWrap.appendChild(injectedZone);
        gridWrap.appendChild(card);
        return;
      }

      // Otherwise if the card has 2+ direct block children (e.g. upload/preview block + options block),
      // add the split class on the card when appropriate
      var directDivs = [];
      for (var j = 0; j < card.children.length; j++) {
        if (card.children[j].tagName === "DIV") directDivs.push(card.children[j]);
      }
      if (directDivs.length === 2 && card.querySelector('input[type="file"]')) {
        card.classList.add("oneora-desktop-card-split");
      }
    });
  }

  /* =====================================================================
     5. PHONE-ONLY FEATURE ADAPTATION ON DESKTOP
     ===================================================================== */
  function renderDesktopAdaptationBanner(sectionId) {
    if (!isDesktopMode()) return;
    var cfg = PHONE_ADAPT_MESSAGES[sectionId];
    if (!cfg) return;
    var sec = document.getElementById(sectionId);
    if (!sec) return;
    var existing = sec.querySelector(".oneora-desktop-adapt-banner");
    if (existing) return;

    var banner = document.createElement("div");
    banner.className = "oneora-desktop-adapt-banner no-print";
    banner.innerHTML =
      '<div class="oneora-adapt-copy">' +
        '<div class="oneora-adapt-title">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>' +
          '<span>' + esc(cfg.title) + '</span>' +
        '</div>' +
        '<p>' + esc(cfg.body) + '</p>' +
      '</div>' +
      '<div class="oneora-adapt-actions">' +
        '<button type="button" class="oneora-adapt-btn" data-adapt-act="' + esc(cfg.actionType) + '">' + esc(cfg.actionLabel) + '</button>' +
        '<button type="button" class="oneora-adapt-dismiss" aria-label="Dismiss desktop tip">✕</button>' +
      '</div>';

    sec.insertBefore(banner, sec.firstChild);

    var actBtn = banner.querySelector("[data-adapt-act]");
    if (actBtn) {
      actBtn.addEventListener("click", function () {
        var act = actBtn.getAttribute("data-adapt-act") || "";
        if (act === "scannerUpload") {
          var scanInput = document.getElementById("pdfScannerGalleryInput") || document.getElementById("pdfScannerCameraInput") || document.getElementById("pdfScannerInput") || sec.querySelector('input[type="file"]');
          if (scanInput) scanInput.click();
        } else if (act.indexOf("openSub:") === 0) {
          var sub = act.split(":")[1];
          openTool(sectionId, { sub: sub });
        }
      });
    }
    var closeBtn = banner.querySelector(".oneora-adapt-dismiss");
    if (closeBtn) {
      closeBtn.addEventListener("click", function () { banner.remove(); });
    }
  }

  function adaptBrowserHardwareFeatures(sectionId) {
    if (isNativeAndroid()) return;
    if (isDesktopMode()) {
      // On desktop browsers, hide rear LED torch buttons (unavailable on laptops/PCs) while keeping Screen Light usable
      if (sectionId === "oneoraSensorsTool") {
        ["sensFlashLedBtn", "sensFlashSosBtn", "sensFlashStrobeBtn"].forEach(function (id) {
          var el = document.getElementById(id);
          if (el && !el.dataset.desktopHardwareNote) {
            el.dataset.desktopHardwareNote = "1";
            el.classList.add("hidden");
          }
        });
      }
      // On category screens, annotate phone-hardware tools cleanly so desktop visitors know before clicking
      if (sectionId === "pastelCategoryScreen" && global.ONEORA_SEO_DIRECTORY && Array.isArray(global.ONEORA_SEO_DIRECTORY.tools)) {
        var phoneMap = {};
        global.ONEORA_SEO_DIRECTORY.tools.forEach(function (t) {
          if (t.phonePreferred) phoneMap[t.toolId + ":" + (t.sub || "")] = true;
        });
        var grid = document.getElementById("pastelCategoryToolGrid");
        if (grid) {
          grid.querySelectorAll("[data-open-tool]").forEach(function (card) {
            if (card.querySelector(".oneora-browser-hw-note")) return;
            var tid = card.getAttribute("data-open-tool") || "";
            var sub = card.getAttribute("data-open-sub") || "";
            if (phoneMap[tid + ":" + sub] || phoneMap[tid + ":"]) {
              var note = document.createElement("span");
              note.className = "oneora-browser-hw-note block text-[11px] font-semibold opacity-75 mt-1";
              note.textContent = "Uses phone camera/sensors · desktop fallback ready";
              var copyHost = card.querySelector("p") ? card.querySelector("p").parentElement : card;
              if (copyHost) copyHost.appendChild(note);
            }
          });
        }
      }
    }
  }

  /* =====================================================================
     6. DESKTOP PWA INSTALL BUTTON + GUIDED MODAL
     ===================================================================== */
  function initDesktopPwaInstall() {
    var headerBtn = document.getElementById("desktopHeaderInstallBtn");
    var isStandalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      window.navigator.standalone === true ||
      isNativeAndroid();

    if (isStandalone) {
      if (headerBtn) headerBtn.classList.add("hidden");
      return;
    }

    if (headerBtn) {
      headerBtn.classList.remove("lg:hidden");
      headerBtn.classList.add("lg:inline-flex");
    }

    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      deferredPwaPrompt = e;
      if (headerBtn) {
        headerBtn.classList.add("lg:inline-flex");
        headerBtn.setAttribute("data-prompt-ready", "1");
      }
    });

    window.addEventListener("appinstalled", function () {
      deferredPwaPrompt = null;
      if (headerBtn) {
        headerBtn.classList.remove("lg:inline-flex");
        headerBtn.classList.add("hidden");
      }
      toast("ONEORA Installed", "Desktop & offline mode are ready to use.", "success");
    });

    function triggerInstallFlow() {
      if (deferredPwaPrompt) {
        deferredPwaPrompt.prompt();
        deferredPwaPrompt.userChoice.then(function () { deferredPwaPrompt = null; }).catch(function () {});
        return;
      }
      var modal = document.getElementById("oneoraDesktopInstallModal");
      var closeInstallModal = function () {
        if (global.OneoraNav) global.OneoraNav.remove("modal:oneoraDesktopInstallModal");
        if (modal) modal.classList.add("hidden");
      };
      if (!modal) {
        modal = document.createElement("div");
        modal.id = "oneoraDesktopInstallModal";
        modal.className = "oneora-cmd-backdrop";
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-modal", "true");
        var isIos = /iphone|ipad|ipod/i.test(navigator.userAgent || "");
        modal.innerHTML =
          '<div class="oneora-cmd-dialog" style="max-width:440px;padding:24px;">' +
            '<h3 style="font-size:1.1rem;font-weight:800;margin-bottom:8px;">Install ONEORA App</h3>' +
            '<p style="font-size:0.88rem;line-height:1.6;opacity:0.85;margin-bottom:16px;">' +
              (isIos
                ? 'Tap <strong>Share</strong> in Safari, then choose <strong>Add to Home Screen</strong> for full offline access.'
                : 'Click the <strong>Install</strong> icon in your browser address bar (Chrome or Edge), or open the browser menu and select <strong>Install ONEORA</strong> to launch it as a standalone offline desktop app.') +
            '</p>' +
            '<div style="display:flex;justify-content:flex-end;gap:10px;">' +
              '<button type="button" id="oneoraDesktopInstallClose" class="px-4 py-2.5 rounded-xl bg-[#5B3FD0] text-white font-bold text-xs min-h-[44px]">Got it</button>' +
            '</div>' +
          '</div>';
        document.body.appendChild(modal);
        modal.addEventListener("click", function (ev) { if (ev.target === modal) closeInstallModal(); });
        document.getElementById("oneoraDesktopInstallClose").addEventListener("click", closeInstallModal);
      } else {
        modal.classList.remove("hidden");
      }
      if (global.OneoraNav) {
        global.OneoraNav.push("modal:oneoraDesktopInstallModal", closeInstallModal, { kind: "modal", elementId: "oneoraDesktopInstallModal" });
      }
    }

    if (headerBtn) {
      headerBtn.addEventListener("click", triggerInstallFlow);
    }

    // Handle /?install=1 coming from landing page or SEO tool pages
    try {
      var params = new URLSearchParams(window.location.search);
      if (params.get("install") === "1") {
        setTimeout(triggerInstallFlow, 350);
      }
    } catch (_) {}
  }

  /* =====================================================================
     7. DEEP-LINK ROUTING (?tool=...&sub=..., ?cat=...) & SIDEBAR SYNC
     ===================================================================== */
  function syncSidebarHighlight(sectionId, fromCat) {
    document.querySelectorAll(".oneora-rail-link").forEach(function (el) {
      var cat = el.getAttribute("data-open-pastel-cat");
      var tool = el.getAttribute("data-open-tool");
      var active = false;
      if (cat && (fromCat === cat || (sectionId === "pastelCategoryScreen" && document.getElementById("pastelCategoryScreen") && document.getElementById("pastelCategoryScreen").getAttribute("data-pastel-cat") === cat))) {
        active = true;
      } else if (tool && tool === sectionId) {
        active = true;
      }
      el.classList.toggle("is-active-rail", active);
    });
  }

  function syncDocumentTitle(sectionId) {
    if (sectionId === "homeDashboard") {
      document.title = "ONEORA — One App, More Possibilities";
      return;
    }
    var titleEl = document.getElementById("toolContextTitle");
    if (titleEl && titleEl.textContent && titleEl.textContent.trim() && titleEl.textContent.trim() !== "ONEORA") {
      document.title = titleEl.textContent.trim() + " — ONEORA";
    }
  }

  function handleDeepLinkParams() {
    try {
      var params = new URLSearchParams(window.location.search);
      var toolParam = params.get("tool") || "";
      var subParam = params.get("sub") || "";
      var catParam = params.get("cat") || "";
      var openParam = params.get("open") || "";

      if (toolParam && document.getElementById(toolParam)) {
        setTimeout(function () {
          openTool(toolParam, subParam ? { sub: subParam, instantCamera: !isDesktopMode() } : { instantCamera: !isDesktopMode() });
        }, 160);
        return;
      }

      if (catParam) {
        setTimeout(function () { openCat(catParam); }, 160);
        return;
      }

      if (openParam === "membership" || openParam === "manage") {
        setTimeout(function () { openTool("profileSettingsTab"); }, 180);
      }
    } catch (e) {
      console.warn("Deep-link route parse error:", e);
    }
  }

  function initDesktopWorkspace() {
    syncDesktopBodyClass();
    window.addEventListener("resize", syncDesktopBodyClass);

    var searchBtn = document.getElementById("desktopCmdSearchBtn");
    if (searchBtn) {
      searchBtn.addEventListener("click", function () { openCommandPalette("search"); });
    }

    var shortcutRailBtn = document.getElementById("desktopShortcutsRailBtn");
    if (shortcutRailBtn) {
      shortcutRailBtn.addEventListener("click", function () { openCommandPalette("shortcuts"); });
    }

    var liveUrlInput = document.getElementById("appHubLiveUrl");
    if (liveUrlInput && global.SITE_URL) {
      liveUrlInput.value = global.SITE_URL;
    }

    initGlobalDragDrop();
    initKeyboardShortcuts();
    initDesktopPwaInstall();

    // Delay two-panel enhancement slightly so pastel-tool-template finishes injecting dropzones
    setTimeout(enhanceTwoPanelTools, 80);

    document.addEventListener("oneora:sectionchange", function (e) {
      var detail = (e && e.detail) || {};
      activeSectionId = detail.sectionId || "homeDashboard";
      syncSidebarHighlight(activeSectionId, detail.fromCat || "");
      setTimeout(function () {
        syncDocumentTitle(activeSectionId);
        renderDesktopAdaptationBanner(activeSectionId);
        adaptBrowserHardwareFeatures(activeSectionId);
      }, 40);
    });

    handleDeepLinkParams();
  }

  global.OneoraDesktop = {
    isDesktopMode: isDesktopMode,
    openCommandPalette: openCommandPalette,
    closeCommandPalette: closeCommandPalette
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initDesktopWorkspace);
  } else {
    initDesktopWorkspace();
  }
})(window);
