var __defProp=Object.defineProperty,__defProps=Object.defineProperties,__getOwnPropDescs=Object.getOwnPropertyDescriptors,__getOwnPropSymbols=Object.getOwnPropertySymbols,__hasOwnProp=Object.prototype.hasOwnProperty,__propIsEnum=Object.prototype.propertyIsEnumerable,__defNormalProp=(s,v,E)=>v in s?__defProp(s,v,{enumerable:!0,configurable:!0,writable:!0,value:E}):s[v]=E,__spreadValues=(s,v)=>{for(var E in v||(v={}))__hasOwnProp.call(v,E)&&__defNormalProp(s,E,v[E]);if(__getOwnPropSymbols)for(var E of __getOwnPropSymbols(v))__propIsEnum.call(v,E)&&__defNormalProp(s,E,v[E]);return s},__spreadProps=(s,v)=>__defProps(s,__getOwnPropDescs(v)),__objRest=(s,v)=>{var E={};for(var F in s)__hasOwnProp.call(s,F)&&v.indexOf(F)<0&&(E[F]=s[F]);if(s!=null&&__getOwnPropSymbols)for(var F of __getOwnPropSymbols(s))v.indexOf(F)<0&&__propIsEnum.call(s,F)&&(E[F]=s[F]);return E};(function(s){const v="oneoraFinanceRecords_v1",F=["Food & Dining","Groceries","Transport & Fuel","Bills & Utilities","Mobile & Internet","Rent & Housing","Shopping","Health & Medicine","Education","Entertainment","Travel","Family & Gifts","EMI & Loans","Investments & SIP","Other"],V=["Salary","Business","Freelance","Interest & Dividends","Rental Income","Gift / Refund","Other Income"],J=[{id:"upi",label:"UPI"},{id:"cash",label:"Cash"},{id:"bank",label:"Bank Transfer"},{id:"debit",label:"Debit Card"},{id:"credit",label:"Credit Card"}];let m="hub",j="expense",L="all",N="",K="";function I(t){return t?t==="overview"?"dashboard":t==="goals"||t==="budgets_bills"?"budgets":t==="debts"?"khata":t==="calculators"?"reports":["hub","dashboard","add","transactions","reports","budgets","bills","khata"].includes(t)?t:"hub":"hub"}function T(t=new Date){const n=a=>String(a).padStart(2,"0");return`${t.getFullYear()}-${n(t.getMonth()+1)}-${n(t.getDate())}`}function c(t){return String(t!=null?t:"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function b(t){return`\u20B9${Number(t||0).toLocaleString("en-IN",{maximumFractionDigits:2})}`}function B(){try{const t=JSON.parse(localStorage.getItem(v)||"[]");return Array.isArray(t)?t:[]}catch(t){return[]}}function q(t){try{localStorage.setItem(v,JSON.stringify(t))}catch(n){}document.dispatchEvent(new CustomEvent("oneora:moneychange"))}function Z(t){return`${t}_${Date.now()}_${Math.random().toString(36).slice(2,7)}`}function D(t,n,a="success"){s.utils&&typeof s.utils.showToast=="function"&&s.utils.showToast(t,n,a)}function O(t){const n=B(),a={id:Z(t.recordType?t.recordType.slice(0,3):"fin"),recordType:t.recordType||"expense",title:String(t.title||t.category||"Entry").trim().slice(0,200),amount:Math.max(0,Number(t.amount||0)),targetAmount:Math.max(0,Number(t.targetAmount||0)),category:String(t.category||"Other").slice(0,60),paymentMethod:t.paymentMethod||"upi",dateKey:t.dateKey||T(),notes:String(t.notes||"").trim().slice(0,1e3),counterparty:String(t.counterparty||"").trim().slice(0,100),dueDay:Number(t.dueDay||0),recurring:!!t.recurring,receiptThumb:t.receiptThumb||"",status:t.status||"active",updatedAtMs:Date.now()};return n.unshift(a),q(n),a}function R(t,n){const a=B(),r=a.findIndex(e=>e.id===t);r<0||(a[r]=__spreadProps(__spreadValues(__spreadValues({},a[r]),n(a[r])),{updatedAtMs:Date.now()}),q(a))}function tt(t){q(B().filter(n=>n.id!==t))}function H(t){const n=T().slice(0,7),a=T();let r=0,e=0,d=0,l=0,h=0;const $={};t.forEach(x=>{x.recordType==="income"?(r+=Number(x.amount||0),String(x.dateKey||"").startsWith(n)&&(d+=Number(x.amount||0))):x.recordType==="expense"&&(e+=Number(x.amount||0),String(x.dateKey||"").startsWith(n)&&(l+=Number(x.amount||0),$[x.category]=($[x.category]||0)+Number(x.amount||0)),x.dateKey===a&&(h+=Number(x.amount||0)))});const S=[],p=new Date;for(let x=5;x>=0;x--){const w=new Date(p.getFullYear(),p.getMonth()-x,1),M=y=>String(y).padStart(2,"0"),C=`${w.getFullYear()}-${M(w.getMonth()+1)}`,o=w.toLocaleDateString("en-IN",{month:"short"});let i=0,u=0;t.forEach(y=>{String(y.dateKey||"").startsWith(C)&&(y.recordType==="income"&&(i+=Number(y.amount||0)),y.recordType==="expense"&&(u+=Number(y.amount||0)))}),S.push({key:C,label:o,inc:i,exp:u})}return{totalIncome:r,totalExpense:e,balance:r-e,monthIncome:d,monthExpense:l,monthSavings:d-l,todayExpense:h,catSpend:$,months:S}}function X(){const t=B().filter(d=>d.recordType==="expense"||d.recordType==="income");if(!t.length){D("Nothing to Export","Add at least one income or expense entry first.","info");return}const n=["Date","Type","Title","Category","Payment Method","Amount (INR)","Notes"],a=t.map(d=>[d.dateKey,d.recordType,d.title,d.category,d.paymentMethod,d.amount,d.notes||""].map(l=>`"${String(l!=null?l:"").replace(/"/g,'""')}"`).join(",")),r=[n.join(","),...a].join(`
`),e=new Blob([r],{type:"text/csv;charset=utf-8"});s.utils.downloadBlob(e,`ONEORA_Finance_Report_${T()}.csv`),D("CSV Exported","Your financial report CSV has been saved.","success")}function Y(){if(!s.XLSX){D("Excel Engine Loading","Spreadsheet library is still loading. Try CSV export.","error");return}const t=B().filter(l=>l.recordType==="expense"||l.recordType==="income");if(!t.length){D("Nothing to Export","Add at least one income or expense entry first.","info");return}const n=t.map(l=>({Date:l.dateKey,Type:l.recordType.toUpperCase(),Title:l.title,Category:l.category,Payment:String(l.paymentMethod||"").toUpperCase(),Amount_INR:Number(l.amount||0),Notes:l.notes||""})),a=s.XLSX.utils.book_new(),r=s.XLSX.utils.json_to_sheet(n);s.XLSX.utils.book_append_sheet(a,r,"Transactions");const e=s.XLSX.write(a,{bookType:"xlsx",type:"array"}),d=new Blob([e],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});s.utils.downloadBlob(d,`ONEORA_Finance_Report_${T()}.xlsx`),D("Excel Exported","Your financial report (.xlsx) has been saved.","success")}async function G(){if(!s.PDFLib){D("PDF Engine Loading","PDF library is still loading.","error");return}const t=B().filter(n=>n.recordType==="expense"||n.recordType==="income");if(!t.length){D("Nothing to Export","Add at least one income or expense entry first.","info");return}try{const n=H(t),a=await s.PDFLib.PDFDocument.create(),r=await a.embedFont(s.PDFLib.StandardFonts.Helvetica),e=await a.embedFont(s.PDFLib.StandardFonts.HelveticaBold);let d=a.addPage([595,842]),l=800;const h=(p,x,w,M=10,C=r,o=s.PDFLib.rgb(.1,.12,.2))=>{const i=String(p!=null?p:"").replace(/[^\x20-\x7E]/g,"");d.drawText(i,{x,y:w,size:M,font:C,color:o})};h("ONEORA - Personal Finance Statement",42,l,16,e,s.PDFLib.rgb(.16,.23,.5)),l-=20,h(`Generated on ${T()} | Total Income: Rs. ${n.totalIncome.toFixed(2)} | Total Expense: Rs. ${n.totalExpense.toFixed(2)} | Balance: Rs. ${n.balance.toFixed(2)}`,42,l,9.5),l-=24,h("Date         Type      Category              Payment   Amount(Rs.)  Title",42,l,9,e),l-=14;for(const p of t.slice(0,120)){l<52&&(d=a.addPage([595,842]),l=800);const x=`${String(p.dateKey).padEnd(12)} ${String(p.recordType).toUpperCase().padEnd(9)} ${String(p.category).slice(0,18).padEnd(20)} ${String(p.paymentMethod).toUpperCase().padEnd(9)} ${Number(p.amount).toFixed(2).padStart(10)}   ${String(p.title).slice(0,28)}`;h(x,42,l,8.5,r),l-=14}const $=await a.save(),S=new Blob([$],{type:"application/pdf"});s.utils.downloadBlob(S,`ONEORA_Finance_Statement_${T()}.pdf`),D("PDF Report Ready","Your financial statement PDF has been saved.","success")}catch(n){D("PDF Export Failed",n instanceof Error?n.message:"Could not build PDF.","error")}}const U=[{id:"dashboard",title:"Dashboard",desc:"Balance, monthly spend & summary",bg:"linear-gradient(135deg,#D97706,#F59E0B)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>'},{id:"add",title:"Add Entry",desc:"Log income or expense offline",bg:"linear-gradient(135deg,#5B3FD0,#7C5CFF)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 5v14"/><path d="M5 12h14"/></svg>'},{id:"transactions",title:"Transactions",desc:"Search & filter saved entries",bg:"linear-gradient(135deg,#0284C7,#06B6D4)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/></svg>'},{id:"reports",title:"Reports",desc:"6-month trends, PDF & Excel",bg:"linear-gradient(135deg,#059669,#10B981)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/></svg>'},{id:"budgets",title:"Budgets",desc:"Monthly limits & savings goals",bg:"linear-gradient(135deg,#7C3AED,#A855F7)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>'},{id:"bills",title:"Bills",desc:"Recurring due dates & reminders",bg:"linear-gradient(135deg,#E11D48,#F43F5E)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/></svg>'},{id:"khata",title:"Khata / Udhar",desc:"Party ledger & lent/borrowed",bg:"linear-gradient(135deg,#0D9488,#14B8A6)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>'}];function g(){const t=document.getElementById("oneoraMoneyRoot");if(!t)return;m=I(m);const n=B(),a=H(n);if(m==="hub"){t.innerHTML=`
        <div class="space-y-4 pb-6" data-pastel-cat="lifemoney">
          <header>
            <h2 class="text-[28px] sm:text-[32px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF] tracking-tight leading-tight">Money Manager</h2>
            <p class="text-[13px] font-semibold text-[#5C506B] dark:text-[#C5B9DA] mt-1">Track expenses, budgets, bills &amp; Khata on your device.</p>
          </header>
          <div class="oneora-tile-hub-grid is-wide-desktop">
            ${U.map(e=>`
              <button type="button" data-money-tile="${e.id}" class="oneora-tile-hub-card">
                <div class="oneora-tile-hub-icon" style="background:${e.bg}">${e.icon}</div>
                <div class="oneora-tile-hub-title">${c(e.title)}</div>
                <div class="oneora-tile-hub-desc">${c(e.desc)}</div>
              </button>
            `).join("")}
          </div>
        </div>
      `,Q(t),s.OneoraKhata&&typeof s.OneoraKhata.unmount=="function"&&s.OneoraKhata.unmount();return}const r=U.find(e=>e.id===m)||U[0];t.innerHTML=`
      <div class="space-y-4 pb-6" data-pastel-cat="lifemoney">
        <div class="oneora-subscreen-bar">
          <button type="button" id="moneyBackHubBtn" class="oneora-subscreen-back">\u2190 Money Manager</button>
          <span class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">${c(r.title)}</span>
        </div>
        <div>
          ${m==="dashboard"?et(n,a):""}
          ${m==="add"?at():""}
          ${m==="transactions"?st(n):""}
          ${m==="reports"?nt(n,a):""}
          ${m==="budgets"?ot(n,a):""}
          ${m==="bills"?rt(n,a):""}
          ${m==="khata"?'<div id="oneoraKhataRoot"></div>':""}
        </div>
      </div>
    `,Q(t),s.OneoraKhata&&(m==="khata"?s.OneoraKhata.render(t.querySelector("#oneoraKhataRoot")):typeof s.OneoraKhata.unmount=="function"&&s.OneoraKhata.unmount())}function et(t,n){const a=Object.entries(n.catSpend).sort((p,x)=>x[1]-p[1]),r=new Date,e=r.toLocaleDateString("en-IN",{month:"long",year:"numeric"}),d=Math.max(1,r.getDate()),l=n.monthExpense/d,h=n.monthIncome>0?Math.max(-100,Math.min(100,Math.round(n.monthSavings/n.monthIncome*100))):0,$=a.length?`${a[0][0]} (${b(a[0][1])})`:"No spend yet",S=t.filter(p=>p.recordType==="expense"||p.recordType==="income").slice(0,4);return`
      <div class="space-y-4">
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div class="pastel-kpi-tile p-3.5">
            <p class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">Net Balance</p>
            <p class="text-lg sm:text-xl font-extrabold tabular-nums mt-0.5 text-[#2B2236] dark:text-[#F5EEFF]">${b(n.balance)}</p>
          </div>
          <div class="pastel-kpi-tile p-3.5">
            <p class="text-[11px] font-bold text-[#146347] dark:text-[#86EFAC]">Month Income</p>
            <p class="text-lg sm:text-xl font-extrabold tabular-nums mt-0.5 text-[#115E42] dark:text-[#6EE7B7]">${b(n.monthIncome)}</p>
          </div>
          <div class="pastel-kpi-tile p-3.5">
            <p class="text-[11px] font-bold text-[#9F1D3A] dark:text-[#FDA4AF]">Month Expense</p>
            <p class="text-lg sm:text-xl font-extrabold tabular-nums mt-0.5 text-[#8E1B3B] dark:text-[#FCA5A5]">${b(n.monthExpense)}</p>
          </div>
          <div class="pastel-kpi-tile p-3.5">
            <p class="text-[11px] font-bold text-[#8A4600] dark:text-[#FDE68A]">Today's Spend</p>
            <p class="text-lg sm:text-xl font-extrabold tabular-nums mt-0.5 text-[#7C3E00] dark:text-[#FCD34D]">${b(n.todayExpense)}</p>
          </div>
        </div>

        <div class="pastel-stage3-card p-5 space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="text-[11px] font-extrabold uppercase tracking-wider text-[#5B3FD0] dark:text-[#CBBBFF]">Monthly Summary</p>
              <h3 class="text-base sm:text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">${c(e)}</h3>
            </div>
            <span class="px-3.5 py-1.5 rounded-full text-xs font-extrabold tabular-nums ${n.monthSavings>=0?"bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0]":"bg-[#FFD6D6] dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF]"}">
              ${n.monthSavings>=0?"Saved":"Deficit"}: ${b(Math.abs(n.monthSavings))}
            </span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div class="pastel-inset-tile p-3.5">
              <p class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">Savings Rate</p>
              <p class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF] tabular-nums mt-0.5">${n.monthIncome>0?`${h}% of income`:"Add income"}</p>
              <div class="h-2 rounded-full bg-[#2B2236]/10 dark:bg-[#F5EEFF]/12 overflow-hidden mt-2">
                <div class="h-full rounded-full ${h>=20?"bg-[#15803D]":h>0?"bg-[#5B3FD0]":"bg-[#BE123C]"}" style="width:${Math.max(0,Math.min(100,h))}%"></div>
              </div>
            </div>
            <div class="pastel-inset-tile p-3.5">
              <p class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">Daily Avg Spend</p>
              <p class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF] tabular-nums mt-0.5">${b(l)} / day</p>
              <p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA] mt-1">Across ${d} day(s) this month</p>
            </div>
            <div class="pastel-inset-tile p-3.5">
              <p class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">Top Spend Category</p>
              <p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate mt-0.5">${c($)}</p>
              <p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA] mt-1">${a.length} active category(ies)</p>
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
            <button type="button" id="moneySeeAllTxBtn" class="text-xs font-extrabold text-[#B45309] dark:text-[#FCD34D] min-h-[36px] px-2">View All \u2192</button>
          </div>
          ${S.length?`<div class="space-y-2">${S.map(p=>`
            <div class="pastel-inset-tile flex items-center justify-between gap-3 p-3">
              <div class="min-w-0">
                <p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">${c(p.title)}</p>
                <p class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA] truncate">${c(p.category)} \xB7 ${c(p.dateKey)}</p>
              </div>
              <span class="text-xs font-extrabold tabular-nums shrink-0 ${p.recordType==="income"?"text-[#115E42] dark:text-[#6EE7B7]":"text-[#8E1B3B] dark:text-[#FCA5A5]"}">${p.recordType==="income"?"+":"\u2212"}${b(p.amount)}</span>
            </div>
          `).join("")}</div>`:'<div class="pastel-empty-state !py-5"><p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">No transactions recorded yet</p><p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA]">Tap <strong>+ Add Expense</strong> above to record your first entry.</p></div>'}
        </div>
      </div>
    `}function at(){const t=j==="income",n=t?V:F;return`
      <form id="moneyAddTxForm" class="pastel-stage3-card p-5 space-y-3.5 max-w-2xl mx-auto">
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Add Expense / Income</h3>
          <span class="text-[11px] font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">Saved 100% offline</span>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <select id="moneyTxType" class="pastel-pill-input text-xs font-extrabold">
            <option value="" disabled>Select type...</option>
            <option value="expense"${t?"":" selected"}>Expense (\u2212)</option>
            <option value="income"${t?" selected":""}>Income (+)</option>
          </select>
          <input type="number" step="0.01" min="0" id="moneyTxAmount" required placeholder="Amount (\u20B9)" class="pastel-pill-input text-sm font-extrabold tabular-nums" />
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${[50,100,200,500,1e3,2e3].map(a=>`<button type="button" data-money-amt-preset="${a}" class="px-3 py-1.5 rounded-full bg-[var(--oneora-bg)] text-xs font-extrabold min-h-[36px] tabular-nums">\u20B9${a}</button>`).join("")}
        </div>
        <input type="text" id="moneyTxTitle" required maxlength="160" placeholder="Description (e.g. Lunch, Petrol, Salary)..." class="pastel-pill-input w-full text-xs" />
        <div class="grid grid-cols-2 gap-2">
          <select id="moneyTxCategory" class="pastel-pill-input text-xs font-bold">
            <option value="" disabled>Select category...</option>
            ${n.map((a,r)=>`<option value="${c(a)}"${r===0?" selected":""}>${c(a)}</option>`).join("")}
          </select>
          <select id="moneyTxMethod" class="pastel-pill-input text-xs font-bold">
            <option value="" disabled>Payment method...</option>
            ${J.map((a,r)=>`<option value="${a.id}"${r===0?" selected":""}>${a.label}</option>`).join("")}
          </select>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <input type="date" id="moneyTxDate" value="${c(T())}" class="pastel-pill-input sm:col-span-7 w-full min-w-0 text-xs font-bold tabular-nums" />
          <label class="sm:col-span-5 cursor-pointer flex items-center justify-center gap-1.5 px-3 py-2 rounded-[18px] border-2 border-dashed border-[#5B3FD0]/40 bg-[#E4D9FF]/40 dark:bg-[#2D2347] text-xs font-extrabold text-[#432B9F] dark:text-[#E4D9FF] min-h-[44px] whitespace-nowrap">
            <span id="moneyReceiptLabel">Attach Receipt</span>
            <input type="file" id="moneyReceiptInput" accept="image/*" class="hidden" />
          </label>
        </div>
        <input type="text" id="moneyTxNotes" maxlength="300" placeholder="Optional notes..." class="pastel-pill-input w-full text-xs" />
        <button type="submit" class="w-full py-3 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[48px] shadow-sm transition">Save Transaction</button>
      </form>
    `}function nt(t,n){const a=Object.entries(n.catSpend).sort((e,d)=>d[1]-e[1]),r=Math.max(1,...n.months.map(e=>Math.max(e.inc,e.exp)));return`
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
            ${n.months.map(e=>{const d=Math.max(5,Math.round(e.inc/r*100)),l=Math.max(5,Math.round(e.exp/r*100));return`
                <div class="flex flex-col items-center gap-1.5 h-full justify-end">
                  <div class="w-full flex items-end justify-center gap-1 h-32">
                    <div class="w-3.5 sm:w-4 rounded-t-full bg-[#15803D] transition-all" style="height:${d}%" title="Income: ${b(e.inc)}"></div>
                    <div class="w-3.5 sm:w-4 rounded-t-full bg-[#E11D48] transition-all" style="height:${l}%" title="Expense: ${b(e.exp)}"></div>
                  </div>
                  <span class="text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">${c(e.label)}</span>
                </div>
              `}).join("")}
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
            <span class="text-xs font-extrabold text-[#B45309] dark:text-[#FCD34D] tabular-nums">Net: ${b(n.monthSavings)}</span>
          </div>
          ${a.length?a.map(([e,d])=>{const l=n.monthExpense>0?Math.round(d/n.monthExpense*100):0;return`
              <div class="space-y-1.5">
                <div class="flex items-center justify-between text-xs font-bold">
                  <span class="text-[#2B2236] dark:text-[#F5EEFF]">${c(e)}</span>
                  <span class="text-[#2B2236] dark:text-[#F5EEFF] tabular-nums">${b(d)} (${l}%)</span>
                </div>
                <div class="h-2.5 rounded-full bg-[#FFF7EE] dark:bg-[#17131F] overflow-hidden border border-[#2B2236]/8 dark:border-[#F5EEFF]/10">
                  <div class="h-full rounded-full bg-[#D97706]" style="width:${l}%"></div>
                </div>
              </div>
            `}).join(""):`
            <div class="pastel-empty-state !py-6">
              <p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">No spending recorded this month</p>
              <p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA]">Open Add Entry to log your first expense.</p>
            </div>`}
        </div>
      </div>
    `}function st(t){const n=t.filter(a=>!(a.recordType!=="expense"&&a.recordType!=="income"||L!=="all"&&a.recordType!==L||N&&!`${a.title} ${a.category} ${a.notes||""} ${a.paymentMethod}`.toLowerCase().includes(N)));return`
      <div class="pastel-stage3-card p-5 space-y-4">
        <div class="flex flex-col sm:flex-row gap-2.5">
          <input type="search" id="moneyTxSearchInput" value="${c(N)}" placeholder="Search by title, category, UPI/Cash..." class="pastel-pill-input !rounded-full flex-1 text-xs" />
          <div class="flex items-center gap-1.5">
            ${["all","expense","income"].map(a=>`
              <button type="button" data-tx-filter="${a}" class="pastel-pill-tab capitalize ${L===a?"is-active":""}">${a}</button>
            `).join("")}
          </div>
        </div>

        <div class="space-y-2.5">
          ${n.length?n.map(a=>`
            <div class="pastel-inset-tile flex items-center justify-between gap-3 p-3.5">
              <div class="flex items-center gap-3 min-w-0">
                ${a.receiptThumb?`<img src="${a.receiptThumb}" alt="Receipt" class="w-11 h-11 rounded-2xl object-cover border border-[#2B2236]/10 shrink-0" />`:`<span class="w-11 h-11 rounded-2xl flex items-center justify-center font-extrabold text-base shrink-0 ${a.recordType==="income"?"bg-[#CFF3E2] text-[#115E42] dark:bg-[#1B362E] dark:text-[#A7F3D0]":"bg-[#FFD6D6] text-[#8E1B3B] dark:bg-[#3D212B] dark:text-[#FDA4AF]"}">${a.recordType==="income"?"+":"\u2212"}</span>`}
                <div class="min-w-0">
                  <p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">${c(a.title)}</p>
                  <p class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA] truncate">${c(a.category)} \xB7 ${c(String(a.paymentMethod||"").toUpperCase())} \xB7 ${c(a.dateKey)}</p>
                </div>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <span class="text-sm font-extrabold tabular-nums ${a.recordType==="income"?"text-[#115E42] dark:text-[#6EE7B7]":"text-[#8E1B3B] dark:text-[#FCA5A5]"}">${a.recordType==="income"?"+":"\u2212"}${b(a.amount)}</span>
                <button type="button" data-fin-del="${a.id}" aria-label="Delete transaction" class="w-11 h-11 rounded-full bg-[#FFD6D6]/70 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold flex items-center justify-center">\u2715</button>
              </div>
            </div>
          `).join(""):`
            <div class="pastel-empty-state">
              <p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">No matching transactions</p>
              <p class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">Try clearing your search or open Add Entry to log a new item.</p>
            </div>`}
        </div>
      </div>
    `}function ot(t,n){const a=t.filter(e=>e.recordType==="budget"),r=t.filter(e=>e.recordType==="goal");return`
      <div class="space-y-4 max-w-2xl mx-auto">
        <div class="pastel-stage3-card p-5 space-y-4">
          <h3 class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Monthly Budgets</h3>
          <form id="moneyBudgetForm" class="grid grid-cols-12 gap-2">
            <select id="budgetCatInput" class="pastel-pill-input col-span-6 text-xs font-bold">
              <option value="" disabled>Select budget category...</option>
              <option value="Overall Monthly" selected>Overall Monthly</option>
              ${F.map(e=>`<option value="${c(e)}">${c(e)}</option>`).join("")}
            </select>
            <input type="number" min="1" id="budgetLimitInput" required placeholder="Limit (\u20B9)" class="pastel-pill-input col-span-4 text-xs font-bold" />
            <button type="submit" class="col-span-2 rounded-full bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-extrabold min-h-[44px]">Set</button>
          </form>

          <div class="space-y-3">
            ${a.length?a.map(e=>{const d=e.category==="Overall Monthly"?n.monthExpense:n.catSpend[e.category]||0,l=e.amount>0?Math.min(100,Math.round(d/e.amount*100)):0,h=d>e.amount;return`
                <div class="pastel-inset-tile p-4 ${h?"!border-[#E11D48]":""} space-y-2">
                  <div class="flex items-center justify-between text-xs font-extrabold">
                    <span class="text-[#2B2236] dark:text-[#F5EEFF]">${c(e.category)}</span>
                    <div class="flex items-center gap-2">
                      <span class="tabular-nums ${h?"text-[#8E1B3B] dark:text-[#FDA4AF]":"text-[#5C506B] dark:text-[#C5B9DA]"}">${b(d)} / ${b(e.amount)}</span>
                      <button type="button" data-fin-del="${e.id}" class="w-9 h-9 rounded-full bg-[#FFD6D6]/70 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] font-extrabold">\u2715</button>
                    </div>
                  </div>
                  <div class="h-2.5 rounded-full bg-white dark:bg-[#221C2E] overflow-hidden">
                    <div class="h-full rounded-full ${h?"bg-[#E11D48]":l>80?"bg-[#D97706]":"bg-[#5B3FD0]"}" style="width:${l}%"></div>
                  </div>
                  ${h?`<p class="text-[11px] font-extrabold text-[#8E1B3B] dark:text-[#FDA4AF]">Over budget by ${b(d-e.amount)}!</p>`:""}
                </div>
              `}).join(""):'<div class="pastel-empty-state !py-5"><p class="text-xs font-bold text-[#5C506B] dark:text-[#C5B9DA]">Set a monthly or category budget to track spending limits.</p></div>'}
          </div>
        </div>

        <div class="pastel-stage3-card p-5 space-y-4">
          <h3 class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Savings Goals</h3>
          <form id="moneyGoalForm" class="grid grid-cols-12 gap-2">
            <input type="text" id="goalTitleInput" required maxlength="120" placeholder="Goal (e.g. Emergency Fund)" class="pastel-pill-input col-span-6 text-xs" />
            <input type="number" min="1" id="goalTargetInput" required placeholder="Target \u20B9" class="pastel-pill-input col-span-4 text-xs font-bold" />
            <button type="submit" class="col-span-2 rounded-full bg-[#157A54] hover:bg-[#106344] text-white text-xs font-extrabold min-h-[44px]">Add</button>
          </form>

          <div class="space-y-3">
            ${r.length?r.map(e=>{const d=Math.max(1,Number(e.targetAmount||1)),l=Math.min(100,Math.round(Number(e.amount||0)/d*100));return`
                <div class="pastel-inset-tile p-4 space-y-2.5">
                  <div class="flex items-center justify-between text-xs font-extrabold">
                    <span class="text-[#2B2236] dark:text-[#F5EEFF]">${c(e.title)}</span>
                    <span class="tabular-nums text-[#115E42] dark:text-[#6EE7B7]">${b(e.amount)} / ${b(d)} (${l}%)</span>
                  </div>
                  <div class="h-2.5 rounded-full bg-white dark:bg-[#221C2E] overflow-hidden">
                    <div class="h-full rounded-full bg-[#15803D]" style="width:${l}%"></div>
                  </div>
                  <div class="flex items-center gap-2 pt-1">
                    <button type="button" data-goal-add="${e.id}" data-goal-step="500" class="px-3.5 py-2 rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] text-xs font-extrabold min-h-[44px]">+\u20B9500</button>
                    <button type="button" data-goal-add="${e.id}" data-goal-step="2000" class="px-3.5 py-2 rounded-full bg-[#E4D9FF] dark:bg-[#2D2347] text-[#3E26A0] dark:text-[#E4D9FF] text-xs font-extrabold min-h-[44px]">+\u20B92,000</button>
                    <button type="button" data-fin-del="${e.id}" class="px-3.5 py-2 rounded-full bg-[#FFD6D6]/70 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold min-h-[44px] ml-auto">Delete</button>
                  </div>
                </div>
              `}).join(""):'<div class="pastel-empty-state !py-5"><p class="text-xs font-bold text-[#5C506B] dark:text-[#C5B9DA]">Create savings goals for travel, gadgets, or emergency funds.</p></div>'}
          </div>
        </div>
      </div>
    `}function rt(t,n){const a=t.filter(e=>e.recordType==="bill"),r=t.filter(e=>e.recordType==="debt");return`
      <div class="space-y-4 max-w-2xl mx-auto">
        <div class="pastel-stage3-card p-5 space-y-4">
          <h3 class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Bill Reminders &amp; Subscriptions</h3>
          <form id="moneyBillForm" class="space-y-2.5">
            <div class="grid grid-cols-2 gap-2">
              <input type="text" id="billTitleInput" required placeholder="Bill (WiFi, Electricity, EMI)" class="pastel-pill-input text-xs" />
              <input type="number" min="1" id="billAmtInput" required placeholder="Amount (\u20B9)" class="pastel-pill-input text-xs font-bold" />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <input type="number" min="1" max="31" id="billDueDayInput" value="5" placeholder="Due Day (1-31)" class="pastel-pill-input text-xs font-bold" />
              <button type="submit" class="rounded-full bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-extrabold min-h-[44px]">+ Save Bill</button>
            </div>
          </form>

          <div class="space-y-2">
            ${a.length?a.map(e=>`
              <div class="pastel-inset-tile flex items-center justify-between gap-2 p-3.5">
                <div class="min-w-0">
                  <p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">${c(e.title)}</p>
                  <p class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA]">Due Day ${Number(e.dueDay||1)} \xB7 ${e.status==="paid"?"Paid":"Pending"}</p>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <span class="text-xs font-extrabold tabular-nums text-[#B45309] dark:text-[#FCD34D]">${b(e.amount)}</span>
                  <button type="button" data-bill-pay="${e.id}" class="px-3 py-1.5 rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] text-xs font-extrabold min-h-[44px]">${e.status==="paid"?"Paid":"Mark Paid"}</button>
                  <button type="button" data-fin-del="${e.id}" class="w-10 h-10 rounded-full bg-[#FFD6D6]/70 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold">\u2715</button>
                </div>
              </div>
            `).join(""):'<div class="pastel-empty-state !py-5"><p class="text-xs font-bold text-[#5C506B] dark:text-[#C5B9DA]">Track electricity, broadband, OTT, and EMI due dates here.</p></div>'}
          </div>
        </div>

        <div class="pastel-stage3-card p-5 space-y-4">
          <h3 class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Quick Borrowed / Lent Tracker</h3>
          <form id="moneyDebtForm" class="space-y-2.5">
            <div class="grid grid-cols-2 gap-2">
              <input type="text" id="debtPersonInput" required placeholder="Person / Lender name" class="pastel-pill-input text-xs" />
              <input type="number" min="1" id="debtAmtInput" required placeholder="Amount (\u20B9)" class="pastel-pill-input text-xs font-bold" />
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
            ${r.length?r.map(e=>`
              <div class="pastel-inset-tile flex items-center justify-between gap-2 p-3.5">
                <div class="min-w-0">
                  <p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate ${e.status==="settled"?"line-through opacity-55":""}">${c(e.counterparty||e.title)}</p>
                  <p class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA]">${c(e.category)} \xB7 ${c(e.status)}</p>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <span class="text-xs font-extrabold tabular-nums ${e.category==="To Receive"?"text-[#115E42] dark:text-[#6EE7B7]":"text-[#8E1B3B] dark:text-[#FCA5A5]"}">${b(e.amount)}</span>
                  ${e.status!=="settled"?`<button type="button" data-debt-settle="${e.id}" class="px-3 py-1.5 rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] text-xs font-extrabold min-h-[44px]">Settle</button>`:""}
                  <button type="button" data-fin-del="${e.id}" class="w-10 h-10 rounded-full bg-[#FFD6D6]/70 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold">\u2715</button>
                </div>
              </div>
            `).join(""):'<div class="pastel-empty-state !py-5"><p class="text-xs font-bold text-[#5C506B] dark:text-[#C5B9DA]">No pending borrowed or lent entries.</p></div>'}
          </div>
        </div>
      </div>
    `}function f(t){try{typeof s.haptic=="function"?s.haptic(t||"light"):s.OneoraHaptics&&typeof s.OneoraHaptics.trigger=="function"&&s.OneoraHaptics.trigger(t||"light")}catch(n){}}function Q(t){t.querySelectorAll("[data-money-tile]").forEach(o=>{o.addEventListener("click",()=>{f("select"),m=I(o.getAttribute("data-money-tile")),g()})});const n=t.querySelector("#moneyBackHubBtn");n&&n.addEventListener("click",()=>{f("light"),m="hub",g()}),t.querySelectorAll("[data-money-quick-add]").forEach(o=>{o.addEventListener("click",()=>{f("select"),j=o.getAttribute("data-money-quick-add")==="income"?"income":"expense",m="add",g();const i=document.getElementById("moneyTxAmount");i&&setTimeout(()=>i.focus(),60)})}),t.querySelectorAll("[data-open-tool]").forEach(o=>{o.addEventListener("click",()=>{typeof s.openOneoraTool=="function"&&s.openOneoraTool(o.getAttribute("data-open-tool"),{sub:o.getAttribute("data-open-sub")||""})})});const a=t.querySelector("#moneySeeAllTxBtn");a&&a.addEventListener("click",()=>{f("select"),m="transactions",g()}),t.querySelectorAll("[data-money-amt-preset]").forEach(o=>{o.addEventListener("click",()=>{const i=t.querySelector("#moneyTxAmount");i&&(i.value=o.getAttribute("data-money-amt-preset")||"")})}),t.querySelectorAll("[data-money-rep-exp]").forEach(o=>{o.addEventListener("click",()=>{const i=o.getAttribute("data-money-rep-exp");f("medium"),i==="pdf"?G():i==="xlsx"?Y():X()})});const r=t.querySelector("#moneyQuickExportPdf"),e=t.querySelector("#moneyQuickExportXlsx"),d=t.querySelector("#moneyQuickExportCsv");r&&r.addEventListener("click",()=>{f("medium"),G()}),e&&e.addEventListener("click",()=>{f("medium"),Y()}),d&&d.addEventListener("click",()=>{f("medium"),X()});const l=t.querySelector("#moneyTxType"),h=t.querySelector("#moneyTxCategory");l&&h&&l.addEventListener("change",()=>{j=l.value==="income"?"income":"expense";const o=l.value==="income"?V:F;h.innerHTML=o.map(i=>`<option value="${c(i)}">${c(i)}</option>`).join("")});const $=t.querySelector("#moneyReceiptInput");$&&$.addEventListener("change",o=>{var i;const u=(i=o.target.files)==null?void 0:i[0];if(!u)return;const y=new FileReader;y.onload=()=>{const k=new Image;k.onload=()=>{const A=document.createElement("canvas"),P=Math.min(1,240/Math.max(k.width,k.height));A.width=Math.max(1,Math.round(k.width*P)),A.height=Math.max(1,Math.round(k.height*P));const _=A.getContext("2d");if(_){_.drawImage(k,0,0,A.width,A.height),K=A.toDataURL("image/jpeg",.65);const z=t.querySelector("#moneyReceiptLabel");z&&(z.textContent="Receipt Attached \u2713")}},k.src=String(y.result||"")},y.readAsDataURL(u)});const S=t.querySelector("#moneyAddTxForm");S&&S.addEventListener("submit",o=>{o.preventDefault();const i=t.querySelector("#moneyTxType").value,u=Number(t.querySelector("#moneyTxAmount").value||0),y=t.querySelector("#moneyTxTitle").value.trim(),k=t.querySelector("#moneyTxCategory").value,A=t.querySelector("#moneyTxMethod").value,P=t.querySelector("#moneyTxDate").value||T(),_=t.querySelector("#moneyTxNotes").value.trim();if(!y||u<=0){f("error");return}O({recordType:i,amount:u,title:y,category:k,paymentMethod:A,dateKey:P,notes:_,receiptThumb:K}),K="",f("success"),D("Saved",`${i==="income"?"Income":"Expense"} of ${b(u)} recorded.`,"success"),m="transactions",g()});const p=t.querySelector("#moneyTxSearchInput");p&&p.addEventListener("input",o=>{N=String(o.target.value||"").trim().toLowerCase(),g();const i=document.getElementById("moneyTxSearchInput");i&&(i.focus(),i.setSelectionRange(i.value.length,i.value.length))}),t.querySelectorAll("[data-tx-filter]").forEach(o=>{o.addEventListener("click",()=>{f("select"),L=o.getAttribute("data-tx-filter")||"all",g()})});const x=t.querySelector("#moneyBudgetForm");x&&x.addEventListener("submit",o=>{o.preventDefault();const i=t.querySelector("#budgetCatInput").value,u=Number(t.querySelector("#budgetLimitInput").value||0);if(u<=0){f("error");return}const y=B().find(k=>k.recordType==="budget"&&k.category===i);y?R(y.id,()=>({amount:u})):O({recordType:"budget",title:`${i} Budget`,category:i,amount:u}),f("success"),D("Budget Saved",`${i} limit set to ${b(u)}.`,"success"),g()});const w=t.querySelector("#moneyGoalForm");w&&w.addEventListener("submit",o=>{o.preventDefault();const i=t.querySelector("#goalTitleInput").value.trim(),u=Number(t.querySelector("#goalTargetInput").value||0);if(!i||u<=0){f("error");return}O({recordType:"goal",title:i,category:"Savings Goal",amount:0,targetAmount:u}),f("success"),g()}),t.querySelectorAll("[data-goal-add]").forEach(o=>{o.addEventListener("click",()=>{const i=o.getAttribute("data-goal-add"),u=Number(o.getAttribute("data-goal-step")||500);R(i,y=>({amount:Number(y.amount||0)+u})),f("success"),g()})});const M=t.querySelector("#moneyBillForm");M&&M.addEventListener("submit",o=>{o.preventDefault();const i=t.querySelector("#billTitleInput").value.trim(),u=Number(t.querySelector("#billAmtInput").value||0),y=Math.max(1,Math.min(31,Number(t.querySelector("#billDueDayInput").value||5)));if(!i||u<=0){f("error");return}O({recordType:"bill",title:i,category:"Bills & Utilities",amount:u,dueDay:y,recurring:!0}),f("success"),g()}),t.querySelectorAll("[data-bill-pay]").forEach(o=>{o.addEventListener("click",()=>{const i=o.getAttribute("data-bill-pay");R(i,u=>({status:u.status==="paid"?"active":"paid"})),f("success"),g()})});const C=t.querySelector("#moneyDebtForm");C&&C.addEventListener("submit",o=>{o.preventDefault();const i=t.querySelector("#debtPersonInput").value.trim(),u=Number(t.querySelector("#debtAmtInput").value||0),y=t.querySelector("#debtDirInput").value;if(!i||u<=0){f("error");return}O({recordType:"debt",title:`${y}: ${i}`,counterparty:i,category:y,amount:u}),f("success"),g()}),t.querySelectorAll("[data-debt-settle]").forEach(o=>{o.addEventListener("click",()=>{R(o.getAttribute("data-debt-settle"),()=>({status:"settled"})),f("success"),g()})}),t.querySelectorAll("[data-fin-del]").forEach(o=>{o.addEventListener("click",()=>{f("medium"),tt(o.getAttribute("data-fin-del")),g()})})}const W={init(){g()},render:g,isSubOpen(){return m!=="hub"},backToHub(){m="hub",g()},openSubTab(t){m=I(t||"hub"),typeof s.openOneoraTool=="function"&&s.openOneoraTool("oneoraMoneyTab",{sub:m==="hub"?"":m}),g()},setSubTab(t){m=t?I(t):"hub",g()},getSummary(){const t=B(),n=H(t),r=t.filter(e=>e.recordType==="budget").reduce((e,d)=>e+Number(d.amount||0),0);return __spreadProps(__spreadValues({},n),{budgetLimit:r,budgetSpent:n.monthExpense,transactionCount:t.filter(e=>e.recordType==="expense"||e.recordType==="income").length,upcomingBills:t.filter(e=>e.recordType==="bill"&&e.status!=="paid")})},search(t){const n=String(t||"").trim().toLowerCase();if(!n)return[];const a=B().filter(e=>`${e.title} ${e.category} ${e.notes||""} ${e.counterparty||""}`.toLowerCase().includes(n)).slice(0,5).map(e=>({id:e.id,title:`${e.title} (${b(e.amount)})`,subtitle:`MONEY \xB7 ${e.recordType.toUpperCase()} \xB7 ${e.category} \xB7 ${e.dateKey}`,action:()=>{m=I(e.recordType==="budget"||e.recordType==="goal"||e.recordType==="bill"||e.recordType==="debt"?e.recordType:"transactions"),typeof s.openOneoraTool=="function"&&s.openOneoraTool("oneoraMoneyTab"),g()}}));return(s.OneoraKhata&&typeof s.OneoraKhata.search=="function"?s.OneoraKhata.search(n):[]).concat(a).slice(0,6)},exportForSync(){return B().map(t=>{var n=t,{receiptThumb:a}=n,r=__objRest(n,["receiptThumb"]);return r})},mergeFromSync(t){if(!Array.isArray(t)||!t.length)return;const n=B(),a=new Map(n.map(r=>[r.id,r]));t.forEach(r=>{const e=a.get(r.id);(!e||Number(r.updatedAtMs||0)>Number(e.updatedAtMs||0))&&a.set(r.id,__spreadValues(__spreadValues({},e),r))}),q(Array.from(a.values())),g()}};s.OneoraMoney=W,document.addEventListener("DOMContentLoaded",()=>W.init())})(window);
