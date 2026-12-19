(function(global) {
  "use strict";

  var EYE_HEIGHT_KEY = "oneora_measure_eye_h_v1";
  var SCREEN_PPMM_KEY = "oneora_measure_screen_ppmm_v1";
  var UNIT_FAVS_KEY = "oneora_unit_favs_v1";
  var CURRENCY_KEY = "oneora_currency_rates_v1";
  var MEASURE_HIST_KEY = "oneora_measure_recent_vals_v1";

  var DEFAULT_RATES = {
    updatedAt: "Offline baseline (Dec 2026)",
    base: "USD",
    rates: {
      USD: 1,
      INR: 84.5,
      EUR: 0.92,
      GBP: 0.79,
      BDT: 119.5,
      NPR: 135.2,
      AED: 3.6725,
      SAR: 3.75,
      JPY: 151.0,
      CNY: 7.24,
      AUD: 1.53,
      CAD: 1.39,
      SGD: 1.34,
      CHF: 0.88,
      KWD: 0.307,
      QAR: 3.64,
      MYR: 4.44,
      THB: 34.5,
      PKR: 278.0,
      LKR: 292.0
    }
  };

  function tr(key, fallback) {
    try {
      if (global.OneoraI18n && typeof global.OneoraI18n.t === "function") {
        return global.OneoraI18n.t(key, fallback);
      }
    } catch (e) {}
    return fallback;
  }

  function isBn() {
    try {
      return global.OneoraI18n && typeof global.OneoraI18n.getLang === "function" && global.OneoraI18n.getLang() === "bn";
    } catch (e) {
      return false;
    }
  }

  function escHtml(s) {
    return String(s != null ? s : "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadJson(key, fb) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fb;
    } catch (e) {
      return fb;
    }
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  function haptic(p) {
    if (typeof global.haptic === "function") global.haptic(p || "light");
  }

  function showToast(title, msg, type) {
    try {
      if (global.utils && typeof global.utils.showToast === "function") {
        global.utils.showToast(title, msg || "", type || "info");
      }
    } catch (e) {}
  }

  function fmtNum(n, digits) {
    if (!isFinite(n)) return "—";
    var abs = Math.abs(n);
    if (abs === 0) return "0";
    if (typeof digits === "number") return Number(n.toFixed(digits)).toString();
    if (abs >= 100000) return n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
    if (abs >= 100) return Number(n.toFixed(2)).toString();
    if (abs >= 1) return Number(n.toFixed(3)).toString();
    if (abs >= 0.001) return Number(n.toFixed(5)).toString();
    return n.toExponential(3);
  }

  function saveMeasuredValue(label, valueCm) {
    if (!isFinite(valueCm) || valueCm <= 0) return;
    var list = loadJson(MEASURE_HIST_KEY, []);
    list.unshift({ label: label, cm: Number(valueCm.toFixed(2)), at: Date.now() });
    saveJson(MEASURE_HIST_KEY, list.slice(0, 8));
  }

  function getMeasuredValues() {
    return loadJson(MEASURE_HIST_KEY, []);
  }

  // =========================================================================
  // MODULE STATE
  // =========================================================================
  var MEASURE_SUBS = ["photo", "height", "ruler", "volume", "units"];
  var activeSub = "hub";
  var mounted = false;

  // 1. Photo Ruler state
  var photoState = {
    img: null,
    imgName: "ONEORA_Measure",
    canvasW: 900,
    canvasH: 600,
    mode: "calibrate", // calibrate | line | polyline | polygon | rect | circle | angle
    unit: "cm", // mm | cm | m | in | ft
    refPreset: "card",
    refMm: 85.6,
    calLine: null, // { a:{x,y}, b:{x,y} }
    pxPerMm: 0,
    shapes: [], // { type, pts, ... }
    draft: null, // active drawing shape
    pointerDown: false
  };

  // 2. Height & Distance state
  var heightState = {
    stream: null,
    sensorActive: false,
    sensorAvailable: false,
    manualMode: false,
    pitchDeg: 70, // 90 = horizontal level, <90 = tilted down, >90 = tilted up
    smoothedPitch: 70,
    eyeHeightM: (function() {
      var saved = parseFloat(localStorage.getItem(EYE_HEIGHT_KEY) || "1.55");
      return isFinite(saved) && saved > 0.3 && saved < 5 ? saved : 1.55;
    })(),
    eyeUnit: "m",
    basePitch: null,
    topPitch: null,
    distanceM: null,
    heightM: null,
    orientHandler: null,
    nativePollTimer: null
  };

  // 3. Screen Ruler, Bubble Level & Inclinometer state
  var rulerState = {
    tool: "screen", // screen | level | angle
    pxPerMm: (function() {
      var saved = parseFloat(localStorage.getItem(SCREEN_PPMM_KEY) || "0");
      return isFinite(saved) && saved >= 2 && saved <= 25 ? saved : 3.78;
    })(),
    caliperMm: 50,
    draggingCaliper: false,
    sensorActive: false,
    sensorAvailable: false,
    tiltX: 0,
    tiltY: 0,
    zeroX: 0,
    zeroY: 0,
    inclineDeg: 0,
    inclineZero: 0,
    inclineFrozen: false,
    lastLevelHaptic: 0,
    motionHandler: null,
    orientHandler: null
  };

  // 4. Volume Helper state
  var volState = {
    shape: "cuboid", // cuboid | cube | cylinder | sphere
    unit: "cm", // mm | cm | m | in | ft
    cylMode: "radius", // radius | diameter
    l: 30,
    w: 20,
    h: 15,
    a: 20,
    r: 10
  };

  // 5. Upgraded Unit Converter state
  var unitState = {
    group: "basic", // basic | living | science | misc
    category: "length",
    value: "1",
    fromUnit: "m",
    filter: "",
    shoeType: "uk",
    shoeVal: "8",
    clothSize: "M",
    ratesLoading: false
  };

  // =========================================================================
  // UNIT CONVERSION DEFINITIONS
  // =========================================================================
  var UNIT_GROUPS = {
    basic: [
      { id: "length", label: "Length", bn: "দৈর্ঘ্য" },
      { id: "area", label: "Area", bn: "ক্ষেত্রফল" },
      { id: "weight", label: "Weight", bn: "ওজন" },
      { id: "volume", label: "Volume", bn: "আয়তন" }
    ],
    living: [
      { id: "temperature", label: "Temperature", bn: "তাপমাত্রা" },
      { id: "cooking", label: "Cooking", bn: "রান্না" },
      { id: "fuel", label: "Fuel", bn: "জ্বালানি" },
      { id: "size", label: "Shoe / Clothing", bn: "জুতো ও পোশাক" },
      { id: "currency", label: "Currency", bn: "মুদ্রা" }
    ],
    science: [
      { id: "speed", label: "Speed", bn: "গতি" },
      { id: "pressure", label: "Pressure", bn: "চাপ" },
      { id: "energy", label: "Energy", bn: "শক্তি" },
      { id: "power", label: "Power", bn: "ক্ষমতা" },
      { id: "time", label: "Time", bn: "সময়" }
    ],
    misc: [
      { id: "data", label: "Data Storage", bn: "ডেটা স্টোরেজ" }
    ]
  };

  // Linear factor = value in base unit
  var LINEAR_UNITS = {
    length: {
      base: "m",
      units: [
        { id: "mm", name: "Millimeter (mm)", f: 0.001 },
        { id: "cm", name: "Centimeter (cm)", f: 0.01 },
        { id: "m", name: "Meter (m)", f: 1 },
        { id: "km", name: "Kilometer (km)", f: 1000 },
        { id: "in", name: "Inch (in)", f: 0.0254 },
        { id: "ft", name: "Foot (ft)", f: 0.3048 },
        { id: "yd", name: "Yard (yd)", f: 0.9144 },
        { id: "mi", name: "Mile (mi)", f: 1609.344 },
        { id: "nmi", name: "Nautical Mile (nmi)", f: 1852 },
        { id: "um", name: "Micrometer (µm)", f: 1e-6 }
      ]
    },
    area: {
      base: "m2",
      units: [
        { id: "mm2", name: "Sq. Millimeter (mm²)", f: 1e-6 },
        { id: "cm2", name: "Sq. Centimeter (cm²)", f: 1e-4 },
        { id: "m2", name: "Sq. Meter (m²)", f: 1 },
        { id: "km2", name: "Sq. Kilometer (km²)", f: 1e6 },
        { id: "in2", name: "Sq. Inch (in²)", f: 0.00064516 },
        { id: "ft2", name: "Sq. Foot (ft²)", f: 0.09290304 },
        { id: "yd2", name: "Sq. Yard (yd²)", f: 0.83612736 },
        { id: "ac", name: "Acre (ac)", f: 4046.8564224 },
        { id: "ha", name: "Hectare (ha)", f: 10000 }
      ]
    },
    weight: {
      base: "kg",
      units: [
        { id: "mg", name: "Milligram (mg)", f: 1e-6 },
        { id: "g", name: "Gram (g)", f: 0.001 },
        { id: "kg", name: "Kilogram (kg)", f: 1 },
        { id: "t", name: "Metric Tonne (t)", f: 1000 },
        { id: "qtl", name: "Quintal (100 kg)", f: 100 },
        { id: "oz", name: "Ounce (oz)", f: 0.0283495231 },
        { id: "lb", name: "Pound (lb)", f: 0.45359237 },
        { id: "st", name: "Stone (st)", f: 6.35029318 },
        { id: "tola", name: "Tola / Vori (11.664 g)", f: 0.0116638 }
      ]
    },
    volume: {
      base: "l",
      units: [
        { id: "ml", name: "Milliliter (mL)", f: 0.001 },
        { id: "cm3", name: "Cubic cm (cm³)", f: 0.001 },
        { id: "l", name: "Liter (L)", f: 1 },
        { id: "m3", name: "Cubic Meter (m³)", f: 1000 },
        { id: "in3", name: "Cubic Inch (in³)", f: 0.016387064 },
        { id: "ft3", name: "Cubic Foot (ft³)", f: 28.316846592 },
        { id: "gal_us", name: "US Gallon (gal)", f: 3.785411784 },
        { id: "gal_uk", name: "UK Gallon (imp)", f: 4.54609 },
        { id: "floz", name: "Fluid Ounce (US)", f: 0.02957353 }
      ]
    },
    cooking: {
      base: "ml",
      units: [
        { id: "ml", name: "Milliliter (mL)", f: 1 },
        { id: "l", name: "Liter (L)", f: 1000 },
        { id: "tsp", name: "Teaspoon (tsp)", f: 4.92892 },
        { id: "tbsp", name: "Tablespoon (tbsp)", f: 14.7868 },
        { id: "cup_us", name: "Cup (US 236.6 mL)", f: 236.588 },
        { id: "cup_m", name: "Metric Cup (250 mL)", f: 250 },
        { id: "floz", name: "Fluid Ounce (fl oz)", f: 29.5735 },
        { id: "pint", name: "Pint (US)", f: 473.176 },
        { id: "quart", name: "Quart (US)", f: 946.353 }
      ]
    },
    speed: {
      base: "mps",
      units: [
        { id: "mps", name: "Meters / sec (m/s)", f: 1 },
        { id: "kmh", name: "Kilometers / hr (km/h)", f: 1 / 3.6 },
        { id: "mph", name: "Miles / hr (mph)", f: 0.44704 },
        { id: "kn", name: "Knots (kn)", f: 0.514444 },
        { id: "fts", name: "Feet / sec (ft/s)", f: 0.3048 },
        { id: "mach", name: "Mach (Sea level)", f: 340.29 }
      ]
    },
    pressure: {
      base: "pa",
      units: [
        { id: "pa", name: "Pascal (Pa)", f: 1 },
        { id: "kpa", name: "Kilopascal (kPa)", f: 1000 },
        { id: "bar", name: "Bar", f: 100000 },
        { id: "atm", name: "Atmosphere (atm)", f: 101325 },
        { id: "psi", name: "PSI (lb/in²)", f: 6894.757 },
        { id: "mmhg", name: "mmHg (Torr)", f: 133.322 }
      ]
    },
    energy: {
      base: "j",
      units: [
        { id: "j", name: "Joule (J)", f: 1 },
        { id: "kj", name: "Kilojoule (kJ)", f: 1000 },
        { id: "cal", name: "Calorie (cal)", f: 4.184 },
        { id: "kcal", name: "Kilocalorie (kcal)", f: 4184 },
        { id: "wh", name: "Watt-hour (Wh)", f: 3600 },
        { id: "kwh", name: "Kilowatt-hour (kWh)", f: 3600000 },
        { id: "btu", name: "BTU", f: 1055.056 },
        { id: "ev", name: "Electronvolt (eV)", f: 1.602176634e-19 }
      ]
    },
    power: {
      base: "w",
      units: [
        { id: "w", name: "Watt (W)", f: 1 },
        { id: "kw", name: "Kilowatt (kW)", f: 1000 },
        { id: "mw", name: "Megawatt (MW)", f: 1e6 },
        { id: "hp", name: "Horsepower (mech hp)", f: 745.699872 },
        { id: "ps", name: "Metric HP (PS)", f: 735.49875 },
        { id: "btuh", name: "BTU / hour", f: 0.293071 }
      ]
    },
    time: {
      base: "s",
      units: [
        { id: "ms", name: "Millisecond (ms)", f: 0.001 },
        { id: "s", name: "Second (s)", f: 1 },
        { id: "min", name: "Minute (min)", f: 60 },
        { id: "hr", name: "Hour (hr)", f: 3600 },
        { id: "day", name: "Day (d)", f: 86400 },
        { id: "wk", name: "Week (wk)", f: 604800 },
        { id: "mo", name: "Month (30.44 d)", f: 2629746 },
        { id: "yr", name: "Year (365.25 d)", f: 31557600 }
      ]
    },
    data: {
      base: "b",
      units: [
        { id: "bit", name: "Bit (b)", f: 0.125 },
        { id: "b", name: "Byte (B)", f: 1 },
        { id: "kb", name: "Kilobyte (KB · 1024)", f: 1024 },
        { id: "mb", name: "Megabyte (MB)", f: 1048576 },
        { id: "gb", name: "Gigabyte (GB)", f: 1073741824 },
        { id: "tb", name: "Terabyte (TB)", f: 1099511627776 },
        { id: "pb", name: "Petabyte (PB)", f: 1125899906842624 },
        { id: "mbps", name: "Megabit (Mb)", f: 131072 }
      ]
    }
  };

  var CURRENCY_META = {
    INR: "Indian Rupee (₹)",
    USD: "US Dollar ($)",
    EUR: "Euro (€)",
    GBP: "British Pound (£)",
    BDT: "Bangladeshi Taka (৳)",
    NPR: "Nepalese Rupee (रू)",
    AED: "UAE Dirham (د.إ)",
    SAR: "Saudi Riyal (﷼)",
    JPY: "Japanese Yen (¥)",
    CNY: "Chinese Yuan (¥)",
    AUD: "Australian Dollar (A$)",
    CAD: "Canadian Dollar (C$)",
    SGD: "Singapore Dollar (S$)",
    CHF: "Swiss Franc (CHF)",
    KWD: "Kuwaiti Dinar (KD)",
    QAR: "Qatari Riyal (QR)",
    MYR: "Malaysian Ringgit (RM)",
    THB: "Thai Baht (฿)",
    PKR: "Pakistani Rupee (Rs)",
    LKR: "Sri Lankan Rupee (Rs)"
  };

  var SHOE_TABLE = [
    { uk: 4, usM: 5, usW: 6.5, eu: 37, cm: 22.8 },
    { uk: 5, usM: 6, usW: 7.5, eu: 38, cm: 23.5 },
    { uk: 6, usM: 7, usW: 8.5, eu: 39.5, cm: 24.4 },
    { uk: 7, usM: 8, usW: 9.5, eu: 41, cm: 25.4 },
    { uk: 8, usM: 9, usW: 10.5, eu: 42, cm: 26.2 },
    { uk: 9, usM: 10, usW: 11.5, eu: 43, cm: 27.0 },
    { uk: 10, usM: 11, usW: 12.5, eu: 44.5, cm: 27.9 },
    { uk: 11, usM: 12, usW: 13.5, eu: 46, cm: 28.8 },
    { uk: 12, usM: 13, usW: 14.5, eu: 47, cm: 29.6 }
  ];

  var CLOTH_TABLE = [
    { size: "XS", inChest: "34–36\"", cmChest: "86–91 cm", eu: "44", inShirt: "36" },
    { size: "S", inChest: "36–38\"", cmChest: "91–97 cm", eu: "46", inShirt: "38" },
    { size: "M", inChest: "38–40\"", cmChest: "97–102 cm", eu: "48–50", inShirt: "40" },
    { size: "L", inChest: "40–42\"", cmChest: "102–107 cm", eu: "52", inShirt: "42" },
    { size: "XL", inChest: "42–44\"", cmChest: "107–112 cm", eu: "54", inShirt: "44" },
    { size: "XXL", inChest: "44–46\"", cmChest: "112–117 cm", eu: "56", inShirt: "46" },
    { size: "3XL", inChest: "46–48\"", cmChest: "117–122 cm", eu: "58", inShirt: "48" }
  ];

  // =========================================================================
  // PHOTO RULER GEOMETRY & RENDERING
  // =========================================================================
  function mmToUnit(mm, unit) {
    if (unit === "mm") return mm;
    if (unit === "cm") return mm / 10;
    if (unit === "m") return mm / 1000;
    if (unit === "in") return mm / 25.4;
    if (unit === "ft") return mm / 304.8;
    return mm / 10;
  }

  function unitToMm(val, unit) {
    if (unit === "mm") return val;
    if (unit === "cm") return val * 10;
    if (unit === "m") return val * 1000;
    if (unit === "in") return val * 25.4;
    if (unit === "ft") return val * 304.8;
    return val * 10;
  }

  function mm2ToUnit2(mm2, unit) {
    var factor = mmToUnit(1, unit);
    return mm2 * factor * factor;
  }

  function distPx(a, b) {
    return Math.hypot(b.x - a.x, b.y - a.y);
  }

  function angleAtVertexDeg(a, b, c) {
    var v1x = a.x - b.x;
    var v1y = a.y - b.y;
    var v2x = c.x - b.x;
    var v2y = c.y - b.y;
    var m1 = Math.hypot(v1x, v1y);
    var m2 = Math.hypot(v2x, v2y);
    if (m1 < 1e-4 || m2 < 1e-4) return 0;
    var cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (m1 * m2)));
    return (Math.acos(cos) * 180) / Math.PI;
  }

  function polygonAreaPx2(pts) {
    if (!pts || pts.length < 3) return 0;
    var sum = 0;
    for (var i = 0; i < pts.length; i++) {
      var j = (i + 1) % pts.length;
      sum += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
    }
    return Math.abs(sum) / 2;
  }

  function computeShapeMetrics(shape) {
    var ppmm = photoState.pxPerMm;
    var unit = photoState.unit;
    var hasCal = ppmm > 0;
    var pts = shape.pts || [];
    if (shape.type === "line" && pts.length >= 2) {
      var px = distPx(pts[0], pts[1]);
      if (!hasCal) return { primary: Math.round(px) + " px (calibrate)", cm: 0 };
      var mm = px / ppmm;
      return { primary: fmtNum(mmToUnit(mm, unit), 2) + " " + unit, cm: mm / 10 };
    }
    if (shape.type === "polyline" && pts.length >= 2) {
      var totalPx = 0;
      for (var i = 1; i < pts.length; i++) totalPx += distPx(pts[i - 1], pts[i]);
      if (!hasCal) return { primary: Math.round(totalPx) + " px (" + (pts.length - 1) + " seg)", cm: 0 };
      var pMm = totalPx / ppmm;
      return { primary: "L " + fmtNum(mmToUnit(pMm, unit), 2) + " " + unit, cm: pMm / 10 };
    }
    if (shape.type === "polygon" && pts.length >= 3) {
      var perimPx = 0;
      for (var k = 0; k < pts.length; k++) perimPx += distPx(pts[k], pts[(k + 1) % pts.length]);
      var areaPx2 = polygonAreaPx2(pts);
      if (!hasCal) return { primary: Math.round(perimPx) + " px perim", cm: 0 };
      var perMm = perimPx / ppmm;
      var areaMm2 = areaPx2 / (ppmm * ppmm);
      return {
        primary: "A " + fmtNum(mm2ToUnit2(areaMm2, unit), 2) + " " + unit + "² · P " + fmtNum(mmToUnit(perMm, unit), 2) + " " + unit,
        cm: perMm / 10
      };
    }
    if (shape.type === "rect" && pts.length >= 2) {
      var wPx = Math.abs(pts[1].x - pts[0].x);
      var hPx = Math.abs(pts[1].y - pts[0].y);
      if (!hasCal) return { primary: Math.round(wPx) + "×" + Math.round(hPx) + " px", cm: 0 };
      var wMm = wPx / ppmm;
      var hMm = hPx / ppmm;
      var rArea = mm2ToUnit2(wMm * hMm, unit);
      var rPerim = mmToUnit(2 * (wMm + hMm), unit);
      return {
        primary: fmtNum(mmToUnit(wMm, unit), 2) + "×" + fmtNum(mmToUnit(hMm, unit), 2) + " " + unit + " · A " + fmtNum(rArea, 2) + " " + unit + "² · P " + fmtNum(rPerim, 2),
        cm: Math.max(wMm, hMm) / 10
      };
    }
    if (shape.type === "circle" && pts.length >= 2) {
      var radPx = distPx(pts[0], pts[1]);
      if (!hasCal) return { primary: "r=" + Math.round(radPx) + " px", cm: 0 };
      var radMm = radPx / ppmm;
      var cArea = mm2ToUnit2(Math.PI * radMm * radMm, unit);
      var cPerim = mmToUnit(2 * Math.PI * radMm, unit);
      return {
        primary: "Ø " + fmtNum(mmToUnit(radMm * 2, unit), 2) + " " + unit + " · C " + fmtNum(cPerim, 2) + " · A " + fmtNum(cArea, 2) + " " + unit + "²",
        cm: (radMm * 2) / 10
      };
    }
    if (shape.type === "angle" && pts.length >= 3) {
      var deg = angleAtVertexDeg(pts[0], pts[1], pts[2]);
      return { primary: deg.toFixed(1) + "°", cm: 0 };
    }
    return { primary: "—", cm: 0 };
  }

  function drawPillLabel(ctx, text, x, y, bgColor, fgColor, scale) {
    var sc = scale || 1;
    ctx.save();
    ctx.font = "700 " + Math.round(13 * sc) + "px 'Plus Jakarta Sans', system-ui, sans-serif";
    var padX = 8 * sc;
    var boxH = 24 * sc;
    var tw = ctx.measureText(text).width;
    var bw = tw + padX * 2;
    var rx = Math.max(6 * sc, Math.min(ctx.canvas.width - bw - 6 * sc, x - bw / 2));
    var ry = Math.max(6 * sc, Math.min(ctx.canvas.height - boxH - 6 * sc, y - boxH / 2));
    ctx.fillStyle = bgColor || "rgba(23, 19, 31, 0.88)";
    ctx.beginPath();
    var rad = 8 * sc;
    ctx.moveTo(rx + rad, ry);
    ctx.lineTo(rx + bw - rad, ry);
    ctx.quadraticCurveTo(rx + bw, ry, rx + bw, ry + rad);
    ctx.lineTo(rx + bw, ry + boxH - rad);
    ctx.quadraticCurveTo(rx + bw, ry + boxH, rx + bw - rad, ry + boxH);
    ctx.lineTo(rx + rad, ry + boxH);
    ctx.quadraticCurveTo(rx, ry + boxH, rx, ry + boxH - rad);
    ctx.lineTo(rx, ry + rad);
    ctx.quadraticCurveTo(rx, ry, rx + rad, ry);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = fgColor || "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, rx + bw / 2, ry + boxH / 2 + 0.5 * sc);
    ctx.restore();
  }

  function drawPhotoRulerCanvas(targetCanvas, exportFullRes) {
    var canvas = targetCanvas || document.getElementById("measurePhotoCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var cw = photoState.canvasW;
    var ch = photoState.canvasH;
    var sc = 1;
    if (exportFullRes && photoState.img) {
      canvas.width = photoState.img.naturalWidth || cw;
      canvas.height = photoState.img.naturalHeight || ch;
      sc = canvas.width / cw;
    } else {
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (photoState.img) {
      ctx.drawImage(photoState.img, 0, 0, canvas.width, canvas.height);
    } else {
      // Clean grid tabletop canvas before photo is loaded
      ctx.fillStyle = "#1E1A2B";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 1;
      for (var gx = 0; gx < canvas.width; gx += 40 * sc) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, canvas.height); ctx.stroke();
      }
      for (var gy = 0; gy < canvas.height; gy += 40 * sc) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(canvas.width, gy); ctx.stroke();
      }
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.font = "700 " + Math.round(18 * sc) + "px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Take a Photo, Pick from Gallery, or Load Demo Surface", canvas.width / 2, canvas.height / 2);
      return;
    }

    function sx(p) { return p.x * sc; }
    function sy(p) { return p.y * sc; }

    function drawHandle(p, color) {
      ctx.save();
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = color;
      ctx.lineWidth = 3 * sc;
      ctx.beginPath();
      ctx.arc(sx(p), sy(p), 6.5 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Draw Calibration Reference Line
    if (photoState.calLine && photoState.calLine.a && photoState.calLine.b) {
      var ca = photoState.calLine.a;
      var cb = photoState.calLine.b;
      ctx.save();
      ctx.strokeStyle = "#F59E0B";
      ctx.lineWidth = 3.2 * sc;
      ctx.setLineDash([8 * sc, 5 * sc]);
      ctx.beginPath();
      ctx.moveTo(sx(ca), sy(ca));
      ctx.lineTo(sx(cb), sy(cb));
      ctx.stroke();
      ctx.setLineDash([]);
      drawHandle(ca, "#F59E0B");
      drawHandle(cb, "#F59E0B");
      var calLabel = "REF " + fmtNum(mmToUnit(photoState.refMm, photoState.unit), 2) + " " + photoState.unit;
      drawPillLabel(ctx, calLabel, (sx(ca) + sx(cb)) / 2, (sy(ca) + sy(cb)) / 2 - 18 * sc, "#D97706", "#FFFFFF", sc);
      ctx.restore();
    }

    // Draw all saved shapes + active draft
    var allShapes = photoState.shapes.slice();
    if (photoState.draft && photoState.draft.pts && photoState.draft.pts.length) {
      allShapes.push(photoState.draft);
    }

    allShapes.forEach(function(shape) {
      var pts = shape.pts;
      if (!pts || !pts.length) return;
      var stroke = shape.type === "angle" ? "#EC4899" : shape.type === "circle" ? "#10B981" : "#38BDF8";
      ctx.save();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 3 * sc;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (shape.type === "line" && pts.length >= 2) {
        ctx.beginPath();
        ctx.moveTo(sx(pts[0]), sy(pts[0]));
        ctx.lineTo(sx(pts[1]), sy(pts[1]));
        ctx.stroke();
        drawHandle(pts[0], stroke);
        drawHandle(pts[1], stroke);
        var lm = computeShapeMetrics(shape);
        drawPillLabel(ctx, lm.primary, (sx(pts[0]) + sx(pts[1])) / 2, (sy(pts[0]) + sy(pts[1])) / 2 - 18 * sc, "rgba(15,23,42,0.9)", "#FFFFFF", sc);
      } else if ((shape.type === "polyline" || shape.type === "polygon") && pts.length >= 1) {
        ctx.beginPath();
        ctx.moveTo(sx(pts[0]), sy(pts[0]));
        for (var i = 1; i < pts.length; i++) ctx.lineTo(sx(pts[i]), sy(pts[i]));
        if (shape.type === "polygon" && pts.length >= 3) {
          ctx.closePath();
          ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
          ctx.fill();
        }
        ctx.stroke();
        var cx = 0, cy = 0;
        for (var p = 0; p < pts.length; p++) {
          drawHandle(pts[p], stroke);
          cx += sx(pts[p]);
          cy += sy(pts[p]);
        }
        if ((shape.type === "polyline" && pts.length >= 2) || (shape.type === "polygon" && pts.length >= 3)) {
          var pm = computeShapeMetrics(shape);
          drawPillLabel(ctx, pm.primary, cx / pts.length, cy / pts.length, "rgba(15,23,42,0.9)", "#FFFFFF", sc);
        }
      } else if (shape.type === "rect" && pts.length >= 2) {
        var rx = Math.min(sx(pts[0]), sx(pts[1]));
        var ry = Math.min(sy(pts[0]), sy(pts[1]));
        var rw = Math.abs(sx(pts[1]) - sx(pts[0]));
        var rh = Math.abs(sy(pts[1]) - sy(pts[0]));
        ctx.fillStyle = "rgba(91, 63, 208, 0.18)";
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeRect(rx, ry, rw, rh);
        drawHandle(pts[0], stroke);
        drawHandle(pts[1], stroke);
        var rm = computeShapeMetrics(shape);
        drawPillLabel(ctx, rm.primary, rx + rw / 2, ry + rh / 2, "rgba(15,23,42,0.9)", "#FFFFFF", sc);
      } else if (shape.type === "circle" && pts.length >= 2) {
        var rad = distPx(pts[0], pts[1]) * sc;
        ctx.fillStyle = "rgba(16, 185, 129, 0.18)";
        ctx.beginPath();
        ctx.arc(sx(pts[0]), sy(pts[0]), rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx(pts[0]), sy(pts[0]));
        ctx.lineTo(sx(pts[1]), sy(pts[1]));
        ctx.stroke();
        drawHandle(pts[0], stroke);
        drawHandle(pts[1], stroke);
        var cm = computeShapeMetrics(shape);
        drawPillLabel(ctx, cm.primary, sx(pts[0]), sy(pts[0]) - Math.min(rad * 0.55, 22 * sc), "rgba(6,78,59,0.92)", "#FFFFFF", sc);
      } else if (shape.type === "angle" && pts.length >= 1) {
        ctx.beginPath();
        ctx.moveTo(sx(pts[0]), sy(pts[0]));
        for (var j = 1; j < pts.length; j++) ctx.lineTo(sx(pts[j]), sy(pts[j]));
        ctx.stroke();
        for (var a = 0; a < pts.length; a++) drawHandle(pts[a], stroke);
        if (pts.length >= 3) {
          var am = computeShapeMetrics(shape);
          drawPillLabel(ctx, am.primary, sx(pts[1]), sy(pts[1]) - 22 * sc, "rgba(157,23,77,0.92)", "#FFFFFF", sc);
        }
      }
      ctx.restore();
    });

    if (exportFullRes) {
      drawPillLabel(ctx, "ONEORA Photo Ruler · Camera/Reference Calibrated (Not ARCore)", canvas.width / 2, canvas.height - 20 * sc, "rgba(23,19,31,0.82)", "#F5EEFF", sc * 0.85);
    }
  }

  function loadPhotoImage(imgEl, filename) {
    photoState.img = imgEl;
    photoState.imgName = filename || "ONEORA_Photo_Ruler";
    var nw = imgEl.naturalWidth || 900;
    var nh = imgEl.naturalHeight || 600;
    var maxW = 900;
    var ratio = Math.min(maxW / nw, 640 / nh, 1);
    photoState.canvasW = Math.max(360, Math.round(nw * ratio));
    photoState.canvasH = Math.max(260, Math.round(nh * ratio));
    photoState.calLine = null;
    photoState.pxPerMm = 0;
    photoState.shapes = [];
    photoState.draft = null;
    photoState.mode = "calibrate";
    renderPhotoRulerUi();
  }

  function loadDemoSurfacePhoto() {
    var c = document.createElement("canvas");
    c.width = 900;
    c.height = 600;
    var ctx = c.getContext("2d");
    var grad = ctx.createLinearGradient(0, 0, 900, 600);
    grad.addColorStop(0, "#F5EFE6");
    grad.addColorStop(1, "#E7DCCB");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 900, 600);
    ctx.strokeStyle = "rgba(43,34,54,0.08)";
    for (var x = 0; x <= 900; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 600); ctx.stroke(); }
    for (var y = 0; y <= 600; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(900, y); ctx.stroke(); }
    // Reference Credit Card (85.6mm x 53.98mm -> at 3 px/mm = 256.8 x 161.9 px)
    ctx.fillStyle = "#5B3FD0";
    ctx.fillRect(70, 90, 257, 162);
    ctx.fillStyle = "#F59E0B";
    ctx.fillRect(100, 148, 42, 32);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 16px system-ui, sans-serif";
    ctx.fillText("REF CARD · 85.6 mm", 92, 125);
    ctx.font = "600 13px system-ui, sans-serif";
    ctx.fillText("Drag Calibrate across top edge", 92, 224);
    // Sample Notebook (140mm x 100mm = 420 x 300 px)
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#CBD5E1";
    ctx.lineWidth = 3;
    ctx.fillRect(410, 130, 420, 300);
    ctx.strokeRect(410, 130, 420, 300);
    ctx.fillStyle = "#334155";
    ctx.font = "700 18px system-ui, sans-serif";
    ctx.fillText("Sample Notebook (14 × 10 cm)", 465, 285);
    // Sample Coin (27mm = 81px)
    ctx.fillStyle = "#D97706";
    ctx.beginPath(); ctx.arc(200, 420, 40.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FEF3C7";
    ctx.beginPath(); ctx.arc(200, 420, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#78350F";
    ctx.font = "800 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("₹10", 200, 425);

    var img = new Image();
    img.onload = function() {
      loadPhotoImage(img, "ONEORA_Demo_Ruler");
      // Pre-calibrate the demo card so user can draw immediately or recalibrate
      photoState.calLine = { a: { x: 70, y: 90 }, b: { x: 327, y: 90 } };
      photoState.refPreset = "card";
      photoState.refMm = 85.6;
      photoState.pxPerMm = 257 / 85.6;
      photoState.mode = "line";
      renderPhotoRulerUi();
      showToast("Demo Surface Loaded", "Card calibrated (85.6 mm). Try drawing Line, Rect, Circle or Angle!", "success");
    };
    img.src = c.toDataURL("image/png");
  }

  function exportAnnotatedPhoto(shouldShare) {
    if (!photoState.img) {
      showToast("No Photo Loaded", "Take a photo, pick from gallery, or load demo first.", "warning");
      return;
    }
    var off = document.createElement("canvas");
    drawPhotoRulerCanvas(off, true);
    var filename = "ONEORA_Measure_" + Date.now() + ".png";
    off.toBlob(function(blob) {
      if (!blob) return;
      if (shouldShare && typeof global.shareFile === "function") {
        global.shareFile(blob, filename, {
          title: "ONEORA Measure",
          text: "Measured with ONEORA Photo Ruler",
          mimeType: "image/png"
        });
        return;
      }
      // Native gallery hook via OneoraNative if present
      if (global.OneoraNative && (typeof global.OneoraNative.saveImageToGallery === "function" || typeof global.OneoraNative.saveToGallery === "function")) {
        try {
          var dataUrl = off.toDataURL("image/png");
          if (typeof global.OneoraNative.saveImageToGallery === "function") {
            global.OneoraNative.saveImageToGallery(dataUrl, filename);
          } else {
            global.OneoraNative.saveToGallery(dataUrl, filename);
          }
          showToast("Saved to Gallery", filename, "success");
          return;
        } catch (e) {}
      }
      if (global.utils && typeof global.utils.downloadBlob === "function") {
        global.utils.downloadBlob(blob, filename);
      } else {
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        setTimeout(function() { URL.revokeObjectURL(url); }, 1500);
      }
      showToast(shouldShare ? "Image Saved (Share Ready)" : "Annotated Image Saved", filename, "success");
    }, "image/png");
  }

  function bindPhotoCanvasEvents() {
    var canvas = document.getElementById("measurePhotoCanvas");
    if (!canvas) return;
    function getPt(e) {
      var rect = canvas.getBoundingClientRect();
      var scaleX = canvas.width / Math.max(1, rect.width);
      var scaleY = canvas.height / Math.max(1, rect.height);
      return {
        x: Math.max(0, Math.min(canvas.width, (e.clientX - rect.left) * scaleX)),
        y: Math.max(0, Math.min(canvas.height, (e.clientY - rect.top) * scaleY))
      };
    }

    canvas.addEventListener("pointerdown", function(e) {
      if (!photoState.img) return;
      e.preventDefault();
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      }
      var pt = getPt(e);
      var m = photoState.mode;
      if (m === "calibrate") {
        photoState.pointerDown = true;
        photoState.calLine = { a: pt, b: pt };
        drawPhotoRulerCanvas();
        return;
      }
      if (m === "line" || m === "rect" || m === "circle") {
        photoState.pointerDown = true;
        photoState.draft = { type: m, pts: [pt, pt] };
        drawPhotoRulerCanvas();
        return;
      }
      if (m === "polyline" || m === "polygon") {
        if (!photoState.draft || photoState.draft.type !== m) {
          photoState.draft = { type: m, pts: [pt] };
        } else {
          photoState.draft.pts.push(pt);
        }
        haptic(6);
        drawPhotoRulerCanvas();
        syncPhotoSummaryList();
        return;
      }
      if (m === "angle") {
        if (!photoState.draft || photoState.draft.type !== "angle") {
          photoState.draft = { type: "angle", pts: [pt] };
        } else {
          photoState.draft.pts.push(pt);
          if (photoState.draft.pts.length >= 3) {
            photoState.shapes.push(photoState.draft);
            photoState.draft = null;
            haptic(12);
          }
        }
        drawPhotoRulerCanvas();
        syncPhotoSummaryList();
      }
    });

    canvas.addEventListener("pointermove", function(e) {
      if (!photoState.pointerDown || !photoState.img) return;
      e.preventDefault();
      var pt = getPt(e);
      if (photoState.mode === "calibrate" && photoState.calLine) {
        photoState.calLine.b = pt;
        var pxLen = distPx(photoState.calLine.a, photoState.calLine.b);
        if (pxLen > 4 && photoState.refMm > 0) photoState.pxPerMm = pxLen / photoState.refMm;
        drawPhotoRulerCanvas();
        return;
      }
      if (photoState.draft && photoState.draft.pts.length >= 2) {
        photoState.draft.pts[1] = pt;
        drawPhotoRulerCanvas();
      }
    });

    function finishDrag() {
      if (!photoState.pointerDown) return;
      photoState.pointerDown = false;
      if (photoState.mode === "calibrate" && photoState.calLine) {
        var px = distPx(photoState.calLine.a, photoState.calLine.b);
        if (px >= 8 && photoState.refMm > 0) {
          photoState.pxPerMm = px / photoState.refMm;
          photoState.mode = "line";
          haptic(14);
          showToast("Calibrated!", photoState.pxPerMm.toFixed(2) + " px/mm · Draw shapes now", "success");
          renderPhotoRulerUi();
        }
        return;
      }
      if (photoState.draft && (photoState.draft.type === "line" || photoState.draft.type === "rect" || photoState.draft.type === "circle")) {
        if (distPx(photoState.draft.pts[0], photoState.draft.pts[1]) >= 6) {
          var met = computeShapeMetrics(photoState.draft);
          if (met.cm > 0) saveMeasuredValue(photoState.draft.type.toUpperCase() + " (" + met.primary + ")", met.cm);
          photoState.shapes.push(photoState.draft);
          haptic(10);
        }
        photoState.draft = null;
        drawPhotoRulerCanvas();
        syncPhotoSummaryList();
      }
    }

    canvas.addEventListener("pointerup", finishDrag);
    canvas.addEventListener("pointercancel", finishDrag);
  }

  function syncPhotoSummaryList() {
    var list = document.getElementById("measurePhotoShapesList");
    var finishBtn = document.getElementById("measureFinishShapeBtn");
    if (finishBtn) {
      var canFinish = photoState.draft && ((photoState.draft.type === "polyline" && photoState.draft.pts.length >= 2) || (photoState.draft.type === "polygon" && photoState.draft.pts.length >= 3));
      finishBtn.classList.toggle("hidden", !canFinish);
    }
    if (!list) return;
    if (!photoState.shapes.length) {
      list.innerHTML = '<p class="text-xs text-[#5C506B] dark:text-[#C5B9DA] py-2">No measurements drawn yet. Calibrate with a reference object, then select Line, Polyline, Polygon, Rectangle, Circle or Angle.</p>';
      return;
    }
    list.innerHTML = photoState.shapes.map(function(sh, idx) {
      var m = computeShapeMetrics(sh);
      return '<div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)]">' +
        '<div class="min-w-0">' +
        '<span class="text-[11px] font-extrabold uppercase tracking-wide text-[#0C667E] dark:text-[#7CE3F5]">#' + (idx + 1) + ' ' + escHtml(sh.type) + '</span>' +
        '<div class="text-sm font-extrabold tabular-nums truncate">' + escHtml(m.primary) + '</div>' +
        '</div>' +
        '<button type="button" data-del-shape="' + idx + '" aria-label="Remove measurement" class="w-10 h-10 rounded-full text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 flex items-center justify-center shrink-0 font-bold">✕</button>' +
        '</div>';
    }).join("");
    list.querySelectorAll("[data-del-shape]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var i = parseInt(btn.getAttribute("data-del-shape"), 10);
        photoState.shapes.splice(i, 1);
        drawPhotoRulerCanvas();
        syncPhotoSummaryList();
      });
    });
  }

  function renderPhotoRulerUi() {
    var host = document.getElementById("measureSubPanel");
    if (!host) return;
    var calText = photoState.pxPerMm > 0
      ? "Calibrated · " + photoState.pxPerMm.toFixed(2) + " px/mm (" + fmtNum(mmToUnit(photoState.refMm, photoState.unit), 2) + " " + photoState.unit + ")"
      : "Step 1: Draw Calibrate line across reference object";

    var modes = [
      { id: "calibrate", label: "Calibrate" },
      { id: "line", label: "Line" },
      { id: "polyline", label: "Polyline" },
      { id: "polygon", label: "Polygon" },
      { id: "rect", label: "Rectangle" },
      { id: "circle", label: "Circle" },
      { id: "angle", label: "Angle" }
    ];

    host.innerHTML =
      '<div class="space-y-4">' +
        '<div class="oneora-surface p-4 space-y-3">' +
          '<div class="flex flex-wrap items-center gap-2">' +
            '<label class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold cursor-pointer min-h-[44px] shadow-sm">' +
              '<span>📷 ' + (isBn() ? "ছবি তুলুন" : "Take Photo") + '</span>' +
              '<input type="file" id="measurePhotoCamInput" accept="image/*" capture="environment" class="hidden" />' +
            '</label>' +
            '<label class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--oneora-bg)] border border-[var(--oneora-border-strong)] text-xs font-extrabold cursor-pointer min-h-[44px]">' +
              '<span>🖼️ ' + (isBn() ? "গ্যালারি" : "Pick Photo") + '</span>' +
              '<input type="file" id="measurePhotoFileInput" accept="image/*" class="hidden" />' +
            '</label>' +
            '<button type="button" id="measureDemoSurfaceBtn" class="px-4 py-2.5 rounded-full bg-[#CFF5FA] dark:bg-[#183640] text-[#0C667E] dark:text-[#7CE3F5] text-xs font-extrabold min-h-[44px]">Try Demo Surface</button>' +
          '</div>' +

          '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">' +
            '<div>' +
              '<label class="block text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Reference Object</label>' +
              '<select id="measureRefPreset" class="oneora-input text-xs font-bold min-h-[44px]">' +
                '<option value="card"' + (photoState.refPreset === "card" ? " selected" : "") + '>Credit / PAN Card (85.6 mm)</option>' +
                '<option value="coin10"' + (photoState.refPreset === "coin10" ? " selected" : "") + '>₹10 Coin (27 mm)</option>' +
                '<option value="coin5"' + (photoState.refPreset === "coin5" ? " selected" : "") + '>₹5 Coin (23 mm)</option>' +
                '<option value="a4w"' + (photoState.refPreset === "a4w" ? " selected" : "") + '>A4 Paper Width (210 mm)</option>' +
                '<option value="a4h"' + (photoState.refPreset === "a4h" ? " selected" : "") + '>A4 Paper Height (297 mm)</option>' +
                '<option value="custom"' + (photoState.refPreset === "custom" ? " selected" : "") + '>Custom Known Length</option>' +
              '</select>' +
            '</div>' +
            '<div>' +
              '<label class="block text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Known Length (' + escHtml(photoState.unit) + ')</label>' +
              '<input type="number" step="any" min="0.1" id="measureRefValInput" value="' + escHtml(fmtNum(mmToUnit(photoState.refMm, photoState.unit), 2)) + '" class="oneora-input text-xs font-bold min-h-[44px]" />' +
            '</div>' +
            '<div>' +
              '<label class="block text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Display Unit</label>' +
              '<select id="measurePhotoUnitSel" class="oneora-input text-xs font-bold min-h-[44px]">' +
                ['mm', 'cm', 'm', 'in', 'ft'].map(function(u) {
                  return '<option value="' + u + '"' + (photoState.unit === u ? " selected" : "") + '>' + u.toUpperCase() + '</option>';
                }).join("") +
              '</select>' +
            '</div>' +
          '</div>' +

          '<div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl ' + (photoState.pxPerMm > 0 ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-amber-500/12 text-amber-800 dark:text-amber-300') + ' text-xs font-bold">' +
            '<span>' + escHtml(calText) + '</span>' +
          '</div>' +

          '<div class="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">' +
            modes.map(function(m) {
              var active = photoState.mode === m.id;
              return '<button type="button" data-photo-mode="' + m.id + '" class="min-h-[44px] px-3.5 rounded-xl text-xs font-extrabold whitespace-nowrap border transition ' + (active ? 'bg-[#5B3FD0] text-white border-[#5B3FD0]' : 'bg-[var(--oneora-bg)] text-[#2B2236] dark:text-[#F5EEFF] border-[var(--oneora-border)]') + '">' + escHtml(m.label) + '</button>';
            }).join("") +
          '</div>' +

          '<div class="relative rounded-2xl overflow-hidden bg-[#17131F] border border-[var(--oneora-border)]">' +
            '<canvas id="measurePhotoCanvas" class="w-full h-auto block select-none" style="touch-action:none;"></canvas>' +
          '</div>' +

          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<div class="flex flex-wrap items-center gap-2">' +
              '<button type="button" id="measureFinishShapeBtn" class="hidden min-h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-extrabold">✓ Finish Shape</button>' +
              '<button type="button" id="measureUndoBtn" class="min-h-[44px] px-3.5 rounded-xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)] text-xs font-bold">↩ Undo</button>' +
              '<button type="button" id="measureClearBtn" class="min-h-[44px] px-3.5 rounded-xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)] text-xs font-bold text-rose-600 dark:text-rose-400">Clear</button>' +
            '</div>' +
            '<div class="flex flex-wrap items-center gap-2">' +
              '<button type="button" id="measureSaveImgBtn" class="min-h-[44px] px-4 rounded-xl bg-[#0C667E] text-white text-xs font-extrabold">💾 Save Image</button>' +
              '<button type="button" id="measureShareImgBtn" class="min-h-[44px] px-4 rounded-xl bg-[#5B3FD0] text-white text-xs font-extrabold">↗ Share</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="oneora-surface p-4 space-y-2.5">' +
          '<h3 class="text-sm font-extrabold">Measurements</h3>' +
          '<div id="measurePhotoShapesList" class="space-y-2"></div>' +
        '</div>' +
      '</div>';

    drawPhotoRulerCanvas();
    bindPhotoCanvasEvents();
    syncPhotoSummaryList();

    function handleFilePick(input) {
      if (!input || !input.files || !input.files[0]) return;
      var f = input.files[0];
      var reader = new FileReader();
      reader.onload = function(ev) {
        var img = new Image();
        img.onload = function() { loadPhotoImage(img, f.name.replace(/\.[^.]+$/, "")); };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(f);
    }

    var camIn = document.getElementById("measurePhotoCamInput");
    var fileIn = document.getElementById("measurePhotoFileInput");
    if (camIn) camIn.addEventListener("change", function() { handleFilePick(camIn); });
    if (fileIn) fileIn.addEventListener("change", function() { handleFilePick(fileIn); });
    var demoBtn = document.getElementById("measureDemoSurfaceBtn");
    if (demoBtn) demoBtn.addEventListener("click", loadDemoSurfacePhoto);

    var presetSel = document.getElementById("measureRefPreset");
    if (presetSel) {
      presetSel.addEventListener("change", function() {
        var v = presetSel.value;
        photoState.refPreset = v;
        if (v === "card") photoState.refMm = 85.6;
        else if (v === "coin10") photoState.refMm = 27;
        else if (v === "coin5") photoState.refMm = 23;
        else if (v === "a4w") photoState.refMm = 210;
        else if (v === "a4h") photoState.refMm = 297;
        if (photoState.calLine) {
          var px = distPx(photoState.calLine.a, photoState.calLine.b);
          if (px > 4) photoState.pxPerMm = px / photoState.refMm;
        }
        renderPhotoRulerUi();
      });
    }

    var refValIn = document.getElementById("measureRefValInput");
    if (refValIn) {
      refValIn.addEventListener("change", function() {
        var num = parseFloat(refValIn.value);
        if (isFinite(num) && num > 0) {
          photoState.refPreset = "custom";
          photoState.refMm = unitToMm(num, photoState.unit);
          if (photoState.calLine) {
            var px = distPx(photoState.calLine.a, photoState.calLine.b);
            if (px > 4) photoState.pxPerMm = px / photoState.refMm;
          }
          renderPhotoRulerUi();
        }
      });
    }

    var unitSel = document.getElementById("measurePhotoUnitSel");
    if (unitSel) {
      unitSel.addEventListener("change", function() {
        photoState.unit = unitSel.value;
        renderPhotoRulerUi();
      });
    }

    host.querySelectorAll("[data-photo-mode]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        photoState.mode = btn.getAttribute("data-photo-mode");
        photoState.draft = null;
        haptic(6);
        renderPhotoRulerUi();
      });
    });

    var finBtn = document.getElementById("measureFinishShapeBtn");
    if (finBtn) {
      finBtn.addEventListener("click", function() {
        if (photoState.draft && photoState.draft.pts.length >= 2) {
          var met = computeShapeMetrics(photoState.draft);
          if (met.cm > 0) saveMeasuredValue(photoState.draft.type.toUpperCase(), met.cm);
          photoState.shapes.push(photoState.draft);
          photoState.draft = null;
          haptic(12);
          drawPhotoRulerCanvas();
          syncPhotoSummaryList();
        }
      });
    }

    var undoBtn = document.getElementById("measureUndoBtn");
    if (undoBtn) {
      undoBtn.addEventListener("click", function() {
        if (photoState.draft && photoState.draft.pts.length > 0) {
          photoState.draft.pts.pop();
          if (!photoState.draft.pts.length) photoState.draft = null;
        } else {
          photoState.shapes.pop();
        }
        drawPhotoRulerCanvas();
        syncPhotoSummaryList();
      });
    }

    var clearBtn = document.getElementById("measureClearBtn");
    if (clearBtn) {
      clearBtn.addEventListener("click", function() {
        photoState.shapes = [];
        photoState.draft = null;
        drawPhotoRulerCanvas();
        syncPhotoSummaryList();
      });
    }

    var saveBtn = document.getElementById("measureSaveImgBtn");
    var shareBtn = document.getElementById("measureShareImgBtn");
    if (saveBtn) saveBtn.addEventListener("click", function() { exportAnnotatedPhoto(false); });
    if (shareBtn) shareBtn.addEventListener("click", function() { exportAnnotatedPhoto(true); });
  }

  // =========================================================================
  // 2. HEIGHT & DISTANCE (CAMERA + TILT TRIGONOMETRY)
  // =========================================================================
  function stopHeightResources() {
    if (heightState.stream) {
      try {
        heightState.stream.getTracks().forEach(function(t) { t.stop(); });
      } catch (e) {}
      heightState.stream = null;
    }
    if (heightState.orientHandler) {
      window.removeEventListener("deviceorientation", heightState.orientHandler);
      heightState.orientHandler = null;
    }
    if (heightState.nativePollTimer) {
      clearInterval(heightState.nativePollTimer);
      heightState.nativePollTimer = null;
    }
    heightState.sensorActive = false;
  }

  function updateHeightLiveReadout() {
    var pitchEl = document.getElementById("measureHeightPitchVal");
    var liveDistEl = document.getElementById("measureHeightLiveDist");
    var resDistEl = document.getElementById("measureHeightResDist");
    var resHeightEl = document.getElementById("measureHeightResHeight");
    var p = heightState.manualMode ? heightState.pitchDeg : heightState.smoothedPitch;
    if (pitchEl) {
      var rel = p - 90;
      pitchEl.textContent = (rel >= 0 ? "+" : "") + rel.toFixed(1) + "°";
    }
    if (liveDistEl) {
      var dep = 90 - p;
      if (dep > 1.5 && dep < 86) {
        var dLive = heightState.eyeHeightM / Math.tan((dep * Math.PI) / 180);
        liveDistEl.textContent = "Est. ground distance: " + fmtNum(dLive, 2) + " m (" + fmtNum(dLive * 3.28084, 1) + " ft)";
      } else {
        liveDistEl.textContent = "Tilt phone slightly down to aim at object's base";
      }
    }
    if (resDistEl) {
      resDistEl.textContent = heightState.distanceM != null
        ? fmtNum(heightState.distanceM, 2) + " m (" + fmtNum(heightState.distanceM * 3.28084, 1) + " ft)"
        : "—";
    }
    if (resHeightEl) {
      resHeightEl.textContent = heightState.heightM != null
        ? fmtNum(heightState.heightM, 2) + " m (" + fmtNum(heightState.heightM * 3.28084, 1) + " ft)"
        : "—";
    }
  }

  function startHeightSensors() {
    stopHeightResources();
    // Native bridge option first
    if (global.OneoraNative && typeof global.OneoraNative.getTiltPitch === "function") {
      heightState.sensorAvailable = true;
      heightState.sensorActive = true;
      heightState.nativePollTimer = setInterval(function() {
        try {
          var val = Number(global.OneoraNative.getTiltPitch());
          if (isFinite(val)) {
            heightState.smoothedPitch = heightState.smoothedPitch * 0.75 + val * 0.25;
            updateHeightLiveReadout();
          }
        } catch (e) {}
      }, 60);
      return;
    }

    function attachWebOrientation() {
      heightState.orientHandler = function(ev) {
        if (typeof ev.beta === "number" && isFinite(ev.beta)) {
          heightState.sensorAvailable = true;
          heightState.sensorActive = true;
          var clamped = Math.max(5, Math.min(175, ev.beta));
          heightState.smoothedPitch = heightState.smoothedPitch * 0.78 + clamped * 0.22;
          if (!heightState.manualMode) updateHeightLiveReadout();
        }
      };
      window.addEventListener("deviceorientation", heightState.orientHandler);
    }

    if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
      DeviceOrientationEvent.requestPermission().then(function(state) {
        if (state === "granted") {
          attachWebOrientation();
        } else {
          heightState.manualMode = true;
          showToast("Sensor Permission Denied", "Use the manual tilt slider below instead.", "warning");
          updateHeightLiveReadout();
        }
      }).catch(function() {
        heightState.manualMode = true;
      });
    } else if (typeof window.DeviceOrientationEvent !== "undefined") {
      attachWebOrientation();
    } else {
      heightState.manualMode = true;
    }
  }

  function startHeightCamera() {
    var vid = document.getElementById("measureHeightVideo");
    var msg = document.getElementById("measureHeightCamMsg");
    if (!vid || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (msg) msg.textContent = "Camera unavailable in this browser — manual & sensor mode still active.";
      return;
    }
    if (msg) msg.textContent = "Starting rear camera...";
    navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false
    }).then(function(stream) {
      heightState.stream = stream;
      vid.srcObject = stream;
      vid.play().catch(function() {});
      if (msg) msg.classList.add("hidden");
    }).catch(function(err) {
      if (msg) {
        msg.classList.remove("hidden");
        msg.textContent = "Camera permission denied or unavailable (" + (err && err.name ? err.name : "blocked") + "). You can still measure using the tilt angle.";
      }
    });
  }

  function renderHeightDistanceUi() {
    var host = document.getElementById("measureSubPanel");
    if (!host) return;
    var dispEye = heightState.eyeUnit === "cm"
      ? fmtNum(heightState.eyeHeightM * 100, 1)
      : heightState.eyeUnit === "ft"
        ? fmtNum(heightState.eyeHeightM * 3.28084, 2)
        : fmtNum(heightState.eyeHeightM, 2);

    host.innerHTML =
      '<div class="space-y-4">' +
        '<div class="oneora-surface p-4 space-y-3">' +
          '<div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 items-end">' +
            '<div>' +
              '<label class="block text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Your Eye / Phone Height</label>' +
              '<input type="number" step="0.01" min="0.2" id="measureEyeInput" value="' + escHtml(dispEye) + '" class="oneora-input text-sm font-extrabold min-h-[44px]" />' +
            '</div>' +
            '<div>' +
              '<label class="block text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Unit</label>' +
              '<select id="measureEyeUnit" class="oneora-input text-xs font-bold min-h-[44px]">' +
                '<option value="m"' + (heightState.eyeUnit === "m" ? " selected" : "") + '>Meters (m)</option>' +
                '<option value="cm"' + (heightState.eyeUnit === "cm" ? " selected" : "") + '>Centimeters (cm)</option>' +
                '<option value="ft"' + (heightState.eyeUnit === "ft" ? " selected" : "") + '>Feet (ft)</option>' +
              '</select>' +
            '</div>' +
            '<div class="col-span-2 sm:col-span-1 flex gap-2">' +
              '<button type="button" id="measureStartHeightCamBtn" class="flex-1 min-h-[44px] px-3 rounded-xl bg-[#5B3FD0] text-white text-xs font-extrabold">📷 Start Camera &amp; Sensor</button>' +
            '</div>' +
          '</div>' +

          '<div class="relative rounded-2xl overflow-hidden bg-[#17131F] aspect-[4/3] sm:aspect-video flex items-center justify-center border border-[var(--oneora-border)]">' +
            '<video id="measureHeightVideo" playsinline muted autoplay class="w-full h-full object-cover"></video>' +
            '<div id="measureHeightCamMsg" class="absolute inset-0 flex items-center justify-center p-4 text-center text-xs font-bold text-white/85 bg-[#17131F]/80">Tap "Start Camera &amp; Sensor" to aim with live camera, or adjust Manual Tilt below.</div>' +
            '<div class="pointer-events-none absolute inset-0 flex items-center justify-center">' +
              '<svg width="96" height="96" viewBox="0 0 96 96" fill="none">' +
                '<circle cx="48" cy="48" r="24" stroke="#38BDF8" stroke-width="2" stroke-dasharray="6 4"/>' +
                '<line x1="48" y1="8" x2="48" y2="38" stroke="#FFFFFF" stroke-width="2"/>' +
                '<line x1="48" y1="58" x2="48" y2="88" stroke="#FFFFFF" stroke-width="2"/>' +
                '<line x1="8" y1="48" x2="38" y2="48" stroke="#FFFFFF" stroke-width="2"/>' +
                '<line x1="58" y1="48" x2="88" y2="48" stroke="#FFFFFF" stroke-width="2"/>' +
                '<circle cx="48" cy="48" r="3" fill="#F59E0B"/>' +
              '</svg>' +
            '</div>' +
            '<div class="absolute top-3 left-3 px-3 py-1.5 rounded-xl bg-black/70 text-white text-xs font-extrabold tabular-nums">Tilt: <span id="measureHeightPitchVal">0.0°</span></div>' +
            '<div id="measureHeightLiveDist" class="absolute bottom-3 left-3 right-3 px-3 py-1.5 rounded-xl bg-black/70 text-white text-xs font-bold text-center">Aim crosshair at the bottom (ground) of the object</div>' +
          '</div>' +

          '<div class="p-3 rounded-2xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)] space-y-2">' +
            '<div class="flex items-center justify-between gap-2">' +
              '<label class="flex items-center gap-2 text-xs font-bold cursor-pointer">' +
                '<input type="checkbox" id="measureHeightManualChk" ' + (heightState.manualMode ? "checked" : "") + ' class="w-4 h-4 accent-[#5B3FD0]" />' +
                '<span>Manual Tilt Slider (Fallback / Desktop Test)</span>' +
              '</label>' +
            '</div>' +
            '<input type="range" id="measureHeightSlider" min="15" max="155" step="0.5" value="' + heightState.pitchDeg + '" class="w-full accent-[#5B3FD0]" />' +
          '</div>' +

          '<div class="grid grid-cols-2 gap-2.5">' +
            '<button type="button" id="measureLockBaseBtn" class="min-h-[48px] px-4 rounded-2xl bg-[#0C667E] hover:opacity-95 text-white text-xs sm:text-sm font-extrabold">1. Lock Base (Distance)</button>' +
            '<button type="button" id="measureLockTopBtn" class="min-h-[48px] px-4 rounded-2xl bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs sm:text-sm font-extrabold">2. Lock Top (Height)</button>' +
          '</div>' +

          '<div class="grid grid-cols-2 gap-3">' +
            '<div class="p-3.5 rounded-2xl bg-[#CFF5FA]/55 dark:bg-[#183640]/80 border border-[var(--oneora-border)]">' +
              '<div class="text-[11px] font-bold text-[#0C667E] dark:text-[#7CE3F5]">Distance to Object</div>' +
              '<div id="measureHeightResDist" class="text-lg font-extrabold tabular-nums mt-0.5">—</div>' +
            '</div>' +
            '<div class="p-3.5 rounded-2xl bg-[#E4D9FF]/60 dark:bg-[#2D2347]/80 border border-[var(--oneora-border)]">' +
              '<div class="text-[11px] font-bold text-[#4B2FB8] dark:text-[#CFC1FF]">Estimated Height</div>' +
              '<div id="measureHeightResHeight" class="text-lg font-extrabold tabular-nums mt-0.5">—</div>' +
            '</div>' +
          '</div>' +

          '<div class="flex flex-wrap gap-2">' +
            '<button type="button" id="measureHeightResetBtn" class="min-h-[44px] px-4 rounded-xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)] text-xs font-bold">Reset</button>' +
          '</div>' +
        '</div>' +

        '<div class="oneora-surface p-4 space-y-1.5">' +
          '<h3 class="text-xs font-extrabold uppercase tracking-wider text-[#5B3FD0] dark:text-[#CBBBFF]">Accuracy Tips</h3>' +
          '<ul class="text-xs text-[#5C506B] dark:text-[#C5B9DA] space-y-1 list-disc pl-4">' +
            '<li>Stand on flat, level ground at the same floor level as the object base.</li>' +
            '<li>Enter your exact eye/phone height from the ground (usually 12–15 cm less than your standing height).</li>' +
            '<li>Best accuracy is between 1.5 m and 25 m distance. Hold the phone steady with both hands when locking Base and Top.</li>' +
          '</ul>' +
        '</div>' +
      '</div>';

    updateHeightLiveReadout();

    var eyeIn = document.getElementById("measureEyeInput");
    var eyeU = document.getElementById("measureEyeUnit");
    function saveEye() {
      var val = parseFloat(eyeIn ? eyeIn.value : "1.55");
      if (!isFinite(val) || val <= 0) return;
      var m = heightState.eyeUnit === "cm" ? val / 100 : heightState.eyeUnit === "ft" ? val * 0.3048 : val;
      heightState.eyeHeightM = Math.max(0.2, Math.min(5, m));
      try { localStorage.setItem(EYE_HEIGHT_KEY, String(heightState.eyeHeightM)); } catch (e) {}
      updateHeightLiveReadout();
    }
    if (eyeIn) eyeIn.addEventListener("input", saveEye);
    if (eyeU) {
      eyeU.addEventListener("change", function() {
        heightState.eyeUnit = eyeU.value;
        renderHeightDistanceUi();
      });
    }

    var startBtn = document.getElementById("measureStartHeightCamBtn");
    if (startBtn) {
      startBtn.addEventListener("click", function() {
        haptic(10);
        heightState.manualMode = false;
        var chk = document.getElementById("measureHeightManualChk");
        if (chk) chk.checked = false;
        startHeightSensors();
        startHeightCamera();
      });
    }

    var manChk = document.getElementById("measureHeightManualChk");
    var slider = document.getElementById("measureHeightSlider");
    if (manChk) {
      manChk.addEventListener("change", function() {
        heightState.manualMode = manChk.checked;
        updateHeightLiveReadout();
      });
    }
    if (slider) {
      slider.addEventListener("input", function() {
        heightState.manualMode = true;
        if (manChk) manChk.checked = true;
        heightState.pitchDeg = parseFloat(slider.value);
        updateHeightLiveReadout();
      });
    }

    var lockBase = document.getElementById("measureLockBaseBtn");
    if (lockBase) {
      lockBase.addEventListener("click", function() {
        var p = heightState.manualMode ? heightState.pitchDeg : heightState.smoothedPitch;
        var dep = 90 - p;
        if (dep <= 1 || dep >= 87) {
          showToast("Tilt Down Slightly", "Aim the crosshair at the bottom where the object meets the ground.", "warning");
          return;
        }
        heightState.basePitch = p;
        heightState.distanceM = heightState.eyeHeightM / Math.tan((dep * Math.PI) / 180);
        saveMeasuredValue("Distance", heightState.distanceM * 100);
        haptic(14);
        updateHeightLiveReadout();
        showToast("Base Locked", "Distance: " + fmtNum(heightState.distanceM, 2) + " m. Now aim at the top!", "success");
      });
    }

    var lockTop = document.getElementById("measureLockTopBtn");
    if (lockTop) {
      lockTop.addEventListener("click", function() {
        if (heightState.distanceM == null) {
          showToast("Lock Base First", "Step 1: Aim at the object's base and tap Lock Base.", "warning");
          return;
        }
        var p = heightState.manualMode ? heightState.pitchDeg : heightState.smoothedPitch;
        var elev = p - 90;
        var h = heightState.eyeHeightM + heightState.distanceM * Math.tan((elev * Math.PI) / 180);
        heightState.topPitch = p;
        heightState.heightM = Math.max(0.01, h);
        saveMeasuredValue("Height", heightState.heightM * 100);
        haptic([12, 24, 14]);
        updateHeightLiveReadout();
        showToast("Height Measured", fmtNum(heightState.heightM, 2) + " m (" + fmtNum(heightState.heightM * 3.28084, 1) + " ft)", "success");
      });
    }

    var resetBtn = document.getElementById("measureHeightResetBtn");
    if (resetBtn) {
      resetBtn.addEventListener("click", function() {
        heightState.basePitch = null;
        heightState.topPitch = null;
        heightState.distanceM = null;
        heightState.heightM = null;
        updateHeightLiveReadout();
      });
    }
  }

  // =========================================================================
  // 3. SCREEN RULER, BUBBLE LEVEL & INCLINOMETER
  // =========================================================================
  function stopLevelSensors() {
    if (rulerState.motionHandler) {
      window.removeEventListener("devicemotion", rulerState.motionHandler);
      rulerState.motionHandler = null;
    }
    if (rulerState.orientHandler) {
      window.removeEventListener("deviceorientation", rulerState.orientHandler);
      rulerState.orientHandler = null;
    }
    rulerState.sensorActive = false;
  }

  function updateLevelVisuals() {
    var x = rulerState.tiltX - rulerState.zeroX;
    var y = rulerState.tiltY - rulerState.zeroY;
    var xEl = document.getElementById("measureLevelX");
    var yEl = document.getElementById("measureLevelY");
    var dot = document.getElementById("measureBubbleDot");
    var ring = document.getElementById("measureBubbleRing");
    var status = document.getElementById("measureLevelStatus");
    if (xEl) xEl.textContent = (x >= 0 ? "+" : "") + x.toFixed(1) + "°";
    if (yEl) yEl.textContent = (y >= 0 ? "+" : "") + y.toFixed(1) + "°";
    var isFlat = Math.abs(x) <= 0.8 && Math.abs(y) <= 0.8;
    if (dot) {
      var dx = Math.max(-68, Math.min(68, (x / 45) * 68));
      var dy = Math.max(-68, Math.min(68, (y / 45) * 68));
      dot.setAttribute("cx", String(100 + dx));
      dot.setAttribute("cy", String(100 + dy));
      dot.setAttribute("fill", isFlat ? "#10B981" : "#38BDF8");
    }
    if (ring) ring.setAttribute("stroke", isFlat ? "#10B981" : "#5B3FD0");
    if (status) {
      status.textContent = isFlat ? "✓ PERFECTLY LEVEL" : "Tilt to center bubble";
      status.className = "text-xs font-extrabold px-3 py-1 rounded-full " + (isFlat ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-[var(--oneora-bg)] text-[#5C506B] dark:text-[#C5B9DA]");
    }
    if (isFlat && Date.now() - rulerState.lastLevelHaptic > 1600) {
      rulerState.lastLevelHaptic = Date.now();
      haptic(10);
    }

    // Inclinometer update
    if (!rulerState.inclineFrozen) {
      var ang = rulerState.inclineDeg - rulerState.inclineZero;
      var angEl = document.getElementById("measureInclineDeg");
      var slopeEl = document.getElementById("measureInclineSlope");
      var needle = document.getElementById("measureInclineNeedle");
      if (angEl) angEl.textContent = ang.toFixed(1) + "°";
      if (slopeEl) {
        var slope = Math.abs(ang) < 88 ? Math.tan((Math.abs(ang) * Math.PI) / 180) * 100 : 999;
        slopeEl.textContent = "Slope: " + (slope >= 999 ? ">999%" : slope.toFixed(1) + "%");
      }
      if (needle) {
        needle.setAttribute("transform", "rotate(" + Math.max(-90, Math.min(90, ang)) + " 120 120)");
      }
    }
  }

  function startLevelSensors() {
    stopLevelSensors();
    function attach() {
      rulerState.motionHandler = function(ev) {
        var g = ev.accelerationIncludingGravity;
        if (g && typeof g.x === "number" && typeof g.y === "number" && typeof g.z === "number") {
          rulerState.sensorAvailable = true;
          rulerState.sensorActive = true;
          var rx = (Math.atan2(g.x, Math.sqrt(g.y * g.y + g.z * g.z)) * 180) / Math.PI;
          var ry = (Math.atan2(g.y, Math.sqrt(g.x * g.x + g.z * g.z)) * 180) / Math.PI;
          rulerState.tiltX = rulerState.tiltX * 0.75 + rx * 0.25;
          rulerState.tiltY = rulerState.tiltY * 0.75 + ry * 0.25;
          rulerState.inclineDeg = rulerState.inclineDeg * 0.75 + ((Math.atan2(g.x, g.y) * 180) / Math.PI) * 0.25;
          updateLevelVisuals();
        }
      };
      rulerState.orientHandler = function(ev) {
        if (rulerState.sensorAvailable) return;
        if (typeof ev.gamma === "number" && typeof ev.beta === "number") {
          rulerState.sensorActive = true;
          rulerState.tiltX = rulerState.tiltX * 0.75 + Math.max(-45, Math.min(45, ev.gamma)) * 0.25;
          rulerState.tiltY = rulerState.tiltY * 0.75 + Math.max(-45, Math.min(45, ev.beta)) * 0.25;
          rulerState.inclineDeg = rulerState.tiltX;
          updateLevelVisuals();
        }
      };
      window.addEventListener("devicemotion", rulerState.motionHandler);
      window.addEventListener("deviceorientation", rulerState.orientHandler);
    }

    if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
      DeviceMotionEvent.requestPermission().then(function(st) {
        if (st === "granted") attach();
        else showToast("Accelerometer Permission Denied", "Use the manual sliders to test.", "warning");
      }).catch(attach);
    } else {
      attach();
    }
  }

  function drawScreenRulerCanvas() {
    var canvas = document.getElementById("measureScreenRulerCanvas");
    if (!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cssW = Math.max(280, canvas.clientWidth || 320);
    var cssH = 420;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    var ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    var isDark = document.documentElement.classList.contains("dark");
    ctx.fillStyle = isDark ? "#221C2E" : "#FFFBF4";
    ctx.fillRect(0, 0, cssW, cssH);

    var ppmm = rulerState.pxPerMm;
    var maxMm = Math.floor((cssH - 16) / ppmm);
    ctx.strokeStyle = isDark ? "#E4D9FF" : "#2B2236";
    ctx.fillStyle = isDark ? "#F5EEFF" : "#2B2236";
    ctx.font = "700 11px 'Plus Jakarta Sans', system-ui, sans-serif";

    // Left edge: mm & cm
    for (var mm = 0; mm <= maxMm; mm++) {
      var y = 10 + mm * ppmm;
      var isCm = mm % 10 === 0;
      var isHalf = mm % 5 === 0;
      var tickW = isCm ? 34 : isHalf ? 22 : 12;
      ctx.lineWidth = isCm ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(tickW, y);
      ctx.stroke();
      if (isCm) {
        ctx.textAlign = "left";
        ctx.fillText(String(mm / 10) + " cm", 40, y + 4);
      }
    }

    // Right edge: inches (1/16")
    var ppIn = ppmm * 25.4;
    var maxSixteenths = Math.floor(((cssH - 16) / ppIn) * 16);
    for (var s = 0; s <= maxSixteenths; s++) {
      var iy = 10 + (s / 16) * ppIn;
      var isIn = s % 16 === 0;
      var isH = s % 8 === 0;
      var isQ = s % 4 === 0;
      var tw = isIn ? 34 : isH ? 24 : isQ ? 17 : 10;
      ctx.lineWidth = isIn ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(cssW, iy);
      ctx.lineTo(cssW - tw, iy);
      ctx.stroke();
      if (isIn) {
        ctx.textAlign = "right";
        ctx.fillText(String(s / 16) + '"', cssW - 40, iy + 4);
      }
    }

    // Draggable caliper band
    var calY = Math.max(10, Math.min(cssH - 10, 10 + rulerState.caliperMm * ppmm));
    ctx.fillStyle = "rgba(91, 63, 208, 0.14)";
    ctx.fillRect(0, 10, cssW, calY - 10);
    ctx.strokeStyle = "#5B3FD0";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, calY);
    ctx.lineTo(cssW, calY);
    ctx.stroke();

    // Drag handle pill
    var label = fmtNum(rulerState.caliperMm / 10, 2) + " cm · " + fmtNum(rulerState.caliperMm, 1) + " mm · " + fmtNum(rulerState.caliperMm / 25.4, 2) + '"';
    ctx.fillStyle = "#5B3FD0";
    var bw = Math.min(cssW - 24, 224);
    var bx = (cssW - bw) / 2;
    var by = Math.max(14, Math.min(cssH - 34, calY - 14));
    ctx.fillRect(bx, by, bw, 28);
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.fillText(label, cssW / 2, by + 18);
  }

  function renderRulerLevelUi() {
    var host = document.getElementById("measureSubPanel");
    if (!host) return;
    var subTools = [
      { id: "screen", label: "Screen Ruler" },
      { id: "level", label: "Bubble Level" },
      { id: "angle", label: "Inclinometer / Angle" }
    ];

    var bodyHtml = "";
    if (rulerState.tool === "screen") {
      var cardPxW = Math.round(85.6 * rulerState.pxPerMm);
      var cardPxH = Math.round(53.98 * rulerState.pxPerMm);
      bodyHtml =
        '<div class="oneora-surface p-4 space-y-3">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<div><h3 class="text-sm font-extrabold">Screen Ruler (Drag purple line)</h3><p class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">Left: cm/mm · Right: inches · Calibrated: ' + rulerState.pxPerMm.toFixed(2) + ' px/mm</p></div>' +
          '</div>' +
          '<div class="rounded-2xl overflow-hidden border border-[var(--oneora-border)]">' +
            '<canvas id="measureScreenRulerCanvas" class="w-full block" style="height:420px;touch-action:none;"></canvas>' +
          '</div>' +
          '<div class="p-3.5 rounded-2xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)] space-y-2.5">' +
            '<div class="flex items-center justify-between gap-2">' +
              '<span class="text-xs font-extrabold">Card Calibration (85.6 mm Credit / PAN Card)</span>' +
              '<button type="button" id="measureResetPpmmBtn" class="text-xs font-bold text-[#5B3FD0] min-h-[36px] px-2">Reset Default</button>' +
            '</div>' +
            '<p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA]">Place a standard debit/credit/PAN card on your screen and adjust the slider until the box matches its exact width.</p>' +
            '<div class="overflow-x-auto py-1"><div id="measureCardCalBox" class="rounded-xl bg-gradient-to-br from-[#5B3FD0] to-[#3B73E6] text-white flex items-center justify-center text-xs font-extrabold shadow-md" style="width:' + cardPxW + 'px;height:' + cardPxH + 'px;">85.6 mm × 54 mm</div></div>' +
            '<input type="range" id="measurePpmmSlider" min="2.2" max="9.5" step="0.02" value="' + rulerState.pxPerMm + '" class="w-full accent-[#5B3FD0]" />' +
          '</div>' +
        '</div>';
    } else if (rulerState.tool === "level") {
      bodyHtml =
        '<div class="oneora-surface p-4 space-y-4 text-center">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<span id="measureLevelStatus" class="text-xs font-extrabold px-3 py-1 rounded-full bg-[var(--oneora-bg)]">Initializing sensor...</span>' +
            '<div class="flex gap-2">' +
              '<button type="button" id="measureEnableSensorBtn" class="min-h-[44px] px-3 rounded-xl bg-[#5B3FD0] text-white text-xs font-extrabold">Start Sensor</button>' +
              '<button type="button" id="measureZeroLevelBtn" class="min-h-[44px] px-3 rounded-xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)] text-xs font-bold">Zero</button>' +
            '</div>' +
          '</div>' +
          '<div class="flex justify-center">' +
            '<svg width="210" height="210" viewBox="0 0 200 200">' +
              '<circle cx="100" cy="100" r="92" fill="rgba(91,63,208,0.08)" stroke="currentColor" stroke-opacity="0.2" stroke-width="2"/>' +
              '<circle cx="100" cy="100" r="56" fill="none" stroke="currentColor" stroke-opacity="0.16" stroke-width="1.5" stroke-dasharray="4 4"/>' +
              '<circle id="measureBubbleRing" cx="100" cy="100" r="22" fill="none" stroke="#5B3FD0" stroke-width="2.5"/>' +
              '<line x1="12" y1="100" x2="188" y2="100" stroke="currentColor" stroke-opacity="0.15" stroke-width="1"/>' +
              '<line x1="100" y1="12" x2="100" y2="188" stroke="currentColor" stroke-opacity="0.15" stroke-width="1"/>' +
              '<circle id="measureBubbleDot" cx="100" cy="100" r="15" fill="#38BDF8" fill-opacity="0.92"/>' +
            '</svg>' +
          '</div>' +
          '<div class="grid grid-cols-2 gap-3">' +
            '<div class="p-3 rounded-2xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)]"><div class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">X-Axis Tilt</div><div id="measureLevelX" class="text-xl font-extrabold tabular-nums">0.0°</div></div>' +
            '<div class="p-3 rounded-2xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)]"><div class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">Y-Axis Tilt</div><div id="measureLevelY" class="text-xl font-extrabold tabular-nums">0.0°</div></div>' +
          '</div>' +
          '<div class="p-3 rounded-2xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)] text-left space-y-2">' +
            '<div class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">Manual Simulation (for devices without accelerometer)</div>' +
            '<div class="grid grid-cols-2 gap-3">' +
              '<label class="text-[11px] font-bold">X <input type="range" id="measureSimX" min="-45" max="45" step="0.5" value="' + rulerState.tiltX + '" class="w-full accent-[#5B3FD0]" /></label>' +
              '<label class="text-[11px] font-bold">Y <input type="range" id="measureSimY" min="-45" max="45" step="0.5" value="' + rulerState.tiltY + '" class="w-full accent-[#5B3FD0]" /></label>' +
            '</div>' +
          '</div>' +
        '</div>';
    } else {
      bodyHtml =
        '<div class="oneora-surface p-4 space-y-4 text-center">' +
          '<div class="flex flex-wrap items-center justify-between gap-2">' +
            '<span id="measureInclineSlope" class="text-xs font-extrabold px-3 py-1.5 rounded-xl bg-[var(--oneora-bg)] tabular-nums">Slope: 0.0%</span>' +
            '<div class="flex gap-2">' +
              '<button type="button" id="measureEnableSensorBtn" class="min-h-[44px] px-3 rounded-xl bg-[#5B3FD0] text-white text-xs font-extrabold">Start Sensor</button>' +
              '<button type="button" id="measureFreezeAngleBtn" class="min-h-[44px] px-3 rounded-xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)] text-xs font-bold">' + (rulerState.inclineFrozen ? "Resume" : "Hold") + '</button>' +
              '<button type="button" id="measureZeroAngleBtn" class="min-h-[44px] px-3 rounded-xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)] text-xs font-bold">Zero</button>' +
            '</div>' +
          '</div>' +
          '<div class="flex justify-center">' +
            '<svg width="240" height="145" viewBox="0 0 240 145">' +
              '<path d="M 20 120 A 100 100 0 0 1 220 120" fill="none" stroke="currentColor" stroke-opacity="0.18" stroke-width="10" stroke-linecap="round"/>' +
              '<line x1="20" y1="120" x2="220" y2="120" stroke="currentColor" stroke-opacity="0.25" stroke-width="2"/>' +
              '<g id="measureInclineNeedle" transform="rotate(0 120 120)">' +
                '<line x1="120" y1="120" x2="120" y2="28" stroke="#5B3FD0" stroke-width="4" stroke-linecap="round"/>' +
                '<circle cx="120" cy="120" r="8" fill="#5B3FD0"/>' +
              '</g>' +
            '</svg>' +
          '</div>' +
          '<div id="measureInclineDeg" class="text-4xl font-extrabold tabular-nums">0.0°</div>' +
          '<div class="p-3 rounded-2xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)] text-left">' +
            '<label class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">Manual Angle Slider <input type="range" id="measureSimAngle" min="-90" max="90" step="0.5" value="' + rulerState.inclineDeg + '" class="w-full mt-1 accent-[#5B3FD0]" /></label>' +
          '</div>' +
        '</div>';
    }

    host.innerHTML =
      '<div class="space-y-4">' +
        '<div class="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">' +
          subTools.map(function(st) {
            var active = rulerState.tool === st.id;
            return '<button type="button" data-ruler-tool="' + st.id + '" class="min-h-[44px] px-4 rounded-xl text-xs font-extrabold whitespace-nowrap border transition ' + (active ? 'bg-[#5B3FD0] text-white border-[#5B3FD0]' : 'bg-[var(--oneora-surface)] text-[#2B2236] dark:text-[#F5EEFF] border-[var(--oneora-border)]') + '">' + escHtml(st.label) + '</button>';
          }).join("") +
        '</div>' +
        bodyHtml +
      '</div>';

    host.querySelectorAll("[data-ruler-tool]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        rulerState.tool = btn.getAttribute("data-ruler-tool");
        haptic(6);
        renderRulerLevelUi();
      });
    });

    if (rulerState.tool === "screen") {
      stopLevelSensors();
      drawScreenRulerCanvas();
      var canvas = document.getElementById("measureScreenRulerCanvas");
      if (canvas) {
        function updateFromEvent(e) {
          var rect = canvas.getBoundingClientRect();
          var y = Math.max(10, Math.min(410, e.clientY - rect.top));
          rulerState.caliperMm = Math.max(0, (y - 10) / rulerState.pxPerMm);
          drawScreenRulerCanvas();
        }
        canvas.addEventListener("pointerdown", function(e) {
          rulerState.draggingCaliper = true;
          updateFromEvent(e);
        });
        canvas.addEventListener("pointermove", function(e) {
          if (rulerState.draggingCaliper) updateFromEvent(e);
        });
        window.addEventListener("pointerup", function() { rulerState.draggingCaliper = false; }, { once: false });
      }
      var slider = document.getElementById("measurePpmmSlider");
      if (slider) {
        slider.addEventListener("input", function() {
          rulerState.pxPerMm = parseFloat(slider.value);
          try { localStorage.setItem(SCREEN_PPMM_KEY, String(rulerState.pxPerMm)); } catch (e) {}
          var box = document.getElementById("measureCardCalBox");
          if (box) {
            box.style.width = Math.round(85.6 * rulerState.pxPerMm) + "px";
            box.style.height = Math.round(53.98 * rulerState.pxPerMm) + "px";
          }
          drawScreenRulerCanvas();
        });
      }
      var rst = document.getElementById("measureResetPpmmBtn");
      if (rst) {
        rst.addEventListener("click", function() {
          rulerState.pxPerMm = 3.78;
          try { localStorage.removeItem(SCREEN_PPMM_KEY); } catch (e) {}
          renderRulerLevelUi();
        });
      }
    } else {
      startLevelSensors();
      updateLevelVisuals();
      var enBtn = document.getElementById("measureEnableSensorBtn");
      if (enBtn) enBtn.addEventListener("click", function() { startLevelSensors(); haptic(10); });
      var zLvl = document.getElementById("measureZeroLevelBtn");
      if (zLvl) zLvl.addEventListener("click", function() {
        rulerState.zeroX = rulerState.tiltX;
        rulerState.zeroY = rulerState.tiltY;
        haptic(10);
        updateLevelVisuals();
      });
      var simX = document.getElementById("measureSimX");
      var simY = document.getElementById("measureSimY");
      if (simX) simX.addEventListener("input", function() { rulerState.tiltX = parseFloat(simX.value); updateLevelVisuals(); });
      if (simY) simY.addEventListener("input", function() { rulerState.tiltY = parseFloat(simY.value); updateLevelVisuals(); });

      var frz = document.getElementById("measureFreezeAngleBtn");
      if (frz) frz.addEventListener("click", function() {
        rulerState.inclineFrozen = !rulerState.inclineFrozen;
        renderRulerLevelUi();
      });
      var zAng = document.getElementById("measureZeroAngleBtn");
      if (zAng) zAng.addEventListener("click", function() {
        rulerState.inclineZero = rulerState.inclineDeg;
        haptic(10);
        updateLevelVisuals();
      });
      var simA = document.getElementById("measureSimAngle");
      if (simA) simA.addEventListener("input", function() {
        rulerState.inclineFrozen = false;
        rulerState.inclineDeg = parseFloat(simA.value);
        updateLevelVisuals();
      });
    }
  }

  // =========================================================================
  // 4. VOLUME HELPER (CUBOID, CUBE, CYLINDER, SPHERE)
  // =========================================================================
  function calcVolumeAndArea() {
    var fCm = unitToMm(1, volState.unit) / 10; // convert chosen unit to cm
    var volCm3 = 0;
    var areaCm2 = 0;
    if (volState.shape === "cuboid") {
      var l = Math.max(0, volState.l) * fCm;
      var w = Math.max(0, volState.w) * fCm;
      var h = Math.max(0, volState.h) * fCm;
      volCm3 = l * w * h;
      areaCm2 = 2 * (l * w + l * h + w * h);
    } else if (volState.shape === "cube") {
      var a = Math.max(0, volState.a) * fCm;
      volCm3 = a * a * a;
      areaCm2 = 6 * a * a;
    } else if (volState.shape === "cylinder") {
      var rawR = Math.max(0, volState.r) * fCm;
      var r = volState.cylMode === "diameter" ? rawR / 2 : rawR;
      var ch = Math.max(0, volState.h) * fCm;
      volCm3 = Math.PI * r * r * ch;
      areaCm2 = 2 * Math.PI * r * (r + ch);
    } else if (volState.shape === "sphere") {
      var sr = Math.max(0, volState.r) * fCm;
      volCm3 = (4 / 3) * Math.PI * sr * sr * sr;
      areaCm2 = 4 * Math.PI * sr * sr;
    }
    return {
      cm3: volCm3,
      liters: volCm3 / 1000,
      m3: volCm3 / 1e6,
      ft3: volCm3 / 28316.846592,
      gal: volCm3 / 3785.411784,
      areaCm2: areaCm2,
      areaM2: areaCm2 / 10000
    };
  }

  function renderVolumeUi() {
    var host = document.getElementById("measureSubPanel");
    if (!host) return;
    var shapes = [
      { id: "cuboid", label: "Cuboid" },
      { id: "cube", label: "Cube" },
      { id: "cylinder", label: "Cylinder" },
      { id: "sphere", label: "Sphere" }
    ];
    var res = calcVolumeAndArea();
    var recent = getMeasuredValues();

    var inputsHtml = "";
    if (volState.shape === "cuboid") {
      inputsHtml =
        '<div class="grid grid-cols-3 gap-2.5">' +
          '<div><label class="block text-[11px] font-bold mb-1">Length (' + volState.unit + ')</label><input type="number" step="any" id="volInL" value="' + volState.l + '" class="oneora-input text-sm font-extrabold min-h-[44px]" /></div>' +
          '<div><label class="block text-[11px] font-bold mb-1">Width (' + volState.unit + ')</label><input type="number" step="any" id="volInW" value="' + volState.w + '" class="oneora-input text-sm font-extrabold min-h-[44px]" /></div>' +
          '<div><label class="block text-[11px] font-bold mb-1">Height (' + volState.unit + ')</label><input type="number" step="any" id="volInH" value="' + volState.h + '" class="oneora-input text-sm font-extrabold min-h-[44px]" /></div>' +
        '</div>';
    } else if (volState.shape === "cube") {
      inputsHtml =
        '<div><label class="block text-[11px] font-bold mb-1">Side Length a (' + volState.unit + ')</label><input type="number" step="any" id="volInA" value="' + volState.a + '" class="oneora-input text-sm font-extrabold min-h-[44px]" /></div>';
    } else if (volState.shape === "cylinder") {
      inputsHtml =
        '<div class="grid grid-cols-2 gap-2.5">' +
          '<div><label class="block text-[11px] font-bold mb-1">' + (volState.cylMode === "diameter" ? "Diameter" : "Radius") + ' (' + volState.unit + ')</label><input type="number" step="any" id="volInR" value="' + volState.r + '" class="oneora-input text-sm font-extrabold min-h-[44px]" /></div>' +
          '<div><label class="block text-[11px] font-bold mb-1">Height (' + volState.unit + ')</label><input type="number" step="any" id="volInH" value="' + volState.h + '" class="oneora-input text-sm font-extrabold min-h-[44px]" /></div>' +
        '</div>' +
        '<div class="flex gap-2"><button type="button" id="volCylToggle" class="min-h-[40px] px-3 rounded-xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)] text-xs font-bold">Switch to ' + (volState.cylMode === "diameter" ? "Radius" : "Diameter") + '</button></div>';
    } else {
      inputsHtml =
        '<div><label class="block text-[11px] font-bold mb-1">Radius r (' + volState.unit + ')</label><input type="number" step="any" id="volInR" value="' + volState.r + '" class="oneora-input text-sm font-extrabold min-h-[44px]" /></div>';
    }

    var recentHtml = recent.length
      ? '<div class="space-y-1.5"><div class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">Tap a recent measurement to fill Length / Radius:</div><div class="flex flex-wrap gap-1.5">' +
        recent.slice(0, 5).map(function(item, i) {
          return '<button type="button" data-use-measured="' + i + '" class="min-h-[38px] px-3 rounded-xl bg-[#CFF5FA]/65 dark:bg-[#183640] text-[#0C667E] dark:text-[#7CE3F5] text-xs font-bold">' + escHtml(item.label) + ': ' + fmtNum(mmToUnit(item.cm * 10, volState.unit), 2) + ' ' + volState.unit + '</button>';
        }).join("") + '</div></div>'
      : "";

    host.innerHTML =
      '<div class="oneora-surface p-4 space-y-4">' +
        '<div class="flex flex-wrap items-center justify-between gap-2">' +
          '<div class="flex items-center gap-1.5 flex-wrap">' +
            shapes.map(function(s) {
              var active = volState.shape === s.id;
              return '<button type="button" data-vol-shape="' + s.id + '" class="min-h-[44px] px-3.5 rounded-xl text-xs font-extrabold border transition ' + (active ? 'bg-[#5B3FD0] text-white border-[#5B3FD0]' : 'bg-[var(--oneora-bg)] text-[#2B2236] dark:text-[#F5EEFF] border-[var(--oneora-border)]') + '">' + escHtml(s.label) + '</button>';
            }).join("") +
          '</div>' +
          '<select id="volUnitSel" class="oneora-input !w-auto text-xs font-bold min-h-[44px]">' +
            ['mm', 'cm', 'm', 'in', 'ft'].map(function(u) {
              return '<option value="' + u + '"' + (volState.unit === u ? " selected" : "") + '>' + u.toUpperCase() + '</option>';
            }).join("") +
          '</select>' +
        '</div>' +

        inputsHtml +
        recentHtml +

        '<div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">' +
          '<div class="p-3.5 rounded-2xl bg-[#CFF5FA]/60 dark:bg-[#183640]/85"><div class="text-[11px] font-bold text-[#0C667E] dark:text-[#7CE3F5]">Liters (L)</div><div class="text-xl font-extrabold tabular-nums mt-0.5">' + fmtNum(res.liters, 3) + '</div></div>' +
          '<div class="p-3.5 rounded-2xl bg-[#E4D9FF]/60 dark:bg-[#2D2347]/85"><div class="text-[11px] font-bold text-[#4B2FB8] dark:text-[#CFC1FF]">Cubic cm (mL)</div><div class="text-xl font-extrabold tabular-nums mt-0.5">' + fmtNum(res.cm3, 2) + '</div></div>' +
          '<div class="p-3.5 rounded-2xl bg-[#CFF3E2]/60 dark:bg-[#1B362E]/85"><div class="text-[11px] font-bold text-[#136143] dark:text-[#7CE8BE]">Cubic Meters (m³)</div><div class="text-xl font-extrabold tabular-nums mt-0.5">' + fmtNum(res.m3, 4) + '</div></div>' +
          '<div class="p-3.5 rounded-2xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)]"><div class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">Cubic Feet (ft³)</div><div class="text-base font-extrabold tabular-nums mt-0.5">' + fmtNum(res.ft3, 3) + '</div></div>' +
          '<div class="p-3.5 rounded-2xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)]"><div class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">US Gallons</div><div class="text-base font-extrabold tabular-nums mt-0.5">' + fmtNum(res.gal, 3) + '</div></div>' +
          '<div class="p-3.5 rounded-2xl bg-[var(--oneora-bg)] border border-[var(--oneora-border)]"><div class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">Surface Area</div><div class="text-base font-extrabold tabular-nums mt-0.5">' + fmtNum(res.areaCm2, 1) + ' cm²</div></div>' +
        '</div>' +
      '</div>';

    host.querySelectorAll("[data-vol-shape]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        volState.shape = btn.getAttribute("data-vol-shape");
        renderVolumeUi();
      });
    });
    var uSel = document.getElementById("volUnitSel");
    if (uSel) uSel.addEventListener("change", function() { volState.unit = uSel.value; renderVolumeUi(); });

    function bindNum(id, key) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("input", function() {
        volState[key] = parseFloat(el.value) || 0;
        var out = calcVolumeAndArea();
        var cards = host.querySelectorAll(".tabular-nums");
        if (cards.length >= 6) {
          cards[0].textContent = fmtNum(out.liters, 3);
          cards[1].textContent = fmtNum(out.cm3, 2);
          cards[2].textContent = fmtNum(out.m3, 4);
          cards[3].textContent = fmtNum(out.ft3, 3);
          cards[4].textContent = fmtNum(out.gal, 3);
          cards[5].textContent = fmtNum(out.areaCm2, 1) + " cm²";
        }
      });
    }
    bindNum("volInL", "l");
    bindNum("volInW", "w");
    bindNum("volInH", "h");
    bindNum("volInA", "a");
    bindNum("volInR", "r");

    var cylT = document.getElementById("volCylToggle");
    if (cylT) cylT.addEventListener("click", function() {
      volState.cylMode = volState.cylMode === "radius" ? "diameter" : "radius";
      renderVolumeUi();
    });

    host.querySelectorAll("[data-use-measured]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var idx = parseInt(btn.getAttribute("data-use-measured"), 10);
        var item = recent[idx];
        if (!item) return;
        var val = Number(mmToUnit(item.cm * 10, volState.unit).toFixed(2));
        if (volState.shape === "cuboid") volState.l = val;
        else if (volState.shape === "cube") volState.a = val;
        else volState.r = val;
        renderVolumeUi();
      });
    });
  }

  // =========================================================================
  // 5. UPGRADED UNIT CONVERTER (BASIC, LIVING, SCIENCE, MISC — ALL AT ONCE)
  // =========================================================================
  function getCurrencyStore() {
    var saved = loadJson(CURRENCY_KEY, null);
    if (saved && saved.rates && saved.rates.INR) return saved;
    return DEFAULT_RATES;
  }

  function getUnitFavs() {
    return loadJson(UNIT_FAVS_KEY, ["length:cm", "length:ft", "weight:kg", "currency:INR"]);
  }

  function toggleUnitFav(favKey) {
    var favs = getUnitFavs();
    var idx = favs.indexOf(favKey);
    if (idx >= 0) favs.splice(idx, 1);
    else favs.unshift(favKey);
    saveJson(UNIT_FAVS_KEY, favs.slice(0, 40));
    haptic(8);
    renderUnitResultsOnly();
  }

  function getCategoryUnitsList(cat) {
    if (cat === "temperature") {
      return [
        { id: "c", name: "Celsius (°C)" },
        { id: "f", name: "Fahrenheit (°F)" },
        { id: "k", name: "Kelvin (K)" }
      ];
    }
    if (cat === "fuel") {
      return [
        { id: "kml", name: "km / Liter (km/L)" },
        { id: "l100", name: "Liters / 100 km" },
        { id: "mpg_us", name: "Miles / Gallon (US)" },
        { id: "mpg_uk", name: "Miles / Gallon (UK)" }
      ];
    }
    if (cat === "currency") {
      return Object.keys(CURRENCY_META).map(function(code) {
        return { id: code, name: code + " — " + CURRENCY_META[code] };
      });
    }
    if (LINEAR_UNITS[cat]) return LINEAR_UNITS[cat].units;
    return [];
  }

  function convertAllUnits(cat, inputVal, fromId) {
    var val = parseFloat(inputVal);
    var list = getCategoryUnitsList(cat);
    if (!isFinite(val)) {
      return list.map(function(u) { return { id: u.id, name: u.name, out: "—" }; });
    }
    if (cat === "temperature") {
      var c = fromId === "f" ? ((val - 32) * 5) / 9 : fromId === "k" ? val - 273.15 : val;
      return [
        { id: "c", name: "Celsius (°C)", out: fmtNum(c, 2) + " °C" },
        { id: "f", name: "Fahrenheit (°F)", out: fmtNum((c * 9) / 5 + 32, 2) + " °F" },
        { id: "k", name: "Kelvin (K)", out: fmtNum(c + 273.15, 2) + " K" }
      ];
    }
    if (cat === "fuel") {
      var kml = 0;
      if (fromId === "kml") kml = val;
      else if (fromId === "l100") kml = val > 0 ? 100 / val : 0;
      else if (fromId === "mpg_us") kml = val * 0.425144;
      else if (fromId === "mpg_uk") kml = val * 0.354006;
      return [
        { id: "kml", name: "km / Liter (km/L)", out: fmtNum(kml, 2) },
        { id: "l100", name: "Liters / 100 km", out: kml > 0 ? fmtNum(100 / kml, 2) : "—" },
        { id: "mpg_us", name: "Miles / Gallon (US)", out: fmtNum(kml / 0.425144, 2) },
        { id: "mpg_uk", name: "Miles / Gallon (UK)", out: fmtNum(kml / 0.354006, 2) }
      ];
    }
    if (cat === "currency") {
      var store = getCurrencyStore();
      var fromRate = store.rates[fromId] || 1;
      var inUsd = val / fromRate;
      return list.map(function(u) {
        var r = store.rates[u.id] || 1;
        return { id: u.id, name: u.name, out: fmtNum(inUsd * r, 2) };
      });
    }
    var spec = LINEAR_UNITS[cat];
    if (!spec) return [];
    var fromObj = spec.units.find(function(x) { return x.id === fromId; }) || spec.units[0];
    var baseVal = val * fromObj.f;
    return spec.units.map(function(u) {
      return { id: u.id, name: u.name, out: fmtNum(baseVal / u.f) };
    });
  }

  function refreshLiveCurrencyRates() {
    if (unitState.ratesLoading) return;
    if (!navigator.onLine) {
      showToast("Offline Mode", "Using last saved offline currency rates.", "info");
      return;
    }
    unitState.ratesLoading = true;
    renderUnitConverterUi();
    fetch("https://open.er-api.com/v6/latest/USD")
      .then(function(r) { return r.json(); })
      .then(function(data) {
        if (data && data.rates && data.rates.INR) {
          var filtered = {};
          Object.keys(CURRENCY_META).forEach(function(code) {
            if (typeof data.rates[code] === "number") filtered[code] = data.rates[code];
          });
          var stamp = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
          saveJson(CURRENCY_KEY, { updatedAt: "Updated " + stamp + " (cached offline)", base: "USD", rates: filtered });
          showToast("Rates Updated", "Saved offline for future use.", "success");
        }
      })
      .catch(function() {
        showToast("Using Offline Rates", "Could not reach rate server; cached rates remain active.", "warning");
      })
      .then(function() {
        unitState.ratesLoading = false;
        renderUnitConverterUi();
      });
  }

  function renderUnitResultsOnly() {
    var wrap = document.getElementById("measureUnitResultsList");
    if (!wrap) return;
    var favs = getUnitFavs();
    var q = (unitState.filter || "").trim().toLowerCase();
    var rows = convertAllUnits(unitState.category, unitState.value, unitState.fromUnit);
    if (q) {
      rows = rows.filter(function(r) {
        return r.name.toLowerCase().indexOf(q) >= 0 || r.id.toLowerCase().indexOf(q) >= 0;
      });
    }
    // Float favourited units to the top
    rows.sort(function(a, b) {
      var af = favs.indexOf(unitState.category + ":" + a.id) >= 0 ? 1 : 0;
      var bf = favs.indexOf(unitState.category + ":" + b.id) >= 0 ? 1 : 0;
      return bf - af;
    });

    wrap.innerHTML = rows.map(function(r) {
      var fKey = unitState.category + ":" + r.id;
      var isFav = favs.indexOf(fKey) >= 0;
      var isSrc = r.id === unitState.fromUnit;
      return '<div class="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border ' + (isSrc ? 'bg-[#EFEAFF]/70 dark:bg-[#2F244D]/75 border-[#5B3FD0]/40' : 'bg-[var(--oneora-bg)] border-[var(--oneora-border)]') + '">' +
        '<div class="min-w-0 flex-1">' +
          '<div class="text-xs font-bold text-[#5C506B] dark:text-[#C5B9DA] truncate">' + escHtml(r.name) + '</div>' +
          '<div class="text-base sm:text-lg font-extrabold tabular-nums truncate">' + escHtml(r.out) + '</div>' +
        '</div>' +
        '<div class="flex items-center gap-1 shrink-0">' +
          '<button type="button" data-copy-unit="' + escHtml(r.out) + '" aria-label="Copy value" class="min-w-[44px] min-h-[44px] rounded-xl text-xs font-bold text-[#0C667E] dark:text-[#7CE3F5] hover:bg-black/5 dark:hover:bg-white/5">Copy</button>' +
          '<button type="button" data-fav-unit="' + escHtml(fKey) + '" aria-label="Toggle favourite unit" class="w-11 h-11 rounded-full flex items-center justify-center ' + (isFav ? 'text-[#5B3FD0] dark:text-[#CBBBFF]' : 'text-[#5C506B]/50') + '">' +
            '<svg width="17" height="17" viewBox="0 0 24 24" fill="' + (isFav ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="2.2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>' +
          '</button>' +
        '</div>' +
      '</div>';
    }).join("");

    wrap.querySelectorAll("[data-fav-unit]").forEach(function(btn) {
      btn.addEventListener("click", function() { toggleUnitFav(btn.getAttribute("data-fav-unit")); });
    });
    wrap.querySelectorAll("[data-copy-unit]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var txt = btn.getAttribute("data-copy-unit");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).catch(function() {});
        }
        haptic(8);
        showToast("Copied", txt, "success");
      });
    });
  }

  function renderUnitConverterUi() {
    var host = document.getElementById("measureSubPanel");
    if (!host) return;
    var groups = [
      { id: "basic", label: "Basic", bn: "বেসিক" },
      { id: "living", label: "Living", bn: "দৈনন্দিন" },
      { id: "science", label: "Science", bn: "বিজ্ঞান" },
      { id: "misc", label: "Misc", bn: "অন্যান্য" }
    ];
    var cats = UNIT_GROUPS[unitState.group] || UNIT_GROUPS.basic;
    if (!cats.some(function(c) { return c.id === unitState.category; })) {
      unitState.category = cats[0].id;
    }

    var bodyHtml = "";
    if (unitState.category === "size") {
      bodyHtml =
        '<div class="space-y-4">' +
          '<div class="space-y-2">' +
            '<h4 class="text-xs font-extrabold uppercase tracking-wide text-[#5B3FD0] dark:text-[#CBBBFF]">Shoe Size Converter (India / UK · US · EU · Foot cm)</h4>' +
            '<div class="overflow-x-auto rounded-2xl border border-[var(--oneora-border)]">' +
              '<table class="w-full text-xs text-left">' +
                '<thead class="bg-[var(--oneora-bg)] font-extrabold"><tr><th class="p-2.5">India / UK</th><th class="p-2.5">US Men</th><th class="p-2.5">US Women</th><th class="p-2.5">EU</th><th class="p-2.5">Foot (cm)</th></tr></thead>' +
                '<tbody>' +
                  SHOE_TABLE.map(function(row) {
                    return '<tr class="border-t border-[var(--oneora-border)] tabular-nums"><td class="p-2.5 font-extrabold">' + row.uk + '</td><td class="p-2.5">' + row.usM + '</td><td class="p-2.5">' + row.usW + '</td><td class="p-2.5">' + row.eu + '</td><td class="p-2.5 font-bold">' + row.cm + ' cm</td></tr>';
                  }).join("") +
                '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +
          '<div class="space-y-2">' +
            '<h4 class="text-xs font-extrabold uppercase tracking-wide text-[#0C667E] dark:text-[#7CE3F5]">Clothing Size Guide (India / EU / Chest)</h4>' +
            '<div class="overflow-x-auto rounded-2xl border border-[var(--oneora-border)]">' +
              '<table class="w-full text-xs text-left">' +
                '<thead class="bg-[var(--oneora-bg)] font-extrabold"><tr><th class="p-2.5">Size</th><th class="p-2.5">Chest (in)</th><th class="p-2.5">Chest (cm)</th><th class="p-2.5">India Shirt</th><th class="p-2.5">EU</th></tr></thead>' +
                '<tbody>' +
                  CLOTH_TABLE.map(function(row) {
                    return '<tr class="border-t border-[var(--oneora-border)] tabular-nums"><td class="p-2.5 font-extrabold">' + row.size + '</td><td class="p-2.5">' + row.inChest + '</td><td class="p-2.5">' + row.cmChest + '</td><td class="p-2.5">' + row.inShirt + '</td><td class="p-2.5">' + row.eu + '</td></tr>';
                  }).join("") +
                '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +
        '</div>';
    } else {
      var uList = getCategoryUnitsList(unitState.category);
      if (!uList.some(function(u) { return u.id === unitState.fromUnit; })) {
        unitState.fromUnit = uList[0] ? uList[0].id : "";
      }
      var curInfo = unitState.category === "currency" ? getCurrencyStore() : null;
      bodyHtml =
        (curInfo
          ? '<div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-500/12 text-amber-800 dark:text-amber-200 text-xs font-bold">' +
              '<span>💱 ' + escHtml(curInfo.updatedAt) + '</span>' +
              '<button type="button" id="measureRefreshRatesBtn" class="min-h-[38px] px-3 rounded-lg bg-[#5B3FD0] text-white text-xs font-extrabold">' + (unitState.ratesLoading ? "Updating..." : "Refresh Live Rates") + '</button>' +
            '</div>'
          : '') +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">' +
          '<div>' +
            '<label class="block text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Enter Value</label>' +
            '<input type="number" step="any" id="measureUnitValInput" value="' + escHtml(unitState.value) + '" class="oneora-input text-base font-extrabold min-h-[46px] tabular-nums" />' +
          '</div>' +
          '<div>' +
            '<label class="block text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA] mb-1">From Unit</label>' +
            '<select id="measureUnitFromSel" class="oneora-input text-xs font-bold min-h-[46px]">' +
              uList.map(function(u) {
                return '<option value="' + escHtml(u.id) + '"' + (u.id === unitState.fromUnit ? " selected" : "") + '>' + escHtml(u.name) + '</option>';
              }).join("") +
            '</select>' +
          '</div>' +
        '</div>' +
        '<input type="search" id="measureUnitFilterIn" value="' + escHtml(unitState.filter) + '" placeholder="Filter units (star ★ pins favourites to top)..." class="oneora-input text-xs font-semibold min-h-[44px]" />' +
        '<div id="measureUnitResultsList" class="grid grid-cols-1 sm:grid-cols-2 gap-2"></div>';
    }

    var landCard = (unitState.category === "area" || unitState.group === "misc")
      ? '<button type="button" id="measureOpenLandConvBtn" class="w-full p-3.5 rounded-2xl bg-[#FFF1A8]/70 dark:bg-[#3A3219] border border-[var(--oneora-border)] flex items-center justify-between gap-3 text-left min-h-[52px]">' +
          '<div><div class="text-xs font-extrabold text-[#6E5000] dark:text-[#FFE88E]">Indian Land Converter (Bigha · Katha · Shatak / Decimal)</div><div class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA]">Available in Bharat Desk with 4-side Amin plot valuation</div></div>' +
          '<span class="text-sm font-extrabold">→</span>' +
        '</button>'
      : '';

    host.innerHTML =
      '<div class="oneora-surface p-4 space-y-3.5">' +
        '<div class="grid grid-cols-4 gap-1.5">' +
          groups.map(function(g) {
            var act = unitState.group === g.id;
            return '<button type="button" data-unit-group="' + g.id + '" class="min-h-[44px] rounded-xl text-xs font-extrabold border transition ' + (act ? 'bg-[#5B3FD0] text-white border-[#5B3FD0]' : 'bg-[var(--oneora-bg)] text-[#2B2236] dark:text-[#F5EEFF] border-[var(--oneora-border)]') + '">' + escHtml(isBn() ? g.bn : g.label) + '</button>';
          }).join("") +
        '</div>' +
        '<div class="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">' +
          cats.map(function(c) {
            var act = unitState.category === c.id;
            return '<button type="button" data-unit-cat="' + c.id + '" class="min-h-[42px] px-3.5 rounded-xl text-xs font-extrabold whitespace-nowrap border transition ' + (act ? 'bg-[#0C667E] text-white border-[#0C667E]' : 'bg-[var(--oneora-bg)] text-[#2B2236] dark:text-[#F5EEFF] border-[var(--oneora-border)]') + '">' + escHtml(isBn() ? c.bn : c.label) + '</button>';
          }).join("") +
        '</div>' +
        bodyHtml +
        landCard +
      '</div>';

    host.querySelectorAll("[data-unit-group]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        unitState.group = btn.getAttribute("data-unit-group");
        unitState.filter = "";
        renderUnitConverterUi();
      });
    });
    host.querySelectorAll("[data-unit-cat]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        unitState.category = btn.getAttribute("data-unit-cat");
        unitState.filter = "";
        renderUnitConverterUi();
      });
    });

    if (unitState.category !== "size") {
      renderUnitResultsOnly();
      var valIn = document.getElementById("measureUnitValInput");
      var fromSel = document.getElementById("measureUnitFromSel");
      var fltIn = document.getElementById("measureUnitFilterIn");
      var refBtn = document.getElementById("measureRefreshRatesBtn");
      if (valIn) valIn.addEventListener("input", function() { unitState.value = valIn.value; renderUnitResultsOnly(); });
      if (fromSel) fromSel.addEventListener("change", function() { unitState.fromUnit = fromSel.value; renderUnitResultsOnly(); });
      if (fltIn) fltIn.addEventListener("input", function() { unitState.filter = fltIn.value; renderUnitResultsOnly(); });
      if (refBtn) refBtn.addEventListener("click", refreshLiveCurrencyRates);
    }

    var landBtn = document.getElementById("measureOpenLandConvBtn");
    if (landBtn) {
      landBtn.addEventListener("click", function() {
        if (typeof global.openOneoraTool === "function") {
          global.openOneoraTool("oneoraUtilitiesSafetyTool", { sub: "land_converter", fromCat: "india" });
        }
      });
    }
  }

  // =========================================================================
  // MAIN SHELL RENDER & LIFECYCLE
  // =========================================================================
  var MEASURE_TILES = [
    {
      id: "photo",
      title: "Photo Ruler",
      desc: "Measure items in a photo using a reference object.",
      bg: "#EFEAFF", fg: "#5B3FD0",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/></svg>'
    },
    {
      id: "height",
      title: "Height & Distance",
      desc: "Estimate height and distance from camera tilt.",
      bg: "#D6E8FF", fg: "#1A4B8C",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18"/><path d="M6 20V4l12 16"/></svg>'
    },
    {
      id: "ruler",
      title: "Ruler & Level",
      desc: "Calibrated screen ruler and spirit bubble level.",
      bg: "#CFF3E2", fg: "#115E42",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="8" width="20" height="8" rx="2"/><path d="M6 8v4"/><path d="M10 8v2.5"/><path d="M14 8v4"/><path d="M18 8v2.5"/></svg>'
    },
    {
      id: "volume",
      title: "Volume & Paint",
      desc: "Calculate box, tank, and room paint capacity.",
      bg: "#FFE7C2", fg: "#804800",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>'
    },
    {
      id: "units",
      title: "All Unit Converter",
      desc: "Length, weight, cooking, currency & shoe sizes.",
      bg: "#CFF5FA", fg: "#0C667E",
      icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m17 3 4 4-4 4"/><path d="M3 7h18"/><path d="m7 21-4-4 4-4"/><path d="M21 17H3"/></svg>'
    }
  ];

  function renderSubPanel() {
    if (activeSub !== "height") stopHeightResources();
    if (activeSub !== "ruler") stopLevelSensors();

    if (activeSub === "photo") renderPhotoRulerUi();
    else if (activeSub === "height") renderHeightDistanceUi();
    else if (activeSub === "ruler") renderRulerLevelUi();
    else if (activeSub === "volume") renderVolumeUi();
    else if (activeSub === "units") renderUnitConverterUi();
  }

  function render(sub) {
    var root = document.getElementById("oneoraMeasureRoot");
    if (!root) return;
    if (sub === "hub") {
      activeSub = "hub";
    } else if (sub && MEASURE_SUBS.indexOf(sub) >= 0) {
      activeSub = sub;
    } else if (!mounted) {
      activeSub = "hub";
    }

    if (activeSub === "hub") {
      stopHeightResources();
      stopLevelSensors();
      root.innerHTML =
        '<div class="oneora-tile-hub-grid is-wide-desktop pb-6">' +
          MEASURE_TILES.map(function(t) {
            return (
              '<button type="button" data-measure-tile="' + t.id + '" class="oneora-tile-hub-card">' +
                '<div class="oneora-tile-hub-icon" style="background:' + t.bg + ';color:' + t.fg + '">' + t.icon + '</div>' +
                '<div class="oneora-tile-hub-title">' + escHtml(t.title) + '</div>' +
                '<div class="oneora-tile-hub-desc">' + escHtml(t.desc) + '</div>' +
              '</button>'
            );
          }).join("") +
        '</div>';

      root.querySelectorAll("[data-measure-tile]").forEach(function(btn) {
        btn.addEventListener("click", function() {
          var next = btn.getAttribute("data-measure-tile");
          if (next) {
            haptic("light");
            render(next);
          }
        });
      });
      mounted = true;
      return;
    }

    var meta = MEASURE_TILES.find(function(t) { return t.id === activeSub; }) || MEASURE_TILES[0];
    root.innerHTML =
      '<div class="space-y-4 pb-6">' +
        '<div class="oneora-subscreen-bar">' +
          '<button type="button" id="measureBackHubBtn" class="oneora-subscreen-back">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>' +
            '<span>Measure Lab</span>' +
          '</button>' +
          '<h3 class="text-[17px] font-extrabold text-[var(--oneora-text)] truncate">' + escHtml(meta.title) + '</h3>' +
        '</div>' +
        '<div id="measureSubPanel"></div>' +
      '</div>';

    var backBtn = document.getElementById("measureBackHubBtn");
    if (backBtn) {
      backBtn.addEventListener("click", function() {
        haptic("light");
        render("hub");
      });
    }

    renderSubPanel();
    mounted = true;
  }

  document.addEventListener("oneora:sectionchange", function(ev) {
    var sec = ev && ev.detail ? ev.detail.sectionId : "";
    if (sec !== "oneoraMeasureTool") {
      stopHeightResources();
      stopLevelSensors();
    }
  });

  document.addEventListener("oneora:langchange", function() {
    if (mounted) {
      var sec = document.getElementById("oneoraMeasureTool");
      if (sec && !sec.classList.contains("hidden")) render(activeSub);
    }
  });

  global.OneoraMeasure = {
    render: render,
    isSubOpen: function() { return activeSub !== "hub"; },
    backToHub: function() { activeSub = "hub"; render("hub"); },
    stopAll: function() {
      stopHeightResources();
      stopLevelSensors();
    }
  };
})(window);
