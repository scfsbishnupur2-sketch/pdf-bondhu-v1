(function(global) {
  "use strict";

  var BMI_HIST_KEY = "oneora_health_bmi_v1";
  var BMR_PREF_KEY = "oneora_health_bmr_v1";
  var WATER_STORE_KEY = "oneora_health_water_v1";
  var PLANNER_WATER_KEY = "oneoraWaterTracker_v1";
  var PLANNER_ITEMS_KEY = "oneoraPlannerItems_v1";

  var activeTab = "hub"; // hub | bmi | bmr | water
  var mounted = false;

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

  function haptic(ms) {
    if (typeof global.haptic === "function") global.haptic(ms || "light");
  }

  function showToast(t, m, tp) {
    try { if (global.utils && typeof global.utils.showToast === "function") global.utils.showToast(t, m || "", tp || "info"); } catch (e) {}
  }

  function todayKey() {
    var d = new Date();
    var p = function(n) { return n < 10 ? "0" + n : String(n); };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  // =========================================================================
  // 1. BMI CALCULATOR
  // =========================================================================
  var bmiState = { unit: "metric", cm: 170, kg: 68, ft: 5, inch: 7, lb: 150 };

  function computeBmi() {
    var hM = bmiState.unit === "metric"
      ? (Number(bmiState.cm) || 170) / 100
      : ((Number(bmiState.ft) || 5) * 12 + (Number(bmiState.inch) || 0)) * 0.0254;
    var wKg = bmiState.unit === "metric"
      ? (Number(bmiState.kg) || 68)
      : (Number(bmiState.lb) || 150) * 0.453592;
    if (hM <= 0.4 || wKg <= 10) return { bmi: 0, cat: "—", color: "#5C506B", minW: 0, maxW: 0 };
    var bmi = wKg / (hM * hM);
    var cat = "Normal", color = "#059669";
    if (bmi < 18.5) { cat = tr("healthBmiUnder", "Underweight"); color = "#0891B2"; }
    else if (bmi < 25) { cat = tr("healthBmiNormal", "Normal Range"); color = "#059669"; }
    else if (bmi < 30) { cat = tr("healthBmiOver", "Overweight"); color = "#D97706"; }
    else { cat = tr("healthBmiObese", "Obese Range"); color = "#E11D48"; }
    return {
      bmi: bmi,
      cat: cat,
      color: color,
      minW: 18.5 * hM * hM,
      maxW: 24.9 * hM * hM
    };
  }

  function renderBmiPanel(host) {
    var r = computeBmi();
    var pct = clamp((r.bmi - 12) / 28, 0, 1);
    var hist = loadJson(BMI_HIST_KEY, []);

    host.innerHTML =
      '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
        '<div class="p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4">' +
          '<div class="flex items-center justify-between">' +
            '<span class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">Units</span>' +
            '<div class="flex gap-1.5">' +
              '<button type="button" data-bmi-u="metric" class="min-h-[40px] px-3 rounded-xl border text-xs font-extrabold ' + (bmiState.unit === "metric" ? 'bg-[#0D9488] text-white border-[#0D9488]' : 'border-[var(--oneora-border)]') + '">cm / kg</button>' +
              '<button type="button" data-bmi-u="imperial" class="min-h-[40px] px-3 rounded-xl border text-xs font-extrabold ' + (bmiState.unit === "imperial" ? 'bg-[#0D9488] text-white border-[#0D9488]' : 'border-[var(--oneora-border)]') + '">ft / lb</button>' +
            '</div>' +
          '</div>' +
          (bmiState.unit === "metric"
            ? '<div class="grid grid-cols-2 gap-3">' +
                '<div><label class="block text-xs font-bold mb-1">Height (cm)</label><input id="bmiCm" type="number" min="80" max="250" value="' + bmiState.cm + '" class="w-full min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] bg-transparent text-sm font-extrabold tabular-nums"/></div>' +
                '<div><label class="block text-xs font-bold mb-1">Weight (kg)</label><input id="bmiKg" type="number" min="20" max="250" step="0.5" value="' + bmiState.kg + '" class="w-full min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] bg-transparent text-sm font-extrabold tabular-nums"/></div>' +
              '</div>'
            : '<div class="grid grid-cols-3 gap-2">' +
                '<div><label class="block text-xs font-bold mb-1">Feet</label><input id="bmiFt" type="number" min="3" max="8" value="' + bmiState.ft + '" class="w-full min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] bg-transparent text-sm font-extrabold tabular-nums"/></div>' +
                '<div><label class="block text-xs font-bold mb-1">Inches</label><input id="bmiIn" type="number" min="0" max="11" value="' + bmiState.inch + '" class="w-full min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] bg-transparent text-sm font-extrabold tabular-nums"/></div>' +
                '<div><label class="block text-xs font-bold mb-1">Weight (lb)</label><input id="bmiLb" type="number" min="50" max="550" value="' + bmiState.lb + '" class="w-full min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] bg-transparent text-sm font-extrabold tabular-nums"/></div>' +
              '</div>'
          ) +
          '<button type="button" id="bmiSaveBtn" class="w-full min-h-[44px] rounded-2xl bg-[#0D9488] text-white text-xs font-extrabold">Save Entry to History</button>' +
        '</div>' +

        '<div class="p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4">' +
          '<div class="flex items-baseline justify-between">' +
            '<div><div class="text-xs font-bold text-[#5C506B] dark:text-[#C5B9DA]">Estimated BMI</div><div id="bmiValOut" class="text-5xl font-extrabold tabular-nums" style="color:' + r.color + '">' + r.bmi.toFixed(1) + '</div></div>' +
            '<div class="text-right"><div id="bmiCatOut" class="text-base font-extrabold" style="color:' + r.color + '">' + escHtml(r.cat) + '</div><div id="bmiRangeOut" class="text-xs font-semibold tabular-nums text-[#5C506B] dark:text-[#C5B9DA] mt-0.5">Healthy range: ' + r.minW.toFixed(1) + ' – ' + r.maxW.toFixed(1) + ' kg</div></div>' +
          '</div>' +
          '<div class="space-y-1.5">' +
            '<div class="relative h-3.5 rounded-full overflow-hidden flex">' +
              '<div class="h-full bg-[#0891B2]" style="width:23%"></div>' +
              '<div class="h-full bg-[#059669]" style="width:23%"></div>' +
              '<div class="h-full bg-[#D97706]" style="width:18%"></div>' +
              '<div class="h-full bg-[#E11D48]" style="width:36%"></div>' +
              '<div id="bmiPin" class="absolute top-0 bottom-0 w-1.5 bg-white border border-slate-900" style="left:' + (pct * 100).toFixed(1) + '%"></div>' +
            '</div>' +
            '<div class="flex justify-between text-[10px] font-bold text-[#5C506B] dark:text-[#C5B9DA] tabular-nums"><span>12</span><span>18.5</span><span>25</span><span>30</span><span>40</span></div>' +
          '</div>' +
          (hist.length
            ? '<div class="pt-3 border-t border-[var(--oneora-border)] space-y-1.5"><div class="text-xs font-extrabold">Recent BMI Entries</div>' +
              hist.slice(0, 4).map(function(h) {
                return '<div class="flex items-center justify-between text-xs tabular-nums"><span>' + escHtml(h.date) + ' · ' + h.kg + ' kg</span><strong>' + h.bmi + ' (' + escHtml(h.cat) + ')</strong></div>';
              }).join("") + '</div>'
            : '') +
        '</div>' +
      '</div>';

    host.querySelectorAll("[data-bmi-u]").forEach(function(b) {
      b.addEventListener("click", function() { bmiState.unit = b.getAttribute("data-bmi-u"); haptic(6); renderBmiPanel(host); });
    });

    var bind = function(id, field) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("input", function() {
        bmiState[field] = parseFloat(el.value) || 0;
        var res = computeBmi();
        var vEl = document.getElementById("bmiValOut");
        var cEl = document.getElementById("bmiCatOut");
        var rEl = document.getElementById("bmiRangeOut");
        var pin = document.getElementById("bmiPin");
        if (vEl) { vEl.textContent = res.bmi.toFixed(1); vEl.style.color = res.color; }
        if (cEl) { cEl.textContent = res.cat; cEl.style.color = res.color; }
        if (rEl) rEl.textContent = "Healthy range: " + res.minW.toFixed(1) + " – " + res.maxW.toFixed(1) + " kg";
        if (pin) pin.style.left = (clamp((res.bmi - 12) / 28, 0, 1) * 100).toFixed(1) + "%";
      });
    };
    bind("bmiCm", "cm"); bind("bmiKg", "kg"); bind("bmiFt", "ft"); bind("bmiIn", "inch"); bind("bmiLb", "lb");

    var saveBtn = document.getElementById("bmiSaveBtn");
    if (saveBtn) saveBtn.addEventListener("click", function() {
      var res = computeBmi();
      var kgVal = bmiState.unit === "metric" ? bmiState.kg : Number((bmiState.lb * 0.453592).toFixed(1));
      var list = loadJson(BMI_HIST_KEY, []);
      list.unshift({ date: todayKey(), bmi: res.bmi.toFixed(1), cat: res.cat, kg: kgVal });
      saveJson(BMI_HIST_KEY, list.slice(0, 12));
      haptic(10);
      showToast("BMI logged", "BMI " + res.bmi.toFixed(1) + " saved locally.", "success");
      renderBmiPanel(host);
    });
  }

  // =========================================================================
  // 2. BMR & DAILY CALORIES (MIFFLIN-ST JEOR)
  // =========================================================================
  var bmrState = loadJson(BMR_PREF_KEY, { sex: "male", age: 28, cm: 170, kg: 68, activity: 1.55 });

  function computeBmr() {
    var base = 10 * (Number(bmrState.kg) || 68) + 6.25 * (Number(bmrState.cm) || 170) - 5 * (Number(bmrState.age) || 28);
    var bmr = Math.round(bmrState.sex === "female" ? base - 161 : base + 5);
    var tdee = Math.round(bmr * (Number(bmrState.activity) || 1.55));
    return {
      bmr: Math.max(800, bmr),
      tdee: Math.max(1000, tdee),
      mildLoss: Math.max(1200, tdee - 250),
      fatLoss: Math.max(1200, tdee - 500),
      gain: tdee + 300,
      proteinG: Math.round((tdee * 0.28) / 4),
      carbsG: Math.round((tdee * 0.47) / 4),
      fatG: Math.round((tdee * 0.25) / 9)
    };
  }

  function renderBmrPanel(host) {
    var r = computeBmr();
    var acts = [
      { v: 1.2, l: "Sedentary (desk job)" },
      { v: 1.375, l: "Light (1–3 days/wk)" },
      { v: 1.55, l: "Moderate (3–5 days/wk)" },
      { v: 1.725, l: "Active (6–7 days/wk)" },
      { v: 1.9, l: "Very Active / Physical" }
    ];

    host.innerHTML =
      '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
        '<div class="p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-3.5">' +
          '<div class="grid grid-cols-2 gap-2">' +
            '<button type="button" data-bmr-sex="male" class="min-h-[44px] rounded-2xl border text-xs font-extrabold ' + (bmrState.sex === "male" ? 'bg-[#0D9488] text-white border-[#0D9488]' : 'border-[var(--oneora-border)]') + '">Male</button>' +
            '<button type="button" data-bmr-sex="female" class="min-h-[44px] rounded-2xl border text-xs font-extrabold ' + (bmrState.sex === "female" ? 'bg-[#0D9488] text-white border-[#0D9488]' : 'border-[var(--oneora-border)]') + '">Female</button>' +
          '</div>' +
          '<div class="grid grid-cols-3 gap-2">' +
            '<div><label class="block text-xs font-bold mb-1">Age</label><input id="bmrAge" type="number" min="12" max="100" value="' + bmrState.age + '" class="w-full min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] bg-transparent text-sm font-extrabold tabular-nums"/></div>' +
            '<div><label class="block text-xs font-bold mb-1">Height (cm)</label><input id="bmrCm" type="number" min="100" max="240" value="' + bmrState.cm + '" class="w-full min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] bg-transparent text-sm font-extrabold tabular-nums"/></div>' +
            '<div><label class="block text-xs font-bold mb-1">Weight (kg)</label><input id="bmrKg" type="number" min="25" max="240" value="' + bmrState.kg + '" class="w-full min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] bg-transparent text-sm font-extrabold tabular-nums"/></div>' +
          '</div>' +
          '<div>' +
            '<label for="bmrActSel" class="block text-xs font-bold mb-1">Activity Level</label>' +
            '<select id="bmrActSel" class="w-full min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] bg-[var(--oneora-surface)] text-xs font-extrabold">' +
              acts.map(function(a) { return '<option value="' + a.v + '"' + (Number(bmrState.activity) === a.v ? ' selected' : '') + '>' + a.l + '</option>'; }).join("") +
            '</select>' +
          '</div>' +
        '</div>' +

        '<div class="p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4">' +
          '<div class="grid grid-cols-2 gap-3">' +
            '<div class="p-3.5 rounded-2xl bg-[#0D9488]/10"><div class="text-[11px] font-bold text-[#0F766E] dark:text-[#5EEAD4]">Basal Metabolic Rate</div><div class="text-2xl font-extrabold tabular-nums mt-0.5">' + r.bmr.toLocaleString("en-IN") + ' <span class="text-xs font-bold">kcal/day</span></div></div>' +
            '<div class="p-3.5 rounded-2xl bg-[#059669]/12"><div class="text-[11px] font-bold text-[#059669] dark:text-[#34D399]">Maintenance (TDEE)</div><div class="text-2xl font-extrabold tabular-nums mt-0.5">' + r.tdee.toLocaleString("en-IN") + ' <span class="text-xs font-bold">kcal/day</span></div></div>' +
          '</div>' +
          '<div class="space-y-2 text-xs">' +
            '<div class="flex justify-between p-2.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]"><span>Mild Weight Loss (-250 kcal)</span><strong class="tabular-nums">' + r.mildLoss + ' kcal</strong></div>' +
            '<div class="flex justify-between p-2.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]"><span>Steady Fat Loss (-500 kcal)</span><strong class="tabular-nums">' + r.fatLoss + ' kcal</strong></div>' +
            '<div class="flex justify-between p-2.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]"><span>Lean Weight Gain (+300 kcal)</span><strong class="tabular-nums">' + r.gain + ' kcal</strong></div>' +
          '</div>' +
          '<div class="pt-2 border-t border-[var(--oneora-border)] grid grid-cols-3 gap-2 text-center text-xs">' +
            '<div><div class="text-[#5C506B] dark:text-[#C5B9DA] font-semibold">Protein</div><div class="font-extrabold tabular-nums">' + r.proteinG + ' g</div></div>' +
            '<div><div class="text-[#5C506B] dark:text-[#C5B9DA] font-semibold">Carbs</div><div class="font-extrabold tabular-nums">' + r.carbsG + ' g</div></div>' +
            '<div><div class="text-[#5C506B] dark:text-[#C5B9DA] font-semibold">Healthy Fat</div><div class="font-extrabold tabular-nums">' + r.fatG + ' g</div></div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var saveAndRedraw = function() { saveJson(BMR_PREF_KEY, bmrState); renderBmrPanel(host); };
    host.querySelectorAll("[data-bmr-sex]").forEach(function(b) {
      b.addEventListener("click", function() { bmrState.sex = b.getAttribute("data-bmr-sex"); haptic(6); saveAndRedraw(); });
    });
    ["bmrAge", "bmrCm", "bmrKg"].forEach(function(id, idx) {
      var field = idx === 0 ? "age" : idx === 1 ? "cm" : "kg";
      var el = document.getElementById(id);
      if (el) el.addEventListener("change", function() { bmrState[field] = parseFloat(el.value) || bmrState[field]; saveAndRedraw(); });
    });
    var sel = document.getElementById("bmrActSel");
    if (sel) sel.addEventListener("change", function() { bmrState.activity = parseFloat(sel.value) || 1.55; saveAndRedraw(); });
  }

  // =========================================================================
  // 3. WATER TRACKER (LINKED TO EXISTING ONEORA PLANNER REMINDERS)
  // =========================================================================
  function loadWater() {
    var tKey = todayKey();
    var st = loadJson(WATER_STORE_KEY, { date: tKey, ml: 0, goalMl: 2500, cupMl: 250, log: [] });
    if (st.date !== tKey) {
      st.date = tKey; st.ml = 0; st.log = [];
      saveJson(WATER_STORE_KEY, st);
    }
    return st;
  }

  function syncPlannerWater(st) {
    saveJson(WATER_STORE_KEY, st);
    try {
      var glasses = Math.round(st.ml / (st.cupMl || 250));
      var goalGlasses = Math.max(1, Math.round(st.goalMl / (st.cupMl || 250)));
      saveJson(PLANNER_WATER_KEY, { dateKey: st.date, count: glasses, goal: goalGlasses });
      if (global.OneoraPlanner && typeof global.OneoraPlanner.render === "function") {
        global.OneoraPlanner.render();
      }
    } catch (e) {}
  }

  function getWaterReminders() {
    var items = loadJson(PLANNER_ITEMS_KEY, []);
    if (!Array.isArray(items)) return [];
    return items.filter(function(it) {
      return it && it.kind === "reminder" && it.status === "active" &&
        (String(it.category || "").toLowerCase() === "water" || /water|hydrat|জল|पानी/i.test(String(it.title || "")));
    });
  }

  function addWaterReminderToPlanner(timeStr, repeat) {
    var items = loadJson(PLANNER_ITEMS_KEY, []);
    if (!Array.isArray(items)) items = [];
    var now = Date.now();
    var rec = {
      id: "rem_water_" + now,
      kind: "reminder",
      title: "Drink Water · Hydration Reminder",
      body: "Time for a glass of water (ONEORA Health Tracker).",
      category: "Water",
      dateKey: todayKey(),
      timeStr: timeStr || "11:00",
      repeat: repeat || "daily",
      status: "active",
      updatedAtMs: now
    };
    items.push(rec);
    saveJson(PLANNER_ITEMS_KEY, items);
    if (global.OneoraPlanner && typeof global.OneoraPlanner.init === "function") {
      try { global.OneoraPlanner.init(); } catch (e) {}
    }
    haptic(14);
    showToast(tr("waterRemAdded", "Water reminder scheduled"), timeStr + " (" + repeat + ") · Synced with ONEORA Reminders", "success");
  }

  function renderWaterPanel(host) {
    var st = loadWater();
    var pct = clamp(st.ml / Math.max(250, st.goalMl), 0, 1);
    var r = 74;
    var circ = 2 * Math.PI * r;
    var dashOff = circ * (1 - pct);
    var glasses = (st.ml / (st.cupMl || 250)).toFixed(1);
    var waterRems = getWaterReminders();

    host.innerHTML =
      '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
        '<div class="p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] flex flex-col items-center space-y-4">' +
          '<div class="relative w-44 h-44 flex items-center justify-center">' +
            '<svg viewBox="0 0 180 180" class="w-full h-full -rotate-90">' +
              '<circle cx="90" cy="90" r="' + r + '" fill="none" stroke="currentColor" stroke-opacity="0.1" stroke-width="14"/>' +
              '<circle cx="90" cy="90" r="' + r + '" fill="none" stroke="#0891B2" stroke-width="14" stroke-linecap="round" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + dashOff.toFixed(1) + '"/>' +
            '</svg>' +
            '<div class="absolute inset-0 flex flex-col items-center justify-center text-center">' +
              '<div class="text-2xl font-extrabold tabular-nums text-[#2B2236] dark:text-[#F5EEFF]">' + st.ml + ' ml</div>' +
              '<div class="text-xs font-bold text-[#0891B2] tabular-nums">' + Math.round(pct * 100) + '% · ' + glasses + ' glasses</div>' +
            '</div>' +
          '</div>' +
          '<div class="grid grid-cols-3 gap-2 w-full">' +
            '<button type="button" data-water-add="150" class="min-h-[44px] rounded-2xl bg-[#0891B2]/12 text-[#0891B2] dark:text-[#67E8F9] text-xs font-extrabold">+150 ml</button>' +
            '<button type="button" data-water-add="250" class="min-h-[44px] rounded-2xl bg-[#0891B2] text-white text-xs font-extrabold">+250 ml</button>' +
            '<button type="button" data-water-add="500" class="min-h-[44px] rounded-2xl bg-[#0891B2]/12 text-[#0891B2] dark:text-[#67E8F9] text-xs font-extrabold">+500 ml</button>' +
          '</div>' +
          '<div class="flex items-center justify-between gap-2 w-full">' +
            '<div class="flex items-center gap-2 text-xs font-bold"><span>Daily Goal (ml):</span><input id="waterGoalIn" type="number" min="500" max="6000" step="250" value="' + st.goalMl + '" class="w-24 min-h-[40px] px-2.5 rounded-xl border border-[var(--oneora-border)] bg-transparent font-extrabold tabular-nums"/></div>' +
            '<button type="button" id="waterUndoBtn" class="min-h-[40px] px-3 rounded-xl border border-[var(--oneora-border)] text-xs font-extrabold">-250 ml</button>' +
          '</div>' +
        '</div>' +

        '<div class="p-5 rounded-3xl bg-[var(--oneora-surface)] border border-[var(--oneora-border)] space-y-4">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<h3 class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">' + escHtml(tr("waterRemTitle", "Hydration Reminders")) + '</h3>' +
            '<button type="button" id="waterOpenPlannerRemBtn" class="min-h-[40px] px-3 rounded-xl border border-[var(--oneora-border)] text-xs font-extrabold text-[#0F766E] dark:text-[#5EEAD4]">Open Reminders</button>' +
          '</div>' +
          '<p class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">Set recurring hydration alerts synced with Reminders.</p>' +
          '<div class="flex gap-2">' +
            '<input id="waterRemTime" type="time" value="11:00" class="flex-1 min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] bg-transparent text-xs font-extrabold"/>' +
            '<select id="waterRemRep" class="min-h-[44px] px-3 rounded-2xl border border-[var(--oneora-border)] bg-[var(--oneora-surface)] text-xs font-extrabold"><option value="daily">Daily</option><option value="none">Once</option></select>' +
            '<button type="button" id="waterAddRemBtn" class="min-h-[44px] px-4 rounded-2xl bg-[#0D9488] text-white text-xs font-extrabold whitespace-nowrap">+ Add</button>' +
          '</div>' +
          '<div class="space-y-1.5">' +
            (waterRems.length
              ? waterRems.map(function(rem) {
                  return '<div class="flex items-center justify-between p-2.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] text-xs"><span class="font-bold truncate">' + escHtml(rem.title) + '</span><strong class="tabular-nums text-[#0F766E] dark:text-[#5EEAD4] ml-2">' + escHtml(rem.timeStr || "") + ' · ' + escHtml(rem.repeat || "daily") + '</strong></div>';
                }).join("")
              : '<p class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">No active water reminders yet.</p>') +
          '</div>' +
        '</div>' +
      '</div>';

    host.querySelectorAll("[data-water-add]").forEach(function(b) {
      b.addEventListener("click", function() {
        var add = Number(b.getAttribute("data-water-add")) || 250;
        st.ml += add;
        st.log.unshift({ ml: add, at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
        syncPlannerWater(st);
        haptic(10);
        renderWaterPanel(host);
      });
    });

    var undoBtn = document.getElementById("waterUndoBtn");
    if (undoBtn) undoBtn.addEventListener("click", function() {
      st.ml = Math.max(0, st.ml - 250);
      syncPlannerWater(st);
      haptic(6);
      renderWaterPanel(host);
    });

    var goalIn = document.getElementById("waterGoalIn");
    if (goalIn) goalIn.addEventListener("change", function() {
      st.goalMl = clamp(Number(goalIn.value) || 2500, 500, 6000);
      syncPlannerWater(st);
      renderWaterPanel(host);
    });

    var addRem = document.getElementById("waterAddRemBtn");
    if (addRem) addRem.addEventListener("click", function() {
      var tm = document.getElementById("waterRemTime");
      var rep = document.getElementById("waterRemRep");
      addWaterReminderToPlanner(tm ? tm.value : "11:00", rep ? rep.value : "daily");
      renderWaterPanel(host);
    });

    var openRem = document.getElementById("waterOpenPlannerRemBtn");
    if (openRem) openRem.addEventListener("click", function() {
      haptic(8);
      if (global.OneoraPlanner && typeof global.OneoraPlanner.openSubTab === "function") {
        global.OneoraPlanner.openSubTab("reminders");
      } else if (typeof global.openOneoraTool === "function") {
        global.openOneoraTool("toolRemindersScreen");
      }
    });
  }

  // =========================================================================
  // MAIN SHELL — TILE HUB + SINGLE SCREEN
  // =========================================================================
  var HEALTH_TILES = [
    {
      id: "bmi",
      title: "BMI Calculator",
      desc: "Body mass index & healthy range",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20V10"/><path d="M18 20V4"/><path d="M6 20v-4"/></svg>',
      bg: "linear-gradient(135deg,#0D9488,#14B8A6)"
    },
    {
      id: "bmr",
      title: "BMR & Calories",
      desc: "Daily calories & macro targets",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>',
      bg: "linear-gradient(135deg,#059669,#10B981)"
    },
    {
      id: "water",
      title: "Water Tracker",
      desc: "Hydration log & daily alerts",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
      bg: "linear-gradient(135deg,#0284C7,#06B6D4)"
    }
  ];

  function render(sub) {
    var root = document.getElementById("oneoraHealthRoot");
    if (!root) return;
    if (sub && ["hub", "bmi", "bmr", "water"].indexOf(sub) >= 0) {
      activeTab = sub;
    } else if (sub === "" || sub === null) {
      activeTab = "hub";
    }

    if (activeTab === "hub") {
      root.innerHTML =
        '<div class="space-y-4 pb-6">' +
          '<header>' +
            '<h2 class="text-[28px] sm:text-[32px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF] tracking-tight leading-tight">Health &amp; Fitness</h2>' +
            '<p class="text-[13px] font-semibold text-[#5C506B] dark:text-[#C5B9DA] mt-1">Wellness calculators for general offline reference only.</p>' +
          '</header>' +
          '<div class="oneora-tile-hub-grid">' +
            HEALTH_TILES.map(function(tile) {
              return '<button type="button" data-health-tile="' + tile.id + '" class="oneora-tile-hub-card">' +
                '<div class="oneora-tile-hub-icon" style="background:' + tile.bg + '">' + tile.icon + '</div>' +
                '<div class="oneora-tile-hub-title">' + escHtml(tile.title) + '</div>' +
                '<div class="oneora-tile-hub-desc">' + escHtml(tile.desc) + '</div>' +
              '</button>';
            }).join("") +
          '</div>' +
        '</div>';
      root.querySelectorAll("[data-health-tile]").forEach(function(btn) {
        btn.addEventListener("click", function() {
          haptic("select");
          render(btn.getAttribute("data-health-tile"));
        });
      });
      mounted = true;
      return;
    }

    var meta = HEALTH_TILES.find(function(t) { return t.id === activeTab; }) || HEALTH_TILES[0];
    root.innerHTML =
      '<div class="space-y-4 pb-6">' +
        '<div class="oneora-subscreen-bar">' +
          '<button type="button" id="healthBackHubBtn" class="oneora-subscreen-back">← Health</button>' +
          '<span class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">' + escHtml(meta.title) + '</span>' +
        '</div>' +
        '<div id="oneoraHealthPanel"></div>' +
      '</div>';

    var backBtn = root.querySelector("#healthBackHubBtn");
    if (backBtn) backBtn.addEventListener("click", function() { haptic("light"); render("hub"); });

    var panel = document.getElementById("oneoraHealthPanel");
    if (panel) {
      if (activeTab === "bmi") renderBmiPanel(panel);
      else if (activeTab === "bmr") renderBmrPanel(panel);
      else if (activeTab === "water") renderWaterPanel(panel);
    }
    mounted = true;
  }

  document.addEventListener("oneora:langchange", function() {
    if (mounted) {
      var sec = document.getElementById("oneoraHealthTool");
      if (sec && !sec.classList.contains("hidden")) render(activeTab);
    }
  });

  global.OneoraHealth = {
    render: render,
    isSubOpen: function() { return activeTab !== "hub"; },
    backToHub: function() { render("hub"); }
  };
})(window);
