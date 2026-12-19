(function(global) {
  "use strict";

  const DB_NAME = "OneoraMyFilesDB_v1";
  const DB_VERSION = 1;
  const STORE_NAME = "files";
  const VIEW_MODE_KEY = "oneora_myfiles_view_v1";
  const MAX_IDB_BYTES = 40 * 1024 * 1024; // 40 MB max payload per file

  const TOOL_LABELS = {
    pdfScanner: "Document Scanner",
    pdfMerge: "Merge PDF",
    pdfSplit: "Split PDF",
    pdfCompress: "Compress PDF",
    pdfIncreaseSize: "PDF Size Boost",
    pdfEdit: "Edit PDF",
    pdfOrganize: "Organize PDF",
    pdfWatermark: "Watermark PDF",
    pdfSign: "Sign PDF",
    pdfSecurityTool: "Protect PDF",
    pdfToImgTool: "PDF to Images",
    pdfRepair: "Repair PDF",
    textToPdf: "Text to PDF",
    pdfMetadataTool: "PDF Metadata",
    pdfReaderTool: "PDF Reader",
    imgToPdf: "Images to PDF",
    passportMaker: "Passport Photo",
    imageCompress: "Compress Image",
    imageIncreaseSize: "Image Size Boost",
    imgResize: "Resize Image",
    imgCropTool: "Crop Image",
    imgConvert: "Convert Image",
    idCardMaker: "ID Card Maker",
    ocrScanner: "OCR Text Scan",
    oneoraCamToolsTool: "GPS Map Camera",
    oneoraFinCalcTool: "Financial Report",
    oneoraMoneyTab: "Money Statement",
    oneoraSocialTool: "Social Card",
    oneoraOfficeProTool: "Office Export",
    excelMerge: "Merged Excel",
    excelCleaner: "Cleaned Excel",
    pdfToExcel: "PDF to Excel",
    zipStudioTool: "ZIP Archive",
    calcEmiScreen: "Loan & EMI",
    calcSipScreen: "SIP Report",
    calcLumpsumScreen: "Lumpsum Report",
    calcGoldScreen: "Gold Jewellery Bill",
    calcGstScreen: "GST Bill",
    calcDiscountScreen: "Discount Bill",
    calcBrokerageScreen: "Brokerage Report",
    calcRiskRewardScreen: "Risk-Reward Report",
    toolNotesScreen: "Quick Notes PDF",
    toolQrMakerScreen: "QR Code PNG",
    documentCenter: "Private Vault"
  };

  let dbPromise = null;
  let state = {
    filter: "all", // "all" | "pdf" | "image" | "report"
    query: "",
    sort: "date_desc",
    viewMode: (function() {
      try {
        return localStorage.getItem(VIEW_MODE_KEY) === "list" ? "list" : "grid";
      } catch (e) {
        return "grid";
      }
    })(),
    files: []
  };

  let undoRecord = null;
  let undoTimer = null;
  let activeMenuFileId = null;
  let activeRenameFileId = null;
  let activePreviewFileId = null;
  let activePreviewObjectUrl = null;
  let thumbUrls = new Map();
  let lastRecordSig = "";
  let lastRecordTs = 0;

  function esc(s) {
    return String(s != null ? s : "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function haptic(kind) {
    try {
      if (typeof global.haptic === "function") {
        global.haptic(kind || "light");
      } else if (global.OneoraHaptics && typeof global.OneoraHaptics.trigger === "function") {
        global.OneoraHaptics.trigger(kind || "light");
      }
    } catch (e) {}
  }

  function toast(title, msg, type) {
    if (global.utils && typeof global.utils.showToast === "function") {
      global.utils.showToast(title, msg || "", type || "info");
    }
  }

  function formatBytes(bytes) {
    if (global.utils && typeof global.utils.formatBytes === "function") {
      return global.utils.formatBytes(bytes || 0);
    }
    const b = Number(bytes || 0);
    if (!b) return "0 B";
    if (b < 1024) return b + " B";
    if (b < 1048576) return (b / 1024).toFixed(1) + " KB";
    return (b / 1048576).toFixed(2) + " MB";
  }

  function formatRelDate(iso) {
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return "";
      const diff = Date.now() - d.getTime();
      if (diff < 60000) return "Just now";
      if (diff < 3600000) return Math.floor(diff / 60000) + "m ago";
      if (diff < 86400000) return Math.floor(diff / 3600000) + "h ago";
      return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
    } catch (e) {
      return "";
    }
  }

  function inferMime(filename, fallbackMime) {
    if (fallbackMime && fallbackMime !== "application/octet-stream") return fallbackMime;
    const low = String(filename || "").toLowerCase();
    if (low.endsWith(".pdf")) return "application/pdf";
    if (low.endsWith(".jpg") || low.endsWith(".jpeg")) return "image/jpeg";
    if (low.endsWith(".png")) return "image/png";
    if (low.endsWith(".webp")) return "image/webp";
    if (low.endsWith(".csv")) return "text/csv";
    if (low.endsWith(".xlsx")) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    if (low.endsWith(".txt")) return "text/plain";
    if (low.endsWith(".zip")) return "application/zip";
    return fallbackMime || "application/octet-stream";
  }

  function inferCategory(filename, mimeType, toolId) {
    const low = String(filename || "").toLowerCase();
    const mime = String(mimeType || "").toLowerCase();
    const tid = String(toolId || "");
    const looksLikeReportName = /report|statement|emi|sip|lumpsum|gst|gold|brokerage|khata|budget|ledger|expense|bmi|calorie|calories|summary|receipt/i.test(low);

    if (tid === "oneoraFinCalcTool" || tid.startsWith("calc") || tid === "oneoraMoneyTab" || tid === "oneoraHealthTool" || looksLikeReportName) {
      return "report";
    }
    if (/\.(xlsx|xls|csv|txt|doc|docx|json)$/i.test(low) || mime.includes("spreadsheet") || mime.includes("csv") || mime.startsWith("text/")) {
      return "report";
    }
    if (mime.startsWith("image/") || /\.(jpe?g|png|webp|gif|bmp)$/i.test(low)) {
      return "image";
    }
    if (mime === "application/pdf" || low.endsWith(".pdf")) {
      return "pdf";
    }
    return "report";
  }

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function(resolve, reject) {
      if (!global.indexedDB) {
        reject(new Error("IndexedDB unavailable"));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function() {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
          store.createIndex("createdAt", "createdAt", { unique: false });
          store.createIndex("category", "category", { unique: false });
        }
      };
      req.onsuccess = function() { resolve(req.result); };
      req.onerror = function() { reject(req.error); };
    });
    return dbPromise;
  }

  async function dbGetAll() {
    const db = await openDb();
    return new Promise(function(resolve, reject) {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = function() { resolve(req.result || []); };
      req.onerror = function() { reject(req.error); };
    });
  }

  async function dbGet(id) {
    const db = await openDb();
    return new Promise(function(resolve, reject) {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = function() { resolve(req.result || null); };
      req.onerror = function() { reject(req.error); };
    });
  }

  async function dbPut(record) {
    const db = await openDb();
    return new Promise(function(resolve, reject) {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = function() { resolve(true); };
      tx.onerror = function() { reject(tx.error); };
    });
  }

  async function dbDelete(id) {
    const db = await openDb();
    return new Promise(function(resolve, reject) {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = function() { resolve(true); };
      tx.onerror = function() { reject(tx.error); };
    });
  }

  function toArrayBuffer(blobOrBuffer) {
    if (!blobOrBuffer) return Promise.resolve(null);
    if (blobOrBuffer instanceof ArrayBuffer) return Promise.resolve(blobOrBuffer);
    if (ArrayBuffer.isView(blobOrBuffer)) {
      return Promise.resolve(blobOrBuffer.buffer.slice(blobOrBuffer.byteOffset, blobOrBuffer.byteOffset + blobOrBuffer.byteLength));
    }
    if (typeof blobOrBuffer.arrayBuffer === "function") {
      return blobOrBuffer.arrayBuffer();
    }
    return Promise.resolve(null);
  }

  async function recordFile(blobOrBuffer, filename, opts) {
    const o = opts || {};
    if (o.fromMyFiles) return null;
    const cleanName = String(filename || "ONEORA_File").trim() || "ONEORA_File";
    const mimeType = inferMime(cleanName, (blobOrBuffer && blobOrBuffer.type) || o.mimeType || "");
    const rawSize = (blobOrBuffer && (blobOrBuffer.size || blobOrBuffer.byteLength)) || o.size || 0;
    const toolId = o.toolId || getActiveSectionId() || "homeDashboard";

    const sig = cleanName + ":" + rawSize + ":" + toolId;
    const now = Date.now();
    if (sig === lastRecordSig && now - lastRecordTs < 1500) {
      return null;
    }
    lastRecordSig = sig;
    lastRecordTs = now;

    try {
      let ab = null;
      if (blobOrBuffer && rawSize <= MAX_IDB_BYTES) {
        ab = await toArrayBuffer(blobOrBuffer);
      }
      const category = o.category || inferCategory(cleanName, mimeType, toolId);
      const record = {
        id: "mf_" + now + "_" + Math.random().toString(36).slice(2, 8),
        name: cleanName,
        category: category,
        mimeType: mimeType,
        size: rawSize || (ab ? ab.byteLength : 0),
        toolId: toolId,
        toolLabel: o.toolLabel || TOOL_LABELS[toolId] || "ONEORA Tool",
        createdAt: new Date(now).toISOString(),
        data: ab
      };
      await dbPut(record);
      if (getActiveSectionId() === "myFilesTab") {
        await refresh();
      } else {
        await loadFilesListOnly();
      }
      document.dispatchEvent(new CustomEvent("oneora:myfileschange", { detail: { id: record.id, name: record.name } }));
      return record;
    } catch (err) {
      console.warn("OneoraMyFiles record failed:", err);
      return null;
    }
  }

  async function recordDataUrl(dataUrl, filename, opts) {
    try {
      if (!dataUrl || typeof dataUrl !== "string") return null;
      const parts = dataUrl.split(",");
      if (parts.length < 2) return null;
      const mimeMatch = parts[0].match(/data:([^;]+)/);
      const mime = (mimeMatch && mimeMatch[1]) || (opts && opts.mimeType) || "image/jpeg";
      const bin = atob(parts[1]);
      const len = bin.length;
      const arr = new Uint8Array(len);
      for (let i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
      const blob = new Blob([arr], { type: mime });
      return recordFile(blob, filename, Object.assign({}, opts || {}, { mimeType: mime }));
    } catch (err) {
      return null;
    }
  }

  function getActiveSectionId() {
    const active = document.querySelector(".tab-content:not(.hidden)");
    return active ? active.id : "";
  }

  async function loadFilesListOnly() {
    try {
      const all = await dbGetAll();
      state.files = all;
      const badge = document.getElementById("myFilesCountBadge");
      if (badge) {
        badge.textContent = all.length + (all.length === 1 ? " file" : " files");
      }
    } catch (e) {}
  }

  function clearThumbUrls() {
    thumbUrls.forEach(function(url) {
      try { URL.revokeObjectURL(url); } catch (e) {}
    });
    thumbUrls.clear();
  }

  function matchesFilter(item, filter) {
    if (filter === "all") return true;
    if (filter === "pdf") return item.category === "pdf" || /\.pdf$/i.test(item.name || "");
    if (filter === "image") return item.category === "image";
    if (filter === "report") return item.category === "report";
    return true;
  }

  function getFilteredFiles() {
    const q = state.query.trim().toLowerCase();
    let list = state.files.filter(function(item) {
      if (!matchesFilter(item, state.filter)) return false;
      if (q) {
        const hay = ((item.name || "") + " " + (item.toolLabel || "") + " " + (item.category || "")).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === "name_asc") {
      list.sort(function(a, b) { return String(a.name || "").localeCompare(String(b.name || "")); });
    } else if (state.sort === "size_desc") {
      list.sort(function(a, b) { return (b.size || 0) - (a.size || 0); });
    } else {
      list.sort(function(a, b) { return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(); });
    }
    return list;
  }

  function getCategoryVisual(item) {
    if (item.category === "pdf") {
      return {
        bg: "bg-[#EFEAFF] dark:bg-[#2F244D]",
        fg: "text-[#5B3FD0] dark:text-[#CBBBFF]",
        svg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>'
      };
    }
    if (item.category === "image") {
      return {
        bg: "bg-[#D9F4EE] dark:bg-[#19332D]",
        fg: "text-[#0F766E] dark:text-[#5EEAD4]",
        svg: '<rect width="18" height="18" x="3" y="3" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>'
      };
    }
    return {
      bg: "bg-[#FFF1C9] dark:bg-[#3A3019]",
      fg: "text-[#92400E] dark:text-[#FDE68A]",
      svg: '<path d="M3 3v18h18"/><path d="M8 14v-4"/><path d="M12 17V7"/><path d="M16 15v-5"/><path d="M20 11V5"/>'
    };
  }

  function getThumbHtml(item, vis) {
    if (item.category === "image" && item.data) {
      let url = thumbUrls.get(item.id);
      if (!url) {
        try {
          url = URL.createObjectURL(new Blob([item.data], { type: item.mimeType || "image/jpeg" }));
          thumbUrls.set(item.id, url);
        } catch (e) {}
      }
      if (url) {
        return '<img src="' + url + '" alt="" loading="lazy" class="w-full h-full object-cover rounded-[14px]" />';
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' + vis.svg + "</svg>";
  }

  function render() {
    const listWrap = document.getElementById("myFilesListContainer");
    const countBadge = document.getElementById("myFilesCountBadge");
    if (!listWrap) return;

    if (countBadge) {
      countBadge.textContent = state.files.length + (state.files.length === 1 ? " file" : " files");
    }

    syncToolbarUi();
    clearThumbUrls();

    const filtered = getFilteredFiles();
    if (!state.files.length) {
      listWrap.className = "w-full";
      listWrap.innerHTML =
        '<div class="pastel-empty-state my-2">' +
          '<span class="pastel-white-tile !w-14 !h-14 !rounded-[20px] !text-[#5B3FD0] dark:!text-[#CBBBFF]">' +
            '<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/></svg>' +
          '</span>' +
          '<p class="text-[17px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">No files saved yet</p>' +
          '<p class="text-[13px] font-medium text-[#5C506B] dark:text-[#C5B9DA] max-w-sm">Your scans, GPS photos, PDFs and reports will appear here.</p>' +
          '<div class="flex flex-wrap items-center justify-center gap-2.5 pt-2 w-full max-w-sm">' +
            '<button type="button" id="myFilesEmptyScanBtn" class="flex-1 min-w-[130px] min-h-[46px] px-4 py-2.5 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-[13px] font-extrabold inline-flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.98]">' +
              '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><rect x="7" y="7" width="10" height="10" rx="1.5"/></svg>' +
              '<span>Scan</span>' +
            '</button>' +
            '<button type="button" id="myFilesEmptyGpsBtn" class="flex-1 min-w-[155px] min-h-[46px] px-4 py-2.5 rounded-full bg-[#0F766E] hover:bg-[#0D635C] text-white text-[13px] font-extrabold inline-flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.98]">' +
              '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>' +
              '<span>GPS Map Camera</span>' +
            '</button>' +
          '</div>' +
        '</div>';

      const scanBtn = document.getElementById("myFilesEmptyScanBtn");
      const gpsBtn = document.getElementById("myFilesEmptyGpsBtn");
      if (scanBtn) {
        scanBtn.addEventListener("click", function() {
          haptic("medium");
          if (typeof global.openOneoraTool === "function") {
            global.openOneoraTool("pdfScanner", { instantCamera: true, forceSystemCamera: true });
          }
        });
      }
      if (gpsBtn) {
        gpsBtn.addEventListener("click", function() {
          haptic("medium");
          if (typeof global.openOneoraTool === "function") {
            global.openOneoraTool("oneoraCamToolsTool", { sub: "gpscam", instantCamera: true, forceSystemCamera: true });
          }
        });
      }
      return;
    }

    if (!filtered.length) {
      listWrap.className = "w-full";
      listWrap.innerHTML =
        '<div class="pastel-empty-state my-2">' +
          '<p class="text-[15px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">No matching files</p>' +
          '<p class="text-[13px] font-medium text-[#5C506B] dark:text-[#C5B9DA]">Try clearing your search or switching category filter.</p>' +
          '<button type="button" id="myFilesResetFiltersBtn" class="mt-2 px-5 py-2.5 rounded-full bg-[#EFEAFF] dark:bg-[#2F244D] text-[#5B3FD0] dark:text-[#CBBBFF] text-xs font-extrabold min-h-[44px]">Reset Filters</button>' +
        '</div>';
      const resetBtn = document.getElementById("myFilesResetFiltersBtn");
      if (resetBtn) {
        resetBtn.addEventListener("click", function() {
          state.filter = "all";
          state.query = "";
          const searchInp = document.getElementById("myFilesSearchInput");
          if (searchInp) searchInp.value = "";
          render();
        });
      }
      return;
    }

    if (state.viewMode === "grid") {
      listWrap.className = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3";
      listWrap.innerHTML = filtered.map(function(item, idx) {
        const vis = getCategoryVisual(item);
        const safeName = esc(item.name);
        const metaLine = esc(item.toolLabel || "ONEORA") + " · " + esc(formatBytes(item.size)) + " · " + esc(formatRelDate(item.createdAt));
        return (
          '<div class="oneora-myfile-card pastel-stage3-card p-3.5 flex items-center gap-3 cursor-pointer pastel-stagger transition active:scale-[0.985]" style="--stagger-i:' + Math.min(idx, 12) + '" data-mf-open="' + esc(item.id) + '">' +
            '<div class="w-12 h-12 rounded-[16px] ' + vis.bg + " " + vis.fg + ' flex items-center justify-center shrink-0 overflow-hidden">' +
              getThumbHtml(item, vis) +
            '</div>' +
            '<div class="min-w-0 flex-1">' +
              '<p class="text-[14px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">' + safeName + '</p>' +
              '<p class="text-[12px] font-semibold text-[#5C506B] dark:text-[#C5B9DA] truncate tabular-nums mt-0.5">' + metaLine + '</p>' +
            '</div>' +
            '<button type="button" data-mf-menu="' + esc(item.id) + '" aria-label="Actions for ' + safeName + '" class="w-11 h-11 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#5C506B] dark:text-[#C5B9DA] inline-flex items-center justify-center shrink-0 transition">' +
              '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/><circle cx="5" cy="12" r="1.3"/></svg>' +
            '</button>' +
          '</div>'
        );
      }).join("");
    } else {
      listWrap.className = "space-y-2.5";
      listWrap.innerHTML = filtered.map(function(item, idx) {
        const vis = getCategoryVisual(item);
        const safeName = esc(item.name);
        const metaLine = esc(item.toolLabel || "ONEORA") + " · " + esc(formatBytes(item.size)) + " · " + esc(formatRelDate(item.createdAt));
        return (
          '<div class="pastel-swipe-row pastel-stagger" style="--stagger-i:' + Math.min(idx, 12) + '" data-mf-swipe-row="' + esc(item.id) + '">' +
            '<div class="pastel-swipe-actions" aria-label="File actions">' +
              '<button type="button" data-mf-act="share" data-mf-id="' + esc(item.id) + '" class="pastel-swipe-btn is-share" aria-label="Share ' + safeName + '">' +
                '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>' +
                '<span>Share</span>' +
              '</button>' +
              '<button type="button" data-mf-act="vault" data-mf-id="' + esc(item.id) + '" class="pastel-swipe-btn is-open" aria-label="Save to Private Vault">' +
                '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg>' +
                '<span>Vault</span>' +
              '</button>' +
              '<button type="button" data-mf-act="delete" data-mf-id="' + esc(item.id) + '" class="pastel-swipe-btn is-delete" aria-label="Delete ' + safeName + '">' +
                '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>' +
                '<span>Delete</span>' +
              '</button>' +
            '</div>' +
            '<div class="pastel-swipe-card cursor-pointer" data-mf-open="' + esc(item.id) + '">' +
              '<div class="flex items-center gap-3 min-w-0 flex-1">' +
                '<div class="w-11 h-11 rounded-[14px] ' + vis.bg + " " + vis.fg + ' flex items-center justify-center shrink-0 overflow-hidden">' +
                  getThumbHtml(item, vis) +
                '</div>' +
                '<div class="min-w-0 flex-1">' +
                  '<div class="text-[14px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">' + safeName + '</div>' +
                  '<div class="text-[12px] font-semibold text-[#5C506B] dark:text-[#C5B9DA] tabular-nums truncate mt-0.5">' + metaLine + '</div>' +
                '</div>' +
              '</div>' +
              '<button type="button" data-mf-menu="' + esc(item.id) + '" aria-label="More actions for ' + safeName + '" class="w-11 h-11 rounded-full bg-[var(--oneora-bg)] border border-[var(--oneora-border)] text-[#5C506B] dark:text-[#C5B9DA] inline-flex items-center justify-center shrink-0">' +
                '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/><circle cx="5" cy="12" r="1.3"/></svg>' +
              '</button>' +
            '</div>' +
          '</div>'
        );
      }).join("");
      bindListSwipeGestures(listWrap);
    }

    listWrap.querySelectorAll("[data-mf-menu]").forEach(function(btn) {
      btn.addEventListener("click", function(e) {
        e.stopPropagation();
        haptic("light");
        openActionSheet(btn.getAttribute("data-mf-menu"));
      });
    });

    listWrap.querySelectorAll("[data-mf-open]").forEach(function(card) {
      card.addEventListener("click", function(e) {
        if (e.target && e.target.closest && e.target.closest("button")) return;
        haptic("light");
        openFileItem(card.getAttribute("data-mf-open"));
      });
    });

    listWrap.querySelectorAll("[data-mf-act]").forEach(function(btn) {
      btn.addEventListener("click", function(e) {
        e.stopPropagation();
        const id = btn.getAttribute("data-mf-id");
        const act = btn.getAttribute("data-mf-act");
        handleFileAction(id, act);
      });
    });
  }

  function bindListSwipeGestures(container) {
    const rows = Array.from(container.querySelectorAll("[data-mf-swipe-row]"));
    function closeAll(except) {
      rows.forEach(function(r) {
        if (r !== except) {
          r.classList.remove("is-open", "is-dragging");
          const c = r.querySelector(".pastel-swipe-card");
          if (c) c.style.transform = "";
        }
      });
    }
    rows.forEach(function(row) {
      const card = row.querySelector(".pastel-swipe-card");
      if (!card) return;
      let startX = 0, startY = 0, offset = 0, dragging = false, axis = null;
      card.addEventListener("pointerdown", function(e) {
        if (e.target.closest("button")) return;
        startX = e.clientX;
        startY = e.clientY;
        offset = row.classList.contains("is-open") ? -196 : 0;
        dragging = true;
        axis = null;
      });
      card.addEventListener("pointermove", function(e) {
        if (!dragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (!axis) {
          if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
          axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
          if (axis === "y") {
            dragging = false;
            return;
          }
          closeAll(row);
          row.classList.add("is-dragging");
        }
        const nextX = Math.max(-210, Math.min(0, offset + dx));
        card.style.transform = "translateX(" + nextX + "px)";
      });
      function finish(e) {
        if (!dragging) return;
        dragging = false;
        row.classList.remove("is-dragging");
        if (axis !== "x") return;
        const finalX = offset + (e.clientX - startX);
        card.style.transform = "";
        if (finalX < -64) {
          row.classList.add("is-open");
          haptic("select");
        } else {
          row.classList.remove("is-open");
        }
      }
      card.addEventListener("pointerup", finish);
      card.addEventListener("pointercancel", finish);
    });
  }

  function syncToolbarUi() {
    document.querySelectorAll("[data-mf-filter]").forEach(function(btn) {
      const act = btn.getAttribute("data-mf-filter") === state.filter;
      btn.classList.toggle("is-active", act);
      btn.setAttribute("aria-pressed", act ? "true" : "false");
    });

    const seg = document.getElementById("myFilesViewSegment");
    if (seg) {
      seg.setAttribute("data-active-view", state.viewMode);
      seg.querySelectorAll("[data-mf-view]").forEach(function(b) {
        const active = b.getAttribute("data-mf-view") === state.viewMode;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
    }
  }

  async function openFileItem(id) {
    const rec = (await dbGet(id)) || state.files.find(function(x) { return x.id === id; });
    if (!rec) return;
    const isPdf = rec.mimeType === "application/pdf" || /\.pdf$/i.test(rec.name || "");

    if (rec.data) {
      if (isPdf && typeof global._openPdfBytesInReader === "function") {
        try {
          await global._openPdfBytesInReader(new Uint8Array(rec.data), rec.name);
          return;
        } catch (err) {}
      }
      openPreviewModal(rec);
      return;
    }

    if (rec.toolId && document.getElementById(rec.toolId) && typeof global.openOneoraTool === "function") {
      global.openOneoraTool(rec.toolId);
    } else {
      toast("File Metadata Only", "This large file was saved directly to Downloads.", "info");
    }
  }

  function openPreviewModal(rec) {
    const modal = document.getElementById("myFilesPreviewModal");
    const titleEl = document.getElementById("myFilesPreviewTitle");
    const metaEl = document.getElementById("myFilesPreviewMeta");
    const bodyEl = document.getElementById("myFilesPreviewBody");
    if (!modal || !bodyEl) return;

    closePreviewModal(false);
    activePreviewFileId = rec.id;
    if (titleEl) titleEl.textContent = rec.name || "File Preview";
    if (metaEl) metaEl.textContent = (rec.toolLabel || "ONEORA") + " · " + formatBytes(rec.size);

    const blob = new Blob([rec.data], { type: rec.mimeType || "application/octet-stream" });
    activePreviewObjectUrl = URL.createObjectURL(blob);

    if ((rec.mimeType || "").startsWith("image/")) {
      bodyEl.innerHTML = '<img src="' + activePreviewObjectUrl + '" alt="' + esc(rec.name) + '" class="max-w-full max-h-[62vh] mx-auto rounded-2xl shadow-sm object-contain" />';
    } else if (rec.mimeType === "application/pdf" || /\.pdf$/i.test(rec.name || "")) {
      bodyEl.innerHTML = '<canvas id="myFilesPdfPreviewCanvas" class="max-w-full mx-auto rounded-xl shadow bg-white"></canvas>';
      if (global.pdfjsLib) {
        global.pdfjsLib.getDocument({ data: new Uint8Array(rec.data) }).promise.then(function(pdfDoc) {
          return pdfDoc.getPage(1);
        }).then(function(pg) {
          const vp = pg.getViewport({ scale: 1.4 });
          const canvas = document.getElementById("myFilesPdfPreviewCanvas");
          if (!canvas) return;
          canvas.width = vp.width;
          canvas.height = vp.height;
          return pg.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
        }).catch(function() {
          bodyEl.innerHTML = '<p class="text-xs text-[#5C506B] dark:text-[#C5B9DA] text-center py-8">PDF ready. Tap Share or Download below.</p>';
        });
      }
    } else if ((rec.mimeType || "").startsWith("text/") || /\.(csv|txt|json)$/i.test(rec.name || "")) {
      blob.text().then(function(txt) {
        bodyEl.innerHTML = '<pre class="text-xs font-mono whitespace-pre-wrap text-[#2B2236] dark:text-[#F5EEFF] p-3 bg-[var(--oneora-bg)] rounded-2xl max-h-[55vh] overflow-auto">' + esc(txt.slice(0, 12000)) + "</pre>";
      });
    } else {
      bodyEl.innerHTML = '<div class="py-10 text-center space-y-2"><p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + esc(rec.name) + '</p><p class="text-xs font-medium text-[#5C506B] dark:text-[#C5B9DA]">Ready on device · Use Share or Download below.</p></div>';
    }

    modal.classList.remove("hidden");
    modal.classList.add("flex");
    if (global.OneoraNav) {
      global.OneoraNav.push("modal:myFilesPreviewModal", function() { closePreviewModal(); }, { kind: "modal", elementId: "myFilesPreviewModal" });
    }
  }

  function closePreviewModal(revokeOnly) {
    if (activePreviewObjectUrl) {
      try { URL.revokeObjectURL(activePreviewObjectUrl); } catch (e) {}
      activePreviewObjectUrl = null;
    }
    if (revokeOnly === false) return;
    if (global.OneoraNav) global.OneoraNav.remove("modal:myFilesPreviewModal");
    const modal = document.getElementById("myFilesPreviewModal");
    if (modal) {
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    }
    activePreviewFileId = null;
  }

  function openActionSheet(id) {
    const rec = state.files.find(function(x) { return x.id === id; });
    if (!rec) return;
    activeMenuFileId = id;
    const sheet = document.getElementById("myFilesActionSheet");
    const nameEl = document.getElementById("myFilesSheetFileName");
    const metaEl = document.getElementById("myFilesSheetFileMeta");
    if (nameEl) nameEl.textContent = rec.name;
    if (metaEl) metaEl.textContent = (rec.toolLabel || "ONEORA") + " · " + formatBytes(rec.size);
    if (sheet) {
      if (global.OneoraSheets && typeof global.OneoraSheets.open === "function") {
        global.OneoraSheets.open(sheet, { haptic: "light", onClose: closeActionSheet });
      } else {
        sheet.classList.remove("hidden");
        sheet.classList.add("flex");
      }
    }
  }

  function closeActionSheet() {
    const sheet = document.getElementById("myFilesActionSheet");
    if (!sheet) return;
    if (global.OneoraSheets && typeof global.OneoraSheets.close === "function") {
      global.OneoraSheets.close(sheet);
    } else {
      sheet.classList.add("hidden");
      sheet.classList.remove("flex");
    }
  }

  function openRenameModal(id) {
    const rec = state.files.find(function(x) { return x.id === id; });
    if (!rec) return;
    activeRenameFileId = id;
    const modal = document.getElementById("myFilesRenameModal");
    const input = document.getElementById("myFilesRenameInput");
    if (input) input.value = rec.name || "";
    if (modal) {
      modal.classList.remove("hidden");
      modal.classList.add("flex");
      if (global.OneoraNav) {
        global.OneoraNav.push("modal:myFilesRenameModal", closeRenameModal, { kind: "modal", elementId: "myFilesRenameModal" });
      }
      setTimeout(function() {
        if (input) {
          input.focus();
          input.select();
        }
      }, 60);
    }
  }

  function closeRenameModal() {
    if (global.OneoraNav) global.OneoraNav.remove("modal:myFilesRenameModal");
    const modal = document.getElementById("myFilesRenameModal");
    if (modal) {
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    }
    activeRenameFileId = null;
  }

  async function saveRenamedFile() {
    if (!activeRenameFileId) return;
    const input = document.getElementById("myFilesRenameInput");
    const nextName = input ? input.value.trim() : "";
    if (!nextName) {
      toast("Enter File Name", "Please provide a valid file name.", "error");
      return;
    }
    const rec = await dbGet(activeRenameFileId);
    if (rec) {
      rec.name = nextName;
      await dbPut(rec);
    }
    closeRenameModal();
    haptic("success");
    await refresh();
    toast("File Renamed", 'Renamed to "' + nextName + '".', "success");
  }

  async function handleFileAction(id, action) {
    const rec = (await dbGet(id)) || state.files.find(function(x) { return x.id === id; });
    if (!rec) return;

    if (action === "open") {
      await openFileItem(id);
      return;
    }

    if (action === "rename") {
      openRenameModal(id);
      return;
    }

    if (action === "share") {
      if (rec.data) {
        const blob = new Blob([rec.data], { type: rec.mimeType || "application/octet-stream" });
        if (typeof global.shareFile === "function") {
          await global.shareFile(blob, rec.name, {
            title: rec.name,
            mimeType: rec.mimeType || "application/octet-stream",
            fromMyFiles: true
          });
          return;
        }
        if (global.utils && typeof global.utils.downloadBlob === "function") {
          global.utils.downloadBlob(blob, rec.name, { fromMyFiles: true });
          return;
        }
      }
      if (navigator.share) {
        navigator.share({ title: rec.name, text: rec.name + " (" + formatBytes(rec.size) + ")" }).catch(function() {});
      } else {
        toast("Ready on Device", "Open Downloads/ONEORA to share large files.", "info");
      }
      return;
    }

    if (action === "download") {
      if (!rec.data) {
        toast("Already Saved", "This file is saved in your Downloads folder.", "info");
        return;
      }
      const blob = new Blob([rec.data], { type: rec.mimeType || "application/octet-stream" });
      if (global.utils && typeof global.utils.downloadBlob === "function") {
        global.utils.downloadBlob(blob, rec.name, { fromMyFiles: true });
        toast("Saved", 'Downloaded "' + rec.name + '".', "success");
      }
      return;
    }

    if (action === "vault") {
      if (!rec.data) {
        toast("File Too Large for Preview Cache", "Import this file directly from Downloads into Private Vault.", "info");
        return;
      }
      if (typeof global.saveBlobToOneoraVault === "function") {
        const folder = rec.category === "image" ? "Personal" : (rec.category === "report" ? "Bills & Receipts" : "Study & Office");
        await global.saveBlobToOneoraVault(rec.data, rec.name, rec.mimeType || "application/pdf", folder);
        haptic("success");
      } else {
        toast("Vault Unavailable", "Open Private Vault to import files.", "error");
      }
      return;
    }

    if (action === "delete") {
      undoRecord = rec;
      await dbDelete(rec.id);
      haptic("light");
      await refresh();
      showUndoBar(rec);
    }
  }

  function showUndoBar(rec) {
    const bar = document.getElementById("myFilesUndoBar");
    const label = document.getElementById("myFilesUndoLabel");
    if (!bar) {
      toast("Deleted", '"' + (rec.name || "File") + '" removed.', "info");
      return;
    }
    if (undoTimer) clearTimeout(undoTimer);
    if (label) label.textContent = 'Deleted "' + (rec.name || "File") + '"';
    bar.classList.remove("hidden");
    bar.classList.add("flex");
    undoTimer = setTimeout(function() {
      hideUndoBar();
    }, 5200);
  }

  function hideUndoBar() {
    if (undoTimer) {
      clearTimeout(undoTimer);
      undoTimer = null;
    }
    const bar = document.getElementById("myFilesUndoBar");
    if (bar) {
      bar.classList.add("hidden");
      bar.classList.remove("flex");
    }
    undoRecord = null;
  }

  async function restoreDeletedFile() {
    if (!undoRecord) return;
    const rec = undoRecord;
    hideUndoBar();
    await dbPut(rec);
    haptic("success");
    await refresh();
    toast("Restored", '"' + (rec.name || "File") + '" returned to My Files.', "success");
  }

  async function refresh() {
    try {
      state.files = await dbGetAll();
    } catch (e) {
      state.files = [];
    }
    render();
  }

  function hookShareFile() {
    if (typeof global.shareFile === "function" && !global.shareFile._mfHooked) {
      const origShare = global.shareFile;
      const wrapped = function(blob, filename, options) {
        try {
          if (blob && !(options && options.fromMyFiles)) {
            recordFile(blob, filename, {
              mimeType: (options && options.mimeType) || (blob && blob.type),
              toolId: (options && options.toolId) || getActiveSectionId()
            });
          }
        } catch (e) {}
        return origShare.apply(this, arguments);
      };
      wrapped._mfHooked = true;
      global.shareFile = wrapped;
      if (global.OneoraNative) global.OneoraNative.shareFile = wrapped;
    }
  }

  function wireDom() {
    const searchInp = document.getElementById("myFilesSearchInput");
    const sortSel = document.getElementById("myFilesSortSelect");
    const viewSeg = document.getElementById("myFilesViewSegment");

    if (searchInp) {
      searchInp.addEventListener("input", function() {
        state.query = searchInp.value || "";
        render();
      });
    }

    document.querySelectorAll("[data-mf-filter]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        haptic("select");
        state.filter = btn.getAttribute("data-mf-filter") || "all";
        render();
      });
    });

    if (sortSel) {
      sortSel.addEventListener("change", function() {
        haptic("select");
        state.sort = sortSel.value || "date_desc";
        render();
      });
    }

    if (viewSeg) {
      viewSeg.addEventListener("click", function(e) {
        const opt = e.target && e.target.closest ? e.target.closest("[data-mf-view]") : null;
        if (!opt) return;
        const nextMode = opt.getAttribute("data-mf-view") === "list" ? "list" : "grid";
        if (nextMode === state.viewMode) return;
        haptic("select");
        state.viewMode = nextMode;
        try { localStorage.setItem(VIEW_MODE_KEY, nextMode); } catch (err) {}
        render();
      });
    }

    const undoBtn = document.getElementById("myFilesUndoBtn");
    if (undoBtn) undoBtn.addEventListener("click", restoreDeletedFile);

    const sheet = document.getElementById("myFilesActionSheet");
    const sheetClose = document.getElementById("myFilesSheetCloseBtn");
    if (sheetClose) sheetClose.addEventListener("click", closeActionSheet);
    if (sheet) {
      sheet.addEventListener("click", function(e) {
        if (e.target === sheet) closeActionSheet();
      });
      sheet.querySelectorAll("[data-mf-sheet-act]").forEach(function(btn) {
        btn.addEventListener("click", function() {
          const act = btn.getAttribute("data-mf-sheet-act");
          const id = activeMenuFileId;
          closeActionSheet();
          if (id && act) handleFileAction(id, act);
        });
      });
    }

    const renModal = document.getElementById("myFilesRenameModal");
    const renSave = document.getElementById("myFilesRenameSaveBtn");
    const renCancel = document.getElementById("myFilesRenameCancelBtn");
    const renInput = document.getElementById("myFilesRenameInput");
    if (renSave) renSave.addEventListener("click", saveRenamedFile);
    if (renCancel) renCancel.addEventListener("click", closeRenameModal);
    if (renModal) {
      renModal.addEventListener("click", function(e) {
        if (e.target === renModal) closeRenameModal();
      });
    }
    if (renInput) {
      renInput.addEventListener("keydown", function(e) {
        if (e.key === "Enter") {
          e.preventDefault();
          saveRenamedFile();
        }
      });
    }

    const prevClose = document.getElementById("myFilesPreviewCloseBtn");
    const prevModal = document.getElementById("myFilesPreviewModal");
    const prevShare = document.getElementById("myFilesPreviewShareBtn");
    const prevVault = document.getElementById("myFilesPreviewVaultBtn");
    if (prevClose) prevClose.addEventListener("click", function() { closePreviewModal(true); });
    if (prevModal) {
      prevModal.addEventListener("click", function(e) {
        if (e.target === prevModal) closePreviewModal(true);
      });
    }
    if (prevShare) {
      prevShare.addEventListener("click", function() {
        if (activePreviewFileId) handleFileAction(activePreviewFileId, "share");
      });
    }
    if (prevVault) {
      prevVault.addEventListener("click", function() {
        if (activePreviewFileId) handleFileAction(activePreviewFileId, "vault");
      });
    }
  }

  function init() {
    hookShareFile();
    wireDom();
    loadFilesListOnly();
  }

  global.OneoraMyFiles = {
    recordFile: recordFile,
    recordDataUrl: recordDataUrl,
    refresh: refresh,
    openFileItem: openFileItem,
    closeActionSheet: closeActionSheet,
    closeRenameModal: closeRenameModal,
    closePreviewModal: function() { closePreviewModal(true); }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
