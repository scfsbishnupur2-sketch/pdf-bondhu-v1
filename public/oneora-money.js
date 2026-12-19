var __defProp = Object.defineProperty;
var __defProps = Object.defineProperties;
var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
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
var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
var __objRest = (source, exclude) => {
  var target = {};
  for (var prop in source)
    if (__hasOwnProp.call(source, prop) && exclude.indexOf(prop) < 0)
      target[prop] = source[prop];
  if (source != null && __getOwnPropSymbols)
    for (var prop of __getOwnPropSymbols(source)) {
      if (exclude.indexOf(prop) < 0 && __propIsEnum.call(source, prop))
        target[prop] = source[prop];
    }
  return target;
};
(function(global) {
  const STORE_KEY = "oneoraFinanceRecords_v1";
  const CURRENCY = "₹";
  const EXPENSE_CATEGORIES = [
    "Food & Dining",
    "Groceries",
    "Transport & Fuel",
    "Bills & Utilities",
    "Mobile & Internet",
    "Rent & Housing",
    "Shopping",
    "Health & Medicine",
    "Education",
    "Entertainment",
    "Travel",
    "Family & Gifts",
    "EMI & Loans",
    "Investments & SIP",
    "Other"
  ];
  const INCOME_CATEGORIES = ["Salary", "Business", "Freelance", "Interest & Dividends", "Rental Income", "Gift / Refund", "Other Income"];
  const PAYMENT_METHODS = [
    { id: "upi", label: "UPI" },
    { id: "cash", label: "Cash" },
    { id: "bank", label: "Bank Transfer" },
    { id: "debit", label: "Debit Card" },
    { id: "credit", label: "Credit Card" }
  ];
  let activeSubTab = "hub";
  let addDefaultType = "expense";
  let txFilterType = "all";
  let txSearchTerm = "";
  let pendingReceiptDataUrl = "";
  function normalizeMoneyTab(tab) {
    if (!tab) return "hub";
    if (tab === "overview") return "dashboard";
    if (tab === "goals" || tab === "budgets_bills") return "budgets";
    if (tab === "debts") return "khata";
    if (tab === "calculators") return "reports";
    if (["hub", "dashboard", "add", "transactions", "reports", "budgets", "bills", "khata"].includes(tab)) return tab;
    return "hub";
  }
  function todayKey(d = /* @__PURE__ */ new Date()) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function esc(s) {
    return String(s != null ? s : "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function fmtMoney(n) {
    const num = Number(n || 0);
    return `${CURRENCY}${num.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
  }
  function loadRecords() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (e) {
      return [];
    }
  }
  function saveRecords(list) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(list));
    } catch (e) {
    }
    document.dispatchEvent(new CustomEvent("oneora:moneychange"));
  }
  function makeId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }
  function notifyToast(title, msg, type = "success") {
    if (global.utils && typeof global.utils.showToast === "function") {
      global.utils.showToast(title, msg, type);
    }
  }
  function addRecord(rec) {
    const list = loadRecords();
    const entry = {
      id: makeId(rec.recordType ? rec.recordType.slice(0, 3) : "fin"),
      recordType: rec.recordType || "expense",
      title: String(rec.title || rec.category || "Entry").trim().slice(0, 200),
      amount: Math.max(0, Number(rec.amount || 0)),
      targetAmount: Math.max(0, Number(rec.targetAmount || 0)),
      category: String(rec.category || "Other").slice(0, 60),
      paymentMethod: rec.paymentMethod || "upi",
      dateKey: rec.dateKey || todayKey(),
      notes: String(rec.notes || "").trim().slice(0, 1e3),
      counterparty: String(rec.counterparty || "").trim().slice(0, 100),
      dueDay: Number(rec.dueDay || 0),
      recurring: Boolean(rec.recurring),
      receiptThumb: rec.receiptThumb || "",
      status: rec.status || "active",
      updatedAtMs: Date.now()
    };
    list.unshift(entry);
    saveRecords(list);
    return entry;
  }
  function updateRecord(id, updater) {
    const list = loadRecords();
    const idx = list.findIndex((r) => r.id === id);
    if (idx < 0) return;
    list[idx] = __spreadProps(__spreadValues(__spreadValues({}, list[idx]), updater(list[idx])), { updatedAtMs: Date.now() });
    saveRecords(list);
  }
  function deleteRecord(id) {
    saveRecords(loadRecords().filter((r) => r.id !== id));
  }
  function computeMetrics(records) {
    const monthPrefix = todayKey().slice(0, 7);
    const tKey = todayKey();
    let totalIncome = 0;
    let totalExpense = 0;
    let monthIncome = 0;
    let monthExpense = 0;
    let todayExpense = 0;
    const catSpend = {};
    records.forEach((r) => {
      if (r.recordType === "income") {
        totalIncome += Number(r.amount || 0);
        if (String(r.dateKey || "").startsWith(monthPrefix)) monthIncome += Number(r.amount || 0);
      } else if (r.recordType === "expense") {
        totalExpense += Number(r.amount || 0);
        if (String(r.dateKey || "").startsWith(monthPrefix)) {
          monthExpense += Number(r.amount || 0);
          catSpend[r.category] = (catSpend[r.category] || 0) + Number(r.amount || 0);
        }
        if (r.dateKey === tKey) todayExpense += Number(r.amount || 0);
      }
    });
    const months = [];
    const now = /* @__PURE__ */ new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const pad = (n) => String(n).padStart(2, "0");
      const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
      const label = d.toLocaleDateString("en-IN", { month: "short" });
      let inc = 0;
      let exp = 0;
      records.forEach((r) => {
        if (!String(r.dateKey || "").startsWith(key)) return;
        if (r.recordType === "income") inc += Number(r.amount || 0);
        if (r.recordType === "expense") exp += Number(r.amount || 0);
      });
      months.push({ key, label, inc, exp });
    }
    return {
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      monthIncome,
      monthExpense,
      monthSavings: monthIncome - monthExpense,
      todayExpense,
      catSpend,
      months
    };
  }
  function exportCsv() {
    const records = loadRecords().filter((r) => r.recordType === "expense" || r.recordType === "income");
    if (!records.length) {
      notifyToast("Nothing to Export", "Add at least one income or expense entry first.", "info");
      return;
    }
    const headers = ["Date", "Type", "Title", "Category", "Payment Method", "Amount (INR)", "Notes"];
    const rows = records.map((r) => [
      r.dateKey,
      r.recordType,
      r.title,
      r.category,
      r.paymentMethod,
      r.amount,
      r.notes || ""
    ].map((v) => `"${String(v != null ? v : "").replace(/"/g, '""')}"`).join(","));
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    global.utils.downloadBlob(blob, `ONEORA_Finance_Report_${todayKey()}.csv`);
    notifyToast("CSV Exported", "Your financial report CSV has been saved.", "success");
  }
  function exportExcel() {
    if (!global.XLSX) {
      notifyToast("Excel Engine Loading", "Spreadsheet library is still loading. Try CSV export.", "error");
      return;
    }
    const records = loadRecords().filter((r) => r.recordType === "expense" || r.recordType === "income");
    if (!records.length) {
      notifyToast("Nothing to Export", "Add at least one income or expense entry first.", "info");
      return;
    }
    const rows = records.map((r) => ({
      Date: r.dateKey,
      Type: r.recordType.toUpperCase(),
      Title: r.title,
      Category: r.category,
      Payment: String(r.paymentMethod || "").toUpperCase(),
      Amount_INR: Number(r.amount || 0),
      Notes: r.notes || ""
    }));
    const wb = global.XLSX.utils.book_new();
    const ws = global.XLSX.utils.json_to_sheet(rows);
    global.XLSX.utils.book_append_sheet(wb, ws, "Transactions");
    const out = global.XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    global.utils.downloadBlob(blob, `ONEORA_Finance_Report_${todayKey()}.xlsx`);
    notifyToast("Excel Exported", "Your financial report (.xlsx) has been saved.", "success");
  }
  async function exportPdf() {
    if (!global.PDFLib) {
      notifyToast("PDF Engine Loading", "PDF library is still loading.", "error");
      return;
    }
    const records = loadRecords().filter((r) => r.recordType === "expense" || r.recordType === "income");
    if (!records.length) {
      notifyToast("Nothing to Export", "Add at least one income or expense entry first.", "info");
      return;
    }
    try {
      const m = computeMetrics(records);
      const pdfDoc = await global.PDFLib.PDFDocument.create();
      const font = await pdfDoc.embedFont(global.PDFLib.StandardFonts.Helvetica);
      const bold = await pdfDoc.embedFont(global.PDFLib.StandardFonts.HelveticaBold);
      let page = pdfDoc.addPage([595, 842]);
      let y = 800;
      const drawSafe = (text, x, yPos, size = 10, f = font, color = global.PDFLib.rgb(0.1, 0.12, 0.2)) => {
        const clean = String(text != null ? text : "").replace(/[^\x20-\x7E]/g, "");
        page.drawText(clean, { x, y: yPos, size, font: f, color });
      };
      drawSafe("ONEORA - Personal Finance Statement", 42, y, 16, bold, global.PDFLib.rgb(0.16, 0.23, 0.5));
      y -= 20;
      drawSafe(`Generated on ${todayKey()} | Total Income: Rs. ${m.totalIncome.toFixed(2)} | Total Expense: Rs. ${m.totalExpense.toFixed(2)} | Balance: Rs. ${m.balance.toFixed(2)}`, 42, y, 9.5);
      y -= 24;
      drawSafe("Date         Type      Category              Payment   Amount(Rs.)  Title", 42, y, 9, bold);
      y -= 14;
      for (const r of records.slice(0, 120)) {
        if (y < 52) {
          page = pdfDoc.addPage([595, 842]);
          y = 800;
        }
        const line = `${String(r.dateKey).padEnd(12)} ${String(r.recordType).toUpperCase().padEnd(9)} ${String(r.category).slice(0, 18).padEnd(20)} ${String(r.paymentMethod).toUpperCase().padEnd(9)} ${Number(r.amount).toFixed(2).padStart(10)}   ${String(r.title).slice(0, 28)}`;
        drawSafe(line, 42, y, 8.5, font);
        y -= 14;
      }
      const bytes = await pdfDoc.save();
      const blob = new Blob([bytes], { type: "application/pdf" });
      global.utils.downloadBlob(blob, `ONEORA_Finance_Statement_${todayKey()}.pdf`);
      notifyToast("PDF Report Ready", "Your financial statement PDF has been saved.", "success");
    } catch (err) {
      notifyToast("PDF Export Failed", err instanceof Error ? err.message : "Could not build PDF.", "error");
    }
  }
  const MONEY_TILES = [
    { id: "dashboard", title: "Dashboard", desc: "Balance, monthly spend & summary", bg: "linear-gradient(135deg,#D97706,#F59E0B)", icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>' },
    { id: "add", title: "Add Entry", desc: "Log income or expense offline", bg: "linear-gradient(135deg,#5B3FD0,#7C5CFF)", icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 5v14"/><path d="M5 12h14"/></svg>' },
    { id: "transactions", title: "Transactions", desc: "Search & filter saved entries", bg: "linear-gradient(135deg,#0284C7,#06B6D4)", icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/></svg>' },
    { id: "reports", title: "Reports", desc: "6-month trends, PDF & Excel", bg: "linear-gradient(135deg,#059669,#10B981)", icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/></svg>' },
    { id: "budgets", title: "Budgets", desc: "Monthly limits & savings goals", bg: "linear-gradient(135deg,#7C3AED,#A855F7)", icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>' },
    { id: "bills", title: "Bills", desc: "Recurring due dates & reminders", bg: "linear-gradient(135deg,#E11D48,#F43F5E)", icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/></svg>' },
    { id: "khata", title: "Khata / Udhar", desc: "Party ledger & lent/borrowed", bg: "linear-gradient(135deg,#0D9488,#14B8A6)", icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>' }
  ];

  function render() {
    const root = document.getElementById("oneoraMoneyRoot");
    if (!root) return;
    activeSubTab = normalizeMoneyTab(activeSubTab);
    const records = loadRecords();
    const m = computeMetrics(records);

    if (activeSubTab === "hub") {
      root.innerHTML = `
        <div class="space-y-4 pb-6" data-pastel-cat="lifemoney">
          <header>
            <h2 class="text-[28px] sm:text-[32px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF] tracking-tight leading-tight">Money Manager</h2>
            <p class="text-[13px] font-semibold text-[#5C506B] dark:text-[#C5B9DA] mt-1">Track expenses, budgets, bills &amp; Khata on your device.</p>
          </header>
          <div class="oneora-tile-hub-grid is-wide-desktop">
            ${MONEY_TILES.map((t) => `
              <button type="button" data-money-tile="${t.id}" class="oneora-tile-hub-card">
                <div class="oneora-tile-hub-icon" style="background:${t.bg}">${t.icon}</div>
                <div class="oneora-tile-hub-title">${esc(t.title)}</div>
                <div class="oneora-tile-hub-desc">${esc(t.desc)}</div>
              </button>
            `).join("")}
          </div>
        </div>
      `;
      bindEvents(root);
      if (global.OneoraKhata && typeof global.OneoraKhata.unmount === "function") {
        global.OneoraKhata.unmount();
      }
      return;
    }

    const meta = MONEY_TILES.find((t) => t.id === activeSubTab) || MONEY_TILES[0];
    root.innerHTML = `
      <div class="space-y-4 pb-6" data-pastel-cat="lifemoney">
        <div class="oneora-subscreen-bar">
          <button type="button" id="moneyBackHubBtn" class="oneora-subscreen-back">← Money Manager</button>
          <span class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">${esc(meta.title)}</span>
        </div>
        <div>
          ${activeSubTab === "dashboard" ? renderDashboard(records, m) : ""}
          ${activeSubTab === "add" ? renderAddForm() : ""}
          ${activeSubTab === "transactions" ? renderTransactions(records) : ""}
          ${activeSubTab === "reports" ? renderReports(records, m) : ""}
          ${activeSubTab === "budgets" ? renderBudgetsView(records, m) : ""}
          ${activeSubTab === "bills" ? renderBillsView(records, m) : ""}
          ${activeSubTab === "khata" ? '<div id="oneoraKhataRoot"></div>' : ""}
        </div>
      </div>
    `;
    bindEvents(root);
    if (global.OneoraKhata) {
      if (activeSubTab === "khata") {
        global.OneoraKhata.render(root.querySelector("#oneoraKhataRoot"));
      } else if (typeof global.OneoraKhata.unmount === "function") {
        global.OneoraKhata.unmount();
      }
    }
  }
  function renderDashboard(records, m) {
    const catEntries = Object.entries(m.catSpend).sort((a, b) => b[1] - a[1]);
    const now = /* @__PURE__ */ new Date();
    const monthLabel = now.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
    const dayOfMonth = Math.max(1, now.getDate());
    const dailyAvg = m.monthExpense / dayOfMonth;
    const savingsRate = m.monthIncome > 0 ? Math.max(-100, Math.min(100, Math.round(m.monthSavings / m.monthIncome * 100))) : 0;
    const topCategory = catEntries.length ? `${catEntries[0][0]} (${fmtMoney(catEntries[0][1])})` : "No spend yet";
    const recentTxs = records.filter((r) => r.recordType === "expense" || r.recordType === "income").slice(0, 4);
    return `
      <div class="space-y-4">
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div class="pastel-kpi-tile p-3.5">
            <p class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">Net Balance</p>
            <p class="text-lg sm:text-xl font-extrabold tabular-nums mt-0.5 text-[#2B2236] dark:text-[#F5EEFF]">${fmtMoney(m.balance)}</p>
          </div>
          <div class="pastel-kpi-tile p-3.5">
            <p class="text-[11px] font-bold text-[#146347] dark:text-[#86EFAC]">Month Income</p>
            <p class="text-lg sm:text-xl font-extrabold tabular-nums mt-0.5 text-[#115E42] dark:text-[#6EE7B7]">${fmtMoney(m.monthIncome)}</p>
          </div>
          <div class="pastel-kpi-tile p-3.5">
            <p class="text-[11px] font-bold text-[#9F1D3A] dark:text-[#FDA4AF]">Month Expense</p>
            <p class="text-lg sm:text-xl font-extrabold tabular-nums mt-0.5 text-[#8E1B3B] dark:text-[#FCA5A5]">${fmtMoney(m.monthExpense)}</p>
          </div>
          <div class="pastel-kpi-tile p-3.5">
            <p class="text-[11px] font-bold text-[#8A4600] dark:text-[#FDE68A]">Today's Spend</p>
            <p class="text-lg sm:text-xl font-extrabold tabular-nums mt-0.5 text-[#7C3E00] dark:text-[#FCD34D]">${fmtMoney(m.todayExpense)}</p>
          </div>
        </div>

        <div class="pastel-stage3-card p-5 space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="text-[11px] font-extrabold uppercase tracking-wider text-[#5B3FD0] dark:text-[#CBBBFF]">Monthly Summary</p>
              <h3 class="text-base sm:text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">${esc(monthLabel)}</h3>
            </div>
            <span class="px-3.5 py-1.5 rounded-full text-xs font-extrabold tabular-nums ${m.monthSavings >= 0 ? "bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0]" : "bg-[#FFD6D6] dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF]"}">
              ${m.monthSavings >= 0 ? "Saved" : "Deficit"}: ${fmtMoney(Math.abs(m.monthSavings))}
            </span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div class="pastel-inset-tile p-3.5">
              <p class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">Savings Rate</p>
              <p class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF] tabular-nums mt-0.5">${m.monthIncome > 0 ? `${savingsRate}% of income` : "Add income"}</p>
              <div class="h-2 rounded-full bg-[#2B2236]/10 dark:bg-[#F5EEFF]/12 overflow-hidden mt-2">
                <div class="h-full rounded-full ${savingsRate >= 20 ? "bg-[#15803D]" : savingsRate > 0 ? "bg-[#5B3FD0]" : "bg-[#BE123C]"}" style="width:${Math.max(0, Math.min(100, savingsRate))}%"></div>
              </div>
            </div>
            <div class="pastel-inset-tile p-3.5">
              <p class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">Daily Avg Spend</p>
              <p class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF] tabular-nums mt-0.5">${fmtMoney(dailyAvg)} / day</p>
              <p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA] mt-1">Across ${dayOfMonth} day(s) this month</p>
            </div>
            <div class="pastel-inset-tile p-3.5">
              <p class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">Top Spend Category</p>
              <p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate mt-0.5">${esc(topCategory)}</p>
              <p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA] mt-1">${catEntries.length} active category(ies)</p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2.5 pt-1">
            <button type="button" data-money-quick-add="expense" class="py-3 px-4 rounded-full bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-extrabold min-h-[44px] shadow-sm transition">+ Add Expense</button>
            <button type="button" data-money-quick-add="income" class="py-3 px-4 rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] text-xs font-extrabold min-h-[44px] transition">+ Add Income</button>
          </div>
        </div>

        <div class="pastel-stage3-card p-5 space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Recent Entries</h3>
            <button type="button" id="moneySeeAllTxBtn" class="text-xs font-extrabold text-[#B45309] dark:text-[#FCD34D] min-h-[36px] px-2">View All →</button>
          </div>
          ${recentTxs.length ? `<div class="space-y-2">${recentTxs.map((r) => `
            <div class="pastel-inset-tile flex items-center justify-between gap-3 p-3">
              <div class="min-w-0">
                <p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">${esc(r.title)}</p>
                <p class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA] truncate">${esc(r.category)} · ${esc(r.dateKey)}</p>
              </div>
              <span class="text-xs font-extrabold tabular-nums shrink-0 ${r.recordType === "income" ? "text-[#115E42] dark:text-[#6EE7B7]" : "text-[#8E1B3B] dark:text-[#FCA5A5]"}">${r.recordType === "income" ? "+" : "−"}${fmtMoney(r.amount)}</span>
            </div>
          `).join("")}</div>` : `<div class="pastel-empty-state !py-5"><p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">No transactions recorded yet</p><p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA]">Tap <strong>+ Add Expense</strong> above to record your first entry.</p></div>`}
        </div>
      </div>
    `;
  }
  function renderAddForm() {
    const isInc = addDefaultType === "income";
    const cats = isInc ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    return `
      <form id="moneyAddTxForm" class="pastel-stage3-card p-5 space-y-3.5 max-w-2xl mx-auto">
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Add Expense / Income</h3>
          <span class="text-[11px] font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">Saved 100% offline</span>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <select id="moneyTxType" class="pastel-pill-input text-xs font-extrabold">
            <option value="" disabled>Select type...</option>
            <option value="expense"${isInc ? "" : " selected"}>Expense (−)</option>
            <option value="income"${isInc ? " selected" : ""}>Income (+)</option>
          </select>
          <input type="number" step="0.01" min="0" id="moneyTxAmount" required placeholder="Amount (₹)" class="pastel-pill-input text-sm font-extrabold tabular-nums" />
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${[50, 100, 200, 500, 1000, 2000].map((v) => `<button type="button" data-money-amt-preset="${v}" class="px-3 py-1.5 rounded-full bg-[var(--oneora-bg)] text-xs font-extrabold min-h-[36px] tabular-nums">₹${v}</button>`).join("")}
        </div>
        <input type="text" id="moneyTxTitle" required maxlength="160" placeholder="Description (e.g. Lunch, Petrol, Salary)..." class="pastel-pill-input w-full text-xs" />
        <div class="grid grid-cols-2 gap-2">
          <select id="moneyTxCategory" class="pastel-pill-input text-xs font-bold">
            <option value="" disabled>Select category...</option>
            ${cats.map((c, idx) => `<option value="${esc(c)}"${idx === 0 ? " selected" : ""}>${esc(c)}</option>`).join("")}
          </select>
          <select id="moneyTxMethod" class="pastel-pill-input text-xs font-bold">
            <option value="" disabled>Payment method...</option>
            ${PAYMENT_METHODS.map((p, idx) => `<option value="${p.id}"${idx === 0 ? " selected" : ""}>${p.label}</option>`).join("")}
          </select>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <input type="date" id="moneyTxDate" value="${esc(todayKey())}" class="pastel-pill-input sm:col-span-7 w-full min-w-0 text-xs font-bold tabular-nums" />
          <label class="sm:col-span-5 cursor-pointer flex items-center justify-center gap-1.5 px-3 py-2 rounded-[18px] border-2 border-dashed border-[#5B3FD0]/40 bg-[#E4D9FF]/40 dark:bg-[#2D2347] text-xs font-extrabold text-[#432B9F] dark:text-[#E4D9FF] min-h-[44px] whitespace-nowrap">
            <span id="moneyReceiptLabel">Attach Receipt</span>
            <input type="file" id="moneyReceiptInput" accept="image/*" class="hidden" />
          </label>
        </div>
        <input type="text" id="moneyTxNotes" maxlength="300" placeholder="Optional notes..." class="pastel-pill-input w-full text-xs" />
        <button type="submit" class="w-full py-3 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[48px] shadow-sm transition">Save Transaction</button>
      </form>
    `;
  }
  function renderReports(records, m) {
    const catEntries = Object.entries(m.catSpend).sort((a, b) => b[1] - a[1]);
    const maxMonthVal = Math.max(1, ...m.months.map((x) => Math.max(x.inc, x.exp)));
    return `
      <div class="space-y-4">
        <div class="pastel-stage3-card p-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Income vs Expense (6 Months)</h3>
            <div class="flex items-center gap-3 text-[11px] font-extrabold">
              <span class="flex items-center gap-1.5 text-[#115E42] dark:text-[#6EE7B7]"><span class="w-2.5 h-2.5 rounded-full bg-[#15803D]"></span>Income</span>
              <span class="flex items-center gap-1.5 text-[#8E1B3B] dark:text-[#FCA5A5]"><span class="w-2.5 h-2.5 rounded-full bg-[#E11D48]"></span>Expense</span>
            </div>
          </div>
          <div class="grid grid-cols-6 gap-2 items-end h-40 pt-4">
            ${m.months.map((mo) => {
              const incH = Math.max(5, Math.round(mo.inc / maxMonthVal * 100));
              const expH = Math.max(5, Math.round(mo.exp / maxMonthVal * 100));
              return `
                <div class="flex flex-col items-center gap-1.5 h-full justify-end">
                  <div class="w-full flex items-end justify-center gap-1 h-32">
                    <div class="w-3.5 sm:w-4 rounded-t-full bg-[#15803D] transition-all" style="height:${incH}%" title="Income: ${fmtMoney(mo.inc)}"></div>
                    <div class="w-3.5 sm:w-4 rounded-t-full bg-[#E11D48] transition-all" style="height:${expH}%" title="Expense: ${fmtMoney(mo.exp)}"></div>
                  </div>
                  <span class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">${esc(mo.label)}</span>
                </div>
              `;
            }).join("")}
          </div>
          <div class="pt-3 border-t border-[#2B2236]/8 dark:border-[#F5EEFF]/10 flex flex-wrap gap-2">
            <button type="button" data-money-rep-exp="pdf" class="flex-1 min-w-[100px] py-2.5 rounded-full bg-[#D97706] text-white text-xs font-extrabold min-h-[44px]">Download PDF</button>
            <button type="button" data-money-rep-exp="xlsx" class="flex-1 min-w-[100px] py-2.5 rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] text-xs font-extrabold min-h-[44px]">Export Excel</button>
            <button type="button" data-money-rep-exp="csv" class="flex-1 min-w-[100px] py-2.5 rounded-full bg-[var(--oneora-bg)] text-xs font-extrabold min-h-[44px]">Export CSV</button>
          </div>
        </div>

        <div class="pastel-stage3-card p-5 space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Spending by Category</h3>
            <span class="text-xs font-extrabold text-[#B45309] dark:text-[#FCD34D] tabular-nums">Net: ${fmtMoney(m.monthSavings)}</span>
          </div>
          ${catEntries.length ? catEntries.map(([cat, amt]) => {
            const pct = m.monthExpense > 0 ? Math.round(amt / m.monthExpense * 100) : 0;
            return `
              <div class="space-y-1.5">
                <div class="flex items-center justify-between text-xs font-bold">
                  <span class="text-[#2B2236] dark:text-[#F5EEFF]">${esc(cat)}</span>
                  <span class="text-[#2B2236] dark:text-[#F5EEFF] tabular-nums">${fmtMoney(amt)} (${pct}%)</span>
                </div>
                <div class="h-2.5 rounded-full bg-[#FFF7EE] dark:bg-[#17131F] overflow-hidden border border-[#2B2236]/8 dark:border-[#F5EEFF]/10">
                  <div class="h-full rounded-full bg-[#D97706]" style="width:${pct}%"></div>
                </div>
              </div>
            `;
          }).join("") : `
            <div class="pastel-empty-state !py-6">
              <p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">No spending recorded this month</p>
              <p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA]">Open Add Entry to log your first expense.</p>
            </div>`}
        </div>
      </div>
    `;
  }
  function renderTransactions(records) {
    const txs = records.filter((r) => {
      if (r.recordType !== "expense" && r.recordType !== "income") return false;
      if (txFilterType !== "all" && r.recordType !== txFilterType) return false;
      if (txSearchTerm && !`${r.title} ${r.category} ${r.notes || ""} ${r.paymentMethod}`.toLowerCase().includes(txSearchTerm)) return false;
      return true;
    });
    return `
      <div class="pastel-stage3-card p-5 space-y-4">
        <div class="flex flex-col sm:flex-row gap-2.5">
          <input type="search" id="moneyTxSearchInput" value="${esc(txSearchTerm)}" placeholder="Search by title, category, UPI/Cash..." class="pastel-pill-input !rounded-full flex-1 text-xs" />
          <div class="flex items-center gap-1.5">
            ${["all", "expense", "income"].map((t) => `
              <button type="button" data-tx-filter="${t}" class="pastel-pill-tab capitalize ${txFilterType === t ? "is-active" : ""}">${t}</button>
            `).join("")}
          </div>
        </div>

        <div class="space-y-2.5">
          ${txs.length ? txs.map((r) => `
            <div class="pastel-inset-tile flex items-center justify-between gap-3 p-3.5">
              <div class="flex items-center gap-3 min-w-0">
                ${r.receiptThumb ? `<img src="${r.receiptThumb}" alt="Receipt" class="w-11 h-11 rounded-2xl object-cover border border-[#2B2236]/10 shrink-0" />` : `<span class="w-11 h-11 rounded-2xl flex items-center justify-center font-extrabold text-base shrink-0 ${r.recordType === "income" ? "bg-[#CFF3E2] text-[#115E42] dark:bg-[#1B362E] dark:text-[#A7F3D0]" : "bg-[#FFD6D6] text-[#8E1B3B] dark:bg-[#3D212B] dark:text-[#FDA4AF]"}">${r.recordType === "income" ? "+" : "−"}</span>`}
                <div class="min-w-0">
                  <p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">${esc(r.title)}</p>
                  <p class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA] truncate">${esc(r.category)} · ${esc(String(r.paymentMethod || "").toUpperCase())} · ${esc(r.dateKey)}</p>
                </div>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <span class="text-sm font-extrabold tabular-nums ${r.recordType === "income" ? "text-[#115E42] dark:text-[#6EE7B7]" : "text-[#8E1B3B] dark:text-[#FCA5A5]"}">${r.recordType === "income" ? "+" : "−"}${fmtMoney(r.amount)}</span>
                <button type="button" data-fin-del="${r.id}" aria-label="Delete transaction" class="w-11 h-11 rounded-full bg-[#FFD6D6]/70 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold flex items-center justify-center">✕</button>
              </div>
            </div>
          `).join("") : `
            <div class="pastel-empty-state">
              <p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">No matching transactions</p>
              <p class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">Try clearing your search or open Add Entry to log a new item.</p>
            </div>`}
        </div>
      </div>
    `;
  }
  function renderBudgetsView(records, m) {
    const budgets = records.filter((r) => r.recordType === "budget");
    const goals = records.filter((r) => r.recordType === "goal");
    return `
      <div class="space-y-4 max-w-2xl mx-auto">
        <div class="pastel-stage3-card p-5 space-y-4">
          <h3 class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Monthly Budgets</h3>
          <form id="moneyBudgetForm" class="grid grid-cols-12 gap-2">
            <select id="budgetCatInput" class="pastel-pill-input col-span-6 text-xs font-bold">
              <option value="" disabled>Select budget category...</option>
              <option value="Overall Monthly" selected>Overall Monthly</option>
              ${EXPENSE_CATEGORIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}
            </select>
            <input type="number" min="1" id="budgetLimitInput" required placeholder="Limit (₹)" class="pastel-pill-input col-span-4 text-xs font-bold" />
            <button type="submit" class="col-span-2 rounded-full bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-extrabold min-h-[44px]">Set</button>
          </form>

          <div class="space-y-3">
            ${budgets.length ? budgets.map((b) => {
              const spent = b.category === "Overall Monthly" ? m.monthExpense : m.catSpend[b.category] || 0;
              const pct = b.amount > 0 ? Math.min(100, Math.round(spent / b.amount * 100)) : 0;
              const over = spent > b.amount;
              return `
                <div class="pastel-inset-tile p-4 ${over ? "!border-[#E11D48]" : ""} space-y-2">
                  <div class="flex items-center justify-between text-xs font-extrabold">
                    <span class="text-[#2B2236] dark:text-[#F5EEFF]">${esc(b.category)}</span>
                    <div class="flex items-center gap-2">
                      <span class="tabular-nums ${over ? "text-[#8E1B3B] dark:text-[#FDA4AF]" : "text-[#5C506B] dark:text-[#C5B9DA]"}">${fmtMoney(spent)} / ${fmtMoney(b.amount)}</span>
                      <button type="button" data-fin-del="${b.id}" class="w-9 h-9 rounded-full bg-[#FFD6D6]/70 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] font-extrabold">✕</button>
                    </div>
                  </div>
                  <div class="h-2.5 rounded-full bg-white dark:bg-[#221C2E] overflow-hidden">
                    <div class="h-full rounded-full ${over ? "bg-[#E11D48]" : pct > 80 ? "bg-[#D97706]" : "bg-[#5B3FD0]"}" style="width:${pct}%"></div>
                  </div>
                  ${over ? `<p class="text-[11px] font-extrabold text-[#8E1B3B] dark:text-[#FDA4AF]">Over budget by ${fmtMoney(spent - b.amount)}!</p>` : ""}
                </div>
              `;
            }).join("") : '<div class="pastel-empty-state !py-5"><p class="text-xs font-bold text-[#5C506B] dark:text-[#C5B9DA]">Set a monthly or category budget to track spending limits.</p></div>'}
          </div>
        </div>

        <div class="pastel-stage3-card p-5 space-y-4">
          <h3 class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Savings Goals</h3>
          <form id="moneyGoalForm" class="grid grid-cols-12 gap-2">
            <input type="text" id="goalTitleInput" required maxlength="120" placeholder="Goal (e.g. Emergency Fund)" class="pastel-pill-input col-span-6 text-xs" />
            <input type="number" min="1" id="goalTargetInput" required placeholder="Target ₹" class="pastel-pill-input col-span-4 text-xs font-bold" />
            <button type="submit" class="col-span-2 rounded-full bg-[#157A54] hover:bg-[#106344] text-white text-xs font-extrabold min-h-[44px]">Add</button>
          </form>

          <div class="space-y-3">
            ${goals.length ? goals.map((g) => {
              const target = Math.max(1, Number(g.targetAmount || 1));
              const pct = Math.min(100, Math.round(Number(g.amount || 0) / target * 100));
              return `
                <div class="pastel-inset-tile p-4 space-y-2.5">
                  <div class="flex items-center justify-between text-xs font-extrabold">
                    <span class="text-[#2B2236] dark:text-[#F5EEFF]">${esc(g.title)}</span>
                    <span class="tabular-nums text-[#115E42] dark:text-[#6EE7B7]">${fmtMoney(g.amount)} / ${fmtMoney(target)} (${pct}%)</span>
                  </div>
                  <div class="h-2.5 rounded-full bg-white dark:bg-[#221C2E] overflow-hidden">
                    <div class="h-full rounded-full bg-[#15803D]" style="width:${pct}%"></div>
                  </div>
                  <div class="flex items-center gap-2 pt-1">
                    <button type="button" data-goal-add="${g.id}" data-goal-step="500" class="px-3.5 py-2 rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] text-xs font-extrabold min-h-[44px]">+₹500</button>
                    <button type="button" data-goal-add="${g.id}" data-goal-step="2000" class="px-3.5 py-2 rounded-full bg-[#E4D9FF] dark:bg-[#2D2347] text-[#3E26A0] dark:text-[#E4D9FF] text-xs font-extrabold min-h-[44px]">+₹2,000</button>
                    <button type="button" data-fin-del="${g.id}" class="px-3.5 py-2 rounded-full bg-[#FFD6D6]/70 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold min-h-[44px] ml-auto">Delete</button>
                  </div>
                </div>
              `;
            }).join("") : '<div class="pastel-empty-state !py-5"><p class="text-xs font-bold text-[#5C506B] dark:text-[#C5B9DA]">Create savings goals for travel, gadgets, or emergency funds.</p></div>'}
          </div>
        </div>
      </div>
    `;
  }
  function renderBillsView(records, m) {
    const bills = records.filter((r) => r.recordType === "bill");
    const debts = records.filter((r) => r.recordType === "debt");
    return `
      <div class="space-y-4 max-w-2xl mx-auto">
        <div class="pastel-stage3-card p-5 space-y-4">
          <h3 class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Bill Reminders &amp; Subscriptions</h3>
          <form id="moneyBillForm" class="space-y-2.5">
            <div class="grid grid-cols-2 gap-2">
              <input type="text" id="billTitleInput" required placeholder="Bill (WiFi, Electricity, EMI)" class="pastel-pill-input text-xs" />
              <input type="number" min="1" id="billAmtInput" required placeholder="Amount (₹)" class="pastel-pill-input text-xs font-bold" />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <input type="number" min="1" max="31" id="billDueDayInput" value="5" placeholder="Due Day (1-31)" class="pastel-pill-input text-xs font-bold" />
              <button type="submit" class="rounded-full bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-extrabold min-h-[44px]">+ Save Bill</button>
            </div>
          </form>

          <div class="space-y-2">
            ${bills.length ? bills.map((b) => `
              <div class="pastel-inset-tile flex items-center justify-between gap-2 p-3.5">
                <div class="min-w-0">
                  <p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">${esc(b.title)}</p>
                  <p class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA]">Due Day ${Number(b.dueDay || 1)} · ${b.status === "paid" ? "Paid" : "Pending"}</p>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <span class="text-xs font-extrabold tabular-nums text-[#B45309] dark:text-[#FCD34D]">${fmtMoney(b.amount)}</span>
                  <button type="button" data-bill-pay="${b.id}" class="px-3 py-1.5 rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] text-xs font-extrabold min-h-[44px]">${b.status === "paid" ? "Paid" : "Mark Paid"}</button>
                  <button type="button" data-fin-del="${b.id}" class="w-10 h-10 rounded-full bg-[#FFD6D6]/70 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold">✕</button>
                </div>
              </div>
            `).join("") : '<div class="pastel-empty-state !py-5"><p class="text-xs font-bold text-[#5C506B] dark:text-[#C5B9DA]">Track electricity, broadband, OTT, and EMI due dates here.</p></div>'}
          </div>
        </div>

        <div class="pastel-stage3-card p-5 space-y-4">
          <h3 class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Quick Borrowed / Lent Tracker</h3>
          <form id="moneyDebtForm" class="space-y-2.5">
            <div class="grid grid-cols-2 gap-2">
              <input type="text" id="debtPersonInput" required placeholder="Person / Lender name" class="pastel-pill-input text-xs" />
              <input type="number" min="1" id="debtAmtInput" required placeholder="Amount (₹)" class="pastel-pill-input text-xs font-bold" />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <select id="debtDirInput" class="pastel-pill-input text-xs font-bold">
                <option value="" disabled>Select direction...</option>
                <option value="To Receive" selected>Lent (To Receive)</option>
                <option value="To Pay">Borrowed (To Pay)</option>
              </select>
              <button type="submit" class="rounded-full bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-extrabold min-h-[44px]">+ Track Entry</button>
            </div>
          </form>

          <div class="space-y-2">
            ${debts.length ? debts.map((d) => `
              <div class="pastel-inset-tile flex items-center justify-between gap-2 p-3.5">
                <div class="min-w-0">
                  <p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate ${d.status === "settled" ? "line-through opacity-55" : ""}">${esc(d.counterparty || d.title)}</p>
                  <p class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA]">${esc(d.category)} · ${esc(d.status)}</p>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <span class="text-xs font-extrabold tabular-nums ${d.category === "To Receive" ? "text-[#115E42] dark:text-[#6EE7B7]" : "text-[#8E1B3B] dark:text-[#FCA5A5]"}">${fmtMoney(d.amount)}</span>
                  ${d.status !== "settled" ? `<button type="button" data-debt-settle="${d.id}" class="px-3 py-1.5 rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] text-xs font-extrabold min-h-[44px]">Settle</button>` : ""}
                  <button type="button" data-fin-del="${d.id}" class="w-10 h-10 rounded-full bg-[#FFD6D6]/70 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold">✕</button>
                </div>
              </div>
            `).join("") : '<div class="pastel-empty-state !py-5"><p class="text-xs font-bold text-[#5C506B] dark:text-[#C5B9DA]">No pending borrowed or lent entries.</p></div>'}
          </div>
        </div>
      </div>
    `;
  }
  function moneyHaptic(kind) {
    try {
      if (typeof global.haptic === "function") global.haptic(kind || "light");
      else if (global.OneoraHaptics && typeof global.OneoraHaptics.trigger === "function") global.OneoraHaptics.trigger(kind || "light");
    } catch (e) {}
  }
  function bindEvents(root) {
    root.querySelectorAll("[data-money-tile]").forEach((btn) => {
      btn.addEventListener("click", () => {
        moneyHaptic("select");
        activeSubTab = normalizeMoneyTab(btn.getAttribute("data-money-tile"));
        render();
      });
    });

    const backHubBtn = root.querySelector("#moneyBackHubBtn");
    if (backHubBtn) {
      backHubBtn.addEventListener("click", () => {
        moneyHaptic("light");
        activeSubTab = "hub";
        render();
      });
    }

    root.querySelectorAll("[data-money-quick-add]").forEach((btn) => {
      btn.addEventListener("click", () => {
        moneyHaptic("select");
        addDefaultType = btn.getAttribute("data-money-quick-add") === "income" ? "income" : "expense";
        activeSubTab = "add";
        render();
        const amtInp = document.getElementById("moneyTxAmount");
        if (amtInp) setTimeout(() => amtInp.focus(), 60);
      });
    });

    root.querySelectorAll("[data-open-tool]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (typeof global.openOneoraTool === "function") {
          global.openOneoraTool(btn.getAttribute("data-open-tool"), { sub: btn.getAttribute("data-open-sub") || "" });
        }
      });
    });

    const seeAllBtn = root.querySelector("#moneySeeAllTxBtn");
    if (seeAllBtn) {
      seeAllBtn.addEventListener("click", () => {
        moneyHaptic("select");
        activeSubTab = "transactions";
        render();
      });
    }

    root.querySelectorAll("[data-money-amt-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const amtEl = root.querySelector("#moneyTxAmount");
        if (amtEl) amtEl.value = btn.getAttribute("data-money-amt-preset") || "";
      });
    });

    root.querySelectorAll("[data-money-rep-exp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const kind = btn.getAttribute("data-money-rep-exp");
        moneyHaptic("medium");
        if (kind === "pdf") exportPdf();
        else if (kind === "xlsx") exportExcel();
        else exportCsv();
      });
    });

    const expPdf = root.querySelector("#moneyQuickExportPdf");
    const expXlsx = root.querySelector("#moneyQuickExportXlsx");
    const expCsv = root.querySelector("#moneyQuickExportCsv");
    if (expPdf) expPdf.addEventListener("click", () => { moneyHaptic("medium"); exportPdf(); });
    if (expXlsx) expXlsx.addEventListener("click", () => { moneyHaptic("medium"); exportExcel(); });
    if (expCsv) expCsv.addEventListener("click", () => { moneyHaptic("medium"); exportCsv(); });
    const typeSel = root.querySelector("#moneyTxType");
    const catSel = root.querySelector("#moneyTxCategory");
    if (typeSel && catSel) {
      typeSel.addEventListener("change", () => {
        addDefaultType = typeSel.value === "income" ? "income" : "expense";
        const list = typeSel.value === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
        catSel.innerHTML = list.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
      });
    }
    const recInput = root.querySelector("#moneyReceiptInput");
    if (recInput) {
      recInput.addEventListener("change", (e) => {
        var _a;
        const file = (_a = e.target.files) == null ? void 0 : _a[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement("canvas");
            const scale = Math.min(1, 240 / Math.max(img.width, img.height));
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              pendingReceiptDataUrl = canvas.toDataURL("image/jpeg", 0.65);
              const lbl = root.querySelector("#moneyReceiptLabel");
              if (lbl) lbl.textContent = "Receipt Attached ✓";
            }
          };
          img.src = String(reader.result || "");
        };
        reader.readAsDataURL(file);
      });
    }
    const txForm = root.querySelector("#moneyAddTxForm");
    if (txForm) {
      txForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const recordType = root.querySelector("#moneyTxType").value;
        const amount = Number(root.querySelector("#moneyTxAmount").value || 0);
        const title = root.querySelector("#moneyTxTitle").value.trim();
        const category = root.querySelector("#moneyTxCategory").value;
        const paymentMethod = root.querySelector("#moneyTxMethod").value;
        const dateKey = root.querySelector("#moneyTxDate").value || todayKey();
        const notes = root.querySelector("#moneyTxNotes").value.trim();
        if (!title || amount <= 0) { moneyHaptic("error"); return; }
        addRecord({ recordType, amount, title, category, paymentMethod, dateKey, notes, receiptThumb: pendingReceiptDataUrl });
        pendingReceiptDataUrl = "";
        moneyHaptic("success");
        notifyToast("Saved", `${recordType === "income" ? "Income" : "Expense"} of ${fmtMoney(amount)} recorded.`, "success");
        activeSubTab = "transactions";
        render();
      });
    }
    const searchInp = root.querySelector("#moneyTxSearchInput");
    if (searchInp) {
      searchInp.addEventListener("input", (e) => {
        txSearchTerm = String(e.target.value || "").trim().toLowerCase();
        render();
        const fresh = document.getElementById("moneyTxSearchInput");
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      });
    }
    root.querySelectorAll("[data-tx-filter]").forEach((b) => {
      b.addEventListener("click", () => {
        moneyHaptic("select");
        txFilterType = b.getAttribute("data-tx-filter") || "all";
        render();
      });
    });
    const budgetForm = root.querySelector("#moneyBudgetForm");
    if (budgetForm) {
      budgetForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const category = root.querySelector("#budgetCatInput").value;
        const amount = Number(root.querySelector("#budgetLimitInput").value || 0);
        if (amount <= 0) { moneyHaptic("error"); return; }
        const existing = loadRecords().find((r) => r.recordType === "budget" && r.category === category);
        if (existing) updateRecord(existing.id, () => ({ amount }));
        else addRecord({ recordType: "budget", title: `${category} Budget`, category, amount });
        moneyHaptic("success");
        notifyToast("Budget Saved", `${category} limit set to ${fmtMoney(amount)}.`, "success");
        render();
      });
    }
    const goalForm = root.querySelector("#moneyGoalForm");
    if (goalForm) {
      goalForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const title = root.querySelector("#goalTitleInput").value.trim();
        const targetAmount = Number(root.querySelector("#goalTargetInput").value || 0);
        if (!title || targetAmount <= 0) { moneyHaptic("error"); return; }
        addRecord({ recordType: "goal", title, category: "Savings Goal", amount: 0, targetAmount });
        moneyHaptic("success");
        render();
      });
    }
    root.querySelectorAll("[data-goal-add]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-goal-add");
        const step = Number(b.getAttribute("data-goal-step") || 500);
        updateRecord(id, (cur) => ({ amount: Number(cur.amount || 0) + step }));
        moneyHaptic("success");
        render();
      });
    });
    const billForm = root.querySelector("#moneyBillForm");
    if (billForm) {
      billForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const title = root.querySelector("#billTitleInput").value.trim();
        const amount = Number(root.querySelector("#billAmtInput").value || 0);
        const dueDay = Math.max(1, Math.min(31, Number(root.querySelector("#billDueDayInput").value || 5)));
        if (!title || amount <= 0) { moneyHaptic("error"); return; }
        addRecord({ recordType: "bill", title, category: "Bills & Utilities", amount, dueDay, recurring: true });
        moneyHaptic("success");
        render();
      });
    }
    root.querySelectorAll("[data-bill-pay]").forEach((b) => {
      b.addEventListener("click", () => {
        const id = b.getAttribute("data-bill-pay");
        updateRecord(id, (cur) => ({ status: cur.status === "paid" ? "active" : "paid" }));
        moneyHaptic("success");
        render();
      });
    });
    const debtForm = root.querySelector("#moneyDebtForm");
    if (debtForm) {
      debtForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const counterparty = root.querySelector("#debtPersonInput").value.trim();
        const amount = Number(root.querySelector("#debtAmtInput").value || 0);
        const category = root.querySelector("#debtDirInput").value;
        if (!counterparty || amount <= 0) { moneyHaptic("error"); return; }
        addRecord({ recordType: "debt", title: `${category}: ${counterparty}`, counterparty, category, amount });
        moneyHaptic("success");
        render();
      });
    }
    root.querySelectorAll("[data-debt-settle]").forEach((b) => {
      b.addEventListener("click", () => {
        updateRecord(b.getAttribute("data-debt-settle"), () => ({ status: "settled" }));
        moneyHaptic("success");
        render();
      });
    });
    root.querySelectorAll("[data-fin-del]").forEach((b) => {
      b.addEventListener("click", () => {
        moneyHaptic("medium");
        deleteRecord(b.getAttribute("data-fin-del"));
        render();
      });
    });
  }
  const OneoraMoney = {
    init() {
      render();
    },
    render,
    isSubOpen() {
      return activeSubTab !== "hub";
    },
    backToHub() {
      activeSubTab = "hub";
      render();
    },
    openSubTab(tab) {
      activeSubTab = normalizeMoneyTab(tab || "hub");
      if (typeof global.openOneoraTool === "function") global.openOneoraTool("oneoraMoneyTab", { sub: activeSubTab === "hub" ? "" : activeSubTab });
      render();
    },
    setSubTab(tab) {
      activeSubTab = tab ? normalizeMoneyTab(tab) : "hub";
      render();
    },
    getSummary() {
      const records = loadRecords();
      const m = computeMetrics(records);
      const budgets = records.filter((r) => r.recordType === "budget");
      const budgetLimit = budgets.reduce((sum, b) => sum + Number(b.amount || 0), 0);
      return __spreadProps(__spreadValues({}, m), {
        budgetLimit,
        budgetSpent: m.monthExpense,
        transactionCount: records.filter((r) => r.recordType === "expense" || r.recordType === "income").length,
        upcomingBills: records.filter((r) => r.recordType === "bill" && r.status !== "paid")
      });
    },
    search(q) {
      const clean = String(q || "").trim().toLowerCase();
      if (!clean) return [];
      const txHits = loadRecords().filter((r) => `${r.title} ${r.category} ${r.notes || ""} ${r.counterparty || ""}`.toLowerCase().includes(clean)).slice(0, 5).map((r) => ({
        id: r.id,
        title: `${r.title} (${fmtMoney(r.amount)})`,
        subtitle: `MONEY · ${r.recordType.toUpperCase()} · ${r.category} · ${r.dateKey}`,
        action: () => {
          activeSubTab = normalizeMoneyTab(r.recordType === "budget" || r.recordType === "goal" || r.recordType === "bill" || r.recordType === "debt" ? r.recordType : "transactions");
          if (typeof global.openOneoraTool === "function") global.openOneoraTool("oneoraMoneyTab");
          render();
        }
      }));
      const khataHits = global.OneoraKhata && typeof global.OneoraKhata.search === "function" ? global.OneoraKhata.search(clean) : [];
      return khataHits.concat(txHits).slice(0, 6);
    },
    exportForSync() {
      return loadRecords().map((_a) => {
        var _b = _a, { receiptThumb } = _b, rest = __objRest(_b, ["receiptThumb"]);
        return rest;
      });
    },
    mergeFromSync(remoteItems) {
      if (!Array.isArray(remoteItems) || !remoteItems.length) return;
      const local = loadRecords();
      const map = new Map(local.map((x) => [x.id, x]));
      remoteItems.forEach((r) => {
        const cur = map.get(r.id);
        if (!cur || Number(r.updatedAtMs || 0) > Number(cur.updatedAtMs || 0)) {
          map.set(r.id, __spreadValues(__spreadValues({}, cur), r));
        }
      });
      saveRecords(Array.from(map.values()));
      render();
    }
  };
  global.OneoraMoney = OneoraMoney;
  document.addEventListener("DOMContentLoaded", () => OneoraMoney.init());
})(window);
