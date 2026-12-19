(function (global) {
  "use strict";

  const NOTES_KEY = "oneora_notes_v2";
  const DIGEST_KEY = "oneora_daily_digest_v1";
  const REM_V2_KEY = "oneora_reminders_v2";
  const PLANNER_KEY = "oneoraPlannerItems_v1";
  const PERM_PROMPTED_KEY = "oneora_notif_explained_v1";

  const NOTE_COLORS = [
    { key: "cream", label: "Cream", dot: "#D6C5B2", bg: "note-color-cream" },
    { key: "lavender", label: "Lavender", dot: "#B8A1FF", bg: "note-color-lavender" },
    { key: "mint", label: "Mint", dot: "#76DFB1", bg: "note-color-mint" },
    { key: "sky", label: "Sky", dot: "#7EC0FF", bg: "note-color-sky" },
    { key: "peach", label: "Peach", dot: "#FFC478", bg: "note-color-peach" },
    { key: "rose", label: "Rose", dot: "#FF9EB8", bg: "note-color-rose" }
  ];

  const SUGGESTED_TAGS = ["Personal", "Work", "Bills", "Medicine", "Study", "Ideas"];

  const state = {
    search: "",
    filter: "all", // all | pinned | checklist | reminder | today
    selectedTag: "",
    editingId: null,
    composerOpen: false,
    draft: null,
    webTimer: null,
    firedWebKeys: new Set()
  };

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function todayKey(d = new Date()) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function tomorrowKey() {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return todayKey(d);
  }

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (e) {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      console.warn("Storage write failed:", key, e);
    }
  }

  function toast(title, msg, type = "info") {
    if (global.utils && typeof global.utils.showToast === "function") {
      global.utils.showToast(title, msg, type);
    }
  }

  function haptic(kind = "light") {
    if (typeof global.oneoraHaptic === "function") global.oneoraHaptic(kind);
    else if (typeof global.haptic === "function") global.haptic(kind);
  }

  function normalizeChecklist(list) {
    if (!Array.isArray(list)) return [];
    return list
      .map((item, idx) => {
        if (typeof item === "string") {
          return { id: `ci_${Date.now()}_${idx}`, text: item, done: false };
        }
        return {
          id: String((item && item.id) || `ci_${Date.now()}_${idx}`),
          text: String((item && item.text) || ""),
          done: Boolean(item && item.done)
        };
      })
      .filter((item) => item.text.trim().length > 0);
  }

  function normalizeTags(tags) {
    if (Array.isArray(tags)) {
      return Array.from(new Set(tags.map((t) => String(t || "").trim()).filter(Boolean))).slice(0, 8);
    }
    if (typeof tags === "string") {
      return Array.from(new Set(tags.split(",").map((t) => t.trim()).filter(Boolean))).slice(0, 8);
    }
    return [];
  }

  function normalizeNote(raw, idx = 0) {
    const nowIso = new Date().toISOString();
    const remindDate = String((raw && (raw.remindDate || raw.dateKey)) || "").trim();
    const dateKey = String((raw && (raw.dateKey || raw.remindDate)) || "").trim();
    const colorValid = NOTE_COLORS.some((c) => c.key === (raw && raw.color));
    return {
      id: String((raw && raw.id) || `note_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`),
      title: String((raw && raw.title) || ""),
      body: String((raw && raw.body) || ""),
      color: colorValid ? raw.color : "cream",
      pinned: Boolean(raw && raw.pinned),
      tags: normalizeTags(raw && raw.tags),
      checklistMode: Boolean(raw && raw.checklistMode),
      checklist: normalizeChecklist(raw && raw.checklist),
      dateKey,
      remindMe: Boolean(raw && raw.remindMe),
      remindDate: remindDate || dateKey,
      remindTime: String((raw && raw.remindTime) || "09:00").slice(0, 5),
      repeat: ["none", "daily", "weekly", "monthly"].includes(raw && raw.repeat) ? raw.repeat : "none",
      createdAt: String((raw && raw.createdAt) || (raw && raw.updatedAt) || nowIso),
      updatedAt: String((raw && raw.updatedAt) || nowIso)
    };
  }

  function getNotes() {
    const raw = loadJson(NOTES_KEY, []);
    if (!Array.isArray(raw)) return [];
    let needsSave = false;
    const items = raw.map((n, i) => {
      if (!n || !n.id || typeof n.color === "undefined" || !Array.isArray(n.tags)) {
        needsSave = true;
      }
      return normalizeNote(n, i);
    });
    if (needsSave) saveJson(NOTES_KEY, items);
    return items;
  }

  function saveNotes(items) {
    saveJson(NOTES_KEY, items);
  }

  function getDigestConfig() {
    const cfg = loadJson(DIGEST_KEY, null);
    if (!cfg || typeof cfg !== "object") {
      const def = { enabled: true, time: "08:00", lastWebDate: "" };
      saveJson(DIGEST_KEY, def);
      return def;
    }
    return {
      enabled: cfg.enabled !== false,
      time: /^\d{2}:\d{2}$/.test(String(cfg.time || "")) ? String(cfg.time) : "08:00",
      lastWebDate: String(cfg.lastWebDate || "")
    };
  }

  function saveDigestConfig(next) {
    const cur = getDigestConfig();
    const merged = {
      enabled: next.enabled !== undefined ? Boolean(next.enabled) : cur.enabled,
      time: /^\d{2}:\d{2}$/.test(String(next.time || "")) ? String(next.time) : cur.time,
      lastWebDate: next.lastWebDate !== undefined ? String(next.lastWebDate) : cur.lastWebDate
    };
    saveJson(DIGEST_KEY, merged);
    return merged;
  }

  function parseTriggerMs(dateKey, timeStr) {
    const dPart = dateKey && /^\d{4}-\d{2}-\d{2}$/.test(dateKey) ? dateKey : todayKey();
    const tPart = timeStr && /^\d{2}:\d{2}$/.test(timeStr) ? timeStr : "09:00";
    const dt = new Date(`${dPart}T${tPart}:00`);
    return isNaN(dt.getTime()) ? Date.now() + 60000 : dt.getTime();
  }

  function advanceRepeatMs(triggerMs, repeat) {
    if (!repeat || repeat === "none") return triggerMs;
    const now = Date.now();
    const dt = new Date(triggerMs);
    let guard = 0;
    while (dt.getTime() <= now + 5000 && guard < 1000) {
      if (repeat === "daily") dt.setDate(dt.getDate() + 1);
      else if (repeat === "weekly") dt.setDate(dt.getDate() + 7);
      else if (repeat === "monthly") dt.setMonth(dt.getMonth() + 1);
      else break;
      guard++;
    }
    return dt.getTime();
  }

  function getFirstLineForNotification(note) {
    if (note.checklistMode && Array.isArray(note.checklist) && note.checklist.length) {
      const openItem = note.checklist.find((i) => !i.done && i.text.trim()) || note.checklist.find((i) => i.text.trim());
      if (openItem) {
        return `${openItem.done ? "✓" : "☐"} ${openItem.text.trim()}`.slice(0, 140);
      }
    }
    const lines = String(note.body || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length) return lines[0].slice(0, 140);
    if (note.tags && note.tags.length) return `Tags: ${note.tags.join(", ")}`.slice(0, 140);
    return "Tap to open note in ONEORA";
  }

  function doesNoteMatchDate(note, targetKey) {
    const baseKey = note.remindMe ? (note.remindDate || note.dateKey) : note.dateKey;
    if (!baseKey) return false;
    if (baseKey === targetKey) return true;
    if (!note.remindMe || !note.repeat || note.repeat === "none") return false;
    if (targetKey < baseKey) return false;
    const baseDt = new Date(`${baseKey}T00:00:00`);
    const tgtDt = new Date(`${targetKey}T00:00:00`);
    if (isNaN(baseDt.getTime()) || isNaN(tgtDt.getTime())) return false;
    if (note.repeat === "daily") return true;
    if (note.repeat === "weekly") return baseDt.getDay() === tgtDt.getDay();
    if (note.repeat === "monthly") return baseDt.getDate() === tgtDt.getDate();
    return false;
  }

  function getTodayAgendaItems() {
    const tKey = todayKey();
    const notes = getNotes().filter((n) => doesNoteMatchDate(n, tKey));
    const plannerItems = loadJson(PLANNER_KEY, []);
    const plannerReminders = Array.isArray(plannerItems)
      ? plannerItems.filter((it) => it && it.kind === "reminder" && it.status === "active" && it.dateKey === tKey)
      : [];
    const quickRems = loadJson(REM_V2_KEY, []);
    const quickToday = Array.isArray(quickRems)
      ? quickRems.filter((r) => {
          if (!r || r.fired) return false;
          if (!r.triggerAt) return true;
          return todayKey(new Date(r.triggerAt)) === tKey;
        })
      : [];
    return { tKey, notes, plannerReminders, quickToday };
  }

  function buildDigestSummary() {
    const { notes, plannerReminders, quickToday } = getTodayAgendaItems();
    const remCount = plannerReminders.length + quickToday.length;
    const titles = [
      ...notes.slice(0, 3).map((n) => n.title || getFirstLineForNotification(n)),
      ...plannerReminders.slice(0, 2).map((r) => r.title),
      ...quickToday.slice(0, 2).map((r) => r.title)
    ].filter(Boolean);

    if (!notes.length && !remCount) {
      return "No dated notes or reminders yet for today. Tap to plan your day in ONEORA.";
    }
    const countParts = [];
    if (notes.length) countParts.push(`${notes.length} note${notes.length === 1 ? "" : "s"}`);
    if (remCount) countParts.push(`${remCount} reminder${remCount === 1 ? "" : "s"}`);
    const preview = titles.slice(0, 3).join(" · ");
    return `${countParts.join(" & ")} today${preview ? `: ${preview}` : ""}`.slice(0, 180);
  }

  function hasNativeBridge() {
    return Boolean(global.AndroidBridge && typeof global.AndroidBridge.scheduleReminder === "function");
  }

  function getReminderHealth() {
    const isNative = hasNativeBridge();
    if (isNative) {
      const notifEnabled = typeof global.AndroidBridge.areNotificationsEnabled === "function"
        ? Boolean(global.AndroidBridge.areNotificationsEnabled())
        : true;
      const batteryOk = typeof global.AndroidBridge.isIgnoringBatteryOptimizations === "function"
        ? Boolean(global.AndroidBridge.isIgnoringBatteryOptimizations())
        : true;
      const exactOk = typeof global.AndroidBridge.canScheduleExactAlarms === "function"
        ? Boolean(global.AndroidBridge.canScheduleExactAlarms())
        : true;
      return {
        isNative: true,
        notifBlocked: !notifEnabled,
        batteryBlocked: !batteryOk,
        exactBlocked: !exactOk,
        needsFix: !notifEnabled || !batteryOk
      };
    }
    const webSupported = "Notification" in global;
    const webPerm = webSupported ? Notification.permission : "unsupported";
    return {
      isNative: false,
      webSupported,
      webPerm,
      notifBlocked: webSupported && webPerm === "denied",
      batteryBlocked: false,
      exactBlocked: false,
      needsFix: webSupported && webPerm === "denied"
    };
  }

  function syncNoteNativeReminder(note) {
    if (!hasNativeBridge()) return;
    const alarmId = `oneora_note_${note.id}`;
    const targetDate = note.remindDate || note.dateKey;
    if (!note.remindMe || !targetDate) {
      if (typeof global.AndroidBridge.cancelReminder === "function") {
        try {
          global.AndroidBridge.cancelReminder(alarmId);
        } catch (e) {}
      }
      return;
    }
    let triggerMs = parseTriggerMs(targetDate, note.remindTime || "09:00");
    if (note.repeat && note.repeat !== "none") {
      triggerMs = advanceRepeatMs(triggerMs, note.repeat);
    } else if (triggerMs <= Date.now()) {
      // Do not re-fire stale one-time alarms from the past during background sync
      return;
    }
    try {
      global.AndroidBridge.scheduleReminder(
        alarmId,
        String(note.title || "ONEORA Note").slice(0, 120),
        getFirstLineForNotification(note),
        Number(triggerMs),
        String(note.repeat || "none"),
        String(note.id)
      );
    } catch (e) {
      console.warn("Note scheduleReminder error:", e);
    }
  }

  function syncDailyDigestAlarm() {
    if (!hasNativeBridge()) return;
    const cfg = getDigestConfig();
    if (!cfg.enabled) {
      if (typeof global.AndroidBridge.cancelReminder === "function") {
        try {
          global.AndroidBridge.cancelReminder("oneora_daily_digest");
        } catch (e) {}
      }
      return;
    }
    let triggerMs = parseTriggerMs(todayKey(), cfg.time);
    if (triggerMs <= Date.now() + 10000) {
      triggerMs = advanceRepeatMs(triggerMs, "daily");
    }
    try {
      global.AndroidBridge.scheduleReminder(
        "oneora_daily_digest",
        "Today's notes and reminders",
        buildDigestSummary(),
        Number(triggerMs),
        "daily",
        "__digest__"
      );
    } catch (e) {
      console.warn("Digest scheduleReminder error:", e);
    }
  }

  function syncAllNoteAlarms() {
    if (!hasNativeBridge()) return;
    getNotes().forEach(syncNoteNativeReminder);
    syncDailyDigestAlarm();
  }

  function maybeAskNotificationPermissionOnFirstReminder(onDone) {
    const health = getReminderHealth();
    if (health.isNative) {
      if (!health.notifBlocked) {
        if (typeof onDone === "function") onDone(true);
        return;
      }
      openPermissionExplanationModal(onDone);
      return;
    }
    if ("Notification" in global) {
      if (Notification.permission === "granted") {
        if (typeof onDone === "function") onDone(true);
        return;
      }
      openPermissionExplanationModal(onDone);
      return;
    }
    if (typeof onDone === "function") onDone(false);
  }

  function openPermissionExplanationModal(onDone) {
    if (global.OneoraPermissions && typeof global.OneoraPermissions.request === "function") {
      global.OneoraPermissions.request("notifications").then((res) => {
        refreshAllStatusBanners();
        renderNotesUi();
        if (typeof onDone === "function") onDone(Boolean(res && res.granted));
      }).catch(() => {
        if (typeof onDone === "function") onDone(false);
      });
      return;
    }
    const existing = document.getElementById("oneoraNotifPermModal");
    if (existing) existing.remove();

    const health = getReminderHealth();
    const isAndroid = health.isNative;
    const askedBefore = isAndroid && typeof global.AndroidBridge.hasAskedNotificationPermission === "function"
      ? Boolean(global.AndroidBridge.hasAskedNotificationPermission())
      : false;
    const showRationale = isAndroid && typeof global.AndroidBridge.shouldShowNotificationRationale === "function"
      ? Boolean(global.AndroidBridge.shouldShowNotificationRationale())
      : false;
    const permanentlyDenied = (isAndroid && askedBefore && !showRationale && health.notifBlocked) ||
      (!isAndroid && health.webPerm === "denied");

    const modal = document.createElement("div");
    modal.id = "oneoraNotifPermModal";
    modal.className = "fixed inset-0 z-[150] flex items-end sm:items-center justify-center p-0 sm:p-4";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = `
      <div class="absolute inset-0 bg-[#2B2236]/55 dark:bg-black/75 backdrop-blur-xs" data-perm-close></div>
      <div class="relative z-10 w-full max-w-md bg-white dark:bg-[#221C2E] text-[#2B2236] dark:text-[#F5EEFF] rounded-t-[28px] sm:rounded-[28px] border border-[var(--oneora-border)] p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl space-y-4">
        <div class="flex items-start gap-3.5">
          <div class="w-12 h-12 rounded-2xl bg-[#E4D9FF] dark:bg-[#2F244D] text-[#5B3FD0] dark:text-[#CBBBFF] flex items-center justify-center shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-[11px] font-extrabold uppercase tracking-wider text-[#5B3FD0] dark:text-[#CBBBFF]">Note Reminders</p>
            <h3 class="text-lg font-extrabold leading-snug">Allow reminder notifications?</h3>
          </div>
          <button type="button" data-perm-close aria-label="Close" class="w-10 h-10 rounded-full bg-[var(--oneora-bg)] font-extrabold inline-flex items-center justify-center shrink-0">✕</button>
        </div>

        <p class="text-xs sm:text-[13px] font-medium text-[#5C506B] dark:text-[#C5B9DA] leading-relaxed">
          ${permanentlyDenied
            ? "Notifications are currently turned off for ONEORA. Open Settings to allow notifications so your note reminders and daily 8:00 AM digest can alert you on time."
            : "ONEORA uses local offline notifications only for reminders and your daily morning digest you choose — zero tracking or marketing alerts."}
        </p>

        <div class="space-y-2 pt-1">
          ${!permanentlyDenied ? `
            <button type="button" id="oneoraPermAllowBtn" class="w-full min-h-[48px] rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-sm font-extrabold shadow-md transition">
              Allow Notifications
            </button>
          ` : ""}
          <button type="button" id="oneoraPermSettingsBtn" class="w-full min-h-[46px] rounded-full ${permanentlyDenied ? "bg-[#5B3FD0] hover:bg-[#4A30B8] text-white shadow-md" : "bg-[#E4D9FF] dark:bg-[#2F244D] text-[#3E26A0] dark:text-[#E4D9FF]"} text-xs font-extrabold transition">
            Open Settings
          </button>
          <button type="button" data-perm-close class="w-full min-h-[42px] rounded-full bg-[var(--oneora-bg)] text-[#5C506B] dark:text-[#C5B9DA] text-xs font-bold">
            Not Now
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    try {
      localStorage.setItem(PERM_PROMPTED_KEY, "1");
    } catch (e) {}

    const close = (granted = false) => {
      if (global.OneoraNav) global.OneoraNav.remove("modal:oneoraNotifPermModal");
      modal.remove();
      refreshAllStatusBanners();
      if (typeof onDone === "function") onDone(granted);
    };
    if (global.OneoraNav) {
      global.OneoraNav.push("modal:oneoraNotifPermModal", () => close(false), { kind: "modal", elementId: "oneoraNotifPermModal" });
    }

    modal.querySelectorAll("[data-perm-close]").forEach((el) => {
      el.addEventListener("click", () => close(false));
    });

    const allowBtn = modal.querySelector("#oneoraPermAllowBtn");
    if (allowBtn) {
      allowBtn.addEventListener("click", () => {
        if (isAndroid && typeof global.AndroidBridge.requestNotificationPermission === "function") {
          try {
            global.AndroidBridge.requestNotificationPermission();
          } catch (e) {}
          close(false);
        } else if ("Notification" in global) {
          Notification.requestPermission().then((perm) => {
            close(perm === "granted");
            renderNotesUi();
          }).catch(() => close(false));
        } else {
          close(false);
        }
      });
    }

    const settingsBtn = modal.querySelector("#oneoraPermSettingsBtn");
    if (settingsBtn) {
      settingsBtn.addEventListener("click", () => {
        if (isAndroid && typeof global.AndroidBridge.openNotificationSettings === "function") {
          try {
            global.AndroidBridge.openNotificationSettings();
          } catch (e) {}
        } else {
          toast("Open Browser Settings", "Allow notifications for ONEORA in your browser Site Settings.", "info");
        }
        close(false);
      });
    }
  }

  function openReminderTroubleshootModal() {
    const existing = document.getElementById("oneoraRemFixModal");
    if (existing) existing.remove();

    const h = getReminderHealth();
    const modal = document.createElement("div");
    modal.id = "oneoraRemFixModal";
    modal.className = "fixed inset-0 z-[150] flex items-end sm:items-center justify-center p-0 sm:p-4";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = `
      <div class="absolute inset-0 bg-[#2B2236]/55 dark:bg-black/75 backdrop-blur-xs" data-fix-close></div>
      <div class="relative z-10 w-full max-w-md bg-white dark:bg-[#221C2E] text-[#2B2236] dark:text-[#F5EEFF] rounded-t-[28px] sm:rounded-[28px] border border-[var(--oneora-border)] p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl space-y-4">
        <div class="flex items-center justify-between gap-2">
          <div>
            <p class="text-[11px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-[#FCD34D]">Reminder Health</p>
            <h3 class="text-lg font-extrabold">Fix Blocked Reminders</h3>
          </div>
          <button type="button" data-fix-close aria-label="Close" class="w-10 h-10 rounded-full bg-[var(--oneora-bg)] font-extrabold inline-flex items-center justify-center">✕</button>
        </div>

        <div class="space-y-2.5">
          <div class="pastel-inset-tile p-3.5 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-xs font-extrabold">${h.notifBlocked ? "Notifications are OFF" : "Notifications enabled"}</p>
              <p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA]">Required on Android 13+ &amp; browsers to show note alerts.</p>
            </div>
            ${h.notifBlocked
              ? `<button type="button" id="fixNotifBtn" class="px-3.5 py-2 rounded-full bg-[#5B3FD0] text-white text-xs font-extrabold shrink-0 min-h-[40px]">Enable</button>`
              : `<span class="text-xs font-extrabold text-[#13734C] dark:text-[#5EEAD4] shrink-0">✓ OK</span>`}
          </div>

          ${h.isNative ? `
            <div class="pastel-inset-tile p-3.5 flex items-center justify-between gap-3">
              <div class="min-w-0">
                <p class="text-xs font-extrabold">${h.batteryBlocked ? "Battery restriction active" : "Battery unrestricted"}</p>
                <p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA]">Set Battery to Unrestricted in App Info so alarms ring reliably.</p>
              </div>
              ${h.batteryBlocked
                ? `<button type="button" id="fixBatteryBtn" class="px-3.5 py-2 rounded-full bg-[#0284C7] text-white text-xs font-extrabold shrink-0 min-h-[40px]">Open Settings</button>`
                : `<span class="text-xs font-extrabold text-[#13734C] dark:text-[#5EEAD4] shrink-0">✓ OK</span>`}
            </div>

            <div class="pastel-inset-tile p-3.5 flex items-center justify-between gap-3">
              <div class="min-w-0">
                <p class="text-xs font-extrabold">${h.exactBlocked ? "Exact alarms disabled (inexact active)" : "Exact alarms allowed"}</p>
                <p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA]">Optional: allow exact timing for minute-accurate alarms.</p>
              </div>
              ${h.exactBlocked
                ? `<button type="button" id="fixExactBtn" class="px-3.5 py-2 rounded-full bg-[#D97706] text-white text-xs font-extrabold shrink-0 min-h-[40px]">Allow</button>`
                : `<span class="text-xs font-extrabold text-[#13734C] dark:text-[#5EEAD4] shrink-0">✓ OK</span>`}
            </div>
          ` : ""}
        </div>

        <div class="flex items-center gap-2 pt-1">
          ${h.isNative ? `<button type="button" id="fixTestNotifBtn" class="flex-1 min-h-[44px] rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] text-xs font-extrabold">Test Notification</button>` : ""}
          <button type="button" data-fix-close class="flex-1 min-h-[44px] rounded-full bg-[var(--oneora-bg)] text-xs font-extrabold">Done</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const close = () => {
      if (global.OneoraNav) global.OneoraNav.remove("modal:oneoraRemFixModal");
      modal.remove();
      refreshAllStatusBanners();
    };
    if (global.OneoraNav) {
      global.OneoraNav.push("modal:oneoraRemFixModal", close, { kind: "modal", elementId: "oneoraRemFixModal" });
    }
    modal.querySelectorAll("[data-fix-close]").forEach((b) => b.addEventListener("click", close));

    const fixNotifBtn = modal.querySelector("#fixNotifBtn");
    if (fixNotifBtn) {
      fixNotifBtn.addEventListener("click", () => {
        if (h.isNative && typeof global.AndroidBridge.requestNotificationPermission === "function") {
          global.AndroidBridge.requestNotificationPermission();
        } else if (h.isNative && typeof global.AndroidBridge.openNotificationSettings === "function") {
          global.AndroidBridge.openNotificationSettings();
        } else if ("Notification" in global) {
          Notification.requestPermission().then(() => {
            if (Notification.permission === "denied") {
              toast("Blocked by Browser", "Open your browser Site Settings and allow Notifications for ONEORA.", "warning");
            }
            close();
          });
        }
      });
    }
    const fixBatteryBtn = modal.querySelector("#fixBatteryBtn");
    if (fixBatteryBtn) {
      fixBatteryBtn.addEventListener("click", () => {
        if (typeof global.AndroidBridge.requestIgnoreBatteryOptimizations === "function") {
          global.AndroidBridge.requestIgnoreBatteryOptimizations();
        } else if (typeof global.AndroidBridge.openAppSettings === "function") {
          global.AndroidBridge.openAppSettings();
        }
      });
    }
    const fixExactBtn = modal.querySelector("#fixExactBtn");
    if (fixExactBtn) {
      fixExactBtn.addEventListener("click", () => {
        if (typeof global.AndroidBridge.openExactAlarmSettings === "function") {
          global.AndroidBridge.openExactAlarmSettings();
        }
      });
    }
    const fixTestBtn = modal.querySelector("#fixTestNotifBtn");
    if (fixTestBtn) {
      fixTestBtn.addEventListener("click", () => {
        if (typeof global.AndroidBridge.sendTestNotification === "function") {
          global.AndroidBridge.sendTestNotification();
        }
      });
    }
  }

  function renderStatusBannerHtml() {
    const h = getReminderHealth();
    if (!h.needsFix) return "";
    const reason = h.notifBlocked && h.batteryBlocked
      ? "Notifications & battery optimization are restricting alerts"
      : h.notifBlocked
        ? "Notification permission is off"
        : "Battery restrictions may delay alarms";
    return `
      <button type="button" data-oneora-fix-reminders class="oneora-rem-off-banner w-full text-left" role="alert">
        <span class="w-9 h-9 rounded-full bg-[#B45309]/15 dark:bg-[#FCD34D]/20 text-[#92400E] dark:text-[#FCD34D] flex items-center justify-center shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
        </span>
        <span class="min-w-0 flex-1">
          <span class="block text-xs font-extrabold text-[#78350F] dark:text-[#FDE68A]">Reminders are off - tap to fix</span>
          <span class="block text-[11px] font-semibold text-[#92400E]/85 dark:text-[#FCD34D]/80 truncate">${escHtml(reason)}</span>
        </span>
        <span class="px-3 py-1.5 rounded-full bg-[#B45309] text-white text-[11px] font-extrabold shrink-0">Fix</span>
      </button>
    `;
  }

  function bindStatusBannerEvents(scope = document) {
    scope.querySelectorAll("[data-oneora-fix-reminders]").forEach((el) => {
      if (el.dataset.bound === "1") return;
      el.dataset.bound = "1";
      el.addEventListener("click", () => openReminderTroubleshootModal());
    });
  }

  function refreshAllStatusBanners() {
    const html = renderStatusBannerHtml();
    ["oneoraNotesStatusBanner", "prodRemStatusBanner"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.innerHTML = html;
      el.classList.toggle("hidden", !html);
      bindStatusBannerEvents(el);
    });
  }

  function renderHomeTodayChips() {
    const sec = document.getElementById("homeTodayChipsSection");
    const row = document.getElementById("homeTodayChipsRow");
    const countEl = document.getElementById("homeTodayCountBadge");
    if (!sec || !row) return;

    const { tKey, notes, plannerReminders, quickToday } = getTodayAgendaItems();
    const total = notes.length + plannerReminders.length + quickToday.length;
    sec.classList.toggle("hidden", total === 0);
    if (countEl) countEl.textContent = `${total}`;
    if (total === 0) {
      row.innerHTML = "";
      return;
    }

    const chips = [];
    notes.forEach((n) => {
      const colorObj = NOTE_COLORS.find((c) => c.key === n.color) || NOTE_COLORS[0];
      const timeBadge = n.remindMe && n.remindTime ? ` · ${n.remindTime}` : "";
      chips.push(`
        <button type="button" data-today-note-id="${escHtml(n.id)}" class="oneora-today-chip ${colorObj.bg}">
          <span class="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15" style="background:${colorObj.dot}"></span>
          ${n.remindMe ? `<svg class="w-3.5 h-3.5 shrink-0 opacity-80" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>` : ""}
          <span class="truncate max-w-[160px] font-extrabold">${escHtml(n.title || getFirstLineForNotification(n))}</span>
          ${timeBadge ? `<span class="text-[10px] font-bold opacity-75 tabular-nums shrink-0">${escHtml(timeBadge)}</span>` : ""}
        </button>
      `);
    });

    plannerReminders.forEach((r) => {
      chips.push(`
        <button type="button" data-today-planner="reminders" class="oneora-today-chip note-color-rose">
          <svg class="w-3.5 h-3.5 shrink-0 text-[#9F1239] dark:text-[#FDA4AF]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          <span class="truncate max-w-[160px] font-extrabold">${escHtml(r.title)}</span>
          ${r.timeStr ? `<span class="text-[10px] font-bold opacity-75 tabular-nums shrink-0">${escHtml(r.timeStr)}</span>` : ""}
        </button>
      `);
    });

    quickToday.forEach((r) => {
      const tm = r.triggerAt ? new Date(r.triggerAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : (r.when || "");
      chips.push(`
        <button type="button" data-today-quick-rem="1" class="oneora-today-chip note-color-peach">
          <svg class="w-3.5 h-3.5 shrink-0 text-[#9A5200] dark:text-[#FCD34D]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/></svg>
          <span class="truncate max-w-[160px] font-extrabold">${escHtml(r.title)}</span>
          ${tm ? `<span class="text-[10px] font-bold opacity-75 tabular-nums shrink-0">${escHtml(tm)}</span>` : ""}
        </button>
      `);
    });

    row.innerHTML = chips.join("");
    row.querySelectorAll("[data-today-note-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nid = btn.getAttribute("data-today-note-id");
        if (nid) openSpecificNote(nid);
      });
    });
    row.querySelectorAll("[data-today-planner]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (global.OneoraPlanner && typeof global.OneoraPlanner.openSubTab === "function") {
          global.OneoraPlanner.openSubTab("reminders");
        } else if (typeof global.openOneoraTool === "function") {
          global.openOneoraTool("oneoraPlannerTab");
        }
      });
    });
    row.querySelectorAll("[data-today-quick-rem]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (typeof global.openOneoraTool === "function") {
          global.openOneoraTool("toolRemindersScreen", { originSection: "homeDashboard" });
        }
      });
    });
  }

  function openSpecificNote(noteId, fallbackFilter = "") {
    if (typeof global.openOneoraTool === "function") {
      global.openOneoraTool("toolNotesScreen", { originSection: "homeDashboard" });
    }
    setTimeout(() => {
      if (fallbackFilter) {
        state.filter = fallbackFilter;
        state.composerOpen = false;
        renderNotesUi();
        return;
      }
      const notes = getNotes();
      const found = notes.find((n) => n.id === noteId);
      if (found) {
        openNoteEditorModal(found);
      } else {
        renderNotesUi();
      }
    }, 100);
  }

  async function exportNoteToPdf(note) {
    const title = String((note && note.title) || "My Note").trim();
    const body = note && note.checklistMode
      ? (note.checklist || []).map((i) => `${i.done ? "[x]" : "[ ]"} ${i.text}`).join("\n")
      : String((note && note.body) || "").trim();
    if (!title && !body) {
      toast("Empty Note", "Write something before exporting to PDF.", "info");
      return;
    }
    try {
      const { PDFDocument, StandardFonts, rgb } = global.PDFLib;
      const doc = await PDFDocument.create();
      const combined = `${title}\n${body}`;
      const hasUnicode = /[^\x00-\x7F]/.test(combined);
      const dateLabel = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
      if (hasUnicode) {
        const pageW = 1240;
        const pageH = 1754;
        const margin = 100;
        const maxW = pageW - margin * 2;
        const bodyFont = '26px "Plus Jakarta Sans", "Noto Sans Bengali", "Noto Sans Devanagari", system-ui, sans-serif';
        const lineH = 42;
        const measureCanvas = document.createElement("canvas");
        const mCtx = measureCanvas.getContext("2d");
        mCtx.font = bodyFont;
        const wrappedLines = [];
        for (const para of body.split(/\r?\n/)) {
          if (!para.trim()) {
            wrappedLines.push("");
            continue;
          }
          const words = para.split(/\s+/);
          let cur = "";
          for (const w of words) {
            const test = cur ? `${cur} ${w}` : w;
            if (mCtx.measureText(test).width <= maxW) {
              cur = test;
            } else {
              if (cur) wrappedLines.push(cur);
              cur = w;
            }
          }
          if (cur) wrappedLines.push(cur);
        }
        let idx = 0;
        let pageNum = 0;
        while (pageNum === 0 || idx < wrappedLines.length) {
          const c = document.createElement("canvas");
          c.width = pageW;
          c.height = pageH;
          const ctx = c.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, pageW, pageH);
          let y = margin;
          if (pageNum === 0) {
            ctx.fillStyle = "#64748b";
            ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
            ctx.fillText(`ONEORA Notes  ·  ${dateLabel}`, margin, y);
            y += 48;
            ctx.fillStyle = "#2b2236";
            ctx.font = '800 36px "Plus Jakarta Sans", "Noto Sans Bengali", "Noto Sans Devanagari", system-ui, sans-serif';
            ctx.fillText(title, margin, y, maxW);
            y += 22;
            ctx.strokeStyle = "#c7d2fe";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(margin, y);
            ctx.lineTo(pageW - margin, y);
            ctx.stroke();
            y += 46;
          }
          ctx.fillStyle = "#151b2b";
          ctx.font = bodyFont;
          while (idx < wrappedLines.length && y < pageH - margin) {
            ctx.fillText(wrappedLines[idx], margin, y);
            y += lineH;
            idx++;
          }
          const jpgUrl = c.toDataURL("image/jpeg", 0.92);
          const jpgBytes = await fetch(jpgUrl).then((r) => r.arrayBuffer());
          const img = await doc.embedJpg(jpgBytes);
          const pdfPage = doc.addPage([595.28, 841.89]);
          pdfPage.drawImage(img, { x: 0, y: 0, width: 595.28, height: 841.89 });
          pageNum++;
        }
      } else {
        const font = await doc.embedFont(StandardFonts.Helvetica);
        const bold = await doc.embedFont(StandardFonts.HelveticaBold);
        const pageW = 595.28;
        const pageH = 841.89;
        const margin = 48;
        const maxW = pageW - margin * 2;
        const fontSize = 11.5;
        const lineH = 17.5;
        const wrappedLines = [];
        for (const para of body.split(/\r?\n/)) {
          if (!para.trim()) {
            wrappedLines.push("");
            continue;
          }
          const words = para.split(/\s+/);
          let cur = "";
          for (const w of words) {
            const test = cur ? `${cur} ${w}` : w;
            if (font.widthOfTextAtSize(test, fontSize) <= maxW) cur = test;
            else {
              if (cur) wrappedLines.push(cur);
              cur = w;
            }
          }
          if (cur) wrappedLines.push(cur);
        }
        let idx = 0;
        let pageNum = 0;
        while (pageNum === 0 || idx < wrappedLines.length) {
          const page = doc.addPage([pageW, pageH]);
          let y = pageH - margin;
          if (pageNum === 0) {
            page.drawText(`ONEORA Notes  |  ${dateLabel}`, { x: margin, y, size: 9.5, font, color: rgb(0.45, 0.5, 0.6) });
            y -= 24;
            page.drawText(title.slice(0, 72), { x: margin, y, size: 16, font: bold, color: rgb(0.17, 0.13, 0.21) });
            y -= 12;
            page.drawLine({ start: { x: margin, y }, end: { x: pageW - margin, y }, thickness: 1, color: rgb(0.8, 0.84, 0.96) });
            y -= 22;
          }
          while (idx < wrappedLines.length && y > margin) {
            page.drawText(wrappedLines[idx], { x: margin, y, size: fontSize, font, color: rgb(0.1, 0.13, 0.2) });
            y -= lineH;
            idx++;
          }
          pageNum++;
        }
      }
      const safeFile = title.replace(/[^a-zA-Z0-9_\- ]/g, "").trim().replace(/\s+/g, "_") || "ONEORA_Note";
      await global.utils.savePdfWithMetadata(doc, `${safeFile}.pdf`, title);
    } catch (err) {
      console.error(err);
      toast("Error", "Could not export note to PDF.", "error");
    }
  }

  function openNoteEditorModal(existingNote = null) {
    const old = document.getElementById("oneoraNoteEditorModal");
    if (old) old.remove();

    const draft = existingNote ? normalizeNote(JSON.parse(JSON.stringify(existingNote))) : normalizeNote({
      id: "",
      title: "",
      body: "",
      color: "cream",
      pinned: false,
      tags: [],
      checklistMode: false,
      checklist: [{ id: `ci_${Date.now()}`, text: "", done: false }],
      dateKey: "",
      remindMe: false,
      remindDate: todayKey(),
      remindTime: "09:00",
      repeat: "none"
    });
    if (draft.checklistMode && !draft.checklist.length) {
      draft.checklist = [{ id: `ci_${Date.now()}`, text: "", done: false }];
    }

    const modal = document.createElement("div");
    modal.id = "oneoraNoteEditorModal";
    modal.className = "fixed inset-0 z-[140] flex items-end sm:items-center justify-center p-0 sm:p-4";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");

    function getColorBgClass() {
      const c = NOTE_COLORS.find((x) => x.key === draft.color) || NOTE_COLORS[0];
      return c.bg;
    }

    function renderModalContent() {
      const bgCls = getColorBgClass();
      modal.innerHTML = `
        <div class="absolute inset-0 bg-[#2B2236]/55 dark:bg-black/75 backdrop-blur-xs" data-ne-close></div>
        <div class="relative z-10 w-full max-w-xl ${bgCls} oneora-note-editor-sheet rounded-t-[28px] sm:rounded-[28px] border border-[var(--oneora-border)] p-4 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl max-h-[92dvh] flex flex-col gap-3">
          <div class="flex items-center justify-between gap-2 shrink-0">
            <div class="flex items-center gap-2">
              <button type="button" id="nePinBtn" aria-pressed="${draft.pinned}" title="${draft.pinned ? "Unpin note" : "Pin note"}" class="w-10 h-10 rounded-full flex items-center justify-center transition ${draft.pinned ? "bg-[#5B3FD0] text-white shadow-xs" : "bg-white/75 dark:bg-[#17131F]/65 text-[#2B2236] dark:text-[#F5EEFF]"}">
                <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="${draft.pinned ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>
              </button>
              <span class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">${existingNote ? "Edit Note" : "New Note"}</span>
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" id="neVoiceBtn" title="Voice dictate" class="px-3 h-10 rounded-full bg-white/75 dark:bg-[#17131F]/65 text-xs font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF] flex items-center gap-1">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>
                <span>Voice</span>
              </button>
              <button type="button" id="nePdfBtn" class="px-3 h-10 rounded-full bg-white/75 dark:bg-[#17131F]/65 text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">PDF</button>
              <button type="button" data-ne-close aria-label="Close" class="w-10 h-10 rounded-full bg-white/75 dark:bg-[#17131F]/65 font-extrabold inline-flex items-center justify-center">✕</button>
            </div>
          </div>

          <div class="flex-1 overflow-y-auto space-y-3 pr-0.5">
            <input type="text" id="neTitleInput" value="${escHtml(draft.title)}" maxlength="180" placeholder="Note title (English / বাংলা / हिन्दी)..." class="w-full px-3.5 py-2.5 rounded-2xl bg-white/80 dark:bg-[#17131F]/70 border border-[var(--oneora-border)] text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] focus:outline-none focus:ring-2 focus:ring-[#5B3FD0]" />

            <!-- Mode Toggle & Color Swatches -->
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="inline-flex items-center p-1 rounded-full bg-white/70 dark:bg-[#17131F]/65 border border-[var(--oneora-border)]">
                <button type="button" id="neModeTextBtn" class="px-3 py-1.5 rounded-full text-[11px] font-extrabold transition ${!draft.checklistMode ? "bg-[#5B3FD0] text-white shadow-xs" : "text-[#5C506B] dark:text-[#C5B9DA]"}">Text Note</button>
                <button type="button" id="neModeCheckBtn" class="px-3 py-1.5 rounded-full text-[11px] font-extrabold transition ${draft.checklistMode ? "bg-[#5B3FD0] text-white shadow-xs" : "text-[#5C506B] dark:text-[#C5B9DA]"}">Checklist</button>
              </div>
              <div class="flex items-center gap-1.5" aria-label="Note colour label">
                ${NOTE_COLORS.map((c) => `
                  <button type="button" data-ne-color="${c.key}" title="${c.label}" aria-label="${c.label} colour" class="w-7 h-7 rounded-full border-2 transition ${draft.color === c.key ? "border-[#5B3FD0] scale-110 shadow-xs" : "border-black/15 opacity-85"}" style="background:${c.dot}"></button>
                `).join("")}
              </div>
            </div>

            ${!draft.checklistMode ? `
              <textarea id="neBodyInput" rows="5" maxlength="8000" placeholder="Write your note here... First line appears in reminder notifications." class="w-full px-3.5 py-3 rounded-2xl bg-white/80 dark:bg-[#17131F]/70 border border-[var(--oneora-border)] text-xs sm:text-[13px] leading-relaxed text-[#2B2236] dark:text-[#F5EEFF] focus:outline-none focus:ring-2 focus:ring-[#5B3FD0]">${escHtml(draft.body)}</textarea>
            ` : `
              <div class="rounded-2xl bg-white/80 dark:bg-[#17131F]/70 border border-[var(--oneora-border)] p-3 space-y-2">
                <div id="neChecklistItems" class="space-y-2">
                  ${draft.checklist.map((item, idx) => `
                    <div class="flex items-center gap-2">
                      <input type="checkbox" data-ci-check="${idx}" ${item.done ? "checked" : ""} class="w-5 h-5 accent-[#5B3FD0] rounded shrink-0" />
                      <input type="text" data-ci-text="${idx}" value="${escHtml(item.text)}" placeholder="Checklist item..." class="flex-1 bg-transparent text-xs font-semibold text-[#2B2236] dark:text-[#F5EEFF] border-b border-transparent focus:border-[#5B3FD0] focus:outline-none py-1 ${item.done ? "line-through opacity-55" : ""}" />
                      <button type="button" data-ci-del="${idx}" aria-label="Remove item" class="w-8 h-8 rounded-full text-xs font-extrabold text-[#8E1B3B] dark:text-[#FDA4AF] hover:bg-black/5">✕</button>
                    </div>
                  `).join("")}
                </div>
                <button type="button" id="neAddCheckItemBtn" class="w-full py-2 rounded-xl bg-[#EFEAFF] dark:bg-[#2F244D] text-[#5B3FD0] dark:text-[#CBBBFF] text-xs font-extrabold min-h-[38px]">+ Add Checklist Item</button>
              </div>
            `}

            <!-- Tags -->
            <div class="rounded-2xl bg-white/75 dark:bg-[#17131F]/65 border border-[var(--oneora-border)] p-3 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] font-extrabold uppercase tracking-wider text-[#5C506B] dark:text-[#C5B9DA]">Tags</span>
                <div class="flex items-center gap-1 flex-wrap justify-end">
                  ${SUGGESTED_TAGS.filter((t) => !draft.tags.includes(t)).slice(0, 4).map((t) => `
                    <button type="button" data-ne-suggest-tag="${escHtml(t)}" class="px-2 py-0.5 rounded-full bg-white/90 dark:bg-[#221C2E] border border-[var(--oneora-border)] text-[10px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">+${escHtml(t)}</button>
                  `).join("")}
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-1.5">
                ${draft.tags.map((t) => `
                  <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E4D9FF] dark:bg-[#2F244D] text-[#3E26A0] dark:text-[#E4D9FF] text-[11px] font-extrabold">
                    #${escHtml(t)}
                    <button type="button" data-ne-del-tag="${escHtml(t)}" class="ml-0.5 font-extrabold opacity-75 hover:opacity-100">×</button>
                  </span>
                `).join("")}
                <input type="text" id="neTagInput" placeholder="Add tag &amp; press Enter..." class="flex-1 min-w-[120px] bg-transparent text-xs font-semibold text-[#2B2236] dark:text-[#F5EEFF] focus:outline-none py-1" />
              </div>
            </div>

            <!-- Date & Remind Me Section -->
            <div class="rounded-2xl bg-white/75 dark:bg-[#17131F]/65 border border-[var(--oneora-border)] p-3.5 space-y-3">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Date &amp; Remind Me</p>
                  <p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA]">Dated notes appear on Home Today &amp; Calendar</p>
                </div>
                <label class="inline-flex items-center gap-2 cursor-pointer min-h-[36px]">
                  <span class="text-xs font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF]">Remind me</span>
                  <input type="checkbox" id="neRemindToggle" ${draft.remindMe ? "checked" : ""} class="w-5 h-5 accent-[#5B3FD0] rounded" />
                </label>
              </div>

              <div class="flex flex-wrap items-center gap-1.5">
                <button type="button" data-ne-quick-date="${todayKey()}" class="px-3 py-1 rounded-full text-[11px] font-extrabold border ${draft.dateKey === todayKey() ? "bg-[#5B3FD0] text-white border-[#5B3FD0]" : "bg-white dark:bg-[#221C2E] border-[var(--oneora-border)]"}">Today</button>
                <button type="button" data-ne-quick-date="${tomorrowKey()}" class="px-3 py-1 rounded-full text-[11px] font-extrabold border ${draft.dateKey === tomorrowKey() ? "bg-[#5B3FD0] text-white border-[#5B3FD0]" : "bg-white dark:bg-[#221C2E] border-[var(--oneora-border)]"}">Tomorrow</button>
                <button type="button" data-ne-quick-date="" class="px-3 py-1 rounded-full text-[11px] font-extrabold border ${!draft.dateKey && !draft.remindMe ? "bg-[#5B3FD0] text-white border-[#5B3FD0]" : "bg-white dark:bg-[#221C2E] border-[var(--oneora-border)]"}">No date</button>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div>
                  <label class="block text-[10px] font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Date</label>
                  <input type="date" id="neDateInput" value="${escHtml(draft.remindDate || draft.dateKey)}" class="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] text-xs font-bold" />
                </div>
                ${draft.remindMe ? `
                  <div>
                    <label class="block text-[10px] font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Time</label>
                    <input type="time" id="neTimeInput" value="${escHtml(draft.remindTime || "09:00")}" class="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] text-xs font-bold" />
                  </div>
                  <div class="col-span-2 sm:col-span-1">
                    <label class="block text-[10px] font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Repeat</label>
                    <select id="neRepeatInput" class="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] text-xs font-bold">
                      <option value="none" ${draft.repeat === "none" ? "selected" : ""}>Does not repeat</option>
                      <option value="daily" ${draft.repeat === "daily" ? "selected" : ""}>Daily</option>
                      <option value="weekly" ${draft.repeat === "weekly" ? "selected" : ""}>Weekly</option>
                      <option value="monthly" ${draft.repeat === "monthly" ? "selected" : ""}>Monthly</option>
                    </select>
                  </div>
                ` : ""}
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2 pt-1 shrink-0">
            ${existingNote ? `<button type="button" id="neDeleteBtn" class="px-4 min-h-[46px] rounded-full bg-[#FFD6D6] dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold">Delete</button>` : ""}
            <button type="button" id="neSaveBtn" class="flex-1 min-h-[48px] rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-sm font-extrabold shadow-md transition">
              ${existingNote ? "Save Changes" : "Save Note"}
            </button>
          </div>
        </div>
      `;
      bindModalEvents();
    }

    function syncDraftInputs() {
      const titleEl = modal.querySelector("#neTitleInput");
      if (titleEl) draft.title = titleEl.value;
      const bodyEl = modal.querySelector("#neBodyInput");
      if (bodyEl) draft.body = bodyEl.value;
      const dateEl = modal.querySelector("#neDateInput");
      if (dateEl) {
        draft.dateKey = dateEl.value;
        draft.remindDate = dateEl.value;
      }
      const timeEl = modal.querySelector("#neTimeInput");
      if (timeEl) draft.remindTime = timeEl.value || "09:00";
      const repEl = modal.querySelector("#neRepeatInput");
      if (repEl) draft.repeat = repEl.value || "none";
      if (draft.checklistMode) {
        draft.checklist = Array.from(modal.querySelectorAll("[data-ci-text]")).map((inp, idx) => {
          const chk = modal.querySelector(`[data-ci-check="${idx}"]`);
          return {
            id: (draft.checklist[idx] && draft.checklist[idx].id) || `ci_${Date.now()}_${idx}`,
            text: inp.value,
            done: chk ? chk.checked : false
          };
        });
      }
    }

    function closeNoteEditor() {
      if (global.OneoraNav) global.OneoraNav.remove("modal:oneoraNoteEditorModal");
      if (modal && modal.parentNode) modal.remove();
    }

    function bindModalEvents() {
      modal.querySelectorAll("[data-ne-close]").forEach((el) => {
        el.addEventListener("click", closeNoteEditor);
      });
      const pinBtn = modal.querySelector("#nePinBtn");
      if (pinBtn) {
        pinBtn.addEventListener("click", () => {
          syncDraftInputs();
          draft.pinned = !draft.pinned;
          haptic("select");
          renderModalContent();
        });
      }
      modal.querySelectorAll("[data-ne-color]").forEach((btn) => {
        btn.addEventListener("click", () => {
          syncDraftInputs();
          draft.color = btn.getAttribute("data-ne-color") || "cream";
          haptic("light");
          renderModalContent();
        });
      });
      const modeTextBtn = modal.querySelector("#neModeTextBtn");
      const modeCheckBtn = modal.querySelector("#neModeCheckBtn");
      if (modeTextBtn) {
        modeTextBtn.addEventListener("click", () => {
          syncDraftInputs();
          if (draft.checklistMode) {
            draft.body = draft.checklist.map((i) => i.text.trim()).filter(Boolean).join("\n");
            draft.checklistMode = false;
            renderModalContent();
          }
        });
      }
      if (modeCheckBtn) {
        modeCheckBtn.addEventListener("click", () => {
          syncDraftInputs();
          if (!draft.checklistMode) {
            const lines = String(draft.body || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
            draft.checklist = lines.length
              ? lines.map((txt, idx) => ({ id: `ci_${Date.now()}_${idx}`, text: txt, done: false }))
              : [{ id: `ci_${Date.now()}`, text: "", done: false }];
            draft.checklistMode = true;
            renderModalContent();
          }
        });
      }
      const addCheckBtn = modal.querySelector("#neAddCheckItemBtn");
      if (addCheckBtn) {
        addCheckBtn.addEventListener("click", () => {
          syncDraftInputs();
          draft.checklist.push({ id: `ci_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, text: "", done: false });
          renderModalContent();
          const inputs = modal.querySelectorAll("[data-ci-text]");
          if (inputs.length) inputs[inputs.length - 1].focus();
        });
      }
      modal.querySelectorAll("[data-ci-del]").forEach((btn) => {
        btn.addEventListener("click", () => {
          syncDraftInputs();
          const idx = parseInt(btn.getAttribute("data-ci-del"), 10);
          draft.checklist.splice(idx, 1);
          if (!draft.checklist.length) draft.checklist.push({ id: `ci_${Date.now()}`, text: "", done: false });
          renderModalContent();
        });
      });
      modal.querySelectorAll("[data-ci-text]").forEach((inp) => {
        inp.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            syncDraftInputs();
            draft.checklist.push({ id: `ci_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, text: "", done: false });
            renderModalContent();
            const inputs = modal.querySelectorAll("[data-ci-text]");
            if (inputs.length) inputs[inputs.length - 1].focus();
          }
        });
      });

      const tagInput = modal.querySelector("#neTagInput");
      if (tagInput) {
        tagInput.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            const val = tagInput.value.replace(/,/g, "").trim();
            if (val && !draft.tags.includes(val) && draft.tags.length < 8) {
              syncDraftInputs();
              draft.tags.push(val);
              renderModalContent();
            }
          }
        });
      }
      modal.querySelectorAll("[data-ne-suggest-tag]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = btn.getAttribute("data-ne-suggest-tag");
          if (val && !draft.tags.includes(val) && draft.tags.length < 8) {
            syncDraftInputs();
            draft.tags.push(val);
            renderModalContent();
          }
        });
      });
      modal.querySelectorAll("[data-ne-del-tag]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = btn.getAttribute("data-ne-del-tag");
          syncDraftInputs();
          draft.tags = draft.tags.filter((t) => t !== val);
          renderModalContent();
        });
      });

      modal.querySelectorAll("[data-ne-quick-date]").forEach((btn) => {
        btn.addEventListener("click", () => {
          syncDraftInputs();
          const val = btn.getAttribute("data-ne-quick-date") || "";
          draft.dateKey = val;
          draft.remindDate = val;
          if (!val) draft.remindMe = false;
          renderModalContent();
        });
      });

      const remToggle = modal.querySelector("#neRemindToggle");
      if (remToggle) {
        remToggle.addEventListener("change", () => {
          syncDraftInputs();
          draft.remindMe = remToggle.checked;
          if (draft.remindMe) {
            if (!draft.remindDate && !draft.dateKey) {
              draft.dateKey = todayKey();
              draft.remindDate = todayKey();
            }
            maybeAskNotificationPermissionOnFirstReminder();
          }
          renderModalContent();
        });
      }

      const voiceBtn = modal.querySelector("#neVoiceBtn");
      if (voiceBtn) {
        voiceBtn.addEventListener("click", () => {
          const SpeechRec = global.SpeechRecognition || global.webkitSpeechRecognition;
          if (!SpeechRec) {
            toast("Voice Not Supported", "Speech recognition is unavailable on this browser.", "info");
            return;
          }
          const rec = new SpeechRec();
          const i18n = global.OneoraI18n;
          rec.lang = i18n && i18n.getLocale ? i18n.getLocale() : "en-IN";
          voiceBtn.textContent = "Listening...";
          rec.onresult = (ev) => {
            const tr = (ev.results && ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || "";
            if (!tr) return;
            syncDraftInputs();
            if (draft.checklistMode) {
              draft.checklist.push({ id: `ci_${Date.now()}`, text: tr, done: false });
            } else {
              draft.body = (draft.body ? `${draft.body}\n` : "") + tr;
            }
            if (!draft.title.trim()) draft.title = tr.slice(0, 60);
            renderModalContent();
          };
          rec.onend = () => {
            voiceBtn.textContent = "Voice";
          };
          rec.onerror = () => {
            voiceBtn.textContent = "Voice";
          };
          rec.start();
        });
      }

      const pdfBtn = modal.querySelector("#nePdfBtn");
      if (pdfBtn) {
        pdfBtn.addEventListener("click", () => {
          syncDraftInputs();
          exportNoteToPdf(draft);
        });
      }

      const delBtn = modal.querySelector("#neDeleteBtn");
      if (delBtn && existingNote) {
        delBtn.addEventListener("click", () => {
          deleteNoteById(existingNote.id);
          closeNoteEditor();
        });
      }

      const saveBtn = modal.querySelector("#neSaveBtn");
      if (saveBtn) {
        saveBtn.addEventListener("click", () => {
          syncDraftInputs();
          const tagInp = modal.querySelector("#neTagInput");
          if (tagInp && tagInp.value.trim()) {
            const extra = tagInp.value.replace(/,/g, "").trim();
            if (extra && !draft.tags.includes(extra)) draft.tags.push(extra);
          }
          const cleanChecklist = draft.checklist.filter((i) => i.text.trim());
          const hasText = draft.title.trim() || draft.body.trim() || (draft.checklistMode && cleanChecklist.length);
          if (!hasText) {
            toast("Empty Note", "Write a title, note text, or checklist item first.", "info");
            return;
          }
          const nowIso = new Date().toISOString();
          const finalNote = normalizeNote({
            ...draft,
            id: existingNote ? existingNote.id : `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            title: draft.title.trim() || "Quick Note",
            body: draft.body.trim(),
            checklist: cleanChecklist,
            dateKey: draft.remindMe ? (draft.remindDate || draft.dateKey || todayKey()) : draft.dateKey,
            remindDate: draft.remindMe ? (draft.remindDate || draft.dateKey || todayKey()) : draft.dateKey,
            createdAt: existingNote ? existingNote.createdAt : nowIso,
            updatedAt: nowIso
          });

          const arr = getNotes();
          const idx = arr.findIndex((n) => n.id === finalNote.id);
          if (idx >= 0) arr[idx] = finalNote;
          else arr.unshift(finalNote);
          saveNotes(arr);
          syncNoteNativeReminder(finalNote);
          syncDailyDigestAlarm();
          renderNotesUi();
          renderHomeTodayChips();
          if (global.OneoraPlanner && typeof global.OneoraPlanner.render === "function") {
            global.OneoraPlanner.render();
          }
          haptic("success");
          toast(
            existingNote ? "Note Updated" : "Note Saved",
            finalNote.remindMe ? `Reminder set for ${finalNote.remindDate} at ${finalNote.remindTime}.` : "Saved privately on your device.",
            "success"
          );
          closeNoteEditor();
        });
      }
    }

    renderModalContent();
    document.body.appendChild(modal);
    if (global.OneoraNav) {
      global.OneoraNav.push("modal:oneoraNoteEditorModal", closeNoteEditor, { kind: "modal", elementId: "oneoraNoteEditorModal" });
    }
    setTimeout(() => {
      const t = modal.querySelector("#neTitleInput");
      if (t && !existingNote) t.focus();
    }, 60);
  }

  function deleteNoteById(id) {
    const arr = getNotes().filter((x) => x.id !== id);
    saveNotes(arr);
    if (hasNativeBridge() && typeof global.AndroidBridge.cancelReminder === "function") {
      try {
        global.AndroidBridge.cancelReminder(`oneora_note_${id}`);
      } catch (e) {}
    }
    syncDailyDigestAlarm();
    renderNotesUi();
    renderHomeTodayChips();
    if (global.OneoraPlanner && typeof global.OneoraPlanner.render === "function") {
      global.OneoraPlanner.render();
    }
    toast("Deleted", "Note removed.");
  }

  function togglePinById(id) {
    const arr = getNotes();
    const idx = arr.findIndex((x) => x.id === id);
    if (idx < 0) return;
    arr[idx].pinned = !arr[idx].pinned;
    arr[idx].updatedAt = new Date().toISOString();
    saveNotes(arr);
    haptic("select");
    renderNotesUi();
  }

  function toggleCardChecklistItem(noteId, itemIdx) {
    const arr = getNotes();
    const note = arr.find((x) => x.id === noteId);
    if (!note || !Array.isArray(note.checklist) || !note.checklist[itemIdx]) return;
    note.checklist[itemIdx].done = !note.checklist[itemIdx].done;
    note.updatedAt = new Date().toISOString();
    saveNotes(arr);
    syncNoteNativeReminder(note);
    haptic("light");
    renderNotesUi();
  }

  function renderNotesUi() {
    const root = document.getElementById("oneoraPremiumNotesRoot");
    if (!root) return;

    const allNotes = getNotes().sort((a, b) => {
      const pinDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
      if (pinDiff !== 0) return pinDiff;
      return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
    });

    const tKey = todayKey();
    const allTags = Array.from(new Set(allNotes.flatMap((n) => n.tags || [])));
    const q = state.search.trim().toLowerCase();

    const filtered = allNotes.filter((n) => {
      if (state.filter === "pinned" && !n.pinned) return false;
      if (state.filter === "checklist" && !n.checklistMode) return false;
      if (state.filter === "reminder" && !n.remindMe) return false;
      if (state.filter === "today" && !doesNoteMatchDate(n, tKey)) return false;
      if (state.selectedTag && !(n.tags || []).includes(state.selectedTag)) return false;
      if (q) {
        const hay = [
          n.title,
          n.body,
          (n.tags || []).join(" "),
          (n.checklist || []).map((c) => c.text).join(" ")
        ].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const digest = getDigestConfig();
    const bannerHtml = renderStatusBannerHtml();

    root.innerHTML = `
      <div class="space-y-3.5">
        <div id="oneoraNotesStatusBanner" class="${bannerHtml ? "" : "hidden"}">${bannerHtml}</div>

        <!-- Top Toolbar Card: New Note + Search + Digest Bar -->
        <div class="pastel-stage3-card p-4 sm:p-5 space-y-3.5">
          <div class="flex items-center justify-between gap-2.5">
            <div>
              <h3 class="text-base sm:text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Notes &amp; Checklists</h3>
              <p class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA] tabular-nums">${allNotes.length} saved · ${allNotes.filter((n) => n.remindMe).length} with reminders</p>
            </div>
            <button type="button" id="oneoraNewNoteBtn" class="px-4 py-2.5 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[44px] shadow-sm flex items-center gap-1.5 transition">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>New Note</span>
            </button>
          </div>

          <!-- Search Box -->
          <div class="relative">
            <input type="search" id="oneoraNotesSearchInput" value="${escHtml(state.search)}" placeholder="Search notes, checklists, or tags..." class="pastel-pill-input w-full !pl-9 text-xs font-semibold" />
            <svg class="w-4 h-4 text-[#5C506B] dark:text-[#C5B9DA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          </div>

          <!-- Filter Pills (Max 3 per row on mobile) & Wrapped Tags -->
          <div class="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5">
            ${[
              { id: "all", label: "All" },
              { id: "today", label: "Today" },
              { id: "reminder", label: "Reminders" },
              { id: "pinned", label: "Pinned" },
              { id: "checklist", label: "Checklists" }
            ].map((f) => `
              <button type="button" data-note-filter="${f.id}" class="px-3 py-1.5 rounded-full text-[11px] font-extrabold whitespace-nowrap text-center min-h-[36px] transition ${state.filter === f.id && !state.selectedTag ? "bg-[#5B3FD0] text-white shadow-xs" : "bg-[var(--oneora-bg)] text-[#5C506B] dark:text-[#C5B9DA] border border-[var(--oneora-border)]"}">${f.label}</button>
            `).join("")}
          </div>
          ${allTags.length ? `
          <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
            ${allTags.map((tag) => `
              <button type="button" data-note-tag-filter="${escHtml(tag)}" class="px-3 py-1 rounded-full text-[11px] font-extrabold whitespace-nowrap min-h-[32px] transition ${state.selectedTag === tag ? "bg-[#9A5200] text-white shadow-xs" : "bg-[#EFEAFF] dark:bg-[#2F244D] text-[#3E26A0] dark:text-[#E4D9FF]"}">#${escHtml(tag)}</button>
            `).join("")}
          </div>
          ` : ""}

          <!-- Daily Digest Bar (Default 08:00, Can Be Turned Off) -->
          <div class="pastel-inset-tile p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-8 h-8 rounded-xl bg-[#E4D9FF] dark:bg-[#2F244D] text-[#5B3FD0] dark:text-[#CBBBFF] flex items-center justify-center shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
              </span>
              <div class="min-w-0">
                <p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">Daily Digest</p>
                <p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA] truncate">Today's notes &amp; reminders</p>
              </div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <input type="time" id="oneoraDigestTimeInput" value="${escHtml(digest.time)}" ${digest.enabled ? "" : "disabled"} aria-label="Daily digest time" class="px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] text-xs font-bold tabular-nums ${digest.enabled ? "" : "opacity-45"}" />
              <label class="inline-flex items-center gap-1.5 cursor-pointer min-h-[36px]">
                <input type="checkbox" id="oneoraDigestToggle" ${digest.enabled ? "checked" : ""} class="w-5 h-5 accent-[#5B3FD0] rounded" />
                <span class="text-[11px] font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF]">${digest.enabled ? "On" : "Off"}</span>
              </label>
            </div>
          </div>
        </div>

        <!-- Notes Cards Grid -->
        ${filtered.length ? `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${filtered.map((n) => renderNoteCardHtml(n)).join("")}
          </div>
        ` : `
          <div class="pastel-stage3-card p-6 text-center space-y-2.5">
            <p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">${allNotes.length ? "No matching notes" : "No notes yet"}</p>
            <p class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">${allNotes.length ? "Try clearing search or switching filter pills." : "Create colour-coded notes, checklists, and timed reminders offline."}</p>
            <button type="button" id="oneoraEmptyNewNoteBtn" class="px-4 py-2 rounded-full bg-[#5B3FD0] text-white text-xs font-extrabold min-h-[40px]">+ Create Note</button>
          </div>
        `}
      </div>
    `;

    bindNotesUiEvents(root);
  }

  function renderNoteCardHtml(n) {
    const colorObj = NOTE_COLORS.find((c) => c.key === n.color) || NOTE_COLORS[0];
    const doneCount = n.checklistMode ? (n.checklist || []).filter((c) => c.done).length : 0;
    const totalCount = n.checklistMode ? (n.checklist || []).length : 0;
    const remLabel = n.remindMe && (n.remindDate || n.dateKey)
      ? `${n.remindDate || n.dateKey} · ${n.remindTime || "09:00"}${n.repeat && n.repeat !== "none" ? ` · ${n.repeat}` : ""}`
      : n.dateKey
        ? n.dateKey
        : "";

    return `
      <article class="oneora-note-card ${colorObj.bg} rounded-[24px] border border-[var(--oneora-border)] p-4 flex flex-col justify-between gap-3 transition" data-note-card="${escHtml(n.id)}">
        <div class="space-y-2 min-w-0">
          <div class="flex items-start justify-between gap-2">
            <button type="button" data-note-open="${escHtml(n.id)}" class="min-w-0 flex-1 text-left focus:outline-none">
              <h4 class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] leading-snug line-clamp-2">${escHtml(n.title || "Untitled Note")}</h4>
            </button>
            <button type="button" data-note-pin="${escHtml(n.id)}" aria-label="${n.pinned ? "Unpin note" : "Pin note"}" title="${n.pinned ? "Pinned" : "Pin note"}" class="w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition ${n.pinned ? "bg-[#5B3FD0] text-white" : "bg-white/70 dark:bg-[#17131F]/60 text-[#5C506B] dark:text-[#C5B9DA]"}">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="${n.pinned ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.2"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>
            </button>
          </div>

          ${n.checklistMode ? `
            <div class="space-y-1.5 pt-0.5">
              ${(n.checklist || []).slice(0, 5).map((item, idx) => `
                <label class="flex items-center gap-2 text-xs font-semibold text-[#2B2236] dark:text-[#F5EEFF] cursor-pointer min-h-[28px]">
                  <input type="checkbox" data-card-check="${escHtml(n.id)}:${idx}" ${item.done ? "checked" : ""} class="w-4 h-4 accent-[#5B3FD0] rounded shrink-0" />
                  <span class="truncate ${item.done ? "line-through opacity-55" : ""}">${escHtml(item.text)}</span>
                </label>
              `).join("")}
              ${totalCount > 5 ? `<button type="button" data-note-open="${escHtml(n.id)}" class="text-[11px] font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF]">+${totalCount - 5} more items (${doneCount}/${totalCount} done)</button>` : ""}
            </div>
          ` : `
            <button type="button" data-note-open="${escHtml(n.id)}" class="block w-full text-left focus:outline-none">
              <p class="text-xs text-[#42335C] dark:text-[#D6CAF0] line-clamp-4 whitespace-pre-line leading-relaxed">${escHtml(n.body || "")}</p>
            </button>
          `}

          ${(n.tags && n.tags.length) || remLabel ? `
            <div class="flex flex-wrap items-center gap-1.5 pt-1">
              ${remLabel ? `
                <button type="button" data-note-open="${escHtml(n.id)}" class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${n.remindMe ? "bg-[#5B3FD0]/12 dark:bg-[#5B3FD0]/35 text-[#3E26A0] dark:text-[#E4D9FF]" : "bg-white/75 dark:bg-[#17131F]/65 text-[#5C506B] dark:text-[#C5B9DA]"}">
                  ${n.remindMe ? `<svg class="w-3 h-3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/></svg>` : ""}
                  <span>${escHtml(remLabel)}</span>
                </button>
              ` : ""}
              ${(n.tags || []).map((t) => `<span class="px-2 py-0.5 rounded-full bg-white/70 dark:bg-[#17131F]/60 text-[10px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">#${escHtml(t)}</span>`).join("")}
            </div>
          ` : ""}
        </div>

        <div class="flex items-center justify-between gap-2 pt-2 border-t border-black/8 dark:border-white/10">
          <button type="button" data-note-open="${escHtml(n.id)}" class="text-[11px] font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF] py-1">Edit</button>
          <div class="flex items-center gap-1.5">
            <button type="button" data-note-pdf="${escHtml(n.id)}" class="px-2.5 py-1 rounded-full bg-white/80 dark:bg-[#17131F]/70 text-[11px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF] min-h-[32px]">PDF</button>
            <button type="button" data-note-del="${escHtml(n.id)}" class="px-2.5 py-1 rounded-full bg-[#FFD6D6]/85 dark:bg-[#3D212B] text-[11px] font-extrabold text-[#8E1B3B] dark:text-[#FDA4AF] min-h-[32px]">Delete</button>
          </div>
        </div>
      </article>
    `;
  }

  function bindNotesUiEvents(root) {
    bindStatusBannerEvents(root);

    const newBtn = root.querySelector("#oneoraNewNoteBtn");
    const emptyNewBtn = root.querySelector("#oneoraEmptyNewNoteBtn");
    if (newBtn) newBtn.addEventListener("click", () => openNoteEditorModal(null));
    if (emptyNewBtn) emptyNewBtn.addEventListener("click", () => openNoteEditorModal(null));

    const searchInp = root.querySelector("#oneoraNotesSearchInput");
    if (searchInp) {
      searchInp.addEventListener("input", () => {
        state.search = searchInp.value;
        const caret = searchInp.selectionStart;
        renderNotesUi();
        const nextInp = document.getElementById("oneoraNotesSearchInput");
        if (nextInp) {
          nextInp.focus();
          try { nextInp.setSelectionRange(caret, caret); } catch (e) {}
        }
      });
    }

    root.querySelectorAll("[data-note-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filter = btn.getAttribute("data-note-filter") || "all";
        state.selectedTag = "";
        haptic("light");
        renderNotesUi();
      });
    });

    root.querySelectorAll("[data-note-tag-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tag = btn.getAttribute("data-note-tag-filter") || "";
        state.selectedTag = state.selectedTag === tag ? "" : tag;
        haptic("light");
        renderNotesUi();
      });
    });

    const digestToggle = root.querySelector("#oneoraDigestToggle");
    const digestTime = root.querySelector("#oneoraDigestTimeInput");
    if (digestToggle) {
      digestToggle.addEventListener("change", () => {
        const nextEnabled = digestToggle.checked;
        saveDigestConfig({ enabled: nextEnabled });
        if (nextEnabled) {
          maybeAskNotificationPermissionOnFirstReminder(() => {
            syncDailyDigestAlarm();
          });
        } else {
          syncDailyDigestAlarm();
        }
        toast("Daily Digest", nextEnabled ? `Scheduled daily at ${getDigestConfig().time}.` : "Daily digest turned off.");
        renderNotesUi();
      });
    }
    if (digestTime) {
      digestTime.addEventListener("change", () => {
        const val = digestTime.value || "08:00";
        saveDigestConfig({ time: val, lastWebDate: "" });
        syncDailyDigestAlarm();
        toast("Digest Time Updated", `Today's notes & reminders digest set for ${val}.`, "success");
      });
    }

    root.querySelectorAll("[data-note-open]").forEach((el) => {
      el.addEventListener("click", () => {
        const id = el.getAttribute("data-note-open");
        const note = getNotes().find((n) => n.id === id);
        if (note) openNoteEditorModal(note);
      });
    });

    root.querySelectorAll("[data-note-pin]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        togglePinById(el.getAttribute("data-note-pin"));
      });
    });

    root.querySelectorAll("[data-note-pdf]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const note = getNotes().find((n) => n.id === el.getAttribute("data-note-pdf"));
        if (note) exportNoteToPdf(note);
      });
    });

    root.querySelectorAll("[data-note-del]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        deleteNoteById(el.getAttribute("data-note-del"));
      });
    });

    root.querySelectorAll("[data-card-check]").forEach((chk) => {
      chk.addEventListener("change", (e) => {
        e.stopPropagation();
        const parts = (chk.getAttribute("data-card-check") || "").split(":");
        if (parts.length === 2) {
          toggleCardChecklistItem(parts[0], parseInt(parts[1], 10));
        }
      });
    });
  }

  function startWebWatcher() {
    if (state.webTimer) clearInterval(state.webTimer);
    state.webTimer = setInterval(() => {
      if (hasNativeBridge()) return; // Native AlarmManager handles background notifications on Android
      const now = Date.now();
      const tKey = todayKey();
      const notes = getNotes();
      notes.forEach((n) => {
        if (!n.remindMe || !doesNoteMatchDate(n, tKey)) return;
        const trigMs = parseTriggerMs(tKey, n.remindTime || "09:00");
        const fireKey = `${n.id}:${tKey}:${n.remindTime}`;
        if (trigMs <= now && now - trigMs < 120000 && !state.firedWebKeys.has(fireKey)) {
          state.firedWebKeys.add(fireKey);
          const bodyLine = getFirstLineForNotification(n);
          toast(`Reminder: ${n.title || "Note"}`, bodyLine, "info");
          if ("Notification" in global && Notification.permission === "granted") {
            try {
              const notif = new Notification(n.title || "ONEORA Note", {
                body: bodyLine,
                icon: "./pwa-192x192.png"
              });
              notif.onclick = () => {
                try { global.focus(); } catch (e) {}
                openSpecificNote(n.id);
              };
            } catch (e) {}
          }
        }
      });

      const digest = getDigestConfig();
      if (digest.enabled && digest.lastWebDate !== tKey) {
        const dMs = parseTriggerMs(tKey, digest.time);
        if (dMs <= now && now - dMs < 3600000) {
          saveDigestConfig({ lastWebDate: tKey });
          const summary = buildDigestSummary();
          toast("Today's notes and reminders", summary, "info");
          if ("Notification" in global && Notification.permission === "granted") {
            try {
              const notif = new Notification("Today's notes and reminders", {
                body: summary,
                icon: "./pwa-192x192.png"
              });
              notif.onclick = () => {
                try { global.focus(); } catch (e) {}
                openSpecificNote("", "today");
              };
            } catch (e) {}
          }
        }
      }
    }, 20000);
  }

  function init() {
    renderNotesUi();
    renderHomeTodayChips();
    refreshAllStatusBanners();
    syncAllNoteAlarms();
    startWebWatcher();

    global.addEventListener("oneora:notifperm", () => {
      refreshAllStatusBanners();
      syncAllNoteAlarms();
      renderNotesUi();
    });
    global.addEventListener("focus", () => {
      refreshAllStatusBanners();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        refreshAllStatusBanners();
        renderHomeTodayChips();
      }
    });
  }

  global.openOneoraNote = function (noteId) {
    openSpecificNote(noteId);
  };

  global.openOneoraNotificationTarget = function (tool, noteId) {
    if (tool === "oneoraDigest" || noteId === "__digest__") {
      openSpecificNote("", "today");
      return true;
    }
    if (tool === "oneoraNote" && noteId) {
      openSpecificNote(noteId);
      return true;
    }
    if (tool && typeof global.openOneoraTool === "function") {
      global.openOneoraTool(tool, noteId ? { noteId } : {});
      return true;
    }
    return false;
  };

  global.OneoraNotes = {
    init,
    render: renderNotesUi,
    renderHomeTodayChips,
    refreshAllStatusBanners,
    getNotes,
    doesNoteMatchDate,
    getFirstLineForNotification,
    openNote: openSpecificNote,
    openEditor: openNoteEditorModal,
    openTroubleshooter: openReminderTroubleshootModal,
    maybeAskNotificationPermissionOnFirstReminder,
    getReminderHealth,
    renderStatusBannerHtml,
    bindStatusBannerEvents,
    syncDailyDigestAlarm,
    syncAllNoteAlarms
  };

  document.addEventListener("DOMContentLoaded", init);
})(window);
