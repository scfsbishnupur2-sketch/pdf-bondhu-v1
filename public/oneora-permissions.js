/* ==========================================================================
   ONEORA — Stage 11 Contextual Pre-Permission Explanation Bottom Sheet
   Supports: camera · location · notifications
   - Full EN / BN / HI trilingual support via OneoraI18n (with inline fallbacks)
   - Checks real permission state before showing; never prompts if already granted
   - Max 2 "Not now" dismissals per permission (no nagging)
   - Calm non-error fallback & Open Settings guidance when permanently blocked
   - Registered with OneoraNav (Back button) & OneoraSheets (Spring drag)
   ========================================================================== */
(function (global) {
  "use strict";

  var STORE_KEY = "oneora_perm_asked_v1";
  var MAX_NAGS = 2;
  var SHEET_ID = "oneoraPermSheet";

  var FALLBACK_COPY = {
    en: {
      continueBtn: "Continue",
      notNowBtn: "Not now",
      openSettingsBtn: "Open Settings",
      cameraTitle: "Camera access",
      cameraWhy: "to scan documents and take photos.",
      cameraBlocked: "Camera access is turned off in settings. You can still upload photos from your gallery anytime.",
      locationTitle: "Location access",
      locationWhy: "to stamp your photos with place and coordinates.",
      locationBlocked: "Location access is turned off in settings. You can still type the place name manually.",
      notificationsTitle: "Reminder notifications",
      notificationsWhy: "so your reminders can ring on time.",
      notificationsBlocked: "Notifications are turned off in settings. In-app reminders remain active inside ONEORA.",
      microphoneTitle: "Microphone access",
      microphoneWhy: "to turn your voice into notes and reminders on your device.",
      microphoneBlocked: "Microphone access is turned off in settings. You can still type or use your keyboard's voice mic.",
      settingsGuide: "Open App Settings → Permissions to allow access anytime.",
      badge: "Privacy first · On-device"
    },
    bn: {
      continueBtn: "চালিয়ে যান",
      notNowBtn: "এখন নয়",
      openSettingsBtn: "সেটিংস খুলুন",
      cameraTitle: "ক্যামেরা অনুমতি",
      cameraWhy: "নথি স্ক্যান ও ছবি তোলার জন্য।",
      cameraBlocked: "সেটিংসে ক্যামেরা বন্ধ আছে। আপনি গ্যালারি থেকে ছবি আপলোড করে কাজ চালিয়ে যেতে পারেন।",
      locationTitle: "লোকেশন অনুমতি",
      locationWhy: "ছবিতে স্থান ও কো-অর্ডিনেট স্ট্যাম্প করার জন্য।",
      locationBlocked: "সেটিংসে লোকেশন বন্ধ আছে। আপনি চাইলে নিজেই স্থানের নাম লিখে দিতে পারেন।",
      notificationsTitle: "রিমাইন্ডার নোটিফিকেশন",
      notificationsWhy: "যাতে আপনার রিমাইন্ডার সঠিক সময়ে বাজতে পারে।",
      notificationsBlocked: "সেটিংসে নোটিফিকেশন বন্ধ আছে। অ্যাপের ভেতরে ইন-অ্যাপ রিমাইন্ডার সক্রিয় থাকবে।",
      microphoneTitle: "মাইক্রোফোন অনুমতি",
      microphoneWhy: "কণ্ঠস্বর থেকে নোট ও রিমাইন্ডার লেখার জন্য।",
      microphoneBlocked: "সেটিংসে মাইক্রোফোন বন্ধ আছে। আপনি টাইপ করতে বা কিবোর্ডের ভয়েস মাইক ব্যবহার করতে পারেন।",
      settingsGuide: "যেকোনো সময় অনুমতি দিতে অ্যাপ সেটিংস → পারমিশন খুলুন।",
      badge: "গোপনীয়তা সুরক্ষিত · অন-ডিভাইস"
    },
    hi: {
      continueBtn: "आगे बढ़ें",
      notNowBtn: "अभी नहीं",
      openSettingsBtn: "सेटिंग्स खोलें",
      cameraTitle: "कैमरा अनुमति",
      cameraWhy: "दस्तावेज़ स्कैन करने और फ़ोटो लेने के लिए।",
      cameraBlocked: "सेटिंग्स में कैमरा बंद है। आप गैलरी से फ़ोटो अपलोड करके काम जारी रख सकते हैं।",
      locationTitle: "लोकेशन अनुमति",
      locationWhy: "आपकी फ़ोटो पर स्थान और कोऑर्डिनेट्स लगाने के लिए।",
      locationBlocked: "सेटिंग्स में लोकेशन बंद है। आप चाहें तो स्थान का नाम खुद टाइप कर सकते हैं।",
      notificationsTitle: "रिमाइंडर नोटिफिकेशन",
      notificationsWhy: "ताकि आपके रिमाइंडर समय पर बज सकें।",
      notificationsBlocked: "सेटिंग्स में नोटिफिकेशन बंद है। ऐप के अंदर रिमाइंडर सक्रिय रहेंगे।",
      microphoneTitle: "माइक्रोफ़ोन अनुमति",
      microphoneWhy: "आपकी आवाज़ से नोट्स और रिमाइंडर लिखने के लिए।",
      microphoneBlocked: "सेटिंग्स में माइक्रोफ़ोन बंद है। आप टाइप कर सकते हैं या कीबोर्ड का वॉइस माइक उपयोग कर सकते हैं।",
      settingsGuide: "कभी भी अनुमति देने के लिए ऐप सेटिंग्स → परमिशन खोलें।",
      badge: "प्राइवेसी सुरक्षित · ऑन-ডিवाइस"
    }
  };

  var ICONS = {
    camera: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>',
    location: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    notifications: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
    microphone: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>'
  };

  var activeSheet = null;
  var activeResolve = null;

  function getLang() {
    try {
      if (global.OneoraI18n && typeof global.OneoraI18n.getLang === "function") {
        var l = global.OneoraI18n.getLang();
        if (l === "bn" || l === "hi" || l === "en") return l;
      }
      var stored = localStorage.getItem("oneora_lang_v2");
      if (stored === "bn" || stored === "hi" || stored === "en") return stored;
    } catch (e) {}
    return "en";
  }

  function tr(key) {
    var lang = getLang();
    var i18nKey = "perm_" + key;
    try {
      if (global.OneoraI18n && typeof global.OneoraI18n.t === "function") {
        var val = global.OneoraI18n.t(i18nKey, "");
        if (val && val !== i18nKey) return val;
      }
    } catch (e) {}
    var dict = FALLBACK_COPY[lang] || FALLBACK_COPY.en;
    return dict[key] || FALLBACK_COPY.en[key] || key;
  }

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveStore(data) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(data || {}));
    } catch (e) {}
  }

  function getAskCount(kind) {
    var st = loadStore();
    return Number(st[kind] || 0) || 0;
  }

  function incrementAskCount(kind) {
    var st = loadStore();
    st[kind] = (Number(st[kind] || 0) || 0) + 1;
    saveStore(st);
  }

  function resetAskCounts(kind) {
    if (!kind) {
      saveStore({});
      return;
    }
    var st = loadStore();
    delete st[kind];
    saveStore(st);
  }

  function fireHaptic(kind) {
    try {
      if (typeof global.haptic === "function") global.haptic(kind || "light");
    } catch (e) {}
  }

  function getState(kind) {
    return new Promise(function (resolve) {
      var bridge = global.AndroidBridge;
      try {
        if (kind === "notifications") {
          if (bridge && typeof bridge.areNotificationsEnabled === "function") {
            var enabled = Boolean(bridge.areNotificationsEnabled());
            if (enabled) {
              resolve("granted");
              return;
            }
            var shouldRat = typeof bridge.shouldShowNotificationRationale === "function"
              ? Boolean(bridge.shouldShowNotificationRationale())
              : true;
            if (getAskCount("notifications") > 0 && !shouldRat) {
              resolve("denied");
              return;
            }
            resolve("prompt");
            return;
          }
          if ("Notification" in global && global.Notification) {
            var np = global.Notification.permission;
            resolve(np === "granted" ? "granted" : np === "denied" ? "denied" : "prompt");
            return;
          }
          resolve("unsupported");
          return;
        }

        if (kind === "camera" && bridge) {
          if (typeof bridge.hasCameraPermission === "function" && Boolean(bridge.hasCameraPermission())) {
            resolve("granted");
            return;
          }
          if (getAskCount("camera") > 0 && typeof bridge.shouldShowPermissionRationale === "function" && !bridge.shouldShowPermissionRationale("camera")) {
            resolve("denied");
            return;
          }
          resolve("prompt");
          return;
        }

        if (kind === "location" && bridge) {
          if (typeof bridge.hasLocationPermission === "function" && Boolean(bridge.hasLocationPermission())) {
            resolve("granted");
            return;
          }
          if (getAskCount("location") > 0 && typeof bridge.shouldShowPermissionRationale === "function" && !bridge.shouldShowPermissionRationale("location")) {
            resolve("denied");
            return;
          }
          resolve("prompt");
          return;
        }

        if (kind === "microphone" && bridge) {
          if (typeof bridge.hasMicPermission === "function" && Boolean(bridge.hasMicPermission())) {
            resolve("granted");
            return;
          }
          if (getAskCount("microphone") > 0 && typeof bridge.shouldShowPermissionRationale === "function" && !bridge.shouldShowPermissionRationale("microphone")) {
            resolve("denied");
            return;
          }
          resolve("prompt");
          return;
        }

        var permName = kind === "location" ? "geolocation" : kind === "camera" ? "camera" : kind === "microphone" ? "microphone" : "";
        if (permName && global.navigator && global.navigator.permissions && typeof global.navigator.permissions.query === "function") {
          global.navigator.permissions.query({ name: permName }).then(function (status) {
            if (status && (status.state === "granted" || status.state === "denied" || status.state === "prompt")) {
              resolve(status.state);
            } else {
              resolve("prompt");
            }
          }).catch(function () {
            resolve("prompt");
          });
          return;
        }
      } catch (e) {}
      resolve("prompt");
    });
  }

  function openSystemSettings(kind) {
    var bridge = global.AndroidBridge;
    try {
      if (kind === "notifications" && bridge && typeof bridge.openNotificationSettings === "function") {
        bridge.openNotificationSettings();
        return true;
      }
      if (bridge && typeof bridge.openAppSettings === "function") {
        bridge.openAppSettings();
        return true;
      }
    } catch (e) {}
    return false;
  }

  function closeSheet(result) {
    if (global.OneoraNav && typeof global.OneoraNav.remove === "function") {
      global.OneoraNav.remove("sheet:" + SHEET_ID);
    }
    var sheet = activeSheet || document.getElementById(SHEET_ID);
    var resFn = activeResolve;
    activeSheet = null;
    activeResolve = null;

    if (sheet) {
      if (global.OneoraSheets && typeof global.OneoraSheets.close === "function") {
        global.OneoraSheets.close(sheet, function () {
          try { sheet.remove(); } catch (e) {}
          if (typeof resFn === "function") resFn(result);
        });
        return;
      }
      try { sheet.remove(); } catch (e) {}
    }
    if (typeof resFn === "function") resFn(result);
  }

  function openSheet(kind, state, opts) {
    opts = opts || {};
    if (activeSheet) {
      closeSheet({ action: "dismiss", state: state });
    }

    var isBlocked = state === "denied";
    var titleKey = kind === "camera"
      ? "cameraTitle"
      : kind === "location"
        ? "locationTitle"
        : kind === "microphone"
          ? "microphoneTitle"
          : "notificationsTitle";
    var bodyKey = isBlocked
      ? (kind === "camera"
          ? "cameraBlocked"
          : kind === "location"
            ? "locationBlocked"
            : kind === "microphone"
              ? "microphoneBlocked"
              : "notificationsBlocked")
      : (kind === "camera"
          ? "cameraWhy"
          : kind === "location"
            ? "locationWhy"
            : kind === "microphone"
              ? "microphoneWhy"
              : "notificationsWhy");
    var iconBg = kind === "camera"
      ? "bg-[#D6E8FF] dark:bg-[#1D2B44] text-[#1D4ED8] dark:text-[#BFDBFE]"
      : kind === "location"
        ? "bg-[#CFF3E2] dark:bg-[#1B362E] text-[#0F5137] dark:text-[#A7F3D0]"
        : kind === "microphone"
          ? "bg-[#FFE7C2] dark:bg-[#3D2E1D] text-[#824709] dark:text-[#FFE0B2]"
          : "bg-[#E4D9FF] dark:bg-[#2F244D] text-[#5B3FD0] dark:text-[#CBBBFF]";
    var canOpenSettings = Boolean(
      global.AndroidBridge &&
      (typeof global.AndroidBridge.openAppSettings === "function" ||
        (kind === "notifications" && typeof global.AndroidBridge.openNotificationSettings === "function"))
    );

    return new Promise(function (resolve) {
      activeResolve = resolve;
      var sheet = document.createElement("div");
      sheet.id = SHEET_ID;
      sheet.className = "fixed inset-0 z-[155] flex items-end sm:items-center justify-center";
      sheet.setAttribute("role", "dialog");
      sheet.setAttribute("aria-modal", "true");
      sheet.setAttribute("aria-labelledby", "oneoraPermSheetTitle");
      sheet.innerHTML =
        '<div data-sheet-backdrop="1" class="absolute inset-0 bg-[#2B2236]/50 dark:bg-black/75 backdrop-blur-xs"></div>' +
        '<div data-sheet-panel="1" class="relative z-10 w-full max-w-md bg-white dark:bg-[#221C2E] text-[#2B2236] dark:text-[#F5EEFF] rounded-t-[30px] sm:rounded-[30px] border border-[var(--oneora-border)] p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl space-y-4">' +
          '<div class="oneora-sheet-handle w-10 h-1.5 rounded-full bg-[#2B2236]/15 dark:bg-[#F5EEFF]/20 mx-auto sm:hidden"></div>' +
          '<div class="flex items-start gap-3.5">' +
            '<div class="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ' + iconBg + '">' +
              (ICONS[kind] || ICONS.notifications) +
            '</div>' +
            '<div class="min-w-0 flex-1">' +
              '<p class="text-[11px] font-extrabold uppercase tracking-wider text-[#5B3FD0] dark:text-[#CBBBFF]">' + tr("badge") + '</p>' +
              '<h3 id="oneoraPermSheetTitle" class="text-lg font-extrabold leading-snug mt-0.5">' + (opts.title || tr(titleKey)) + '</h3>' +
            '</div>' +
          '</div>' +
          '<p class="text-sm font-medium text-[#5C506B] dark:text-[#C5B9DA] leading-relaxed">' +
            (opts.reason || tr(bodyKey)) +
          '</p>' +
          (isBlocked
            ? '<p class="text-xs font-semibold text-[#5C506B] dark:text-[#C5B9DA] bg-[#FFF7EE] dark:bg-[#17131F] border border-[var(--oneora-border)] rounded-2xl px-3.5 py-2.5">' + tr("settingsGuide") + '</p>'
            : '') +
          '<div class="space-y-2 pt-1">' +
            (isBlocked
              ? (canOpenSettings
                  ? '<button type="button" id="oneoraPermOpenSettingsBtn" class="w-full min-h-[48px] rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-sm font-extrabold shadow-md transition">' + tr("openSettingsBtn") + '</button>'
                  : '')
              : '<button type="button" id="oneoraPermContinueBtn" class="w-full min-h-[48px] rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-sm font-extrabold shadow-md transition">' + tr("continueBtn") + '</button>') +
            '<button type="button" id="oneoraPermNotNowBtn" class="w-full min-h-[46px] rounded-full bg-[#FFF7EE] dark:bg-[#17131F] border border-[var(--oneora-border)] text-[#5C506B] dark:text-[#C5B9DA] text-sm font-extrabold transition">' + tr("notNowBtn") + '</button>' +
          '</div>' +
        '</div>';

      document.body.appendChild(sheet);
      activeSheet = sheet;

      if (global.OneoraSheets && typeof global.OneoraSheets.open === "function") {
        global.OneoraSheets.open(sheet, {
          silent: false,
          onClose: function () { closeSheet({ action: "dismiss", state: state }); }
        });
      } else if (global.OneoraNav && typeof global.OneoraNav.push === "function") {
        global.OneoraNav.push("sheet:" + SHEET_ID, function () {
          closeSheet({ action: "dismiss", state: state });
        }, { kind: "sheet", elementId: SHEET_ID });
      }

      var backdrop = sheet.querySelector("[data-sheet-backdrop]");
      if (backdrop) {
        backdrop.addEventListener("click", function () {
          fireHaptic("light");
          incrementAskCount(kind);
          closeSheet({ action: "dismiss", state: state });
        });
      }

      var notNowBtn = sheet.querySelector("#oneoraPermNotNowBtn");
      if (notNowBtn) {
        notNowBtn.addEventListener("click", function () {
          fireHaptic("light");
          incrementAskCount(kind);
          closeSheet({ action: "dismiss", state: state });
        });
      }

      var continueBtn = sheet.querySelector("#oneoraPermContinueBtn");
      if (continueBtn) {
        continueBtn.addEventListener("click", function () {
          fireHaptic("select");
          incrementAskCount(kind);
          closeSheet({ action: "continue", state: state });
        });
      }

      var settingsBtn = sheet.querySelector("#oneoraPermOpenSettingsBtn");
      if (settingsBtn) {
        settingsBtn.addEventListener("click", function () {
          fireHaptic("select");
          openSystemSettings(kind);
          closeSheet({ action: "settings", state: state });
        });
      }
    });
  }

  function explain(kind, opts) {
    opts = opts || {};
    return getState(kind).then(function (state) {
      if (state === "granted") {
        return { proceed: true, state: "granted", shown: false };
      }
      if (state === "unsupported") {
        return { proceed: false, state: "unsupported", shown: false };
      }
      if (!opts.force && getAskCount(kind) >= MAX_NAGS && state !== "denied") {
        return { proceed: false, state: state, shown: false, capped: true };
      }
      return openSheet(kind, state, opts).then(function (res) {
        return {
          proceed: res && res.action === "continue",
          state: state,
          action: (res && res.action) || "dismiss",
          shown: true
        };
      });
    });
  }

  function request(kind, opts) {
    opts = opts || {};
    return explain(kind, opts).then(function (exp) {
      if (!exp.proceed) {
        return { granted: exp.state === "granted", state: exp.state, action: exp.action || "skipped", capped: Boolean(exp.capped) };
      }
      if (exp.state === "granted") {
        return { granted: true, state: "granted", action: "already_granted" };
      }

      if (kind === "notifications") {
        var bridge = global.AndroidBridge;
        if (bridge && typeof bridge.requestNotificationPermission === "function") {
          try {
            bridge.requestNotificationPermission();
            return { granted: false, state: "requested_native", action: "continue" };
          } catch (e) {}
        }
        if ("Notification" in global && typeof global.Notification.requestPermission === "function") {
          return Promise.resolve(global.Notification.requestPermission()).then(function (perm) {
            return { granted: perm === "granted", state: perm, action: "continue" };
          }).catch(function () {
            return { granted: false, state: "denied", action: "error" };
          });
        }
        return { granted: false, state: "unsupported", action: "error" };
      }

      return { granted: true, state: "continue", action: "continue" };
    });
  }

  global.OneoraPermissions = {
    MAX_NAGS: MAX_NAGS,
    getState: getState,
    explain: explain,
    request: request,
    openSheet: openSheet,
    closeSheet: closeSheet,
    openSystemSettings: openSystemSettings,
    resetAskCounts: resetAskCounts,
    getAskCount: getAskCount
  };
})(window);
