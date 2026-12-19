var __defProp = Object.defineProperty;
var __getOwnPropSymbols = Object.getOwnPropertySymbols;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __propIsEnum = Object.prototype.propertyIsEnumerable;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __spreadValues = (a, b) => {
  for (var prop in b || (b = {}))
    if (__hasOwnProp.call(b, prop))
      __defNormalProp(a, prop, b[prop]);
  if (__getOwnPropSymbols)
    for (var prop of __getOwnPropSymbols(b)) {
      if (__propIsEnum.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    }
  return a;
};
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initLiveClock();
  initPdfMetadataModal();
  initPWA();
  initTabs();
  initHomeFilters();
  initPdfMerger();
  initExcelMerger();
  initPdfToExcel();
  initImageCompressor();
  initImageToPdf();
  initExcelCleaner();
  initPdfSplitter();
  initPdfCompressor();
  initPdfScanner();
  initOcrScanner();
  initImageConverter();
  initPdfOrganizer();
  initPdfWatermark();
  initPhotoResizer();
  initPdfSign();
  initIdCardMaker();
  initTextToPdf();
  initPdfMetadataTool();
  initPdfSigVerify();
  initPdfRepair();
  initPdfEdit();
  initPassportMaker();
});
const utils = {
  showLoader(text = "Processing securely...", colorClass = "text-indigo-600 dark:text-indigo-400") {
    const overlay = document.getElementById("loadingOverlay");
    const textEl = document.getElementById("loadingText");
    const spinner = document.getElementById("loadingSpinner");
    textEl.textContent = text;
    spinner.className = `loader-ring border-4 border-slate-200 dark:border-slate-700 rounded-full w-14 h-14 mb-4 ${colorClass}`;
    overlay.classList.remove("hidden");
    overlay.classList.add("flex");
    setTimeout(() => {
      overlay.classList.add("opacity-100");
    }, 10);
  },
  hideLoader() {
    const overlay = document.getElementById("loadingOverlay");
    overlay.classList.remove("opacity-100");
    setTimeout(() => {
      overlay.classList.add("hidden");
      overlay.classList.remove("flex");
    }, 200);
  },
  showToast(title, message, type = "success", duration = 2e3) {
    const toast = document.getElementById("toast");
    const icon = document.getElementById("toastIcon");
    if (!toast || !icon) return;
    document.getElementById("toastTitle").textContent = title;
    document.getElementById("toastMsg").textContent = message;
    toast.className = "fixed bottom-[88px] lg:bottom-6 left-1/2 -translate-x-1/2 z-[70] w-[calc(100%-2rem)] max-w-sm transform transition-all duration-200 translate-y-0 opacity-100 pointer-events-auto bg-white dark:bg-[#221C2E] shadow-2xl rounded-2xl p-3.5 flex items-start gap-3 border";
    if (type === "success") {
      toast.classList.add("border-emerald-300", "dark:border-emerald-700");
      icon.innerHTML = `<div class="bg-emerald-100 dark:bg-emerald-500/20 p-1.5 rounded-full"><svg class="text-emerald-600 dark:text-emerald-400 w-4 h-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg></div>`;
    } else if (type === "info") {
      toast.classList.add("border-sky-300", "dark:border-sky-700");
      icon.innerHTML = `<div class="bg-sky-100 dark:bg-sky-500/20 p-1.5 rounded-full"><svg class="text-sky-600 dark:text-sky-400 w-4 h-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg></div>`;
    } else {
      toast.classList.add("border-red-300", "dark:border-red-700");
      icon.innerHTML = `<div class="bg-red-100 dark:bg-red-500/20 p-1.5 rounded-full"><svg class="text-red-600 dark:text-red-400 w-4 h-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg></div>`;
    }
    clearTimeout(utils._toastTimer);
    utils._toastTimer = setTimeout(() => {
      toast.classList.remove("translate-y-0", "opacity-100", "pointer-events-auto");
      toast.classList.add("translate-y-4", "opacity-0", "pointer-events-none");
    }, Math.max(1200, Number(duration) || 2e3));
  },
  recordProcessedFile() {
    try {
      const current = parseInt(localStorage.getItem("oneora_processed_count") || "0", 10) || 0;
      const next = current + 1;
      localStorage.setItem("oneora_processed_count", String(next));
      const el = document.getElementById("homeStatsText");
      if (el) {
        el.textContent = `${next} file${next === 1 ? "" : "s"} processed locally`;
      }
      if (window.OneoraMotion && typeof window.OneoraMotion.refreshHomeCountUpStats === "function") {
        window.OneoraMotion.refreshHomeCountUpStats(false);
      }
    } catch (e) {
    }
  },
  downloadBlob(blob, filename) {
    utils.recordProcessedFile();
    const mimeType = (blob && blob.type) || "application/octet-stream";
    if (
      window.AndroidBridge &&
      blob &&
      blob.size > 4 * 1024 * 1024 &&
      typeof window.AndroidBridge.beginChunkedFileSave === "function" &&
      typeof window.AndroidBridge.appendChunkedFileSave === "function" &&
      typeof window.AndroidBridge.finishChunkedFileSave === "function"
    ) {
      (async () => {
        const token = "save_" + Date.now() + "_" + Math.floor(Math.random() * 1e6);
        try {
          const started = window.AndroidBridge.beginChunkedFileSave(token, filename, mimeType);
          if (!started) throw new Error("Chunked save init failed");
          const chunkBytes = 1536 * 1024; // 1.5 MB binary (~2 MB base64 per JNI call)
          for (let offset = 0; offset < blob.size; offset += chunkBytes) {
            const slice = blob.slice(offset, Math.min(blob.size, offset + chunkBytes));
            const b64 = await new Promise((resolve, reject) => {
              const r = new FileReader();
              r.onloadend = () => {
                const res = typeof r.result === "string" ? r.result : "";
                const comma = res.indexOf(",");
                resolve(comma >= 0 ? res.slice(comma + 1) : res);
              };
              r.onerror = () => reject(new Error("Chunk read failed"));
              r.readAsDataURL(slice);
            });
            const ok = window.AndroidBridge.appendChunkedFileSave(token, b64);
            if (!ok) throw new Error("Chunk write failed");
          }
          window.AndroidBridge.finishChunkedFileSave(token, filename, mimeType);
          try { document.dispatchEvent(new CustomEvent("oneora:taskcompleted", { detail: { source: "download_chunked", filename } })); } catch (e) {}
        } catch (err) {
          console.error("AndroidBridge chunked download failed:", err);
          utils.showToast("Download Error", "Could not save large file to Downloads.", "error");
        }
      })();
      return;
    }
    if (window.AndroidBridge && typeof window.AndroidBridge.saveBase64File === "function") {
      const reader = new FileReader();
      reader.onloadend = () => {
        try {
          const dataUrl = typeof reader.result === "string" ? reader.result : "";
          window.AndroidBridge.saveBase64File(dataUrl, filename, mimeType);
          try { document.dispatchEvent(new CustomEvent("oneora:taskcompleted", { detail: { source: "download_native", filename } })); } catch (e) {}
        } catch (err) {
          console.error("AndroidBridge download failed:", err);
          utils.showToast("Download Error", "Could not save file to Downloads.", "error");
        }
      };
      reader.readAsDataURL(blob);
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 100);
    try { document.dispatchEvent(new CustomEvent("oneora:taskcompleted", { detail: { source: "download_web", filename } })); } catch (e) {}
  },
  formatBytes(bytes, decimals = 2) {
    if (!+bytes) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
  },
  toLocalDateTimeInputValue(dateObj = /* @__PURE__ */ new Date()) {
    const d = dateObj instanceof Date && !isNaN(dateObj.getTime()) ? dateObj : /* @__PURE__ */ new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  },
  savePdfWithMetadata(pdfDocOrData, defaultFilename = "ONEORA_Document.pdf", defaultTitle = "", saveOptions = {}) {
    if (typeof window.__openPdfMetadataSaveModal === "function") {
      return window.__openPdfMetadataSaveModal(pdfDocOrData, defaultFilename, defaultTitle, saveOptions);
    }
    return (async () => {
      let bytes;
      if (pdfDocOrData instanceof Blob) {
        utils.downloadBlob(pdfDocOrData, defaultFilename);
        return { saved: true, filename: defaultFilename, blob: pdfDocOrData };
      }
      if (pdfDocOrData && typeof pdfDocOrData.save === "function") {
        bytes = await pdfDocOrData.save(saveOptions);
      } else {
        bytes = pdfDocOrData;
      }
      const blob = new Blob([bytes], { type: "application/pdf" });
      utils.downloadBlob(blob, defaultFilename);
      return { saved: true, filename: defaultFilename, blob };
    })();
  }
};
window.utils = utils;
function initLiveClock() {
  const desktopEl = document.getElementById("liveDateTimeDisplay");
  const mobileEl = document.getElementById("liveDateTimeMobile");
  if (!desktopEl && !mobileEl) return;
  const updateClock = () => {
    const now = /* @__PURE__ */ new Date();
    const i18n = window.OneoraI18n;
    const loc = i18n && i18n.getLocale ? i18n.getLocale() : "en-IN";
    const dateShort = now.toLocaleDateString(loc, {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
    const weekday = now.toLocaleDateString(loc, { weekday: "short" });
    const timeFull = now.toLocaleTimeString(loc, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true
    });
    const timeCompact = now.toLocaleTimeString(loc, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });
    if (desktopEl) {
      desktopEl.textContent = `${weekday}, ${dateShort} · ${timeFull}`;
    }
    if (mobileEl) {
      mobileEl.textContent = `${weekday}, ${dateShort} · ${timeCompact}`;
    }
  };
  updateClock();
  document.addEventListener("oneora:langchange", updateClock);
  setInterval(updateClock, 1e3);
}
function initPdfMetadataModal() {
  const modal = document.getElementById("pdfMetadataModal");
  const form = document.getElementById("pdfMetadataForm");
  const fileNameInput = document.getElementById("pdfMetaFileName");
  const titleInput = document.getElementById("pdfMetaTitle");
  const authorInput = document.getElementById("pdfMetaAuthor");
  const dateInput = document.getElementById("pdfMetaCreationDate");
  const subjectInput = document.getElementById("pdfMetaSubject");
  const cancelTopBtn = document.getElementById("pdfMetaCancelTopBtn");
  const cancelBtn = document.getElementById("pdfMetaCancelBtn");
  if (!modal || !form) return;
  let activeRequest = null;
  function closeModal(result) {
    if (window.OneoraNav) window.OneoraNav.remove("modal:pdfMetadataModal");
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    if (activeRequest) {
      const resolve = activeRequest.resolve;
      activeRequest = null;
      resolve(result);
    }
  }
  if (cancelTopBtn) cancelTopBtn.addEventListener("click", () => closeModal({ saved: false }));
  if (cancelBtn) cancelBtn.addEventListener("click", () => closeModal({ saved: false }));
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal({ saved: false });
  });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!activeRequest) return;
    const req = activeRequest;
    const rawName = (fileNameInput.value || req.defaultFilename || "Document.pdf").trim();
    const safeName = rawName.toLowerCase().endsWith(".pdf") ? rawName : `${rawName}.pdf`;
    const title = titleInput.value.trim();
    const author = authorInput.value.trim();
    const subject = subjectInput.value.trim();
    const dateVal = dateInput.value;
    const parsedDate = dateVal ? new Date(dateVal) : /* @__PURE__ */ new Date();
    const finalDate = !isNaN(parsedDate.getTime()) ? parsedDate : /* @__PURE__ */ new Date();
    if (author) {
      try {
        localStorage.setItem("oneora_default_author", author);
      } catch (e2) {
      }
    }
    if (window.OneoraNav) window.OneoraNav.remove("modal:pdfMetadataModal");
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    utils.showLoader("Applying PDF Metadata...", "text-indigo-600 dark:text-indigo-400");
    try {
      let pdfDoc = req.pdfDocOrData;
      if (!pdfDoc || typeof pdfDoc.save !== "function") {
        let buffer;
        if (pdfDoc instanceof Blob) {
          buffer = await pdfDoc.arrayBuffer();
        } else if (pdfDoc instanceof Uint8Array) {
          buffer = pdfDoc;
        } else {
          buffer = new Uint8Array(pdfDoc);
        }
        pdfDoc = await window.PDFLib.PDFDocument.load(buffer, { ignoreEncryption: true });
      }
      if (title) pdfDoc.setTitle(title);
      if (author) pdfDoc.setAuthor(author);
      if (subject) pdfDoc.setSubject(subject);
      pdfDoc.setCreator("ONEORA");
      pdfDoc.setProducer("ONEORA Offline Suite");
      pdfDoc.setCreationDate(finalDate);
      pdfDoc.setModificationDate(finalDate);
      const bytes = await pdfDoc.save(req.saveOptions || {});
      const blob = new Blob([bytes], { type: "application/pdf" });
      utils.downloadBlob(blob, safeName);
      const resolve = req.resolve;
      activeRequest = null;
      resolve({ saved: true, filename: safeName, blob });
    } catch (err) {
      console.error("Failed to save PDF with metadata:", err);
      utils.showToast("Error", "Could not apply PDF metadata. Saving standard copy...", "error");
      const resolve = req.resolve;
      activeRequest = null;
      resolve({ saved: false, error: err });
    } finally {
      utils.hideLoader();
    }
  });
  window.__openPdfMetadataSaveModal = (pdfDocOrData, defaultFilename = "Document.pdf", defaultTitle = "", saveOptions = {}) => {
    utils.hideLoader();
    return new Promise((resolve) => {
      if (activeRequest) {
        activeRequest.resolve({ saved: false });
      }
      activeRequest = { pdfDocOrData, defaultFilename, saveOptions, resolve };
      const cleanBase = (defaultFilename || "Document.pdf").replace(/\.pdf$/i, "");
      let savedAuthor = "ONEORA";
      try {
        savedAuthor = localStorage.getItem("oneora_default_author") || "ONEORA";
      } catch (e) {
      }
      let existingTitle = defaultTitle || cleanBase.replace(/[_-]+/g, " ");
      let existingAuthor = savedAuthor;
      let existingSubject = "";
      let existingDate = /* @__PURE__ */ new Date();
      if (pdfDocOrData && typeof pdfDocOrData.getTitle === "function") {
        try {
          if (pdfDocOrData.getTitle()) existingTitle = pdfDocOrData.getTitle();
          if (pdfDocOrData.getAuthor()) existingAuthor = pdfDocOrData.getAuthor();
          if (pdfDocOrData.getSubject()) existingSubject = pdfDocOrData.getSubject();
          const cDate = pdfDocOrData.getCreationDate();
          if (cDate instanceof Date && !isNaN(cDate.getTime())) existingDate = cDate;
        } catch (e) {
        }
      }
      fileNameInput.value = defaultFilename.toLowerCase().endsWith(".pdf") ? defaultFilename : `${defaultFilename}.pdf`;
      titleInput.value = existingTitle;
      authorInput.value = existingAuthor;
      dateInput.value = utils.toLocalDateTimeInputValue(existingDate);
      subjectInput.value = existingSubject;
      modal.classList.remove("hidden");
      modal.classList.add("flex");
      if (window.OneoraNav) {
        window.OneoraNav.push("modal:pdfMetadataModal", () => closeModal({ saved: false }), { kind: "modal", elementId: "pdfMetadataModal" });
      }
      setTimeout(() => titleInput.focus(), 60);
    });
  };
}
const PUBLISHED_APP_URL = "https://oneora.app";
window.onAndroidDownloadSuccess = (savedName) => {
  utils.showToast("Saved to Downloads", `${savedName} saved in Downloads/ONEORA.`);
};
window.onAndroidDownloadError = (msg) => {
  utils.showToast("Save Failed", msg || "Could not write file on device.", "error");
};
function initPWA() {
  const isAndroidApk = Boolean(window.AndroidBridge) || /ONEORAAndroid/i.test(navigator.userAgent);
  const isStandalone = isAndroidApk || window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const offlineBanner = document.getElementById("offlineBanner");
  function syncOnlineStatus() {
    if (!offlineBanner) return;
    if (navigator.onLine) {
      offlineBanner.classList.add("hidden");
    } else {
      offlineBanner.classList.remove("hidden");
    }
  }
  syncOnlineStatus();
  window.addEventListener("online", () => {
    syncOnlineStatus();
    utils.showToast("Back Online", "Checking for latest published updates...", "info");
    if ("serviceWorker" in navigator && navigator.serviceWorker.getRegistration) {
      navigator.serviceWorker.getRegistration().then((reg) => reg && reg.update().catch(() => {
      }));
    }
  });
  window.addEventListener("offline", syncOnlineStatus);
  const appEnvLabel = document.getElementById("appEnvLabel");
  const appHubModeText = document.getElementById("appHubModeText");
  if (isAndroidApk) {
    const ver = window.AndroidBridge && window.AndroidBridge.getAppVersion ? window.AndroidBridge.getAppVersion() : "1.0";
    if (appEnvLabel) appEnvLabel.textContent = `Android App v${ver} · Auto-Update`;
    if (appHubModeText) appHubModeText.textContent = `Running inside ONEORA Android App v${ver} · Auto-updates active`;
  } else if (isStandalone) {
    if (appEnvLabel) appEnvLabel.textContent = "Installed App · Offline Ready";
    if (appHubModeText) appHubModeText.textContent = "Running as Installed App · Offline ready";
  }
  let deferredPrompt = null;
  const installBtn = document.getElementById("installAppBtn");
  const hubInstallBtn = document.getElementById("appHubInstallPwaBtn");
  const hubIosGuide = document.getElementById("appHubIosGuide");
  if (isStandalone) {
    if (installBtn) installBtn.classList.add("hidden");
    if (hubInstallBtn) hubInstallBtn.classList.add("hidden");
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (!isStandalone && installBtn) {
      installBtn.classList.remove("hidden");
    }
  });
  async function triggerPwaInstall() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        if (installBtn) installBtn.classList.add("hidden");
        if (hubInstallBtn) hubInstallBtn.classList.add("hidden");
        utils.showToast("Installed", "ONEORA added to your home screen!");
      }
      deferredPrompt = null;
      return;
    }
    if (hubIosGuide) {
      hubIosGuide.classList.remove("hidden");
    }
    utils.showToast(
      isIOS ? "Install on iPhone / iPad" : "Install via Browser Menu",
      isIOS ? 'Tap Share in Safari, then choose "Add to Home Screen".' : 'Open browser menu (⋮) and tap "Install App" or "Add to Home Screen".',
      "info"
    );
  }
  if (installBtn) installBtn.addEventListener("click", triggerPwaInstall);
  if (hubInstallBtn) hubInstallBtn.addEventListener("click", triggerPwaInstall);
  window.addEventListener("appinstalled", () => {
    if (installBtn) installBtn.classList.add("hidden");
    if (hubInstallBtn) hubInstallBtn.classList.add("hidden");
  });
  const appShareModal = document.getElementById("appShareModal");
  const openAppHubBtn = document.getElementById("openAppHubBtn");
  const homeOpenAppHubBtn = document.getElementById("homeOpenAppHubBtn");
  const closeAppHubModal = document.getElementById("closeAppHubModal");
  const appHubLiveUrl = document.getElementById("appHubLiveUrl");
  const appHubCopyUrlBtn = document.getElementById("appHubCopyUrlBtn");
  const appHubShareBtn = document.getElementById("appHubShareBtn");
  if (appHubLiveUrl) {
    appHubLiveUrl.value = PUBLISHED_APP_URL;
  }
  function openAppHub() {
    if (!appShareModal) return;
    appShareModal.classList.remove("hidden");
    appShareModal.classList.add("flex");
    if (window.OneoraNav) {
      window.OneoraNav.push("modal:appShareModal", closeAppHub, { kind: "modal", elementId: "appShareModal" });
    }
  }
  function closeAppHub() {
    if (window.OneoraNav) window.OneoraNav.remove("modal:appShareModal");
    if (!appShareModal) return;
    appShareModal.classList.add("hidden");
    appShareModal.classList.remove("flex");
  }
  if (openAppHubBtn) openAppHubBtn.addEventListener("click", openAppHub);
  if (homeOpenAppHubBtn) homeOpenAppHubBtn.addEventListener("click", openAppHub);
  if (closeAppHubModal) closeAppHubModal.addEventListener("click", closeAppHub);
  if (appShareModal) {
    appShareModal.addEventListener("click", (e) => {
      if (e.target === appShareModal) closeAppHub();
    });
  }
  if (appHubCopyUrlBtn) {
    appHubCopyUrlBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(PUBLISHED_APP_URL);
        utils.showToast("Link Copied", "Share this link on WhatsApp — it always loads the latest update.");
      } catch (e) {
        if (appHubLiveUrl) {
          appHubLiveUrl.select();
          document.execCommand("copy");
        }
        utils.showToast("Link Ready", "Copied published app URL.");
      }
    });
  }
  if (appHubShareBtn) {
    appHubShareBtn.addEventListener("click", async () => {
      const shareTitle = "ONEORA — One App, More Possibilities";
      const shareMessage = `Try ONEORA for offline PDF, Image, Office, Daily Planner, Money Manager & Multilingual AI: ${PUBLISHED_APP_URL}`;
      if (window.AndroidBridge && typeof window.AndroidBridge.shareText === "function") {
        window.AndroidBridge.shareText(shareTitle, shareMessage);
        return;
      }
      if (navigator.share) {
        try {
          await navigator.share({
            title: shareTitle,
            text: "Documents, Daily Planner, Personal Finance & Multilingual AI — all in ONEORA:",
            url: PUBLISHED_APP_URL
          });
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
      }
      try {
        await navigator.clipboard.writeText(PUBLISHED_APP_URL);
        utils.showToast("Link Copied", "Paste and share ONEORA anywhere!");
      } catch (e) {
        utils.showToast("Share Link", PUBLISHED_APP_URL, "info");
      }
    });
  }
}
const scanSettings = {
  pageSize: "a4",
  // 'fit', 'a4', 'letter'
  qualityMode: "high",
  // 'standard' (1800px/0.92), 'high' (2200px/0.94), 'original' (2800px/0.95)
  quality: 0.94,
  exportFormat: "jpeg",
  // 'jpeg' or 'png'
  searchablePdf: false,
  // Optional offline OCR invisible text layer
  autoMagic: "magic",
  // 'magic' (Auto Clean default), 'color', 'gray', 'bw', 'original'
  autoCrop: true,
  autoCapture: false,
  scanMode: "document"
  // 'document', 'idcard', 'book', 'photo'
};
try {
  const savedScanPrefs = JSON.parse(localStorage.getItem("oneora_scan_prefs_v1") || "null");
  if (savedScanPrefs && typeof savedScanPrefs === "object") {
    if (["a4", "letter", "fit"].indexOf(savedScanPrefs.pageSize) !== -1) scanSettings.pageSize = savedScanPrefs.pageSize;
    if (["standard", "high", "original"].indexOf(savedScanPrefs.qualityMode) !== -1) {
      scanSettings.qualityMode = savedScanPrefs.qualityMode;
      scanSettings.quality = savedScanPrefs.qualityMode === "original" ? 0.96 : savedScanPrefs.qualityMode === "high" ? 0.95 : 0.92;
    }
    if (["jpeg", "png"].indexOf(savedScanPrefs.exportFormat) !== -1) scanSettings.exportFormat = savedScanPrefs.exportFormat;
    if (typeof savedScanPrefs.searchablePdf === "boolean") scanSettings.searchablePdf = savedScanPrefs.searchablePdf;
    if (["original", "magic", "color", "gray", "bw"].indexOf(savedScanPrefs.autoMagic) !== -1) scanSettings.autoMagic = savedScanPrefs.autoMagic;
    if (typeof savedScanPrefs.autoCrop === "boolean") scanSettings.autoCrop = savedScanPrefs.autoCrop;
    if (typeof savedScanPrefs.autoCapture === "boolean") scanSettings.autoCapture = savedScanPrefs.autoCapture;
    if (["document", "idcard", "book", "photo"].indexOf(savedScanPrefs.scanMode) !== -1) scanSettings.scanMode = savedScanPrefs.scanMode;
  }
} catch (e) {}
const scanWorkerBridge = /* @__PURE__ */ (() => {
  let worker = null;
  let seq = 1;
  let cvInitStarted = false;
  let cvReadyState = { ready: false, engine: "purejs" };
  const pending = {};
  const eventListeners = {};
  function emitEvent(name, data) {
    const list = eventListeners[name];
    if (!list || !list.length) return;
    list.forEach(function(fn) {
      try { fn(data); } catch (e) {}
    });
  }
  function getWorker() {
    if (worker) return worker;
    if (typeof Worker === "undefined") return null;
    try {
      worker = new Worker("./scanner-worker.js");
      worker.onmessage = function(ev) {
        const msg = ev.data || {};
        if (msg.event) {
          emitEvent(msg.event, msg.data || {});
          return;
        }
        const cb = pending[msg.id];
        if (!cb) return;
        delete pending[msg.id];
        if (msg.ok) cb.resolve(msg.result);
        else cb.reject(new Error(msg.error || "Scanner worker error"));
      };
      worker.onerror = function() {
        Object.keys(pending).forEach(function(k) {
          pending[k].reject(new Error("Scanner worker unavailable"));
          delete pending[k];
        });
        try {
          worker.terminate();
        } catch (e) {
        }
        worker = null;
        cvInitStarted = false;
      };
      return worker;
    } catch (e) {
      return null;
    }
  }
  function call(cmd, payload, transferables, timeoutMs) {
    return new Promise(function(resolve, reject) {
      const w = getWorker();
      if (!w) return reject(new Error("Worker unsupported"));
      const id = seq++;
      const timer = setTimeout(function() {
        if (pending[id]) {
          delete pending[id];
          reject(new Error("Worker timeout"));
        }
      }, timeoutMs || 25000);
      pending[id] = {
        resolve: function(v) {
          clearTimeout(timer);
          resolve(v);
        },
        reject: function(e) {
          clearTimeout(timer);
          reject(e);
        }
      };
      try {
        w.postMessage({ id, cmd, payload }, transferables || []);
      } catch (err) {
        clearTimeout(timer);
        delete pending[id];
        reject(err);
      }
    });
  }
  return {
    call: call,
    onEvent: function(eventName, fn) {
      if (!eventListeners[eventName]) eventListeners[eventName] = [];
      eventListeners[eventName].push(fn);
      return function() {
        const idx = eventListeners[eventName].indexOf(fn);
        if (idx !== -1) eventListeners[eventName].splice(idx, 1);
      };
    },
    getEngineStatus: function() {
      return cvReadyState;
    },
    initOpenCV: function() {
      if (cvReadyState.ready) return Promise.resolve(cvReadyState);
      if (cvInitStarted) return call("status", {}, [], 5000).catch(function() { return cvReadyState; });
      cvInitStarted = true;
      return call("initOpenCV", {}, [], 25000).then(function(res) {
        if (res) cvReadyState = res;
        return cvReadyState;
      }).catch(function() {
        cvReadyState = { ready: false, engine: "purejs" };
        return cvReadyState;
      });
    }
  };
})();
const cvUtils = {
  isReady: () => (typeof cv !== "undefined" && cv.Mat) || Boolean(scanWorkerBridge.getEngineStatus().ready),
  // Variance of Laplacian sharpness check via Web Worker (~320px copy)
  measureSharpnessAsync: async (imageOrCanvas) => {
    try {
      const natW = imageOrCanvas.naturalWidth || imageOrCanvas.videoWidth || imageOrCanvas.width;
      const natH = imageOrCanvas.naturalHeight || imageOrCanvas.videoHeight || imageOrCanvas.height;
      if (!natW || !natH) return { variance: 0, isBlurry: true };
      const scale = Math.min(1, 320 / Math.max(natW, natH));
      const dw = Math.max(64, Math.round(natW * scale));
      const dh = Math.max(64, Math.round(natH * scale));
      const c = document.createElement("canvas");
      c.width = dw;
      c.height = dh;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(imageOrCanvas, 0, 0, dw, dh);
      const imgData = ctx.getImageData(0, 0, dw, dh);
      const buf = imgData.data.buffer;
      const res = await scanWorkerBridge.call("measureSharpness", { rgba: buf, width: dw, height: dh }, [buf], 5000);
      if (res && typeof res.variance === "number") return res;
    } catch (e) {}
    return { variance: 100, isBlurry: false };
  },
  // Off-thread multi-strategy edge detection on ~720px copy (full-res stays untouched!)
  detectDocumentCornersAsync: async (imageElement, opts) => {
    const options = opts || {};
    const targetDim = options.maxDim || 720;
    try {
      const natW = imageElement.naturalWidth || imageElement.videoWidth || imageElement.width;
      const natH = imageElement.naturalHeight || imageElement.videoHeight || imageElement.height;
      const scale = Math.min(1, targetDim / Math.max(natW, natH));
      const dw = Math.max(64, Math.round(natW * scale));
      const dh = Math.max(64, Math.round(natH * scale));
      const c = document.createElement("canvas");
      c.width = dw;
      c.height = dh;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(imageElement, 0, 0, dw, dh);
      const imgData = ctx.getImageData(0, 0, dw, dh);
      const buf = imgData.data.buffer;
      const res = await scanWorkerBridge.call("detectEdges", { rgba: buf, width: dw, height: dh, fast: Boolean(options.fast) }, [buf], 12000);
      if (res && Array.isArray(res.corners) && res.corners.length === 4) {
        return {
          corners: cvUtils.orderPoints(res.corners),
          confidence: typeof res.confidence === "number" ? res.confidence : 0.7,
          detected: Boolean(res.detected),
          lowConfidence: Boolean(res.lowConfidence),
          partialPage: Boolean(res.partialPage),
          hint: res.hint || "",
          skewDeg: res.skewDeg || 0,
          isFullPage: Boolean(res.isFullPage),
          strategy: res.strategy || "worker",
          engine: res.engine || "purejs"
        };
      }
    } catch (e) {
    }
    const fbCorners = cvUtils.detectDocumentCorners(imageElement);
    return {
      corners: fbCorners,
      confidence: 0.35,
      detected: false,
      lowConfidence: true,
      partialPage: false,
      hint: "",
      skewDeg: 0,
      isFullPage: false,
      strategy: "sync-fallback",
      engine: "purejs"
    };
  },
  // Fast off-thread enhance-only pass on an already-warped canvas (instant filter & slider updates)
  enhanceCanvasAsync: async (warpedCanvas, opts) => {
    const options = opts || {};
    const filter = options.filter || "magic";
    const brightness = Number(options.brightness) || 0;
    const contrast = Number(options.contrast) || 0;
    const sharpness = Number(options.sharpness) || 0;
    const fastPreview = Boolean(options.fastPreview);
    if (filter === "original" && brightness === 0 && contrast === 0 && sharpness === 0) {
      const out = document.createElement("canvas");
      out.width = warpedCanvas.width;
      out.height = warpedCanvas.height;
      out.getContext("2d").drawImage(warpedCanvas, 0, 0);
      return out;
    }
    try {
      const w = warpedCanvas.width;
      const h = warpedCanvas.height;
      const sctx = warpedCanvas.getContext("2d", { willReadFrequently: true });
      const imgData = sctx.getImageData(0, 0, w, h);
      const buf = imgData.data.buffer;
      const res = await scanWorkerBridge.call("enhanceOnly", {
        rgba: buf,
        width: w,
        height: h,
        filter,
        brightness,
        contrast,
        sharpness,
        fastPreview
      }, [buf], 15000);
      if (res && res.rgba && res.width && res.height) {
        const outCanvas = document.createElement("canvas");
        outCanvas.width = res.width;
        outCanvas.height = res.height;
        const octx = outCanvas.getContext("2d");
        octx.putImageData(new ImageData(new Uint8ClampedArray(res.rgba), res.width, res.height), 0, 0);
        return outCanvas;
      }
    } catch (e) {}
    return cvUtils.enhanceScanCanvas(warpedCanvas, filter, { brightness, contrast, sharpness }, Math.max(warpedCanvas.width, warpedCanvas.height));
  },
  // Off-thread perspective warp + hue-preserving filter + auto-rotate
  warpAndEnhanceAsync: async (imageElement, corners, opts) => {
    const options = opts || {};
    const maxDim = Math.max(800, options.maxDim || 2400);
    const filter = options.filter || "magic";
    const brightness = Number(options.brightness) || 0;
    const contrast = Number(options.contrast) || 0;
    const sharpness = Number(options.sharpness) || 0;
    const isFull = Boolean(options.isFullPage);
    const scanMode = options.scanMode || "document";
    const trimEdge = options.trimEdge !== false;
    const autoRotate = Boolean(options.autoRotate);
    const fastPreview = Boolean(options.fastPreview);
    const returnWarped = Boolean(options.returnWarped);
    try {
      const natW = imageElement.naturalWidth || imageElement.width;
      const natH = imageElement.naturalHeight || imageElement.height;
      const caps = window.OneoraCapabilities;
      const maxPixels = caps && caps.maxSafeCanvasPixels ? caps.maxSafeCanvasPixels : 14 * 1024 * 1024;
      if (isFull && filter === "original" && brightness === 0 && contrast === 0 && sharpness === 0 && !autoRotate) {
        let outW = natW;
        let outH = natH;
        const longEdge = Math.max(outW, outH);
        if (longEdge > maxDim) {
          const r = maxDim / longEdge;
          outW = Math.round(outW * r);
          outH = Math.round(outH * r);
        }
        if (outW * outH > maxPixels) {
          const r2 = Math.sqrt(maxPixels / (outW * outH));
          outW = Math.round(outW * r2);
          outH = Math.round(outH * r2);
        }
        const outCanvas = document.createElement("canvas");
        outCanvas.width = Math.max(64, outW);
        outCanvas.height = Math.max(64, outH);
        const octx = outCanvas.getContext("2d");
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = "high";
        octx.drawImage(imageElement, 0, 0, outCanvas.width, outCanvas.height);
        outCanvas._autoRotationSteps = 0;
        if (returnWarped) {
          const wCopy = document.createElement("canvas");
          wCopy.width = outCanvas.width;
          wCopy.height = outCanvas.height;
          wCopy.getContext("2d").drawImage(outCanvas, 0, 0);
          outCanvas._warpedCanvas = wCopy;
        }
        return outCanvas;
      }
      // Scale source proportionally for preview (avoid copying 35MB 3200px buffer for a 1200px preview!)
      let srcW = natW;
      let srcH = natH;
      const srcLong = Math.max(srcW, srcH);
      const srcLimit = fastPreview
        ? Math.min(2048, Math.max(maxDim, Math.round(maxDim * 1.35)))
        : Math.min(4096, Math.max(maxDim, 3200));
      if (srcLong > srcLimit) {
        const sr = srcLimit / srcLong;
        srcW = Math.round(srcW * sr);
        srcH = Math.round(srcH * sr);
      }
      if (srcW * srcH > maxPixels) {
        const sr2 = Math.sqrt(maxPixels / (srcW * srcH));
        srcW = Math.round(srcW * sr2);
        srcH = Math.round(srcH * sr2);
      }
      const srcCanvas = document.createElement("canvas");
      srcCanvas.width = Math.max(64, srcW);
      srcCanvas.height = Math.max(64, srcH);
      const sctx = srcCanvas.getContext("2d", { willReadFrequently: true });
      sctx.imageSmoothingEnabled = true;
      sctx.imageSmoothingQuality = fastPreview ? "medium" : "high";
      sctx.drawImage(imageElement, 0, 0, srcCanvas.width, srcCanvas.height);
      const srcImgData = sctx.getImageData(0, 0, srcCanvas.width, srcCanvas.height);
      const srcBuf = srcImgData.data.buffer;
      srcCanvas.width = 0;
      srcCanvas.height = 0;
      const res = await scanWorkerBridge.call("warpAndEnhance", {
        rgba: srcBuf,
        srcW,
        srcH,
        corners,
        maxDim,
        filter,
        brightness,
        contrast,
        sharpness,
        scanMode,
        trimEdge,
        autoRotate,
        fastPreview,
        returnWarped
      }, [srcBuf], 30000);
      if (res && res.rgba && res.width && res.height) {
        const outCanvas = document.createElement("canvas");
        outCanvas.width = res.width;
        outCanvas.height = res.height;
        const octx = outCanvas.getContext("2d");
        const outData = new ImageData(new Uint8ClampedArray(res.rgba), res.width, res.height);
        octx.putImageData(outData, 0, 0);
        outCanvas._autoRotationSteps = res.autoRotationSteps || 0;
        if (res.warpedRgba) {
          const wCanvas = document.createElement("canvas");
          wCanvas.width = res.width;
          wCanvas.height = res.height;
          wCanvas.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(res.warpedRgba), res.width, res.height), 0, 0);
          outCanvas._warpedCanvas = wCanvas;
        }
        return outCanvas;
      }
    } catch (e) {
    }
    const warped = isFull ? (() => {
      const c = document.createElement("canvas");
      const natW = imageElement.naturalWidth || imageElement.width;
      const natH = imageElement.naturalHeight || imageElement.height;
      const r = Math.min(1, maxDim / Math.max(natW, natH));
      c.width = Math.max(64, Math.round(natW * r));
      c.height = Math.max(64, Math.round(natH * r));
      const ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(imageElement, 0, 0, c.width, c.height);
      return c;
    })() : cvUtils.warpPerspectiveFromCorners(imageElement, corners, maxDim);
    const outFb = cvUtils.enhanceScanCanvas(warped, filter, { brightness, contrast, sharpness }, maxDim);
    outFb._autoRotationSteps = 0;
    return outFb;
  },
  orderPoints: (pts) => {
    const arr = pts.map((p) => ({ x: p.x, y: p.y }));
    arr.sort((a, b) => a.x + a.y - (b.x + b.y));
    const tl = arr[0];
    const br = arr[3];
    const remain = [arr[1], arr[2]];
    remain.sort((a, b) => a.x - a.y - (b.x - b.y));
    const bl = remain[0];
    const tr = remain[1];
    return [tl, tr, br, bl];
  },
  defaultCorners: () => [
    { x: 0.03, y: 0.03 },
    { x: 0.97, y: 0.03 },
    { x: 0.97, y: 0.97 },
    { x: 0.03, y: 0.97 }
  ],
  // Pure-JS fallback paper-boundary detector (fast gradient + border contrast projection)
  detectDocumentCornersFallback: (img) => {
    try {
      const maxDim = 260;
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      const scale = Math.min(1, maxDim / Math.max(iw, ih));
      const w = Math.max(32, Math.round(iw * scale));
      const h = Math.max(32, Math.round(ih * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      let bgSum = 0;
      let bgCount = 0;
      const lum = new Float32Array(w * h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const l = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
          lum[y * w + x] = l;
          if (x < w * 0.04 || x > w * 0.96 || y < h * 0.04 || y > h * 0.96) {
            bgSum += l;
            bgCount++;
          }
        }
      }
      const bgMean = bgCount ? bgSum / bgCount : 120;
      let centerSum = 0;
      let centerCount = 0;
      for (let y = Math.floor(h * 0.25); y < Math.floor(h * 0.75); y++) {
        for (let x = Math.floor(w * 0.25); x < Math.floor(w * 0.75); x++) {
          centerSum += lum[y * w + x];
          centerCount++;
        }
      }
      const centerMean = centerCount ? centerSum / centerCount : 200;
      const contrastDiff = centerMean - bgMean;
      if (contrastDiff > 22) {
        const thresh = bgMean + contrastDiff * 0.42;
        const rowScore = new Float32Array(h);
        const colScore = new Float32Array(w);
        for (let y = 0; y < h; y++) {
          let hits = 0;
          for (let x = 0; x < w; x++) {
            if (lum[y * w + x] >= thresh) hits++;
          }
          rowScore[y] = hits / w;
        }
        for (let x = 0; x < w; x++) {
          let hits = 0;
          for (let y = 0; y < h; y++) {
            if (lum[y * w + x] >= thresh) hits++;
          }
          colScore[x] = hits / h;
        }
        let top = 0, bottom = h - 1, left = 0, right = w - 1;
        while (top < h * 0.35 && rowScore[top] < 0.28) top++;
        while (bottom > h * 0.65 && rowScore[bottom] < 0.28) bottom--;
        while (left < w * 0.35 && colScore[left] < 0.28) left++;
        while (right > w * 0.65 && colScore[right] < 0.28) right--;
        const areaRatio = (right - left) * (bottom - top) / (w * h);
        if (areaRatio > 0.2 && areaRatio < 0.96) {
          const padX = 8e-3;
          const padY = 8e-3;
          const x1 = Math.max(0, left / w - padX);
          const y1 = Math.max(0, top / h - padY);
          const x2 = Math.min(1, right / w + padX);
          const y2 = Math.min(1, bottom / h + padY);
          return [
            { x: x1, y: y1 },
            { x: x2, y: y1 },
            { x: x2, y: y2 },
            { x: x1, y: y2 }
          ];
        }
      }
    } catch (e) {
      console.warn("Fallback edge detection skipped:", e);
    }
    return cvUtils.defaultCorners();
  },
  // Multi-pass OpenCV document quadrilateral detector (normalized 0..1 TL, TR, BR, BL)
  detectDocumentCorners: (imageElement) => {
    if (!cvUtils.isReady()) {
      return cvUtils.detectDocumentCornersFallback(imageElement);
    }
    let src = null, processSrc = null, gray = null, closed = null, blurred = null, kernel = null, dilateKernel = null;
    try {
      src = cv.imread(imageElement);
      const maxDim = 720;
      let scale = 1;
      processSrc = new cv.Mat();
      if (src.cols > maxDim || src.rows > maxDim) {
        scale = Math.min(maxDim / src.cols, maxDim / src.rows);
        cv.resize(src, processSrc, new cv.Size(0, 0), scale, scale, cv.INTER_AREA);
      } else {
        processSrc = src.clone();
      }
      const imgArea = processSrc.cols * processSrc.rows;
      gray = new cv.Mat();
      cv.cvtColor(processSrc, gray, cv.COLOR_RGBA2GRAY, 0);
      kernel = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(7, 7));
      closed = new cv.Mat();
      cv.morphologyEx(gray, closed, cv.MORPH_CLOSE, kernel);
      blurred = new cv.Mat();
      cv.GaussianBlur(closed, blurred, new cv.Size(5, 5), 0, 0, cv.BORDER_DEFAULT);
      dilateKernel = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(3, 3));
      const thresholds = [[25, 90], [45, 140], [70, 200]];
      let bestScore = 0;
      let bestPts = null;
      for (const [low, high] of thresholds) {
        let edges = new cv.Mat();
        let dilated = new cv.Mat();
        let contours = new cv.MatVector();
        let hierarchy = new cv.Mat();
        try {
          cv.Canny(blurred, edges, low, high);
          cv.dilate(edges, dilated, dilateKernel);
          cv.findContours(dilated, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
          for (let i = 0; i < contours.size(); i++) {
            const cnt = contours.get(i);
            const area = cv.contourArea(cnt);
            const areaRatio = area / imgArea;
            if (areaRatio < 0.16 || areaRatio > 0.97) continue;
            const peri = cv.arcLength(cnt, true);
            const approx = new cv.Mat();
            cv.approxPolyDP(cnt, approx, 0.025 * peri, true);
            if (approx.rows === 4 && cv.isContourConvex(approx)) {
              const pts = [];
              for (let k = 0; k < 4; k++) {
                pts.push({
                  x: Math.max(0, Math.min(1, approx.data32S[k * 2] / processSrc.cols)),
                  y: Math.max(0, Math.min(1, approx.data32S[k * 2 + 1] / processSrc.rows))
                });
              }
              const ordered = cvUtils.orderPoints(pts);
              const wTop = Math.hypot(ordered[1].x - ordered[0].x, ordered[1].y - ordered[0].y);
              const wBot = Math.hypot(ordered[2].x - ordered[3].x, ordered[2].y - ordered[3].y);
              const hLeft = Math.hypot(ordered[3].x - ordered[0].x, ordered[3].y - ordered[0].y);
              const hRight = Math.hypot(ordered[2].x - ordered[1].x, ordered[2].y - ordered[1].y);
              const minSide = Math.min(wTop, wBot, hLeft, hRight);
              if (minSide > 0.18) {
                const symmetry = 1 - Math.abs(wTop - wBot) * 0.5 - Math.abs(hLeft - hRight) * 0.5;
                const score = areaRatio * Math.max(0.4, symmetry);
                if (score > bestScore) {
                  bestScore = score;
                  bestPts = ordered;
                }
              }
            }
            approx.delete();
          }
        } finally {
          edges.delete();
          dilated.delete();
          contours.delete();
          hierarchy.delete();
        }
        if (bestScore > 0.45) break;
      }
      if (bestPts) return bestPts;
      return cvUtils.detectDocumentCornersFallback(imageElement);
    } catch (e) {
      console.warn("OpenCV corner detect fallback:", e);
      return cvUtils.detectDocumentCornersFallback(imageElement);
    } finally {
      if (src) src.delete();
      if (processSrc) processSrc.delete();
      if (gray) gray.delete();
      if (closed) closed.delete();
      if (blurred) blurred.delete();
      if (kernel) kernel.delete();
      if (dilateKernel) dilateKernel.delete();
    }
  },
  // Solve 8x8 linear system (Gaussian elimination with partial pivoting) for pure-JS homography
  _solveLinear8: (A, b) => {
    const n = 8;
    const M = A.map((row, idx) => [...row, b[idx]]);
    for (let col = 0; col < n; col++) {
      let maxRow = col;
      for (let row = col + 1; row < n; row++) {
        if (Math.abs(M[row][col]) > Math.abs(M[maxRow][col])) maxRow = row;
      }
      [M[col], M[maxRow]] = [M[maxRow], M[col]];
      const pivot = M[col][col];
      if (Math.abs(pivot) < 1e-10) return null;
      for (let j = col; j <= n; j++) M[col][j] /= pivot;
      for (let row = 0; row < n; row++) {
        if (row === col) continue;
        const factor = M[row][col];
        for (let j = col; j <= n; j++) M[row][j] -= factor * M[col][j];
      }
    }
    return M.map((row) => row[n]);
  },
  // Warp image from normalized 4 corners [TL, TR, BR, BL] into straightened high-res canvas
  warpPerspectiveFromCorners: (imageElement, corners, maxDim = 2100) => {
    const iw = imageElement.naturalWidth || imageElement.width;
    const ih = imageElement.naturalHeight || imageElement.height;
    const pts = cvUtils.orderPoints(corners.map((c) => ({
      x: Math.max(0, Math.min(iw, c.x * iw)),
      y: Math.max(0, Math.min(ih, c.y * ih))
    })));
    const wTop = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    const wBot = Math.hypot(pts[2].x - pts[3].x, pts[2].y - pts[3].y);
    const hRight = Math.hypot(pts[2].x - pts[1].x, pts[2].y - pts[1].y);
    const hLeft = Math.hypot(pts[3].x - pts[0].x, pts[3].y - pts[0].y);
    let outW = Math.max(120, Math.round(Math.max(wTop, wBot)));
    let outH = Math.max(120, Math.round(Math.max(hLeft, hRight)));
    if (outW > maxDim || outH > maxDim) {
      const ratio = Math.min(maxDim / outW, maxDim / outH);
      outW = Math.max(120, Math.round(outW * ratio));
      outH = Math.max(120, Math.round(outH * ratio));
    }
    const isNearlyFull = pts[0].x < iw * 0.01 && pts[0].y < ih * 0.01 && pts[1].x > iw * 0.99 && pts[1].y < ih * 0.01 && pts[2].x > iw * 0.99 && pts[2].y > ih * 0.99 && pts[3].x < iw * 0.01 && pts[3].y > ih * 0.99;
    if (isNearlyFull) {
      const c = document.createElement("canvas");
      c.width = outW;
      c.height = outH;
      const ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(imageElement, 0, 0, outW, outH);
      return c;
    }
    if (cvUtils.isReady()) {
      let src = null, dst = null, srcTri = null, dstTri = null, M = null;
      try {
        src = cv.imread(imageElement);
        dst = new cv.Mat();
        srcTri = cv.matFromArray(4, 1, cv.CV_32FC2, [
          pts[0].x,
          pts[0].y,
          pts[1].x,
          pts[1].y,
          pts[2].x,
          pts[2].y,
          pts[3].x,
          pts[3].y
        ]);
        dstTri = cv.matFromArray(4, 1, cv.CV_32FC2, [
          0,
          0,
          outW - 1,
          0,
          outW - 1,
          outH - 1,
          0,
          outH - 1
        ]);
        M = cv.getPerspectiveTransform(srcTri, dstTri);
        cv.warpPerspective(src, dst, M, new cv.Size(outW, outH), cv.INTER_LINEAR, cv.BORDER_REPLICATE);
        const outCanvas2 = document.createElement("canvas");
        outCanvas2.width = outW;
        outCanvas2.height = outH;
        cv.imshow(outCanvas2, dst);
        return outCanvas2;
      } catch (e) {
        console.warn("OpenCV warp failed, using pure-JS homography:", e);
      } finally {
        if (src) src.delete();
        if (dst) dst.delete();
        if (srcTri) srcTri.delete();
        if (dstTri) dstTri.delete();
        if (M) M.delete();
      }
    }
    const srcCanvas = document.createElement("canvas");
    const srcScale = Math.min(1, maxDim / Math.max(iw, ih));
    const sw = Math.round(iw * srcScale);
    const sh = Math.round(ih * srcScale);
    srcCanvas.width = sw;
    srcCanvas.height = sh;
    const sCtx = srcCanvas.getContext("2d", { willReadFrequently: true });
    sCtx.drawImage(imageElement, 0, 0, sw, sh);
    const srcData = sCtx.getImageData(0, 0, sw, sh).data;
    const dstPts = [
      { x: 0, y: 0 },
      { x: outW - 1, y: 0 },
      { x: outW - 1, y: outH - 1 },
      { x: 0, y: outH - 1 }
    ];
    const scaledSrc = pts.map((p) => ({ x: p.x * srcScale, y: p.y * srcScale }));
    const A = [];
    const b = [];
    for (let i = 0; i < 4; i++) {
      const dx = dstPts[i].x;
      const dy = dstPts[i].y;
      const sx = scaledSrc[i].x;
      const sy = scaledSrc[i].y;
      A.push([dx, dy, 1, 0, 0, 0, -dx * sx, -dy * sx]);
      b.push(sx);
      A.push([0, 0, 0, dx, dy, 1, -dx * sy, -dy * sy]);
      b.push(sy);
    }
    const h = cvUtils._solveLinear8(A, b);
    const outCanvas = document.createElement("canvas");
    outCanvas.width = outW;
    outCanvas.height = outH;
    const oCtx = outCanvas.getContext("2d");
    if (!h) {
      oCtx.drawImage(imageElement, 0, 0, outW, outH);
      return outCanvas;
    }
    const outImg = oCtx.createImageData(outW, outH);
    const outData = outImg.data;
    const [h0, h1, h2, h3, h4, h5, h6, h7] = h;
    for (let y = 0; y < outH; y++) {
      for (let x = 0; x < outW; x++) {
        const denom = h6 * x + h7 * y + 1;
        const sx = (h0 * x + h1 * y + h2) / denom;
        const sy = (h3 * x + h4 * y + h5) / denom;
        const x0 = Math.max(0, Math.min(sw - 2, Math.floor(sx)));
        const y0 = Math.max(0, Math.min(sh - 2, Math.floor(sy)));
        const fx = Math.max(0, Math.min(1, sx - x0));
        const fy = Math.max(0, Math.min(1, sy - y0));
        const idx00 = (y0 * sw + x0) * 4;
        const idx10 = idx00 + 4;
        const idx01 = idx00 + sw * 4;
        const idx11 = idx01 + 4;
        const w00 = (1 - fx) * (1 - fy);
        const w10 = fx * (1 - fy);
        const w01 = (1 - fx) * fy;
        const w11 = fx * fy;
        const outIdx = (y * outW + x) * 4;
        outData[outIdx] = srcData[idx00] * w00 + srcData[idx10] * w10 + srcData[idx01] * w01 + srcData[idx11] * w11;
        outData[outIdx + 1] = srcData[idx00 + 1] * w00 + srcData[idx10 + 1] * w10 + srcData[idx01 + 1] * w01 + srcData[idx11 + 1] * w11;
        outData[outIdx + 2] = srcData[idx00 + 2] * w00 + srcData[idx10 + 2] * w10 + srcData[idx01 + 2] * w01 + srcData[idx11 + 2] * w11;
        outData[outIdx + 3] = 255;
      }
    }
    oCtx.putImageData(outImg, 0, 0);
    return outCanvas;
  },
  // Smooth local background illumination estimator (eliminates phone shadows & yellow bulb tint)
  _buildIlluminationMap: (srcCanvas, w, h) => {
    const bgMax = 88;
    const bw = Math.max(16, Math.round(w * Math.min(1, bgMax / Math.max(w, h))));
    const bh = Math.max(16, Math.round(h * Math.min(1, bgMax / Math.max(w, h))));
    const small = document.createElement("canvas");
    small.width = bw;
    small.height = bh;
    const sCtx = small.getContext("2d", { willReadFrequently: true });
    sCtx.drawImage(srcCanvas, 0, 0, bw, bh);
    const imgData = sCtx.getImageData(0, 0, bw, bh);
    const d = imgData.data;
    const tmp = new Uint8ClampedArray(d.length);
    const radius = 3;
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        let mr = 0, mg = 0, mb = 0;
        for (let k = -radius; k <= radius; k++) {
          const nx = Math.max(0, Math.min(bw - 1, x + k));
          const idx = (y * bw + nx) * 4;
          if (d[idx] > mr) mr = d[idx];
          if (d[idx + 1] > mg) mg = d[idx + 1];
          if (d[idx + 2] > mb) mb = d[idx + 2];
        }
        const oi = (y * bw + x) * 4;
        tmp[oi] = mr;
        tmp[oi + 1] = mg;
        tmp[oi + 2] = mb;
        tmp[oi + 3] = 255;
      }
    }
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        let mr = 0, mg = 0, mb = 0;
        for (let k = -radius; k <= radius; k++) {
          const ny = Math.max(0, Math.min(bh - 1, y + k));
          const idx = (ny * bw + x) * 4;
          if (tmp[idx] > mr) mr = tmp[idx];
          if (tmp[idx + 1] > mg) mg = tmp[idx + 1];
          if (tmp[idx + 2] > mb) mb = tmp[idx + 2];
        }
        const oi = (y * bw + x) * 4;
        d[oi] = mr;
        d[oi + 1] = mg;
        d[oi + 2] = mb;
        d[oi + 3] = 255;
      }
    }
    const blur = new Uint8ClampedArray(d.length);
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        let sr = 0, sg = 0, sb = 0, c = 0;
        for (let dy = -2; dy <= 2; dy++) {
          const ny = Math.max(0, Math.min(bh - 1, y + dy));
          for (let dx = -2; dx <= 2; dx++) {
            const nx = Math.max(0, Math.min(bw - 1, x + dx));
            const idx = (ny * bw + nx) * 4;
            sr += d[idx];
            sg += d[idx + 1];
            sb += d[idx + 2];
            c++;
          }
        }
        const oi = (y * bw + x) * 4;
        blur[oi] = sr / c;
        blur[oi + 1] = sg / c;
        blur[oi + 2] = sb / c;
        blur[oi + 3] = 255;
      }
    }
    imgData.data.set(blur);
    sCtx.putImageData(imgData, 0, 0);
    const fullBg = document.createElement("canvas");
    fullBg.width = w;
    fullBg.height = h;
    const fCtx = fullBg.getContext("2d", { willReadFrequently: true });
    fCtx.imageSmoothingEnabled = true;
    fCtx.imageSmoothingQuality = "high";
    fCtx.drawImage(small, 0, 0, w, h);
    return fCtx.getImageData(0, 0, w, h).data;
  },
  // Studio-grade document enhancement: Magic Colour (default), Vibrant Colour, Original, Grayscale, Crisp B&W
  enhanceScanCanvas: (srcCanvas, filterMode = "magic", adjustments = { brightness: 0, contrast: 0, sharpness: 0 }, maxDim = 2e3) => {
    let w = srcCanvas.width;
    let h = srcCanvas.height;
    if (w > maxDim || h > maxDim) {
      const ratio = Math.min(maxDim / w, maxDim / h);
      w = Math.max(64, Math.round(w * ratio));
      h = Math.max(64, Math.round(h * ratio));
    }
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(srcCanvas, 0, 0, w, h);
    const bright = Number(adjustments.brightness) || 0;
    const contr = Number(adjustments.contrast) || 0;
    const sharp = Math.max(0, Math.min(100, Number(adjustments.sharpness) || 0));
    if (filterMode === "original" && bright === 0 && contr === 0 && sharp === 0) {
      return canvas;
    }
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const needsBg = filterMode !== "original";
    const bgData = needsBg ? cvUtils._buildIlluminationMap(canvas, w, h) : null;
    const contrastFactor = 259 * (contr * 2.1 + 255) / (255 * (259 - contr * 2.1));
    const brightOffset = bright * 1.5;
    const isColorMode = filterMode === "color";
    const isVivid = filterMode === "vivid" || filterMode === "autopro" || filterMode === "whiteboard";
    const isMagic = filterMode === "magic" || isColorMode || isVivid;
    const whiteCut = isColorMode ? 0.94 : isVivid ? 0.86 : 0.90;
    const whiteSoft = isColorMode ? 0.80 : isVivid ? 0.72 : 0.76;
    const inkGamma = isColorMode ? 1.08 : isVivid ? 1.32 : 1.20;
    const satBoost = isColorMode ? 1.18 : isVivid ? 1.48 : 1.30;

    for (let i = 0; i < data.length; i += 4) {
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];
      if (isMagic) {
        const bgR = Math.max(46, bgData[i]);
        const bgG = Math.max(46, bgData[i + 1]);
        const bgB = Math.max(46, bgData[i + 2]);
        let rr = r / bgR; if (rr > 1) rr = 1;
        let gg = g / bgG; if (gg > 1) gg = 1;
        let bb = b / bgB; if (bb > 1) bb = 1;
        const maxC = Math.max(rr, gg, bb);
        const minC = Math.min(rr, gg, bb);
        const chroma = maxC - minC;
        const lum = rr * 0.299 + gg * 0.587 + bb * 0.114;
        if (lum >= whiteCut && chroma < 0.13) {
          r = 255;
          g = 255;
          b = 255;
        } else {
          let whitePull = 0;
          if (lum > whiteSoft && chroma < 0.15) {
            const t = Math.min(1, (lum - whiteSoft) / (whiteCut - whiteSoft));
            const smoothT = t * t * (3 - 2 * t);
            whitePull = smoothT * (1 - Math.min(1, chroma / 0.15));
          }
          let cr = Math.pow(rr, inkGamma);
          let cg = Math.pow(gg, inkGamma);
          let cb = Math.pow(bb, inkGamma);
          cr = Math.max(0, Math.min(1, (cr - 0.035) / 0.915));
          cg = Math.max(0, Math.min(1, (cg - 0.035) / 0.915));
          cb = Math.max(0, Math.min(1, (cb - 0.035) / 0.915));
          if (chroma > 0.055) {
            const avg = (cr + cg + cb) / 3;
            const boost = 1 + (satBoost - 1) * Math.min(1, (chroma - 0.055) / 0.16);
            cr = Math.max(0, Math.min(1, avg + (cr - avg) * boost));
            cg = Math.max(0, Math.min(1, avg + (cg - avg) * boost));
            cb = Math.max(0, Math.min(1, avg + (cb - avg) * boost));
          }
          if (whitePull > 0) {
            cr += (1 - cr) * whitePull;
            cg += (1 - cg) * whitePull;
            cb += (1 - cb) * whitePull;
          }
          r = cr * 255;
          g = cg * 255;
          b = cb * 255;
        }
      } else if (filterMode === "bw") {
        const lum = r * 0.299 + g * 0.587 + b * 0.114;
        const bgLum = Math.max(40, bgData[i] * 0.299 + bgData[i + 1] * 0.587 + bgData[i + 2] * 0.114);
        const ratio = lum / bgLum;
        let v;
        if (ratio >= 0.83) v = 255;
        else if (ratio <= 0.58) v = 10;
        else {
          const bt = (ratio - 0.58) / 0.25;
          v = bt * bt * (3 - 2 * bt) * 245 + 10;
        }
        r = g = b = v;
      } else if (filterMode === "gray") {
        const lum = r * 0.299 + g * 0.587 + b * 0.114;
        const bgLum = Math.max(44, bgData[i] * 0.299 + bgData[i + 1] * 0.587 + bgData[i + 2] * 0.114);
        const gr = Math.min(1, lum / bgLum);
        let gv;
        if (gr >= 0.87) gv = 255;
        else {
          const gc = Math.max(0, Math.min(1, (Math.pow(gr, 1.32) - 0.04) / 0.88));
          gv = gc * 255;
        }
        r = g = b = gv;
      }
      if (bright !== 0 || contr !== 0) {
        r = contrastFactor * (r + brightOffset - 128) + 128;
        g = contrastFactor * (g + brightOffset - 128) + 128;
        b = contrastFactor * (b + brightOffset - 128) + 128;
      }
      data[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      data[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      data[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }
    const effectiveSharp = sharp > 0 ? sharp : (isVivid ? 48 : isMagic ? 34 : filterMode === "gray" ? 28 : 0);
    if (effectiveSharp > 4) {
      const amount = effectiveSharp / 100 * 0.65;
      const copy = new Uint8ClampedArray(data);
      const stride = w * 4;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = y * stride + x * 4;
          if (copy[idx] >= 253 && copy[idx + 1] >= 253 && copy[idx + 2] >= 253) continue;
          for (let c = 0; c < 3; c++) {
            const center = copy[idx + c];
            const blurVal = (copy[idx - 4 + c] + copy[idx + 4 + c] + copy[idx - stride + c] + copy[idx + stride + c]) * 0.25;
            const val = center + (center - blurVal) * amount;
            data[idx + c] = val < 0 ? 0 : val > 255 ? 255 : val;
          }
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return canvas;
  }
};
function initTabs() {
  const tabs = document.querySelectorAll(".tab-btn");
  const contents = document.querySelectorAll(".tab-content");
  const hexColors = {
    home: "#6366f1",
    pdf: "#ef4444",
    split: "#e11d48",
    pdfc: "#0284c7",
    organize: "#2563eb",
    watermark: "#d946ef",
    resize: "#10b981",
    scan: "#14b8a6",
    cyan: "#06b6d4",
    excel: "#10b981",
    p2e: "#6366f1",
    imgc: "#f97316",
    conv: "#8b5cf6",
    i2p: "#ec4899",
    cleane: "#f59e0b"
  };
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const color = tab.getAttribute("data-color");
      const activeColor = hexColors[color] || "#6366f1";
      tabs.forEach((t) => {
        const cKey = t.getAttribute("data-color");
        const cHex = hexColors[cKey] || "#64748b";
        const div = t.querySelector("div");
        div.style.backgroundColor = cHex + "1a";
        div.style.color = cHex;
        t.classList.remove("active", "text-slate-900", "dark:text-white", "bg-white", "dark:bg-slate-800", "shadow-sm");
        t.classList.add("text-slate-600", "dark:text-slate-400");
      });
      const activeIconDiv = tab.querySelector("div");
      tab.classList.add("active", "text-slate-900", "dark:text-white", "bg-white", "dark:bg-slate-800", "shadow-sm");
      tab.classList.remove("text-slate-600", "dark:text-slate-400");
      activeIconDiv.style.backgroundColor = activeColor;
      activeIconDiv.style.color = "#ffffff";
      const target = tab.getAttribute("data-tab");
      contents.forEach((content) => {
        if (content.id === target) {
          content.classList.remove("hidden");
          content.classList.add("flex");
        } else {
          content.classList.add("hidden");
          content.classList.remove("flex");
        }
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}
function initPdfMerger() {
  const input = document.getElementById("pdfMergeInput");
  const list = document.getElementById("pdfMergeList");
  const emptyState = document.getElementById("pdfMergeEmptyState");
  const actionBtn = document.getElementById("pdfMergeActionBtn");
  let selectedFiles = [];
  function renderList() {
    if (selectedFiles.length === 0) {
      list.classList.add("hidden");
      emptyState.classList.remove("hidden");
      actionBtn.disabled = true;
      return;
    }
    list.classList.remove("hidden");
    emptyState.classList.add("hidden");
    actionBtn.disabled = false;
    list.innerHTML = "";
    selectedFiles.forEach((file, index) => {
      const li = document.createElement("li");
      li.className = "flex items-center justify-between p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm hover:border-red-300 dark:hover:border-red-700 transition-colors";
      li.innerHTML = `
        <div class="flex items-center gap-4 overflow-hidden">
          <div class="bg-red-50 dark:bg-red-500/15 p-2 rounded-lg text-red-500 flex-shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          </div>
          <span class="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">${file.name}</span>
        </div>
        <div class="flex items-center gap-1.5 flex-shrink-0 bg-slate-50 dark:bg-slate-800 p-1 rounded-lg border border-slate-100 dark:border-slate-700">
          <button class="up-btn text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 p-1.5 rounded transition-colors" data-index="${index}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg></button>
          <button class="down-btn text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 p-1.5 rounded transition-colors" data-index="${index}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>
          <div class="w-px h-4 bg-slate-300 dark:bg-slate-600 mx-1"></div>
          <button class="remove-btn text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 p-1.5 rounded transition-colors" data-index="${index}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        </div>
      `;
      list.appendChild(li);
    });
    document.querySelectorAll("#pdfMergeList .up-btn").forEach((btn) => btn.onclick = (e) => moveItem(e, -1));
    document.querySelectorAll("#pdfMergeList .down-btn").forEach((btn) => btn.onclick = (e) => moveItem(e, 1));
    document.querySelectorAll("#pdfMergeList .remove-btn").forEach((btn) => btn.onclick = removeItem);
  }
  function moveItem(e, dir) {
    const idx = parseInt(e.currentTarget.getAttribute("data-index"));
    if (idx + dir < 0 || idx + dir >= selectedFiles.length) return;
    const temp = selectedFiles[idx];
    selectedFiles[idx] = selectedFiles[idx + dir];
    selectedFiles[idx + dir] = temp;
    renderList();
  }
  function removeItem(e) {
    const idx = parseInt(e.currentTarget.getAttribute("data-index"));
    selectedFiles.splice(idx, 1);
    renderList();
  }
  input.addEventListener("change", (e) => {
    const files = Array.from(e.target.files);
    selectedFiles = [...selectedFiles, ...files];
    input.value = "";
    renderList();
  });
  actionBtn.addEventListener("click", async () => {
    if (selectedFiles.length === 0) return;
    utils.showLoader("Merging PDFs...", "text-red-600");
    try {
      const { PDFDocument } = window.PDFLib;
      const mergedPdf = await PDFDocument.create();
      for (const file of selectedFiles) {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await PDFDocument.load(arrayBuffer);
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach((page) => mergedPdf.addPage(page));
      }
      const res = await utils.savePdfWithMetadata(mergedPdf, "Merged_Document.pdf", "Merged PDF Document");
      if (res && res.saved) {
        utils.showToast("Success", `Saved "${res.filename}" with custom metadata.`);
        resetMergeSession();
      }
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Failed to merge PDFs.", "error");
    } finally {
      utils.hideLoader();
    }
  });
  function resetMergeSession() {
    selectedFiles = [];
    if (input) input.value = "";
    renderList();
  }
  document.addEventListener("oneora:resultclose", (ev) => {
    if (ev && ev.detail && ev.detail.toolId === "pdfMerge") resetMergeSession();
  });
}
function initPdfSplitter() {
  const input = document.getElementById("pdfSplitInput");
  const fileInfo = document.getElementById("pdfSplitSelectedInfo");
  const dropZone = document.getElementById("pdfSplitDropZone");
  const fileNameEl = document.getElementById("pdfSplitFileName");
  const filePagesEl = document.getElementById("pdfSplitFilePages");
  const clearBtn = document.getElementById("pdfSplitClearBtn");
  const rangeInput = document.getElementById("pdfSplitRange");
  const actionBtn = document.getElementById("pdfSplitActionBtn");
  let currentFile = null;
  let totalPages = 0;
  input.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    utils.showLoader("Loading PDF...", "text-rose-600");
    try {
      const arrayBuffer = await file.arrayBuffer();
      const { PDFDocument } = window.PDFLib;
      const pdf = await PDFDocument.load(arrayBuffer);
      totalPages = pdf.getPageCount();
      currentFile = file;
      fileNameEl.textContent = file.name;
      filePagesEl.textContent = `${totalPages} pages available`;
      dropZone.classList.add("hidden");
      fileInfo.classList.remove("hidden");
      fileInfo.classList.add("flex");
      rangeInput.disabled = false;
      actionBtn.disabled = false;
      rangeInput.focus();
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Invalid PDF file.", "error");
    } finally {
      utils.hideLoader();
      input.value = "";
    }
  });
  clearBtn.addEventListener("click", () => {
    currentFile = null;
    totalPages = 0;
    fileInfo.classList.add("hidden");
    fileInfo.classList.remove("flex");
    dropZone.classList.remove("hidden");
    rangeInput.value = "";
    rangeInput.disabled = true;
    actionBtn.disabled = true;
  });
  actionBtn.addEventListener("click", async () => {
    if (!currentFile) return;
    const rangeStr = rangeInput.value.trim();
    if (!rangeStr) {
      utils.showToast("Error", "Please enter pages to extract.", "error");
      return;
    }
    const indicesToExtract = /* @__PURE__ */ new Set();
    const parts = rangeStr.split(",");
    for (let part of parts) {
      part = part.trim();
      if (part.includes("-")) {
        const [start, end] = part.split("-").map(Number);
        if (start && end && start <= end) {
          for (let i = start; i <= end; i++) {
            if (i >= 1 && i <= totalPages) indicesToExtract.add(i - 1);
          }
        }
      } else {
        const num = Number(part);
        if (num >= 1 && num <= totalPages) indicesToExtract.add(num - 1);
      }
    }
    const finalIndices = Array.from(indicesToExtract).sort((a, b) => a - b);
    if (finalIndices.length === 0) {
      utils.showToast("Error", "No valid pages found in range.", "error");
      return;
    }
    utils.showLoader("Extracting Pages...", "text-rose-600");
    try {
      const { PDFDocument } = window.PDFLib;
      const arrayBuffer = await currentFile.arrayBuffer();
      const pdf = await PDFDocument.load(arrayBuffer);
      const newPdf = await PDFDocument.create();
      const copiedPages = await newPdf.copyPages(pdf, finalIndices);
      copiedPages.forEach((page) => newPdf.addPage(page));
      const res = await utils.savePdfWithMetadata(newPdf, `Extracted_${currentFile.name}`, currentFile.name.replace(/\.pdf$/i, "") + " (Extracted)");
      if (res && res.saved) {
        utils.showToast("Success", `Extracted ${finalIndices.length} pages into ${res.filename}.`);
      }
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Failed to split PDF.", "error");
    } finally {
      utils.hideLoader();
    }
  });
}
function initExcelMerger() {
  const input = document.getElementById("excelMergeInput");
  const list = document.getElementById("excelMergeList");
  const emptyState = document.getElementById("excelMergeEmptyState");
  const actionBtn = document.getElementById("excelMergeActionBtn");
  let selectedFiles = [];
  function renderList() {
    if (selectedFiles.length === 0) {
      list.classList.add("hidden");
      emptyState.classList.remove("hidden");
      actionBtn.disabled = true;
      return;
    }
    list.classList.remove("hidden");
    emptyState.classList.add("hidden");
    actionBtn.disabled = false;
    list.innerHTML = "";
    selectedFiles.forEach((file, index) => {
      const li = document.createElement("li");
      li.className = "flex items-center justify-between p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors";
      li.innerHTML = `
        <div class="flex items-center gap-4 overflow-hidden">
          <div class="bg-emerald-50 dark:bg-emerald-500/15 p-2 rounded-lg text-emerald-600 dark:text-emerald-400 flex-shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>
          </div>
          <span class="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">${file.name}</span>
        </div>
        <div class="flex items-center gap-1.5 flex-shrink-0 bg-slate-50 dark:bg-slate-800 p-1 rounded-lg border border-slate-100 dark:border-slate-700">
          <button class="up-btn text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 p-1.5 rounded transition-colors" data-index="${index}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg></button>
          <button class="down-btn text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 p-1.5 rounded transition-colors" data-index="${index}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>
          <div class="w-px h-4 bg-slate-300 dark:bg-slate-600 mx-1"></div>
          <button class="remove-btn text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 p-1.5 rounded transition-colors" data-index="${index}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        </div>
      `;
      list.appendChild(li);
    });
    document.querySelectorAll("#excelMergeList .up-btn").forEach((btn) => btn.onclick = (e) => moveItem(e, -1));
    document.querySelectorAll("#excelMergeList .down-btn").forEach((btn) => btn.onclick = (e) => moveItem(e, 1));
    document.querySelectorAll("#excelMergeList .remove-btn").forEach((btn) => btn.onclick = removeItem);
  }
  function moveItem(e, dir) {
    const idx = parseInt(e.currentTarget.getAttribute("data-index"));
    if (idx + dir < 0 || idx + dir >= selectedFiles.length) return;
    const temp = selectedFiles[idx];
    selectedFiles[idx] = selectedFiles[idx + dir];
    selectedFiles[idx + dir] = temp;
    renderList();
  }
  function removeItem(e) {
    const idx = parseInt(e.currentTarget.getAttribute("data-index"));
    selectedFiles.splice(idx, 1);
    renderList();
  }
  input.addEventListener("change", (e) => {
    const files = Array.from(e.target.files);
    selectedFiles = [...selectedFiles, ...files];
    input.value = "";
    renderList();
  });
  actionBtn.addEventListener("click", async () => {
    if (selectedFiles.length === 0) return;
    utils.showLoader("Merging Spreadsheets...", "text-emerald-600");
    try {
      let mergedData = [];
      let headers = null;
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 });
        if (jsonData.length > 0) {
          if (i === 0) {
            headers = jsonData[0];
            mergedData.push(headers);
            mergedData.push(...jsonData.slice(1));
          } else {
            mergedData.push(...jsonData.slice(1));
          }
        }
      }
      const newSheet = XLSX.utils.aoa_to_sheet(mergedData);
      const newWorkbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(newWorkbook, newSheet, "MergedData");
      const wbout = XLSX.write(newWorkbook, { bookType: "xlsx", type: "array" });
      const blob = new Blob([wbout], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      utils.downloadBlob(blob, "Master_Spreadsheet.xlsx");
      utils.showToast("Success", "Spreadsheets successfully merged.");
      resetExcelMergeSession();
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Failed to merge spreadsheets.", "error");
    } finally {
      utils.hideLoader();
    }
  });
  function resetExcelMergeSession() {
    selectedFiles = [];
    if (input) input.value = "";
    renderList();
  }
  document.addEventListener("oneora:resultclose", (ev) => {
    if (ev && ev.detail && ev.detail.toolId === "excelMerge") resetExcelMergeSession();
  });
}
function initPdfToExcel() {
  const input = document.getElementById("pdfToExcelInput");
  input.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    input.value = "";
    utils.showLoader("Mapping Coordinates...", "text-indigo-600");
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
      const numPages = pdf.numPages;
      let finalExcelData = [];
      for (let pageNum = 1; pageNum <= numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        const items = textContent.items;
        const yGroups = {};
        items.forEach((item) => {
          const y = Math.round(item.transform[5] / 2) * 2;
          if (!yGroups[y]) yGroups[y] = [];
          yGroups[y].push(item);
        });
        const sortedY = Object.keys(yGroups).map(Number).sort((a, b) => b - a);
        sortedY.forEach((y) => {
          const rowItems = yGroups[y];
          rowItems.sort((a, b) => a.transform[4] - b.transform[4]);
          const rowText = [];
          let currentStr = "";
          let lastX = -1;
          rowItems.forEach((item) => {
            const x = item.transform[4];
            if (lastX !== -1 && x - lastX > 20) {
              rowText.push(currentStr.trim());
              currentStr = item.str;
            } else {
              currentStr += (currentStr ? " " : "") + item.str;
            }
            lastX = x + item.width;
          });
          if (currentStr.trim()) {
            rowText.push(currentStr.trim());
          }
          finalExcelData.push(rowText);
        });
        finalExcelData.push([]);
      }
      const newSheet = XLSX.utils.aoa_to_sheet(finalExcelData);
      const newWorkbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(newWorkbook, newSheet, "ExtractedText");
      const wbout = XLSX.write(newWorkbook, { bookType: "xlsx", type: "array" });
      const blob = new Blob([wbout], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      utils.downloadBlob(blob, file.name.replace(".pdf", "_Data.xlsx"));
      utils.showToast("Success", "PDF data exported to Excel.");
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Failed to convert PDF.", "error");
    } finally {
      utils.hideLoader();
    }
  });
}
function initImageConverter() {
  const input = document.getElementById("imgConvertInput");
  const formatSelect = document.getElementById("imgConvertFormat");
  const list = document.getElementById("imgConvertList");
  const emptyState = document.getElementById("imgConvertEmptyState");
  const actionBtn = document.getElementById("imgConvertActionBtn");
  let selectedImages = [];
  function renderList() {
    if (selectedImages.length === 0) {
      list.classList.add("hidden");
      emptyState.classList.remove("hidden");
      actionBtn.disabled = true;
      return;
    }
    list.classList.remove("hidden");
    emptyState.classList.add("hidden");
    actionBtn.disabled = false;
    list.innerHTML = "";
    selectedImages.forEach((imgObj, index) => {
      const li = document.createElement("li");
      li.className = "flex items-center p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm gap-3 relative hover:border-violet-300 dark:hover:border-violet-700 transition-colors group";
      li.innerHTML = `
        <div class="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 flex-shrink-0 border border-slate-200 dark:border-slate-700">
           <img src="${imgObj.preview}" class="w-full h-full object-cover" />
        </div>
        <div class="flex-1 overflow-hidden">
          <p class="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">${imgObj.file.name}</p>
          <p class="text-xs text-slate-400 dark:text-slate-500 font-medium tabular-nums">${utils.formatBytes(imgObj.file.size)}</p>
        </div>
        <button class="remove-btn text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 p-2 rounded-lg transition-colors" data-index="${index}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
      `;
      list.appendChild(li);
    });
    document.querySelectorAll("#imgConvertList .remove-btn").forEach((btn) => btn.onclick = removeItem);
  }
  function removeItem(e) {
    const idx = parseInt(e.currentTarget.getAttribute("data-index"));
    URL.revokeObjectURL(selectedImages[idx].preview);
    selectedImages.splice(idx, 1);
    renderList();
  }
  input.addEventListener("change", (e) => {
    const files = Array.from(e.target.files);
    files.forEach((file) => {
      selectedImages.push({
        file,
        preview: URL.createObjectURL(file)
      });
    });
    input.value = "";
    renderList();
  });
  actionBtn.addEventListener("click", async () => {
    if (selectedImages.length === 0) return;
    utils.showLoader("Converting Formats...", "text-violet-600");
    try {
      const targetMime = formatSelect.value;
      const targetExt = targetMime === "image/jpeg" ? ".jpg" : targetMime === "image/webp" ? ".webp" : ".png";
      for (let i = 0; i < selectedImages.length; i++) {
        const imgObj = selectedImages[i];
        const img = new Image();
        img.src = imgObj.preview;
        await new Promise((resolve) => img.onload = resolve);
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, targetMime, 0.9));
        let oldName = imgObj.file.name.replace(/\.[^/.]+$/, "");
        utils.downloadBlob(blob, oldName + targetExt);
      }
      utils.showToast("Success", "Formats converted perfectly.");
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Failed to convert formats.", "error");
    } finally {
      utils.hideLoader();
    }
  });
}
async function reduceCanvasToExactKb(img, targetKb) {
  const targetBytes = Math.max(5, Number(targetKb) || 50) * 1024;
  const origW = img.naturalWidth || img.width;
  const origH = img.naturalHeight || img.height;
  const renderAt = (w, h, q) => new Promise((resolve) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    c.toBlob((blob) => resolve(blob), "image/jpeg", q);
  });
  let bestBlob = await renderAt(origW, origH, 0.92);
  if (bestBlob && bestBlob.size <= targetBytes) {
    return bestBlob;
  }
  let scale = 1;
  for (let step = 0; step < 9; step++) {
    const w = Math.max(80, Math.round(origW * scale));
    const h = Math.max(80, Math.round(origH * scale));
    const minBlob = await renderAt(w, h, 0.12);
    if (minBlob) bestBlob = minBlob;
    if (minBlob && minBlob.size <= targetBytes) {
      let lo = 0.12;
      let hi = 0.92;
      let chosen = minBlob;
      for (let iter = 0; iter < 7; iter++) {
        const mid = (lo + hi) / 2;
        const b = await renderAt(w, h, mid);
        if (b && b.size <= targetBytes) {
          chosen = b;
          lo = mid;
        } else {
          hi = mid;
        }
      }
      return chosen;
    }
    if (w <= 120 && h <= 120) break;
    scale *= 0.8;
  }
  return bestBlob;
}
function initImageCompressor() {
  const input = document.getElementById("imgCompressInput");
  const list = document.getElementById("imgCompressList");
  const emptyState = document.getElementById("imgCompressEmptyState");
  const actionBtn = document.getElementById("imgCompressActionBtn");
  const qualitySlider = document.getElementById("qualitySlider");
  const qualityVal = document.getElementById("qualityVal");
  const modeKbBtn = document.getElementById("imgReduceModeKbBtn");
  const modeQualBtn = document.getElementById("imgReduceModeQualBtn");
  const kbPanel = document.getElementById("imgReduceKbPanel");
  const qualPanel = document.getElementById("imgReduceQualPanel");
  const targetKbInput = document.getElementById("imgReduceTargetKb");
  const kbPresetBtns = document.querySelectorAll(".img-kb-preset");
  if (!input || !actionBtn) return;
  let mode = "kb";
  let selectedImages = [];
  function syncModeUi() {
    if (mode === "kb") {
      modeKbBtn.className = "px-3.5 py-2 rounded-lg text-xs font-bold bg-orange-500 text-white shadow-sm transition-colors whitespace-nowrap min-h-[38px]";
      modeQualBtn.className = "px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap min-h-[38px]";
      kbPanel.classList.remove("hidden");
      qualPanel.classList.add("hidden");
    } else {
      modeQualBtn.className = "px-3.5 py-2 rounded-lg text-xs font-bold bg-orange-500 text-white shadow-sm transition-colors whitespace-nowrap min-h-[38px]";
      modeKbBtn.className = "px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap min-h-[38px]";
      kbPanel.classList.add("hidden");
      qualPanel.classList.remove("hidden");
    }
  }
  function highlightPreset(valStr) {
    kbPresetBtns.forEach((btn) => {
      const active = btn.getAttribute("data-kb") === String(valStr);
      btn.className = active ? "img-kb-preset px-2.5 py-1.5 rounded-lg bg-orange-100 dark:bg-orange-950/60 text-xs font-bold text-orange-700 dark:text-orange-300 border border-orange-300 dark:border-orange-700 tabular-nums" : "img-kb-preset px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-orange-100 dark:hover:bg-orange-950/60 text-xs font-bold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 tabular-nums";
    });
  }
  if (modeKbBtn) modeKbBtn.addEventListener("click", () => {
    mode = "kb";
    syncModeUi();
  });
  if (modeQualBtn) modeQualBtn.addEventListener("click", () => {
    mode = "quality";
    syncModeUi();
  });
  kbPresetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const kb = btn.getAttribute("data-kb");
      if (targetKbInput) targetKbInput.value = kb;
      highlightPreset(kb);
    });
  });
  if (targetKbInput) {
    targetKbInput.addEventListener("input", () => highlightPreset(targetKbInput.value.trim()));
  }
  if (qualitySlider && qualityVal) {
    qualitySlider.addEventListener("input", (e) => {
      qualityVal.textContent = e.target.value + "%";
    });
  }
  function renderList() {
    if (selectedImages.length === 0) {
      list.classList.add("hidden");
      emptyState.classList.remove("hidden");
      actionBtn.disabled = true;
      return;
    }
    list.classList.remove("hidden");
    emptyState.classList.add("hidden");
    actionBtn.disabled = false;
    list.innerHTML = "";
    selectedImages.forEach((imgObj, index) => {
      const li = document.createElement("li");
      li.className = "flex flex-col p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm gap-3 relative hover:border-orange-300 dark:hover:border-orange-700 transition-colors";
      const hasResult = Boolean(imgObj.lastBlob);
      const savedPct = hasResult ? Math.max(0, (imgObj.file.size - imgObj.lastBlob.size) / Math.max(1, imgObj.file.size) * 100).toFixed(1) : "0";
      li.innerHTML = `
        <div class="flex items-center gap-3">
          <div class="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 flex-shrink-0 border border-slate-200 dark:border-slate-700">
             <img src="${imgObj.preview}" class="w-full h-full object-cover" />
          </div>
          <div class="flex-1 overflow-hidden">
            <p class="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">${imgObj.file.name}</p>
            <p class="text-xs text-slate-400 dark:text-slate-500 font-medium tabular-nums">Original: ${utils.formatBytes(imgObj.file.size)}</p>
          </div>
          <button class="remove-btn text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 p-2 rounded-lg transition-colors" data-index="${index}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        </div>
        <div class="result-area ${hasResult ? "flex" : "hidden"} text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 p-2.5 rounded-lg border border-emerald-200/70 dark:border-emerald-800/70 justify-between items-center gap-2 tabular-nums">
          <span>Output: <span class="compressed-size font-extrabold">${hasResult ? utils.formatBytes(imgObj.lastBlob.size) : ""}</span></span>
          <div class="flex items-center gap-1.5">
            <span class="bg-emerald-200 dark:bg-emerald-800 text-emerald-900 dark:text-emerald-100 px-1.5 py-0.5 rounded text-[10px] saving-percent">${savedPct}% OFF</span>
            <button type="button" class="redownload-btn px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-700" data-index="${index}">Save</button>
          </div>
        </div>
      `;
      list.appendChild(li);
    });
    list.querySelectorAll(".remove-btn").forEach((btn) => btn.onclick = removeItem);
    list.querySelectorAll(".redownload-btn").forEach((btn) => {
      btn.onclick = (e) => {
        const idx = parseInt(e.currentTarget.getAttribute("data-index"), 10);
        const item = selectedImages[idx];
        if (item && item.lastBlob) {
          utils.downloadBlob(item.lastBlob, item.lastName || "reduced_image.jpg");
        }
      };
    });
  }
  function removeItem(e) {
    const idx = parseInt(e.currentTarget.getAttribute("data-index"), 10);
    URL.revokeObjectURL(selectedImages[idx].preview);
    selectedImages.splice(idx, 1);
    renderList();
  }
  input.addEventListener("change", (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      selectedImages.push({
        file,
        preview: URL.createObjectURL(file),
        lastBlob: null,
        lastName: ""
      });
    });
    input.value = "";
    renderList();
  });
  actionBtn.addEventListener("click", async () => {
    if (selectedImages.length === 0) return;
    const targetKb = Math.max(5, parseInt((targetKbInput == null ? void 0 : targetKbInput.value) || "50", 10) || 50);
    const quality = parseInt((qualitySlider == null ? void 0 : qualitySlider.value) || "60", 10) / 100;
    utils.showLoader(
      mode === "kb" ? `Reducing photos to <= ${targetKb} KB...` : "Shrinking Images...",
      "text-orange-600"
    );
    try {
      for (let i = 0; i < selectedImages.length; i++) {
        const imgObj = selectedImages[i];
        const img = new Image();
        img.src = imgObj.preview;
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
        });
        let blob;
        if (mode === "kb") {
          blob = await reduceCanvasToExactKb(img, targetKb);
        } else {
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          canvas.width = img.naturalWidth || img.width;
          canvas.height = img.naturalHeight || img.height;
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
        }
        const baseName = imgObj.file.name.replace(/\.[^.]+$/, "");
        const outName = mode === "kb" ? `${baseName}_${targetKb}kb.jpg` : `${baseName}_reduced.jpg`;
        imgObj.lastBlob = blob;
        imgObj.lastName = outName;
        utils.downloadBlob(blob, outName);
      }
      renderList();
      utils.showToast(
        "Images Reduced!",
        mode === "kb" ? `Reduced ${selectedImages.length} photo(s) cleanly under ${targetKb} KB.` : `Shrunk ${selectedImages.length} photo(s) successfully.`
      );
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Failed to reduce images.", "error");
    } finally {
      utils.hideLoader();
    }
  });
}
function initImageToPdf() {
  const input = document.getElementById("imgToPdfInput");
  const list = document.getElementById("imgToPdfList");
  const emptyState = document.getElementById("imgToPdfEmptyState");
  const actionBtn = document.getElementById("imgToPdfActionBtn");
  const pageSizeSelect = document.getElementById("imgToPdfPageSize");
  if (!input || !actionBtn) return;
  let selectedImages = [];
  function renderList() {
    if (selectedImages.length === 0) {
      list.classList.add("hidden");
      emptyState.classList.remove("hidden");
      actionBtn.disabled = true;
      return;
    }
    list.classList.remove("hidden");
    emptyState.classList.add("hidden");
    actionBtn.disabled = false;
    list.innerHTML = "";
    selectedImages.forEach((imgObj, index) => {
      const li = document.createElement("li");
      li.className = "relative group aspect-[3/4] rounded-xl overflow-hidden border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-pink-400 transition-colors shadow-sm";
      li.innerHTML = `
        <img src="${imgObj.preview}" class="w-full h-full object-cover" />
        <div class="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 backdrop-blur-[1px]">
           <div class="flex gap-2">
             <button class="up-btn bg-white/90 text-slate-700 p-2 rounded-lg hover:text-pink-600 hover:bg-white shadow-sm" data-index="${index}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg></button>
             <button class="down-btn bg-white/90 text-slate-700 p-2 rounded-lg hover:text-pink-600 hover:bg-white shadow-sm" data-index="${index}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>
           </div>
           <button class="remove-btn bg-red-500/90 text-white p-2 rounded-lg hover:bg-red-600 shadow-sm" data-index="${index}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        </div>
        <div class="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white text-xs px-2 py-0.5 rounded-md font-bold shadow-sm">${index + 1}</div>
      `;
      list.appendChild(li);
    });
    document.querySelectorAll("#imgToPdfList .up-btn").forEach((btn) => btn.onclick = (e) => moveItem(e, -1));
    document.querySelectorAll("#imgToPdfList .down-btn").forEach((btn) => btn.onclick = (e) => moveItem(e, 1));
    document.querySelectorAll("#imgToPdfList .remove-btn").forEach((btn) => btn.onclick = removeItem);
  }
  function moveItem(e, dir) {
    const idx = parseInt(e.currentTarget.getAttribute("data-index"), 10);
    if (idx + dir < 0 || idx + dir >= selectedImages.length) return;
    const temp = selectedImages[idx];
    selectedImages[idx] = selectedImages[idx + dir];
    selectedImages[idx + dir] = temp;
    renderList();
  }
  function removeItem(e) {
    const idx = parseInt(e.currentTarget.getAttribute("data-index"), 10);
    URL.revokeObjectURL(selectedImages[idx].preview);
    selectedImages.splice(idx, 1);
    renderList();
  }
  input.addEventListener("change", (e) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      selectedImages.push({
        file,
        preview: URL.createObjectURL(file)
      });
    });
    input.value = "";
    renderList();
  });
  async function convertImageToJpegBuffer(previewUrl) {
    const img = new Image();
    img.src = previewUrl;
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
    });
    const c = document.createElement("canvas");
    c.width = img.naturalWidth || img.width;
    c.height = img.naturalHeight || img.height;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0);
    const blob = await new Promise((resolve) => c.toBlob(resolve, "image/jpeg", 0.92));
    return blob.arrayBuffer();
  }
  actionBtn.addEventListener("click", async () => {
    if (selectedImages.length === 0) return;
    utils.showLoader("Converting JPG to PDF...", "text-pink-600");
    try {
      const { PDFDocument } = window.PDFLib;
      const pdfDoc = await PDFDocument.create();
      const pageMode = pageSizeSelect ? pageSizeSelect.value : "a4";
      for (const imgObj of selectedImages) {
        let pdfImage;
        if (imgObj.file.type === "image/jpeg") {
          const ab = await imgObj.file.arrayBuffer();
          try {
            pdfImage = await pdfDoc.embedJpg(ab);
          } catch (e) {
            const safeJpg = await convertImageToJpegBuffer(imgObj.preview);
            pdfImage = await pdfDoc.embedJpg(safeJpg);
          }
        } else if (imgObj.file.type === "image/png") {
          const ab = await imgObj.file.arrayBuffer();
          try {
            pdfImage = await pdfDoc.embedPng(ab);
          } catch (e) {
            const safeJpg = await convertImageToJpegBuffer(imgObj.preview);
            pdfImage = await pdfDoc.embedJpg(safeJpg);
          }
        } else {
          const safeJpg = await convertImageToJpegBuffer(imgObj.preview);
          pdfImage = await pdfDoc.embedJpg(safeJpg);
        }
        const dims = pdfImage.scale(1);
        const isLandscape = dims.width > dims.height;
        if (pageMode === "fit") {
          const pageW = isLandscape ? 841.89 : 595.28;
          const pageH = pageW * (dims.height / dims.width);
          const page = pdfDoc.addPage([pageW, pageH]);
          page.drawImage(pdfImage, { x: 0, y: 0, width: pageW, height: pageH });
        } else {
          const baseW = pageMode === "letter" ? 612 : 595.28;
          const baseH = pageMode === "letter" ? 792 : 841.89;
          const pageW = isLandscape ? baseH : baseW;
          const pageH = isLandscape ? baseW : baseH;
          const margin = 22;
          const availW = pageW - margin * 2;
          const availH = pageH - margin * 2;
          const ratio = Math.min(availW / dims.width, availH / dims.height);
          const drawW = dims.width * ratio;
          const drawH = dims.height * ratio;
          const x = (pageW - drawW) / 2;
          const y = (pageH - drawH) / 2;
          const page = pdfDoc.addPage([pageW, pageH]);
          page.drawImage(pdfImage, { x, y, width: drawW, height: drawH });
        }
      }
      const res = await utils.savePdfWithMetadata(pdfDoc, "JPG_to_PDF.pdf", "JPG to PDF Document");
      if (res && res.saved) {
        utils.showToast("PDF Ready!", `Saved "${res.filename}" cleanly.`);
        resetImgToPdfSession();
      }
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Failed to convert images to PDF.", "error");
    } finally {
      utils.hideLoader();
    }
  });
  function resetImgToPdfSession() {
    selectedImages.forEach((s) => {
      try { if (s && s.preview) URL.revokeObjectURL(s.preview); } catch (e) {}
    });
    selectedImages = [];
    if (input) input.value = "";
    renderList();
  }
  document.addEventListener("oneora:resultclose", (ev) => {
    if (ev && ev.detail && ev.detail.toolId === "imgToPdf") resetImgToPdfSession();
  });
}
function initExcelCleaner() {
  const input = document.getElementById("excelCleanerInput");
  input.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    input.value = "";
    utils.showLoader("Sanitizing Rows...", "text-amber-500");
    try {
      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: "array" });
      const firstSheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[firstSheetName];
      const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 });
      if (jsonData.length <= 1) {
        utils.showToast("Info", "Nothing to sanitize.");
        utils.hideLoader();
        return;
      }
      const headers = jsonData[0];
      const uniqueRows = /* @__PURE__ */ new Set();
      const cleanedData = [headers];
      let removedCount = 0;
      for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i];
        if (row.length === 0 || row.every((cell) => cell === null || cell === void 0 || cell === "")) {
          continue;
        }
        const rowString = JSON.stringify(row);
        if (!uniqueRows.has(rowString)) {
          uniqueRows.add(rowString);
          cleanedData.push(row);
        } else {
          removedCount++;
        }
      }
      const newSheet = XLSX.utils.aoa_to_sheet(cleanedData);
      const newWorkbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(newWorkbook, newSheet, "CleanedData");
      const wbout = XLSX.write(newWorkbook, { bookType: "xlsx", type: "array" });
      const blob = new Blob([wbout], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      utils.downloadBlob(blob, file.name.replace(/\.[^/.]+$/, "") + "_cleaned.xlsx");
      utils.showToast("Success", `Sanitized. Eliminated ${removedCount} duplicates.`);
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Failed to sanitize spreadsheet.", "error");
    } finally {
      utils.hideLoader();
    }
  });
}
function initPdfScanner() {
  const cameraInput = document.getElementById("pdfScannerInput");
  const galleryInput = document.getElementById("pdfScannerGalleryInput");
  const emptyState = document.getElementById("pdfScannerEmptyState");
  const emptyCameraBtn = document.getElementById("scanEmptyCameraBtn");
  const emptyGalleryBtn = document.getElementById("scanEmptyGalleryBtn");
  const studioWorkspace = document.getElementById("scanStudioWorkspace");
  const bottomDock = document.getElementById("scanBottomDock");
  const docTitleInput = document.getElementById("scanDocTitleInput");
  const renameFocusBtn = document.getElementById("scanRenameFocusBtn");
  const headerCropBtn = document.getElementById("scanHeaderCropBtn");
  const pageCounterEl = document.getElementById("scanPageCounter");
  const activeFilterBadge = document.getElementById("scanActiveFilterBadge");
  const cropAutoFullToggle = document.getElementById("scanCropAutoFullToggle");
  const autoStraightenBtn = document.getElementById("scanAutoStraightenBtn");
  const undoDeleteBar = document.getElementById("scanUndoDeleteBar");
  const undoDeleteText = document.getElementById("scanUndoDeleteText");
  const undoDeleteBtn = document.getElementById("scanUndoDeleteBtn");
  const compareContainer = document.getElementById("scanCompareContainer");
  const compareOriginalLayer = document.getElementById("scanCompareOriginalLayer");
  const originalPreviewImg = document.getElementById("scanOriginalPreviewImg");
  const compareDivider = document.getElementById("scanCompareDivider");
  const compareBeforeLabel = document.getElementById("scanCompareBeforeLabel");
  const compareAfterLabel = document.getElementById("scanCompareAfterLabel");
  const liveCamBtn = document.getElementById("scanLiveCamBtn");
  const liveCamModal = document.getElementById("scanLiveCamModal");
  const liveViewport = document.getElementById("scanLiveViewport");
  const liveCamVideo = document.getElementById("scanLiveCamVideo");
  const liveEdgeCanvas = document.getElementById("scanLiveEdgeCanvas");
  const liveFocusRing = document.getElementById("scanLiveFocusRing");
  const cvProgressPill = document.getElementById("scanCvProgressPill");
  const shutterFlashEl = document.getElementById("scanShutterFlash");
  const liveFallbackOverlay = document.getElementById("scanLiveCamFallbackOverlay");
  const liveFallbackTitle = document.getElementById("scanLiveFallbackTitle");
  const liveFallbackMsg = document.getElementById("scanLiveFallbackMsg");
  const liveRetryCamBtn = document.getElementById("scanLiveRetryCamBtn");
  const liveSystemCamCardBtn = document.getElementById("scanLiveSystemCamCardBtn");
  const liveGalleryCardBtn = document.getElementById("scanLiveGalleryCardBtn");
  const liveHintPill = document.getElementById("scanLiveHintPill");
  const liveModeTitle = document.getElementById("scanLiveModeTitle");
  const liveEdgeHint = document.getElementById("scanLiveEdgeHint");
  const liveAutoToggleBtn = document.getElementById("scanLiveAutoToggleBtn");
  const liveAutoLabel = document.getElementById("scanLiveAutoLabel");
  const liveOptionsBtn = document.getElementById("scanLiveOptionsBtn");
  const liveCamCaptureBtn = document.getElementById("scanLiveCamCaptureBtn");
  const shutterProgressCircle = document.getElementById("scanShutterProgressCircle");
  const liveThumbStackBtn = document.getElementById("scanLiveThumbStackBtn");
  const liveThumbStackImg = document.getElementById("scanLiveThumbStackImg");
  const liveThumbBadge = document.getElementById("scanLiveThumbBadge");
  const liveCamCloseBtn = document.getElementById("scanLiveCamCloseBtn");
  const liveCamFallbackBtn = document.getElementById("scanLiveCamFallbackBtn");
  const liveGalleryBtn = document.getElementById("scanLiveGalleryBtn");
  const liveFlashBtn = document.getElementById("scanLiveFlashBtn");
  const liveFlashLabel = document.getElementById("scanLiveFlashLabel");
  const liveModesBtn = document.getElementById("scanLiveModesBtn");
  const liveModesBtnLabel = document.getElementById("scanLiveModesBtnLabel");
  const modesSheet = document.getElementById("scanModesSheet");
  const modesBackdrop = document.getElementById("scanModesBackdrop");
  const modesCloseBtn = document.getElementById("scanModesCloseBtn");
  const freezeEnhanceOverlay = document.getElementById("scanFreezeEnhanceOverlay");
  const enhanceCard = document.getElementById("scanEnhanceCard");
  const freezeCanvas = document.getElementById("scanFreezeCanvas");
  const enhanceQuickImg = document.getElementById("scanEnhanceQuickImg");
  const enhanceLabel = document.getElementById("scanEnhanceLabel");
  const hdUpgradeStatus = document.getElementById("scanHdUpgradeStatus");
  const pagesStripWrap = document.getElementById("scanPagesStripWrap");
  const extractTextBtn = document.getElementById("scanExtractTextBtn");
  const extractTextSheet = document.getElementById("scanExtractTextSheet");
  const extractTextBackdrop = document.getElementById("scanExtractTextBackdrop");
  const extractCloseBtn = document.getElementById("scanExtractCloseBtn");
  const extractLangSelect = document.getElementById("scanExtractLangSelect");
  const extractScopeSelect = document.getElementById("scanExtractScopeSelect");
  const extractRerunBtn = document.getElementById("scanExtractRerunBtn");
  const extractStatusEl = document.getElementById("scanExtractStatus");
  const extractOutputEl = document.getElementById("scanExtractOutput");
  const extractCopyBtn = document.getElementById("scanExtractCopyBtn");
  const extractDownloadBtn = document.getElementById("scanExtractDownloadBtn");
  const liveModeChips = document.querySelectorAll(".oneora-scan-mode-chip");
  const liveMultiPageBar = document.getElementById("scanLiveMultiPageBar");
  const liveThumbStrip = document.getElementById("scanLiveThumbStrip");
  const livePageCountEl = document.getElementById("scanLivePageCount");
  const liveDoneBtn = document.getElementById("scanLiveDoneBtn");
  const optionsSheet = document.getElementById("scanOptionsSheet");
  const optionsBackdrop = document.getElementById("scanOptionsBackdrop");
  const optionsCloseBtn = document.getElementById("scanOptionsCloseBtn");
  const optionsDoneBtn = document.getElementById("scanOptionsDoneBtn");
  const sheetFilterBtns = document.querySelectorAll(".scan-sheet-filter-btn");
  const setAutoCapture = document.getElementById("scanSetAutoCapture");
  const setAutoCrop = document.getElementById("scanSetAutoCrop");
  const settingsBtn = document.getElementById("scanSettingsBtn");
  const settingsPanel = document.getElementById("scanSettingsPanel");
  const setPageSize = document.getElementById("scanSetPageSize");
  const setQuality = document.getElementById("scanSetQuality");
  const setExportFormat = document.getElementById("scanSetExportFormat");
  const setSearchablePdf = document.getElementById("scanSetSearchablePdf");
  const openDebugLabBtn = document.getElementById("scanOpenDebugLabBtn");
  const setAutoMagic = document.getElementById("scanSetAutoMagic");
  const mainPreviewImg = document.getElementById("scanMainPreviewImg");
  const quadCropCanvas = document.getElementById("scanQuadCropCanvas");
  const cleanupCanvas = document.getElementById("scanCleanupCanvas");
  const prevPageBtn = document.getElementById("scanPrevPageBtn");
  const nextPageBtn = document.getElementById("scanNextPageBtn");
  const cropControlsBar = document.getElementById("scanCropControlsBar");
  const cropHintText = document.getElementById("scanCropHintText");
  const quadAutoBtn = document.getElementById("scanQuadAutoBtn");
  const quadFullBtn = document.getElementById("scanQuadFullBtn");
  const quadResetBtn = document.getElementById("scanQuadResetBtn");
  const quadApplyAllBtn = document.getElementById("scanQuadApplyAllBtn");
  const quadCancelBtn = document.getElementById("scanQuadCancelBtn");
  const quadApplyBtn = document.getElementById("scanQuadApplyBtn");
  const cleanupControlsBar = document.getElementById("scanCleanupControlsBar");
  const cleanupBrushSlider = document.getElementById("scanCleanupBrushSize");
  const cleanupUndoBtn = document.getElementById("scanCleanupUndoBtn");
  const cleanupDoneBtn = document.getElementById("scanCleanupDoneBtn");
  const filtersDrawer = document.getElementById("scanFiltersDrawer");
  const applyFilterAllBtn = document.getElementById("scanApplyFilterAllBtn");
  const filterChips = document.querySelectorAll(".scan-filter-chip");
  const adjustDrawer = document.getElementById("scanAdjustDrawer");
  const adjustBackdrop = document.getElementById("scanAdjustBackdrop");
  const adjustCloseBtn = document.getElementById("scanAdjustCloseBtn");
  const adjustDoneBtn = document.getElementById("scanAdjustDoneBtn");
  const adjustResetBtn = document.getElementById("scanAdjustResetBtn");
  const adjustApplyAllBtn = document.getElementById("scanAdjustApplyAllBtn");
  const brightSlider = document.getElementById("scanBrightSlider");
  const brightVal = document.getElementById("scanBrightVal");
  const contrastSlider = document.getElementById("scanContrastSlider");
  const contrastVal = document.getElementById("scanContrastVal");
  const sharpSlider = document.getElementById("scanSharpSlider");
  const sharpVal = document.getElementById("scanSharpVal");
  const filmstripList = document.getElementById("pdfScannerList");
  const toolAiAuto = document.getElementById("scanToolAiAuto");
  const toolCrop = document.getElementById("scanToolStraighten");
  const toolFilters = document.getElementById("scanToolFilters");
  const toolAdjust = document.getElementById("scanToolAdjust");
  const toolRotate = document.getElementById("scanToolRotate");
  const toolCleanup = document.getElementById("scanToolCleanup");
  const toolMoveLeft = document.getElementById("scanToolMoveLeft");
  const toolMoveRight = document.getElementById("scanToolMoveRight");
  const toolRetake = document.getElementById("scanToolRetake");
  const toolDeletePage = document.getElementById("scanToolDeletePage");
  const addCameraBtn = document.getElementById("scanAddCameraBtn");
  const addGalleryBtn = document.getElementById("scanAddGalleryBtn");
  const sharePdfBtn = document.getElementById("scanSharePdfBtn");
  const saveToVaultBtn = document.getElementById("scanSaveToVaultBtn");
  const savePdfBtn = document.getElementById("pdfScannerActionBtn");
  const emptyModesBtn = document.getElementById("scanEmptyModesBtn");
  const moreOpenModesBtn = document.getElementById("scanMoreOpenModesBtn");
  const modesLiveBetaBtn = document.getElementById("scanModesLiveBetaBtn");
  const metaTitleInput = document.getElementById("scanMetaTitleInput");
  const metaAuthorInput = document.getElementById("scanMetaAuthorInput");
  const metaSubjectInput = document.getElementById("scanMetaSubjectInput");
  if (!cameraInput || !studioWorkspace) return;

  function formatAutoScanBaseName(dateObj) {
    const d = dateObj instanceof Date && !isNaN(dateObj.getTime()) ? dateObj : /* @__PURE__ */ new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `ONEORA_Scan_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
  }
  let userEditedDocTitle = false;
  function resetAutoDocTitle() {
    userEditedDocTitle = false;
    if (docTitleInput) {
      docTitleInput.value = formatAutoScanBaseName();
    }
  }
  resetAutoDocTitle();
  if (docTitleInput) {
    docTitleInput.addEventListener("input", () => {
      userEditedDocTitle = Boolean(docTitleInput.value && docTitleInput.value.trim().length > 0);
    });
  }
  if (metaAuthorInput) {
    try {
      const savedAuthor = localStorage.getItem("oneora_default_author") || "";
      if (savedAuthor) metaAuthorInput.value = savedAuthor;
    } catch (e) {}
  }
  if (renameFocusBtn && docTitleInput) {
    renameFocusBtn.addEventListener("click", () => {
      if (typeof window.haptic === "function") window.haptic("light");
      docTitleInput.focus();
      try { docTitleInput.select(); } catch (e) {}
    });
  }

  // IndexedDB persistence for active scan session (survives Android Activity recreation after system camera)
  const SCAN_SESSION_DB_NAME = "oneora_scan_session_v1";
  const SCAN_SESSION_STORE_META = "meta";
  const SCAN_SESSION_STORE_PAGES = "pages";
  let scanSessionDbPromise = null;
  let persistSessionTimer = null;
  let persistSessionInFlight = Promise.resolve();
  let sessionRestoredOnce = false;

  function openScanSessionDb() {
    if (scanSessionDbPromise) return scanSessionDbPromise;
    if (typeof indexedDB === "undefined") return Promise.resolve(null);
    scanSessionDbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(SCAN_SESSION_DB_NAME, 1);
        req.onupgradeneeded = (ev) => {
          const db = ev.target.result;
          if (!db.objectStoreNames.contains(SCAN_SESSION_STORE_META)) {
            db.createObjectStore(SCAN_SESSION_STORE_META);
          }
          if (!db.objectStoreNames.contains(SCAN_SESSION_STORE_PAGES)) {
            db.createObjectStore(SCAN_SESSION_STORE_PAGES, { keyPath: "id" });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
    return scanSessionDbPromise;
  }

  function clearPersistedScanSession() {
    clearTimeout(persistSessionTimer);
    persistSessionTimer = null;
    persistSessionInFlight = persistSessionInFlight.then(async () => {
      const db = await openScanSessionDb();
      if (!db) return;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction([SCAN_SESSION_STORE_META, SCAN_SESSION_STORE_PAGES], "readwrite");
          tx.objectStore(SCAN_SESSION_STORE_META).clear();
          tx.objectStore(SCAN_SESSION_STORE_PAGES).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (e) {
          resolve();
        }
      });
    });
    return persistSessionInFlight;
  }

  async function ensurePageOriginalBlob(page) {
    if (!page) return null;
    if (page.originalBlob instanceof Blob && page.originalBlob.size > 0) return page.originalBlob;
    if (page.originalBytes && page.originalBytes.length > 0) {
      page.originalBlob = new Blob([page.originalBytes], { type: page.originalMime || "image/jpeg" });
      return page.originalBlob;
    }
    if (page.originalImg) {
      try {
        const iw = page.originalImg.naturalWidth || page.originalImg.width || 0;
        const ih = page.originalImg.naturalHeight || page.originalImg.height || 0;
        if (iw > 0 && ih > 0) {
          const c = document.createElement("canvas");
          c.width = iw;
          c.height = ih;
          c.getContext("2d").drawImage(page.originalImg, 0, 0, iw, ih);
          const bytes = await canvasToBytesAsync(c, "image/jpeg", 0.92);
          releaseCanvasMemory(c);
          page.originalBlob = new Blob([bytes], { type: "image/jpeg" });
          return page.originalBlob;
        }
      } catch (e) {}
    }
    return null;
  }

  function flushPersistScanSession() {
    clearTimeout(persistSessionTimer);
    persistSessionTimer = null;
    const snapshotPages = pages.slice();
    const snapshotActive = activeIndex;
    const snapshotTitle = docTitleInput ? docTitleInput.value : "";
    const snapshotEdited = userEditedDocTitle;
    const snapshotMeta = {
      title: metaTitleInput ? metaTitleInput.value : "",
      author: metaAuthorInput ? metaAuthorInput.value : "",
      subject: metaSubjectInput ? metaSubjectInput.value : ""
    };
    persistSessionInFlight = persistSessionInFlight.then(async () => {
      const db = await openScanSessionDb();
      if (!db) return;
      if (snapshotPages.length === 0) {
        return new Promise((resolve) => {
          try {
            const tx = db.transaction([SCAN_SESSION_STORE_META, SCAN_SESSION_STORE_PAGES], "readwrite");
            tx.objectStore(SCAN_SESSION_STORE_META).clear();
            tx.objectStore(SCAN_SESSION_STORE_PAGES).clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          } catch (e) {
            resolve();
          }
        });
      }
      const records = [];
      for (let i = 0; i < snapshotPages.length; i++) {
        const p = snapshotPages[i];
        if (!p) continue;
        const origBlob = await ensurePageOriginalBlob(p);
        records.push({
          id: p.id,
          originalBlob: origBlob,
          originalMime: p.originalMime || "image/jpeg",
          corners: p.corners,
          autoCorners: p.autoCorners,
          confidence: p.confidence,
          lowConfidence: Boolean(p.lowConfidence),
          partialPage: Boolean(p.partialPage),
          scanMode: p.scanMode || "document",
          isFullPage: Boolean(p.isFullPage),
          manualCropped: Boolean(p.manualCropped),
          filter: p.filter || "magic",
          brightness: Number(p.brightness) || 0,
          contrast: Number(p.contrast) || 0,
          sharpness: Number(p.sharpness) || 0,
          rotationSteps: Number(p.rotationSteps) || 0,
          cleanupStrokes: Array.isArray(p.cleanupStrokes) ? p.cleanupStrokes : [],
          previewDataUrl: p.previewDataUrl || "",
          thumbDataUrl: p.thumbDataUrl || "",
          croppedOriginalDataUrl: p.croppedOriginalDataUrl || "",
          hdJpegBlob: (p.hdJpegBytes && p.hdJpegBytes.length > 0) ? new Blob([p.hdJpegBytes], { type: "image/jpeg" }) : null,
          hdExportKey: p.hdExportKey || ""
        });
      }
      return new Promise((resolve) => {
        try {
          const tx = db.transaction([SCAN_SESSION_STORE_META, SCAN_SESSION_STORE_PAGES], "readwrite");
          const pageStore = tx.objectStore(SCAN_SESSION_STORE_PAGES);
          const metaStore = tx.objectStore(SCAN_SESSION_STORE_META);
          pageStore.clear();
          for (let i = 0; i < records.length; i++) {
            pageStore.put(records[i]);
          }
          metaStore.put({
            pageIds: records.map((r) => r.id),
            activeIndex: snapshotActive,
            docTitle: snapshotTitle,
            userEditedDocTitle: snapshotEdited,
            pdfMeta: snapshotMeta,
            updatedAt: Date.now()
          }, "active");
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (e) {
          resolve();
        }
      });
    });
    return persistSessionInFlight;
  }

  function schedulePersistScanSession() {
    clearTimeout(persistSessionTimer);
    persistSessionTimer = setTimeout(() => {
      flushPersistScanSession();
    }, 180);
  }

  async function restorePersistedScanSession() {
    if (pages.length > 0) return true;
    const db = await openScanSessionDb();
    if (!db) return false;
    try {
      const data = await new Promise((resolve) => {
        try {
          const tx = db.transaction([SCAN_SESSION_STORE_META, SCAN_SESSION_STORE_PAGES], "readonly");
          const metaReq = tx.objectStore(SCAN_SESSION_STORE_META).get("active");
          const pagesReq = tx.objectStore(SCAN_SESSION_STORE_PAGES).getAll();
          let metaVal = null;
          let allPages = [];
          metaReq.onsuccess = () => { metaVal = metaReq.result || null; };
          pagesReq.onsuccess = () => { allPages = Array.isArray(pagesReq.result) ? pagesReq.result : []; };
          tx.oncomplete = () => resolve({ meta: metaVal, pages: allPages });
          tx.onerror = () => resolve(null);
        } catch (e) {
          resolve(null);
        }
      });
      if (!data || !data.meta || !Array.isArray(data.meta.pageIds) || data.meta.pageIds.length === 0) {
        return false;
      }
      // Expire stale orphaned sessions older than 24 hours
      if (data.meta.updatedAt && (Date.now() - data.meta.updatedAt) > 24 * 60 * 60 * 1000) {
        await clearPersistedScanSession();
        return false;
      }
      const byId = {};
      for (let i = 0; i < data.pages.length; i++) {
        if (data.pages[i] && data.pages[i].id) byId[data.pages[i].id] = data.pages[i];
      }
      const restored = [];
      for (let i = 0; i < data.meta.pageIds.length; i++) {
        const rec = byId[data.meta.pageIds[i]];
        if (!rec || !rec.originalBlob) continue;
        let decoded = null;
        try {
          decoded = await decodeScanBlobSafely(rec.originalBlob);
        } catch (decErr) {
          decoded = null;
        }
        if (!decoded || !decoded.img) continue;
        let hdBytes = null;
        if (rec.hdJpegBlob instanceof Blob && rec.hdJpegBlob.size > 0) {
          try {
            hdBytes = new Uint8Array(await rec.hdJpegBlob.arrayBuffer());
          } catch (e) {
            hdBytes = null;
          }
        }
        restored.push({
          id: rec.id,
          originalImg: decoded.img,
          originalBlob: rec.originalBlob,
          originalBytes: new Uint8Array(0),
          originalMime: rec.originalMime || "image/jpeg",
          corners: Array.isArray(rec.corners) && rec.corners.length === 4 ? rec.corners : cvUtils.defaultCorners(),
          autoCorners: Array.isArray(rec.autoCorners) && rec.autoCorners.length === 4 ? rec.autoCorners : cvUtils.defaultCorners(),
          confidence: typeof rec.confidence === "number" ? rec.confidence : 0.75,
          lowConfidence: Boolean(rec.lowConfidence),
          partialPage: Boolean(rec.partialPage),
          scanMode: rec.scanMode || "document",
          isFullPage: Boolean(rec.isFullPage),
          manualCropped: Boolean(rec.manualCropped),
          pendingAutoRotate: false,
          warpedCanvas: null,
          cleanupStrokes: Array.isArray(rec.cleanupStrokes) ? rec.cleanupStrokes : [],
          filter: rec.filter || "magic",
          brightness: Number(rec.brightness) || 0,
          contrast: Number(rec.contrast) || 0,
          sharpness: Number(rec.sharpness) || 0,
          rotationSteps: Number(rec.rotationSteps) || 0,
          previewDataUrl: rec.previewDataUrl || "",
          thumbDataUrl: rec.thumbDataUrl || "",
          croppedOriginalDataUrl: rec.croppedOriginalDataUrl || "",
          hdJpegBytes: hdBytes,
          hdExportKey: rec.hdExportKey || "",
          hdUpgrading: false,
          _hdVersion: 0,
          _hdPromise: null
        });
      }
      if (restored.length === 0) return false;
      pages = restored;
      activeIndex = Math.max(0, Math.min(pages.length - 1, typeof data.meta.activeIndex === "number" ? data.meta.activeIndex : pages.length - 1));
      if (docTitleInput && data.meta.userEditedDocTitle && data.meta.docTitle) {
        docTitleInput.value = data.meta.docTitle;
        userEditedDocTitle = true;
      }
      if (data.meta.pdfMeta) {
        if (metaTitleInput && data.meta.pdfMeta.title) metaTitleInput.value = data.meta.pdfMeta.title;
        if (metaAuthorInput && data.meta.pdfMeta.author) metaAuthorInput.value = data.meta.pdfMeta.author;
        if (metaSubjectInput && data.meta.pdfMeta.subject) metaSubjectInput.value = data.meta.pdfMeta.subject;
      }
      // Rebuild preview if any restored page lacked cached previewDataUrl
      for (let i = 0; i < pages.length; i++) {
        if (!pages[i].previewDataUrl || !pages[i].thumbDataUrl) {
          await refreshPagePreview(pages[i], { scheduleHd: false });
        }
      }
      sessionRestoredOnce = true;
      renderStudioUI();
      renderLiveMultiPageStrip();
      return true;
    } catch (e) {
      console.warn("Scan session restore skipped:", e);
      return false;
    }
  }
  function saveScanPrefs() {
    try {
      localStorage.setItem("oneora_scan_prefs_v1", JSON.stringify({
        pageSize: scanSettings.pageSize,
        qualityMode: scanSettings.qualityMode,
        exportFormat: scanSettings.exportFormat,
        searchablePdf: Boolean(scanSettings.searchablePdf),
        autoMagic: scanSettings.autoMagic,
        autoCrop: scanSettings.autoCrop,
        autoCapture: Boolean(scanSettings.autoCapture),
        scanMode: scanSettings.scanMode
      }));
    } catch (e) {}
  }
  function syncSheetFilterUI() {
    const active = scanSettings.autoMagic || "magic";
    sheetFilterBtns.forEach((btn) => {
      const match = btn.getAttribute("data-sheet-filter") === active;
      btn.classList.toggle("is-active", match);
      btn.setAttribute("aria-pressed", match ? "true" : "false");
    });
    if (setAutoMagic) setAutoMagic.value = active;
  }
  function openModesSheet() {
    if (!modesSheet) return;
    if (window.OneoraSheets && typeof window.OneoraSheets.open === "function") {
      window.OneoraSheets.open(modesSheet);
    } else {
      modesSheet.classList.remove("hidden");
      modesSheet.classList.add("flex");
      if (typeof window.haptic === "function") window.haptic("light");
    }
  }
  function closeModesSheet() {
    if (!modesSheet || modesSheet.classList.contains("hidden")) return;
    if (window.OneoraSheets && typeof window.OneoraSheets.close === "function") {
      window.OneoraSheets.close(modesSheet);
    } else {
      modesSheet.classList.add("hidden");
      modesSheet.classList.remove("flex");
    }
  }
  if (liveModesBtn) liveModesBtn.addEventListener("click", openModesSheet);
  if (emptyModesBtn) emptyModesBtn.addEventListener("click", openModesSheet);
  if (moreOpenModesBtn) {
    moreOpenModesBtn.addEventListener("click", () => {
      closeDrawers();
      openModesSheet();
    });
  }
  if (modesLiveBetaBtn) {
    modesLiveBetaBtn.addEventListener("click", () => {
      closeModesSheet();
      retakeTargetIndex = null;
      openLiveCamera();
    });
  }
  if (modesBackdrop) modesBackdrop.addEventListener("click", closeModesSheet);
  if (modesCloseBtn) modesCloseBtn.addEventListener("click", closeModesSheet);
  function openScanOptionsSheet() {
    if (!optionsSheet) return;
    closeModesSheet();
    syncSheetFilterUI();
    if (setPageSize) setPageSize.value = scanSettings.pageSize;
    if (setQuality) setQuality.value = scanSettings.qualityMode;
    if (setExportFormat) setExportFormat.value = scanSettings.exportFormat || "jpeg";
    if (setSearchablePdf) setSearchablePdf.checked = Boolean(scanSettings.searchablePdf);
    if (setAutoCapture) setAutoCapture.checked = Boolean(scanSettings.autoCapture);
    if (setAutoCrop) setAutoCrop.checked = scanSettings.autoCrop !== false;
    if (window.OneoraSheets && typeof window.OneoraSheets.open === "function") {
      window.OneoraSheets.open(optionsSheet);
    } else {
      optionsSheet.classList.remove("hidden");
      optionsSheet.classList.add("flex");
      if (typeof window.haptic === "function") window.haptic("medium");
    }
  }
  function closeScanOptionsSheet() {
    if (!optionsSheet || optionsSheet.classList.contains("hidden")) return;
    if (window.OneoraSheets && typeof window.OneoraSheets.close === "function") {
      window.OneoraSheets.close(optionsSheet);
    } else {
      optionsSheet.classList.add("hidden");
      optionsSheet.classList.remove("flex");
    }
  }
  if (settingsBtn) {
    settingsBtn.addEventListener("click", openScanOptionsSheet);
  }
  if (liveOptionsBtn) {
    liveOptionsBtn.addEventListener("click", openScanOptionsSheet);
  }
  if (optionsBackdrop) optionsBackdrop.addEventListener("click", closeScanOptionsSheet);
  if (optionsCloseBtn) optionsCloseBtn.addEventListener("click", closeScanOptionsSheet);
  if (optionsDoneBtn) optionsDoneBtn.addEventListener("click", closeScanOptionsSheet);
  sheetFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = btn.getAttribute("data-sheet-filter") || "magic";
      scanSettings.autoMagic = val;
      syncSheetFilterUI();
      saveScanPrefs();
      if (typeof window.haptic === "function") window.haptic("select");
    });
  });
  if (setPageSize) {
    setPageSize.value = scanSettings.pageSize;
    setPageSize.addEventListener("change", (e) => {
      scanSettings.pageSize = e.target.value;
      saveScanPrefs();
    });
  }
  if (setQuality) {
    setQuality.value = scanSettings.qualityMode;
    setQuality.addEventListener("change", (e) => {
      const mode = e.target.value || "high";
      scanSettings.qualityMode = mode;
      scanSettings.quality = mode === "original" ? 0.95 : mode === "high" ? 0.94 : 0.92;
      saveScanPrefs();
    });
  }
  if (setExportFormat) {
    setExportFormat.value = scanSettings.exportFormat || "jpeg";
    setExportFormat.addEventListener("change", (e) => {
      scanSettings.exportFormat = e.target.value === "png" ? "png" : "jpeg";
      saveScanPrefs();
    });
  }
  if (setSearchablePdf) {
    setSearchablePdf.checked = Boolean(scanSettings.searchablePdf);
    setSearchablePdf.addEventListener("change", (e) => {
      scanSettings.searchablePdf = Boolean(e.target.checked);
      saveScanPrefs();
    });
  }
  if (setAutoMagic) {
    setAutoMagic.value = scanSettings.autoMagic || "magic";
    setAutoMagic.addEventListener("change", (e) => {
      scanSettings.autoMagic = e.target.value || "magic";
      syncSheetFilterUI();
      saveScanPrefs();
    });
  }
  if (setAutoCapture) {
    setAutoCapture.checked = Boolean(scanSettings.autoCapture);
    setAutoCapture.addEventListener("change", (e) => {
      scanSettings.autoCapture = Boolean(e.target.checked);
      liveAutoHoldSince = 0;
      if (!scanSettings.autoCapture) setShutterProgress(0, false);
      syncAutoCaptureUI();
      saveScanPrefs();
    });
  }
  if (setAutoCrop) {
    setAutoCrop.checked = scanSettings.autoCrop !== false;
    setAutoCrop.addEventListener("change", (e) => {
      scanSettings.autoCrop = Boolean(e.target.checked);
      saveScanPrefs();
    });
  }
  syncSheetFilterUI();
  const filterLabels = {
    original: "Original",
    magic: "Auto Clean",
    color: "Colour",
    vivid: "Auto Clean",
    gray: "Grayscale",
    bw: "B&W",
    autopro: "Auto Clean",
    whiteboard: "Auto Clean"
  };
  let pages = [];
  let activeIndex = -1;
  let stageMode = "preview";
  let filtersBarOpen = true;
  let retakeTargetIndex = null;
  let cropDraftCorners = null;
  let cropInitialCorners = null;
  let draggingCornerIdx = -1; // 0..3 corners, 4..7 edge midpoints
  let dragEdgeStart = null;
  let isDrawingCleanup = false;
  let currentCleanupStroke = null;
  let liveStream = null;
  let liveTorchOn = false;
  let liveEdgeRaf = 0;
  let liveLastDetectAt = 0;
  let liveDetectInFlight = false;
  let liveDetectedQuad = null;
  let liveSmoothQuad = null;
  let liveCornerHistory = [];
  let liveStableSince = 0;
  let liveLocked = false;
  let liveExposureLocked = false;
  let liveLastPartial = false;
  let livePartialHint = "";
  let liveFocusTimer = null;
  let lastBlurRejectAt = 0;
  let liveScratchCanvas = null;
  let liveOriginSection = "homeDashboard";
  let liveCaptureBusy = false;
  let cvWarmupTriggered = false;
  let liveAutoHoldSince = 0;
  let lastAutoCaptureAt = 0;
  let prevLivePageCount = 0;
  let compareSplitPct = 14;
  let compareCrossedMid = false;
  let isDraggingCompare = false;
  let lastDeletedScanPage = null;
  let undoDeleteTimer = null;
  let cachedExportResult = null;
  let extractTextBusy = false;
  const SHUTTER_RING_CIRC = 2 * Math.PI * 40;
  if (shutterProgressCircle) {
    shutterProgressCircle.style.strokeDasharray = SHUTTER_RING_CIRC.toFixed(2);
    shutterProgressCircle.style.strokeDashoffset = SHUTTER_RING_CIRC.toFixed(2);
  }
  function setShutterProgress(ratio, isLockedState) {
    const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
    if (shutterProgressCircle) {
      shutterProgressCircle.style.strokeDashoffset = (SHUTTER_RING_CIRC * (1 - clamped)).toFixed(2);
    }
    if (liveCamCaptureBtn) {
      liveCamCaptureBtn.classList.toggle("is-ring-active", clamped > 0.02);
      liveCamCaptureBtn.classList.toggle("is-ring-locked", Boolean(isLockedState));
    }
  }
  function syncAutoCaptureUI() {
    const on = Boolean(scanSettings.autoCapture);
    if (liveAutoToggleBtn) {
      liveAutoToggleBtn.setAttribute("aria-pressed", on ? "true" : "false");
      liveAutoToggleBtn.classList.toggle("is-auto-on", on);
    }
    if (liveAutoLabel) {
      liveAutoLabel.textContent = on ? "Auto" : "Manual";
    }
    if (setAutoCapture) {
      setAutoCapture.checked = on;
    }
  }
  syncAutoCaptureUI();
  if (liveAutoToggleBtn) {
    liveAutoToggleBtn.addEventListener("click", () => {
      scanSettings.autoCapture = !Boolean(scanSettings.autoCapture);
      liveAutoHoldSince = 0;
      if (!scanSettings.autoCapture) setShutterProgress(0, false);
      syncAutoCaptureUI();
      saveScanPrefs();
      if (typeof window.haptic === "function") window.haptic("select");
    });
  }
  let cvProgressUnsub = null;
  function ensureScannerOpenCV() {
    if (cvWarmupTriggered) return;
    cvWarmupTriggered = true;
    // Skip heavy 10.3MB OpenCV WASM download/compile on low-RAM phones — fast pure-JS worker runs instantly
    const caps = window.OneoraCapabilities;
    if (caps && caps.isLowRam) return;
    // Defer WASM warmup so opening the camera and live viewfinder never stall on worker thread
    setTimeout(function() {
      if (cvProgressUnsub) {
        try { cvProgressUnsub(); } catch (e) {}
      }
      cvProgressUnsub = scanWorkerBridge.onEvent("cvProgress", function(info) {
        if (!cvProgressPill) return;
        const pct = info && typeof info.pct === "number" ? info.pct : 0;
        if (pct >= 100) {
          cvProgressPill.classList.add("hidden");
        }
      });
      scanWorkerBridge.initOpenCV().then(function() {
        if (cvProgressPill) cvProgressPill.classList.add("hidden");
      });
    }, 3200);
  }
  function isCornersFullPage(corners) {
    if (!corners || corners.length !== 4) return true;
    const eps = 0.015;
    return corners[0].x <= eps && corners[0].y <= eps && corners[1].x >= 1 - eps && corners[1].y <= eps && corners[2].x >= 1 - eps && corners[2].y >= 1 - eps && corners[3].x <= eps && corners[3].y >= 1 - eps;
  }
  // Fast header-only image dimension & EXIF orientation parser (0 KB bitmap RAM for 48-200MP safety)
  async function readImageHeaderInfo(blob) {
    try {
      const slice = blob.slice(0, Math.min(blob.size || 0, 131072));
      const ab = await slice.arrayBuffer();
      const v = new DataView(ab);
      const len = v.byteLength;
      if (len < 24) return null;

      // PNG: 89 50 4E 47
      if (v.getUint32(0) === 0x89504E47) {
        return { width: v.getUint32(16), height: v.getUint32(20), orientation: 1 };
      }

      // WebP: RIFF....WEBP
      if (v.getUint32(0) === 0x52494646 && v.getUint32(8) === 0x57454250) {
        const chunk = v.getUint32(12);
        if (chunk === 0x56503858 && len >= 30) { // VP8X
          const w = 1 + (v.getUint8(24) | (v.getUint8(25) << 8) | (v.getUint8(26) << 16));
          const h = 1 + (v.getUint8(27) | (v.getUint8(28) << 8) | (v.getUint8(29) << 16));
          return { width: w, height: h, orientation: 1 };
        }
        if (chunk === 0x56503820 && len >= 30) { // VP8
          return { width: v.getUint16(26, true) & 0x3FFF, height: v.getUint16(28, true) & 0x3FFF, orientation: 1 };
        }
        if (chunk === 0x5650384C && len >= 25) { // VP8L
          const b0 = v.getUint8(21), b1 = v.getUint8(22), b2 = v.getUint8(23), b3 = v.getUint8(24);
          const w = 1 + (((b1 & 0x3F) << 8) | b0);
          const h = 1 + (((b3 & 0x0F) << 10) | (b2 << 2) | ((b1 & 0xC0) >> 6));
          return { width: w, height: h, orientation: 1 };
        }
      }

      // JPEG: FF D8
      if (v.getUint16(0) === 0xFFD8) {
        let offset = 2;
        let width = 0;
        let height = 0;
        let orientation = 1;
        while (offset + 4 <= len) {
          if (v.getUint8(offset) !== 0xFF) break;
          while (offset < len && v.getUint8(offset) === 0xFF) offset++;
          if (offset >= len) break;
          const marker = v.getUint8(offset++);
          if (marker === 0xD9 || marker === 0xDA) break;
          if (offset + 2 > len) break;
          const segLen = v.getUint16(offset);
          if (segLen < 2 || offset + segLen > len) break;

          // APP1 EXIF Orientation tag (0x0112)
          if (marker === 0xE1 && segLen >= 16 && v.getUint32(offset + 2) === 0x45786966) {
            const tiff = offset + 8;
            const little = v.getUint16(tiff) === 0x4949;
            const firstIfd = v.getUint32(tiff + 4, little);
            const dirStart = tiff + firstIfd;
            if (dirStart + 2 <= offset + segLen) {
              const entries = v.getUint16(dirStart, little);
              for (let e = 0; e < entries; e++) {
                const ent = dirStart + 2 + e * 12;
                if (ent + 12 > offset + segLen) break;
                if (v.getUint16(ent, little) === 0x0112) {
                  orientation = v.getUint16(ent + 8, little) || 1;
                  break;
                }
              }
            }
          }

          // SOF0 / SOF1 / SOF2 / SOF3
          if (marker === 0xC0 || marker === 0xC1 || marker === 0xC2 || marker === 0xC3) {
            if (offset + 7 <= len) {
              height = v.getUint16(offset + 3);
              width = v.getUint16(offset + 5);
              break;
            }
          }
          offset += segLen;
        }
        if (width > 0 && height > 0) {
          return { width, height, orientation };
        }
      }
    } catch (e) {}
    return null;
  }

  function loadImageFromFile(file) {
    function loadViaDataUrl(f) {
      return new Promise((resolve, reject) => {
        try {
          const reader = new FileReader();
          reader.onload = () => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = (err) => reject(err);
            img.src = reader.result;
          };
          reader.onerror = (err) => reject(err);
          reader.readAsDataURL(f);
        } catch (err) {
          reject(err);
        }
      });
    }
    return new Promise((resolve, reject) => {
      let url = "";
      try {
        url = URL.createObjectURL(file);
      } catch (e) {
        loadViaDataUrl(file).then(resolve, reject);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try { URL.revokeObjectURL(url); } catch (e) {}
        if ((img.naturalWidth || img.width) > 0 && (img.naturalHeight || img.height) > 0) {
          resolve(img);
        } else {
          loadViaDataUrl(file).then(resolve, reject);
        }
      };
      img.onerror = () => {
        try { URL.revokeObjectURL(url); } catch (e) {}
        loadViaDataUrl(file).then(resolve, reject);
      };
      img.src = url;
    });
  }

  function canvasToImageAndBlob(canvas, jpegQuality) {
    return new Promise((resolve, reject) => {
      const q = jpegQuality || 0.93;
      const finishWithBlob = (blob) => {
        const url = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
          resolve({ img, storageBlob: blob, objectUrl: url });
        };
        img.onerror = (err) => {
          try { URL.revokeObjectURL(url); } catch (e) {}
          reject(err);
        };
        img.src = url;
      };
      if (typeof canvas.toBlob === "function") {
        canvas.toBlob((blob) => {
          if (blob) {
            finishWithBlob(blob);
          } else {
            const dataUrl = canvas.toDataURL("image/jpeg", q);
            const img = new Image();
            img.onload = () => resolve({ img, storageBlob: null, objectUrl: "" });
            img.onerror = reject;
            img.src = dataUrl;
          }
        }, "image/jpeg", q);
      } else {
        const dataUrl = canvas.toDataURL("image/jpeg", q);
        const img = new Image();
        img.onload = () => resolve({ img, storageBlob: null, objectUrl: "" });
        img.onerror = reject;
        img.src = dataUrl;
      }
    });
  }

  // EXIF-aware createImageBitmap decoder with 48-200MP memory guard (caps long edge to 3200px / 2048px low-RAM)
  async function decodeScanBlobSafely(blob, customMaxEdge) {
    const caps = window.OneoraCapabilities;
    const defaultCap = (caps && caps.isLowRam) ? 2048 : 3200;
    const maxEdge = (typeof customMaxEdge === "number" && customMaxEdge >= 480)
      ? Math.min(defaultCap, Math.round(customMaxEdge))
      : defaultCap;

    if (typeof createImageBitmap === "function") {
      let bmp = null;
      try {
        const info = await readImageHeaderInfo(blob);
        const bmpOpts = { imageOrientation: "from-image" };
        if (info && info.width > 0 && info.height > 0) {
          const swapped = info.orientation >= 5 && info.orientation <= 8;
          const orientedW = swapped ? info.height : info.width;
          const orientedH = swapped ? info.width : info.height;
          const longEdge = Math.max(orientedW, orientedH);
          if (longEdge > maxEdge) {
            const ratio = maxEdge / longEdge;
            bmpOpts.resizeWidth = Math.max(64, Math.round(orientedW * ratio));
            bmpOpts.resizeQuality = "high";
          }
        }
        try {
          bmp = await createImageBitmap(blob, bmpOpts);
        } catch (optErr) {
          // Fallback if browser rejects resizeWidth or imageOrientation options
          bmp = await createImageBitmap(blob, { imageOrientation: "from-image" }).catch(() => createImageBitmap(blob));
        }
        if (bmp && bmp.width > 0 && bmp.height > 0) {
          let outW = bmp.width;
          let outH = bmp.height;
          const bmpLong = Math.max(outW, outH);
          if (bmpLong > maxEdge) {
            const r = maxEdge / bmpLong;
            outW = Math.max(64, Math.round(outW * r));
            outH = Math.max(64, Math.round(outH * r));
          }
          const c = document.createElement("canvas");
          c.width = outW;
          c.height = outH;
          const ctx = c.getContext("2d");
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(bmp, 0, 0, outW, outH);
          try { bmp.close(); } catch (e) {}
          bmp = null;
          const res = await canvasToImageAndBlob(c, 0.93);
          releaseCanvasMemory(c);
          return {
            img: res.img,
            storageBlob: res.storageBlob || blob,
            wasDownscaled: Boolean((info && Math.max(info.width, info.height) > maxEdge) || bmpLong > maxEdge)
          };
        }
      } catch (bmpErr) {
        if (bmp) {
          try { bmp.close(); } catch (e) {}
        }
      }
    }

    const rawImg = await loadImageFromFile(blob);
    const normImg = await normalizeScanImageMemory(rawImg, maxEdge);
    return {
      img: normImg,
      storageBlob: blob,
      wasDownscaled: normImg !== rawImg
    };
  }
  window.OneoraDecodeImageSafely = decodeScanBlobSafely;

  function normalizeScanImageMemory(img, customMaxEdge) {
    const natW = img.naturalWidth || img.width || 0;
    const natH = img.naturalHeight || img.height || 0;
    const caps = window.OneoraCapabilities;
    // Cap long edge at 3200px (2048px on low-RAM phones) for crisp warp & stable memory
    const defaultCap = (caps && caps.isLowRam) ? 2048 : 3200;
    const maxEdge = (typeof customMaxEdge === "number" && customMaxEdge >= 480)
      ? Math.min(defaultCap, Math.round(customMaxEdge))
      : defaultCap;
    if (natW <= maxEdge && natH <= maxEdge) {
      return Promise.resolve(img);
    }
    const ratio = maxEdge / Math.max(natW, natH);
    const w = Math.max(64, Math.round(natW * ratio));
    const h = Math.max(64, Math.round(natH * ratio));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);
    const dataUrl = c.toDataURL("image/jpeg", 0.93);
    c.width = 0;
    c.height = 0;
    return new Promise((resolve) => {
      const safeImg = new Image();
      safeImg.onload = () => resolve(safeImg);
      safeImg.onerror = () => resolve(img);
      safeImg.src = dataUrl;
    });
  }
  function releaseCanvasMemory(c) {
    if (!c) return;
    try {
      c.width = 0;
      c.height = 0;
    } catch (e) {}
  }
  function evictInactiveScanCanvases(keepTarget) {
    if (!Array.isArray(pages) || pages.length <= 1) return;
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      if (!p || !p.warpedCanvas) continue;
      if (p === keepTarget || i === keepTarget) continue;
      releaseCanvasMemory(p.warpedCanvas);
      p.warpedCanvas = null;
    }
  }
  function rotateCanvas90(srcCanvas, times = 1) {
    const steps = (times % 4 + 4) % 4;
    if (steps === 0) return srcCanvas;
    const w = srcCanvas.width;
    const h = srcCanvas.height;
    const out = document.createElement("canvas");
    out.width = steps % 2 === 1 ? h : w;
    out.height = steps % 2 === 1 ? w : h;
    const ctx = out.getContext("2d");
    ctx.translate(out.width / 2, out.height / 2);
    ctx.rotate(steps * Math.PI / 2);
    ctx.drawImage(srcCanvas, -w / 2, -h / 2);
    return out;
  }
  function applyCleanupStrokesToCanvas(canvas, strokes) {
    if (!strokes || strokes.length === 0) return;
    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#ffffff";
    ctx.fillStyle = "#ffffff";
    const minDim = Math.min(canvas.width, canvas.height);
    for (const stroke of strokes) {
      if (!stroke.points || stroke.points.length === 0) continue;
      const pxWidth = Math.max(4, stroke.sizeRatio * minDim);
      ctx.lineWidth = pxWidth;
      if (stroke.points.length === 1) {
        const pt = stroke.points[0];
        ctx.beginPath();
        ctx.arc(pt.x * canvas.width, pt.y * canvas.height, pxWidth / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(stroke.points[0].x * canvas.width, stroke.points[0].y * canvas.height);
        for (let i = 1; i < stroke.points.length; i++) {
          ctx.lineTo(stroke.points[i].x * canvas.width, stroke.points[i].y * canvas.height);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  async function renderPageCanvasAsync(page, maxDim = 2400, opts = {}) {
    const isPreview = Boolean(opts && opts.isPreview);
    const isFull = isCornersFullPage(page.corners);
    const runAutoRotate = Boolean(page.pendingAutoRotate);

    // Fast path for interactive preview (filter chips, brightness/contrast/sharpness sliders, rotate):
    // reuse cached warpedCanvas instead of re-warping the full-res photo every time!
    if (isPreview && page.warpedCanvas && !runAutoRotate && (page._warpedMaxDim || 0) >= maxDim) {
      const enhanced = await cvUtils.enhanceCanvasAsync(page.warpedCanvas, {
        filter: page.filter,
        brightness: page.brightness,
        contrast: page.contrast,
        sharpness: page.sharpness,
        fastPreview: true
      });
      const deltaSteps = ((page.rotationSteps || 0) - (page._warpedBaseRotation || 0) + 4) % 4;
      const rotated = deltaSteps === 0 ? enhanced : rotateCanvas90(enhanced, deltaSteps);
      if (rotated !== enhanced) releaseCanvasMemory(enhanced);
      applyCleanupStrokesToCanvas(rotated, page.cleanupStrokes);
      return rotated;
    }

    const enhanced = await cvUtils.warpAndEnhanceAsync(page.originalImg, page.corners, {
      maxDim,
      filter: page.filter,
      brightness: page.brightness,
      contrast: page.contrast,
      sharpness: page.sharpness,
      isFullPage: isFull,
      scanMode: page.scanMode || scanSettings.scanMode || "document",
      trimEdge: !isFull,
      autoRotate: runAutoRotate,
      fastPreview: isPreview,
      returnWarped: isPreview
    });
    if (isPreview && enhanced && enhanced._warpedCanvas) {
      if (page.warpedCanvas && page.warpedCanvas !== enhanced._warpedCanvas) {
        releaseCanvasMemory(page.warpedCanvas);
      }
      page.warpedCanvas = enhanced._warpedCanvas;
      page._warpedMaxDim = maxDim;
      page._warpedBaseRotation = runAutoRotate
        ? ((page.rotationSteps || 0) + (enhanced._autoRotationSteps || 0)) % 4
        : 0;
      page._croppedOrigKey = "";
      page._filterThumbsKey = "";
      enhanced._warpedCanvas = null;
    }
    let rotated = enhanced;
    if (runAutoRotate) {
      const autoSteps = enhanced && typeof enhanced._autoRotationSteps === "number" ? enhanced._autoRotationSteps : 0;
      page.pendingAutoRotate = false;
      if (autoSteps !== 0) {
        page.rotationSteps = (page.rotationSteps + autoSteps) % 4;
      }
    } else {
      rotated = rotateCanvas90(enhanced, page.rotationSteps);
      if (rotated !== enhanced) releaseCanvasMemory(enhanced);
    }
    applyCleanupStrokesToCanvas(rotated, page.cleanupStrokes);
    return rotated;
  }
  function renderPageCanvas(page, maxDim = 2400) {
    const isFull = isCornersFullPage(page.corners);
    if (!page.warpedCanvas) {
      page.warpedCanvas = isFull ? (() => {
        const c = document.createElement("canvas");
        const nw = page.originalImg.naturalWidth || page.originalImg.width;
        const nh = page.originalImg.naturalHeight || page.originalImg.height;
        const r = Math.min(1, maxDim / Math.max(nw, nh));
        c.width = Math.max(64, Math.round(nw * r));
        c.height = Math.max(64, Math.round(nh * r));
        const ctx = c.getContext("2d");
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(page.originalImg, 0, 0, c.width, c.height);
        return c;
      })() : cvUtils.warpPerspectiveFromCorners(page.originalImg, page.corners, Math.max(2400, maxDim));
    }
    const enhanced = cvUtils.enhanceScanCanvas(
      page.warpedCanvas,
      page.filter,
      {
        brightness: page.brightness,
        contrast: page.contrast,
        sharpness: page.sharpness
      },
      maxDim
    );
    const rotated = rotateCanvas90(enhanced, page.rotationSteps);
    applyCleanupStrokesToCanvas(rotated, page.cleanupStrokes);
    return rotated;
  }
  function buildFilterThumbnailsForPage(page) {
    if (!page || !page.warpedCanvas) return;
    const deltaSteps = ((page.rotationSteps || 0) - (page._warpedBaseRotation || 0) + 4) % 4;
    const key = String(deltaSteps) + "_" + page.warpedCanvas.width + "x" + page.warpedCanvas.height;
    if (page._filterThumbsKey === key && page._filterThumbs) return;
    const rotatedBase = deltaSteps === 0 ? page.warpedCanvas : rotateCanvas90(page.warpedCanvas, deltaSteps);
    const tiny = document.createElement("canvas");
    const r = Math.min(1, 96 / Math.max(rotatedBase.width, rotatedBase.height));
    tiny.width = Math.max(36, Math.round(rotatedBase.width * r));
    tiny.height = Math.max(36, Math.round(rotatedBase.height * r));
    const tctx = tiny.getContext("2d");
    tctx.imageSmoothingEnabled = true;
    tctx.imageSmoothingQuality = "medium";
    tctx.drawImage(rotatedBase, 0, 0, tiny.width, tiny.height);
    const modes = ["magic", "color", "gray", "bw", "original"];
    const thumbs = {};
    for (let i = 0; i < modes.length; i++) {
      const m = modes[i];
      try {
        const c = m === "original" ? tiny : cvUtils.enhanceScanCanvas(tiny, m, { brightness: 0, contrast: 0, sharpness: 0 }, 96);
        thumbs[m] = c.toDataURL("image/jpeg", 0.78);
      } catch (e) {
        thumbs[m] = tiny.toDataURL("image/jpeg", 0.75);
      }
    }
    page._filterThumbs = thumbs;
    page._filterThumbsKey = key;
  }
  function renderFilterThumbnailsUI(page) {
    if (!page || !page._filterThumbs) return;
    const imgs = document.querySelectorAll(".scan-filter-thumb-img[data-filter-thumb]");
    imgs.forEach((imgEl) => {
      const m = imgEl.getAttribute("data-filter-thumb");
      if (m && page._filterThumbs[m]) {
        if (imgEl.getAttribute("src") !== page._filterThumbs[m]) {
          imgEl.src = page._filterThumbs[m];
        }
      }
    });
  }
  function applyCompareSplitUI(pct) {
    const clamped = Math.max(0, Math.min(100, Number(pct)));
    compareSplitPct = clamped;
    if (compareOriginalLayer) {
      compareOriginalLayer.style.clipPath = "inset(0 " + (100 - clamped).toFixed(2) + "% 0 0)";
      compareOriginalLayer.style.webkitClipPath = "inset(0 " + (100 - clamped).toFixed(2) + "% 0 0)";
    }
    if (compareDivider) {
      compareDivider.style.left = clamped.toFixed(2) + "%";
      compareDivider.setAttribute("aria-valuenow", String(Math.round(clamped)));
    }
    if (compareBeforeLabel) {
      compareBeforeLabel.style.opacity = clamped < 10 ? "0" : "1";
    }
    if (compareAfterLabel) {
      compareAfterLabel.style.opacity = clamped > 90 ? "0" : "1";
    }
  }
  function syncCompareOverlayForPage(page) {
    const showCompare = Boolean(
      stageMode === "preview" &&
      page &&
      page.filter !== "original" &&
      page.croppedOriginalDataUrl &&
      compareOriginalLayer &&
      compareDivider
    );
    if (compareOriginalLayer) compareOriginalLayer.classList.toggle("hidden", !showCompare);
    if (compareDivider) compareDivider.classList.toggle("hidden", !showCompare);
    if (compareBeforeLabel) compareBeforeLabel.classList.toggle("hidden", !showCompare);
    if (compareAfterLabel) compareAfterLabel.classList.toggle("hidden", !showCompare);
    if (showCompare) {
      if (originalPreviewImg && originalPreviewImg.getAttribute("src") !== page.croppedOriginalDataUrl) {
        originalPreviewImg.src = page.croppedOriginalDataUrl;
      }
      if (compareAfterLabel) {
        const shortLabels = { magic: "Auto Clean", color: "Colour", gray: "Gray", bw: "B&W" };
        compareAfterLabel.textContent = shortLabels[page.filter] || "Auto Clean";
      }
      applyCompareSplitUI(compareSplitPct);
    }
  }
  if (compareContainer && compareDivider) {
    const updateCompareFromClientX = (clientX) => {
      const rect = compareContainer.getBoundingClientRect();
      if (!rect.width) return;
      const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
      const crossed = (compareSplitPct < 50 && pct >= 50) || (compareSplitPct >= 50 && pct < 50);
      if (crossed && !compareCrossedMid) {
        compareCrossedMid = true;
        if (typeof window.haptic === "function") window.haptic("select");
      } else if (Math.abs(pct - 50) > 6) {
        compareCrossedMid = false;
      }
      applyCompareSplitUI(pct);
    };
    compareContainer.addEventListener("pointerdown", (e) => {
      if (stageMode !== "preview" || compareDivider.classList.contains("hidden")) return;
      isDraggingCompare = true;
      compareContainer.classList.add("is-dragging");
      try { compareContainer.setPointerCapture(e.pointerId); } catch (err) {}
      updateCompareFromClientX(e.clientX);
      if (typeof window.haptic === "function") window.haptic("light");
    });
    compareContainer.addEventListener("pointermove", (e) => {
      if (!isDraggingCompare) return;
      updateCompareFromClientX(e.clientX);
    });
    const endCompareDrag = () => {
      if (!isDraggingCompare) return;
      isDraggingCompare = false;
      compareContainer.classList.remove("is-dragging");
    };
    compareContainer.addEventListener("pointerup", endCompareDrag);
    compareContainer.addEventListener("pointercancel", endCompareDrag);
    compareDivider.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        applyCompareSplitUI(compareSplitPct - 5);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        applyCompareSplitUI(compareSplitPct + 5);
      }
    });
  }
  function getExportDims() {
    const qMode = scanSettings.qualityMode || "high";
    const caps = window.OneoraCapabilities;
    const isLowRam = Boolean(caps && caps.isLowRam);
    // Tuned for ~250-600 KB per crisp A4 page and <= 3s save for 5 pages
    const maxDim = qMode === "original" ? (isLowRam ? 2100 : 2600) : qMode === "high" ? (isLowRam ? 1750 : 1950) : 1650;
    const quality = qMode === "original" ? 0.88 : qMode === "high" ? 0.80 : 0.76;
    return { maxDim, quality, qMode };
  }
  function getPageHdExportKey(page) {
    if (!page) return "";
    const dims = getExportDims();
    const cornerSig = (page.corners || []).map((c) => c.x.toFixed(3) + "," + c.y.toFixed(3)).join(";");
    return [
      dims.qMode,
      dims.maxDim,
      page.filter,
      page.brightness,
      page.contrast,
      page.sharpness,
      page.rotationSteps,
      page.cleanupStrokes ? page.cleanupStrokes.length : 0,
      cornerSig
    ].join("|");
  }
  function invalidatePageHd(page) {
    if (!page) return;
    page._hdVersion = (page._hdVersion || 0) + 1;
    page.hdJpegBytes = null;
    page.hdExportKey = "";
    page.hdUpgrading = false;
    cachedExportResult = null;
  }
  function syncActiveEnhancingGlow(page) {
    const isUpgrading = Boolean(page && page.hdUpgrading && stageMode === "preview");
    if (compareContainer) compareContainer.classList.toggle("is-enhancing", isUpgrading);
    if (hdUpgradeStatus) hdUpgradeStatus.classList.toggle("hidden", !isUpgrading);
  }
  function upgradePageToHdInBackground(page) {
    if (!page || !page.originalImg) return Promise.resolve();
    const myVersion = (page._hdVersion || 0) + 1;
    page._hdVersion = myVersion;
    page.hdUpgrading = true;
    if (pages[activeIndex] === page) syncActiveEnhancingGlow(page);
    const p = (async () => {
      try {
        const dims = getExportDims();
        const hdCanvas = await renderPageCanvasAsync(page, dims.maxDim, { isPreview: false });
        if (!page.originalImg || page._hdVersion !== myVersion) {
          releaseCanvasMemory(hdCanvas);
          return;
        }
        const jpgBytes = await canvasToBytesAsync(hdCanvas, "image/jpeg", dims.quality);
        if (!page.originalImg || page._hdVersion !== myVersion) {
          releaseCanvasMemory(hdCanvas);
          return;
        }
        page.hdJpegBytes = jpgBytes;
        page.hdExportKey = getPageHdExportKey(page);

        // Update crisp display preview from the HD canvas (no extra worker pass)
        const dispCanvas = document.createElement("canvas");
        const dispScale = Math.min(1, 1360 / Math.max(hdCanvas.width, hdCanvas.height));
        dispCanvas.width = Math.max(64, Math.round(hdCanvas.width * dispScale));
        dispCanvas.height = Math.max(64, Math.round(hdCanvas.height * dispScale));
        const dctx = dispCanvas.getContext("2d");
        dctx.imageSmoothingEnabled = true;
        dctx.imageSmoothingQuality = "high";
        dctx.drawImage(hdCanvas, 0, 0, dispCanvas.width, dispCanvas.height);
        page.previewDataUrl = dispCanvas.toDataURL("image/jpeg", 0.90);

        const thumbCanvas = document.createElement("canvas");
        const tRatio = Math.min(1, 160 / Math.max(dispCanvas.width, dispCanvas.height));
        thumbCanvas.width = Math.max(40, Math.round(dispCanvas.width * tRatio));
        thumbCanvas.height = Math.max(40, Math.round(dispCanvas.height * tRatio));
        const tctx = thumbCanvas.getContext("2d");
        tctx.drawImage(dispCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
        page.thumbDataUrl = thumbCanvas.toDataURL("image/jpeg", 0.78);

        releaseCanvasMemory(thumbCanvas);
        releaseCanvasMemory(dispCanvas);
        releaseCanvasMemory(hdCanvas);

        page.hdUpgrading = false;
        if (pages.indexOf(page) !== -1) {
          if (pages[activeIndex] === page && stageMode === "preview") {
            mainPreviewImg.src = page.previewDataUrl;
            syncActiveEnhancingGlow(page);
          }
          if (pages[pages.length - 1] === page && liveThumbStackImg) {
            liveThumbStackImg.src = page.thumbDataUrl;
          }
          schedulePersistScanSession();
        }
      } catch (err) {
        page.hdUpgrading = false;
        if (pages[activeIndex] === page) syncActiveEnhancingGlow(page);
        console.warn("Background HD upgrade skipped:", err);
      } finally {
        if (page._hdPromise === p) page._hdPromise = null;
      }
    })();
    page._hdPromise = p;
    return p;
  }
  async function refreshPagePreview(page, opts) {
    const options = opts || {};
    invalidatePageHd(page);
    const caps = window.OneoraCapabilities;
    const isLowRam = Boolean(caps && caps.isLowRam);
    const fastPass = Boolean(options.fastPass);
    const previewCap = fastPass ? 760 : (isLowRam ? 1024 : 1240);
    const origCompareCap = isLowRam ? 860 : 1080;
    const previewCanvas = await renderPageCanvasAsync(page, previewCap, { isPreview: true });
    page.previewDataUrl = previewCanvas.toDataURL("image/jpeg", fastPass ? 0.84 : 0.90);
    if (!fastPass && page.warpedCanvas) {
      const deltaSteps = ((page.rotationSteps || 0) - (page._warpedBaseRotation || 0) + 4) % 4;
      const origKey = deltaSteps + "_" + page.warpedCanvas.width + "x" + page.warpedCanvas.height + "_" + (page.cleanupStrokes ? page.cleanupStrokes.length : 0);
      if (page._croppedOrigKey !== origKey || !page.croppedOriginalDataUrl) {
        const origRotated = deltaSteps === 0 ? page.warpedCanvas : rotateCanvas90(page.warpedCanvas, deltaSteps);
        const origSmall = document.createElement("canvas");
        const oRatio = Math.min(1, origCompareCap / Math.max(origRotated.width, origRotated.height));
        origSmall.width = Math.max(64, Math.round(origRotated.width * oRatio));
        origSmall.height = Math.max(64, Math.round(origRotated.height * oRatio));
        const oCtx = origSmall.getContext("2d");
        oCtx.imageSmoothingEnabled = true;
        oCtx.imageSmoothingQuality = "medium";
        oCtx.drawImage(origRotated, 0, 0, origSmall.width, origSmall.height);
        applyCleanupStrokesToCanvas(origSmall, page.cleanupStrokes);
        page.croppedOriginalDataUrl = origSmall.toDataURL("image/jpeg", 0.85);
        page._croppedOrigKey = origKey;
        releaseCanvasMemory(origSmall);
        if (origRotated !== page.warpedCanvas) releaseCanvasMemory(origRotated);
      }
    }
    const thumbCanvas = document.createElement("canvas");
    const ratio = Math.min(1, 160 / Math.max(previewCanvas.width, previewCanvas.height));
    thumbCanvas.width = Math.max(40, Math.round(previewCanvas.width * ratio));
    thumbCanvas.height = Math.max(40, Math.round(previewCanvas.height * ratio));
    const tCtx = thumbCanvas.getContext("2d");
    tCtx.drawImage(previewCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
    page.thumbDataUrl = thumbCanvas.toDataURL("image/jpeg", 0.78);
    releaseCanvasMemory(thumbCanvas);
    if (previewCanvas !== page.warpedCanvas) releaseCanvasMemory(previewCanvas);
    evictInactiveScanCanvases(page);
    if (options.scheduleHd !== false && !fastPass) {
      upgradePageToHdInBackground(page);
    }
  }
  function closeDrawers() {
    if (adjustDrawer && !adjustDrawer.classList.contains("hidden")) {
      if (window.OneoraSheets && typeof window.OneoraSheets.close === "function") {
        window.OneoraSheets.close(adjustDrawer);
      } else {
        adjustDrawer.classList.add("hidden");
        adjustDrawer.classList.remove("flex");
      }
    }
  }
  function closeExtractTextSheet() {
    if (!extractTextSheet || extractTextSheet.classList.contains("hidden")) return;
    if (window.OneoraSheets && typeof window.OneoraSheets.close === "function") {
      window.OneoraSheets.close(extractTextSheet);
    } else {
      extractTextSheet.classList.add("hidden");
      extractTextSheet.classList.remove("flex");
    }
  }
  function setStageMode(nextMode) {
    stageMode = nextMode;
    const isCrop = nextMode === "crop";
    const isCleanup = nextMode === "cleanup";
    if (compareContainer) compareContainer.classList.toggle("hidden", isCrop || isCleanup);
    mainPreviewImg.classList.toggle("hidden", isCrop || isCleanup);
    quadCropCanvas.classList.toggle("hidden", !isCrop);
    cleanupCanvas.classList.toggle("hidden", !isCleanup);
    cropControlsBar.classList.toggle("hidden", !isCrop);
    cleanupControlsBar.classList.toggle("hidden", !isCleanup);
    if (filtersDrawer) filtersDrawer.classList.toggle("hidden", isCrop || isCleanup || pages.length === 0 || !filtersBarOpen);
    if (toolFilters) {
      const activeFilters = !isCrop && !isCleanup && filtersBarOpen;
      toolFilters.classList.toggle("is-active", activeFilters);
      toolFilters.setAttribute("aria-pressed", activeFilters ? "true" : "false");
    }
    if (headerCropBtn) headerCropBtn.classList.toggle("hidden", isCrop || isCleanup || pages.length === 0);
    if (quadApplyAllBtn) {
      quadApplyAllBtn.classList.toggle("hidden", pages.length <= 1);
    }
    if (isCrop || isCleanup) {
      closeDrawers();
      if (hdUpgradeStatus) hdUpgradeStatus.classList.add("hidden");
      prevPageBtn.classList.add("hidden");
      nextPageBtn.classList.add("hidden");
    } else {
      syncNavArrows();
      if (pages[activeIndex]) {
        syncCompareOverlayForPage(pages[activeIndex]);
        syncActiveEnhancingGlow(pages[activeIndex]);
      }
    }
  }
  function syncNavArrows() {
    const showNav = stageMode === "preview" && pages.length > 1;
    prevPageBtn.classList.toggle("hidden", !showNav || activeIndex <= 0);
    nextPageBtn.classList.toggle("hidden", !showNav || activeIndex >= pages.length - 1);
  }
  function syncFilterChipsUI(filterKey) {
    filterChips.forEach((chip) => {
      const isMatch = chip.getAttribute("data-filter") === filterKey;
      chip.classList.toggle("is-active", isMatch);
      chip.setAttribute("aria-pressed", isMatch ? "true" : "false");
    });
  }
  function syncAdjustSlidersUI(page) {
    if (!page) return;
    brightSlider.value = String(page.brightness);
    brightVal.textContent = String(page.brightness);
    contrastSlider.value = String(page.contrast);
    contrastVal.textContent = String(page.contrast);
    sharpSlider.value = String(page.sharpness);
    sharpVal.textContent = String(page.sharpness);
  }
  let dragFromIdx = -1;
  function reorderScanPages(fromIdx, toIdx) {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= pages.length || toIdx >= pages.length) return;
    const moved = pages.splice(fromIdx, 1)[0];
    pages.splice(toIdx, 0, moved);
    if (activeIndex === fromIdx) {
      activeIndex = toIdx;
    } else if (fromIdx < activeIndex && toIdx >= activeIndex) {
      activeIndex -= 1;
    } else if (fromIdx > activeIndex && toIdx <= activeIndex) {
      activeIndex += 1;
    }
    cachedExportResult = null;
    if (typeof window.haptic === "function") window.haptic("select");
    renderStudioUI();
    renderLiveMultiPageStrip();
    schedulePersistScanSession();
  }
  function renderStudioUI() {
    if (pages.length === 0) {
      activeIndex = -1;
      setStageMode("preview");
      closeDrawers();
      emptyState.classList.remove("hidden");
      studioWorkspace.classList.add("hidden");
      bottomDock.classList.add("hidden");
      if (sharePdfBtn) sharePdfBtn.classList.add("hidden");
      if (pagesStripWrap) pagesStripWrap.classList.add("hidden");
      if (headerCropBtn) headerCropBtn.classList.add("hidden");
      if (compareContainer) compareContainer.classList.remove("is-enhancing");
      if (hdUpgradeStatus) hdUpgradeStatus.classList.add("hidden");
      pageCounterEl.textContent = "No pages yet";
      filmstripList.innerHTML = "";
      return;
    }
    if (activeIndex < 0) activeIndex = 0;
    if (activeIndex >= pages.length) activeIndex = pages.length - 1;
    evictInactiveScanCanvases(activeIndex);
    emptyState.classList.add("hidden");
    studioWorkspace.classList.remove("hidden");
    bottomDock.classList.remove("hidden");
    if (sharePdfBtn) sharePdfBtn.classList.remove("hidden");
    if (pagesStripWrap) pagesStripWrap.classList.toggle("hidden", pages.length <= 1);
    if (headerCropBtn) headerCropBtn.classList.toggle("hidden", stageMode !== "preview");
    if (filtersDrawer && stageMode === "preview") {
      filtersDrawer.classList.toggle("hidden", !filtersBarOpen);
    }
    if (toolFilters) {
      const activeFilters = stageMode === "preview" && filtersBarOpen;
      toolFilters.classList.toggle("is-active", activeFilters);
      toolFilters.setAttribute("aria-pressed", activeFilters ? "true" : "false");
    }
    const activePage = pages[activeIndex];
    const isFull = isCornersFullPage(activePage.corners);
    const cropStatusLabel = isFull ? "Full page" : (activePage.manualCropped ? "Cropped" : "Auto-cropped");
    pageCounterEl.textContent = `Page ${activeIndex + 1} of ${pages.length} · ${cropStatusLabel}`;
    activeFilterBadge.textContent = filterLabels[activePage.filter] || "Auto Clean";
    if (cropAutoFullToggle) {
      cropAutoFullToggle.textContent = isFull ? "Crop: Full Page" : "Crop: Auto";
    }
    mainPreviewImg.src = activePage.previewDataUrl;
    syncCompareOverlayForPage(activePage);
    syncActiveEnhancingGlow(activePage);
    syncFilterChipsUI(activePage.filter);
    syncAdjustSlidersUI(activePage);
    syncNavArrows();
    filmstripList.innerHTML = "";
    pages.forEach((p, idx) => {
      const li = document.createElement("li");
      const isSelected = idx === activeIndex;
      li.draggable = true;
      li.setAttribute("data-page-idx", String(idx));
      li.className = `oneora-scan-thumb-item relative shrink-0 w-14 h-20 rounded-xl overflow-hidden cursor-grab active:cursor-grabbing border-2 bg-white shadow-xs transition-all ${isSelected ? "border-[#5B3FD0] ring-2 ring-[#5B3FD0]/35 scale-105" : "border-[#2B2236]/15 dark:border-white/15 opacity-80 hover:opacity-100"}`;
      li.innerHTML = `
        <img src="${p.thumbDataUrl}" alt="Page ${idx + 1}" class="w-full h-full object-cover bg-white pointer-events-none select-none" draggable="false" />
        <span class="absolute bottom-0.5 right-0.5 bg-[#2B2236]/85 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-md tabular-nums pointer-events-none">${idx + 1}</span>
      `;
      li.addEventListener("click", () => {
        if (stageMode !== "preview") setStageMode("preview");
        activeIndex = idx;
        if (typeof window.haptic === "function") window.haptic("light");
        renderStudioUI();
      });
      // Desktop HTML5 drag-to-reorder
      li.addEventListener("dragstart", (e) => {
        dragFromIdx = idx;
        li.classList.add("opacity-45", "scale-95");
        try {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", String(idx));
        } catch (err) {}
      });
      li.addEventListener("dragover", (e) => {
        e.preventDefault();
        li.classList.add("ring-2", "ring-[#5B3FD0]");
      });
      li.addEventListener("dragleave", () => {
        if (!isSelected) li.classList.remove("ring-2", "ring-[#5B3FD0]");
      });
      li.addEventListener("drop", (e) => {
        e.preventDefault();
        const from = dragFromIdx;
        dragFromIdx = -1;
        if (from !== -1 && from !== idx) {
          reorderScanPages(from, idx);
        }
      });
      li.addEventListener("dragend", () => {
        dragFromIdx = -1;
        li.classList.remove("opacity-45", "scale-95");
      });
      // Touch long-press drag-to-reorder for mobile & Android WebView
      let touchHoldTimer = null;
      let touchDragging = false;
      li.addEventListener("touchstart", () => {
        touchDragging = false;
        clearTimeout(touchHoldTimer);
        touchHoldTimer = setTimeout(() => {
          touchDragging = true;
          dragFromIdx = idx;
          li.classList.add("scale-110", "ring-2", "ring-[#5B3FD0]");
          if (typeof window.haptic === "function") window.haptic("medium");
        }, 230);
      }, { passive: true });
      li.addEventListener("touchmove", (e) => {
        if (!touchDragging) {
          clearTimeout(touchHoldTimer);
          return;
        }
        e.preventDefault();
        const t = e.touches && e.touches[0];
        if (!t) return;
        const targetEl = document.elementFromPoint(t.clientX, t.clientY);
        const targetLi = targetEl && targetEl.closest ? targetEl.closest("li[data-page-idx]") : null;
        if (targetLi) {
          const overIdx = parseInt(targetLi.getAttribute("data-page-idx"), 10);
          if (!isNaN(overIdx) && dragFromIdx !== -1 && overIdx !== dragFromIdx) {
            const from = dragFromIdx;
            dragFromIdx = overIdx;
            reorderScanPages(from, overIdx);
          }
        }
      }, { passive: false });
      const endTouchReorder = () => {
        clearTimeout(touchHoldTimer);
        touchDragging = false;
        dragFromIdx = -1;
        li.classList.remove("scale-110");
      };
      li.addEventListener("touchend", endTouchReorder);
      li.addEventListener("touchcancel", endTouchReorder);
      filmstripList.appendChild(li);
    });
  }
  function getEdgeMidpoints(corners) {
    return [
      { x: (corners[0].x + corners[1].x) * 0.5, y: (corners[0].y + corners[1].y) * 0.5 },
      { x: (corners[1].x + corners[2].x) * 0.5, y: (corners[1].y + corners[2].y) * 0.5 },
      { x: (corners[2].x + corners[3].x) * 0.5, y: (corners[2].y + corners[3].y) * 0.5 },
      { x: (corners[3].x + corners[0].x) * 0.5, y: (corners[3].y + corners[0].y) * 0.5 }
    ];
  }
  function drawQuadCropOverlay() {
    const page = pages[activeIndex];
    if (!page || !cropDraftCorners) return;
    const img = page.originalImg;
    const maxW = Math.min(820, window.innerWidth - 48);
    const maxH = Math.min(520, Math.round(window.innerHeight * 0.52));
    const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight, 1);
    const cw = Math.max(180, Math.round(img.naturalWidth * scale));
    const ch = Math.max(180, Math.round(img.naturalHeight * scale));
    if (quadCropCanvas.width !== cw || quadCropCanvas.height !== ch) {
      quadCropCanvas.width = cw;
      quadCropCanvas.height = ch;
    }
    const ctx = quadCropCanvas.getContext("2d");
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(img, 0, 0, cw, ch);
    const pts = cropDraftCorners.map((c) => ({ x: c.x * cw, y: c.y * ch }));
    const midsNorm = getEdgeMidpoints(cropDraftCorners);
    const mids = midsNorm.map((m) => ({ x: m.x * cw, y: m.y * ch }));

    // Dark mask outside document quad
    ctx.save();
    ctx.fillStyle = "rgba(2, 6, 23, 0.56)";
    ctx.beginPath();
    ctx.rect(0, 0, cw, ch);
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.closePath();
    ctx.fill("evenodd");
    ctx.restore();

    // Quad outline
    ctx.save();
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.stroke();

    // 4 Edge-midpoint handles (indices 4..7, oriented pills along each edge)
    for (let eIdx = 0; eIdx < 4; eIdx++) {
      const pA = pts[eIdx];
      const pB = pts[(eIdx + 1) % 4];
      const mid = mids[eIdx];
      const angle = Math.atan2(pB.y - pA.y, pB.x - pA.x);
      const active = draggingCornerIdx === (4 + eIdx);
      ctx.save();
      ctx.translate(mid.x, mid.y);
      ctx.rotate(angle);
      const pw = active ? 24 : 20;
      const ph = active ? 10 : 8;
      ctx.beginPath();
      if (typeof ctx.roundRect === "function") {
        ctx.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2);
      } else {
        ctx.rect(-pw / 2, -ph / 2, pw, ph);
      }
      ctx.fillStyle = active ? "#fde047" : "#ffffff";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#0891b2";
      ctx.stroke();
      ctx.restore();
    }

    // 4 Corner handles (indices 0..3)
    pts.forEach((pt, idx) => {
      const active = idx === draggingCornerIdx;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, active ? 15 : 12, 0, Math.PI * 2);
      ctx.fillStyle = active ? "#fde047" : "#22d3ee";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#0f172a";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#0f172a";
      ctx.fill();
    });

    // Precision magnifier loupe during corner OR edge-midpoint drag
    if (draggingCornerIdx >= 0) {
      let dragNorm = null;
      let dragScreen = null;
      if (draggingCornerIdx < 4 && pts[draggingCornerIdx]) {
        dragNorm = cropDraftCorners[draggingCornerIdx];
        dragScreen = pts[draggingCornerIdx];
      } else if (draggingCornerIdx >= 4 && draggingCornerIdx < 8) {
        dragNorm = midsNorm[draggingCornerIdx - 4];
        dragScreen = mids[draggingCornerIdx - 4];
      }
      if (dragNorm && dragScreen) {
        const loupeR = 48;
        const onLeft = dragScreen.x > cw * 0.5;
        const lx = onLeft ? loupeR + 14 : cw - loupeR - 14;
        const ly = loupeR + 14;
        const srcX = dragNorm.x * img.naturalWidth;
        const srcY = dragNorm.y * img.naturalHeight;
        const sampleHalf = Math.max(24, Math.min(img.naturalWidth, img.naturalHeight) * 0.075);
        ctx.save();
        ctx.beginPath();
        ctx.arc(lx, ly, loupeR, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(lx - loupeR, ly - loupeR, loupeR * 2, loupeR * 2);
        ctx.drawImage(
          img,
          srcX - sampleHalf,
          srcY - sampleHalf,
          sampleHalf * 2,
          sampleHalf * 2,
          lx - loupeR,
          ly - loupeR,
          loupeR * 2,
          loupeR * 2
        );
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(lx - 14, ly);
        ctx.lineTo(lx + 14, ly);
        ctx.moveTo(lx, ly - 14);
        ctx.lineTo(lx, ly + 14);
        ctx.stroke();
        ctx.restore();
        ctx.beginPath();
        ctx.arc(lx, ly, loupeR, 0, Math.PI * 2);
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function getCanvasNormPointer(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height))
    };
  }
  quadCropCanvas.addEventListener("pointerdown", (e) => {
    if (stageMode !== "crop" || !cropDraftCorners) return;
    const pos = getCanvasNormPointer(quadCropCanvas, e.clientX, e.clientY);
    let closest = -1;
    let bestDist = 0.14;
    cropDraftCorners.forEach((c, idx) => {
      const dist = Math.hypot(c.x - pos.x, c.y - pos.y);
      if (dist < bestDist) {
        bestDist = dist;
        closest = idx;
      }
    });
    if (closest === -1) {
      const mids = getEdgeMidpoints(cropDraftCorners);
      let midBest = 0.12;
      mids.forEach((m, eIdx) => {
        const dist = Math.hypot(m.x - pos.x, m.y - pos.y);
        if (dist < midBest) {
          midBest = dist;
          closest = 4 + eIdx;
        }
      });
    }
    if (closest !== -1) {
      draggingCornerIdx = closest;
      dragEdgeStart = {
        pos: { x: pos.x, y: pos.y },
        corners: cropDraftCorners.map((c) => ({ x: c.x, y: c.y }))
      };
      try { quadCropCanvas.setPointerCapture(e.pointerId); } catch (err) {}
      drawQuadCropOverlay();
    }
  });
  quadCropCanvas.addEventListener("pointermove", (e) => {
    if (draggingCornerIdx === -1 || !cropDraftCorners) return;
    const pos = getCanvasNormPointer(quadCropCanvas, e.clientX, e.clientY);
    if (draggingCornerIdx < 4) {
      cropDraftCorners[draggingCornerIdx] = pos;
    } else if (draggingCornerIdx >= 4 && draggingCornerIdx < 8 && dragEdgeStart) {
      const edgeIdx = draggingCornerIdx - 4;
      const idxA = edgeIdx;
      const idxB = (edgeIdx + 1) % 4;
      const dx = pos.x - dragEdgeStart.pos.x;
      const dy = pos.y - dragEdgeStart.pos.y;
      cropDraftCorners[idxA] = {
        x: Math.max(0, Math.min(1, dragEdgeStart.corners[idxA].x + dx)),
        y: Math.max(0, Math.min(1, dragEdgeStart.corners[idxA].y + dy))
      };
      cropDraftCorners[idxB] = {
        x: Math.max(0, Math.min(1, dragEdgeStart.corners[idxB].x + dx)),
        y: Math.max(0, Math.min(1, dragEdgeStart.corners[idxB].y + dy))
      };
    }
    drawQuadCropOverlay();
  });
  const endQuadDrag = () => {
    if (draggingCornerIdx !== -1) {
      draggingCornerIdx = -1;
      dragEdgeStart = null;
      drawQuadCropOverlay();
    }
  };
  quadCropCanvas.addEventListener("pointerup", endQuadDrag);
  quadCropCanvas.addEventListener("pointercancel", endQuadDrag);
  function openCropEditorForPage(page, customHint) {
    if (!page) return;
    cropDraftCorners = page.corners.map((c) => ({ x: c.x, y: c.y }));
    cropInitialCorners = (page.autoCorners && page.autoCorners.length === 4 ? page.autoCorners : page.corners).map((c) => ({ x: c.x, y: c.y }));
    if (cropHintText) {
      cropHintText.textContent = customHint || "Drag corners or edge midpoints to snap onto document edges";
    }
    setStageMode("crop");
    drawQuadCropOverlay();
  }
  toolCrop.addEventListener("click", () => {
    if (activeIndex < 0) return;
    if (typeof window.haptic === "function") window.haptic("light");
    openCropEditorForPage(pages[activeIndex]);
  });
  if (headerCropBtn) {
    headerCropBtn.addEventListener("click", () => {
      if (activeIndex < 0) return;
      if (typeof window.haptic === "function") window.haptic("light");
      openCropEditorForPage(pages[activeIndex]);
    });
  }
  quadAutoBtn.addEventListener("click", async () => {
    const page = pages[activeIndex];
    if (!page) return;
    utils.showLoader("Detecting Document Edges...", "text-cyan-400");
    try {
      const det = await cvUtils.detectDocumentCornersAsync(page.originalImg);
      cropDraftCorners = det.corners.map((c) => ({ x: c.x, y: c.y }));
      page.autoCorners = det.corners.map((c) => ({ x: c.x, y: c.y }));
      cropInitialCorners = det.corners.map((c) => ({ x: c.x, y: c.y }));
      drawQuadCropOverlay();
      if (det.partialPage) {
        utils.showToast("Partial Page", "Keep all 4 corners of the page inside the frame", "warning");
      } else {
        utils.showToast("Edges Detected", "Drag corners or edge midpoints to fine-tune, then tap Apply Crop.", "info");
      }
    } finally {
      utils.hideLoader();
    }
  });
  quadFullBtn.addEventListener("click", () => {
    cropDraftCorners = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 }
    ];
    drawQuadCropOverlay();
  });
  if (quadResetBtn) {
    quadResetBtn.addEventListener("click", () => {
      const page = pages[activeIndex];
      const base = (cropInitialCorners && cropInitialCorners.length === 4)
        ? cropInitialCorners
        : (page && page.autoCorners && page.autoCorners.length === 4 ? page.autoCorners : cvUtils.defaultCorners());
      cropDraftCorners = base.map((c) => ({ x: c.x, y: c.y }));
      drawQuadCropOverlay();
      utils.showToast("Reset", "Restored initial detected corners.", "info");
    });
  }
  if (quadApplyAllBtn) {
    quadApplyAllBtn.addEventListener("click", async () => {
      if (!cropDraftCorners || pages.length === 0) return;
      const ordered = cvUtils.orderPoints(cropDraftCorners);
      const isFull = isCornersFullPage(ordered);
      utils.showLoader(`Applying crop to ${pages.length} pages...`, "text-cyan-400");
      await new Promise((r) => setTimeout(r, 15));
      try {
        for (const p of pages) {
          p.corners = ordered.map((c) => ({ x: c.x, y: c.y }));
          p.isFullPage = isFull;
          p.manualCropped = !isFull;
          p.lowConfidence = false;
          p.warpedCanvas = null;
          p.cleanupStrokes = [];
          await refreshPagePreview(p);
        }
        cropDraftCorners = null;
        setStageMode("preview");
        renderStudioUI();
        renderLiveMultiPageStrip();
        schedulePersistScanSession();
        utils.showToast("Applied to All Pages", `Updated crop across all ${pages.length} pages.`);
      } finally {
        utils.hideLoader();
      }
    });
  }
  quadCancelBtn.addEventListener("click", () => {
    cropDraftCorners = null;
    setStageMode("preview");
  });
  quadApplyBtn.addEventListener("click", async () => {
    const page = pages[activeIndex];
    if (!page || !cropDraftCorners) return;
    utils.showLoader("Straightening & Cropping...", "text-cyan-400");
    await new Promise((r) => setTimeout(r, 15));
    try {
      page.corners = cvUtils.orderPoints(cropDraftCorners);
      page.isFullPage = isCornersFullPage(page.corners);
      page.manualCropped = !page.isFullPage;
      page.lowConfidence = false;
      page.warpedCanvas = null;
      page.cleanupStrokes = [];
      await refreshPagePreview(page);
      cropDraftCorners = null;
      setStageMode("preview");
      renderStudioUI();
      renderLiveMultiPageStrip();
      schedulePersistScanSession();
      utils.showToast("Cropped", page.isFullPage ? "Using full page." : "Document edges cropped cleanly!");
    } finally {
      utils.hideLoader();
    }
  });
  if (cropAutoFullToggle) {
    cropAutoFullToggle.addEventListener("click", async () => {
      const page = pages[activeIndex];
      if (!page) return;
      const currentlyFull = isCornersFullPage(page.corners);
      utils.showLoader(currentlyFull ? "Applying Auto Edges..." : "Switching to Full Page...", "text-cyan-400");
      try {
        if (currentlyFull) {
          if (page.autoCorners && !isCornersFullPage(page.autoCorners)) {
            page.corners = page.autoCorners.map((c) => ({ x: c.x, y: c.y }));
          } else {
            const det = await cvUtils.detectDocumentCornersAsync(page.originalImg);
            page.corners = det.corners;
            page.autoCorners = det.corners.map((c) => ({ x: c.x, y: c.y }));
          }
          page.isFullPage = isCornersFullPage(page.corners);
        } else {
          page.corners = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
          page.isFullPage = true;
        }
        page.warpedCanvas = null;
        await refreshPagePreview(page);
        renderStudioUI();
        schedulePersistScanSession();
      } finally {
        utils.hideLoader();
      }
    });
  }
  if (autoStraightenBtn) {
    autoStraightenBtn.addEventListener("click", async () => {
      const page = pages[activeIndex];
      if (!page) return;
      closeDrawers();
      if (stageMode !== "preview") setStageMode("preview");
      utils.showLoader("Auto-Cropping Document...", "text-cyan-400");
      try {
        const det = await cvUtils.detectDocumentCornersAsync(page.originalImg);
        page.corners = det.corners;
        page.autoCorners = det.corners.map((c) => ({ x: c.x, y: c.y }));
        page.isFullPage = isCornersFullPage(page.corners);
        page.warpedCanvas = null;
        await refreshPagePreview(page);
        renderStudioUI();
        schedulePersistScanSession();
        const deg = Math.round(Math.abs(det.skewDeg || 0) * 10) / 10;
        utils.showToast("Auto-Cropped", deg > 0.5 ? `Deskewed by ${deg}° cleanly.` : "Document alignment verified!");
      } finally {
        utils.hideLoader();
      }
    });
  }
  function redrawCleanupStage() {
    const page = pages[activeIndex];
    if (!page) return;
    const baseCanvas = renderPageCanvas(page, 1100);
    cleanupCanvas.width = baseCanvas.width;
    cleanupCanvas.height = baseCanvas.height;
    const ctx = cleanupCanvas.getContext("2d");
    ctx.drawImage(baseCanvas, 0, 0);
  }
  toolCleanup.addEventListener("click", () => {
    if (activeIndex < 0) return;
    closeDrawers();
    setStageMode("cleanup");
    redrawCleanupStage();
  });
  cleanupCanvas.addEventListener("pointerdown", (e) => {
    if (stageMode !== "cleanup" || activeIndex < 0) return;
    const page = pages[activeIndex];
    const pos = getCanvasNormPointer(cleanupCanvas, e.clientX, e.clientY);
    const brushVal = parseInt(cleanupBrushSlider.value, 10) || 32;
    currentCleanupStroke = {
      sizeRatio: brushVal / 650,
      points: [pos]
    };
    page.cleanupStrokes.push(currentCleanupStroke);
    isDrawingCleanup = true;
    cleanupCanvas.setPointerCapture(e.pointerId);
    applyCleanupStrokesToCanvas(cleanupCanvas, [currentCleanupStroke]);
  });
  cleanupCanvas.addEventListener("pointermove", (e) => {
    if (!isDrawingCleanup || !currentCleanupStroke) return;
    const pos = getCanvasNormPointer(cleanupCanvas, e.clientX, e.clientY);
    currentCleanupStroke.points.push(pos);
    applyCleanupStrokesToCanvas(cleanupCanvas, [currentCleanupStroke]);
  });
  const finishCleanupStroke = () => {
    isDrawingCleanup = false;
    currentCleanupStroke = null;
  };
  cleanupCanvas.addEventListener("pointerup", finishCleanupStroke);
  cleanupCanvas.addEventListener("pointercancel", finishCleanupStroke);
  cleanupUndoBtn.addEventListener("click", () => {
    const page = pages[activeIndex];
    if (!page || page.cleanupStrokes.length === 0) return;
    page.cleanupStrokes.pop();
    redrawCleanupStage();
  });
  cleanupDoneBtn.addEventListener("click", async () => {
    const page = pages[activeIndex];
    if (page) await refreshPagePreview(page);
    setStageMode("preview");
    renderStudioUI();
    schedulePersistScanSession();
    utils.showToast("Cleaned Up", "Marks erased cleanly.");
  });
  toolFilters.addEventListener("click", () => {
    if (activeIndex < 0) return;
    if (stageMode !== "preview") setStageMode("preview");
    if (!filtersDrawer) return;
    closeDrawers();
    filtersBarOpen = !filtersBarOpen;
    filtersDrawer.classList.toggle("hidden", !filtersBarOpen);
    toolFilters.classList.toggle("is-active", filtersBarOpen);
    toolFilters.setAttribute("aria-pressed", filtersBarOpen ? "true" : "false");
    if (typeof window.haptic === "function") window.haptic("select");
  });
  filterChips.forEach((chip) => {
    chip.addEventListener("click", async () => {
      const page = pages[activeIndex];
      if (!page) return;
      const modeKey = chip.getAttribute("data-filter");
      page.filter = modeKey;
      syncFilterChipsUI(modeKey);
      if (typeof window.haptic === "function") window.haptic("select");
      if (compareContainer) compareContainer.classList.add("is-enhancing");
      try {
        await refreshPagePreview(page);
        renderStudioUI();
        schedulePersistScanSession();
      } finally {
        syncActiveEnhancingGlow(page);
      }
    });
  });
  applyFilterAllBtn.addEventListener("click", async () => {
    if (activeIndex < 0 || pages.length === 0) return;
    closeDrawers();
    const targetFilter = pages[activeIndex].filter;
    if (typeof window.haptic === "function") window.haptic("medium");
    utils.showLoader("Applying filter to all pages...", "text-cyan-400");
    await new Promise((r) => setTimeout(r, 15));
    try {
      for (const p of pages) {
        p.filter = targetFilter;
        await refreshPagePreview(p);
      }
      renderStudioUI();
      schedulePersistScanSession();
      utils.showToast("Applied to All", `${filterLabels[targetFilter]} applied to all ${pages.length} pages.`);
    } finally {
      utils.hideLoader();
    }
  });
  function openAdjustSheet() {
    if (!adjustDrawer) return;
    if (window.OneoraSheets && typeof window.OneoraSheets.open === "function") {
      window.OneoraSheets.open(adjustDrawer);
    } else {
      adjustDrawer.classList.remove("hidden");
      adjustDrawer.classList.add("flex");
      if (typeof window.haptic === "function") window.haptic("medium");
    }
  }
  function closeAdjustSheet() {
    if (!adjustDrawer) return;
    if (window.OneoraSheets && typeof window.OneoraSheets.close === "function") {
      window.OneoraSheets.close(adjustDrawer);
    } else {
      adjustDrawer.classList.add("hidden");
      adjustDrawer.classList.remove("flex");
    }
  }
  toolAdjust.addEventListener("click", () => {
    if (activeIndex < 0) return;
    if (stageMode !== "preview") setStageMode("preview");
    const wasHidden = adjustDrawer && adjustDrawer.classList.contains("hidden");
    closeDrawers();
    if (wasHidden) openAdjustSheet();
  });
  if (adjustBackdrop) adjustBackdrop.addEventListener("click", closeAdjustSheet);
  if (adjustCloseBtn) adjustCloseBtn.addEventListener("click", closeAdjustSheet);
  if (adjustDoneBtn) adjustDoneBtn.addEventListener("click", closeAdjustSheet);
  let adjustDebounce = null;
  function handleAdjustSliderChange() {
    const page = pages[activeIndex];
    if (!page) return;
    page.brightness = parseInt(brightSlider.value, 10) || 0;
    page.contrast = parseInt(contrastSlider.value, 10) || 0;
    page.sharpness = parseInt(sharpSlider.value, 10) || 0;
    brightVal.textContent = String(page.brightness);
    contrastVal.textContent = String(page.contrast);
    sharpVal.textContent = String(page.sharpness);
    clearTimeout(adjustDebounce);
    adjustDebounce = setTimeout(async () => {
      await refreshPagePreview(page);
      renderStudioUI();
      schedulePersistScanSession();
    }, 110);
  }
  brightSlider.addEventListener("input", handleAdjustSliderChange);
  contrastSlider.addEventListener("input", handleAdjustSliderChange);
  sharpSlider.addEventListener("input", handleAdjustSliderChange);
  adjustResetBtn.addEventListener("click", async () => {
    const page = pages[activeIndex];
    if (!page) return;
    page.brightness = 0;
    page.contrast = 0;
    page.sharpness = 0;
    await refreshPagePreview(page);
    renderStudioUI();
    schedulePersistScanSession();
  });
  adjustApplyAllBtn.addEventListener("click", async () => {
    const src = pages[activeIndex];
    if (!src) return;
    utils.showLoader("Updating all pages...", "text-cyan-400");
    await new Promise((r) => setTimeout(r, 20));
    try {
      for (const p of pages) {
        p.brightness = src.brightness;
        p.contrast = src.contrast;
        p.sharpness = src.sharpness;
        await refreshPagePreview(p);
      }
      renderStudioUI();
      schedulePersistScanSession();
      utils.showToast("Synced", "Light & sharpness applied to every page.");
    } finally {
      utils.hideLoader();
    }
  });
  toolAiAuto.addEventListener("click", async () => {
    if (pages.length === 0) return;
    if (stageMode !== "preview") setStageMode("preview");
    closeDrawers();
    utils.showLoader("Auto-Cropping & Balancing Light (Preserving Ink Colours)...", "text-cyan-400");
    await new Promise((r) => setTimeout(r, 20));
    try {
      for (const p of pages) {
        const det = await cvUtils.detectDocumentCornersAsync(p.originalImg);
        p.corners = det.corners;
        p.autoCorners = det.corners.map((c) => ({ x: c.x, y: c.y }));
        p.isFullPage = isCornersFullPage(p.corners);
        p.warpedCanvas = null;
        p.filter = "magic";
        p.brightness = 0;
        p.contrast = 4;
        p.sharpness = 20;
        await refreshPagePreview(p);
      }
      renderStudioUI();
      schedulePersistScanSession();
      utils.showToast("Auto Fix Ready", `Cropped & gently enhanced ${pages.length} page${pages.length > 1 ? "s" : ""} while keeping true ink colours.`);
    } finally {
      utils.hideLoader();
    }
  });
  toolRotate.addEventListener("click", async () => {
    const page = pages[activeIndex];
    if (!page) return;
    if (stageMode !== "preview") setStageMode("preview");
    page.rotationSteps = (page.rotationSteps + 1) % 4;
    await refreshPagePreview(page);
    renderStudioUI();
    schedulePersistScanSession();
  });
  toolMoveLeft.addEventListener("click", () => {
    if (activeIndex <= 0) return;
    const tmp = pages[activeIndex - 1];
    pages[activeIndex - 1] = pages[activeIndex];
    pages[activeIndex] = tmp;
    activeIndex -= 1;
    renderStudioUI();
    schedulePersistScanSession();
  });
  toolMoveRight.addEventListener("click", () => {
    if (activeIndex < 0 || activeIndex >= pages.length - 1) return;
    const tmp = pages[activeIndex + 1];
    pages[activeIndex + 1] = pages[activeIndex];
    pages[activeIndex] = tmp;
    activeIndex += 1;
    renderStudioUI();
    schedulePersistScanSession();
  });
  prevPageBtn.addEventListener("click", () => {
    if (activeIndex > 0) {
      activeIndex -= 1;
      renderStudioUI();
    }
  });
  nextPageBtn.addEventListener("click", () => {
    if (activeIndex < pages.length - 1) {
      activeIndex += 1;
      renderStudioUI();
    }
  });
  toolRetake.addEventListener("click", () => {
    if (activeIndex < 0) return;
    closeDrawers();
    retakeTargetIndex = activeIndex;
    triggerSystemCamera();
  });
  function hideUndoDeleteBar() {
    clearTimeout(undoDeleteTimer);
    undoDeleteTimer = null;
    lastDeletedScanPage = null;
    if (undoDeleteBar) undoDeleteBar.classList.add("hidden");
  }
  toolDeletePage.addEventListener("click", () => {
    if (activeIndex < 0 || !pages[activeIndex]) return;
    closeDrawers();
    const removedIdx = activeIndex;
    const removedPage = pages.splice(removedIdx, 1)[0];
    cachedExportResult = null;
    if (activeIndex >= pages.length) activeIndex = pages.length - 1;
    lastDeletedScanPage = { page: removedPage, index: removedIdx };
    if (undoDeleteText) {
      undoDeleteText.textContent = `Page ${removedIdx + 1} removed from scan`;
    }
    if (undoDeleteBar) {
      undoDeleteBar.classList.remove("hidden");
    }
    clearTimeout(undoDeleteTimer);
    undoDeleteTimer = setTimeout(() => {
      hideUndoDeleteBar();
    }, 7000);
    if (typeof window.haptic === "function") window.haptic("light");
    renderStudioUI();
    renderLiveMultiPageStrip();
    schedulePersistScanSession();
  });
  if (undoDeleteBtn) {
    undoDeleteBtn.addEventListener("click", () => {
      if (!lastDeletedScanPage || !lastDeletedScanPage.page) return;
      const restoreIdx = Math.max(0, Math.min(pages.length, lastDeletedScanPage.index));
      pages.splice(restoreIdx, 0, lastDeletedScanPage.page);
      activeIndex = restoreIdx;
      cachedExportResult = null;
      hideUndoDeleteBar();
      if (typeof window.haptic === "function") window.haptic("success");
      renderStudioUI();
      renderLiveMultiPageStrip();
      schedulePersistScanSession();
      utils.showToast("Restored", `Page ${restoreIdx + 1} restored cleanly.`);
    });
  }

  // Offline Extract Text (OCR) from scanned page(s)
  async function runScannerExtractText() {
    if (extractTextBusy || pages.length === 0) return;
    extractTextBusy = true;
    const lang = (extractLangSelect && extractLangSelect.value) || "eng";
    const scope = (extractScopeSelect && extractScopeSelect.value) || "current";
    const targetIndices = scope === "all" ? pages.map((_, i) => i) : [Math.max(0, activeIndex)];
    if (extractStatusEl) extractStatusEl.textContent = "Loading offline OCR engine…";
    if (extractOutputEl) extractOutputEl.value = "";
    if (extractRerunBtn) extractRerunBtn.disabled = true;
    let worker = null;
    try {
      if (window.OneoraLoader) await window.OneoraLoader.load("tesseract");
      const ocrCfg = window.OneoraConfig && window.OneoraConfig.OCR;
      const paths = ocrCfg && typeof ocrCfg.resolvePaths === "function" ? ocrCfg.resolvePaths() : {
        workerPath: new URL("./vendor/tesseract-worker.min.js", window.location.href).href,
        corePath: new URL("./vendor/tesseract-core", window.location.href).href,
        langPath: new URL("./vendor/tessdata", window.location.href).href
      };
      worker = await window.Tesseract.createWorker(lang, 1, {
        workerPath: paths.workerPath,
        corePath: paths.corePath,
        langPath: paths.langPath,
        workerBlobURL: false,
        gzip: true,
        cacheMethod: "write"
      });
      const chunks = [];
      for (let i = 0; i < targetIndices.length; i++) {
        const idx = targetIndices[i];
        const p = pages[idx];
        if (!p) continue;
        if (extractStatusEl) {
          extractStatusEl.textContent = targetIndices.length > 1
            ? `Reading page ${i + 1} of ${targetIndices.length}…`
            : "Extracting text from page…";
        }
        const ocrCanvas = await renderPageCanvasAsync(p, 1600, { isPreview: false });
        const res = await worker.recognize(ocrCanvas);
        releaseCanvasMemory(ocrCanvas);
        const txt = (res && res.data && res.data.text ? res.data.text : "").trim();
        if (targetIndices.length > 1) {
          chunks.push(`--- Page ${idx + 1} ---\n${txt || "(No text detected)"}`);
        } else {
          chunks.push(txt);
        }
      }
      const combined = chunks.join("\n\n").trim();
      if (extractOutputEl) extractOutputEl.value = combined;
      if (extractStatusEl) {
        const words = combined ? combined.split(/\s+/).filter(Boolean).length : 0;
        extractStatusEl.textContent = words > 0
          ? `Extracted ${words} word${words === 1 ? "" : "s"} offline`
          : "No clear text detected — try Auto Clean or B&W filter first";
      }
      if (typeof window.haptic === "function") window.haptic("success");
    } catch (err) {
      console.warn("Scanner Extract Text error:", err);
      if (extractStatusEl) extractStatusEl.textContent = "Offline OCR could not finish — try again.";
      utils.showToast("OCR Error", "Could not extract text from this scan.", "error");
    } finally {
      if (worker) {
        try { await worker.terminate(); } catch (e) {}
      }
      extractTextBusy = false;
      if (extractRerunBtn) extractRerunBtn.disabled = false;
    }
  }
  if (extractTextBtn) {
    extractTextBtn.addEventListener("click", () => {
      if (pages.length === 0 || !extractTextSheet) return;
      if (stageMode !== "preview") setStageMode("preview");
      closeDrawers();
      if (typeof window.haptic === "function") window.haptic("light");
      if (window.OneoraSheets && typeof window.OneoraSheets.open === "function") {
        window.OneoraSheets.open(extractTextSheet);
      } else {
        extractTextSheet.classList.remove("hidden");
        extractTextSheet.classList.add("flex");
      }
      runScannerExtractText();
    });
  }
  if (extractTextBackdrop) extractTextBackdrop.addEventListener("click", closeExtractTextSheet);
  if (extractCloseBtn) extractCloseBtn.addEventListener("click", closeExtractTextSheet);
  if (extractRerunBtn) extractRerunBtn.addEventListener("click", runScannerExtractText);
  if (extractCopyBtn) {
    extractCopyBtn.addEventListener("click", async () => {
      const txt = (extractOutputEl && extractOutputEl.value || "").trim();
      if (!txt) {
        utils.showToast("Nothing to Copy", "Extract text first.", "info");
        return;
      }
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          await navigator.clipboard.writeText(txt);
        } else if (extractOutputEl) {
          extractOutputEl.select();
          document.execCommand("copy");
        }
        if (typeof window.haptic === "function") window.haptic("success");
        utils.showToast("Copied", "Extracted text copied to clipboard.");
      } catch (e) {
        utils.showToast("Copy Failed", "Select and copy the text manually.", "warning");
      }
    });
  }
  if (extractDownloadBtn) {
    extractDownloadBtn.addEventListener("click", () => {
      const txt = (extractOutputEl && extractOutputEl.value || "").trim();
      if (!txt) {
        utils.showToast("Nothing to Save", "Extract text first.", "info");
        return;
      }
      const titleStr = (docTitleInput && docTitleInput.value.trim()) || "ONEORA_Scan";
      const safeBase = titleStr.replace(/[^a-zA-Z0-9 _-]+/g, "").trim().replace(/\s+/g, "_") || "ONEORA_Scan";
      const blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
      utils.downloadBlob(blob, `${safeBase}_text.txt`);
      if (typeof window.haptic === "function") window.haptic("success");
      utils.showToast("Saved to Downloads", `"${safeBase}_text.txt" saved.`);
    });
  }

  function isLiveCamOpen() {
    return Boolean(liveCamModal && !liveCamModal.classList.contains("hidden"));
  }

  function isReducedMotion() {
    try {
      return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) {
      return false;
    }
  }

  function getScanLang() {
    try {
      const i18n = window.OneoraI18n;
      return i18n && typeof i18n.getLang === "function" ? i18n.getLang() : "en";
    } catch (e) {
      return "en";
    }
  }

  function updateLiveModeUI() {
    const mode = scanSettings.scanMode || "document";
    const isBn = getScanLang() === "bn";
    const modeTitles = {
      document: isBn ? "ডকুমেন্ট" : "Document",
      idcard: isBn ? "আইডি কার্ড" : "ID Card",
      book: isBn ? "বই" : "Book",
      photo: isBn ? "ফটো" : "Photo"
    };
    const modeHints = {
      document: isBn ? "ডকুমেন্টের দিকে ধরুন" : "Point at a document",
      idcard: isBn ? "আইডি কার্ড ফ্রেমে ধরুন" : "Align ID card inside frame",
      book: isBn ? "বইয়ের পাতা মাঝের দাগে রাখুন" : "Align book pages with center line",
      photo: isBn ? "আসল রঙে ছবি ক্যাপচার" : "Original colour photo"
    };
    if (liveModeTitle) liveModeTitle.textContent = modeTitles[mode] || modeTitles.document;
    if (liveModesBtnLabel) {
      liveModesBtnLabel.textContent = mode === "document" ? "Modes" : (modeTitles[mode] || "Modes");
    }
    if (liveEdgeHint) liveEdgeHint.textContent = modeHints[mode] || modeHints.document;
    liveModeChips.forEach((chip) => {
      const match = chip.getAttribute("data-scan-mode") === mode;
      chip.classList.toggle("is-active", match);
      chip.setAttribute("aria-selected", match ? "true" : "false");
    });
  }

  liveModeChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const nextMode = chip.getAttribute("data-scan-mode") || "document";
      scanSettings.scanMode = nextMode;
      liveDetectedQuad = null;
      liveSmoothQuad = null;
      updateLiveModeUI();
      saveScanPrefs();
      closeModesSheet();
      if (typeof window.haptic === "function") window.haptic("select");
    });
  });
  document.addEventListener("oneora:langchange", () => {
    updateLiveModeUI();
    renderLiveMultiPageStrip();
  });
  updateLiveModeUI();

  function renderLiveMultiPageStrip(opts) {
    const count = pages.length;
    const bumped = Boolean((opts && opts.bump) || count > prevLivePageCount);
    prevLivePageCount = count;
    if (liveThumbStackBtn && liveThumbBadge) {
      if (count > 0) {
        const lastP = pages[count - 1];
        liveThumbStackBtn.classList.remove("hidden");
        if (liveThumbStackImg && lastP && lastP.thumbDataUrl) {
          liveThumbStackImg.src = lastP.thumbDataUrl;
        }
        liveThumbBadge.textContent = String(count);
        if (bumped) {
          liveThumbBadge.classList.remove("is-badge-bumping");
          liveThumbStackBtn.classList.remove("is-badge-bumping");
          void liveThumbBadge.offsetWidth;
          liveThumbBadge.classList.add("is-badge-bumping");
          liveThumbStackBtn.classList.add("is-badge-bumping");
          setTimeout(() => {
            if (liveThumbBadge) liveThumbBadge.classList.remove("is-badge-bumping");
            if (liveThumbStackBtn) liveThumbStackBtn.classList.remove("is-badge-bumping");
          }, 360);
        }
      } else {
        liveThumbStackBtn.classList.add("hidden");
        liveThumbBadge.textContent = "0";
      }
    }
    if (!liveMultiPageBar) return;
    if (count === 0) {
      liveMultiPageBar.classList.add("hidden");
      if (liveThumbStrip) liveThumbStrip.innerHTML = "";
      return;
    }
    liveMultiPageBar.classList.remove("hidden");
    if (livePageCountEl) {
      const isBn = getScanLang() === "bn";
      livePageCountEl.textContent = isBn
        ? `${count} পাতা`
        : `${count} ${count === 1 ? "page" : "pages"}`;
    }
  }
  if (liveThumbStackBtn) {
    liveThumbStackBtn.addEventListener("click", () => {
      if (pages.length === 0) return;
      if (typeof window.haptic === "function") window.haptic("medium");
      stopLiveCamera(false);
      renderStudioUI();
    });
  }

  function updateFlashButtonUI(on) {
    liveTorchOn = Boolean(on);
    if (liveFlashBtn) {
      liveFlashBtn.setAttribute("aria-pressed", liveTorchOn ? "true" : "false");
      liveFlashBtn.classList.toggle("is-torch-on", liveTorchOn);
    }
    if (liveFlashLabel) {
      const isBn = getScanLang() === "bn";
      liveFlashLabel.textContent = liveTorchOn ? (isBn ? "চালু" : "On") : (isBn ? "টর্চ" : "Torch");
    }
  }

  async function setLiveTorch(enable) {
    const target = Boolean(enable);
    if (window.OneoraNative && typeof window.OneoraNative.setTorch === "function") {
      const nativeRes = window.OneoraNative.setTorch(target);
      if (nativeRes && nativeRes.supported) {
        updateFlashButtonUI(nativeRes.active);
        return true;
      }
    }
    if (liveStream) {
      const track = liveStream.getVideoTracks && liveStream.getVideoTracks()[0];
      if (track && typeof track.applyConstraints === "function") {
        try {
          const caps = typeof track.getCapabilities === "function" ? track.getCapabilities() : null;
          if (!caps || caps.torch) {
            await track.applyConstraints({ advanced: [{ torch: target }] });
            updateFlashButtonUI(target);
            return true;
          }
        } catch (err) {
          console.warn("Web torch unsupported:", err);
        }
      }
    }
    updateFlashButtonUI(false);
    if (target) {
      const isBn = getScanLang() === "bn";
      utils.showToast(
        isBn ? "ফ্ল্যাশ সাপোর্ট নেই" : "Flash Unavailable",
        isBn ? "এই ক্যামেরা বা ব্রাউজারে টর্চ নিয়ন্ত্রণ সমর্থিত নয়।" : "Torch control is not supported by this browser/camera.",
        "info"
      );
    }
    return false;
  }

  function getLiveVideoTrack() {
    if (!liveStream || typeof liveStream.getVideoTracks !== "function") return null;
    const tracks = liveStream.getVideoTracks();
    return tracks && tracks.length ? tracks[0] : null;
  }

  async function applyContinuousAFAndExposure() {
    const track = getLiveVideoTrack();
    if (!track || typeof track.applyConstraints !== "function") return;
    try {
      const caps = typeof track.getCapabilities === "function" ? track.getCapabilities() : null;
      const adv = {};
      if (caps && Array.isArray(caps.focusMode) && caps.focusMode.indexOf("continuous") !== -1) {
        adv.focusMode = "continuous";
      }
      if (caps && Array.isArray(caps.exposureMode) && caps.exposureMode.indexOf("continuous") !== -1) {
        adv.exposureMode = "continuous";
      }
      if (caps && Array.isArray(caps.whiteBalanceMode) && caps.whiteBalanceMode.indexOf("continuous") !== -1) {
        adv.whiteBalanceMode = "continuous";
      }
      if (Object.keys(adv).length > 0) {
        await track.applyConstraints({ advanced: [adv] });
      }
    } catch (e) {}
  }

  async function setLiveExposureLock(shouldLock) {
    if (liveExposureLocked === Boolean(shouldLock)) return;
    liveExposureLocked = Boolean(shouldLock);
    const track = getLiveVideoTrack();
    if (!track || typeof track.applyConstraints !== "function") return;
    try {
      const caps = typeof track.getCapabilities === "function" ? track.getCapabilities() : null;
      if (!caps || !Array.isArray(caps.exposureMode)) return;
      const targetMode = shouldLock ? "manual" : "continuous";
      if (caps.exposureMode.indexOf(targetMode) !== -1) {
        await track.applyConstraints({ advanced: [{ exposureMode: targetMode }] });
      }
    } catch (e) {}
  }

  async function handleTapToFocus(clientX, clientY) {
    if (!liveViewport || !liveCamVideo || !liveStream) return;
    const rect = liveViewport.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const rx = clientX - rect.left;
    const ry = clientY - rect.top;
    const nx = Math.max(0.05, Math.min(0.95, rx / rect.width));
    const ny = Math.max(0.05, Math.min(0.95, ry / rect.height));
    if (liveFocusRing) {
      liveFocusRing.style.left = Math.round(rx) + "px";
      liveFocusRing.style.top = Math.round(ry) + "px";
      liveFocusRing.classList.remove("hidden");
      liveFocusRing.style.transform = "scale(1.25)";
      setTimeout(() => {
        if (liveFocusRing) liveFocusRing.style.transform = "scale(0.92)";
      }, 30);
      clearTimeout(liveFocusTimer);
      liveFocusTimer = setTimeout(() => {
        if (liveFocusRing) liveFocusRing.classList.add("hidden");
      }, 950);
    }
    const track = getLiveVideoTrack();
    if (!track || typeof track.applyConstraints !== "function") return;
    try {
      const caps = typeof track.getCapabilities === "function" ? track.getCapabilities() : null;
      const adv = {};
      if (caps && caps.pointsOfInterest) {
        adv.pointsOfInterest = [{ x: nx, y: ny }];
      }
      if (caps && Array.isArray(caps.focusMode)) {
        if (caps.focusMode.indexOf("single-shot") !== -1) adv.focusMode = "single-shot";
        else if (caps.focusMode.indexOf("continuous") !== -1) adv.focusMode = "continuous";
      }
      if (Object.keys(adv).length > 0) {
        await track.applyConstraints({ advanced: [adv] });
        if (adv.focusMode === "single-shot") {
          setTimeout(() => {
            if (isLiveCamOpen() && liveStream) applyContinuousAFAndExposure();
          }, 1800);
        }
      }
    } catch (e) {}
  }

  if (liveCamVideo) {
    liveCamVideo.addEventListener("click", (e) => {
      handleTapToFocus(e.clientX, e.clientY);
    });
  }

  function resetLiveLockState() {
    liveCornerHistory = [];
    liveStableSince = 0;
    liveAutoHoldSince = 0;
    if (liveLocked) {
      liveLocked = false;
      setLiveExposureLock(false);
    }
    liveLastPartial = false;
    livePartialHint = "";
    if (!liveCaptureBusy) setShutterProgress(0, false);
    if (liveHintPill) {
      liveHintPill.classList.remove("is-locked", "is-partial");
    }
  }

  function pushSmoothedLiveCorners(corners, nowTs) {
    liveCornerHistory.push(corners.map((c) => ({ x: c.x, y: c.y })));
    // Rolling 6-frame window (5-8 frames)
    if (liveCornerHistory.length > 6) liveCornerHistory.shift();
    const n = liveCornerHistory.length;
    const avg = [0, 1, 2, 3].map((i) => {
      let sx = 0;
      let sy = 0;
      for (let k = 0; k < n; k++) {
        sx += liveCornerHistory[k][i].x;
        sy += liveCornerHistory[k][i].y;
      }
      return { x: sx / n, y: sy / n };
    });
    // Measure max corner movement between latest frame and rolling average
    let maxDrift = 0;
    for (let i = 0; i < 4; i++) {
      const d = Math.hypot(corners[i].x - avg[i].x, corners[i].y - avg[i].y);
      if (d > maxDrift) maxDrift = d;
    }
    if (n >= 3 && maxDrift < 0.026) {
      if (!liveStableSince) liveStableSince = nowTs;
      if (nowTs - liveStableSince >= 550) {
        if (!liveLocked) {
          liveLocked = true;
          if (typeof window.haptic === "function") window.haptic("medium");
          setLiveExposureLock(true);
        }
      }
    } else {
      liveStableSince = 0;
      if (liveLocked) {
        liveLocked = false;
        setLiveExposureLock(false);
      }
    }
    return avg;
  }

  function requestLiveWorkerDetect(nowTs) {
    if (liveDetectInFlight || liveCaptureBusy || !liveCamVideo || !liveCamVideo.videoWidth || !liveCamVideo.videoHeight) return;
    liveDetectInFlight = true;
    if (!liveScratchCanvas) liveScratchCanvas = document.createElement("canvas");
    const vw = liveCamVideo.videoWidth;
    const vh = liveCamVideo.videoHeight;
    // Compact 240px viewfinder frame keeps live detection under ~10-15ms with silky 30+ FPS preview
    const scale = Math.min(1, 240 / Math.max(vw, vh));
    const sw = Math.max(64, Math.round(vw * scale));
    const sh = Math.max(64, Math.round(vh * scale));
    if (liveScratchCanvas.width !== sw || liveScratchCanvas.height !== sh) {
      liveScratchCanvas.width = sw;
      liveScratchCanvas.height = sh;
    }
    const sctx = liveScratchCanvas.getContext("2d", { willReadFrequently: true });
    if (!sctx) {
      liveDetectInFlight = false;
      return;
    }
    sctx.drawImage(liveCamVideo, 0, 0, sw, sh);
    let imgData;
    try {
      imgData = sctx.getImageData(0, 0, sw, sh);
    } catch (e) {
      liveDetectInFlight = false;
      return;
    }
    const buf = imgData.data.buffer;
    scanWorkerBridge.call("detectEdges", { rgba: buf, width: sw, height: sh, fast: true }, [buf], 3000).then((res) => {
      if (!isLiveCamOpen()) return;
      if (res && res.detected && !res.lowConfidence && Array.isArray(res.corners) && res.corners.length === 4) {
        liveLastPartial = Boolean(res.partialPage);
        livePartialHint = res.hint || "";
        liveDetectedQuad = pushSmoothedLiveCorners(res.corners, nowTs);
      } else {
        liveDetectedQuad = null;
        resetLiveLockState();
      }
    }).catch(() => {
      liveDetectedQuad = null;
      resetLiveLockState();
    }).finally(() => {
      liveDetectInFlight = false;
    });
  }

  function mapVideoNormToScreen(pt, cw, ch, vw, vh) {
    if (!vw || !vh) return { x: pt.x * cw, y: pt.y * ch };
    const videoRatio = vw / vh;
    const screenRatio = cw / ch;
    let renderW = cw;
    let renderH = ch;
    let offsetX = 0;
    let offsetY = 0;
    if (videoRatio > screenRatio) {
      renderH = ch;
      renderW = ch * videoRatio;
      offsetX = (cw - renderW) / 2;
    } else {
      renderW = cw;
      renderH = cw / videoRatio;
      offsetY = (ch - renderH) / 2;
    }
    return {
      x: offsetX + pt.x * renderW,
      y: offsetY + pt.y * renderH
    };
  }

  function drawBracketCorners(ctx, x, y, w, h, len, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.moveTo(x, y + len); ctx.lineTo(x, y); ctx.lineTo(x + len, y);
    ctx.moveTo(x + w - len, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + len);
    ctx.moveTo(x + w, y + h - len); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - len, y + h);
    ctx.moveTo(x + len, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + h - len);
    ctx.stroke();
    ctx.restore();
  }

  // Smooth White L-shaped corner brackets snapping onto any detected document quadrilateral
  function drawQuadCornerBrackets(ctx, pts, armLen, color, lineWidth) {
    if (!pts || pts.length !== 4) return;
    ctx.save();
    ctx.strokeStyle = color || "#FFFFFF";
    ctx.lineWidth = lineWidth || 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = "rgba(0, 0, 0, 0.62)";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const curr = pts[i];
      const next = pts[(i + 1) % 4];
      const prev = pts[(i + 3) % 4];
      const d1x = next.x - curr.x;
      const d1y = next.y - curr.y;
      const len1 = Math.hypot(d1x, d1y) || 1;
      const d2x = prev.x - curr.x;
      const d2y = prev.y - curr.y;
      const len2 = Math.hypot(d2x, d2y) || 1;
      const arm1 = Math.min(armLen, len1 * 0.28);
      const arm2 = Math.min(armLen, len2 * 0.28);
      ctx.moveTo(curr.x + (d2x / len2) * arm2, curr.y + (d2y / len2) * arm2);
      ctx.lineTo(curr.x, curr.y);
      ctx.lineTo(curr.x + (d1x / len1) * arm1, curr.y + (d1y / len1) * arm1);
    }
    ctx.stroke();
    ctx.restore();
  }

  function quadAreaNorm(quad) {
    if (!quad || quad.length !== 4) return 0;
    let s = 0;
    for (let i = 0; i < 4; i++) {
      const a = quad[i];
      const b = quad[(i + 1) % 4];
      s += a.x * b.y - b.x * a.y;
    }
    return Math.abs(s) * 0.5;
  }

  function renderLiveOverlayFrame(ts) {
    if (!isLiveCamOpen() || !liveEdgeCanvas) return;
    const rect = liveEdgeCanvas.getBoundingClientRect();
    const cw = Math.max(1, Math.round(rect.width));
    const ch = Math.max(1, Math.round(rect.height));
    if (liveEdgeCanvas.width !== cw || liveEdgeCanvas.height !== ch) {
      liveEdgeCanvas.width = cw;
      liveEdgeCanvas.height = ch;
    }
    const ctx = liveEdgeCanvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, cw, ch);

    const mode = scanSettings.scanMode || "document";
    const reduced = isReducedMotion();
    const isBn = getScanLang() === "bn";

    if (mode === "document" && liveStream && liveCamVideo && liveCamVideo.videoWidth > 0) {
      if (ts - liveLastDetectAt > (reduced ? 400 : 200)) {
        liveLastDetectAt = ts;
        requestLiveWorkerDetect(ts);
      }
      const detectedArea = liveDetectedQuad ? quadAreaNorm(liveDetectedQuad) : 0;
      const tooFar = Boolean(liveDetectedQuad && detectedArea > 0 && detectedArea < 0.24);
      if (liveEdgeHint) {
        if (liveCaptureBusy) {
          liveEdgeHint.textContent = isBn ? "এনহ্যান্স হচ্ছে…" : "Enhancing…";
        } else if (liveLastPartial) {
          liveEdgeHint.textContent = isBn ? "চারটি কোণা ফ্রেমের ভেতর রাখুন" : "Keep all 4 corners inside";
        } else if (tooFar) {
          liveEdgeHint.textContent = isBn ? "আরও কাছে আনুন" : "Move closer";
        } else if (liveLocked || liveDetectedQuad) {
          liveEdgeHint.textContent = isBn ? "স্থির রাখুন" : "Hold steady";
        } else {
          liveEdgeHint.textContent = isBn ? "ডকুমেন্টের দিকে ধরুন" : "Point at a document";
        }
      }
      // Optional Auto-Capture (only when explicitly enabled in Settings)
      if (!liveCaptureBusy) {
        if (Boolean(scanSettings.autoCapture) && liveLocked && !liveLastPartial && !tooFar) {
          const nowMs = Date.now();
          if (nowMs - lastAutoCaptureAt > 1600) {
            if (!liveAutoHoldSince) liveAutoHoldSince = nowMs;
            const holdRatio = Math.min(1, (nowMs - liveAutoHoldSince) / 550);
            setShutterProgress(holdRatio, true);
            if (holdRatio >= 1) {
              lastAutoCaptureAt = nowMs;
              liveAutoHoldSince = 0;
              if (liveCamCaptureBtn) liveCamCaptureBtn.click();
            }
          } else {
            setShutterProgress(0.15, true);
          }
        } else {
          liveAutoHoldSince = 0;
          setShutterProgress(0, false);
        }
      }
      if (liveDetectedQuad) {
        const vw = liveCamVideo.videoWidth;
        const vh = liveCamVideo.videoHeight;
        const mapped = liveDetectedQuad.map((p) => mapVideoNormToScreen(p, cw, ch, vw, vh));
        if (!liveSmoothQuad || reduced) {
          liveSmoothQuad = mapped;
        } else {
          liveSmoothQuad = liveSmoothQuad.map((prev, i) => ({
            x: prev.x + (mapped[i].x - prev.x) * 0.34,
            y: prev.y + (mapped[i].y - prev.y) * 0.34
          }));
        }
        // Crisp WHITE L-shaped corner brackets smoothly snapping onto the detected page (nothing heavy)
        drawQuadCornerBrackets(ctx, liveSmoothQuad, 28, "#FFFFFF", liveLocked ? 4.2 : 3.6);
      } else {
        liveSmoothQuad = null;
        const padX = Math.max(26, Math.round(cw * 0.1));
        const topY = Math.max(92, Math.round(ch * 0.16));
        const botY = Math.max(210, Math.round(ch * 0.30));
        const boxW = Math.max(120, cw - padX * 2);
        const boxH = Math.max(140, ch - topY - botY);
        drawBracketCorners(ctx, padX, topY, boxW, boxH, 26, "rgba(255, 255, 255, 0.72)");
      }
    } else if (mode === "idcard") {
      const maxW = Math.min(cw - 48, 420);
      const boxH = Math.round(maxW / 1.586);
      const x = Math.round((cw - maxW) / 2);
      const y = Math.round((ch - boxH) / 2 - 28);
      ctx.save();
      ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
      ctx.beginPath();
      ctx.rect(0, 0, cw, ch);
      ctx.rect(x, y, maxW, boxH);
      ctx.fill("evenodd");
      ctx.restore();
      drawBracketCorners(ctx, x, y, maxW, boxH, 26, "#FFFFFF");
    } else if (mode === "book") {
      const padX = Math.max(20, Math.round(cw * 0.06));
      const topY = Math.max(92, Math.round(ch * 0.17));
      const botY = Math.max(210, Math.round(ch * 0.31));
      const boxW = Math.max(140, cw - padX * 2);
      const boxH = Math.max(140, ch - topY - botY);
      drawBracketCorners(ctx, padX, topY, boxW, boxH, 26, "#FFFFFF");
      ctx.save();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cw / 2, topY + 8);
      ctx.lineTo(cw / 2, topY + boxH - 8);
      ctx.stroke();
      ctx.restore();
    } else {
      const padX = Math.max(24, Math.round(cw * 0.08));
      const topY = Math.max(92, Math.round(ch * 0.16));
      const botY = Math.max(210, Math.round(ch * 0.30));
      const boxW = Math.max(140, cw - padX * 2);
      const boxH = Math.max(140, ch - topY - botY);
      drawBracketCorners(ctx, padX, topY, boxW, boxH, 22, "rgba(255, 255, 255, 0.72)");
    }

    liveEdgeRaf = requestAnimationFrame(renderLiveOverlayFrame);
  }

  function startLiveEdgeLoop() {
    stopLiveEdgeLoop();
    liveEdgeRaf = requestAnimationFrame(renderLiveOverlayFrame);
  }

  function stopLiveEdgeLoop() {
    if (liveEdgeRaf) {
      cancelAnimationFrame(liveEdgeRaf);
      liveEdgeRaf = 0;
    }
    liveDetectedQuad = null;
    liveSmoothQuad = null;
    resetLiveLockState();
  }

  function showLiveCameraFallback(title, msg) {
    if (liveFallbackTitle) liveFallbackTitle.textContent = title;
    if (liveFallbackMsg) liveFallbackMsg.textContent = msg;
    if (liveFallbackOverlay) liveFallbackOverlay.classList.remove("hidden");
  }

  function hideLiveCameraFallback() {
    if (liveFallbackOverlay) liveFallbackOverlay.classList.add("hidden");
  }

  function stopLiveCamera(navigateBackIfEmpty) {
    if (window.OneoraNav) window.OneoraNav.remove("modal:scanLiveCamModal");
    stopLiveEdgeLoop();
    if (liveTorchOn) {
      setLiveTorch(false);
    }
    if (liveStream) {
      try {
        liveStream.getTracks().forEach((t) => t.stop());
      } catch (e) {}
      liveStream = null;
    }
    if (liveCamVideo) liveCamVideo.srcObject = null;
    if (liveCamModal) {
      liveCamModal.classList.add("hidden");
      liveCamModal.classList.remove("flex");
    }
    document.body.style.overflow = "";
    if (navigateBackIfEmpty && pages.length === 0) {
      const openTool = window.openOneoraTool;
      if (typeof openTool === "function" && liveOriginSection && liveOriginSection !== "pdfScanner") {
        openTool(liveOriginSection, { silent: true });
      }
    }
  }

  async function openLiveCamera() {
    ensureScannerOpenCV();
    if (!liveCamModal || !liveCamVideo) {
      cameraInput.click();
      return;
    }
    hideLiveCameraFallback();
    updateLiveModeUI();
    renderLiveMultiPageStrip();
    updateFlashButtonUI(false);
    liveCamModal.classList.remove("hidden");
    liveCamModal.classList.add("flex");
    document.body.style.overflow = "hidden";
    if (window.OneoraNav) {
      window.OneoraNav.push("modal:scanLiveCamModal", () => stopLiveCamera(true), { kind: "modal", elementId: "scanLiveCamModal" });
    }

    if (liveStream) {
      startLiveEdgeLoop();
      return;
    }

    const caps = window.OneoraCapabilities;
    const isBn = getScanLang() === "bn";
    if (!caps || !caps.getUserMedia) {
      showLiveCameraFallback(
        isBn ? "লাইভ ক্যামেরা পাওয়া যায়নি" : "Live Camera Unavailable",
        isBn
          ? "এই ব্রাউজারে লাইভ ক্যামেরা সমর্থিত নয়। সিস্টেম ক্যামেরা বা গ্যালারি ব্যবহার করুন।"
          : "Live camera preview is not supported here. Tap System Camera or Import from Gallery."
      );
      return;
    }

    try {
      const res = await caps.requestCamera({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: false
      });
      if (!isLiveCamOpen()) {
        if (res && res.stream) {
          try { res.stream.getTracks().forEach((t) => t.stop()); } catch (e) {}
        }
        return;
      }
      if (!res || !res.ok || !res.stream) {
        const isDenied = res && (res.code === "NotAllowedError" || res.code === "PermissionDeniedError");
        showLiveCameraFallback(
          isDenied
            ? (isBn ? "ক্যামেরা অনুমতি প্রয়োজন" : "Camera Permission Denied")
            : (isBn ? "ক্যামেরা চালু করা যায়নি" : "Camera Unavailable"),
          (res && res.message) || (isBn
            ? "অ্যাপ সেটিংস থেকে ক্যামেরা অনুমতি দিন অথবা সিস্টেম ক্যামেরা / গ্যালারি ব্যবহার করুন।"
            : "Allow camera permission in your browser/app settings, or use System Camera or Gallery.")
        );
        return;
      }
      liveStream = res.stream;
      liveCamVideo.muted = true;
      liveCamVideo.setAttribute("playsinline", "true");
      liveCamVideo.setAttribute("autoplay", "true");
      liveCamVideo.srcObject = liveStream;
      try {
        await liveCamVideo.play();
      } catch (playErr) {
        console.warn("Live camera play warning:", playErr);
      }
      applyContinuousAFAndExposure();
      startLiveEdgeLoop();
    } catch (err) {
      console.warn("Live camera failed:", err);
      showLiveCameraFallback(
        isBn ? "ক্যামেরা চালু করা যায়নি" : "Camera Unavailable",
        isBn
          ? "লাইভ ক্যামেরা শুরু হয়নি। নিচে সিস্টেম ক্যামেরা বা গ্যালারি বেছে নিন।"
          : "Could not start live camera. Use System Camera or Import from Gallery below."
      );
    }
  }

  function showFreezeEnhanceOverlayFromSource(srcEl, labelText) {
    if (!freezeEnhanceOverlay || !freezeCanvas || !srcEl) return;
    const sw = srcEl.videoWidth || srcEl.naturalWidth || srcEl.width || 0;
    const sh = srcEl.videoHeight || srcEl.naturalHeight || srcEl.height || 0;
    if (!sw || !sh) return;
    const scale = Math.min(1, 720 / Math.max(sw, sh));
    freezeCanvas.width = Math.max(64, Math.round(sw * scale));
    freezeCanvas.height = Math.max(64, Math.round(sh * scale));
    const fctx = freezeCanvas.getContext("2d");
    if (fctx) fctx.drawImage(srcEl, 0, 0, freezeCanvas.width, freezeCanvas.height);
    if (enhanceQuickImg) {
      enhanceQuickImg.classList.add("hidden");
      enhanceQuickImg.src = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
    }
    if (enhanceLabel) enhanceLabel.textContent = labelText || "Enhancing…";
    freezeEnhanceOverlay.classList.remove("hidden");
  }
  function showFreezeEnhanceOverlayFromVideo() {
    if (!liveCamVideo || !liveCamVideo.videoWidth) return;
    showFreezeEnhanceOverlayFromSource(liveCamVideo, "Enhancing…");
  }
  function revealQuickPreviewInFreezeOverlay(dataUrl) {
    if (!enhanceQuickImg || !dataUrl) return;
    enhanceQuickImg.src = dataUrl;
    enhanceQuickImg.classList.remove("hidden");
    if (enhanceLabel) enhanceLabel.textContent = "Enhancing…";
  }
  function hideFreezeEnhanceOverlay() {
    if (freezeEnhanceOverlay) freezeEnhanceOverlay.classList.add("hidden");
    if (enhanceQuickImg) enhanceQuickImg.classList.add("hidden");
  }

  // System camera is the default capture path (<input type="file" accept="image/*" capture="environment">).
  // Flush current scan session to IndexedDB first so Android Activity recreation never loses pages.
  function triggerSystemCamera() {
    ensureScannerOpenCV();
    if (isLiveCamOpen()) stopLiveCamera(false);
    closeModesSheet();
    closeDrawers();
    if (pages.length > 0) {
      flushPersistScanSession();
    }
    if (cameraInput) {
      try {
        try {
          localStorage.setItem("oneora_sys_cam_target_v1", JSON.stringify({ target: "pdfScanner", ts: Date.now() }));
        } catch (e0) {}
        cameraInput.value = "";
        cameraInput.click();
      } catch (e) {
        console.warn("System camera trigger failed:", e);
      }
    }
  }

  function resetScannerSession() {
    try {
      for (let i = 0; i < pages.length; i++) {
        const p = pages[i];
        if (!p) continue;
        p._hdVersion = (p._hdVersion || 0) + 1;
        p._hdPromise = null;
        p.hdJpegBytes = null;
        p.hdExportKey = "";
        p.hdUpgrading = false;
        if (typeof p.previewDataUrl === "string" && p.previewDataUrl.indexOf("blob:") === 0) {
          try { URL.revokeObjectURL(p.previewDataUrl); } catch (e) {}
        }
        if (typeof p.thumbDataUrl === "string" && p.thumbDataUrl.indexOf("blob:") === 0) {
          try { URL.revokeObjectURL(p.thumbDataUrl); } catch (e) {}
        }
        if (p.originalImg && typeof p.originalImg.src === "string" && p.originalImg.src.indexOf("blob:") === 0) {
          try { URL.revokeObjectURL(p.originalImg.src); } catch (e) {}
        }
        if (p.warpedCanvas) {
          try { p.warpedCanvas.width = 0; p.warpedCanvas.height = 0; } catch (e) {}
          p.warpedCanvas = null;
        }
        p.originalBytes = null;
        p.originalBlob = null;
        p.originalImg = null;
        p.cleanupStrokes = [];
      }
    } catch (e) {}
    pages = [];
    activeIndex = -1;
    stageMode = "preview";
    retakeTargetIndex = null;
    cropDraftCorners = null;
    cropInitialCorners = null;
    draggingCornerIdx = -1;
    dragEdgeStart = null;
    isDrawingCleanup = false;
    currentCleanupStroke = null;
    liveDetectedQuad = null;
    liveSmoothQuad = null;
    liveCornerHistory = [];
    liveStableSince = 0;
    liveLocked = false;
    liveAutoHoldSince = 0;
    prevLivePageCount = 0;
    lastDeletedScanPage = null;
    if (undoDeleteTimer) {
      clearTimeout(undoDeleteTimer);
      undoDeleteTimer = null;
    }
    cachedExportResult = null;
    lastRecoveredScanUrl = "";
    hideFreezeEnhanceOverlay();
    if (compareContainer) compareContainer.classList.remove("is-enhancing");
    if (hdUpgradeStatus) hdUpgradeStatus.classList.add("hidden");
    if (liveScratchCanvas) {
      try { liveScratchCanvas.width = 0; liveScratchCanvas.height = 0; } catch (e) {}
      liveScratchCanvas = null;
    }
    if (cameraInput) cameraInput.value = "";
    if (galleryInput) galleryInput.value = "";
    resetAutoDocTitle();
    if (metaTitleInput) metaTitleInput.value = "";
    if (metaSubjectInput) metaSubjectInput.value = "";
    try { localStorage.removeItem("oneora_scan_draft_v1"); } catch (e) {}
    try { clearPersistedScanSession(); } catch (e) {}
    try { closeDrawers(); } catch (e) {}
    try { closeModesSheet(); } catch (e) {}
    try { closeExtractTextSheet(); } catch (e) {}
    try { closeScanOptionsSheet(); } catch (e) {}
    try { renderStudioUI(); } catch (e) {}
    try { renderLiveMultiPageStrip(); } catch (e) {}
  }
  window.resetOneoraScannerSession = resetScannerSession;

  window.openInstantScanner = function () {
    resetScannerSession();
    triggerSystemCamera();
  };

  document.addEventListener("oneora:resultclose", (ev) => {
    if (ev && ev.detail && ev.detail.toolId === "pdfScanner") {
      resetScannerSession();
    }
  });
  document.addEventListener("oneora:resultaction", (ev) => {
    if (ev && ev.detail && ev.detail.toolId === "pdfScanner") {
      resetScannerSession();
    }
  });

  document.addEventListener("oneora:sectionchange", (ev) => {
    const detail = (ev && ev.detail) || {};
    if (detail.sectionId === "pdfScanner") {
      ensureScannerOpenCV();
      if (detail.fromCat === "pdf") {
        liveOriginSection = "pastelCategoryScreen";
      } else if (liveOriginSection === "pdfScanner") {
        liveOriginSection = "homeDashboard";
      }
      // Keep session when recovering from Android system camera; otherwise start fresh 0-page scan & open system camera
      if (detail.keepSession) {
        if (pages.length === 0) {
          restorePersistedScanSession();
        }
      } else {
        resetScannerSession();
      }
      if (detail.instantCamera !== false && !detail.keepSession && pages.length === 0) {
        retakeTargetIndex = null;
        triggerSystemCamera();
      } else if (detail.instantCamera === true && !detail.keepSession && stageMode === "preview") {
        retakeTargetIndex = null;
        triggerSystemCamera();
      }
    } else {
      if (detail.sectionId) liveOriginSection = detail.sectionId;
      if (isLiveCamOpen()) stopLiveCamera(false);
      closeModesSheet();
      closeExtractTextSheet();
      closeScanOptionsSheet();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (pages.length > 0) flushPersistScanSession();
      if (isLiveCamOpen()) stopLiveCamera(false);
    }
  });
  window.addEventListener("pagehide", () => {
    if (pages.length > 0) flushPersistScanSession();
    if (isLiveCamOpen()) stopLiveCamera(false);
  });

  if (liveCamBtn) liveCamBtn.addEventListener("click", () => {
    retakeTargetIndex = null;
    openLiveCamera();
  });
  if (liveCamCloseBtn) liveCamCloseBtn.addEventListener("click", () => {
    stopLiveCamera(true);
  });
  if (liveDoneBtn) liveDoneBtn.addEventListener("click", () => {
    stopLiveCamera(false);
    renderStudioUI();
  });
  if (liveFlashBtn) liveFlashBtn.addEventListener("click", () => {
    setLiveTorch(!liveTorchOn);
  });
  if (liveGalleryBtn) liveGalleryBtn.addEventListener("click", () => {
    retakeTargetIndex = null;
    galleryInput.click();
  });
  if (liveRetryCamBtn) liveRetryCamBtn.addEventListener("click", () => {
    openLiveCamera();
  });
  if (liveSystemCamCardBtn) liveSystemCamCardBtn.addEventListener("click", () => {
    triggerSystemCamera();
  });
  if (liveGalleryCardBtn) liveGalleryCardBtn.addEventListener("click", () => {
    retakeTargetIndex = null;
    galleryInput.click();
  });
  if (liveCamFallbackBtn) {
    liveCamFallbackBtn.addEventListener("click", () => {
      triggerSystemCamera();
    });
  }

  // Ultra-fast direct video frame capture (~15-30ms, zero ImageCapture 1.3s stall)
  function captureFastVideoFrameImage() {
    return new Promise((resolve) => {
      if (!liveCamVideo || !liveCamVideo.videoWidth || !liveCamVideo.videoHeight) {
        resolve(null);
        return;
      }
      const capCanvas = document.createElement("canvas");
      capCanvas.width = liveCamVideo.videoWidth;
      capCanvas.height = liveCamVideo.videoHeight;
      const cctx = capCanvas.getContext("2d");
      cctx.drawImage(liveCamVideo, 0, 0, capCanvas.width, capCanvas.height);
      const dataUrl = capCanvas.toDataURL("image/jpeg", 0.94);
      releaseCanvasMemory(capCanvas);
      const img = new Image();
      img.onload = () => resolve({ img, dataUrl });
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    });
  }

  if (liveCamCaptureBtn && liveCamVideo) {
    liveCamCaptureBtn.addEventListener("click", async () => {
      if (liveCaptureBusy) return;
      if (!liveCamVideo.videoWidth || !liveCamVideo.videoHeight) {
        utils.showToast("Camera Starting", "Wait a second for the camera preview, or import from Gallery.", "info");
        return;
      }
      liveCaptureBusy = true;
      setShutterProgress(0.9, true);
      if (typeof window.haptic === "function") window.haptic("medium");
      if (shutterFlashEl && !isReducedMotion()) {
        shutterFlashEl.style.opacity = "0.72";
        setTimeout(() => {
          shutterFlashEl.style.opacity = "0";
        }, 100);
      }

      // 0ms: Immediately freeze the live frame with the soft glowing rainbow/violet "Enhancing..." card
      showFreezeEnhanceOverlayFromVideo();

      const lockedQuadSnapshot = (Array.isArray(liveDetectedQuad) && liveDetectedQuad.length === 4 && !liveLastPartial)
        ? liveDetectedQuad.map((c) => ({ x: c.x, y: c.y }))
        : null;
      const vidW = liveCamVideo.videoWidth || 0;
      const vidH = liveCamVideo.videoHeight || 0;
      const hadPagesBefore = pages.length > 0;
      const wasRetake = retakeTargetIndex !== null;

      try {
        const frame = await captureFastVideoFrameImage();
        if (!frame || !frame.img) {
          hideFreezeEnhanceOverlay();
          utils.showToast("Capture Failed", "Please try again or use System Camera.", "error");
          return;
        }
        lastAutoCaptureAt = Date.now();
        const img = await normalizeScanImageMemory(frame.img);
        const activeMode = scanSettings.scanMode || "document";
        const defaultMode = activeMode === "photo" ? "original" : (scanSettings.autoMagic || "magic");
        const shouldAutoCrop = scanSettings.autoCrop !== false && activeMode !== "photo";

        let corners = cvUtils.defaultCorners();
        let detConfidence = 1;
        let detLowConfidence = false;
        let detPartial = false;
        let needsManualCrop = false;
        if (shouldAutoCrop) {
          let preQuad = null;
          if (lockedQuadSnapshot && vidW > 0 && vidH > 0) {
            const imgW = img.naturalWidth || img.width || 0;
            const imgH = img.naturalHeight || img.height || 0;
            if (imgW > 0 && imgH > 0 && Math.abs((imgW / imgH) - (vidW / vidH)) < 0.08) {
              preQuad = lockedQuadSnapshot;
            }
          }
          if (preQuad) {
            corners = preQuad;
            detConfidence = 0.88;
          } else {
            const det = await cvUtils.detectDocumentCornersAsync(img, { maxDim: 720 });
            if (det && Array.isArray(det.corners) && det.corners.length === 4) {
              corners = det.corners;
              detConfidence = typeof det.confidence === "number" ? det.confidence : 0.35;
              detLowConfidence = Boolean(det.lowConfidence) || !det.detected || detConfidence < 0.50 || det.strategy === "best-guess";
              detPartial = Boolean(det.partialPage);
              needsManualCrop = detLowConfidence;
            } else {
              detConfidence = 0.15;
              detLowConfidence = true;
              needsManualCrop = true;
            }
          }
        } else {
          corners = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
        }

        const newPage = {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          originalImg: img,
          originalBlob: null,
          originalBytes: new Uint8Array(0),
          originalMime: "image/jpeg",
          corners,
          autoCorners: corners.map((c) => ({ x: c.x, y: c.y })),
          confidence: detConfidence,
          lowConfidence: detLowConfidence,
          partialPage: detPartial,
          scanMode: activeMode,
          isFullPage: isCornersFullPage(corners),
          pendingAutoRotate: activeMode !== "photo",
          warpedCanvas: null,
          cleanupStrokes: [],
          filter: defaultMode,
          brightness: 0,
          contrast: 0,
          sharpness: 0,
          rotationSteps: 0,
          previewDataUrl: "",
          thumbDataUrl: "",
          hdJpegBytes: null,
          hdExportKey: "",
          hdUpgrading: true,
          _hdVersion: 0,
          _hdPromise: null
        };

        await refreshPagePreview(newPage, { fastPass: true, scheduleHd: false });
        if (!needsManualCrop) {
          revealQuickPreviewInFreezeOverlay(newPage.previewDataUrl);
        }

        if (wasRetake && pages[retakeTargetIndex]) {
          pages[retakeTargetIndex] = newPage;
          activeIndex = retakeTargetIndex;
          retakeTargetIndex = null;
        } else {
          pages.push(newPage);
          activeIndex = pages.length - 1;
        }

        if (!needsManualCrop) {
          upgradePageToHdInBackground(newPage);
          await new Promise((r) => setTimeout(r, isReducedMotion() ? 20 : 140));
        }
        hideFreezeEnhanceOverlay();
        schedulePersistScanSession();

        if (needsManualCrop) {
          stopLiveCamera(false);
          renderStudioUI();
          renderLiveMultiPageStrip({ bump: true });
          openCropEditorForPage(newPage, "Edges were uncertain — drag corners or edges, then tap Apply Crop");
        } else if (!hadPagesBefore || wasRetake) {
          stopLiveCamera(false);
          setStageMode("preview");
          renderStudioUI();
          renderLiveMultiPageStrip({ bump: true });
        } else {
          renderStudioUI();
          renderLiveMultiPageStrip({ bump: true });
        }
      } catch (err) {
        console.error("Capture error:", err);
        hideFreezeEnhanceOverlay();
        utils.showToast("Capture Failed", "Please try again or use System Camera.", "error");
      } finally {
        liveCaptureBusy = false;
        setShutterProgress(0, false);
      }
    });
  }
  if (emptyCameraBtn) emptyCameraBtn.addEventListener("click", () => {
    retakeTargetIndex = null;
    triggerSystemCamera();
  });
  if (emptyGalleryBtn) emptyGalleryBtn.addEventListener("click", () => {
    retakeTargetIndex = null;
    galleryInput.click();
  });
  if (addCameraBtn) addCameraBtn.addEventListener("click", () => {
    retakeTargetIndex = null;
    triggerSystemCamera();
  });
  if (addGalleryBtn) addGalleryBtn.addEventListener("click", () => {
    closeDrawers();
    retakeTargetIndex = null;
    galleryInput.click();
  });
  function isLikelyScanImageFile(f, fromCamera) {
    if (!f) return false;
    if (typeof f.size === "number" && f.size === 0) return false;
    const t = String(f.type || "").toLowerCase();
    if (t.indexOf("image/") === 0) return true;
    const name = String(f.name || "").toLowerCase();
    if (/\.(jpe?g|png|webp|bmp|gif|heic|heif)$/.test(name)) return true;
    if (fromCamera && (!t || t === "application/octet-stream")) return true;
    if (!t || t === "application/octet-stream") return true;
    return false;
  }
  async function handleIncomingScanFiles(fileList, fromCamera, opts) {
    ensureScannerOpenCV();
    const options = opts || {};
    const keepLiveOpen = Boolean(options.keepLiveOpen) && isLiveCamOpen();
    const rawFiles = Array.from(fileList || []);
    if (rawFiles.length === 0) return;
    const filesArr = rawFiles.filter((f) => isLikelyScanImageFile(f, Boolean(fromCamera)));
    if (filesArr.length === 0) {
      utils.showToast("Unsupported Photo", "Selected file was empty or not an image. Please try again.", "warning");
      return;
    }
    // If Android recreated the Activity while system camera was open, restore previous pages before appending
    if (pages.length === 0 && !sessionRestoredOnce) {
      await restorePersistedScanSession();
    }
    const useFreezeCard = !keepLiveOpen && (Boolean(fromCamera) || filesArr.length === 1);
    if (!keepLiveOpen && !useFreezeCard) {
      utils.showLoader(`Enhancing (${filesArr.length} pages)…`, "text-cyan-400");
      await new Promise((r) => setTimeout(r, 15));
    }
    let importedCount = 0;
    let openCropForPageRef = null;
    try {
      const activeMode = scanSettings.scanMode || "document";
      const defaultMode = activeMode === "photo" ? "original" : (scanSettings.autoMagic || "magic");
      const shouldAutoCrop = scanSettings.autoCrop !== false && activeMode !== "photo";
      for (let fIdx = 0; fIdx < filesArr.length; fIdx++) {
        const file = filesArr[fIdx];
        const decoded = (fIdx === 0 && options.preloadedImg)
          ? { img: await normalizeScanImageMemory(options.preloadedImg), storageBlob: file, wasDownscaled: false }
          : await decodeScanBlobSafely(file);
        const img = decoded.img;
        const storageBlob = decoded.storageBlob || file;

        // Instant frozen page with glowing border + "Enhancing..." while auto-crop & filter run
        if (useFreezeCard && fIdx === 0) {
          showFreezeEnhanceOverlayFromSource(img, "Enhancing…");
          await new Promise((r) => setTimeout(r, 16));
        }

        let corners = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
        let detConfidence = 1;
        let detLowConfidence = false;
        let detPartial = false;
        let needsManualCrop = false;
        if (shouldAutoCrop) {
          if (fIdx === 0 && Array.isArray(options.preDetectedCorners) && options.preDetectedCorners.length === 4) {
            corners = options.preDetectedCorners;
            detConfidence = 0.85;
          } else {
            // Run all detection strategies on ~720px copy in Web Worker; warp from full-res up to 3200px
            const det = await cvUtils.detectDocumentCornersAsync(img, { maxDim: 720 });
            if (det && Array.isArray(det.corners) && det.corners.length === 4) {
              corners = det.corners;
              detConfidence = typeof det.confidence === "number" ? det.confidence : 0.35;
              detLowConfidence = Boolean(det.lowConfidence) || !det.detected || detConfidence < 0.50 || det.strategy === "best-guess";
              detPartial = Boolean(det.partialPage);
              needsManualCrop = detLowConfidence;
            } else {
              corners = cvUtils.defaultCorners();
              detConfidence = 0.15;
              detLowConfidence = true;
              needsManualCrop = true;
            }
          }
        }
        const guessedMime = (file.type && file.type.indexOf("image/") === 0) ? file.type : "image/jpeg";
        const newPage = {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          originalImg: img,
          originalBlob: storageBlob,
          originalBytes: new Uint8Array(0),
          originalMime: guessedMime,
          corners,
          autoCorners: corners.map((c) => ({ x: c.x, y: c.y })),
          confidence: detConfidence,
          lowConfidence: detLowConfidence,
          partialPage: detPartial,
          scanMode: activeMode,
          isFullPage: isCornersFullPage(corners),
          manualCropped: false,
          pendingAutoRotate: activeMode !== "photo" && !needsManualCrop,
          warpedCanvas: null,
          cleanupStrokes: [],
          filter: defaultMode,
          brightness: 0,
          contrast: 0,
          sharpness: 0,
          rotationSteps: 0,
          previewDataUrl: "",
          thumbDataUrl: "",
          hdJpegBytes: null,
          hdExportKey: "",
          hdUpgrading: !needsManualCrop,
          _hdVersion: 0,
          _hdPromise: null
        };
        await refreshPagePreview(newPage, { fastPass: true, scheduleHd: false });
        if (useFreezeCard && !needsManualCrop) {
          revealQuickPreviewInFreezeOverlay(newPage.previewDataUrl);
        }
        if (retakeTargetIndex !== null && pages[retakeTargetIndex]) {
          pages[retakeTargetIndex] = newPage;
          activeIndex = retakeTargetIndex;
          retakeTargetIndex = null;
        } else {
          pages.push(newPage);
          activeIndex = pages.length - 1;
        }
        if (needsManualCrop) {
          openCropForPageRef = newPage;
        } else {
          upgradePageToHdInBackground(newPage);
        }
        importedCount += 1;
      }
      if (importedCount > 0) {
        if (useFreezeCard && !openCropForPageRef) {
          await new Promise((r) => setTimeout(r, isReducedMotion() ? 20 : 140));
        }
        hideFreezeEnhanceOverlay();
        if (isLiveCamOpen() && !keepLiveOpen) stopLiveCamera(false);
        schedulePersistScanSession();
        if (openCropForPageRef && !keepLiveOpen) {
          activeIndex = pages.indexOf(openCropForPageRef);
          if (activeIndex < 0) activeIndex = pages.length - 1;
          renderStudioUI();
          renderLiveMultiPageStrip({ bump: true });
          openCropEditorForPage(
            openCropForPageRef,
            openCropForPageRef.partialPage
              ? "Partial page detected — drag corners or edges, then tap Apply Crop"
              : "Edges were uncertain — drag corners or edges, then tap Apply Crop"
          );
        } else {
          setStageMode("preview");
          renderStudioUI();
          renderLiveMultiPageStrip({ bump: true });
        }
      }
    } catch (err) {
      console.error("Scan ingest error:", err);
      hideFreezeEnhanceOverlay();
      utils.showToast("Scan Error", "Could not read photo. Try another image.", "error");
    } finally {
      retakeTargetIndex = null;
      hideFreezeEnhanceOverlay();
      if (!keepLiveOpen && !useFreezeCard) utils.hideLoader();
    }
  }
  cameraInput.addEventListener("change", (e) => {
    try { localStorage.removeItem("oneora_sys_cam_target_v1"); } catch (err) {}
    const fl = e.target.files ? Array.from(e.target.files) : [];
    handleIncomingScanFiles(fl, true, { keepLiveOpen: false });
    cameraInput.value = "";
  });
  galleryInput.addEventListener("change", (e) => {
    const fl = e.target.files ? Array.from(e.target.files) : [];
    handleIncomingScanFiles(fl, false, { keepLiveOpen: false });
    galleryInput.value = "";
  });
  let lastRecoveredScanUrl = "";
  window.openScannedPhotoFromAndroid = async (localUrl) => {
    if (!localUrl || localUrl === lastRecoveredScanUrl) return "ok";
    lastRecoveredScanUrl = localUrl;
    try {
      let camTarget = null;
      try {
        const rawT = localStorage.getItem("oneora_sys_cam_target_v1");
        if (rawT) camTarget = JSON.parse(rawT);
      } catch (e0) {}
      try { localStorage.removeItem("oneora_sys_cam_target_v1"); } catch (e1) {}
      if (camTarget && camTarget.target === "gpscam" && Date.now() - Number(camTarget.ts || 0) < 15 * 60 * 1000) {
        const openTool = window.openOneoraTool;
        if (typeof openTool === "function") {
          openTool("oneoraCamToolsTool", { sub: "gpscam", noAutoCam: true });
        }
        if (window.OneoraCamTools && typeof window.OneoraCamTools.handleRecoveredGpsPhoto === "function") {
          await window.OneoraCamTools.handleRecoveredGpsPhoto(localUrl);
          return "ok";
        }
      }
      const openTool = window.openOneoraTool;
      if (typeof openTool === "function") {
        openTool("pdfScanner", { instantCamera: false, keepSession: true });
      }
      // Restore previously scanned pages from IndexedDB first if Android recreated the Activity
      if (pages.length === 0) {
        await restorePersistedScanSession();
      }
      const resp = await fetch(localUrl, { cache: "no-store" });
      if (!resp.ok) {
        lastRecoveredScanUrl = "";
        return "err";
      }
      const blob = await resp.blob();
      let f;
      try {
        f = new File([blob], "scan_" + Date.now() + ".jpg", { type: blob.type || "image/jpeg" });
      } catch (e) {
        blob.name = "scan_" + Date.now() + ".jpg";
        f = blob;
      }
      await handleIncomingScanFiles([f], true);
      return "ok";
    } catch (err) {
      lastRecoveredScanUrl = "";
      console.error("Recovered Android scan photo failed:", err);
      return "err";
    }
  };
  if (window.AndroidBridge && typeof window.AndroidBridge.getPendingRecoveredScanUrl === "function") {
    try {
      const pendingRecovered = window.AndroidBridge.getPendingRecoveredScanUrl();
      if (pendingRecovered) {
        setTimeout(() => {
          window.openScannedPhotoFromAndroid(pendingRecovered);
        }, 60);
      }
    } catch (e) {}
  }
  function canvasToBytesAsync(canvas, mime, quality) {
    return new Promise((resolve, reject) => {
      const fallbackDataUrl = () => {
        try {
          const dataUrl = mime === "image/png" ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", quality);
          const b64 = dataUrl.split(",")[1] || "";
          const bin = atob(b64);
          const arr = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          resolve(arr);
        } catch (err) {
          reject(err);
        }
      };
      if (typeof canvas.toBlob === "function") {
        try {
          canvas.toBlob((blob) => {
            if (!blob) {
              fallbackDataUrl();
              return;
            }
            if (typeof blob.arrayBuffer === "function") {
              blob.arrayBuffer().then((ab) => resolve(new Uint8Array(ab)), fallbackDataUrl);
            } else {
              const reader = new FileReader();
              reader.onload = () => resolve(new Uint8Array(reader.result));
              reader.onerror = fallbackDataUrl;
              reader.readAsArrayBuffer(blob);
            }
          }, mime, mime === "image/png" ? void 0 : quality);
          return;
        } catch (e) {}
      }
      fallbackDataUrl();
    });
  }
  function computeExportSignature() {
    const titleStr = (docTitleInput && docTitleInput.value.trim()) || "ONEORA Scan";
    const pageSig = pages.map((p) => [p.id, p.filter, p.brightness, p.contrast, p.sharpness, p.rotationSteps, p.isFullPage ? 1 : 0].join(":")).join("|");
    return [titleStr, scanSettings.pageSize, scanSettings.qualityMode, scanSettings.exportFormat, scanSettings.searchablePdf ? 1 : 0, pageSig].join("::");
  }
  async function compileScannerPdfDocument(silentLoader) {
    const sig = computeExportSignature();
    if (cachedExportResult && cachedExportResult.sig === sig && cachedExportResult.blob) {
      return cachedExportResult;
    }
    const wantSearchable = Boolean(scanSettings.searchablePdf);
    const exportFormat = scanSettings.exportFormat === "png" ? "png" : "jpeg";
    if (!silentLoader) {
      utils.showLoader(wantSearchable ? "Compiling Searchable PDF…" : "Saving PDF…", "text-cyan-400");
      await new Promise((r) => setTimeout(r, 10));
    }
    let ocrWorker = null;
    let ocrFont = null;
    let ocrEmbeddedWords = 0;
    let ocrFailed = false;
    try {
      if (window.OneoraLoader) await window.OneoraLoader.load("pdflib");
      const pdfDoc = await window.PDFLib.PDFDocument.create();
      const dimsCfg = getExportDims();
      const exportQuality = dimsCfg.quality;
      const exportMaxDim = dimsCfg.maxDim;
      if (wantSearchable) {
        try {
          if (window.OneoraLoader) await window.OneoraLoader.load("tesseract");
          const ocrCfg = window.OneoraConfig && window.OneoraConfig.OCR;
          const paths = ocrCfg && typeof ocrCfg.resolvePaths === "function" ? ocrCfg.resolvePaths() : {
            workerPath: new URL("./vendor/tesseract-worker.min.js", window.location.href).href,
            corePath: new URL("./vendor/tesseract-core", window.location.href).href,
            langPath: new URL("./vendor/tessdata", window.location.href).href
          };
          ocrWorker = await window.Tesseract.createWorker("eng", 1, {
            workerPath: paths.workerPath,
            corePath: paths.corePath,
            langPath: paths.langPath,
            workerBlobURL: false,
            gzip: true,
            cacheMethod: "write"
          });
          ocrFont = await pdfDoc.embedFont(window.PDFLib.StandardFonts.Helvetica);
        } catch (ocrInitErr) {
          console.warn("Searchable PDF OCR init failed, continuing with image PDF:", ocrInitErr);
          ocrWorker = null;
          ocrFailed = true;
        }
      }
      for (let pIdx = 0; pIdx < pages.length; pIdx++) {
        const pageObj = pages[pIdx];
        // If background HD pre-encode is still finishing, wait for it so we reuse its JPEG buffer directly!
        if (pageObj._hdPromise) {
          try { await pageObj._hdPromise; } catch (e) {}
        }
        const isUnmodified = isCornersFullPage(pageObj.corners) && pageObj.filter === "original" && pageObj.brightness === 0 && pageObj.contrast === 0 && pageObj.sharpness === 0 && pageObj.rotationSteps === 0 && (!pageObj.cleanupStrokes || pageObj.cleanupStrokes.length === 0);
        let img = null;
        let renderedCanvas = null;
        if (exportFormat === "jpeg" && pageObj.hdJpegBytes && pageObj.hdExportKey === getPageHdExportKey(pageObj)) {
          try {
            img = await pdfDoc.embedJpg(pageObj.hdJpegBytes);
          } catch (e) {
            img = null;
          }
        }
        if (!img && isUnmodified && pageObj.originalBytes && pageObj.originalBytes.length > 0 && exportFormat === "jpeg") {
          const mime = (pageObj.originalMime || "").toLowerCase();
          try {
            if (mime === "image/jpeg" || mime === "image/jpg") {
              img = await pdfDoc.embedJpg(pageObj.originalBytes);
            } else if (mime === "image/png") {
              img = await pdfDoc.embedPng(pageObj.originalBytes);
            }
          } catch (e) {
            img = null;
          }
        }
        if (!img) {
          renderedCanvas = await renderPageCanvasAsync(pageObj, exportMaxDim);
          if (exportFormat === "png") {
            const pngBytes = await canvasToBytesAsync(renderedCanvas, "image/png", 1);
            img = await pdfDoc.embedPng(pngBytes);
          } else {
            const jpgBytes = await canvasToBytesAsync(renderedCanvas, "image/jpeg", exportQuality);
            pageObj.hdJpegBytes = jpgBytes;
            pageObj.hdExportKey = getPageHdExportKey(pageObj);
            img = await pdfDoc.embedJpg(jpgBytes);
          }
        }
        let dims = [img.width, img.height];
        if (scanSettings.pageSize === "a4") dims = [595.28, 841.89];
        if (scanSettings.pageSize === "letter") dims = [612, 792];
        if (img.width > img.height && scanSettings.pageSize !== "fit") {
          dims = [dims[1], dims[0]];
        }
        const pdfPage = pdfDoc.addPage(dims);
        let drawW = dims[0];
        let drawH = dims[1];
        if (scanSettings.pageSize === "fit") {
          drawW = img.width;
          drawH = img.height;
        } else {
          const pad = 12;
          const availW = dims[0] - pad * 2;
          const availH = dims[1] - pad * 2;
          const imgRatio = img.width / img.height;
          const boxRatio = availW / availH;
          if (imgRatio > boxRatio) {
            drawW = availW;
            drawH = availW / imgRatio;
          } else {
            drawH = availH;
            drawW = availH * imgRatio;
          }
        }
        const x = (dims[0] - drawW) / 2;
        const y = (dims[1] - drawH) / 2;
        pdfPage.drawImage(img, { x, y, width: drawW, height: drawH });
        if (ocrWorker && ocrFont) {
          try {
            if (!silentLoader) utils.showLoader(`Offline OCR layer: Page ${pIdx + 1} of ${pages.length}…`, "text-cyan-400");
            const ocrCanvas = renderedCanvas || await renderPageCanvasAsync(pageObj, 1600);
            const ocrRes = await ocrWorker.recognize(ocrCanvas);
            const words = ocrRes && ocrRes.data && Array.isArray(ocrRes.data.words) ? ocrRes.data.words : [];
            const scaleX = drawW / Math.max(1, ocrCanvas.width);
            const scaleY = drawH / Math.max(1, ocrCanvas.height);
            for (let wIdx = 0; wIdx < words.length; wIdx++) {
              const word = words[wIdx];
              if (!word || !word.bbox || !word.text) continue;
              const cleanText = String(word.text).replace(/[^\x20-\x7E\xA0-\xFF]/g, "").trim();
              if (!cleanText) continue;
              const boxW = Math.max(2, (word.bbox.x1 - word.bbox.x0) * scaleX);
              const boxH = Math.max(4, (word.bbox.y1 - word.bbox.y0) * scaleY);
              const pdfX = x + word.bbox.x0 * scaleX;
              const pdfY = y + (ocrCanvas.height - word.bbox.y1) * scaleY;
              const fontSize = Math.max(4, Math.min(48, boxH * 0.88));
              try {
                pdfPage.drawText(cleanText, {
                  x: pdfX,
                  y: pdfY,
                  size: fontSize,
                  font: ocrFont,
                  color: window.PDFLib.rgb(0, 0, 0),
                  opacity: 0,
                  maxWidth: boxW * 1.4
                });
                ocrEmbeddedWords++;
              } catch (drawErr) {}
            }
            if (ocrCanvas !== renderedCanvas) releaseCanvasMemory(ocrCanvas);
          } catch (pageOcrErr) {
            console.warn("Page OCR skipped:", pageOcrErr);
          }
        }
        if (renderedCanvas) releaseCanvasMemory(renderedCanvas);
      }
      const autoBase = formatAutoScanBaseName();
      const rawName = (userEditedDocTitle && docTitleInput && docTitleInput.value.trim()) ? docTitleInput.value.trim() : autoBase;
      const safeFileBase = rawName.replace(/[^a-zA-Z0-9 _-]+/g, "").trim().replace(/\s+/g, "_") || autoBase;
      const metaTitle = (metaTitleInput && metaTitleInput.value.trim()) || rawName;
      const metaAuthor = (metaAuthorInput && metaAuthorInput.value.trim()) || "";
      const metaSubject = (metaSubjectInput && metaSubjectInput.value.trim()) || "";
      const nowDate = /* @__PURE__ */ new Date();
      try {
        if (metaTitle) pdfDoc.setTitle(metaTitle);
        if (metaAuthor) {
          pdfDoc.setAuthor(metaAuthor);
          try { localStorage.setItem("oneora_default_author", metaAuthor); } catch (e) {}
        }
        if (metaSubject) pdfDoc.setSubject(metaSubject);
        pdfDoc.setCreator("ONEORA Document Scanner");
        pdfDoc.setProducer("ONEORA Offline Suite");
        pdfDoc.setCreationDate(nowDate);
        pdfDoc.setModificationDate(nowDate);
      } catch (metaErr) {}
      const bytes = await pdfDoc.save();
      const blob = new Blob([bytes], { type: "application/pdf" });
      const formatTag = exportFormat === "png" ? "PNG lossless" : `JPEG ${Math.round(exportQuality * 100)}%`;
      const ocrTag = wantSearchable ? (ocrEmbeddedWords > 0 ? ` · Searchable (${ocrEmbeddedWords} words)` : ocrFailed ? " · OCR skipped" : " · Searchable") : "";
      cachedExportResult = {
        sig,
        pdfDoc,
        bytes,
        blob,
        filename: `${safeFileBase}.pdf`,
        titleStr: metaTitle,
        formatTag,
        ocrTag
      };
      return cachedExportResult;
    } finally {
      if (ocrWorker) {
        try { await ocrWorker.terminate(); } catch (e) {}
      }
      if (!silentLoader) utils.hideLoader();
    }
  }
  let savePdfMorphBusy = false;
  savePdfBtn.addEventListener("click", async () => {
    if (pages.length === 0 || savePdfMorphBusy) return;
    if (stageMode !== "preview") setStageMode("preview");
    closeDrawers();
    savePdfMorphBusy = true;
    savePdfBtn.setAttribute("data-morph-state", "loading");
    savePdfBtn.disabled = true;
    if (typeof window.haptic === "function") window.haptic("medium");
    try {
      // Save immediately with auto filename ONEORA_Scan_YYYY-MM-DD_HHMM.pdf (no Title/Author/Date popup by default)
      const compiled = await compileScannerPdfDocument(true);
      utils.downloadBlob(compiled.blob, compiled.filename);
      savePdfBtn.setAttribute("data-morph-state", "success");
      if (typeof window.haptic === "function") window.haptic("success");
      const savedPageCount = pages.length;
      const kbSize = Math.max(1, Math.round(compiled.blob.size / 1024));
      const sizeLabel = kbSize >= 1024 ? `${(kbSize / 1024).toFixed(2)} MB` : `${kbSize} KB`;
      utils.showToast("Saved to Downloads", `"${compiled.filename}" (${savedPageCount} page${savedPageCount > 1 ? "s" : ""}, ${sizeLabel}) saved.`);
      resetScannerSession();
      setTimeout(() => {
        savePdfBtn.setAttribute("data-morph-state", "idle");
        savePdfBtn.disabled = false;
        savePdfMorphBusy = false;
      }, 1050);
    } catch (err) {
      console.error("Scanner export failed:", err);
      savePdfBtn.setAttribute("data-morph-state", "error");
      if (typeof window.haptic === "function") window.haptic("error");
      utils.showToast("Error", "Failed to generate PDF.", "error");
      setTimeout(() => {
        savePdfBtn.setAttribute("data-morph-state", "idle");
        savePdfBtn.disabled = false;
        savePdfMorphBusy = false;
      }, 900);
    }
  });
  if (sharePdfBtn) {
    sharePdfBtn.addEventListener("click", async () => {
      if (pages.length === 0) return;
      if (stageMode !== "preview") setStageMode("preview");
      closeDrawers();
      if (typeof window.haptic === "function") window.haptic("light");
      try {
        const compiled = await compileScannerPdfDocument(false);
        const sharedCount = pages.length;
        if (typeof window.shareFile === "function") {
          const shareRes = await window.shareFile(compiled.blob, compiled.filename, {
            title: compiled.titleStr,
            text: `Scanned PDF (${sharedCount} page${sharedCount > 1 ? "s" : ""})`,
            mimeType: "application/pdf"
          });
          if (shareRes && shareRes.ok) {
            if (typeof window.haptic === "function") window.haptic("success");
            resetScannerSession();
          }
        } else {
          utils.downloadBlob(compiled.blob, compiled.filename);
          utils.showToast("Ready to Share", `"${compiled.filename}" downloaded — share it from your files.`, "info");
          resetScannerSession();
        }
      } catch (err) {
        if (err && err.name === "AbortError") return;
        console.warn("Share PDF warning:", err);
        utils.showToast("Share Unavailable", "Saved locally instead so you can share directly.", "info");
      }
    });
  }
  if (saveToVaultBtn) {
    saveToVaultBtn.addEventListener("click", async () => {
      if (pages.length === 0) return;
      if (stageMode !== "preview") setStageMode("preview");
      closeDrawers();
      if (typeof window.haptic === "function") window.haptic("medium");
      try {
        const compiled = await compileScannerPdfDocument(false);
        if (typeof window.saveBlobToOneoraVault === "function") {
          await window.saveBlobToOneoraVault(compiled.blob, compiled.filename, "application/pdf", "Personal");
          if (typeof window.haptic === "function") window.haptic("success");
          utils.showToast("Saved to Vault", `"${compiled.filename}" encrypted and stored in your Vault.`);
          resetScannerSession();
        } else {
          utils.downloadBlob(compiled.blob, compiled.filename);
          utils.showToast("Saved Locally", `"${compiled.filename}" downloaded to device.`, "info");
          resetScannerSession();
        }
      } catch (err) {
        console.error("Save scan to Vault failed:", err);
        if (typeof window.haptic === "function") window.haptic("error");
        utils.showToast("Vault Error", "Could not save scan to Vault.", "error");
      }
    });
  }
  function initScannerPipelineDebugLab() {
    const modal = document.getElementById("scanPipelineDebugModal");
    const backdrop = document.getElementById("scanDebugLabBackdrop");
    const closeBtn = document.getElementById("scanDebugLabCloseBtn");
    const modeSelect = document.getElementById("scanDebugModeSelect");
    const runAllBtn = document.getElementById("scanDebugRunAllBtn");
    const statusText = document.getElementById("scanDebugStatusText");
    const resultsGrid = document.getElementById("scanDebugResultsGrid");
    const diagLabBtn = document.getElementById("oneoraDiagOpenScanDebugBtn");
    if (!modal || !resultsGrid) return;
    let isRunning = false;
    function drawDocumentTextBlock(ctx, x, y, w, h, inkColor, includeColorElements) {
      ctx.fillStyle = inkColor;
      ctx.font = "bold 24px sans-serif";
      ctx.fillText("ONEORA OFFICIAL DOCUMENT", x + 28, y + 48);
      ctx.fillRect(x + 28, y + 60, w - 56, 2);
      ctx.font = "15px sans-serif";
      const lines = [
        "Invoice No: ONR-2026-4819    Date: 13 Dec 2026",
        "Subject: Flat-field illumination & clarity verification",
        "1. Paper background becomes clean bright white.",
        "2. Shadows and uneven indoor lighting vanish smoothly.",
        "3. Fine text strokes stay dark, sharp & easy to read.",
        "4. Coloured signatures, stamps & pen notes stay vivid.",
        "Total Payable: INR 14,850.00   Status: VERIFIED",
        "Authorized Signatory & Stamp Below:"
      ];
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], x + 28, y + 102 + i * 36);
      }
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 28, y + 408, w - 56, 92);
      ctx.font = "13px sans-serif";
      ctx.fillText("Itemized Summary | Qty: 4 | Rate: 3,712.50 | GST: Included", x + 40, y + 440);
      ctx.fillText("Remarks: Keep all coloured ink and handwritten marks intact.", x + 40, y + 474);
      if (includeColorElements) {
        // Vivid green handwritten signature
        ctx.save();
        ctx.strokeStyle = "#0e9f49";
        ctx.lineWidth = 4.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(x + 48, y + 575);
        ctx.bezierCurveTo(x + 85, y + 520, x + 115, y + 610, x + 160, y + 555);
        ctx.bezierCurveTo(x + 195, y + 525, x + 215, y + 595, x + 265, y + 550);
        ctx.bezierCurveTo(x + 295, y + 530, x + 315, y + 575, x + 355, y + 558);
        ctx.stroke();
        ctx.fillStyle = "#16803c";
        ctx.font = "bold 14px sans-serif";
        ctx.fillText("Verified (Green Signature)", x + 48, y + 606);
        // Blue pen annotation
        ctx.fillStyle = "#1d4ed8";
        ctx.font = "italic 16px sans-serif";
        ctx.fillText("Note: Approved — keep original copy", x + 48, y + 644);
        // Red circular rubber stamp
        ctx.strokeStyle = "#dc2626";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(x + w - 96, y + 585, 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#dc2626";
        ctx.font = "bold 13px sans-serif";
        ctx.fillText("PAID", x + w - 113, y + 589);
        ctx.restore();
      } else {
        ctx.fillStyle = inkColor;
        ctx.font = "14px sans-serif";
        ctx.fillText("Signature: _______________________", x + 36, y + 580);
      }
    }
    function buildSamplePhotoCanvas(sampleId) {
      const W = 600;
      const H = 800;
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      if (sampleId === "dark_table") {
        // White page on dark wood/slate table
        ctx.fillStyle = "#261e1a";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#f2f0ea";
        ctx.fillRect(72, 72, W - 144, H - 144);
        drawDocumentTextBlock(ctx, 72, 72, W - 144, H - 144, "#1e222a", false);
      } else if (sampleId === "white_cloth") {
        // White/ivory woven cloth background around bright cool-white page
        ctx.fillStyle = "#e7e0d2";
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = "rgba(182, 168, 146, 0.35)";
        ctx.lineWidth = 1;
        for (let x = 0; x < W; x += 10) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
        }
        for (let y = 0; y < H; y += 10) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        }
        ctx.fillStyle = "rgba(95, 86, 72, 0.16)";
        ctx.fillRect(72, 74, W - 134, H - 138);
        ctx.fillStyle = "#f4f7fc";
        ctx.fillRect(66, 68, W - 132, H - 136);
        ctx.strokeStyle = "rgba(140, 148, 166, 0.45)";
        ctx.lineWidth = 2;
        ctx.strokeRect(66, 68, W - 132, H - 136);
        drawDocumentTextBlock(ctx, 66, 68, W - 132, H - 136, "#18202c", true);
      } else if (sampleId === "tilted") {
        // Wooden desk + tilted perspective sheet
        ctx.fillStyle = "#4b3524";
        ctx.fillRect(0, 0, W, H);
        for (let gy = 0; gy < H; gy += 18) {
          ctx.fillStyle = gy % 36 === 0 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.06)";
          ctx.fillRect(0, gy, W, 8);
        }
        ctx.save();
        ctx.translate(W * 0.5, H * 0.5);
        ctx.rotate(-0.18);
        ctx.transform(1, 0.04, -0.06, 0.96, 0, 0);
        const pw = 430;
        const ph = 600;
        ctx.fillStyle = "#ece9df";
        ctx.shadowColor = "rgba(0,0,0,0.45)";
        ctx.shadowBlur = 18;
        ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
        ctx.shadowBlur = 0;
        drawDocumentTextBlock(ctx, -pw / 2, -ph / 2, pw, ph, "#1f232b", false);
        ctx.restore();
      } else if (sampleId === "shadow") {
        // Dark table + bright page + harsh diagonal shadow band
        ctx.fillStyle = "#362b22";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#f2eee4";
        ctx.fillRect(54, 58, W - 108, H - 116);
        drawDocumentTextBlock(ctx, 54, 58, W - 108, H - 116, "#1f2430", false);
        const sh = ctx.createLinearGradient(0, 0, W, H * 0.85);
        sh.addColorStop(0, "rgba(18, 22, 34, 0.62)");
        sh.addColorStop(0.45, "rgba(18, 22, 34, 0.54)");
        sh.addColorStop(0.58, "rgba(18, 22, 34, 0.04)");
        sh.addColorStop(1, "rgba(18, 22, 34, 0.0)");
        ctx.fillStyle = sh;
        ctx.fillRect(0, 0, W, H);
      } else if (sampleId === "full_frame") {
        // Page filling almost the entire frame
        ctx.fillStyle = "#201e24";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#f0f0ec";
        ctx.fillRect(12, 16, W - 24, H - 32);
        drawDocumentTextBlock(ctx, 18, 22, W - 36, H - 44, "#1a1f28", false);
      } else if (sampleId === "color_ink") {
        // Warm lamp lighting + black text + green signature + blue note + red stamp
        ctx.fillStyle = "#2f3340";
        ctx.fillRect(0, 0, W, H);
        const pageGrad = ctx.createLinearGradient(54, 58, W - 54, H - 58);
        pageGrad.addColorStop(0, "#ede4ce");
        pageGrad.addColorStop(1, "#d5cbb3");
        ctx.fillStyle = pageGrad;
        ctx.fillRect(54, 58, W - 108, H - 116);
        drawDocumentTextBlock(ctx, 54, 58, W - 108, H - 116, "#1f232b", true);
      } else if (sampleId === "dim") {
        // Dim indoor desk + underexposed dark paper
        ctx.fillStyle = "#2b2520";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#8a877d";
        ctx.fillRect(58, 62, W - 116, H - 124);
        drawDocumentTextBlock(ctx, 58, 62, W - 116, H - 124, "#242424", false);
        const vig = ctx.createRadialGradient(W * 0.5, H * 0.45, 60, W * 0.5, H * 0.5, 480);
        vig.addColorStop(0, "rgba(0,0,0,0.08)");
        vig.addColorStop(1, "rgba(0,0,0,0.44)");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
      } else if (sampleId === "partial_corner") {
        // Partial page with left edge extending off-frame
        ctx.fillStyle = "#28242c";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#eeece6";
        ctx.fillRect(0, 80, W - 84, H - 144);
        drawDocumentTextBlock(ctx, 18, 84, W - 106, H - 152, "#1f232b", false);
      } else if (sampleId === "narrow_receipt") {
        // Tall narrow thermal receipt on warm wood desk
        ctx.fillStyle = "#4c3424";
        ctx.fillRect(0, 0, W, H);
        for (let gx = 0; gx < W; gx += 16) {
          ctx.fillStyle = gx % 32 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
          ctx.fillRect(gx, 0, 6, H);
        }
        ctx.fillStyle = "#eceef0";
        ctx.fillRect(150, 64, 300, H - 128);
        drawDocumentTextBlock(ctx, 150, 64, 300, H - 128, "#22262e", false);
      } else {
        // Cluttered desk with warm lamp gradient & coloured ink
        ctx.fillStyle = "#36302c";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#784830";
        ctx.fillRect(0, 0, 48, 280);
        ctx.fillStyle = "#344a60";
        ctx.fillRect(W - 54, H - 300, 54, 300);
        const warmGrad = ctx.createLinearGradient(84, 80, W - 78, H - 80);
        warmGrad.addColorStop(0, "#f4ecda");
        warmGrad.addColorStop(1, "#e4d8be");
        ctx.fillStyle = warmGrad;
        ctx.fillRect(84, 80, W - 162, H - 160);
        drawDocumentTextBlock(ctx, 84, 80, W - 162, H - 160, "#1c2028", true);
      }
      return c;
    }
    function analyzeEnhancedCanvas(canvas, checkGreen) {
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let brightCount = 0;
      let total = canvas.width * canvas.height;
      let greenHits = 0;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum >= 242) brightCount++;
        if (checkGreen && g > r + 28 && g > b + 20 && g > 70) greenHits++;
      }
      return {
        whitePct: Math.round(brightCount / Math.max(1, total) * 100),
        greenKept: checkGreen ? greenHits >= 60 : null
      };
    }
    function renderBeforeWithQuad(srcCanvas, corners) {
      const out = document.createElement("canvas");
      out.width = srcCanvas.width;
      out.height = srcCanvas.height;
      const ctx = out.getContext("2d");
      ctx.drawImage(srcCanvas, 0, 0);
      if (corners && corners.length === 4) {
        ctx.save();
        ctx.strokeStyle = "#10b981";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(corners[0].x * out.width, corners[0].y * out.height);
        for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].x * out.width, corners[i].y * out.height);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = "#10b981";
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(corners[i].x * out.width, corners[i].y * out.height, 8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      const url = out.toDataURL("image/jpeg", 0.85);
      releaseCanvasMemory(out);
      return url;
    }
    async function runAllDebugSamples() {
      if (isRunning) return;
      isRunning = true;
      const selectedMode = (modeSelect && modeSelect.value) || "magic";
      const samples = [
        { id: "dark_table", title: "1. White Page on Dark Table", desc: "High-contrast dark desk background", checkGreen: false },
        { id: "white_cloth", title: "2. Page on White/Ivory Cloth", desc: "Low luminance contrast against woven cloth", checkGreen: true },
        { id: "tilted", title: "3. Tilted Perspective", desc: "Angled sheet on wooden desk", checkGreen: false },
        { id: "shadow", title: "4. Heavy Diagonal Shadow", desc: "Harsh shadow band across half the page", checkGreen: false },
        { id: "full_frame", title: "5. Page Filling the Frame", desc: "Tight border margins (~2% frame gap)", checkGreen: false },
        { id: "color_ink", title: "6. Coloured Ink & Green Signature", desc: "Green signature + blue note + red stamp", checkGreen: true },
        { id: "dim", title: "7. Low Light Dim Room", desc: "Underexposed paper & dark room vignette", checkGreen: false },
        { id: "partial_corner", title: "8. Partial Page (Clipped Edge)", desc: "Left side exits frame -> partial-page prompt", checkGreen: false },
        { id: "narrow_receipt", title: "9. Narrow Receipt on Wood", desc: "Tall narrow aspect ratio bill", checkGreen: false },
        { id: "cluttered_desk", title: "10. Cluttered Desk + Warm Light", desc: "Objects near edges + warm lamp cast", checkGreen: true }
      ];
      if (runAllBtn) {
        runAllBtn.disabled = true;
        runAllBtn.textContent = "Running…";
      }
      const isAllFiltersMode = selectedMode === "all";
      const activeSamples = isAllFiltersMode ? samples.slice(0, 5) : samples;
      const filterList = isAllFiltersMode ? ["magic", "color", "gray", "bw", "original"] : [selectedMode];
      if (statusText) {
        statusText.textContent = isAllFiltersMode
          ? "Running all 5 filters on 5 sample images…"
          : `Running pipeline (${filterLabels[selectedMode] || selectedMode}) on ${activeSamples.length} sample photos…`;
      }
      resultsGrid.innerHTML = "";
      let passedSamples = 0;
      let totalMs = 0;
      try {
        for (let sIdx = 0; sIdx < activeSamples.length; sIdx++) {
          const s = activeSamples[sIdx];
          const srcCanvas = buildSamplePhotoCanvas(s.id);
          const t0 = performance.now();
          const det = await cvUtils.detectDocumentCornersAsync(srcCanvas, { maxDim: 720 });
          const tDetect = Math.round(performance.now() - t0);
          const beforeUrl = renderBeforeWithQuad(srcCanvas, det.corners);
          const confPct = Math.round((det.confidence || 0) * 100);
          if (confPct >= 50) passedSamples++;

          const outputs = [];
          for (let fIdx = 0; fIdx < filterList.length; fIdx++) {
            const fm = filterList[fIdx];
            const t1 = performance.now();
            const outCanvas = await cvUtils.warpAndEnhanceAsync(srcCanvas, det.corners, {
              maxDim: 960,
              filter: fm,
              brightness: 0,
              contrast: 0,
              sharpness: 0,
              isFullPage: Boolean(det.isFullPage),
              scanMode: "document",
              trimEdge: true,
              autoRotate: false
            });
            const tEnh = Math.round(performance.now() - t1);
            totalMs += tEnh;
            const stats = analyzeEnhancedCanvas(outCanvas, s.checkGreen);
            const afterUrl = outCanvas.toDataURL("image/jpeg", 0.90);
            releaseCanvasMemory(outCanvas);
            outputs.push({ mode: fm, label: filterLabels[fm] || fm, url: afterUrl, ms: tEnh, stats });
          }
          totalMs += tDetect;
          releaseCanvasMemory(srcCanvas);

          const card = document.createElement("div");
          card.className = "rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3 space-y-2.5";
          if (isAllFiltersMode) {
            const tilesHtml = outputs.map((o) => `
              <div class="space-y-1">
                <div class="text-[10px] font-bold text-indigo-600 dark:text-indigo-300 truncate">${o.label} · ${o.stats.whitePct}% white · ${o.ms}ms</div>
                <img src="${o.url}" alt="${o.label} ${s.title}" class="w-full aspect-[3/4] object-contain rounded-xl bg-white border border-indigo-200 dark:border-indigo-700" />
              </div>
            `).join("");
            card.innerHTML = `
              <div class="flex items-start justify-between gap-2">
                <div>
                  <h4 class="text-xs font-extrabold text-slate-900 dark:text-white">${s.title}</h4>
                  <p class="text-[11px] text-slate-500 dark:text-slate-400">${s.desc} · Detect ${tDetect}ms (${det.strategy || "auto"})</p>
                </div>
                <span class="px-2 py-0.5 rounded-md text-[10px] font-bold ${confPct >= 50 ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}">Conf ${confPct}%</span>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                <div class="space-y-1">
                  <div class="text-[10px] font-bold uppercase tracking-wider text-slate-500">Before (+ Quad)</div>
                  <img src="${beforeUrl}" alt="Before ${s.title}" class="w-full aspect-[3/4] object-contain rounded-xl bg-slate-900 border border-slate-300 dark:border-slate-700" />
                </div>
                ${tilesHtml}
              </div>
            `;
          } else {
            const o = outputs[0];
            const greenBadge = o.stats.greenKept === null ? "" : o.stats.greenKept
              ? '<span class="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 font-bold">Green Signature Kept</span>'
              : '<span class="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold">Chroma Low (' + o.label + ')</span>';
            const partialBadge = det.partialPage
              ? '<span class="px-2 py-0.5 rounded-md bg-violet-100 text-violet-700 font-bold">Partial Page Flagged</span>'
              : "";
            card.innerHTML = `
              <div class="flex items-start justify-between gap-2">
                <div>
                  <h4 class="text-xs font-extrabold text-slate-900 dark:text-white">${s.title}</h4>
                  <p class="text-[11px] text-slate-500 dark:text-slate-400">${s.desc}</p>
                </div>
                <span class="px-2 py-0.5 rounded-md text-[10px] font-bold ${confPct >= 50 ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}">Conf ${confPct}%</span>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <div class="space-y-1">
                  <div class="text-[10px] font-bold uppercase tracking-wider text-slate-500">Before (+ Detected Quad)</div>
                  <img src="${beforeUrl}" alt="Before ${s.title}" class="w-full aspect-[3/4] object-contain rounded-xl bg-slate-900 border border-slate-300 dark:border-slate-700" />
                </div>
                <div class="space-y-1">
                  <div class="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">After (${o.label})</div>
                  <img src="${o.url}" alt="After ${s.title}" class="w-full aspect-[3/4] object-contain rounded-xl bg-white border border-indigo-200 dark:border-indigo-700" />
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                <span class="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">Detect ${tDetect}ms</span>
                <span class="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">Enhance ${o.ms}ms</span>
                <span class="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">Paper White ${o.stats.whitePct}%</span>
                <span class="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">${det.strategy || "auto"} · ${det.engine || "purejs"}</span>
                ${greenBadge}
                ${partialBadge}
              </div>
            `;
          }
          resultsGrid.appendChild(card);
        }
        const avgMs = Math.round(totalMs / Math.max(1, activeSamples.length));
        if (statusText) statusText.textContent = `Done: ${passedSamples}/${activeSamples.length} locked · avg ${avgMs}ms/sample`;
      } catch (err) {
        console.error("Debug lab failed:", err);
        if (statusText) statusText.textContent = "Pipeline test encountered an error. Please retry.";
      } finally {
        isRunning = false;
        if (runAllBtn) {
          runAllBtn.disabled = false;
          runAllBtn.textContent = "Run Pipeline";
        }
      }
    }
    function openDebugLab() {
      closeScanOptionsSheet();
      const diagModal = document.getElementById("oneoraDiagnosticsModal");
      if (diagModal) {
        diagModal.classList.add("hidden");
        diagModal.classList.remove("flex");
      }
      modal.classList.remove("hidden");
      modal.classList.add("flex");
      if (resultsGrid.children.length === 0) {
        runAllDebugSamples();
      }
    }
    function closeDebugLab() {
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    }
    if (openDebugLabBtn) openDebugLabBtn.addEventListener("click", openDebugLab);
    if (diagLabBtn) diagLabBtn.addEventListener("click", openDebugLab);
    if (backdrop) backdrop.addEventListener("click", closeDebugLab);
    if (closeBtn) closeBtn.addEventListener("click", closeDebugLab);
    if (runAllBtn) runAllBtn.addEventListener("click", runAllDebugSamples);
    if (modeSelect) modeSelect.addEventListener("change", runAllDebugSamples);
  }
  initScannerPipelineDebugLab();
}
function initOcrScanner() {
  const input = document.getElementById("ocrInput");
  const langSelect = document.getElementById("ocrLangSelect");
  const filterSelect = document.getElementById("ocrFilterSelect");
  const canvas = document.getElementById("ocrCanvas");
  const ctx = canvas.getContext("2d");
  const emptyState = document.getElementById("ocrEmptyState");
  const startBtn = document.getElementById("ocrStartBtn");
  const statusText = document.getElementById("ocrStatusText");
  const progressText = document.getElementById("ocrProgressText");
  const progressBar = document.getElementById("ocrProgressBar");
  const output = document.getElementById("ocrOutput");
  const pdfControls = document.getElementById("ocrPdfControls");
  const prevPageBtn = document.getElementById("ocrPrevPage");
  const nextPageBtn = document.getElementById("ocrNextPage");
  const pageNumEl = document.getElementById("ocrPageNum");
  const copyBtn = document.getElementById("ocrCopyBtn");
  const toBijoyBtn = document.getElementById("ocrToBijoyBtn");
  const downloadBtn = document.getElementById("ocrDownloadBtn");
  const downloadPdfBtn = document.getElementById("ocrDownloadPdfBtn");
  const offlineHint = document.getElementById("ocrOfflineHint");
  let currentFile = null;
  let pdfDoc = null;
  let currentPdfPage = 1;
  let originalImageData = null;
  let lastOcrResult = null;
  let lastOcrImageDataUrl = null;
  let isProcessing = false;
  function setProgress(status, pct) {
    statusText.textContent = status;
    const p = Math.round(pct * 100);
    progressText.textContent = `${p}%`;
    progressBar.style.width = `${p}%`;
  }
  async function loadFileToCanvas(file) {
    emptyState.classList.add("hidden");
    canvas.classList.remove("hidden");
    if (file.type === "application/pdf") {
      pdfControls.classList.remove("hidden");
      pdfControls.classList.add("flex");
      if (window.OneoraLoader) await window.OneoraLoader.load("pdfjs");
      const arrayBuffer = await file.arrayBuffer();
      pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      currentPdfPage = 1;
      await renderPdfPage(currentPdfPage);
    } else {
      pdfControls.classList.add("hidden");
      pdfControls.classList.remove("flex");
      pdfDoc = null;
      const img = new Image();
      img.onload = () => {
        const MAX_DIM = 2200;
        let w = img.width;
        let h = img.height;
        if (w > MAX_DIM || h > MAX_DIM) {
          const ratio = Math.min(MAX_DIM / w, MAX_DIM / h);
          w *= ratio;
          h *= ratio;
        }
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(img, 0, 0, w, h);
        originalImageData = ctx.getImageData(0, 0, w, h);
        applyFilter();
      };
      img.src = URL.createObjectURL(file);
    }
  }
  async function renderPdfPage(pageNum) {
    if (!pdfDoc) return;
    pageNumEl.textContent = pageNum;
    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 2 });
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const renderContext = {
      canvasContext: ctx,
      viewport
    };
    await page.render(renderContext).promise;
    originalImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    applyFilter();
  }
  prevPageBtn.addEventListener("click", () => {
    if (pdfDoc && currentPdfPage > 1) {
      currentPdfPage--;
      renderPdfPage(currentPdfPage);
    }
  });
  nextPageBtn.addEventListener("click", () => {
    if (pdfDoc && currentPdfPage < pdfDoc.numPages) {
      currentPdfPage++;
      renderPdfPage(currentPdfPage);
    }
  });
  function applyFilter() {
    if (!originalImageData) return;
    const filter = filterSelect.value;
    const imgData = new ImageData(
      new Uint8ClampedArray(originalImageData.data),
      originalImageData.width,
      originalImageData.height
    );
    const d = imgData.data;
    if (filter === "gray" || filter === "bw") {
      for (let i = 0; i < d.length; i += 4) {
        let lum = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
        if (filter === "bw") {
          lum = (lum - 128) * 1.5 + 128;
          lum = lum > 140 ? 255 : 0;
        }
        d[i] = d[i + 1] = d[i + 2] = lum;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }
  filterSelect.addEventListener("change", applyFilter);
  input.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    currentFile = file;
    output.value = "";
    setProgress("Ready", 0);
    loadFileToCanvas(file);
  });
  function updateOcrSizeHint() {
    if (!offlineHint) return;
    const lang = (langSelect && langSelect.value) || "eng+ben";
    const ocrCfg = window.OneoraConfig && window.OneoraConfig.OCR;
    const langMb = ocrCfg && typeof ocrCfg.estimateLangSizeMb === "function" ? ocrCfg.estimateLangSizeMb(lang) : 2.44;
    const coreMb = ocrCfg ? ocrCfg.coreSizeMb : 3.8;
    const totalMb = (coreMb + langMb).toFixed(1);
    offlineHint.textContent = `100% Offline Local OCR · Bundled Engine (${coreMb} MB) + Language (${langMb} MB) = ~${totalMb} MB · Lazy-loaded & cached locally (zero CDN).`;
  }
  updateOcrSizeHint();
  if (langSelect) langSelect.addEventListener("change", updateOcrSizeHint);

  startBtn.addEventListener("click", async () => {
    if (!originalImageData || isProcessing) return;
    isProcessing = true;
    startBtn.disabled = true;
    const rawLang = (langSelect && langSelect.value) || "eng+ben";
    const lang = ["eng+ben", "ben", "eng"].includes(rawLang) ? rawLang : "eng+ben";
    const ocrCfg = window.OneoraConfig && window.OneoraConfig.OCR;
    const paths = ocrCfg && typeof ocrCfg.resolvePaths === "function"
      ? ocrCfg.resolvePaths()
      : {
          workerPath: new URL("./vendor/tesseract-worker.min.js", window.location.href).href,
          corePath: new URL("./vendor/tesseract-core", window.location.href).href,
          langPath: new URL("./vendor/tessdata", window.location.href).href
        };
    const langMb = ocrCfg && typeof ocrCfg.estimateLangSizeMb === "function" ? ocrCfg.estimateLangSizeMb(lang) : 2.44;
    try {
      setProgress(`Loading offline OCR engine (~${(3.8 + langMb).toFixed(1)} MB)...`, 0.08);
      if (window.OneoraLoader) await window.OneoraLoader.load("tesseract");
      const worker = await Tesseract.createWorker(lang, 1, {
        workerPath: paths.workerPath,
        corePath: paths.corePath,
        langPath: paths.langPath,
        workerBlobURL: false,
        gzip: true,
        cacheMethod: "write",
        logger: (m) => {
          if (m.status === "recognizing text") {
            setProgress("Recognizing Bengali/English text...", m.progress);
          } else if (m.status) {
            setProgress(m.status, 0.18);
          }
        }
      });
      setProgress("Processing...", 0.25);
      const ret = await worker.recognize(canvas);
      output.value = ret.data.text;
      lastOcrResult = ret.data;
      lastOcrImageDataUrl = canvas.toDataURL("image/jpeg", 0.95);
      await worker.terminate();
      setProgress("Done · Cached locally", 1);
      if (offlineHint) {
        offlineHint.textContent = `Bundled offline pack (${lang}, ${langMb} MB) is cached on this device — runs 100% offline with zero external CDN.`;
      }
      utils.showToast("Success", "Text extracted offline & OCR pack cached!");
    } catch (err) {
      console.error(err);
      utils.showToast("OCR Error", "Could not run local OCR engine. Please retry with a clearer image.", "error");
      setProgress("Error — please retry", 0);
    } finally {
      isProcessing = false;
      startBtn.disabled = false;
    }
  });
  copyBtn.addEventListener("click", () => {
    if (!output.value) return;
    if (window.OneoraCapabilities && typeof window.OneoraCapabilities.copyText === "function") {
      window.OneoraCapabilities.copyText(output.value);
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(output.value);
    }
    utils.showToast("Copied", "Text copied to clipboard!");
  });
  if (toBijoyBtn) {
    toBijoyBtn.addEventListener("click", () => {
      if (!output.value || !output.value.trim()) {
        utils.showToast("No Text Yet", "Extract Bengali text first, then convert to Bijoy.", "info");
        return;
      }
      if (window.OneoraOfficePro && typeof window.OneoraOfficePro.sendToConverter === "function") {
        window.OneoraOfficePro.sendToConverter(output.value, "u2b");
      }
    });
  }
  downloadBtn.addEventListener("click", () => {
    if (!output.value) return;
    const blob = new Blob([output.value], { type: "text/plain;charset=utf-8" });
    utils.downloadBlob(blob, `Extracted_Text_${Date.now()}.txt`);
  });
  downloadPdfBtn.addEventListener("click", async () => {
    if (!lastOcrResult || !lastOcrImageDataUrl) {
      utils.showToast("Wait", "Please extract text first.", "info");
      return;
    }
    utils.showLoader("Generating Searchable PDF...");
    try {
      if (window.OneoraLoader) await window.OneoraLoader.load("pdflib");
      const pdfDoc2 = await PDFLib.PDFDocument.create();
      const img = await pdfDoc2.embedJpg(lastOcrImageDataUrl);
      const page = pdfDoc2.addPage([img.width, img.height]);
      page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
      const font = await pdfDoc2.embedFont(PDFLib.StandardFonts.Helvetica);
      const words = Array.isArray(lastOcrResult.words) ? lastOcrResult.words : [];
      words.forEach((w) => {
        const safeText = String(w && w.text ? w.text : "").replace(/[^\x20-\x7E]/g, "").trim();
        if (!safeText || !w.bbox) return;
        const bbox = w.bbox;
        const x = bbox.x0;
        const y = img.height - bbox.y1;
        const height = Math.max(8, bbox.y1 - bbox.y0);
        const fontSize = height * 0.8;
        try {
          page.drawText(safeText, {
            x,
            y,
            size: fontSize,
            font,
            color: PDFLib.rgb(1, 1, 1),
            opacity: 0
          });
        } catch (e) {
        }
      });
      const res = await utils.savePdfWithMetadata(pdfDoc2, `Searchable_Document_${Date.now()}.pdf`, "OCR Searchable Document");
      if (res && res.saved) {
        utils.showToast("Success", `Searchable PDF "${res.filename}" saved!`);
      }
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Failed to generate searchable PDF.", "error");
    } finally {
      utils.hideLoader();
    }
  });
}
function initPdfCompressor() {
  const dropArea = document.getElementById("pdfCompressDropArea");
  const dropZone = document.getElementById("pdfCompressDropZone");
  const input = document.getElementById("pdfCompressInput");
  const changeInput = document.getElementById("pdfCompressChangeInput");
  const selectedInfo = document.getElementById("pdfCompressSelectedInfo");
  const thumbCanvas = document.getElementById("pdfCompressThumbCanvas");
  const fileNameEl = document.getElementById("pdfCompressFileName");
  const fileMetaEl = document.getElementById("pdfCompressFileMeta");
  const clearBtn = document.getElementById("pdfCompressClearBtn");
  const zoomBtn = document.getElementById("pdfCompressZoomBtn");
  const modeTargetBtn = document.getElementById("pdfCompressModeTargetBtn");
  const modeManualBtn = document.getElementById("pdfCompressModeManualBtn");
  const targetPanel = document.getElementById("pdfCompressTargetPanel");
  const manualPanel = document.getElementById("pdfCompressManualPanel");
  const advToggleBtn = document.getElementById("pdfCompressAdvToggleBtn");
  const advPanel = document.getElementById("pdfCompressAdvPanel");
  const targetValInput = document.getElementById("pdfCompressTargetValue");
  const targetUnitSelect = document.getElementById("pdfCompressTargetUnit");
  const budgetHint = document.getElementById("pdfCompressBudgetHint");
  const sizePresets = document.querySelectorAll(".pdf-size-preset");
  const dpiInput = document.getElementById("pdfCompressDpiInput");
  const qualityInput = document.getElementById("pdfCompressQualityInput");
  const dpiPresets = document.querySelectorAll(".pdf-dpi-preset");
  const grayscaleCheck = document.getElementById("pdfCompressGrayscale");
  const objStreamsCheck = document.getElementById("pdfCompressObjectStreams");
  const progressBox = document.getElementById("pdfCompressProgressBox");
  const progressLabel = document.getElementById("pdfCompressProgressLabel");
  const progressPct = document.getElementById("pdfCompressProgressPct");
  const progressBar = document.getElementById("pdfCompressProgressBar");
  const progressDetail = document.getElementById("pdfCompressProgressDetail");
  const cancelBtn = document.getElementById("pdfCompressCancelBtn");
  const actionBtn = document.getElementById("pdfCompressActionBtn");
  const resultBox = document.getElementById("pdfCompressResultBox");
  const resultSummary = document.getElementById("pdfCompressResultSummary");
  const resultSizes = document.getElementById("pdfCompressResultSizes");
  const resultSavings = document.getElementById("pdfCompressResultSavings");
  const downloadAgainBtn = document.getElementById("pdfCompressDownloadAgainBtn");
  const adjustBtn = document.getElementById("pdfCompressAdjustBtn");
  const eraseBtn = document.getElementById("pdfCompressEraseBtn");
  const zoomModal = document.getElementById("pdfCompressZoomModal");
  const zoomTitle = document.getElementById("pdfCompressZoomTitle");
  const zoomImg = document.getElementById("pdfCompressZoomImg");
  const zoomClose = document.getElementById("pdfCompressZoomClose");
  if (!input || !actionBtn) return;
  let currentFile = null;
  let totalPages = 0;
  let compressMode = "target";
  let isCompressing = false;
  let cancelRequested = false;
  let lastCompressedBlob = null;
  let lastCompressedFilename = "";
  function clamp(num, min, max) {
    return Math.min(max, Math.max(min, num));
  }
  function getTargetBytes() {
    const raw = parseFloat(targetValInput.value);
    const val = Number.isFinite(raw) && raw > 0 ? raw : 500;
    const multiplier = targetUnitSelect.value === "MB" ? 1024 * 1024 : 1024;
    return Math.max(2048, Math.round(val * multiplier));
  }
  function updateBudgetHint() {
    const targetBytes = getTargetBytes();
    if (!currentFile || !totalPages) {
      budgetHint.textContent = "Auto-tunes DPI & quality to stay under your target size";
      return;
    }
    const overhead = 2200 + totalPages * 500;
    const perPage = Math.max(1024, Math.floor((targetBytes - overhead) / totalPages));
    if (currentFile.size <= targetBytes) {
      budgetHint.textContent = `Already under ${utils.formatBytes(targetBytes)} (${utils.formatBytes(currentFile.size)}) · Will still optimize`;
    } else {
      budgetHint.textContent = `~${utils.formatBytes(perPage)} per page across ${totalPages} page${totalPages > 1 ? "s" : ""}`;
    }
  }
  function setMode(nextMode) {
    compressMode = nextMode;
    if (nextMode === "target") {
      modeTargetBtn.className = "px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm transition-colors whitespace-nowrap min-h-[40px]";
      modeManualBtn.className = "px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap min-h-[40px]";
      targetPanel.classList.remove("hidden");
      manualPanel.classList.add("hidden");
    } else {
      modeManualBtn.className = "px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm transition-colors whitespace-nowrap min-h-[40px]";
      modeTargetBtn.className = "px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap min-h-[40px]";
      manualPanel.classList.remove("hidden");
      targetPanel.classList.add("hidden");
    }
  }
  modeTargetBtn.addEventListener("click", () => setMode("target"));
  modeManualBtn.addEventListener("click", () => setMode("manual"));
  advToggleBtn.addEventListener("click", () => {
    advPanel.classList.toggle("hidden");
  });
  sizePresets.forEach((btn) => {
    btn.addEventListener("click", () => {
      targetValInput.value = btn.getAttribute("data-size");
      targetUnitSelect.value = btn.getAttribute("data-unit");
      updateBudgetHint();
    });
  });
  targetValInput.addEventListener("input", updateBudgetHint);
  targetUnitSelect.addEventListener("change", updateBudgetHint);
  dpiPresets.forEach((btn) => {
    btn.addEventListener("click", () => {
      dpiInput.value = btn.getAttribute("data-dpi");
      qualityInput.value = btn.getAttribute("data-quality");
    });
  });
  function setProgressUI(visible, label = "", pct = 0, detail = "") {
    if (visible) {
      progressBox.classList.remove("hidden");
      const clamped = clamp(Math.round(pct), 0, 100);
      progressLabel.textContent = label;
      progressPct.textContent = `${clamped}%`;
      progressBar.style.width = `${clamped}%`;
      progressDetail.textContent = detail;
    } else {
      progressBox.classList.add("hidden");
    }
  }
  function resetAll() {
    if (isCompressing) return;
    currentFile = null;
    totalPages = 0;
    lastCompressedBlob = null;
    lastCompressedFilename = "";
    selectedInfo.classList.add("hidden");
    selectedInfo.classList.remove("flex");
    dropZone.classList.remove("hidden");
    resultBox.classList.add("hidden");
    setProgressUI(false);
    actionBtn.disabled = true;
    const tctx = thumbCanvas.getContext("2d");
    if (tctx) tctx.clearRect(0, 0, thumbCanvas.width, thumbCanvas.height);
    updateBudgetHint();
  }
  async function loadPdfFile(file) {
    if (!file) return;
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      utils.showToast("Invalid File", "Please select a valid PDF document.", "error");
      return;
    }
    if (isCompressing) return;
    utils.showLoader("Reading PDF...", "text-sky-600");
    let pdfDoc = null;
    try {
      const arrayBuffer = await file.arrayBuffer();
      pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
      totalPages = pdfDoc.numPages;
      currentFile = file;
      lastCompressedBlob = null;
      resultBox.classList.add("hidden");
      fileNameEl.textContent = file.name;
      fileMetaEl.textContent = `${utils.formatBytes(file.size)} · ${totalPages} page${totalPages > 1 ? "s" : ""}`;
      const page1 = await pdfDoc.getPage(1);
      const baseVp = page1.getViewport({ scale: 1 });
      const thumbScale = Math.min(260 / baseVp.width, 340 / baseVp.height);
      const vp = page1.getViewport({ scale: thumbScale });
      thumbCanvas.width = Math.max(1, Math.round(vp.width));
      thumbCanvas.height = Math.max(1, Math.round(vp.height));
      const tctx = thumbCanvas.getContext("2d", { alpha: false });
      tctx.fillStyle = "#ffffff";
      tctx.fillRect(0, 0, thumbCanvas.width, thumbCanvas.height);
      await page1.render({ canvasContext: tctx, viewport: vp }).promise;
      page1.cleanup();
      dropZone.classList.add("hidden");
      selectedInfo.classList.remove("hidden");
      selectedInfo.classList.add("flex");
      actionBtn.disabled = false;
      updateBudgetHint();
    } catch (err) {
      console.error("Failed to load PDF for compression:", err);
      utils.showToast("Error", "Could not read PDF. Ensure it is not password-protected.", "error");
    } finally {
      if (pdfDoc) {
        try {
          await pdfDoc.destroy();
        } catch (e) {
        }
      }
      utils.hideLoader();
      input.value = "";
      changeInput.value = "";
    }
  }
  input.addEventListener("change", (e) => loadPdfFile(e.target.files[0]));
  changeInput.addEventListener("change", (e) => loadPdfFile(e.target.files[0]));
  clearBtn.addEventListener("click", resetAll);
  eraseBtn.addEventListener("click", resetAll);
  adjustBtn.addEventListener("click", () => {
    resultBox.classList.add("hidden");
    if (compressMode === "target") {
      targetValInput.focus();
    } else {
      dpiInput.focus();
    }
  });
  dropArea.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropArea.classList.add("border-sky-500", "bg-sky-100/60");
  });
  dropArea.addEventListener("dragleave", () => {
    dropArea.classList.remove("border-sky-500", "bg-sky-100/60");
  });
  dropArea.addEventListener("drop", (e) => {
    var _a, _b;
    e.preventDefault();
    dropArea.classList.remove("border-sky-500", "bg-sky-100/60");
    const file = (_b = (_a = e.dataTransfer) == null ? void 0 : _a.files) == null ? void 0 : _b[0];
    if (file) loadPdfFile(file);
  });
  zoomBtn.addEventListener("click", async () => {
    if (!currentFile) return;
    utils.showLoader("Loading Preview...", "text-sky-600");
    let pdfDoc = null;
    try {
      const ab = await currentFile.arrayBuffer();
      pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(ab) }).promise;
      const page1 = await pdfDoc.getPage(1);
      const baseVp = page1.getViewport({ scale: 1 });
      const previewScale = Math.min(1.8, 1200 / Math.max(baseVp.width, baseVp.height));
      const vp = page1.getViewport({ scale: previewScale });
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(vp.width));
      c.height = Math.max(1, Math.round(vp.height));
      const ctx = c.getContext("2d", { alpha: false });
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, c.width, c.height);
      await page1.render({ canvasContext: ctx, viewport: vp }).promise;
      page1.cleanup();
      zoomImg.src = c.toDataURL("image/jpeg", 0.9);
      zoomTitle.textContent = `${currentFile.name} (Page 1 of ${totalPages})`;
      zoomModal.classList.remove("hidden");
      zoomModal.classList.add("flex");
      if (window.OneoraNav) {
        window.OneoraNav.push("modal:pdfCompressZoomModal", closeZoom, { kind: "modal", elementId: "pdfCompressZoomModal" });
      }
      c.width = c.height = 0;
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Unable to open page preview.", "error");
    } finally {
      if (pdfDoc) {
        try {
          await pdfDoc.destroy();
        } catch (e) {
        }
      }
      utils.hideLoader();
    }
  });
  function closeZoom() {
    if (window.OneoraNav) window.OneoraNav.remove("modal:pdfCompressZoomModal");
    zoomModal.classList.add("hidden");
    zoomModal.classList.remove("flex");
    zoomImg.src = "";
  }
  zoomClose.addEventListener("click", closeZoom);
  zoomModal.addEventListener("click", (e) => {
    if (e.target === zoomModal) closeZoom();
  });
  cancelBtn.addEventListener("click", () => {
    if (isCompressing) {
      cancelRequested = true;
      progressLabel.textContent = "Cancelling...";
    }
  });
  async function renderPageToCanvas(srcPdf, pageNum, dpi, grayscale, canvas) {
    const page = await srcPdf.getPage(pageNum);
    const baseVp = page.getViewport({ scale: 1 });
    let scale = dpi / 72;
    const MAX_DIM = 2600;
    if (baseVp.width * scale > MAX_DIM || baseVp.height * scale > MAX_DIM) {
      scale = Math.min(MAX_DIM / baseVp.width, MAX_DIM / baseVp.height);
    }
    const vp = page.getViewport({ scale });
    canvas.width = Math.max(1, Math.round(vp.width));
    canvas.height = Math.max(1, Math.round(vp.height));
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    if (grayscale) {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const lum = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114 | 0;
        d[i] = d[i + 1] = d[i + 2] = lum;
      }
      ctx.putImageData(imgData, 0, 0);
    }
    page.cleanup();
    return { ptWidth: baseVp.width, ptHeight: baseVp.height };
  }
  async function canvasToJpegBytes(canvas, quality) {
    const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", quality));
    if (!blob) throw new Error("JPEG encoding failed");
    return new Uint8Array(await blob.arrayBuffer());
  }
  async function downscaleAndEncode(srcCanvas, scaleFactor, quality, tempCanvas) {
    tempCanvas.width = Math.max(16, Math.round(srcCanvas.width * scaleFactor));
    tempCanvas.height = Math.max(16, Math.round(srcCanvas.height * scaleFactor));
    const tctx = tempCanvas.getContext("2d", { alpha: false });
    tctx.fillStyle = "#ffffff";
    tctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
    tctx.drawImage(srcCanvas, 0, 0, tempCanvas.width, tempCanvas.height);
    return await canvasToJpegBytes(tempCanvas, quality);
  }
  async function encodeCanvasWithinBudget(workCanvas, tempCanvas, pageBudget, startQuality) {
    let bestBytes = await canvasToJpegBytes(workCanvas, startQuality);
    if (bestBytes.byteLength <= pageBudget && bestBytes.byteLength >= pageBudget * 0.62) {
      return bestBytes;
    }
    let low = 0.2;
    let high = 0.92;
    let bestFitting = bestBytes.byteLength <= pageBudget ? bestBytes : null;
    if (bestBytes.byteLength > pageBudget) {
      high = startQuality;
    } else {
      low = startQuality;
    }
    for (let iter = 0; iter < 4; iter++) {
      const mid = (low + high) / 2;
      const attempt = await canvasToJpegBytes(workCanvas, mid);
      if (attempt.byteLength <= pageBudget) {
        bestFitting = attempt;
        low = mid;
        if (attempt.byteLength >= pageBudget * 0.78) break;
      } else {
        high = mid;
      }
    }
    if (bestFitting) return bestFitting;
    const minQBytes = await canvasToJpegBytes(workCanvas, 0.2);
    if (minQBytes.byteLength <= pageBudget) return minQBytes;
    let factor = clamp(Math.sqrt(pageBudget / minQBytes.byteLength) * 0.9, 0.28, 0.88);
    let scaledBytes = await downscaleAndEncode(workCanvas, factor, 0.34, tempCanvas);
    if (scaledBytes.byteLength > pageBudget) {
      scaledBytes = await downscaleAndEncode(workCanvas, factor, 0.2, tempCanvas);
    }
    if (scaledBytes.byteLength > pageBudget) {
      const factor2 = clamp(factor * Math.sqrt(pageBudget / scaledBytes.byteLength) * 0.88, 0.16, 0.75);
      scaledBytes = await downscaleAndEncode(workCanvas, factor2, 0.2, tempCanvas);
    }
    return scaledBytes;
  }
  async function runManualCompression(srcPdf, dpi, quality, grayscale, useObjStreams) {
    const outPdf = await PDFLib.PDFDocument.create();
    const workCanvas = document.createElement("canvas");
    let bytesUsed = 0;
    try {
      for (let p = 1; p <= srcPdf.numPages; p++) {
        if (cancelRequested) throw new Error("CANCELLED");
        setProgressUI(
          true,
          `Compressing page ${p} of ${srcPdf.numPages}...`,
          p / srcPdf.numPages * 95,
          `DPI: ${dpi} · Quality: ${Math.round(quality * 100)}% · Output so far: ${utils.formatBytes(bytesUsed)}`
        );
        const { ptWidth, ptHeight } = await renderPageToCanvas(srcPdf, p, dpi, grayscale, workCanvas);
        const jpegBytes = await canvasToJpegBytes(workCanvas, quality);
        const embeddedImg = await outPdf.embedJpg(jpegBytes);
        const page = outPdf.addPage([ptWidth, ptHeight]);
        page.drawImage(embeddedImg, { x: 0, y: 0, width: ptWidth, height: ptHeight });
        bytesUsed += jpegBytes.byteLength;
        await new Promise((r) => setTimeout(r, 0));
      }
      setProgressUI(true, "Finalizing PDF...", 98, "Packing streams and removing unused objects...");
      const pdfBytes = await outPdf.save({ useObjectStreams: useObjStreams });
      return {
        pdfBytes,
        summary: `DPI: ${dpi} · Image quality: ${Math.round(quality * 100)}%${grayscale ? " · Grayscale" : ""}${useObjStreams ? " · Compact streams" : ""}`
      };
    } finally {
      workCanvas.width = workCanvas.height = 0;
    }
  }
  async function calibrateDpiForTarget(srcPdf, targetBytes, grayscale) {
    const n = srcPdf.numPages;
    const overhead = 2200 + n * 500;
    const totalImageBudget = Math.max(n * 1100, targetBytes * 0.95 - overhead);
    const avgBudget = totalImageBudget / n;
    let dpi = 150;
    if (avgBudget < 1e4) dpi = 32;
    else if (avgBudget < 22e3) dpi = 45;
    else if (avgBudget < 5e4) dpi = 60;
    else if (avgBudget < 105e3) dpi = 82;
    else if (avgBudget < 22e4) dpi = 115;
    const sampleSet = Array.from(/* @__PURE__ */ new Set([1, Math.max(1, Math.ceil(n / 2)), n]));
    const sampleCanvases = [];
    const workCanvas = document.createElement("canvas");
    try {
      let sum65 = 0;
      let sum35 = 0;
      let sum88 = 0;
      for (let i = 0; i < sampleSet.length; i++) {
        if (cancelRequested) throw new Error("CANCELLED");
        const pNum = sampleSet[i];
        setProgressUI(
          true,
          `Analyzing document complexity (${i + 1}/${sampleSet.length})...`,
          (i + 1) / sampleSet.length * 12,
          `Targeting ${utils.formatBytes(targetBytes)} across ${n} page${n > 1 ? "s" : ""}`
        );
        const c = document.createElement("canvas");
        await renderPageToCanvas(srcPdf, pNum, dpi, grayscale, c);
        sampleCanvases.push(c);
        const b65 = await canvasToJpegBytes(c, 0.65);
        sum65 += b65.byteLength;
      }
      const avg65 = sum65 / sampleCanvases.length;
      if (avg65 > avgBudget * 1.15) {
        for (const c of sampleCanvases) {
          const b35 = await canvasToJpegBytes(c, 0.35);
          sum35 += b35.byteLength;
        }
        const avg35 = sum35 / sampleCanvases.length;
        if (avg35 > avgBudget) {
          dpi = clamp(Math.round(dpi * Math.sqrt(avgBudget * 0.85 / avg35)), 20, dpi);
        }
      } else if (avg65 < avgBudget * 0.45 && dpi < 200) {
        for (const c of sampleCanvases) {
          const b88 = await canvasToJpegBytes(c, 0.88);
          sum88 += b88.byteLength;
        }
        const avg88 = sum88 / sampleCanvases.length;
        if (avg88 < avgBudget * 0.65) {
          dpi = clamp(Math.round(dpi * Math.sqrt(avgBudget * 0.72 / Math.max(1, avg88))), dpi, 220);
        }
      }
      return { dpi, totalImageBudget, overhead };
    } finally {
      sampleCanvases.forEach((c) => {
        c.width = c.height = 0;
      });
      workCanvas.width = workCanvas.height = 0;
    }
  }
  async function runTargetSizeCompression(srcPdf, targetBytes, grayscale, useObjStreams) {
    const n = srcPdf.numPages;
    const cal = await calibrateDpiForTarget(srcPdf, targetBytes, grayscale);
    let dpi = cal.dpi;
    let totalImageBudget = cal.totalImageBudget;
    async function executePass(passDpi, passImageBudget, passLabel) {
      const outPdf = await PDFLib.PDFDocument.create();
      const workCanvas = document.createElement("canvas");
      const tempCanvas = document.createElement("canvas");
      let bytesUsed = 0;
      try {
        for (let p = 1; p <= n; p++) {
          if (cancelRequested) throw new Error("CANCELLED");
          const remainingPages = n - p + 1;
          const remainingBudget = Math.max(1e3 * remainingPages, passImageBudget - bytesUsed);
          const pageBudget = remainingBudget / remainingPages;
          setProgressUI(
            true,
            `${passLabel}Page ${p} of ${n}...`,
            12 + p / n * 84,
            `Auto DPI: ${passDpi} · Running size: ${utils.formatBytes(bytesUsed + cal.overhead)} / ${utils.formatBytes(targetBytes)}`
          );
          const { ptWidth, ptHeight } = await renderPageToCanvas(srcPdf, p, passDpi, grayscale, workCanvas);
          const bestBytes = await encodeCanvasWithinBudget(workCanvas, tempCanvas, pageBudget, 0.75);
          const embeddedImg = await outPdf.embedJpg(bestBytes);
          const page = outPdf.addPage([ptWidth, ptHeight]);
          page.drawImage(embeddedImg, { x: 0, y: 0, width: ptWidth, height: ptHeight });
          bytesUsed += bestBytes.byteLength;
          await new Promise((r) => setTimeout(r, 0));
        }
        setProgressUI(true, "Finalizing PDF...", 98, "Compacting streams and stripping redundant data...");
        return await outPdf.save({ useObjectStreams: useObjStreams });
      } finally {
        workCanvas.width = workCanvas.height = 0;
        tempCanvas.width = tempCanvas.height = 0;
      }
    }
    let pdfBytes = await executePass(dpi, totalImageBudget, "");
    if (pdfBytes.byteLength > targetBytes && dpi > 20 && !cancelRequested) {
      const ratio = targetBytes * 0.9 / pdfBytes.byteLength;
      const tightenedDpi = clamp(Math.floor(dpi * Math.sqrt(ratio)), 18, Math.max(18, dpi - 4));
      const tightenedBudget = Math.max(n * 850, totalImageBudget * ratio * 0.92);
      const retryBytes = await executePass(tightenedDpi, tightenedBudget, "Fine-tuning · ");
      if (retryBytes.byteLength < pdfBytes.byteLength) {
        pdfBytes = retryBytes;
        dpi = tightenedDpi;
      }
    }
    return {
      pdfBytes,
      usedDpi: dpi,
      summary: `Target: ${utils.formatBytes(targetBytes)} · Auto DPI: ${dpi}${grayscale ? " · Grayscale" : ""}${useObjStreams ? " · Compact streams" : ""}`
    };
  }
  actionBtn.addEventListener("click", async () => {
    if (!currentFile || isCompressing) return;
    isCompressing = true;
    cancelRequested = false;
    actionBtn.disabled = true;
    resultBox.classList.add("hidden");
    let srcPdf = null;
    try {
      const arrayBuffer = await currentFile.arrayBuffer();
      srcPdf = await pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;
      const grayscale = grayscaleCheck.checked;
      const useObjStreams = objStreamsCheck.checked;
      let result;
      if (compressMode === "manual") {
        const dpi = clamp(parseInt(dpiInput.value, 10) || 60, 20, 300);
        const qualityPct = clamp(parseInt(qualityInput.value, 10) || 75, 10, 95);
        dpiInput.value = dpi;
        qualityInput.value = qualityPct;
        result = await runManualCompression(srcPdf, dpi, qualityPct / 100, grayscale, useObjStreams);
      } else {
        const targetBytes = getTargetBytes();
        result = await runTargetSizeCompression(srcPdf, targetBytes, grayscale, useObjStreams);
      }
      const blob = new Blob([result.pdfBytes], { type: "application/pdf" });
      const baseName = currentFile.name.replace(/\.pdf$/i, "");
      lastCompressedBlob = blob;
      lastCompressedFilename = `${baseName}_compressed.pdf`;
      const origSize = currentFile.size;
      const newSize = blob.size;
      const savedPct = origSize > 0 ? ((origSize - newSize) / origSize * 100).toFixed(1) : "0.0";
      resultSummary.textContent = result.summary;
      resultSizes.textContent = `${utils.formatBytes(origSize)} → ${utils.formatBytes(newSize)}`;
      if (newSize < origSize) {
        resultSavings.textContent = `${savedPct}% smaller`;
        resultSavings.className = "text-xs font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums";
      } else {
        resultSavings.textContent = `Re-encoded (${utils.formatBytes(newSize)})`;
        resultSavings.className = "text-xs font-semibold text-amber-700 dark:text-amber-300 tabular-nums";
      }
      resultBox.classList.remove("hidden");
      setProgressUI(false);
      const metaRes = await utils.savePdfWithMetadata(
        blob,
        lastCompressedFilename,
        `${baseName} (Compressed)`,
        { useObjectStreams: useObjStreams }
      );
      if (metaRes && metaRes.saved && metaRes.blob) {
        lastCompressedBlob = metaRes.blob;
        lastCompressedFilename = metaRes.filename;
      }
      if (compressMode === "target") {
        const targetBytes = getTargetBytes();
        if (newSize > targetBytes) {
          utils.showToast("Minimum Reached", `Smallest achievable size for ${totalPages} pages is ${utils.formatBytes(newSize)}.`, "info");
        } else if (metaRes && metaRes.saved) {
          utils.showToast("Success", `Compressed from ${utils.formatBytes(origSize)} to ${utils.formatBytes(newSize)}!`);
        }
      } else if (metaRes && metaRes.saved) {
        utils.showToast("Success", `PDF compressed to ${utils.formatBytes(newSize)}!`);
      }
    } catch (err) {
      if (err && err.message === "CANCELLED") {
        utils.showToast("Cancelled", "PDF compression cancelled.", "info");
      } else {
        console.error("PDF compression failed:", err);
        utils.showToast("Error", "Failed to compress PDF. Try lowering DPI or check file.", "error");
      }
    } finally {
      if (srcPdf) {
        try {
          await srcPdf.destroy();
        } catch (e) {
        }
      }
      isCompressing = false;
      cancelRequested = false;
      actionBtn.disabled = !currentFile;
      setProgressUI(false);
    }
  });
  downloadAgainBtn.addEventListener("click", async () => {
    if (lastCompressedBlob) {
      await utils.savePdfWithMetadata(
        lastCompressedBlob,
        lastCompressedFilename || "compressed.pdf",
        (lastCompressedFilename || "Compressed PDF").replace(/\.pdf$/i, "")
      );
    }
  });
}
function initTheme() {
  const toggleBtn = document.getElementById("themeToggleBtn");
  const sunIcon = document.getElementById("themeIconSun");
  const moonIcon = document.getElementById("themeIconMoon");
  const label = document.getElementById("themeToggleLabel");
  const metaTheme = document.getElementById("metaThemeColor");
  function applyTheme(isDark, persist = false) {
    document.documentElement.classList.toggle("dark", isDark);
    if (sunIcon) sunIcon.classList.toggle("hidden", !isDark);
    if (moonIcon) moonIcon.classList.toggle("hidden", isDark);
    if (label) label.textContent = isDark ? "Light" : "Dark";
    if (toggleBtn) {
      toggleBtn.setAttribute("aria-pressed", String(isDark));
      toggleBtn.setAttribute("aria-label", isDark ? "Switch to Light Mode" : "Switch to Dark Mode");
    }
    if (metaTheme) {
      metaTheme.setAttribute("content", isDark ? "#110D1B" : "#FFF7EE");
    }
    if (persist) {
      try {
        localStorage.setItem("oneora_theme", isDark ? "dark" : "light");
        localStorage.setItem("oneora_theme_mode_v2", isDark ? "dark" : "light");
      } catch (e) {
      }
    }
  }
  applyTheme(document.documentElement.classList.contains("dark"), false);
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      if (typeof window.haptic === "function") window.haptic("select");
      if (window.OneoraMotion && typeof window.OneoraMotion.triggerThemeTransition === "function") {
        window.OneoraMotion.triggerThemeTransition();
      }
      const nextDark = !document.documentElement.classList.contains("dark");
      applyTheme(nextDark, true);
      const nextMode = nextDark ? "dark" : "light";
      document.querySelectorAll("[data-theme-mode]").forEach((b) => {
        const act = b.getAttribute("data-theme-mode") === nextMode;
        b.classList.toggle("bg-[#5B3FD0]", act);
        b.classList.toggle("text-white", act);
        b.classList.toggle("border-[#5B3FD0]", act);
      });
      utils.showToast(
        nextDark ? "Dark Mode Enabled" : "Light Mode Enabled",
        "Your theme preference is saved automatically.",
        "info"
      );
    });
  }
}
function initHomeFilters() {
  const searchInput = document.getElementById("homeToolSearch");
  const catButtons = document.querySelectorAll(".home-cat-btn");
  const cards = document.querySelectorAll(".home-tool-card");
  const emptyBox = document.getElementById("homeEmptySearch");
  const statsEl = document.getElementById("homeStatsText");
  if (statsEl) {
    try {
      const count = parseInt(localStorage.getItem("oneora_processed_count") || "0", 10) || 0;
      statsEl.textContent = `${count} file${count === 1 ? "" : "s"} processed locally`;
    } catch (e) {
    }
  }
  let activeCat = "all";
  function filterCards() {
    const q = (searchInput ? searchInput.value : "").trim().toLowerCase();
    let visibleCount = 0;
    cards.forEach((card) => {
      const cat = card.getAttribute("data-cat") || "all";
      const keywords = (card.getAttribute("data-keywords") || "") + " " + (card.textContent || "");
      const matchesCat = activeCat === "all" || cat === activeCat;
      const matchesQuery = !q || keywords.toLowerCase().includes(q);
      const show = matchesCat && matchesQuery;
      card.classList.toggle("hidden", !show);
      if (show) visibleCount++;
    });
    if (emptyBox) {
      emptyBox.classList.toggle("hidden", visibleCount > 0);
    }
  }
  catButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCat = btn.getAttribute("data-cat") || "all";
      catButtons.forEach((b) => {
        b.className = "home-cat-btn px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap min-h-[38px]";
      });
      btn.className = "home-cat-btn px-3.5 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white shadow-sm transition-colors whitespace-nowrap min-h-[38px]";
      filterCards();
    });
  });
  if (searchInput) {
    searchInput.addEventListener("input", filterCards);
  }
}
function initPdfOrganizer() {
  const input = document.getElementById("pdfOrganizeInput");
  const grid = document.getElementById("pdfOrganizeGrid");
  const emptyState = document.getElementById("pdfOrganizeEmptyState");
  const actionBtn = document.getElementById("pdfOrganizeActionBtn");
  const rotateAllBtn = document.getElementById("pdfOrganizeRotateAllBtn");
  const reverseBtn = document.getElementById("pdfOrganizeReverseBtn");
  const resetBtn = document.getElementById("pdfOrganizeResetBtn");
  const metaBar = document.getElementById("pdfOrganizeMetaBar");
  const fileLabel = document.getElementById("pdfOrganizeFileLabel");
  const pageCountEl = document.getElementById("pdfOrganizePageCount");
  if (!input || !grid) return;
  let currentFile = null;
  let sourceBytes = null;
  let pagesState = [];
  let initialPagesState = [];
  function syncToolbar() {
    const hasPages = pagesState.length > 0;
    actionBtn.disabled = !hasPages;
    grid.classList.toggle("hidden", !hasPages);
    emptyState.classList.toggle("hidden", hasPages);
    rotateAllBtn.classList.toggle("hidden", !hasPages);
    reverseBtn.classList.toggle("hidden", !hasPages);
    resetBtn.classList.toggle("hidden", !hasPages);
    metaBar.classList.toggle("hidden", !hasPages);
    if (hasPages) {
      metaBar.classList.add("flex");
      fileLabel.textContent = currentFile ? currentFile.name : "";
      pageCountEl.textContent = `${pagesState.length} page${pagesState.length === 1 ? "" : "s"} ready`;
    } else {
      metaBar.classList.remove("flex");
    }
  }
  function renderGrid() {
    syncToolbar();
    grid.innerHTML = "";
    pagesState.forEach((p, idx) => {
      const li = document.createElement("li");
      li.className = "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex flex-col gap-2.5 shadow-sm hover:border-blue-400 dark:hover:border-blue-600 transition-colors";
      li.innerHTML = `
        <div class="relative aspect-[3/4] bg-slate-100 dark:bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center p-2 border border-slate-100 dark:border-slate-800">
          <img src="${p.thumbUrl}" alt="Page ${p.origIndex + 1}" class="max-w-full max-h-full object-contain transition-transform duration-200 shadow-sm bg-white" style="transform: rotate(${p.rotation}deg);" />
          <span class="absolute top-2 left-2 bg-slate-900/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-md tabular-nums">#${idx + 1}</span>
          ${p.rotation ? `<span class="absolute top-2 right-2 bg-blue-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md tabular-nums">${p.rotation}°</span>` : ""}
        </div>
        <div class="grid grid-cols-5 gap-1">
          <button type="button" class="org-rot-l bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-slate-700 dark:text-slate-200 rounded-lg py-1.5 flex items-center justify-center transition-colors" title="Rotate Left" data-idx="${idx}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
          </button>
          <button type="button" class="org-rot-r bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-slate-700 dark:text-slate-200 rounded-lg py-1.5 flex items-center justify-center transition-colors" title="Rotate Right" data-idx="${idx}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
          </button>
          <button type="button" class="org-left bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-slate-700 dark:text-slate-200 rounded-lg py-1.5 flex items-center justify-center transition-colors disabled:opacity-30" title="Move Left" data-idx="${idx}" ${idx === 0 ? "disabled" : ""}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          </button>
          <button type="button" class="org-right bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-slate-700 dark:text-slate-200 rounded-lg py-1.5 flex items-center justify-center transition-colors disabled:opacity-30" title="Move Right" data-idx="${idx}" ${idx === pagesState.length - 1 ? "disabled" : ""}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
          </button>
          <button type="button" class="org-del bg-red-50 dark:bg-red-950/50 hover:bg-red-100 dark:hover:bg-red-900/60 text-red-600 dark:text-red-400 rounded-lg py-1.5 flex items-center justify-center transition-colors" title="Delete Page" data-idx="${idx}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
      `;
      grid.appendChild(li);
    });
    grid.querySelectorAll(".org-rot-l").forEach((btn) => {
      btn.onclick = () => {
        const i = parseInt(btn.getAttribute("data-idx"), 10);
        pagesState[i].rotation = (pagesState[i].rotation + 270) % 360;
        renderGrid();
      };
    });
    grid.querySelectorAll(".org-rot-r").forEach((btn) => {
      btn.onclick = () => {
        const i = parseInt(btn.getAttribute("data-idx"), 10);
        pagesState[i].rotation = (pagesState[i].rotation + 90) % 360;
        renderGrid();
      };
    });
    grid.querySelectorAll(".org-left").forEach((btn) => {
      btn.onclick = () => {
        const i = parseInt(btn.getAttribute("data-idx"), 10);
        if (i > 0) {
          [pagesState[i - 1], pagesState[i]] = [pagesState[i], pagesState[i - 1]];
          renderGrid();
        }
      };
    });
    grid.querySelectorAll(".org-right").forEach((btn) => {
      btn.onclick = () => {
        const i = parseInt(btn.getAttribute("data-idx"), 10);
        if (i < pagesState.length - 1) {
          [pagesState[i + 1], pagesState[i]] = [pagesState[i], pagesState[i + 1]];
          renderGrid();
        }
      };
    });
    grid.querySelectorAll(".org-del").forEach((btn) => {
      btn.onclick = () => {
        const i = parseInt(btn.getAttribute("data-idx"), 10);
        if (pagesState.length <= 1) {
          utils.showToast("Wait", "A PDF must keep at least 1 page.", "info");
          return;
        }
        pagesState.splice(i, 1);
        renderGrid();
      };
    });
  }
  input.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    input.value = "";
    utils.showLoader("Rendering PDF thumbnails...", "text-blue-600 dark:text-blue-400");
    try {
      const buf = await file.arrayBuffer();
      sourceBytes = new Uint8Array(buf.slice(0));
      currentFile = file;
      const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
      const total = pdf.numPages;
      pagesState = [];
      for (let i = 1; i <= total; i++) {
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale: 0.45 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        const ctx = canvas.getContext("2d");
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        pagesState.push({
          origIndex: i - 1,
          thumbUrl: canvas.toDataURL("image/jpeg", 0.72),
          rotation: 0
        });
      }
      await pdf.destroy();
      initialPagesState = pagesState.map((p) => __spreadValues({}, p));
      renderGrid();
      utils.showToast("PDF Loaded", `Loaded ${total} page${total === 1 ? "" : "s"} for organizing.`, "info");
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Could not read PDF pages.", "error");
    } finally {
      utils.hideLoader();
    }
  });
  rotateAllBtn.addEventListener("click", () => {
    pagesState.forEach((p) => {
      p.rotation = (p.rotation + 90) % 360;
    });
    renderGrid();
  });
  reverseBtn.addEventListener("click", () => {
    pagesState.reverse();
    renderGrid();
  });
  resetBtn.addEventListener("click", () => {
    pagesState = initialPagesState.map((p) => __spreadValues({}, p));
    renderGrid();
  });
  actionBtn.addEventListener("click", async () => {
    if (!sourceBytes || pagesState.length === 0) return;
    utils.showLoader("Rebuilding Organized PDF...", "text-blue-600 dark:text-blue-400");
    try {
      const srcDoc = await PDFLib.PDFDocument.load(sourceBytes);
      const outDoc = await PDFLib.PDFDocument.create();
      for (const item of pagesState) {
        const [copied] = await outDoc.copyPages(srcDoc, [item.origIndex]);
        if (item.rotation) {
          const existingAngle = copied.getRotation().angle || 0;
          copied.setRotation(PDFLib.degrees((existingAngle + item.rotation) % 360));
        }
        outDoc.addPage(copied);
      }
      const baseName = currentFile.name.replace(/\.pdf$/i, "");
      const res = await utils.savePdfWithMetadata(outDoc, `${baseName}_organized.pdf`, `${baseName} (Organized)`);
      if (res && res.saved) {
        utils.showToast("Success", `Saved organized PDF (${pagesState.length} pages).`);
      }
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Failed to rebuild PDF.", "error");
    } finally {
      utils.hideLoader();
    }
  });
}
function initPdfWatermark() {
  const input = document.getElementById("pdfWmInput");
  const fileNameEl = document.getElementById("pdfWmFileName");
  const fileMetaEl = document.getElementById("pdfWmFileMeta");
  const enableText = document.getElementById("pdfWmEnableText");
  const wmTextInput = document.getElementById("pdfWmText");
  const wmStyleSelect = document.getElementById("pdfWmStyle");
  const wmColorSelect = document.getElementById("pdfWmColor");
  const wmOpacitySlider = document.getElementById("pdfWmOpacity");
  const wmOpacityVal = document.getElementById("pdfWmOpacityVal");
  const wmSizeSlider = document.getElementById("pdfWmSize");
  const wmSizeVal = document.getElementById("pdfWmSizeVal");
  const enablePages = document.getElementById("pdfWmEnablePages");
  const pagePosSelect = document.getElementById("pdfWmPagePos");
  const pageFmtSelect = document.getElementById("pdfWmPageFmt");
  const previewText = document.getElementById("pdfWmPreviewText");
  const previewPage = document.getElementById("pdfWmPreviewPage");
  const actionBtn = document.getElementById("pdfWmActionBtn");
  const presets = document.querySelectorAll(".pdf-wm-preset");
  if (!input || !actionBtn) return;
  let currentFile = null;
  let sourceBytes = null;
  const colorMap = {
    rose: { css: "text-rose-600", rgb: [0.88, 0.11, 0.28] },
    indigo: { css: "text-indigo-600", rgb: [0.31, 0.27, 0.9] },
    slate: { css: "text-slate-600 dark:text-slate-300", rgb: [0.35, 0.4, 0.48] },
    emerald: { css: "text-emerald-600", rgb: [0.06, 0.65, 0.45] },
    fuchsia: { css: "text-fuchsia-600", rgb: [0.75, 0.15, 0.83] }
  };
  function updatePreview() {
    const op = parseInt(wmOpacitySlider.value, 10) || 25;
    const sz = parseInt(wmSizeSlider.value, 10) || 48;
    wmOpacityVal.textContent = `${op}%`;
    wmSizeVal.textContent = `${sz}px`;
    const colorCfg = colorMap[wmColorSelect.value] || colorMap.rose;
    const style = wmStyleSelect.value;
    previewText.textContent = wmTextInput.value.trim() || "WATERMARK";
    previewText.style.opacity = enableText.checked ? String(op / 100) : "0";
    previewText.className = `absolute inset-0 flex font-extrabold tracking-widest pointer-events-none transition-all ${colorCfg.css} ${style === "footer" ? "items-end justify-center pb-6 text-xs rotate-0" : style === "tiled" ? "items-center justify-center text-sm -rotate-12" : "items-center justify-center text-xl -rotate-12"}`;
    if (enablePages.checked) {
      const fmt = pageFmtSelect.value;
      const pos = pagePosSelect.value;
      previewPage.textContent = fmt === "page_of" ? "Page 1 of 5" : fmt === "slash" ? "1 / 5" : "1";
      previewPage.className = `absolute inset-x-3 text-[10px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums ${pos === "top-right" ? "top-2 text-right" : pos === "bottom-right" ? "bottom-2 text-right" : "bottom-2 text-center"}`;
      previewPage.classList.remove("hidden");
    } else {
      previewPage.classList.add("hidden");
    }
  }
  presets.forEach((btn) => {
    btn.addEventListener("click", () => {
      wmTextInput.value = btn.getAttribute("data-wm") || "CONFIDENTIAL";
      enableText.checked = true;
      updatePreview();
    });
  });
  [enableText, wmTextInput, wmStyleSelect, wmColorSelect, wmOpacitySlider, wmSizeSlider, enablePages, pagePosSelect, pageFmtSelect].forEach((el) => {
    if (el) el.addEventListener("input", updatePreview);
    if (el) el.addEventListener("change", updatePreview);
  });
  updatePreview();
  input.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    input.value = "";
    try {
      const buf = await file.arrayBuffer();
      const doc = await PDFLib.PDFDocument.load(buf);
      sourceBytes = new Uint8Array(buf);
      currentFile = file;
      fileNameEl.textContent = file.name;
      fileMetaEl.textContent = `${utils.formatBytes(file.size)} · ${doc.getPageCount()} pages`;
      actionBtn.disabled = false;
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Invalid or encrypted PDF file.", "error");
    }
  });
  actionBtn.addEventListener("click", async () => {
    if (!sourceBytes || !currentFile) return;
    if (!enableText.checked && !enablePages.checked) {
      utils.showToast("Nothing Selected", "Enable Watermark or Page Numbers first.", "info");
      return;
    }
    utils.showLoader("Stamping PDF...", "text-fuchsia-600 dark:text-fuchsia-400");
    try {
      const pdfDoc = await PDFLib.PDFDocument.load(sourceBytes);
      const fontBold = await pdfDoc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      const fontRegular = await pdfDoc.embedFont(PDFLib.StandardFonts.Helvetica);
      const pages = pdfDoc.getPages();
      const total = pages.length;
      const textVal = (wmTextInput.value.trim() || "CONFIDENTIAL").replace(/[^\x20-\x7E]/g, "?");
      const opacity = (parseInt(wmOpacitySlider.value, 10) || 25) / 100;
      const fontSize = parseInt(wmSizeSlider.value, 10) || 48;
      const style = wmStyleSelect.value;
      const [r, g, b] = (colorMap[wmColorSelect.value] || colorMap.rose).rgb;
      const wmColor = PDFLib.rgb(r, g, b);
      pages.forEach((page, idx) => {
        const { width, height } = page.getSize();
        if (enableText.checked && textVal) {
          if (style === "diagonal") {
            const textWidth = fontBold.widthOfTextAtSize(textVal, fontSize);
            const angleRad = 35 * Math.PI / 180;
            const x = width / 2 - textWidth / 2 * Math.cos(angleRad);
            const y = height / 2 - textWidth / 2 * Math.sin(angleRad);
            page.drawText(textVal, {
              x,
              y,
              size: fontSize,
              font: fontBold,
              color: wmColor,
              opacity,
              rotate: PDFLib.degrees(35)
            });
          } else if (style === "tiled") {
            const tileSize = Math.max(16, Math.round(fontSize * 0.55));
            const stepX = Math.max(150, fontBold.widthOfTextAtSize(textVal, tileSize) + 70);
            const stepY = 140;
            for (let y = 40; y < height; y += stepY) {
              for (let x = -20; x < width; x += stepX) {
                page.drawText(textVal, {
                  x,
                  y,
                  size: tileSize,
                  font: fontBold,
                  color: wmColor,
                  opacity: Math.min(opacity, 0.35),
                  rotate: PDFLib.degrees(30)
                });
              }
            }
          } else {
            const footerSize = Math.min(20, Math.max(11, Math.round(fontSize * 0.35)));
            const tw = fontBold.widthOfTextAtSize(textVal, footerSize);
            page.drawText(textVal, {
              x: (width - tw) / 2,
              y: 34,
              size: footerSize,
              font: fontBold,
              color: wmColor,
              opacity: Math.max(opacity, 0.45)
            });
          }
        }
        if (enablePages.checked) {
          const fmt = pageFmtSelect.value;
          const pos = pagePosSelect.value;
          const label = fmt === "page_of" ? `Page ${idx + 1} of ${total}` : fmt === "slash" ? `${idx + 1} / ${total}` : `${idx + 1}`;
          const pSize = 10;
          const tw = fontRegular.widthOfTextAtSize(label, pSize);
          let px = (width - tw) / 2;
          let py = 18;
          if (pos === "bottom-right") {
            px = width - tw - 24;
            py = 18;
          } else if (pos === "top-right") {
            px = width - tw - 24;
            py = height - 24;
          }
          page.drawText(label, {
            x: px,
            y: py,
            size: pSize,
            font: fontRegular,
            color: PDFLib.rgb(0.28, 0.33, 0.41),
            opacity: 0.9
          });
        }
      });
      const baseName = currentFile.name.replace(/\.pdf$/i, "");
      const res = await utils.savePdfWithMetadata(pdfDoc, `${baseName}_watermarked.pdf`, `${baseName} (Watermarked)`);
      if (res && res.saved) {
        utils.showToast("Success", "Watermark & page numbers applied cleanly!");
      }
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Failed to stamp PDF.", "error");
    } finally {
      utils.hideLoader();
    }
  });
}
function initPhotoResizer() {
  const input = document.getElementById("imgResizeInput");
  const changeInput = document.getElementById("imgResizeChangeInput");
  const dropZone = document.getElementById("imgResizeDropZone");
  const previewWrap = document.getElementById("imgResizePreviewWrap");
  const previewCanvas = document.getElementById("imgResizePreviewCanvas");
  const metaEl = document.getElementById("imgResizeMeta");
  const widthInput = document.getElementById("imgResizeWidth");
  const heightInput = document.getElementById("imgResizeHeight");
  const lockRatio = document.getElementById("imgResizeLockRatio");
  const fitModeSelect = document.getElementById("imgResizeFitMode");
  const maxKbInput = document.getElementById("imgResizeMaxKb");
  const actionBtn = document.getElementById("imgResizeActionBtn");
  const presetBtns = document.querySelectorAll(".img-resize-preset");
  if (!input || !actionBtn) return;
  let loadedImg = null;
  let currentFileName = "photo.jpg";
  let naturalRatio = 1;
  function renderToCanvas(targetCanvas, targetW, targetH) {
    targetCanvas.width = targetW;
    targetCanvas.height = targetH;
    const ctx = targetCanvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetW, targetH);
    if (!loadedImg) return;
    const fitMode = fitModeSelect.value;
    const iw = loadedImg.naturalWidth;
    const ih = loadedImg.naturalHeight;
    if (fitMode === "stretch") {
      ctx.drawImage(loadedImg, 0, 0, targetW, targetH);
    } else if (fitMode === "contain") {
      const scale = Math.min(targetW / iw, targetH / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(loadedImg, (targetW - dw) / 2, (targetH - dh) / 2, dw, dh);
    } else {
      const scale = Math.max(targetW / iw, targetH / ih);
      const sw = targetW / scale;
      const sh = targetH / scale;
      const sx = (iw - sw) / 2;
      const sy = (ih - sh) / 2;
      ctx.drawImage(loadedImg, sx, sy, sw, sh, 0, 0, targetW, targetH);
    }
  }
  function updatePreview() {
    if (!loadedImg) return;
    const w = Math.max(20, Math.min(4e3, parseInt(widthInput.value, 10) || 413));
    const h = Math.max(20, Math.min(4e3, parseInt(heightInput.value, 10) || 531));
    renderToCanvas(previewCanvas, w, h);
    const maxKb = parseInt(maxKbInput.value, 10) || 0;
    metaEl.textContent = `Output: ${w} × ${h} px${maxKb > 0 ? ` · Target ≤ ${maxKb} KB` : " · Best Quality"}`;
  }
  function loadImageFile(file) {
    if (!file) return;
    currentFileName = file.name;
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        loadedImg = img;
        naturalRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
        dropZone.classList.add("hidden");
        previewWrap.classList.remove("hidden");
        previewWrap.classList.add("flex");
        actionBtn.disabled = false;
        updatePreview();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }
  input.addEventListener("change", (e) => {
    loadImageFile(e.target.files[0]);
    input.value = "";
  });
  if (changeInput) {
    changeInput.addEventListener("change", (e) => {
      loadImageFile(e.target.files[0]);
      changeInput.value = "";
    });
  }
  widthInput.addEventListener("input", () => {
    if (lockRatio.checked && loadedImg) {
      const w = parseInt(widthInput.value, 10);
      if (w > 0) heightInput.value = Math.max(20, Math.round(w / naturalRatio));
    }
    updatePreview();
  });
  heightInput.addEventListener("input", () => {
    if (lockRatio.checked && loadedImg) {
      const h = parseInt(heightInput.value, 10);
      if (h > 0) widthInput.value = Math.max(20, Math.round(h * naturalRatio));
    }
    updatePreview();
  });
  fitModeSelect.addEventListener("change", updatePreview);
  maxKbInput.addEventListener("input", updatePreview);
  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      widthInput.value = btn.getAttribute("data-w");
      heightInput.value = btn.getAttribute("data-h");
      maxKbInput.value = btn.getAttribute("data-kb");
      lockRatio.checked = false;
      updatePreview();
    });
  });
  function canvasToJpegBlob(canvas, quality) {
    return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  }
  actionBtn.addEventListener("click", async () => {
    if (!loadedImg) return;
    const w = Math.max(20, Math.min(4e3, parseInt(widthInput.value, 10) || 413));
    const h = Math.max(20, Math.min(4e3, parseInt(heightInput.value, 10) || 531));
    const maxKb = parseInt(maxKbInput.value, 10) || 0;
    utils.showLoader("Resizing photo...", "text-emerald-600 dark:text-emerald-400");
    try {
      const outCanvas = document.createElement("canvas");
      renderToCanvas(outCanvas, w, h);
      let finalBlob;
      if (maxKb > 0) {
        const maxBytes = maxKb * 1024;
        let low = 0.08;
        let high = 0.96;
        let bestBlob = await canvasToJpegBlob(outCanvas, low);
        for (let step = 0; step < 8; step++) {
          const mid = (low + high) / 2;
          const candidate = await canvasToJpegBlob(outCanvas, mid);
          if (candidate.size <= maxBytes) {
            bestBlob = candidate;
            low = mid;
          } else {
            high = mid;
          }
        }
        finalBlob = bestBlob;
      } else {
        finalBlob = await canvasToJpegBlob(outCanvas, 0.94);
      }
      const base = currentFileName.replace(/\.[^/.]+$/, "");
      utils.downloadBlob(finalBlob, `${base}_${w}x${h}.jpg`);
      utils.showToast("Photo Ready", `Saved ${w}×${h} px (${utils.formatBytes(finalBlob.size)}).`);
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Failed to resize photo.", "error");
    } finally {
      utils.hideLoader();
    }
  });
}
function initPdfSign() {
  const pdfInput = document.getElementById("pdfSignInput");
  const fileNameEl = document.getElementById("pdfSignFileName");
  const signPad = document.getElementById("pdfSignPad");
  const clearPadBtn = document.getElementById("pdfSignClearPadBtn");
  const inkBtns = document.querySelectorAll(".sign-ink-btn");
  const signImgInput = document.getElementById("pdfSignImgInput");
  const addDateCheck = document.getElementById("pdfSignAddDate");
  const sizeSlider = document.getElementById("pdfSignSizeSlider");
  const sizeVal = document.getElementById("pdfSignSizeVal");
  const saveBtn = document.getElementById("pdfSignSaveBtn");
  const prevBtn = document.getElementById("pdfSignPrevPage");
  const nextBtn = document.getElementById("pdfSignNextPage");
  const pageLabel = document.getElementById("pdfSignPageLabel");
  const emptyPreview = document.getElementById("pdfSignEmptyPreview");
  const stageWrap = document.getElementById("pdfSignStageWrap");
  const pageCanvas = document.getElementById("pdfSignPageCanvas");
  const markerEl = document.getElementById("pdfSignMarker");
  const markerImg = document.getElementById("pdfSignMarkerImg");
  const markerDate = document.getElementById("pdfSignMarkerDate");
  if (!pdfInput || !signPad || !saveBtn) return;
  const padCtx = signPad.getContext("2d");
  let inkColor = "#0f172a";
  let isDrawing = false;
  let hasDrawnSignature = false;
  let uploadedSignDataUrl = null;
  let currentFile = null;
  let pdfBytesBuffer = null;
  let pdfJsDoc = null;
  let totalPages = 0;
  let currentPageNum = 1;
  let placement = { x: 0.72, y: 0.84, placed: false };
  function getActiveSignatureDataUrl() {
    if (uploadedSignDataUrl) return uploadedSignDataUrl;
    if (!hasDrawnSignature) return null;
    const w = signPad.width;
    const h = signPad.height;
    const imgData = padCtx.getImageData(0, 0, w, h).data;
    let minX = w, minY = h, maxX = 0, maxY = 0, found = false;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (imgData[(y * w + x) * 4 + 3] > 10) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
          found = true;
        }
      }
    }
    if (!found) return null;
    const padPx = 8;
    const sx = Math.max(0, minX - padPx);
    const sy = Math.max(0, minY - padPx);
    const sw = Math.min(w - sx, maxX - minX + padPx * 2);
    const sh = Math.min(h - sy, maxY - minY + padPx * 2);
    const trimmed = document.createElement("canvas");
    trimmed.width = Math.max(20, sw);
    trimmed.height = Math.max(20, sh);
    trimmed.getContext("2d").drawImage(signPad, sx, sy, sw, sh, 0, 0, sw, sh);
    return trimmed.toDataURL("image/png");
  }
  function updateMarkerOverlay() {
    const sigUrl = getActiveSignatureDataUrl();
    const pctWidth = parseInt(sizeSlider.value, 10) || 24;
    sizeVal.textContent = `${pctWidth}%`;
    const ready = Boolean(pdfBytesBuffer && sigUrl);
    saveBtn.disabled = !ready;
    if (!pdfJsDoc || !sigUrl) {
      markerEl.classList.add("hidden");
      return;
    }
    if (!placement.placed) {
      placement.placed = true;
    }
    markerImg.src = sigUrl;
    markerEl.style.width = `${pctWidth}%`;
    markerEl.style.left = `${Math.max(4, Math.min(96 - pctWidth, placement.x * 100 - pctWidth / 2))}%`;
    markerEl.style.top = `${Math.max(2, Math.min(92, placement.y * 100 - 4))}%`;
    if (addDateCheck.checked) {
      const dStr = (/* @__PURE__ */ new Date()).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" });
      markerDate.textContent = `Self-Attested · ${dStr}`;
      markerDate.classList.remove("hidden");
    } else {
      markerDate.classList.add("hidden");
    }
    markerEl.classList.remove("hidden");
  }
  inkBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      inkColor = btn.getAttribute("data-ink") || "#0f172a";
      inkBtns.forEach((b) => b.classList.remove("ring-2", "ring-indigo-500"));
      btn.classList.add("ring-2", "ring-indigo-500");
    });
  });
  function getPadCoords(e) {
    const rect = signPad.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width * signPad.width,
      y: (e.clientY - rect.top) / rect.height * signPad.height
    };
  }
  signPad.addEventListener("pointerdown", (e) => {
    uploadedSignDataUrl = null;
    isDrawing = true;
    hasDrawnSignature = true;
    const pt = getPadCoords(e);
    padCtx.strokeStyle = inkColor;
    padCtx.lineWidth = 3.2;
    padCtx.lineCap = "round";
    padCtx.lineJoin = "round";
    padCtx.beginPath();
    padCtx.moveTo(pt.x, pt.y);
    signPad.setPointerCapture(e.pointerId);
  });
  signPad.addEventListener("pointermove", (e) => {
    if (!isDrawing) return;
    const pt = getPadCoords(e);
    padCtx.lineTo(pt.x, pt.y);
    padCtx.stroke();
  });
  const endPadStroke = () => {
    if (!isDrawing) return;
    isDrawing = false;
    updateMarkerOverlay();
  };
  signPad.addEventListener("pointerup", endPadStroke);
  signPad.addEventListener("pointercancel", endPadStroke);
  clearPadBtn.addEventListener("click", () => {
    padCtx.clearRect(0, 0, signPad.width, signPad.height);
    hasDrawnSignature = false;
    uploadedSignDataUrl = null;
    updateMarkerOverlay();
  });
  signImgInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    signImgInput.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        const maxS = 600;
        const scale = Math.min(1, maxS / Math.max(img.naturalWidth, img.naturalHeight));
        c.width = Math.max(40, Math.round(img.naturalWidth * scale));
        c.height = Math.max(40, Math.round(img.naturalHeight * scale));
        const ctx = c.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, c.width, c.height);
        const id = ctx.getImageData(0, 0, c.width, c.height);
        const d = id.data;
        for (let i = 0; i < d.length; i += 4) {
          const lum = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
          if (lum > 210) {
            d[i + 3] = 0;
          }
        }
        ctx.putImageData(id, 0, 0);
        uploadedSignDataUrl = c.toDataURL("image/png");
        padCtx.clearRect(0, 0, signPad.width, signPad.height);
        padCtx.drawImage(c, 10, 10, signPad.width - 20, signPad.height - 20);
        updateMarkerOverlay();
        utils.showToast("Signature Loaded", "White paper background automatically removed!");
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
  addDateCheck.addEventListener("change", updateMarkerOverlay);
  sizeSlider.addEventListener("input", updateMarkerOverlay);
  async function renderPdfSignPage(num) {
    if (!pdfJsDoc) return;
    const page = await pdfJsDoc.getPage(num);
    const vp = page.getViewport({ scale: 1.15 });
    pageCanvas.width = vp.width;
    pageCanvas.height = vp.height;
    const ctx = pageCanvas.getContext("2d");
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    pageLabel.textContent = `Page ${num} / ${totalPages}`;
    prevBtn.disabled = num <= 1;
    nextBtn.disabled = num >= totalPages;
    updateMarkerOverlay();
  }
  pdfInput.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    pdfInput.value = "";
    if (!file) return;
    utils.showLoader("Loading PDF for Signing...", "text-indigo-600");
    try {
      const buf = await file.arrayBuffer();
      pdfBytesBuffer = new Uint8Array(buf);
      currentFile = file;
      fileNameEl.textContent = file.name;
      pdfJsDoc = await pdfjsLib.getDocument({ data: pdfBytesBuffer.slice() }).promise;
      totalPages = pdfJsDoc.numPages;
      currentPageNum = 1;
      emptyPreview.classList.add("hidden");
      stageWrap.classList.remove("hidden");
      await renderPdfSignPage(currentPageNum);
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Could not open PDF file.", "error");
    } finally {
      utils.hideLoader();
    }
  });
  prevBtn.addEventListener("click", () => {
    if (currentPageNum > 1) {
      currentPageNum--;
      renderPdfSignPage(currentPageNum);
    }
  });
  nextBtn.addEventListener("click", () => {
    if (currentPageNum < totalPages) {
      currentPageNum++;
      renderPdfSignPage(currentPageNum);
    }
  });
  stageWrap.addEventListener("click", (e) => {
    if (!pdfJsDoc) return;
    const rect = pageCanvas.getBoundingClientRect();
    placement.x = Math.max(0.05, Math.min(0.95, (e.clientX - rect.left) / rect.width));
    placement.y = Math.max(0.05, Math.min(0.95, (e.clientY - rect.top) / rect.height));
    placement.placed = true;
    updateMarkerOverlay();
  });
  saveBtn.addEventListener("click", async () => {
    const sigUrl = getActiveSignatureDataUrl();
    if (!pdfBytesBuffer || !sigUrl) return;
    utils.showLoader("Embedding Signature...", "text-indigo-600");
    try {
      const pdfDoc = await window.PDFLib.PDFDocument.load(pdfBytesBuffer, { ignoreEncryption: true });
      const sigPng = await pdfDoc.embedPng(sigUrl);
      const targetPage = pdfDoc.getPages()[currentPageNum - 1];
      const { width, height } = targetPage.getSize();
      const widthFrac = (parseInt(sizeSlider.value, 10) || 24) / 100;
      const drawW = width * widthFrac;
      const drawH = drawW * (sigPng.height / Math.max(1, sigPng.width));
      const leftPct = Math.max(0.04, Math.min(0.96 - widthFrac, placement.x - widthFrac / 2));
      const drawX = leftPct * width;
      const topPct = Math.max(0.02, Math.min(0.92, placement.y - 0.04));
      const drawY = Math.max(18, height - topPct * height - drawH);
      targetPage.drawImage(sigPng, {
        x: drawX,
        y: drawY,
        width: drawW,
        height: drawH
      });
      if (addDateCheck.checked) {
        const font = await pdfDoc.embedFont(window.PDFLib.StandardFonts.HelveticaBold);
        const dStr = (/* @__PURE__ */ new Date()).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" });
        const stamp = `Self-Attested  ${dStr}`;
        targetPage.drawText(stamp, {
          x: drawX,
          y: Math.max(6, drawY - 12),
          size: 9,
          font,
          color: window.PDFLib.rgb(0.12, 0.16, 0.24)
        });
      }
      const base = currentFile.name.replace(/\.pdf$/i, "");
      const res = await utils.savePdfWithMetadata(pdfDoc, `${base}_signed.pdf`, `${base} (Signed)`);
      if (res && res.saved) {
        utils.showToast("Signed PDF Saved!", `"${res.filename}" is ready.`);
      }
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Failed to apply signature to PDF.", "error");
    } finally {
      utils.hideLoader();
    }
  });
}
function initIdCardMaker() {
  const frontInput = document.getElementById("idFrontInput");
  const backInput = document.getElementById("idBackInput");
  const frontPreview = document.getElementById("idFrontPreview");
  const backPreview = document.getElementById("idBackPreview");
  const layoutSelect = document.getElementById("idCardLayout");
  const scaleSelect = document.getElementById("idCardScale");
  const selfAttestCheck = document.getElementById("idSelfAttestCheck");
  const generateBtn = document.getElementById("idCardGenerateBtn");
  if (!frontInput || !backInput || !generateBtn) return;
  let frontImg = null;
  let backImg = null;
  function syncBtn() {
    generateBtn.disabled = !(frontImg || backImg);
  }
  function loadIdSide(file, isFront) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        if (isFront) {
          frontImg = img;
          frontPreview.src = e.target.result;
          frontPreview.classList.remove("hidden");
        } else {
          backImg = img;
          backPreview.src = e.target.result;
          backPreview.classList.remove("hidden");
        }
        syncBtn();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }
  frontInput.addEventListener("change", (e) => {
    loadIdSide(e.target.files[0], true);
    frontInput.value = "";
  });
  backInput.addEventListener("change", (e) => {
    loadIdSide(e.target.files[0], false);
    backInput.value = "";
  });
  function imgToCleanJpegDataUrl(img) {
    const maxW = 1400;
    const ratio = Math.min(1, maxW / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(100, Math.round(img.naturalWidth * ratio));
    c.height = Math.max(100, Math.round(img.naturalHeight * ratio));
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.93);
  }
  generateBtn.addEventListener("click", async () => {
    if (!frontImg && !backImg) return;
    utils.showLoader("Creating Print-Ready A4 ID Card PDF...", "text-emerald-600");
    try {
      const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([595.28, 841.89]);
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const multiplier = scaleSelect.value === "large" ? 1.25 : 1;
      const cardW = 243 * multiplier;
      const cardH = 153 * multiplier;
      const drawCard = async (imgObj, x, y, label) => {
        if (!imgObj) return;
        const embedded = await pdfDoc.embedJpg(imgToCleanJpegDataUrl(imgObj));
        page.drawRectangle({
          x: x - 2,
          y: y - 2,
          width: cardW + 4,
          height: cardH + 4,
          borderColor: rgb(0.75, 0.78, 0.84),
          borderWidth: 0.8,
          color: rgb(1, 1, 1)
        });
        const imgRatio = embedded.width / embedded.height;
        const boxRatio = cardW / cardH;
        let dw = cardW, dh = cardH;
        if (imgRatio > boxRatio) {
          dh = cardW / imgRatio;
        } else {
          dw = cardH * imgRatio;
        }
        page.drawImage(embedded, {
          x: x + (cardW - dw) / 2,
          y: y + (cardH - dh) / 2,
          width: dw,
          height: dh
        });
        page.drawText(label, {
          x,
          y: y - 14,
          size: 8,
          font,
          color: rgb(0.45, 0.5, 0.58)
        });
      };
      if (layoutSelect.value === "horizontal") {
        const horizW = Math.min(cardW, 250);
        const horizH = horizW * (153 / 243);
        const gap = 22;
        const totalW = horizW * 2 + gap;
        const startX = (595.28 - totalW) / 2;
        const yPos = 841.89 - 70 - horizH;
        const drawScaled = async (imgObj, x, label) => {
          if (!imgObj) return;
          const embedded = await pdfDoc.embedJpg(imgToCleanJpegDataUrl(imgObj));
          page.drawRectangle({
            x: x - 2,
            y: yPos - 2,
            width: horizW + 4,
            height: horizH + 4,
            borderColor: rgb(0.75, 0.78, 0.84),
            borderWidth: 0.8,
            color: rgb(1, 1, 1)
          });
          page.drawImage(embedded, { x, y: yPos, width: horizW, height: horizH });
          page.drawText(label, { x, y: yPos - 14, size: 8, font, color: rgb(0.45, 0.5, 0.58) });
        };
        await drawScaled(frontImg, startX, "FRONT SIDE");
        await drawScaled(backImg, startX + horizW + gap, "BACK SIDE");
      } else {
        const cx = (595.28 - cardW) / 2;
        const topY = 841.89 - 90 - cardH;
        const botY = topY - cardH - 46;
        await drawCard(frontImg, cx, topY, "FRONT SIDE");
        await drawCard(backImg, cx, botY, "BACK SIDE");
      }
      if (selfAttestCheck.checked) {
        const today = (/* @__PURE__ */ new Date()).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
        page.drawText("Self-Attested Signature: ___________________________", {
          x: 64,
          y: 120,
          size: 11,
          font,
          color: rgb(0.15, 0.2, 0.28)
        });
        page.drawText(`Date: ${today}`, {
          x: 64,
          y: 96,
          size: 10,
          font,
          color: rgb(0.3, 0.35, 0.45)
        });
      }
      const res = await utils.savePdfWithMetadata(pdfDoc, "ID_Card_A4_2in1.pdf", "ID Card 2-in-1 A4");
      if (res && res.saved) {
        utils.showToast("A4 ID PDF Ready!", `"${res.filename}" saved cleanly.`);
      }
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Failed to create ID Card PDF.", "error");
    } finally {
      utils.hideLoader();
    }
  });
}
function initTextToPdf() {
  const headingInput = document.getElementById("textPdfHeading");
  const fontSizeSelect = document.getElementById("textPdfFontSize");
  const includeDateCheck = document.getElementById("textPdfIncludeDate");
  const bodyInput = document.getElementById("textPdfBody");
  const generateBtn = document.getElementById("textPdfGenerateBtn");
  if (!bodyInput || !generateBtn) return;
  function hasNonLatinChars(str) {
    return /[^\x00-\x7F]/.test(str);
  }
  function wrapCanvasText(ctx, text, maxWidth) {
    const paragraphs = text.split(/\r?\n/);
    const lines = [];
    for (const para of paragraphs) {
      if (!para.trim()) {
        lines.push("");
        continue;
      }
      const words = para.split(/\s+/);
      let current = "";
      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width <= maxWidth) {
          current = test;
        } else {
          if (current) lines.push(current);
          current = word;
        }
      }
      if (current) lines.push(current);
    }
    return lines;
  }
  generateBtn.addEventListener("click", async () => {
    const heading = (headingInput.value || "").trim();
    const body = (bodyInput.value || "").trim();
    if (!heading && !body) {
      utils.showToast("Empty Note", "Please write a heading or body text first.", "info");
      return;
    }
    utils.showLoader("Generating Clean A4 PDF...", "text-sky-600");
    try {
      const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
      const pdfDoc = await PDFDocument.create();
      const basePt = parseInt(fontSizeSelect.value, 10) || 12;
      const dateStr = (/* @__PURE__ */ new Date()).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
      const combinedText = `${heading}
${body}`;
      if (hasNonLatinChars(combinedText)) {
        const pageW = 1240;
        const pageH = 1754;
        const margin = 110;
        const maxW = pageW - margin * 2;
        const fontPx = Math.round(basePt * 2.25);
        const lineH = Math.round(fontPx * 1.55);
        const scratch = document.createElement("canvas");
        scratch.width = pageW;
        scratch.height = pageH;
        const sCtx = scratch.getContext("2d");
        sCtx.font = `${fontPx}px "Inter", "Noto Sans Bengali", system-ui, sans-serif`;
        const bodyLines = wrapCanvasText(sCtx, body, maxW);
        let lineIdx = 0;
        let pageIdx = 0;
        while (pageIdx === 0 || lineIdx < bodyLines.length) {
          const canvas = document.createElement("canvas");
          canvas.width = pageW;
          canvas.height = pageH;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, pageW, pageH);
          let y = margin;
          if (pageIdx === 0) {
            if (includeDateCheck.checked) {
              ctx.fillStyle = "#64748b";
              ctx.font = `600 22px "Inter", system-ui, sans-serif`;
              ctx.fillText(`Date: ${dateStr}`, margin, y);
              y += 42;
            }
            if (heading) {
              ctx.fillStyle = "#0f172a";
              ctx.font = `700 ${Math.round(fontPx * 1.45)}px "Inter", "Noto Sans Bengali", system-ui, sans-serif`;
              const headLines = wrapCanvasText(ctx, heading, maxW);
              for (const hl of headLines) {
                ctx.fillText(hl, margin, y);
                y += Math.round(fontPx * 1.9);
              }
              ctx.strokeStyle = "#e2e8f0";
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(margin, y - 10);
              ctx.lineTo(pageW - margin, y - 10);
              ctx.stroke();
              y += 30;
            }
          }
          ctx.fillStyle = "#1e293b";
          ctx.font = `${fontPx}px "Inter", "Noto Sans Bengali", system-ui, sans-serif`;
          while (lineIdx < bodyLines.length && y < pageH - margin) {
            ctx.fillText(bodyLines[lineIdx], margin, y);
            y += lineH;
            lineIdx++;
          }
          const jpg = await pdfDoc.embedJpg(canvas.toDataURL("image/jpeg", 0.92));
          const pdfPage = pdfDoc.addPage([595.28, 841.89]);
          pdfPage.drawImage(jpg, { x: 0, y: 0, width: 595.28, height: 841.89 });
          pageIdx++;
        }
      } else {
        const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        const pageW = 595.28;
        const pageH = 841.89;
        const margin = 56;
        const maxW = pageW - margin * 2;
        const lineH = basePt * 1.5;
        const wrapPdfLines = (text, font, size) => {
          const out = [];
          for (const para of text.split(/\r?\n/)) {
            if (!para.trim()) {
              out.push("");
              continue;
            }
            const words = para.split(/\s+/);
            let cur = "";
            for (const word of words) {
              const test = cur ? `${cur} ${word}` : word;
              if (font.widthOfTextAtSize(test, size) <= maxW) {
                cur = test;
              } else {
                if (cur) out.push(cur);
                cur = word;
              }
            }
            if (cur) out.push(cur);
          }
          return out;
        };
        let page = pdfDoc.addPage([pageW, pageH]);
        let y = pageH - margin;
        if (includeDateCheck.checked) {
          page.drawText(`Date: ${dateStr}`, {
            x: margin,
            y,
            size: 10,
            font: fontRegular,
            color: rgb(0.4, 0.45, 0.55)
          });
          y -= 24;
        }
        if (heading) {
          const headLines = wrapPdfLines(heading, fontBold, basePt + 6);
          for (const hl of headLines) {
            page.drawText(hl, { x: margin, y, size: basePt + 6, font: fontBold, color: rgb(0.06, 0.09, 0.16) });
            y -= basePt + 10;
          }
          page.drawLine({
            start: { x: margin, y: y + 4 },
            end: { x: pageW - margin, y: y + 4 },
            thickness: 1,
            color: rgb(0.85, 0.88, 0.92)
          });
          y -= 18;
        }
        const lines = wrapPdfLines(body, fontRegular, basePt);
        for (const line of lines) {
          if (y < margin + 16) {
            page = pdfDoc.addPage([pageW, pageH]);
            y = pageH - margin;
          }
          if (line) {
            page.drawText(line, { x: margin, y, size: basePt, font: fontRegular, color: rgb(0.12, 0.16, 0.23) });
          }
          y -= lineH;
        }
      }
      const defaultTitle = heading || "Notes Document";
      const safeName = (heading || "ONEORA_Notes").replace(/[^a-zA-Z0-9 _-]+/g, "").trim().replace(/\s+/g, "_") || "ONEORA_Notes";
      const res = await utils.savePdfWithMetadata(pdfDoc, `${safeName}.pdf`, defaultTitle);
      if (res && res.saved) {
        utils.showToast("PDF Created!", `"${res.filename}" saved cleanly.`);
      }
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Could not generate PDF from text.", "error");
    } finally {
      utils.hideLoader();
    }
  });
}
function initPdfMetadataTool() {
  const input = document.getElementById("metaToolInput");
  const fileNameEl = document.getElementById("metaToolFileName");
  const formWrap = document.getElementById("metaToolForm");
  const titleInput = document.getElementById("metaToolTitle");
  const authorInput = document.getElementById("metaToolAuthor");
  const dateInput = document.getElementById("metaToolCreationDate");
  const subjectInput = document.getElementById("metaToolSubject");
  const keywordsInput = document.getElementById("metaToolKeywords");
  const saveBtn = document.getElementById("metaToolSaveBtn");
  if (!input || !saveBtn) return;
  let currentFile = null;
  let sourceBytes = null;
  input.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    input.value = "";
    if (!file) return;
    utils.showLoader("Reading PDF Properties...", "text-violet-600");
    try {
      const buf = await file.arrayBuffer();
      const doc = await window.PDFLib.PDFDocument.load(buf, { ignoreEncryption: true });
      sourceBytes = new Uint8Array(buf);
      currentFile = file;
      fileNameEl.textContent = `${file.name} (${utils.formatBytes(file.size)} · ${doc.getPageCount()} pages)`;
      titleInput.value = doc.getTitle() || file.name.replace(/\.pdf$/i, "");
      authorInput.value = doc.getAuthor() || "";
      subjectInput.value = doc.getSubject() || "";
      const rawKw = doc.getKeywords();
      keywordsInput.value = Array.isArray(rawKw) ? rawKw.join(", ") : rawKw || "";
      const cDate = doc.getCreationDate();
      dateInput.value = utils.toLocalDateTimeInputValue(cDate instanceof Date && !isNaN(cDate.getTime()) ? cDate : /* @__PURE__ */ new Date());
      formWrap.classList.remove("hidden");
      utils.showToast("Metadata Loaded", "Edit any field and tap Save Updated PDF.");
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Could not read PDF metadata.", "error");
    } finally {
      utils.hideLoader();
    }
  });
  saveBtn.addEventListener("click", async () => {
    if (!sourceBytes || !currentFile) return;
    utils.showLoader("Updating PDF Metadata...", "text-violet-600");
    try {
      const doc = await window.PDFLib.PDFDocument.load(sourceBytes, { ignoreEncryption: true });
      doc.setTitle(titleInput.value.trim());
      doc.setAuthor(authorInput.value.trim());
      doc.setSubject(subjectInput.value.trim());
      const kwList = keywordsInput.value.split(",").map((s) => s.trim()).filter(Boolean);
      doc.setKeywords(kwList);
      const parsedDate = dateInput.value ? new Date(dateInput.value) : /* @__PURE__ */ new Date();
      const finalDate = !isNaN(parsedDate.getTime()) ? parsedDate : /* @__PURE__ */ new Date();
      doc.setCreationDate(finalDate);
      doc.setModificationDate(/* @__PURE__ */ new Date());
      doc.setCreator("ONEORA");
      const outBytes = await doc.save();
      const blob = new Blob([outBytes], { type: "application/pdf" });
      const base = currentFile.name.replace(/\.pdf$/i, "");
      utils.downloadBlob(blob, `${base}_metadata_updated.pdf`);
      utils.showToast("Metadata Saved!", "Updated Title, Author & Creation Date written to PDF.");
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Failed to update PDF metadata.", "error");
    } finally {
      utils.hideLoader();
    }
  });
}
function initPdfSigVerify() {
  const input = document.getElementById("sigVerifyInput");
  const fileNameEl = document.getElementById("sigVerifyFileName");
  const resultWrap = document.getElementById("sigVerifyResultWrap");
  const banner = document.getElementById("sigVerifyBanner");
  const badgeIcon = document.getElementById("sigVerifyBadgeIcon");
  const headline = document.getElementById("sigVerifyHeadline");
  const subtext = document.getElementById("sigVerifySubtext");
  const cardsWrap = document.getElementById("sigVerifyCards");
  const downloadReportBtn = document.getElementById("sigVerifyDownloadReportBtn");
  if (!input || !resultWrap) return;

  let lastReportText = "";
  let lastReportFileName = "Signature_Verification_Report.txt";

  function tr(key, fallback) {
    if (window.OneoraI18n && typeof window.OneoraI18n.t === "function") {
      const val = window.OneoraI18n.t(key);
      if (val && val !== key) return val;
    }
    return fallback != null ? fallback : key;
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDateDisplay(d) {
    if (!d || !(d instanceof Date) || Number.isNaN(d.getTime())) return "Not specified";
    try {
      return d.toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      });
    } catch (e) {
      return d.toISOString();
    }
  }

  function renderBannerStatus(status, primarySigner) {
    if (status === "no_signature") {
      banner.className = "rounded-2xl p-4 border flex items-start gap-3.5 bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700";
      badgeIcon.className = "shrink-0 p-2 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300";
      badgeIcon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
      headline.className = "font-extrabold text-base text-slate-800 dark:text-white break-words";
      headline.textContent = tr("sigVerifyStatusNoSig", "No digital signature found");
      subtext.className = "text-xs mt-1 leading-relaxed text-slate-600 dark:text-slate-300";
      subtext.textContent = tr("sigVerifySubNoSig", "This PDF has no embedded PKCS#7 / CMS signature dictionary.");
      return;
    }

    if (status === "intact_trusted") {
      banner.className = "rounded-2xl p-4 border flex items-start gap-3.5 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700";
      badgeIcon.className = "shrink-0 p-2 rounded-xl bg-emerald-600 text-white";
      badgeIcon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>';
      headline.className = "font-extrabold text-base text-emerald-900 dark:text-emerald-200 break-words";
      headline.textContent = `${tr("sigVerifyStatusIntactSigned", "Signature intact and signed by")} ${primarySigner || "Signer"}`;
      subtext.className = "text-xs mt-1 leading-relaxed text-emerald-800 dark:text-emerald-300";
      subtext.textContent = tr("sigVerifySubIntactTrusted", "ByteRange digest and public-key signature verified cleanly, chain matched a bundled trusted root, and no unauthorized bytes follow the signature. Revocation (CRL/OCSP) cannot be checked offline.");
      return;
    }

    if (status === "untrusted_offline") {
      banner.className = "rounded-2xl p-4 border flex items-start gap-3.5 bg-sky-50 dark:bg-sky-950/40 border-sky-300 dark:border-sky-700";
      badgeIcon.className = "shrink-0 p-2 rounded-xl bg-sky-600 text-white";
      badgeIcon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
      headline.className = "font-extrabold text-base text-sky-950 dark:text-sky-200 break-words";
      headline.textContent = tr("sigVerifyStatusUntrustedOffline", "Signed, but trust cannot be confirmed offline");
      subtext.className = "text-xs mt-1 leading-relaxed text-sky-900 dark:text-sky-300";
      subtext.textContent = tr("sigVerifySubUntrusted", "Cryptographic signature and ByteRange digest are intact, but trust cannot be confirmed offline because the root certificate is unknown/not in the bundled store, expired, or revocation cannot be checked offline.");
      return;
    }

    if (status === "modified") {
      banner.className = "rounded-2xl p-4 border flex items-start gap-3.5 bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700";
      badgeIcon.className = "shrink-0 p-2 rounded-xl bg-amber-500 text-white";
      badgeIcon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
      headline.className = "font-extrabold text-base text-amber-900 dark:text-amber-200 break-words";
      headline.textContent = tr("sigVerifyStatusModified", "Document changed after signing");
      subtext.className = "text-xs mt-1 leading-relaxed text-amber-800 dark:text-amber-300";
      subtext.textContent = tr("sigVerifySubModified", "A signature was found, but extra bytes were added or modified after the last signed ByteRange. Review post-signing changes carefully.");
      return;
    }

    banner.className = "rounded-2xl p-4 border flex items-start gap-3.5 bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700";
    badgeIcon.className = "shrink-0 p-2 rounded-xl bg-rose-600 text-white";
    badgeIcon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
    headline.className = "font-extrabold text-base text-rose-900 dark:text-rose-200 break-words";
    headline.textContent = tr("sigVerifyStatusInvalid", "Signature invalid");
    subtext.className = "text-xs mt-1 leading-relaxed text-rose-800 dark:text-rose-300";
    subtext.textContent = tr("sigVerifySubInvalid", "Verification failed: document bytes inside the signed ByteRange do not match, CMS data is corrupted, or the cryptographic signature check failed.");
  }

  function diagBadgeClass(st) {
    if (st === "pass") return "bg-emerald-100 dark:bg-emerald-900/55 text-emerald-700 dark:text-emerald-300";
    if (st === "warn") return "bg-amber-100 dark:bg-amber-900/55 text-amber-700 dark:text-amber-300";
    return "bg-rose-100 dark:bg-rose-900/55 text-rose-700 dark:text-rose-300";
  }

  function statusPillMeta(st) {
    if (st === "intact_trusted") return { cls: "bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300", label: "Intact · Trusted Root" };
    if (st === "untrusted_offline") return { cls: "bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300", label: "Intact · Unconfirmed Trust" };
    if (st === "modified") return { cls: "bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300", label: "Changed After Signing" };
    return { cls: "bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300", label: "Signature Invalid" };
  }

  input.addEventListener("change", async (e) => {
    var _a;
    const file = (_a = e.target.files) == null ? void 0 : _a[0];
    input.value = "";
    if (!file) return;

    utils.showLoader("Verifying PDF Digital Signatures...", "text-emerald-600");
    try {
      if (!window.OneoraPdfSig || typeof window.OneoraPdfSig.verifyPdfFile !== "function") {
        throw new Error("Offline signature verification module unavailable.");
      }

      fileNameEl.textContent = `${file.name} (${utils.formatBytes(file.size)})`;
      const extraRoots = Array.isArray(window.__oneoraTestTrustedRoots) ? window.__oneoraTestTrustedRoots : undefined;
      const report = await window.OneoraPdfSig.verifyPdfFile(file, { extraTrustedRoots: extraRoots });

      resultWrap.classList.remove("hidden");
      cardsWrap.innerHTML = "";

      const reportLines = [
        "====================================================",
        "ONEORA - OFFLINE DIGITAL SIGNATURE VERIFICATION",
        "====================================================",
        `File Name      : ${file.name}`,
        `File Size      : ${utils.formatBytes(report.fileSize)} (${report.fileSize} bytes)`,
        `Checked On     : ${new Date().toISOString()}`,
        `Signatures     : ${report.signatureCount}`,
        `Overall Status : ${report.overallStatus}`,
        "Note           : This is an offline integrity check. Legal validity & CRL/OCSP revocation are not checked.",
        "----------------------------------------------------"
      ];

      renderBannerStatus(report.overallStatus, report.primarySigner);

      if (report.signatureCount === 0) {
        reportLines.push("Status: NO DIGITAL SIGNATURE FOUND.");
      } else {
        report.signatures.forEach((sig) => {
          const pill = statusPillMeta(sig.status);
          const cert = sig.certificate;
          const chainInfo = sig.chainInfo;
          const signTimeStr = sig.cmsSigningTime
            ? formatDateDisplay(sig.cmsSigningTime)
            : sig.pdfSigningDate
              ? formatDateDisplay(sig.pdfSigningDate)
              : "Not specified";
          const validityStr = cert && (cert.notBefore || cert.notAfter)
            ? `${formatDateDisplay(cert.notBefore)} → ${formatDateDisplay(cert.notAfter)}`
            : "Not embedded";
          const keyUsageStr = cert
            ? ([].concat(cert.keyUsage || [], cert.extKeyUsage || [])).join(", ") || "Not specified"
            : tr("sigVerifyNoCert", "No embedded signer certificate");
          const integrityStr = sig.coversCurrentDoc
            ? tr("sigVerifyIntactLabel", "Unmodified after signing (100% ByteRange)")
            : sig.incrementalRevision
              ? `${tr("sigVerifyIncrementalLabel", "Covered by later incremental signature update")} (+${sig.trailingBytes} B)`
              : `${tr("sigVerifyModifiedLabel", "Modified after signing")} (${sig.trailingBytes} trailing bytes)`;

          const chainHtml = chainInfo && chainInfo.chain && chainInfo.chain.length
            ? chainInfo.chain.map((node, i) => `
                <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] py-1.5 ${i > 0 ? "border-t border-slate-200/70 dark:border-slate-700/70" : ""}">
                  <div class="min-w-0">
                    <span class="font-bold text-slate-800 dark:text-slate-100">${escapeHtml(i === 0 ? "Leaf" : node.selfSigned ? "Root" : `Intermediate #${i}`)}: ${escapeHtml(node.cn)}</span>
                    ${node.o ? `<span class="text-slate-500 dark:text-slate-400"> · ${escapeHtml(node.o)}</span>` : ""}
                  </div>
                  <span class="px-2 py-0.5 rounded-full font-extrabold text-[10px] ${node.trustedRoot ? "bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300" : node.linkVerified === false ? "bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300" : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"}">
                    ${node.trustedRoot ? escapeHtml(node.trustedRoot.category) : node.linkVerified === false ? "Chain Sig Invalid" : node.selfSigned ? "Self-Signed / Unknown Root" : "Embedded CA"}
                  </span>
                </div>
              `).join("")
            : `<p class="text-[11px] text-slate-500 dark:text-slate-400">${escapeHtml(tr("sigVerifyNoCert", "No embedded signer certificate"))}</p>`;

          const diagHtml = (sig.diagnostics || []).map((d) => `
            <div class="flex items-start gap-2 text-[11px] leading-snug">
              <span class="px-2 py-0.5 rounded-md font-extrabold uppercase text-[9.5px] shrink-0 ${diagBadgeClass(d.status)}">${escapeHtml(d.status)}</span>
              <span class="text-slate-700 dark:text-slate-200 break-words">${escapeHtml(d.detail)}</span>
            </div>
          `).join("");

          const card = document.createElement("div");
          card.className = "rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-4 space-y-3";
          card.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-700">
              <div class="flex items-center gap-2 flex-wrap min-w-0">
                <span class="px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold ${pill.cls}">Signature #${sig.index} · ${escapeHtml(pill.label)}</span>
                <span class="font-extrabold text-sm text-slate-900 dark:text-white break-words">${escapeHtml(sig.signerName)}</span>
              </div>
              <span class="text-[11px] font-bold text-slate-500 dark:text-slate-300 tabular-nums">${escapeHtml(sig.subFilter)} · ${escapeHtml(sig.hashAlgorithm || "")}</span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div><span class="text-slate-400 font-semibold block">${escapeHtml(tr("sigVerifySubject", "Signer Subject"))}</span><span class="font-bold text-slate-800 dark:text-slate-100 break-words">${escapeHtml(cert ? cert.subjectFull : sig.signerName)}</span></div>
              <div><span class="text-slate-400 font-semibold block">${escapeHtml(tr("sigVerifyIssuer", "Certificate Issuer"))}</span><span class="font-bold text-slate-800 dark:text-slate-100 break-words">${escapeHtml(cert ? cert.issuerFull : "Not embedded")}</span></div>
              <div><span class="text-slate-400 font-semibold block">${escapeHtml(tr("sigVerifySerial", "Serial Number"))}</span><span class="font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-200 break-all">${escapeHtml(cert ? cert.serialNumber : "N/A")}</span></div>
              <div><span class="text-slate-400 font-semibold block">${escapeHtml(tr("sigVerifyValidity", "Validity Dates"))}</span><span class="font-semibold text-slate-700 dark:text-slate-200">${escapeHtml(validityStr)}</span></div>
              <div><span class="text-slate-400 font-semibold block">${escapeHtml(tr("sigVerifyKeyUsage", "Key Usage"))}</span><span class="font-semibold text-slate-700 dark:text-slate-200">${escapeHtml(keyUsageStr)}</span></div>
              <div><span class="text-slate-400 font-semibold block">${escapeHtml(tr("sigVerifySigningTime", "Signing Time"))}</span><span class="font-bold text-slate-800 dark:text-slate-100">${escapeHtml(signTimeStr)}</span></div>
              <div><span class="text-slate-400 font-semibold block">${escapeHtml(tr("sigVerifyReason", "Reason"))}</span><span class="font-semibold text-slate-700 dark:text-slate-200">${escapeHtml(sig.reason || "Not specified")}</span></div>
              <div><span class="text-slate-400 font-semibold block">${escapeHtml(tr("sigVerifyLocation", "Location"))}</span><span class="font-semibold text-slate-700 dark:text-slate-200">${escapeHtml(sig.location || "Not specified")}</span></div>
              <div class="sm:col-span-2"><span class="text-slate-400 font-semibold block">${escapeHtml(tr("sigVerifyPostSignStatus", "Document Integrity"))}</span><span class="font-bold text-slate-800 dark:text-slate-100">${escapeHtml(integrityStr)}</span></div>
            </div>

            <div class="rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700 p-3 space-y-1.5">
              <div class="text-[11px] font-extrabold text-slate-700 dark:text-slate-200">${escapeHtml(tr("sigVerifyChainTitle", "Certificate Chain & Trust"))}</div>
              ${chainHtml}
              <p class="text-[10.5px] text-slate-500 dark:text-slate-400 pt-1">
                ${escapeHtml(chainInfo && chainInfo.matchedTrustedRoot ? tr("sigVerifyRevocationOfflineNote", "Offline check only: online revocation (CRL/OCSP) was not queried.") : tr("sigVerifyRootUnknownNote", "Root CA is unknown or not in the bundled CCA India / PDF root list; revocation (CRL/OCSP) cannot be checked offline."))}
              </p>
            </div>

            <details class="rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700 p-3" open>
              <summary class="text-[11px] font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer select-none">${escapeHtml(tr("sigVerifyDiagTitle", "Verification Diagnostics"))}</summary>
              <div class="mt-2.5 space-y-1.5 sig-verify-diag-list">${diagHtml}</div>
            </details>
          `;
          cardsWrap.appendChild(card);

          reportLines.push(
            `Signature #${sig.index} [${sig.status}]:`,
            `  Signer Subject : ${cert ? cert.subjectFull : sig.signerName}`,
            `  Issuer         : ${cert ? cert.issuerFull : "N/A"}`,
            `  Serial         : ${cert ? cert.serialNumber : "N/A"}`,
            `  Validity       : ${validityStr}`,
            `  Key Usage      : ${keyUsageStr}`,
            `  Signing Time   : ${signTimeStr}`,
            `  Reason         : ${sig.reason || "Not specified"}`,
            `  Location       : ${sig.location || "Not specified"}`,
            `  Format / Alg   : ${sig.subFilter} · ${sig.signatureAlgorithm || sig.hashAlgorithm}`,
            `  ByteRange      : [${sig.byteRange.join(", ")}]`,
            `  Integrity      : ${integrityStr}`,
            `  Trusted Root   : ${chainInfo && chainInfo.matchedTrustedRoot ? chainInfo.matchedTrustedRoot.name : "Not matched / Unknown offline"}`,
            "  Diagnostics    :",
            ...(sig.diagnostics || []).map((d) => `    [${String(d.status).toUpperCase()}] ${d.detail}`),
            "----------------------------------------------------"
          );
        });
      }

      lastReportText = reportLines.join("\n");
      lastReportFileName = `${file.name.replace(/\.pdf$/i, "")}_Signature_Report.txt`;
      utils.showToast(
        report.signatureCount > 0 ? "Verification Complete" : tr("sigVerifyStatusNoSig", "No digital signature found"),
        report.signatureCount > 0 ? `${report.signatureCount} signature(s) checked offline.` : tr("sigVerifySubNoSig", "No digital signature found in PDF."),
        report.overallStatus === "intact_trusted" ? "success" : report.overallStatus === "invalid" || report.overallStatus === "modified" ? "error" : "info"
      );
    } catch (err) {
      console.error(err);
      utils.showToast("Verification Error", err && err.message ? err.message : "Could not verify this PDF file.", "error");
    } finally {
      utils.hideLoader();
    }
  });

  if (downloadReportBtn) {
    downloadReportBtn.addEventListener("click", () => {
      if (!lastReportText) return;
      const blob = new Blob([lastReportText], { type: "text/plain;charset=utf-8" });
      utils.downloadBlob(blob, lastReportFileName);
      utils.showToast("Report Downloaded", "Saved verification report (.TXT).");
    });
  }
}
function initPdfRepair() {
  const input = document.getElementById("pdfRepairInput");
  const fileNameEl = document.getElementById("pdfRepairFileName");
  const modeSelect = document.getElementById("pdfRepairMode");
  const actionBtn = document.getElementById("pdfRepairActionBtn");
  const logBox = document.getElementById("pdfRepairLogBox");
  const logTitle = document.getElementById("pdfRepairLogTitle");
  const logBody = document.getElementById("pdfRepairLogBody");
  if (!input || !actionBtn) return;
  let selectedFile = null;
  let rawBytes = null;
  input.addEventListener("change", async (e) => {
    var _a;
    const file = (_a = e.target.files) == null ? void 0 : _a[0];
    input.value = "";
    if (!file) return;
    selectedFile = file;
    rawBytes = new Uint8Array(await file.arrayBuffer());
    fileNameEl.textContent = `${file.name} (${utils.formatBytes(file.size)})`;
    actionBtn.disabled = false;
    logBox.classList.add("hidden");
  });
  function stripLeadingJunkBeforePdfHeader(bytes) {
    const maxScan = Math.min(bytes.length - 5, 4096);
    for (let i = 0; i <= maxScan; i++) {
      if (bytes[i] === 37 && bytes[i + 1] === 80 && bytes[i + 2] === 68 && bytes[i + 3] === 70 && bytes[i + 4] === 45) {
        return { cleaned: i > 0 ? bytes.subarray(i) : bytes, trimmedOffset: i };
      }
    }
    return { cleaned: bytes, trimmedOffset: 0 };
  }
  async function runDeepVisualRebuild(cleanedBytes, logs) {
    logs.push("• Launching Deep Visual Rescue (pdf.js page renderer)...");
    const loadingTask = window.pdfjsLib.getDocument({ data: cleanedBytes.slice(0) });
    const pdfJsDoc = await loadingTask.promise;
    const totalPages = pdfJsDoc.numPages;
    logs.push(`• Detected ${totalPages} renderable page(s). Rebuilding clean PDF...`);
    const freshDoc = await window.PDFLib.PDFDocument.create();
    let rescued = 0;
    for (let p = 1; p <= totalPages; p++) {
      try {
        const page = await pdfJsDoc.getPage(p);
        const origVp = page.getViewport({ scale: 1 });
        const renderVp = page.getViewport({ scale: 2 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(renderVp.width));
        canvas.height = Math.max(1, Math.round(renderVp.height));
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: renderVp }).promise;
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
        const imgBuf = await blob.arrayBuffer();
        const jpgImg = await freshDoc.embedJpg(imgBuf);
        const newPage = freshDoc.addPage([origVp.width, origVp.height]);
        newPage.drawImage(jpgImg, { x: 0, y: 0, width: origVp.width, height: origVp.height });
        rescued++;
      } catch (pageErr) {
        logs.push(`• Skipped unreadable page #${p}: ${pageErr.message || "damaged stream"}`);
      }
    }
    if (rescued === 0) throw new Error("No pages could be visually rescued from this file.");
    logs.push(`• Successfully rescued ${rescued}/${totalPages} page(s) into a brand-new PDF.`);
    return freshDoc;
  }
  actionBtn.addEventListener("click", async () => {
    if (!selectedFile || !rawBytes) return;
    const mode = modeSelect ? modeSelect.value : "auto";
    const logs = [];
    utils.showLoader("Analyzing & Repairing PDF...", "text-amber-600");
    try {
      const { cleaned, trimmedOffset } = stripLeadingJunkBeforePdfHeader(rawBytes);
      logs.push(`• Source file: ${selectedFile.name} (${utils.formatBytes(rawBytes.length)})`);
      if (trimmedOffset > 0) {
        logs.push(`• Fixed corrupted header: removed ${trimmedOffset} junk byte(s) before %PDF- signature.`);
      } else {
        logs.push("• PDF header verified.");
      }
      let repairedDoc = null;
      if (mode === "auto") {
        try {
          logs.push("• Stage 1: Rebuilding cross-reference (XRef) table & object tree...");
          const srcDoc = await window.PDFLib.PDFDocument.load(cleaned, {
            ignoreEncryption: true,
            throwOnInvalidObject: false
          });
          const count = srcDoc.getPageCount();
          if (count > 0) {
            const cleanDoc = await window.PDFLib.PDFDocument.create();
            const indices = Array.from({ length: count }, (_, idx) => idx);
            const copied = await cleanDoc.copyPages(srcDoc, indices);
            copied.forEach((pg) => cleanDoc.addPage(pg));
            logs.push(`• Stage 1 succeeded! Rebuilt clean structure with ${count} vector page(s).`);
            repairedDoc = cleanDoc;
          }
        } catch (stage1Err) {
          logs.push(`• Stage 1 structural load failed (${stage1Err.message || "broken XRef"}). Switching to Deep Rescue...`);
        }
      }
      if (!repairedDoc) {
        repairedDoc = await runDeepVisualRebuild(cleaned, logs);
      }
      logTitle.textContent = "Repair Successful — Clean PDF Ready";
      logBody.textContent = logs.join("\n");
      logBox.classList.remove("hidden");
      const base = selectedFile.name.replace(/\.pdf$/i, "");
      const res = await utils.savePdfWithMetadata(repairedDoc, `${base}_repaired.pdf`, `${base} (Repaired)`);
      if (res && res.saved) {
        utils.showToast("PDF Repaired!", `Saved "${res.filename}" cleanly.`);
      }
    } catch (err) {
      console.error(err);
      logs.push(`• Recovery halted: ${err.message || "Severely damaged or encrypted file."}`);
      logTitle.textContent = "Repair Diagnostics";
      logBody.textContent = logs.join("\n");
      logBox.classList.remove("hidden");
      utils.showToast("Repair Failed", "This PDF is too severely corrupted or password-locked.", "error");
    } finally {
      utils.hideLoader();
    }
  });
}
function initPdfEdit() {
  const input = document.getElementById("pdfEditInput");
  const fileNameEl = document.getElementById("pdfEditFileName");
  const prevBtn = document.getElementById("pdfEditPrevPage");
  const nextBtn = document.getElementById("pdfEditNextPage");
  const pageLabel = document.getElementById("pdfEditPageLabel");
  const saveBtn = document.getElementById("pdfEditSaveBtn");
  const controlsBar = document.getElementById("pdfEditControlsBar");
  const toolBtns = document.querySelectorAll(".pdf-edit-tool-btn");
  const imgInput = document.getElementById("pdfEditImgInput");
  const undoBtn = document.getElementById("pdfEditUndoBtn");
  const clearPageBtn = document.getElementById("pdfEditClearPageBtn");
  const textInput = document.getElementById("pdfEditTextValue");
  const fontSizeInput = document.getElementById("pdfEditFontSize");
  const colorInput = document.getElementById("pdfEditColor");
  const boldCheckbox = document.getElementById("pdfEditBold");
  const hintEl = document.getElementById("pdfEditHint");
  const emptyState = document.getElementById("pdfEditEmptyState");
  const canvasWrap = document.getElementById("pdfEditCanvasWrap");
  const baseCanvas = document.getElementById("pdfEditBaseCanvas");
  const overlayCanvas = document.getElementById("pdfEditOverlayCanvas");
  if (!input || !baseCanvas || !overlayCanvas) return;
  const baseCtx = baseCanvas.getContext("2d");
  const overCtx = overlayCanvas.getContext("2d");
  let sourceBytes = null;
  let sourceFileName = "Document";
  let pdfJsDoc = null;
  let currentPage = 1;
  let totalPages = 0;
  let activeTool = "text";
  let pendingImage = null;
  const pageEdits = /* @__PURE__ */ new Map();
  let isDragging = false;
  let dragStart = null;
  let dragCurrent = null;
  let activeStroke = null;
  const hints = {
    text: "Tap anywhere on the page to place your text",
    whiteout: "Drag a box over mistakes or old text to cover with crisp white",
    highlight: "Drag across any line to highlight smoothly",
    draw: "Draw freehand annotations or signatures directly on the page",
    image: "Drag a box on the page to insert & size your image"
  };
  function setTool(tool) {
    activeTool = tool;
    toolBtns.forEach((btn) => {
      const isMatch = btn.getAttribute("data-tool") === tool;
      btn.className = isMatch ? "pdf-edit-tool-btn px-3 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white shadow-sm min-h-[38px]" : "pdf-edit-tool-btn px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 min-h-[38px]";
    });
    if (hintEl) hintEl.textContent = hints[tool] || "";
  }
  toolBtns.forEach((btn) => {
    btn.addEventListener("click", () => setTool(btn.getAttribute("data-tool")));
  });
  if (imgInput) {
    imgInput.addEventListener("change", (e) => {
      var _a;
      const file = (_a = e.target.files) == null ? void 0 : _a[0];
      imgInput.value = "";
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          pendingImage = { img, dataUrl: reader.result };
          setTool("image");
          utils.showToast("Image Ready", "Drag a box on the PDF page to place your image.", "info");
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  function getEditsForPage(p) {
    if (!pageEdits.has(p)) pageEdits.set(p, []);
    return pageEdits.get(p);
  }
  function drawAnnotationsOnContext(ctx, width, height, items, draftItem = null) {
    ctx.clearRect(0, 0, width, height);
    const list = draftItem ? [...items, draftItem] : items;
    for (const item of list) {
      ctx.save();
      if (item.type === "whiteout") {
        const x = Math.min(item.x1, item.x2) * width;
        const y = Math.min(item.y1, item.y2) * height;
        const w = Math.abs(item.x2 - item.x1) * width;
        const h = Math.abs(item.y2 - item.y1) * height;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x, y, w, h);
        if (item === draftItem) {
          ctx.strokeStyle = "#6366f1";
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(x, y, w, h);
        }
      } else if (item.type === "highlight") {
        const x = Math.min(item.x1, item.x2) * width;
        const y = Math.min(item.y1, item.y2) * height;
        const w = Math.abs(item.x2 - item.x1) * width;
        const h = Math.abs(item.y2 - item.y1) * height;
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = item.color || "#facc15";
        ctx.fillRect(x, y, w, h);
      } else if (item.type === "text") {
        const pxSize = Math.max(8, (item.fontSizeRatio || 0.022) * height);
        ctx.font = `${item.bold ? "700" : "500"} ${pxSize}px system-ui, -apple-system, sans-serif`;
        ctx.fillStyle = item.color || "#1e293b";
        ctx.textBaseline = "middle";
        ctx.fillText(item.text, item.x * width, item.y * height);
      } else if (item.type === "draw" && item.points && item.points.length > 1) {
        ctx.strokeStyle = item.color || "#1e293b";
        ctx.lineWidth = Math.max(1.5, (item.strokeRatio || 4e-3) * width);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(item.points[0].x * width, item.points[0].y * height);
        for (let i = 1; i < item.points.length; i++) {
          ctx.lineTo(item.points[i].x * width, item.points[i].y * height);
        }
        ctx.stroke();
      } else if (item.type === "image" && item.img) {
        const x = Math.min(item.x1, item.x2) * width;
        const y = Math.min(item.y1, item.y2) * height;
        const w = Math.max(10, Math.abs(item.x2 - item.x1) * width);
        const h = Math.max(10, Math.abs(item.y2 - item.y1) * height);
        ctx.drawImage(item.img, x, y, w, h);
        if (item === draftItem) {
          ctx.strokeStyle = "#6366f1";
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(x, y, w, h);
        }
      }
      ctx.restore();
    }
  }
  function redrawOverlay(draft = null) {
    drawAnnotationsOnContext(overCtx, overlayCanvas.width, overlayCanvas.height, getEditsForPage(currentPage), draft);
  }
  async function renderPage(num) {
    if (!pdfJsDoc) return;
    currentPage = Math.max(1, Math.min(totalPages, num));
    const page = await pdfJsDoc.getPage(currentPage);
    const vp = page.getViewport({ scale: 1.5 });
    baseCanvas.width = Math.round(vp.width);
    baseCanvas.height = Math.round(vp.height);
    overlayCanvas.width = baseCanvas.width;
    overlayCanvas.height = baseCanvas.height;
    baseCtx.fillStyle = "#ffffff";
    baseCtx.fillRect(0, 0, baseCanvas.width, baseCanvas.height);
    await page.render({ canvasContext: baseCtx, viewport: vp }).promise;
    pageLabel.textContent = `${currentPage} / ${totalPages}`;
    prevBtn.disabled = currentPage <= 1;
    nextBtn.disabled = currentPage >= totalPages;
    redrawOverlay();
  }
  function getNormPointer(e) {
    const rect = overlayCanvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return { x, y };
  }
  overlayCanvas.addEventListener("pointerdown", (e) => {
    if (!pdfJsDoc) return;
    overlayCanvas.setPointerCapture(e.pointerId);
    const pt = getNormPointer(e);
    if (activeTool === "text") {
      const txt = ((textInput == null ? void 0 : textInput.value) || "").trim();
      if (!txt) {
        utils.showToast("Enter Text", "Type the text you want to add in the box above.", "info");
        return;
      }
      const fs = Math.max(8, Math.min(72, parseInt((fontSizeInput == null ? void 0 : fontSizeInput.value) || "16", 10) || 16));
      getEditsForPage(currentPage).push({
        type: "text",
        x: pt.x,
        y: pt.y,
        text: txt,
        fontSizeRatio: fs * 1.5 / Math.max(1, overlayCanvas.height),
        color: (colorInput == null ? void 0 : colorInput.value) || "#1e293b",
        bold: Boolean(boldCheckbox == null ? void 0 : boldCheckbox.checked)
      });
      redrawOverlay();
      return;
    }
    isDragging = true;
    dragStart = pt;
    dragCurrent = pt;
    if (activeTool === "draw") {
      const sz = Math.max(2, Math.min(24, (parseInt((fontSizeInput == null ? void 0 : fontSizeInput.value) || "16", 10) || 16) / 4));
      activeStroke = {
        type: "draw",
        color: (colorInput == null ? void 0 : colorInput.value) || "#1e293b",
        strokeRatio: sz / Math.max(1, overlayCanvas.width),
        points: [pt]
      };
    }
  });
  overlayCanvas.addEventListener("pointermove", (e) => {
    if (!isDragging || !pdfJsDoc) return;
    const pt = getNormPointer(e);
    dragCurrent = pt;
    if (activeTool === "draw" && activeStroke) {
      activeStroke.points.push(pt);
      redrawOverlay(activeStroke);
    } else if (activeTool === "whiteout") {
      redrawOverlay({ type: "whiteout", x1: dragStart.x, y1: dragStart.y, x2: pt.x, y2: pt.y });
    } else if (activeTool === "highlight") {
      const hiColor = ((colorInput == null ? void 0 : colorInput.value) || "#1e293b") === "#1e293b" ? "#facc15" : colorInput.value;
      redrawOverlay({ type: "highlight", x1: dragStart.x, y1: dragStart.y, x2: pt.x, y2: pt.y, color: hiColor });
    } else if (activeTool === "image" && pendingImage) {
      redrawOverlay({ type: "image", img: pendingImage.img, x1: dragStart.x, y1: dragStart.y, x2: pt.x, y2: pt.y });
    }
  });
  function finishDrag() {
    if (!isDragging) return;
    isDragging = false;
    const edits = getEditsForPage(currentPage);
    if (activeTool === "draw" && activeStroke && activeStroke.points.length > 1) {
      edits.push(activeStroke);
    } else if (activeTool === "whiteout" && dragStart && dragCurrent) {
      if (Math.abs(dragCurrent.x - dragStart.x) > 5e-3 || Math.abs(dragCurrent.y - dragStart.y) > 5e-3) {
        edits.push({ type: "whiteout", x1: dragStart.x, y1: dragStart.y, x2: dragCurrent.x, y2: dragCurrent.y });
      }
    } else if (activeTool === "highlight" && dragStart && dragCurrent) {
      if (Math.abs(dragCurrent.x - dragStart.x) > 5e-3 || Math.abs(dragCurrent.y - dragStart.y) > 5e-3) {
        const hiColor = ((colorInput == null ? void 0 : colorInput.value) || "#1e293b") === "#1e293b" ? "#facc15" : colorInput.value;
        edits.push({ type: "highlight", x1: dragStart.x, y1: dragStart.y, x2: dragCurrent.x, y2: dragCurrent.y, color: hiColor });
      }
    } else if (activeTool === "image" && pendingImage && dragStart && dragCurrent) {
      let x2 = dragCurrent.x;
      let y2 = dragCurrent.y;
      if (Math.abs(x2 - dragStart.x) < 0.02 && Math.abs(y2 - dragStart.y) < 0.02) {
        const wNorm = 0.28;
        const aspect = pendingImage.img.naturalHeight / Math.max(1, pendingImage.img.naturalWidth) * (overlayCanvas.width / Math.max(1, overlayCanvas.height));
        x2 = Math.min(1, dragStart.x + wNorm);
        y2 = Math.min(1, dragStart.y + wNorm * aspect);
      }
      edits.push({ type: "image", img: pendingImage.img, x1: dragStart.x, y1: dragStart.y, x2, y2 });
      setTool("text");
    }
    activeStroke = null;
    dragStart = null;
    dragCurrent = null;
    redrawOverlay();
  }
  overlayCanvas.addEventListener("pointerup", finishDrag);
  overlayCanvas.addEventListener("pointercancel", finishDrag);
  if (undoBtn) {
    undoBtn.addEventListener("click", () => {
      const edits = getEditsForPage(currentPage);
      if (edits.length > 0) {
        edits.pop();
        redrawOverlay();
      }
    });
  }
  if (clearPageBtn) {
    clearPageBtn.addEventListener("click", () => {
      pageEdits.set(currentPage, []);
      redrawOverlay();
    });
  }
  if (prevBtn) prevBtn.addEventListener("click", () => renderPage(currentPage - 1));
  if (nextBtn) nextBtn.addEventListener("click", () => renderPage(currentPage + 1));
  input.addEventListener("change", async (e) => {
    var _a;
    const file = (_a = e.target.files) == null ? void 0 : _a[0];
    input.value = "";
    if (!file) return;
    utils.showLoader("Opening PDF in Visual Editor...", "text-indigo-600");
    try {
      const buf = await file.arrayBuffer();
      sourceBytes = new Uint8Array(buf);
      sourceFileName = file.name.replace(/\.pdf$/i, "");
      pageEdits.clear();
      pdfJsDoc = await window.pdfjsLib.getDocument({ data: sourceBytes.slice(0) }).promise;
      totalPages = pdfJsDoc.numPages;
      fileNameEl.textContent = file.name;
      emptyState.classList.add("hidden");
      canvasWrap.classList.remove("hidden");
      controlsBar.classList.remove("hidden");
      saveBtn.disabled = false;
      await renderPage(1);
      utils.showToast("Editor Ready", `Loaded ${totalPages} page(s). Tap or drag on the page to edit.`);
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Could not open PDF for editing.", "error");
    } finally {
      utils.hideLoader();
    }
  });
  saveBtn.addEventListener("click", async () => {
    if (!sourceBytes) return;
    utils.showLoader("Applying Edits to PDF...", "text-indigo-600");
    try {
      const pdfDoc = await window.PDFLib.PDFDocument.load(sourceBytes, { ignoreEncryption: true });
      const pages = pdfDoc.getPages();
      for (const [pageNum, edits] of pageEdits.entries()) {
        if (!edits || edits.length === 0) continue;
        const pdfPage = pages[pageNum - 1];
        if (!pdfPage) continue;
        const { width, height } = pdfPage.getSize();
        const exportScale = 2.5;
        const off = document.createElement("canvas");
        off.width = Math.max(1, Math.round(width * exportScale));
        off.height = Math.max(1, Math.round(height * exportScale));
        const offCtx = off.getContext("2d");
        drawAnnotationsOnContext(offCtx, off.width, off.height, edits);
        const pngBlob = await new Promise((resolve) => off.toBlob(resolve, "image/png"));
        const pngBytes = await pngBlob.arrayBuffer();
        const pngImg = await pdfDoc.embedPng(pngBytes);
        pdfPage.drawImage(pngImg, { x: 0, y: 0, width, height });
      }
      const res = await utils.savePdfWithMetadata(pdfDoc, `${sourceFileName}_edited.pdf`, `${sourceFileName} (Edited)`);
      if (res && res.saved) {
        utils.showToast("PDF Saved!", `Saved "${res.filename}" with all your edits.`);
      }
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Could not save edited PDF.", "error");
    } finally {
      utils.hideLoader();
    }
  });
}
function initPassportMaker() {
  const input = document.getElementById("passportPhotoInput");
  const presetSelect = document.getElementById("passportSizePreset");
  const bgColorSelect = document.getElementById("passportBgColor");
  const bgCustomInput = document.getElementById("passportBgCustomColor");
  const bgPresetBtns = document.querySelectorAll("[data-passport-bg-preset]");
  const featherWrap = document.getElementById("passportFeatherWrap");
  const featherSlider = document.getElementById("passportFeather");
  const featherVal = document.getElementById("passportFeatherVal");
  const openBrushBtn = document.getElementById("passportOpenBrushBtn");
  const statusBanner = document.getElementById("passportStatusBanner");
  const statusTitle = document.getElementById("passportStatusTitle");
  const statusHint = document.getElementById("passportStatusHint");
  const brushPanel = document.getElementById("passportBrushPanel");
  const brushCanvas = document.getElementById("passportBrushCanvas");
  const brushEraseBtn = document.getElementById("passportBrushEraseBtn");
  const brushRestoreBtn = document.getElementById("passportBrushRestoreBtn");
  const brushSizeSlider = document.getElementById("passportBrushSize");
  const brushSizeVal = document.getElementById("passportBrushSizeVal");
  const brushUndoBtn = document.getElementById("passportBrushUndoBtn");
  const brushResetBtn = document.getElementById("passportBrushResetBtn");
  const brushDoneBtn = document.getElementById("passportBrushDoneBtn");
  const zoomSlider = document.getElementById("passportZoom");
  const zoomVal = document.getElementById("passportZoomVal");
  const offsetYSlider = document.getElementById("passportOffsetY");
  const offsetYVal = document.getElementById("passportOffsetYVal");
  const offsetXSlider = document.getElementById("passportOffsetX");
  const offsetXVal = document.getElementById("passportOffsetXVal");
  const borderCheckbox = document.getElementById("passportAddBorder");
  const targetKbInput = document.getElementById("passportTargetKb");
  const sheetLayoutSelect = document.getElementById("passportSheetLayout");
  const dlSingleBtn = document.getElementById("passportDownloadSingleBtn");
  const dlSheetPdfBtn = document.getElementById("passportDownloadSheetPdfBtn");
  const dlSheetJpgBtn = document.getElementById("passportDownloadSheetJpgBtn");
  const dimsMeta = document.getElementById("passportDimensionsMeta");
  const singleCanvas = document.getElementById("passportSingleCanvas");
  const beforeCanvas = document.getElementById("passportBeforeCanvas");
  const compareLine = document.getElementById("passportCompareLine");
  const beforeBadge = document.getElementById("passportBeforeBadge");
  const afterBadge = document.getElementById("passportAfterBadge");
  const compareWrap = document.getElementById("passportCompareWrap");
  const compareSlider = document.getElementById("passportCompareSlider");
  const sheetCanvas = document.getElementById("passportSheetCanvas");
  if (!input || !singleCanvas || !sheetCanvas) return;

  const PRESETS = {
    india: { name: "India_Passport_35x45mm", wMm: 35, hMm: 45, pxW: 413, pxH: 531 },
    pan: { name: "PAN_Card_25x35mm", wMm: 25, hMm: 35, pxW: 295, pxH: 413 },
    us: { name: "US_Visa_OCI_51x51mm", wMm: 51, hMm: 51, pxW: 600, pxH: 600 },
    stamp: { name: "Stamp_Size_20x25mm", wMm: 20, hMm: 25, pxW: 236, pxH: 295 }
  };
  const SHEET_LAYOUTS = {
    a4_4: { pageMmW: 210, pageMmH: 297, cols: 2, rows: 2, count: 4, label: "A4_4_Photos" },
    a4_6: { pageMmW: 210, pageMmH: 297, cols: 3, rows: 2, count: 6, label: "A4_6_Photos" },
    a4_8: { pageMmW: 210, pageMmH: 297, cols: 4, rows: 2, count: 8, label: "A4_8_Photos" },
    a4_12: { pageMmW: 210, pageMmH: 297, cols: 4, rows: 3, count: 12, label: "A4_12_Photos" },
    a4_24: { pageMmW: 210, pageMmH: 297, cols: 4, rows: 6, count: 24, label: "A4_24_Photos" },
    a4_30: { pageMmW: 210, pageMmH: 297, cols: 5, rows: 6, count: 30, label: "A4_30_Photos" },
    "4x6_6": { pageMmW: 152.4, pageMmH: 101.6, cols: 3, rows: 2, count: 6, label: "4x6_6_Photos" },
    "4x6_8": { pageMmW: 152.4, pageMmH: 101.6, cols: 4, rows: 2, count: 8, label: "4x6_8_Photos" }
  };

  let sourceImg = null;
  let sourceObjectUrl = "";
  let currentPhotoGen = 0;
  let segData = null; // { ok, reason, workCanvas, maskCanvas, autoMaskCopy, workW, workH }
  let segPromise = null;
  let renderSeq = 0;
  let activeRenderPromise = Promise.resolve();
  let hasManualMaskEdits = false;
  let maskUndoStack = [];
  let brushMode = "erase";
  let brushOpen = false;
  let isPainting = false;
  let lastBrushPt = null;
  let processedBgCanvas = null;
  let lastBgKey = "";
  let lastBgFailedUniform = false;

  function tp(key, fallback) {
    return window.OneoraI18n && typeof window.OneoraI18n.t === "function"
      ? window.OneoraI18n.t(key, fallback)
      : fallback;
  }

  function getResolvedBgOption() {
    const raw = (bgColorSelect && bgColorSelect.value) || "original";
    if (raw === "original") return { mode: "original", hex: "#ffffff" };
    if (raw === "custom") {
      return { mode: "custom", hex: (bgCustomInput && bgCustomInput.value) || "#cbe4ff" };
    }
    return { mode: raw, hex: raw };
  }

  function syncBgPresetPills() {
    const raw = (bgColorSelect && bgColorSelect.value) || "original";
    bgPresetBtns.forEach((btn) => {
      const val = btn.getAttribute("data-passport-bg-preset");
      const active = val === raw;
      btn.classList.toggle("ring-2", active);
      btn.classList.toggle("ring-sky-500", active);
      btn.classList.toggle("border-sky-500", active);
    });
  }

  function showWarning(titleText, hintText) {
    if (!statusBanner || !statusTitle || !statusHint) return;
    statusTitle.textContent = titleText || "";
    statusHint.textContent = hintText || "";
    statusBanner.classList.remove("hidden");
  }

  function hideWarning() {
    if (statusBanner) statusBanner.classList.add("hidden");
  }

  function cloneCanvas(src) {
    const c = document.createElement("canvas");
    c.width = src.width;
    c.height = src.height;
    c.getContext("2d", { willReadFrequently: true }).drawImage(src, 0, 0);
    return c;
  }

  function pushUndoSnapshot() {
    if (!segData || !segData.maskCanvas) return;
    const ctx = segData.maskCanvas.getContext("2d", { willReadFrequently: true });
    maskUndoStack.push(ctx.getImageData(0, 0, segData.maskCanvas.width, segData.maskCanvas.height));
    if (maskUndoStack.length > 12) maskUndoStack.shift();
  }

  function syncBrushButtons() {
    if (brushEraseBtn) {
      const isE = brushMode === "erase";
      brushEraseBtn.className = isE
        ? "px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold min-h-[36px] shadow-sm"
        : "px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold min-h-[36px]";
    }
    if (brushRestoreBtn) {
      const isR = brushMode === "restore";
      brushRestoreBtn.className = isR
        ? "px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold min-h-[36px] shadow-sm"
        : "px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold min-h-[36px]";
    }
    if (brushSizeVal && brushSizeSlider) {
      brushSizeVal.textContent = String(brushSizeSlider.value || 24);
    }
  }

  function renderBrushPreview() {
    if (!brushOpen || !brushCanvas || !segData || !segData.workCanvas || !segData.maskCanvas) return;
    const w = segData.workW;
    const h = segData.workH;
    if (brushCanvas.width !== w || brushCanvas.height !== h) {
      brushCanvas.width = w;
      brushCanvas.height = h;
    }
    const ctx = brushCanvas.getContext("2d");
    const { hex } = getResolvedBgOption();

    // Subtle checkerboard tint blended with target BG makes brushed regions clear even on white walls
    ctx.fillStyle = hex || "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(100, 116, 139, 0.14)";
    const cell = Math.max(10, Math.round(w / 28));
    for (let y = 0; y < h; y += cell) {
      for (let x = ((y / cell) % 2) * cell; x < w; x += cell * 2) {
        ctx.fillRect(x, y, cell, cell);
      }
    }

    const fg = document.createElement("canvas");
    fg.width = w;
    fg.height = h;
    const fgCtx = fg.getContext("2d");
    fgCtx.drawImage(segData.workCanvas, 0, 0, w, h);
    fgCtx.globalCompositeOperation = "destination-in";
    fgCtx.drawImage(segData.maskCanvas, 0, 0, w, h);
    ctx.drawImage(fg, 0, 0, w, h);
  }

  function setBrushOpen(open) {
    brushOpen = Boolean(open && sourceImg && segData && segData.maskCanvas);
    if (brushPanel) brushPanel.classList.toggle("hidden", !brushOpen);
    if (brushOpen) {
      syncBrushButtons();
      renderBrushPreview();
    }
  }

  function updateCompareOverlay(hasComparison) {
    const pct = parseInt((compareSlider && compareSlider.value) || "50", 10);
    if (beforeCanvas) {
      beforeCanvas.classList.toggle("hidden", !hasComparison);
      beforeCanvas.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
    }
    if (compareLine) {
      compareLine.classList.toggle("hidden", !hasComparison);
      compareLine.style.left = `${pct}%`;
    }
    if (beforeBadge) beforeBadge.classList.toggle("hidden", !hasComparison);
    if (afterBadge) afterBadge.classList.toggle("hidden", !hasComparison);
    if (compareWrap) compareWrap.classList.toggle("hidden", !hasComparison);
  }

  function drawCroppedToCanvas(targetCanvas, drawSource, bgFill, preset, zoom, offX, offY, addBorder) {
    targetCanvas.width = preset.pxW;
    targetCanvas.height = preset.pxH;
    const ctx = targetCanvas.getContext("2d");
    ctx.fillStyle = bgFill;
    ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);

    if (drawSource) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      const srcW = drawSource.width || drawSource.naturalWidth;
      const srcH = drawSource.height || drawSource.naturalHeight;
      const baseScale = Math.max(targetCanvas.width / srcW, targetCanvas.height / srcH);
      const finalScale = baseScale * zoom;
      const drawW = srcW * finalScale;
      const drawH = srcH * finalScale;
      const dx = (targetCanvas.width - drawW) / 2 + (offX / 100) * targetCanvas.width;
      const dy = (targetCanvas.height - drawH) / 2 + (offY / 100) * targetCanvas.height;
      ctx.drawImage(drawSource, dx, dy, drawW, drawH);
    } else {
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(targetCanvas.width / 2, targetCanvas.height * 0.36, targetCanvas.width * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(targetCanvas.width / 2, targetCanvas.height * 0.84, targetCanvas.width * 0.36, targetCanvas.height * 0.26, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#64748b";
      ctx.font = "bold 24px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Upload Photo", targetCanvas.width / 2, targetCanvas.height * 0.94);
    }

    if (addBorder) {
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = Math.max(2, Math.round(targetCanvas.width * 0.008));
      ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, targetCanvas.width - ctx.lineWidth, targetCanvas.height - ctx.lineWidth);
    }
  }

  async function ensureSegmentationForCurrentPhoto() {
    if (!sourceImg || !window.OneoraPassportSeg) return null;
    if (segData) return segData;
    if (segPromise) return segPromise;

    const myGen = currentPhotoGen;
    utils.showLoader(tp("passportSegmenting", "Detecting person & hair edges offline…"), "text-sky-600");
    segPromise = (async () => {
      try {
        const res = await window.OneoraPassportSeg.segmentPortrait(sourceImg);
        if (myGen !== currentPhotoGen) return null;
        segData = {
          ok: res.ok,
          reason: res.reason,
          fgRatio: res.fgRatio,
          faceDetected: res.faceDetected,
          workCanvas: res.workCanvas,
          maskCanvas: res.maskCanvas,
          autoMaskCopy: cloneCanvas(res.maskCanvas),
          workW: res.workW,
          workH: res.workH
        };
        maskUndoStack = [];
        hasManualMaskEdits = false;
        if (!res.ok) {
          showWarning(
            tp("passportDetectFail", "Could not detect the person automatically"),
            tp("passportDetectFailHint", "Use the Erase / Restore brush below to touch up the background manually.")
          );
          utils.showToast(
            tp("passportDetectFail", "Could not detect the person automatically"),
            tp("passportDetectFailHint", "Use the Erase / Restore brush below to touch up the background manually."),
            "warning"
          );
          setBrushOpen(true);
        } else {
          hideWarning();
        }
        return segData;
      } catch (err) {
        console.error("Passport segmentation error:", err);
        if (myGen !== currentPhotoGen) return null;
        const natW = sourceImg.naturalWidth || sourceImg.width;
        const natH = sourceImg.naturalHeight || sourceImg.height;
        const scale = Math.min(1, 1024 / Math.max(natW, natH));
        const workW = Math.max(1, Math.round(natW * scale));
        const workH = Math.max(1, Math.round(natH * scale));
        const wc = document.createElement("canvas");
        wc.width = workW;
        wc.height = workH;
        wc.getContext("2d").drawImage(sourceImg, 0, 0, workW, workH);
        const mc = window.OneoraPassportSeg.createOpaqueMaskCanvas(workW, workH);
        segData = {
          ok: false,
          reason: "error",
          fgRatio: 0,
          faceDetected: false,
          workCanvas: wc,
          maskCanvas: mc,
          autoMaskCopy: cloneCanvas(mc),
          workW,
          workH
        };
        showWarning(
          tp("passportDetectFail", "Could not detect the person automatically"),
          tp("passportDetectFailHint", "Use the Erase / Restore brush below to touch up the background manually.")
        );
        setBrushOpen(true);
        return segData;
      } finally {
        if (myGen === currentPhotoGen) segPromise = null;
        utils.hideLoader();
      }
    })();
    return segPromise;
  }

  function recomputeBgCanvasSync(bgHex, featherPx, forceRebuild) {
    if (!sourceImg || !segData || !window.OneoraPassportSeg) return null;
    if (!segData.ok && !hasManualMaskEdits) {
      lastBgFailedUniform = false;
      return null;
    }
    const key = `${bgHex}_${featherPx.toFixed(1)}_${hasManualMaskEdits ? "manual" : "auto"}_${currentPhotoGen}`;
    if (!forceRebuild && key === lastBgKey && processedBgCanvas) {
      return processedBgCanvas;
    }
    const comp = window.OneoraPassportSeg.compositeFullResolution(
      sourceImg,
      segData.maskCanvas,
      bgHex,
      { featherPx }
    );
    lastBgKey = key;
    if (!comp.ok && comp.rejectedUniform) {
      processedBgCanvas = null;
      lastBgFailedUniform = true;
      showWarning(
        tp("passportUniformReject", "Background change produced a mostly solid image, so your original photo was kept."),
        tp("passportDetectFailHint", "Use the Erase / Restore brush below to touch up the background manually.")
      );
      utils.showToast(
        tp("passportBgLabel", "Background"),
        tp("passportUniformReject", "Background change produced a mostly solid image, so your original photo was kept."),
        "warning"
      );
      return null;
    }
    lastBgFailedUniform = false;
    processedBgCanvas = comp.canvas;
    if (segData.ok) hideWarning();
    return processedBgCanvas;
  }

  function renderStudio(forceComposite = false) {
    const mySeq = ++renderSeq;
    const p = (async () => {
      const preset = PRESETS[(presetSelect && presetSelect.value) || "india"] || PRESETS.india;
      const layout = SHEET_LAYOUTS[(sheetLayoutSelect && sheetLayoutSelect.value) || "a4_12"] || SHEET_LAYOUTS.a4_12;
      const { mode: bgMode, hex: bgHex } = getResolvedBgOption();
      const featherPx = Math.max(1, Math.min(2, parseFloat((featherSlider && featherSlider.value) || "1.5") || 1.5));
      const zoom = (parseInt((zoomSlider && zoomSlider.value) || "100", 10) || 100) / 100;
      const offX = parseInt((offsetXSlider && offsetXSlider.value) || "0", 10) || 0;
      const offY = parseInt((offsetYSlider && offsetYSlider.value) || "0", 10) || 0;
      const addBorder = Boolean(borderCheckbox && borderCheckbox.checked);

      syncBgPresetPills();
      if (featherWrap) featherWrap.classList.toggle("hidden", bgMode === "original");
      if (featherVal) featherVal.textContent = `${featherPx.toFixed(1)} px`;
      if (openBrushBtn) openBrushBtn.disabled = !sourceImg || bgMode === "original";
      if (zoomVal) zoomVal.textContent = `${Math.round(zoom * 100)}%`;
      if (offsetXVal) offsetXVal.textContent = String(offX);
      if (offsetYVal) offsetYVal.textContent = String(offY);
      if (dimsMeta) dimsMeta.textContent = `${preset.wMm} × ${preset.hMm} mm · ${preset.pxW} × ${preset.pxH} px (300 DPI)`;

      if (bgMode === "original") {
        hideWarning();
        setBrushOpen(false);
      }

      let drawSource = sourceImg;
      let showingReplaced = false;

      if (sourceImg && bgMode !== "original") {
        await ensureSegmentationForCurrentPhoto();
        if (mySeq !== renderSeq) return;
        const composited = recomputeBgCanvasSync(bgHex, featherPx, forceComposite);
        if (composited) {
          drawSource = composited;
          showingReplaced = true;
        } else {
          drawSource = sourceImg;
          showingReplaced = false;
        }
      }

      if (mySeq !== renderSeq) return;
      drawCroppedToCanvas(
        singleCanvas,
        drawSource,
        bgMode === "original" ? "#ffffff" : bgHex,
        preset,
        zoom,
        offX,
        offY,
        addBorder
      );

      if (sourceImg && showingReplaced && beforeCanvas) {
        drawCroppedToCanvas(beforeCanvas, sourceImg, "#ffffff", preset, zoom, offX, offY, addBorder);
        updateCompareOverlay(true);
      } else {
        updateCompareOverlay(false);
      }

      if (brushOpen) renderBrushPreview();
      renderSheetToCanvas(sheetCanvas, layout, preset, 3.2);
    })();
    activeRenderPromise = p;
    return p;
  }

  function renderSheetToCanvas(targetCanvas, layout, preset, pxPerMm) {
    const sheetW = Math.round(layout.pageMmW * pxPerMm);
    const sheetH = Math.round(layout.pageMmH * pxPerMm);
    targetCanvas.width = sheetW;
    targetCanvas.height = sheetH;
    const ctx = targetCanvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, sheetW, sheetH);
    const gapMm = 4.5;
    const marginMm = 8;
    const maxCellW = (layout.pageMmW - marginMm * 2 - gapMm * (layout.cols - 1)) / layout.cols;
    const maxCellH = (layout.pageMmH - marginMm * 2 - gapMm * (layout.rows - 1)) / layout.rows;
    const fitScale = Math.min(1, maxCellW / preset.wMm, maxCellH / preset.hMm);
    const drawMmW = preset.wMm * fitScale;
    const drawMmH = preset.hMm * fitScale;
    const totalGridW = layout.cols * drawMmW + (layout.cols - 1) * gapMm;
    const startMmX = (layout.pageMmW - totalGridW) / 2;
    const startMmY = marginMm;
    let drawn = 0;
    for (let r = 0; r < layout.rows; r++) {
      for (let c = 0; c < layout.cols; c++) {
        if (drawn >= layout.count) break;
        const x = (startMmX + c * (drawMmW + gapMm)) * pxPerMm;
        const y = (startMmY + r * (drawMmH + gapMm)) * pxPerMm;
        const w = drawMmW * pxPerMm;
        const h = drawMmH * pxPerMm;
        ctx.drawImage(singleCanvas, x, y, w, h);
        ctx.save();
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = Math.max(1, pxPerMm * 0.2);
        ctx.setLineDash([Math.max(2, pxPerMm * 1.2), Math.max(2, pxPerMm * 1.2)]);
        ctx.strokeRect(x - pxPerMm * 0.4, y - pxPerMm * 0.4, w + pxPerMm * 0.8, h + pxPerMm * 0.8);
        ctx.restore();
        drawn++;
      }
    }
  }

  function paintBrushAtEvent(e) {
    if (!brushCanvas || !segData || !segData.maskCanvas || !window.OneoraPassportSeg) return;
    const rect = brushCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((e.clientX - rect.left) / rect.width) * segData.maskCanvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * segData.maskCanvas.height;
    const baseR = parseInt((brushSizeSlider && brushSizeSlider.value) || "24", 10) || 24;
    const scaledR = Math.max(4, baseR * (segData.maskCanvas.width / Math.max(220, rect.width)));

    if (lastBrushPt) {
      const dx = x - lastBrushPt.x;
      const dy = y - lastBrushPt.y;
      const dist = Math.hypot(dx, dy);
      const step = Math.max(2, scaledR * 0.35);
      const steps = Math.max(1, Math.ceil(dist / step));
      for (let s = 1; s <= steps; s++) {
        const ix = lastBrushPt.x + (dx * s) / steps;
        const iy = lastBrushPt.y + (dy * s) / steps;
        window.OneoraPassportSeg.applyBrushStroke(segData.maskCanvas, ix, iy, scaledR, brushMode);
      }
    } else {
      window.OneoraPassportSeg.applyBrushStroke(segData.maskCanvas, x, y, scaledR, brushMode);
    }
    lastBrushPt = { x, y };
    hasManualMaskEdits = true;
    renderBrushPreview();
  }

  if (brushCanvas) {
    brushCanvas.addEventListener("pointerdown", (e) => {
      if (!brushOpen || !segData) return;
      e.preventDefault();
      try { brushCanvas.setPointerCapture(e.pointerId); } catch (err) {}
      pushUndoSnapshot();
      isPainting = true;
      lastBrushPt = null;
      paintBrushAtEvent(e);
    });
    brushCanvas.addEventListener("pointermove", (e) => {
      if (!isPainting) return;
      e.preventDefault();
      paintBrushAtEvent(e);
    });
    const finishStroke = () => {
      if (!isPainting) return;
      isPainting = false;
      lastBrushPt = null;
      renderStudio(true);
    };
    brushCanvas.addEventListener("pointerup", finishStroke);
    brushCanvas.addEventListener("pointercancel", finishStroke);
  }

  if (openBrushBtn) {
    openBrushBtn.addEventListener("click", async () => {
      if (!sourceImg) return;
      if (bgColorSelect && bgColorSelect.value === "original") {
        bgColorSelect.value = "#ffffff";
      }
      await ensureSegmentationForCurrentPhoto();
      setBrushOpen(!brushOpen);
    });
  }
  if (brushDoneBtn) brushDoneBtn.addEventListener("click", () => {
    setBrushOpen(false);
    renderStudio(true);
  });
  if (brushEraseBtn) brushEraseBtn.addEventListener("click", () => {
    brushMode = "erase";
    syncBrushButtons();
  });
  if (brushRestoreBtn) brushRestoreBtn.addEventListener("click", () => {
    brushMode = "restore";
    syncBrushButtons();
  });
  if (brushSizeSlider) brushSizeSlider.addEventListener("input", syncBrushButtons);
  if (brushUndoBtn) brushUndoBtn.addEventListener("click", () => {
    if (!segData || !segData.maskCanvas || !maskUndoStack.length) return;
    const prev = maskUndoStack.pop();
    segData.maskCanvas.getContext("2d", { willReadFrequently: true }).putImageData(prev, 0, 0);
    hasManualMaskEdits = true;
    renderBrushPreview();
    renderStudio(true);
  });
  if (brushResetBtn) brushResetBtn.addEventListener("click", () => {
    if (!segData || !segData.autoMaskCopy) return;
    pushUndoSnapshot();
    segData.maskCanvas = cloneCanvas(segData.autoMaskCopy);
    hasManualMaskEdits = false;
    renderBrushPreview();
    renderStudio(true);
  });

  if (compareSlider) {
    compareSlider.addEventListener("input", () => {
      const pct = parseInt(compareSlider.value || "50", 10);
      if (beforeCanvas) beforeCanvas.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
      if (compareLine) compareLine.style.left = `${pct}%`;
    });
  }

  bgPresetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = btn.getAttribute("data-passport-bg-preset");
      if (bgColorSelect && val) {
        bgColorSelect.value = val;
        renderStudio(false);
      }
    });
  });

  if (bgCustomInput) {
    bgCustomInput.addEventListener("input", () => {
      if (bgColorSelect) bgColorSelect.value = "custom";
      renderStudio(true);
    });
    bgCustomInput.addEventListener("change", () => {
      if (bgColorSelect) bgColorSelect.value = "custom";
      renderStudio(true);
    });
  }

  input.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    input.value = "";
    if (!file) return;
    if (sourceObjectUrl) {
      try { URL.revokeObjectURL(sourceObjectUrl); } catch (err) {}
    }
    const url = URL.createObjectURL(file);
    sourceObjectUrl = url;
    const img = new Image();
    img.onload = () => {
      currentPhotoGen++;
      sourceImg = img;
      segData = null;
      hasManualMaskEdits = false;
      maskUndoStack = [];
      processedBgCanvas = null;
      lastBgKey = "";
      lastBgFailedUniform = false;
      hideWarning();
      setBrushOpen(false);
      dlSingleBtn.disabled = false;
      dlSheetPdfBtn.disabled = false;
      dlSheetJpgBtn.disabled = false;
      if (openBrushBtn) openBrushBtn.disabled = getResolvedBgOption().mode === "original";
      renderStudio(false);
      utils.showToast("Portrait Loaded", "Adjust Zoom, Position, or Background Color live.");
    };
    img.src = url;
  });

  [presetSelect, bgColorSelect, featherSlider, zoomSlider, offsetXSlider, offsetYSlider, borderCheckbox, sheetLayoutSelect].forEach((el) => {
    if (!el) return;
    el.addEventListener("input", () => renderStudio(false));
    el.addEventListener("change", () => renderStudio(false));
  });

  dlSingleBtn.addEventListener("click", async () => {
    if (!sourceImg) return;
    await activeRenderPromise;
    const preset = PRESETS[(presetSelect && presetSelect.value) || "india"] || PRESETS.india;
    const targetKb = parseInt((targetKbInput && targetKbInput.value) || "0", 10) || 0;
    utils.showLoader(targetKb > 0 ? `Exporting ${targetKb} KB Passport Photo...` : "Exporting HD Passport Photo...", "text-sky-600");
    try {
      let blob;
      if (targetKb > 0) {
        const tmpImg = new Image();
        tmpImg.src = singleCanvas.toDataURL("image/png");
        await new Promise((resolve) => { tmpImg.onload = resolve; });
        blob = await reduceCanvasToExactKb(tmpImg, targetKb);
      } else {
        blob = await new Promise((resolve) => singleCanvas.toBlob(resolve, "image/jpeg", 0.96));
      }
      const name = `${preset.name}${targetKb > 0 ? "_" + targetKb + "kb" : "_HD"}.jpg`;
      utils.downloadBlob(blob, name);
      utils.showToast("Single Photo Saved!", `Downloaded ${name} (${utils.formatBytes(blob.size)}).`);
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Could not export single passport photo.", "error");
    } finally {
      utils.hideLoader();
    }
  });

  dlSheetPdfBtn.addEventListener("click", async () => {
    if (!sourceImg) return;
    await activeRenderPromise;
    const preset = PRESETS[(presetSelect && presetSelect.value) || "india"] || PRESETS.india;
    const layout = SHEET_LAYOUTS[(sheetLayoutSelect && sheetLayoutSelect.value) || "a4_12"] || SHEET_LAYOUTS.a4_12;
    utils.showLoader("Generating Print-Ready PDF Sheet...", "text-sky-600");
    try {
      const MM_TO_PT = 72 / 25.4;
      const pdfDoc = await window.PDFLib.PDFDocument.create();
      const pageW = layout.pageMmW * MM_TO_PT;
      const pageH = layout.pageMmH * MM_TO_PT;
      const page = pdfDoc.addPage([pageW, pageH]);
      const jpgBlob = await new Promise((resolve) => singleCanvas.toBlob(resolve, "image/jpeg", 0.96));
      const jpgBytes = await jpgBlob.arrayBuffer();
      const jpgImg = await pdfDoc.embedJpg(jpgBytes);
      const gapMm = 4.5;
      const marginMm = 8;
      const maxCellW = (layout.pageMmW - marginMm * 2 - gapMm * (layout.cols - 1)) / layout.cols;
      const maxCellH = (layout.pageMmH - marginMm * 2 - gapMm * (layout.rows - 1)) / layout.rows;
      const fitScale = Math.min(1, maxCellW / preset.wMm, maxCellH / preset.hMm);
      const drawMmW = preset.wMm * fitScale;
      const drawMmH = preset.hMm * fitScale;
      const totalGridW = layout.cols * drawMmW + (layout.cols - 1) * gapMm;
      const startMmX = (layout.pageMmW - totalGridW) / 2;
      const startMmY = marginMm;
      let drawn = 0;
      for (let r = 0; r < layout.rows; r++) {
        for (let c = 0; c < layout.cols; c++) {
          if (drawn >= layout.count) break;
          const xPt = (startMmX + c * (drawMmW + gapMm)) * MM_TO_PT;
          const topMm = startMmY + r * (drawMmH + gapMm);
          const yPt = pageH - (topMm + drawMmH) * MM_TO_PT;
          const wPt = drawMmW * MM_TO_PT;
          const hPt = drawMmH * MM_TO_PT;
          page.drawImage(jpgImg, { x: xPt, y: yPt, width: wPt, height: hPt });
          page.drawRectangle({
            x: xPt - 1,
            y: yPt - 1,
            width: wPt + 2,
            height: hPt + 2,
            borderColor: window.PDFLib.rgb(0.8, 0.84, 0.88),
            borderWidth: 0.5
          });
          drawn++;
        }
      }
      const fileName = `Passport_${layout.label}.pdf`;
      const res = await utils.savePdfWithMetadata(pdfDoc, fileName, `Passport Sheet (${layout.count} Photos)`);
      if (res && res.saved) {
        utils.showToast("Print Sheet PDF Ready!", `Saved "${res.filename}" (${layout.count} photos at exact print scale).`);
      }
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Could not build print sheet PDF.", "error");
    } finally {
      utils.hideLoader();
    }
  });

  dlSheetJpgBtn.addEventListener("click", async () => {
    if (!sourceImg) return;
    await activeRenderPromise;
    const preset = PRESETS[(presetSelect && presetSelect.value) || "india"] || PRESETS.india;
    const layout = SHEET_LAYOUTS[(sheetLayoutSelect && sheetLayoutSelect.value) || "a4_12"] || SHEET_LAYOUTS.a4_12;
    utils.showLoader("Rendering 300 DPI Print Sheet JPG...", "text-sky-600");
    try {
      const hdCanvas = document.createElement("canvas");
      const pxPerMm300Dpi = 300 / 25.4;
      renderSheetToCanvas(hdCanvas, layout, preset, pxPerMm300Dpi);
      const blob = await new Promise((resolve) => hdCanvas.toBlob(resolve, "image/jpeg", 0.96));
      const name = `Passport_${layout.label}_300DPI.jpg`;
      utils.downloadBlob(blob, name);
      utils.showToast("HD Print Sheet Saved!", `Saved "${name}" (${utils.formatBytes(blob.size)}).`);
    } catch (err) {
      console.error(err);
      utils.showToast("Error", "Could not export HD print sheet JPG.", "error");
    } finally {
      utils.hideLoader();
    }
  });

  renderStudio(false);
}
