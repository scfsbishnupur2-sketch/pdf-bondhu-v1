(function(s){const S="oneoraSmartHubDismissed_v1";function g(e){return String(e!=null?e:"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function F(e,a,i="success"){s.utils&&typeof s.utils.showToast=="function"&&s.utils.showToast(e,a,i)}function k(){try{const e=JSON.parse(localStorage.getItem(S)||"[]");return new Set(Array.isArray(e)?e:[])}catch(e){return new Set}}function f(e){const a=k();a.add(e);try{localStorage.setItem(S,JSON.stringify(Array.from(a).slice(-40)))}catch(i){}h()}function x(){const e=new Date,a=i=>String(i).padStart(2,"0");return`${e.getFullYear()}-${a(e.getMonth()+1)}-${a(e.getDate())}`}function y(e,a,i="09:00",d="reminder"){const r="oneoraPlannerItems_v1";let o=[];try{o=JSON.parse(localStorage.getItem(r)||"[]")}catch(t){}Array.isArray(o)||(o=[]);const u=`sh_${Date.now()}_${Math.random().toString(36).slice(2,6)}`;o.unshift({id:u,kind:d,title:String(e||"Reminder").slice(0,180),body:"Added via ONEORA Smart Hub with your confirmation.",dateKey:a||x(),timeStr:i,repeat:"none",category:"Smart Hub",status:"active",updatedAtMs:Date.now()});try{localStorage.setItem(r,JSON.stringify(o))}catch(t){}document.dispatchEvent(new CustomEvent("oneora:plannerchange")),F("Added to Planner",`"${e}" scheduled for ${a||x()}.`,"success")}function A(e,a,i="Travel",d="expense"){const r="oneoraFinanceRecords_v1";let o=[];try{o=JSON.parse(localStorage.getItem(r)||"[]")}catch(u){}Array.isArray(o)||(o=[]),o.unshift({id:`fin_sh_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,recordType:d,title:String(e||"Entry").slice(0,180),amount:Math.max(0,Number(a||0)),targetAmount:d==="budget"?Math.max(0,Number(a||0)):0,category:i,paymentMethod:"upi",dateKey:x(),notes:"Added via ONEORA Smart Hub with your confirmation.",status:"active",updatedAtMs:Date.now()});try{localStorage.setItem(r,JSON.stringify(o))}catch(u){}document.dispatchEvent(new CustomEvent("oneora:moneychange")),F("Saved in Money Manager",`"${e}" (\u20B9${Number(a||0).toLocaleString("en-IN")}) added.`,"success")}function D(){var e,a,i;const d=k(),r=[],o=(e=s.OneoraExtras)!=null&&e.getUpcomingExpiries?s.OneoraExtras.getUpcomingExpiries():[],u=(a=s.OneoraPlanner)!=null&&a.getSummary?s.OneoraPlanner.getSummary():{todayEvents:[],upcomingReminders:[]},t=new Set((u.upcomingReminders||[]).map(n=>String(n.title||"").toLowerCase()));o.slice(0,1).forEach(n=>{const m=`exp_${n.name}_${n.date}`;d.has(m)||t.has(`renew ${String(n.name||"").toLowerCase()}`)||r.push({id:m,module:"Vault \u2192 Planner",title:`Renew ${n.name} before ${n.date}`,desc:"Detected an upcoming document expiry. Confirm to create a calendar reminder.",cta:"Create Reminder",onConfirm:()=>{y(`Renew ${n.name}`,n.date,"09:30","reminder"),f(m)}})});try{const n=JSON.parse(localStorage.getItem("oneoraFinanceRecords_v1")||"[]");(Array.isArray(n)?n.filter(p=>p.recordType==="bill"&&p.status==="active"):[]).slice(0,1).forEach(p=>{const E=`bill_${p.id}`;if(d.has(E))return;const C=Number(p.dueDay||1),B=new Date,w=M=>String(M).padStart(2,"0"),$=`${B.getFullYear()}-${w(B.getMonth()+1)}-${w(Math.min(28,Math.max(1,C)))}`;r.push({id:E,module:"Money \u2192 Planner",title:`Set renewal alert for ${p.title}`,desc:`Recurring \u20B9${Number(p.amount||0).toLocaleString("en-IN")} bill due around day ${C}.`,cta:"Add Reminder",onConfirm:()=>{y(`Pay ${p.title} (\u20B9${p.amount})`,$,"10:00","reminder"),f(E)}})})}catch(n){}const l=(u.todayEvents||[]).find(n=>n.kind==="event");if(l){const n=`evt_${l.id}`;d.has(n)||r.push({id:n,module:"Calendar \u2192 Tasks",title:`Add prep checklist for "${l.title}"`,desc:"Keep related follow-up tasks attached to today\u2019s schedule.",cta:"Add Prep Task",onConfirm:()=>{y(`Prepare for ${l.title}`,x(),"08:30","task"),f(n)}})}const c=(i=s.OneoraMoney)!=null&&i.getSummary?s.OneoraMoney.getSummary():null;if(c&&Number(c.monthExpense||0)>0){const n=`ai_spend_${new Date().toISOString().slice(0,7)}`;d.has(n)||r.push({id:n,module:"Money \u2192 ONEORA AI",title:"Review monthly spending insights",desc:`\u20B9${Number(c.monthExpense).toLocaleString("en-IN")} logged this month. Open ONEORA AI for tailored saving tips.`,cta:"Open AI Insights",onConfirm:()=>{s.OneoraExtras&&typeof s.OneoraExtras.openAi=="function"&&(s.OneoraExtras.openAi(),F("ONEORA AI Ready",'Tap "Analyze My Expenses" in AI Assistant when ready.',"info"))}})}return r.slice(0,2)}function v(e){var a,i,d,r,o,u;let t=document.getElementById("oneoraSmartHubModal");t||(t=document.createElement("div"),t.id="oneoraSmartHubModal",t.className="fixed inset-0 z-[92] hidden items-center justify-center bg-black/55 backdrop-blur-sm p-4",t.addEventListener("click",l=>{l.target===t&&b()}),document.body.appendChild(t)),e==="bill_expense"?(t.innerHTML=`
        <div class="w-full max-w-md bg-white dark:bg-[#151B2F] rounded-[24px] border border-[#E8EAF2] dark:border-[#232C4A] p-5 shadow-2xl space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-[11px] font-bold text-[#7457E8] dark:text-[#9FAFFF]">Smart Hub \xB7 Documents \u2192 Money</p>
              <h3 class="text-base font-extrabold text-[#171B2C] dark:text-[#F5F6FC]">Log Scanned Bill as Expense</h3>
            </div>
            <button type="button" id="shCloseBtn" class="w-9 h-9 rounded-xl bg-[#F6F7FB] dark:bg-[#1D2540] text-sm font-bold">\u2715</button>
          </div>
          <form id="shBillForm" class="space-y-3">
            <div>
              <label class="block text-xs font-semibold text-[#777F91] mb-1">Merchant / Bill Title</label>
              <input id="shBillTitle" type="text" required maxlength="120" placeholder="e.g. Electricity Bill or Grocery Receipt" class="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EAF2] dark:border-[#232C4A] bg-[#F6F7FB] dark:bg-[#0C1020] text-sm" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold text-[#777F91] mb-1">Amount (\u20B9)</label>
                <input id="shBillAmount" type="number" min="1" step="0.01" required placeholder="450" class="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EAF2] dark:border-[#232C4A] bg-[#F6F7FB] dark:bg-[#0C1020] text-sm tabular-nums" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#777F91] mb-1">Category</label>
                <select id="shBillCat" class="w-full px-3 py-2.5 rounded-xl border border-[#E8EAF2] dark:border-[#232C4A] bg-[#F6F7FB] dark:bg-[#0C1020] text-sm">
                  <option>Bills &amp; Utilities</option>
                  <option>Groceries</option>
                  <option>Food &amp; Dining</option>
                  <option>Health &amp; Medicine</option>
                  <option>Shopping</option>
                  <option>Travel</option>
                </select>
              </div>
            </div>
            <div class="flex items-center justify-end gap-2 pt-2">
              <button type="button" id="shCancelBtn" class="px-4 py-2.5 rounded-xl bg-[#F6F7FB] dark:bg-[#1D2540] text-xs font-bold min-h-[42px]">Cancel</button>
              <button type="submit" class="px-4 py-2.5 rounded-xl bg-[#7457E8] hover:bg-[#5E42D4] text-white text-xs font-bold min-h-[42px]">Confirm &amp; Add Expense</button>
            </div>
          </form>
        </div>
      `,(a=t.querySelector("#shCloseBtn"))==null||a.addEventListener("click",b),(i=t.querySelector("#shCancelBtn"))==null||i.addEventListener("click",b),(d=t.querySelector("#shBillForm"))==null||d.addEventListener("submit",l=>{l.preventDefault();const c=t.querySelector("#shBillTitle").value.trim(),n=Number(t.querySelector("#shBillAmount").value||0),m=t.querySelector("#shBillCat").value;!c||n<=0||(A(c,n,m,"expense"),b())})):e==="travel_plan"&&(t.innerHTML=`
        <div class="w-full max-w-md bg-white dark:bg-[#151B2F] rounded-[24px] border border-[#E8EAF2] dark:border-[#232C4A] p-5 shadow-2xl space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-[11px] font-bold text-[#7457E8] dark:text-[#9FAFFF]">Smart Hub \xB7 Travel \u2192 Planner &amp; Money</p>
              <h3 class="text-base font-extrabold text-[#171B2C] dark:text-[#F5F6FC]">Create Trip Checklist &amp; Budget</h3>
            </div>
            <button type="button" id="shCloseBtn" class="w-9 h-9 rounded-xl bg-[#F6F7FB] dark:bg-[#1D2540] text-sm font-bold">\u2715</button>
          </div>
          <form id="shTravelForm" class="space-y-3">
            <div>
              <label class="block text-xs font-semibold text-[#777F91] mb-1">Destination / Trip Name</label>
              <input id="shTripDest" type="text" required maxlength="100" placeholder="e.g. Darjeeling Weekend Trip" class="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EAF2] dark:border-[#232C4A] bg-[#F6F7FB] dark:bg-[#0C1020] text-sm" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold text-[#777F91] mb-1">Travel Date</label>
                <input id="shTripDate" type="date" value="${x()}" required class="w-full px-3 py-2.5 rounded-xl border border-[#E8EAF2] dark:border-[#232C4A] bg-[#F6F7FB] dark:bg-[#0C1020] text-sm tabular-nums" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#777F91] mb-1">Planned Budget (\u20B9)</label>
                <input id="shTripBudget" type="number" min="0" placeholder="8000" class="w-full px-3.5 py-2.5 rounded-xl border border-[#E8EAF2] dark:border-[#232C4A] bg-[#F6F7FB] dark:bg-[#0C1020] text-sm tabular-nums" />
              </div>
            </div>
            <p class="text-[11px] text-[#777F91] dark:text-[#A5ADC2]">On confirmation, ONEORA adds a packing checklist task to your Planner and optionally logs a Travel Budget goal in Money Manager.</p>
            <div class="flex items-center justify-end gap-2 pt-2">
              <button type="button" id="shCancelBtn" class="px-4 py-2.5 rounded-xl bg-[#F6F7FB] dark:bg-[#1D2540] text-xs font-bold min-h-[42px]">Cancel</button>
              <button type="submit" class="px-4 py-2.5 rounded-xl bg-[#7457E8] hover:bg-[#5E42D4] text-white text-xs font-bold min-h-[42px]">Confirm &amp; Create</button>
            </div>
          </form>
        </div>
      `,(r=t.querySelector("#shCloseBtn"))==null||r.addEventListener("click",b),(o=t.querySelector("#shCancelBtn"))==null||o.addEventListener("click",b),(u=t.querySelector("#shTravelForm"))==null||u.addEventListener("submit",l=>{l.preventDefault();const c=t.querySelector("#shTripDest").value.trim(),n=t.querySelector("#shTripDate").value||x(),m=Number(t.querySelector("#shTripBudget").value||0);c&&(y(`Packing List: ${c} (ID, Chargers, Tickets, Medicines)`,n,"08:00","task"),m>0&&A(`Trip Budget: ${c}`,m,"Travel","budget"),b())})),t.classList.remove("hidden"),t.classList.add("flex"),s.OneoraNav&&s.OneoraNav.push("modal:oneoraSmartHubModal",b,{kind:"modal",elementId:"oneoraSmartHubModal"})}function b(){s.OneoraNav&&s.OneoraNav.remove("modal:oneoraSmartHubModal");const e=document.getElementById("oneoraSmartHubModal");e&&(e.classList.add("hidden"),e.classList.remove("flex"))}function h(){var e,a;const i=document.getElementById("homeSmartHubContainer");if(!i)return;const d=D();i.innerHTML=`
      <div class="bg-white dark:bg-[#151B2F] rounded-[22px] border border-[#E8EAF2] dark:border-[#232C4A] p-4 sm:p-5 space-y-3.5 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-sm font-bold text-[#171B2C] dark:text-[#F5F6FC]">ONEORA Smart Hub</h2>
            <p class="text-[11px] text-[#777F91] dark:text-[#A5ADC2]">Connected actions across Documents, Planner, Money &amp; AI \xB7 Nothing changes without your tap</p>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" id="smartHubBillBtn" class="px-3 py-1.5 rounded-xl bg-[#F6F7FB] dark:bg-[#1D2540] border border-[#E8EAF2] dark:border-[#232C4A] hover:border-[#7457E8] text-[11px] font-semibold text-[#171B2C] dark:text-[#F5F6FC] min-h-[36px] transition">Bill \u2192 Expense</button>
            <button type="button" id="smartHubTripBtn" class="px-3 py-1.5 rounded-xl bg-[#F6F7FB] dark:bg-[#1D2540] border border-[#E8EAF2] dark:border-[#232C4A] hover:border-[#7457E8] text-[11px] font-semibold text-[#171B2C] dark:text-[#F5F6FC] min-h-[36px] transition">Trip \u2192 Checklist</button>
          </div>
        </div>

        ${d.length?`
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            ${d.map((r,o)=>`
              <div class="p-3.5 rounded-2xl bg-[#F6F7FB] dark:bg-[#0C1020] border border-[#E8EAF2] dark:border-[#232C4A] flex flex-col justify-between gap-2.5">
                <div>
                  <p class="text-[10px] font-bold uppercase tracking-wider text-[#7457E8] dark:text-[#9FAFFF]">${g(r.module)}</p>
                  <p class="text-xs font-bold text-[#171B2C] dark:text-[#F5F6FC] mt-0.5">${g(r.title)}</p>
                  <p class="text-[11px] text-[#777F91] dark:text-[#A5ADC2] mt-0.5">${g(r.desc)}</p>
                </div>
                <div class="flex items-center gap-2">
                  <button type="button" data-sh-confirm="${o}" class="px-3 py-1.5 rounded-lg bg-[#7457E8] hover:bg-[#5E42D4] text-white text-[11px] font-semibold min-h-[34px] transition">${g(r.cta)}</button>
                  <button type="button" data-sh-dismiss="${g(r.id)}" class="px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-[#777F91] hover:text-[#171B2C] dark:hover:text-white min-h-[34px]">Dismiss</button>
                </div>
              </div>
            `).join("")}
          </div>
        `:""}
      </div>
    `,(e=i.querySelector("#smartHubBillBtn"))==null||e.addEventListener("click",()=>v("bill_expense")),(a=i.querySelector("#smartHubTripBtn"))==null||a.addEventListener("click",()=>v("travel_plan")),i.querySelectorAll("[data-sh-confirm]").forEach(r=>{r.addEventListener("click",()=>{const o=Number(r.getAttribute("data-sh-confirm"));d[o]&&typeof d[o].onConfirm=="function"&&d[o].onConfirm()})}),i.querySelectorAll("[data-sh-dismiss]").forEach(r=>{r.addEventListener("click",()=>{f(r.getAttribute("data-sh-dismiss"))})})}document.addEventListener("DOMContentLoaded",()=>{h(),document.addEventListener("oneora:plannerchange",h),document.addEventListener("oneora:moneychange",h)}),s.OneoraSmartHub={refresh:h,openBillToExpense:()=>v("bill_expense"),openTravelPlanner:()=>v("travel_plan")}})(window);
