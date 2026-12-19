var __defProp=Object.defineProperty,__defProps=Object.defineProperties,__getOwnPropDescs=Object.getOwnPropertyDescriptors,__getOwnPropSymbols=Object.getOwnPropertySymbols,__hasOwnProp=Object.prototype.hasOwnProperty,__propIsEnum=Object.prototype.propertyIsEnumerable,__defNormalProp=(n,g,F)=>g in n?__defProp(n,g,{enumerable:!0,configurable:!0,writable:!0,value:F}):n[g]=F,__spreadValues=(n,g)=>{for(var F in g||(g={}))__hasOwnProp.call(g,F)&&__defNormalProp(n,F,g[F]);if(__getOwnPropSymbols)for(var F of __getOwnPropSymbols(g))__propIsEnum.call(g,F)&&__defNormalProp(n,F,g[F]);return n},__spreadProps=(n,g)=>__defProps(n,__getOwnPropDescs(g));(function(n){const g="oneoraPlannerItems_v1",F="oneoraWaterTracker_v1",R={"2026-01-26":"Republic Day","2026-03-04":"Holi","2026-03-20":"Eid-ul-Fitr (Tentative)","2026-04-14":"Ambedkar Jayanti / Pohela Boishakh","2026-05-01":"May Day / Buddha Purnima","2026-08-15":"Independence Day","2026-08-28":"Raksha Bandhan","2026-09-04":"Janmashtami","2026-10-02":"Gandhi Jayanti","2026-10-19":"Durga Puja \u2014 Ashtami","2026-10-20":"Dussehra / Vijayadashami","2026-11-08":"Diwali / Kali Puja","2026-11-24":"Guru Nanak Jayanti","2026-12-25":"Christmas Day","2027-01-01":"New Year Day","2027-01-26":"Republic Day","2027-03-22":"Holi","2027-04-15":"Pohela Boishakh","2027-08-15":"Independence Day","2027-10-02":"Gandhi Jayanti","2027-12-25":"Christmas Day"};let b="hub",H="month",m=x(),C=new Date().getFullYear(),B=new Date().getMonth(),J=null,U=new Set;function x(e=new Date){const a=t=>String(t).padStart(2,"0");return`${e.getFullYear()}-${a(e.getMonth()+1)}-${a(e.getDate())}`}const ae=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],ie=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];function _(e){if(!e||!/^\d{4}-\d{2}-\d{2}$/.test(e))return String(e||"");const[a,t,i]=e.split("-").map(Number),o=new Date(a,t-1,i);return isNaN(o.getTime())?String(e):`${ae[o.getDay()]}, ${o.getDate()} ${ie[o.getMonth()]} ${o.getFullYear()}`}function p(e){return String(e!=null?e:"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function E(){try{const a=JSON.parse(localStorage.getItem(g)||"[]");if(Array.isArray(a)&&a.length>0)return a}catch(a){}const e="oneoraPlannerSeeded_v1";if(!localStorage.getItem(e)){const a=Date.now(),t=[{id:"hb_water",kind:"habit",title:"Drink 8 Glasses of Water",category:"Health",dateKey:x(),status:"active",streak:1,completedDates:[],updatedAtMs:a},{id:"hb_walk",kind:"habit",title:"30 Min Morning Walk / Exercise",category:"Fitness",dateKey:x(),status:"active",streak:0,completedDates:[],updatedAtMs:a},{id:"hb_read",kind:"habit",title:"Read 15 Pages Daily",category:"Growth",dateKey:x(),status:"active",streak:0,completedDates:[],updatedAtMs:a}];return localStorage.setItem(e,"1"),q(t),t}return[]}function q(e){try{localStorage.setItem(g,JSON.stringify(e))}catch(a){}document.dispatchEvent(new CustomEvent("oneora:plannerchange"))}function L(){try{const e=JSON.parse(localStorage.getItem(F)||"{}")||{},a=x();return{count:Number(e[a]||0),goal:8,map:e}}catch(e){return{count:0,goal:8,map:{}}}}function Z(e){const a=L(),t=Math.max(0,Math.min(20,e));a.map[x()]=t;try{localStorage.setItem(F,JSON.stringify(a.map))}catch(i){}f()}function re(e){return`${e}_${Date.now()}_${Math.random().toString(36).slice(2,7)}`}function D(e,a,t="success"){n.utils&&typeof n.utils.showToast=="function"&&n.utils.showToast(e,a,t)}function T(e,a){const t=String(e||x()).trim(),i=String(a||"09:00").trim(),o=t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/),s=i.match(/^(\d{1,2}):(\d{1,2})/);if(o){const y=new Date(Number(o[1]),Number(o[2])-1,Number(o[3]),s?Number(s[1]):9,s?Number(s[2]):0,0,0);if(!isNaN(y.getTime()))return y.getTime()}const d=new Date(`${t}T${i}:00`);return isNaN(d.getTime())?Date.now()+6e4:d.getTime()}function se(){if(!(n.AndroidBridge&&typeof n.AndroidBridge.scheduleReminder=="function"))return;const e=Date.now();E().forEach(a=>{if(a.kind!=="reminder"||a.status!=="active")return;T(a.dateKey,a.timeStr)>e&&j(a)})}function j(e){if(e.kind!=="reminder"||e.status!=="active")return;const a=T(e.dateKey,e.timeStr);if(n.AndroidBridge&&typeof n.AndroidBridge.scheduleReminder=="function")try{n.AndroidBridge.scheduleReminder(String(e.id),String(e.title||"ONEORA Reminder"),String(e.body||"Scheduled reminder from ONEORA"),Number(a),String(e.repeat||"none"),"")}catch(t){console.warn("Android scheduleReminder failed:",t)}}function X(e){if(n.AndroidBridge&&typeof n.AndroidBridge.cancelReminder=="function")try{n.AndroidBridge.cancelReminder(String(e))}catch(a){}}function oe(){J&&clearInterval(J),J=setInterval(()=>{const e=Date.now(),a=E();let t=!1;a.forEach(i=>{if(i.kind!=="reminder"||i.status!=="active")return;const o=T(i.dateKey,i.timeStr),s=`${i.id}:${i.dateKey}:${i.timeStr}`;if(o<=e&&e-o<12e4&&!U.has(s)){if(U.add(s),D(`Reminder: ${i.title}`,i.body||`${i.dateKey} ${i.timeStr||""}`,"info"),"Notification"in n&&Notification.permission==="granted")try{new Notification(`ONEORA Reminder: ${i.title}`,{body:i.body||`Scheduled for ${i.timeStr||"now"}`,icon:"./pwa-192x192.png"})}catch(d){}if(i.repeat&&i.repeat!=="none"){const d=new Date(o);i.repeat==="daily"?d.setDate(d.getDate()+1):i.repeat==="weekly"?d.setDate(d.getDate()+7):i.repeat==="monthly"?d.setMonth(d.getMonth()+1):i.repeat==="yearly"&&d.setFullYear(d.getFullYear()+1),i.dateKey=x(d),i.updatedAtMs=Date.now(),t=!0,j(i)}}}),t&&q(a)},25e3)}function K(e){const a=E(),t={id:re(e.kind?e.kind.slice(0,2):"pl"),kind:e.kind||"task",title:String(e.title||"").trim().slice(0,200),body:String(e.body||"").trim().slice(0,4e3),dateKey:e.dateKey||m||x(),timeStr:String(e.timeStr||"").slice(0,16),repeat:e.repeat||"none",category:String(e.category||"General").slice(0,40),status:e.status||"active",pinned:!!e.pinned,streak:Number(e.streak||0),checklist:Array.isArray(e.checklist)?e.checklist.slice(0,30):[],completedDates:Array.isArray(e.completedDates)?e.completedDates.slice(-90):[],updatedAtMs:Date.now()};return t.title?(a.unshift(t),q(a),t.kind==="reminder"&&(j(t),n.OneoraNotes&&typeof n.OneoraNotes.maybeAskNotificationPermissionOnFirstReminder=="function"&&n.OneoraNotes.maybeAskNotificationPermissionOnFirstReminder()),n.OneoraNotes&&(typeof n.OneoraNotes.renderHomeTodayChips=="function"&&n.OneoraNotes.renderHomeTodayChips(),typeof n.OneoraNotes.syncDailyDigestAlarm=="function"&&n.OneoraNotes.syncDailyDigestAlarm()),t):null}function W(e,a){const t=E(),i=t.findIndex(o=>o.id===e);i<0||(t[i]=__spreadProps(__spreadValues(__spreadValues({},t[i]),a(t[i])),{updatedAtMs:Date.now()}),q(t),t[i].kind==="reminder"&&(t[i].status==="active"?j(t[i]):X(e)),n.OneoraNotes&&(typeof n.OneoraNotes.renderHomeTodayChips=="function"&&n.OneoraNotes.renderHomeTodayChips(),typeof n.OneoraNotes.syncDailyDigestAlarm=="function"&&n.OneoraNotes.syncDailyDigestAlarm()))}function de(e){const a=E().filter(t=>t.id!==e);X(e),q(a),n.OneoraNotes&&(typeof n.OneoraNotes.renderHomeTodayChips=="function"&&n.OneoraNotes.renderHomeTodayChips(),typeof n.OneoraNotes.syncDailyDigestAlarm=="function"&&n.OneoraNotes.syncDailyDigestAlarm())}const G=[{id:"calendar",title:"Calendar",desc:"Month, week & holiday view",bg:"linear-gradient(135deg,#D97706,#F59E0B)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>'},{id:"notes",title:"Date Notes",desc:"Pin notes & voice memos by date",bg:"linear-gradient(135deg,#7C3AED,#A855F7)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8"/></svg>'},{id:"reminders",title:"Reminders",desc:"Offline AlarmClock & repeat alerts",bg:"linear-gradient(135deg,#E11D48,#F43F5E)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>'},{id:"tasks",title:"Tasks & Lists",desc:"Daily to-dos & checklists",bg:"linear-gradient(135deg,#0284C7,#06B6D4)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>'},{id:"habits",title:"Habits & Streaks",desc:"Track daily streaks & hydration",bg:"linear-gradient(135deg,#059669,#10B981)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>'}];function f(e){const a=document.getElementById("oneoraPlannerRoot");if(!a)return;e&&["hub","calendar","notes","reminders","tasks","habits"].includes(e)?b=e:(e===""||e===null)&&(b="hub");const t=E();if(b==="hub"){a.innerHTML=`
        <div class="space-y-4 pb-6" data-pastel-cat="lifemoney">
          <header>
            <h2 class="text-[28px] sm:text-[32px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF] tracking-tight leading-tight">Life Planner</h2>
            <p class="text-[13px] font-semibold text-[#5C506B] dark:text-[#C5B9DA] mt-1">Calendar, date notes, reminders, tasks &amp; daily habits.</p>
          </header>
          <div class="oneora-tile-hub-grid is-wide-desktop">
            ${G.map(o=>`
              <button type="button" data-planner-tile="${o.id}" class="oneora-tile-hub-card">
                <div class="oneora-tile-hub-icon" style="background:${o.bg}">${o.icon}</div>
                <div class="oneora-tile-hub-title">${p(o.title)}</div>
                <div class="oneora-tile-hub-desc">${p(o.desc)}</div>
              </button>
            `).join("")}
          </div>
        </div>
      `,ee(a);return}const i=G.find(o=>o.id===b)||G[0];a.innerHTML=`
      <div class="space-y-4 pb-6" data-pastel-cat="lifemoney">
        <div class="oneora-subscreen-bar">
          <button type="button" id="plannerBackHubBtn" class="oneora-subscreen-back">\u2190 Life Planner</button>
          <span class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">${p(i.title)}</span>
        </div>
        <div id="oneoraPlannerBody">
          ${le(t)}
        </div>
      </div>
    `,ee(a),ye(a)}function le(e){return b==="calendar"?pe(e):b==="notes"?ue(e):b==="reminders"?fe(e):b==="tasks"?xe(e):b==="habits"?me(e):""}function ee(e){e.querySelectorAll("[data-planner-tile]").forEach(t=>{t.addEventListener("click",()=>{b=t.getAttribute("data-planner-tile")||"calendar",f()})});const a=e.querySelector("#plannerBackHubBtn");a&&a.addEventListener("click",()=>{b="hub",f()})}function ce(e){const a={};e.forEach(i=>{!i.dateKey||i.status==="archived"||(a[i.dateKey]||(a[i.dateKey]=[]),a[i.dateKey].push(i))});const t=n.OneoraNotes&&typeof n.OneoraNotes.getNotes=="function"?n.OneoraNotes.getNotes():[];return{byDate:a,quickNotes:t}}function z(e,a,t){const i=(e[t]||[]).slice();return a.length&&n.OneoraNotes&&typeof n.OneoraNotes.doesNoteMatchDate=="function"&&a.forEach(o=>{n.OneoraNotes.doesNoteMatchDate(o,t)&&i.push({id:o.id,_isQuickNote:!0,kind:o.remindMe?"reminder":"note",title:o.title||"Note",body:n.OneoraNotes.getFirstLineForNotification?n.OneoraNotes.getFirstLineForNotification(o):o.body||"",timeStr:o.remindMe&&o.remindTime||"",status:"active",tags:o.tags||[]})}),i}function pe(e){const a=["January","February","March","April","May","June","July","August","September","October","November","December"],t=new Date(C,B,1).getDay(),i=new Date(C,B+1,0).getDate(),o=x(),{byDate:s,quickNotes:d}=ce(e),y=c=>String(c).padStart(2,"0");let A="";if(H==="month"){const c=[];for(let v=0;v<t;v++)c.push('<div class="h-12 sm:h-14"></div>');for(let v=1;v<=i;v++){const w=`${C}-${y(B+1)}-${y(v)}`,O=z(s,d,w),S=R[w],N=w===o,P=w===m;c.push(`
          <button type="button" data-cal-date="${w}" class="relative h-12 sm:h-14 rounded-2xl border text-left p-1.5 flex flex-col justify-between transition ${P?"bg-[#5B3FD0] text-white border-[#5B3FD0] shadow-sm":N?"bg-[#E4D9FF] dark:bg-[#2D2347] border-[#5B3FD0]/45 text-[#3E26A0] dark:text-[#E4D9FF]":"bg-[#FFF7EE] dark:bg-[#17131F] border-[#2B2236]/8 dark:border-[#F5EEFF]/10 text-[#2B2236] dark:text-[#F5EEFF] hover:border-[#5B3FD0]/50"}">
            <span class="text-xs font-extrabold tabular-nums">${v}</span>
            <div class="flex items-center gap-0.5 flex-wrap">
              ${S?'<span class="w-1.5 h-1.5 rounded-full bg-orange-500" title="Holiday"></span>':""}
              ${O.slice(0,3).map(r=>`<span class="w-1.5 h-1.5 rounded-full ${r._isQuickNote?"bg-amber-400":r.kind==="reminder"?"bg-rose-500":r.kind==="note"?"bg-amber-400":"bg-emerald-500"}"></span>`).join("")}
            </div>
          </button>
        `)}A=`
        <div class="grid grid-cols-7 gap-1 text-center text-[11px] font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1.5">
          <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
        </div>
        <div class="grid grid-cols-7 gap-1.5">${c.join("")}</div>
      `}else if(H==="week"){const c=new Date(`${m}T00:00:00`),v=new Date(c);v.setDate(c.getDate()-c.getDay());const w=[];for(let O=0;O<7;O++){const S=new Date(v);S.setDate(v.getDate()+O);const N=x(S),P=z(s,d,N),r=R[N],l=N===m;w.push(`
          <button type="button" data-cal-date="${N}" class="p-3 rounded-2xl border text-left transition ${l?"bg-[#5B3FD0] text-white border-[#5B3FD0]":"bg-[#FFF7EE] dark:bg-[#17131F] border-[#2B2236]/8 dark:border-[#F5EEFF]/10 text-[#2B2236] dark:text-[#F5EEFF]"}">
            <div class="text-[11px] font-bold opacity-80">${S.toLocaleDateString("en-IN",{weekday:"short"})}</div>
            <div class="text-lg font-extrabold tabular-nums">${S.getDate()}</div>
            <div class="text-[10px] mt-1 truncate ${l?"text-white/90":"text-[#5B3FD0] dark:text-[#CBBBFF]"}">${r?p(r):`${P.length} items`}</div>
          </button>
        `)}A=`<div class="grid grid-cols-2 sm:grid-cols-7 gap-2">${w.join("")}</div>`}else A=`
        <div class="pastel-inset-tile p-4 flex items-center justify-between gap-2">
          <div>
            <p class="text-xs font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF]">Daily Focus View</p>
            <h4 class="text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">${p(_(m))}</h4>
            ${R[m]?`<p class="text-xs font-bold text-[#8A4600] dark:text-[#FCD34D] mt-0.5">Holiday: ${p(R[m])}</p>`:""}
          </div>
          <input type="date" id="calDayPickerInput" value="${p(m)}" class="pastel-pill-input text-xs font-bold min-w-[155px]" />
        </div>
      `;const $=z(s,d,m),I=R[m];return`
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-7 pastel-stage3-card p-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <button type="button" id="calPrevMonthBtn" class="w-11 h-11 rounded-full bg-[#FFF7EE] dark:bg-[#17131F] text-[#2B2236] dark:text-[#F5EEFF] font-extrabold hover:bg-[#E4D9FF]">\u2039</button>
              <h3 class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF] min-w-[140px] text-center">${a[B]} ${C}</h3>
              <button type="button" id="calNextMonthBtn" class="w-11 h-11 rounded-full bg-[#FFF7EE] dark:bg-[#17131F] text-[#2B2236] dark:text-[#F5EEFF] font-extrabold hover:bg-[#E4D9FF]">\u203A</button>
              <button type="button" id="calTodayBtn" class="px-4 h-11 rounded-full bg-[#E4D9FF] dark:bg-[#2D2347] text-[#3E26A0] dark:text-[#E4D9FF] text-xs font-extrabold">Today</button>
            </div>
            <div class="flex items-center gap-1 bg-[#FFF7EE] dark:bg-[#17131F] p-1 rounded-full border border-[#2B2236]/8 dark:border-[#F5EEFF]/10">
              ${["month","week","day"].map(c=>`
                <button type="button" data-cal-mode="${c}" class="px-3.5 py-2 rounded-full text-xs font-extrabold capitalize min-h-[38px] transition ${H===c?"bg-[#5B3FD0] text-white shadow-sm":"text-[#5C506B] dark:text-[#C5B9DA]"}">${c}</button>
              `).join("")}
            </div>
          </div>

          ${A}

          <div class="flex flex-wrap items-center gap-4 pt-2 border-t border-[#2B2236]/8 dark:border-[#F5EEFF]/10 text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">
            <span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-orange-500"></span>Indian Holiday</span>
            <span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>Event / Birthday</span>
            <span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span>Note</span>
            <span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-rose-500"></span>Reminder</span>
          </div>
        </div>

        <!-- Selected Date Agenda & Quick Add -->
        <div class="lg:col-span-5 pastel-stage3-card p-5 space-y-4">
          <div class="flex items-center justify-between gap-2">
            <div>
              <p class="text-[11px] font-extrabold uppercase tracking-wider text-[#5B3FD0] dark:text-[#CBBBFF]">Selected Date</p>
              <h3 class="text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF] tabular-nums">${p(_(m))}</h3>
            </div>
            ${I?`<span class="text-[11px] font-extrabold px-3 py-1 rounded-full bg-[#FFF1A8] dark:bg-[#3A3219] text-[#6B5000] dark:text-[#FDE68A]">${p(I)}</span>`:""}
          </div>

          <!-- Quick Add Event/Note/Reminder for Selected Date -->
          <form id="calQuickAddForm" class="pastel-inset-tile space-y-2.5 p-3.5">
            <div class="grid grid-cols-2 gap-2">
              <select id="calAddKind" class="pastel-pill-input !bg-white dark:!bg-[#221C2E] text-xs font-bold">
                <option value="" disabled>Select entry type...</option>
                <option value="event" selected>Event / Birthday</option>
                <option value="note">Date Note</option>
                <option value="reminder">Reminder</option>
                <option value="task">Task</option>
              </select>
              <input type="time" id="calAddTime" value="09:00" class="pastel-pill-input !bg-white dark:!bg-[#221C2E] text-xs font-bold" />
            </div>
            <input type="text" id="calAddTitle" required maxlength="180" placeholder="Title (e.g. Mom's Birthday, Pay Bill)..." class="pastel-pill-input !bg-white dark:!bg-[#221C2E] w-full text-xs" />
            <textarea id="calAddBody" rows="2" maxlength="1000" placeholder="Optional details or notes..." class="pastel-pill-input !bg-white dark:!bg-[#221C2E] w-full text-xs"></textarea>
            <button type="submit" class="w-full py-2.5 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[44px] shadow-sm transition">+ Save to ${p(_(m))}</button>
          </form>

          <!-- Agenda Items for Selected Date -->
          <div class="space-y-2 max-h-72 overflow-y-auto">
            ${$.length?$.map(c=>`
              <div class="pastel-inset-tile p-3.5 flex items-start justify-between gap-2">
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#5B3FD0] dark:text-[#CBBBFF]">
                    <span>${p(c._isQuickNote?"Note":c.kind)}</span>
                    ${c.timeStr?`<span>\xB7 ${p(c.timeStr)}</span>`:""}
                  </div>
                  <p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] mt-0.5 ${c.status==="completed"?"line-through opacity-60":""}">${p(c.title)}</p>
                  ${c.body?`<p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA] mt-0.5 whitespace-pre-wrap line-clamp-2">${p(c.body)}</p>`:""}
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  ${c._isQuickNote?`<button type="button" data-cal-open-note="${p(c.id)}" class="px-3 py-1.5 rounded-full bg-[#E4D9FF] dark:bg-[#2F244D] text-[#3E26A0] dark:text-[#E4D9FF] text-xs font-extrabold min-h-[40px]">Open Note</button>`:`<button type="button" data-pl-toggle="${c.id}" class="px-3 py-1.5 rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] text-xs font-extrabold min-h-[40px]">${c.status==="completed"?"Undo":"Done"}</button>
                       <button type="button" data-pl-del="${c.id}" class="w-10 h-10 rounded-full bg-[#FFD6D6]/70 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold">\u2715</button>`}
                </div>
              </div>
            `).join(""):'<div class="pastel-empty-state !py-6"><p class="text-xs font-bold text-[#5C506B] dark:text-[#C5B9DA]">No events or notes scheduled for this date yet.</p></div>'}
          </div>
        </div>
      </div>
    `}function ue(e){const a=e.filter(t=>(t.kind==="note"||t.kind==="voice_note")&&t.status!=="archived").sort((t,i)=>+!!i.pinned-+!!t.pinned||(i.updatedAtMs||0)-(t.updatedAtMs||0));return`
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form id="oneoraNoteForm" class="lg:col-span-5 pastel-stage3-card p-5 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">New Date-Wise Note</h3>
            <button type="button" id="oneoraVoiceNoteBtn" class="px-3.5 py-2 rounded-full bg-[#E4D9FF] dark:bg-[#2D2347] text-[#3E26A0] dark:text-[#E4D9FF] text-xs font-extrabold min-h-[44px]">Voice Dictate</button>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <input type="date" id="noteDateInput" value="${p(m)}" class="pastel-pill-input text-xs font-bold" />
            <input type="text" id="noteCatInput" placeholder="Tag (Work, Study, Home)" class="pastel-pill-input text-xs" />
          </div>
          <input type="text" id="noteTitleInput" required maxlength="180" placeholder="Note Title..." class="pastel-pill-input w-full text-sm font-bold" />
          <textarea id="noteBodyInput" rows="4" maxlength="3800" placeholder="Write description, meeting notes, or checklist items..." class="pastel-pill-input w-full text-xs"></textarea>
          <label class="flex items-center gap-2 text-xs font-bold text-[#5C506B] dark:text-[#C5B9DA] min-h-[36px]">
            <input type="checkbox" id="notePinCheck" class="rounded accent-[#5B3FD0]" /> Pin this note to top
          </label>
          <button type="submit" class="w-full py-3 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[48px] shadow-sm transition">Save Note Offline</button>
        </form>

        <div class="lg:col-span-7 space-y-3">
          ${a.length?a.map(t=>`
            <div class="pastel-stage3-card ${t.pinned?"!border-[#D97706]":""} p-4 sm:p-5 space-y-2">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="flex items-center gap-2 text-[11px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">
                    <span class="tabular-nums">${p(t.dateKey||"No date")}</span>
                    ${t.category?`<span>\xB7 ${p(t.category)}</span>`:""}
                    ${t.pinned?'<span class="text-[#8A4600] dark:text-[#FCD34D]">\xB7 Pinned</span>':""}
                  </div>
                  <h4 class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] mt-0.5">${p(t.title)}</h4>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button type="button" data-pl-pin="${t.id}" class="px-3 py-1.5 rounded-full bg-[#FFF1A8] dark:bg-[#3A3219] text-[#6B5000] dark:text-[#FDE68A] text-xs font-extrabold min-h-[40px]">${t.pinned?"Unpin":"Pin"}</button>
                  <button type="button" data-pl-del="${t.id}" class="px-3 py-1.5 rounded-full bg-[#FFD6D6]/70 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold min-h-[40px]">Delete</button>
                </div>
              </div>
              ${t.body?`<p class="text-xs text-[#5C506B] dark:text-[#C5B9DA] whitespace-pre-wrap leading-relaxed">${p(t.body)}</p>`:""}
            </div>
          `).join(""):'<div class="pastel-empty-state"><p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">No saved notes yet</p><p class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">Add your first date-wise or voice note on the left.</p></div>'}
        </div>
      </div>
    `}function fe(e){const a=e.filter(s=>s.kind==="reminder"&&s.status!=="archived").sort((s,d)=>T(s.dateKey,s.timeStr)-T(d.dateKey,d.timeStr)),t=!!(n.AndroidBridge&&typeof n.AndroidBridge.scheduleReminder=="function"),i="Notification"in n||t,o=n.OneoraNotes&&typeof n.OneoraNotes.renderStatusBannerHtml=="function"?n.OneoraNotes.renderStatusBannerHtml():"";return`
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form id="oneoraReminderForm" class="lg:col-span-5 pastel-stage3-card p-5 space-y-3">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h3 class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Set Reliable Reminder</h3>
              <p class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA] mt-0.5">${t?"Backed by exact Android AlarmClock & reboot persistence.":i?"Uses Browser Notification Alerts while ONEORA is open.":"In-app visual reminder alert."}</p>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button type="button" id="remTestNotifBtn" class="px-3 py-1.5 rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] text-[11px] font-extrabold min-h-[36px] hover:opacity-90 transition">Test Alert</button>
              ${t&&typeof n.AndroidBridge.sendDelayedTestAlarm=="function"?'<button type="button" id="remTest10sBtn" class="px-3 py-1.5 rounded-full bg-[#E4D9FF] dark:bg-[#2D2347] text-[#3E26A0] dark:text-[#E4D9FF] text-[11px] font-extrabold min-h-[36px] hover:opacity-90 transition">10s Test</button>':""}
            </div>
          </div>
          ${o}
          <div class="flex flex-wrap gap-1.5">
            ${["Medicine","Bill Payment","Birthday","Document Renewal","Meeting"].map(s=>`
              <button type="button" data-rem-preset="${s}" class="px-3 py-1.5 rounded-full bg-[#E4D9FF] dark:bg-[#2D2347] text-[#3E26A0] dark:text-[#E4D9FF] text-xs font-extrabold hover:bg-[#5B3FD0] hover:text-white min-h-[38px] transition">${s}</button>
            `).join("")}
          </div>
          <input type="text" id="remTitleInput" required maxlength="180" placeholder="Remind me to..." class="pastel-pill-input w-full text-sm font-bold" />
          <div class="grid grid-cols-2 gap-2">
            <input type="date" id="remDateInput" value="${p(x())}" class="pastel-pill-input text-xs font-bold" />
            <input type="time" id="remTimeInput" value="09:00" class="pastel-pill-input text-xs font-bold" />
          </div>
          <select id="remRepeatInput" class="pastel-pill-input w-full text-xs font-bold">
            <option value="" disabled>Repeat schedule...</option>
            <option value="none" selected>One-Time Reminder</option>
            <option value="daily">Repeat Daily</option>
            <option value="weekly">Repeat Weekly</option>
            <option value="monthly">Repeat Monthly</option>
            <option value="yearly">Repeat Yearly</option>
          </select>
          <input type="text" id="remBodyInput" maxlength="400" placeholder="Optional note or dosage / bill account info..." class="pastel-pill-input w-full text-xs" />
          <button type="submit" class="w-full py-3 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[48px] shadow-sm transition">Schedule Reminder</button>
        </form>

        <div class="lg:col-span-7 space-y-2.5">
          ${a.length?a.map(s=>`
            <div class="pastel-stage3-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="flex items-center gap-2 text-[11px] font-extrabold text-[#8E1B3B] dark:text-[#FDA4AF] tabular-nums">
                  <span>${p(s.dateKey)} \xB7 ${p(s.timeStr||"09:00")}</span>
                  ${s.repeat&&s.repeat!=="none"?`<span class="text-[#5B3FD0] dark:text-[#CBBBFF] uppercase">\xB7 ${p(s.repeat)}</span>`:""}
                  ${s.status==="completed"?'<span class="text-[#115E42] dark:text-[#6EE7B7]">\xB7 Completed</span>':""}
                </div>
                <h4 class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] mt-0.5 ${s.status==="completed"?"line-through opacity-60":""}">${p(s.title)}</h4>
                ${s.body?`<p class="text-xs text-[#5C506B] dark:text-[#C5B9DA] mt-0.5">${p(s.body)}</p>`:""}
              </div>
              <div class="flex flex-wrap items-center gap-1.5 shrink-0">
                <button type="button" data-rem-snooze="${s.id}" class="px-3 py-1.5 rounded-full bg-[#FFF1A8] dark:bg-[#3A3219] text-[#6B5000] dark:text-[#FDE68A] text-xs font-extrabold min-h-[44px]">+15m</button>
                <button type="button" data-pl-toggle="${s.id}" class="px-3 py-1.5 rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] text-xs font-extrabold min-h-[44px]">${s.status==="completed"?"Reopen":"Done"}</button>
                <button type="button" data-pl-del="${s.id}" class="px-3 py-1.5 rounded-full bg-[#FFD6D6]/70 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold min-h-[44px]">Delete</button>
              </div>
            </div>
          `).join(""):'<div class="pastel-empty-state"><p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">No reminders scheduled yet</p><p class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">Pick a quick preset on the left for medicines, bills, or renewals.</p></div>'}
        </div>
      </div>
    `}function xe(e){const a=e.filter(t=>t.kind==="task"&&t.status!=="archived");return`
      <div class="pastel-stage3-card p-5 space-y-4">
        <form id="oneoraTaskForm" class="flex flex-col sm:flex-row gap-2">
          <input type="text" id="taskTitleInput" required maxlength="180" placeholder="Add a to-do or shopping item..." class="pastel-pill-input !rounded-full flex-1 text-sm" />
          <select id="taskCatInput" class="pastel-pill-input !rounded-full text-xs font-bold">
            <option value="" disabled>Task category...</option>
            <option value="To-Do" selected>To-Do</option>
            <option value="Shopping">Shopping List</option>
            <option value="Work">Work</option>
            <option value="Personal">Personal</option>
          </select>
          <button type="submit" class="px-5 py-2.5 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[44px] whitespace-nowrap shadow-sm">+ Add Task</button>
        </form>

        <div class="space-y-2.5">
          ${a.length?a.map(t=>`
            <div class="pastel-inset-tile flex items-center justify-between gap-3 p-3.5">
              <button type="button" data-pl-toggle="${t.id}" class="flex items-center gap-3 flex-1 min-w-0 text-left min-h-[44px]">
                <span class="w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 text-xs font-extrabold ${t.status==="completed"?"bg-[#15803D] border-[#15803D] text-white":"border-[#5B3FD0]/40 bg-white dark:bg-[#221C2E]"}">
                  ${t.status==="completed"?"\u2713":""}
                </span>
                <div class="min-w-0">
                  <p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate ${t.status==="completed"?"line-through opacity-55":""}">${p(t.title)}</p>
                  <p class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA]">${p(t.category||"To-Do")} \xB7 ${p(t.dateKey||"")}</p>
                </div>
              </button>
              <button type="button" data-pl-del="${t.id}" aria-label="Delete task" class="w-11 h-11 rounded-full bg-[#FFD6D6]/70 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold flex items-center justify-center">\u2715</button>
            </div>
          `).join(""):'<div class="pastel-empty-state"><p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">All clear!</p><p class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">Add to-dos or grocery items above to stay organized offline.</p></div>'}
        </div>
      </div>
    `}function me(e){const a=e.filter(s=>s.kind==="habit"&&s.status!=="archived"),t=x(),i=L(),o=Math.min(100,Math.round(i.count/i.goal*100));return`
      <div class="space-y-4">
        <!-- Quick Water Counter Card (Image Blue Pastel #D6E8FF / #1F2E44) -->
        <div class="rounded-[28px] bg-[#D6E8FF] dark:bg-[#1F2E44] border border-[#2B2236]/8 dark:border-[#F5EEFF]/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div class="space-y-1.5 flex-1">
            <p class="text-[11px] font-extrabold uppercase tracking-wider text-[#1B4A8B] dark:text-[#93C5FD]">Daily Hydration Tracker</p>
            <h3 class="text-xl font-extrabold text-[#2B2236] dark:text-[#F5EEFF] tabular-nums">${i.count} / ${i.goal} Glasses Today</h3>
            <div class="w-full max-w-sm h-2.5 rounded-full bg-white/75 dark:bg-[#17131F]/70 overflow-hidden mt-2">
              <div class="h-full bg-[#1D63D8] dark:bg-[#60A5FA] rounded-full transition-all" style="width:${o}%"></div>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button type="button" id="waterDecBtn" aria-label="Decrease water glasses" class="w-12 h-12 rounded-full bg-white/90 dark:bg-[#17131F]/80 text-[#2B2236] dark:text-[#F5EEFF] text-lg font-extrabold shadow-xs">\u2212</button>
            <button type="button" id="waterIncBtn" class="px-5 h-12 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold shadow-sm">+1 Glass</button>
          </div>
        </div>

        <!-- Custom Habits List -->
        <div class="pastel-stage3-card p-5 space-y-4">
          <form id="oneoraHabitForm" class="flex flex-col sm:flex-row gap-2">
            <input type="text" id="habitTitleInput" required maxlength="140" placeholder="Add a daily habit (e.g. Meditate 10 min, No Sugar)..." class="pastel-pill-input !rounded-full flex-1 text-sm" />
            <button type="submit" class="px-5 py-2.5 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[44px] shadow-sm">+ Add Habit</button>
          </form>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${a.map(s=>{const d=Array.isArray(s.completedDates)?s.completedDates:[],y=d.includes(t),A=t.slice(0,7),$=d.filter(v=>String(v).startsWith(A)).length,I=Math.min(100,Math.round($/30*100)),c=Number(s.streak||0);return`
                <div class="p-4 rounded-[24px] border ${y?"bg-[#CFF3E2]/70 dark:bg-[#1B362E] border-[#15803D]/35":"bg-[#FFF7EE] dark:bg-[#17131F] border-[#2B2236]/8 dark:border-[#F5EEFF]/10"} space-y-3">
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <h4 class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">${p(s.title)}</h4>
                      <p class="text-[11px] font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF] mt-0.5 tabular-nums">${c>0?`Streak: ${c} day${c===1?"":"s"}`:"Start streak today"} \xB7 ${$}d this month</p>
                    </div>
                    <button type="button" data-pl-del="${s.id}" aria-label="Delete habit" class="w-10 h-10 rounded-full bg-white/80 dark:bg-[#221C2E] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold">\u2715</button>
                  </div>
                  <div class="h-2 rounded-full bg-white dark:bg-[#221C2E] overflow-hidden">
                    <div class="h-full bg-[#15803D] rounded-full transition-all" style="width:${I}%"></div>
                  </div>
                  <button type="button" data-habit-checkin="${s.id}" class="w-full py-2.5 rounded-full text-xs font-extrabold min-h-[44px] transition ${y?"bg-[#157A54] text-white shadow-sm":"bg-white dark:bg-[#221C2E] border border-[#2B2236]/12 dark:border-[#F5EEFF]/12 text-[#2B2236] dark:text-[#F5EEFF] hover:border-[#157A54]"}">${y?"\u2713 Completed Today":"Mark Done Today"}</button>
                </div>
              `}).join("")}
          </div>
        </div>
      </div>
    `}function ye(e){e.querySelectorAll("[data-cal-mode]").forEach(r=>{r.addEventListener("click",()=>{H=r.getAttribute("data-cal-mode")||"month",f()})}),e.querySelectorAll("[data-cal-date]").forEach(r=>{r.addEventListener("click",()=>{m=r.getAttribute("data-cal-date")||x(),f()})});const a=e.querySelector("#calDayPickerInput");a&&a.addEventListener("change",r=>{r.target.value&&(m=r.target.value,f())});const t=e.querySelector("#calPrevMonthBtn");t&&t.addEventListener("click",()=>{B-=1,B<0&&(B=11,C-=1),f()});const i=e.querySelector("#calNextMonthBtn");i&&i.addEventListener("click",()=>{B+=1,B>11&&(B=0,C+=1),f()});const o=e.querySelector("#calTodayBtn");o&&o.addEventListener("click",()=>{const r=new Date;C=r.getFullYear(),B=r.getMonth(),m=x(r),f()});const s=e.querySelector("#calQuickAddForm");s&&s.addEventListener("submit",r=>{r.preventDefault();const l=e.querySelector("#calAddKind").value,u=e.querySelector("#calAddTime").value,h=e.querySelector("#calAddTitle").value.trim(),k=e.querySelector("#calAddBody").value.trim();h&&(K({kind:l,title:h,body:k,dateKey:m,timeStr:u}),D("Saved to Planner",`${h} added for ${_(m)}.`,"success"),f())});const d=e.querySelector("#oneoraNoteForm");d&&d.addEventListener("submit",r=>{r.preventDefault();const l=e.querySelector("#noteTitleInput").value.trim(),u=e.querySelector("#noteBodyInput").value.trim(),h=e.querySelector("#noteDateInput").value||x(),k=e.querySelector("#noteCatInput").value.trim()||"Note",M=e.querySelector("#notePinCheck").checked;l&&(K({kind:"note",title:l,body:u,dateKey:h,category:k,pinned:M}),D("Note Saved",`"${l}" saved offline.`,"success"),f())});const y=e.querySelector("#oneoraVoiceNoteBtn");y&&y.addEventListener("click",()=>{const r=n.SpeechRecognition||n.webkitSpeechRecognition;if(!r){D("Voice Not Supported","Your browser does not support speech recognition.","info");return}const l=new r,u=n.OneoraI18n;l.lang=u&&u.getLocale?u.getLocale():"en-IN",y.textContent="Listening...",l.onresult=h=>{var k,M,V;const ne=((V=(M=(k=h.results)==null?void 0:k[0])==null?void 0:M[0])==null?void 0:V.transcript)||"",Y=e.querySelector("#noteBodyInput"),Q=e.querySelector("#noteTitleInput");Y&&(Y.value=(Y.value?`${Y.value}
`:"")+ne),Q&&!Q.value.trim()&&(Q.value=ne.slice(0,60))},l.onend=()=>{y.textContent="Voice Dictate"},l.onerror=()=>{y.textContent="Voice Dictate"},l.start()}),e.querySelectorAll("[data-rem-preset]").forEach(r=>{r.addEventListener("click",()=>{const l=r.getAttribute("data-rem-preset"),u=e.querySelector("#remTitleInput");u&&(u.value=`${l}: `,u.focus())})});const A=e.querySelector("#oneoraReminderForm");A&&A.addEventListener("submit",r=>{r.preventDefault();const l=e.querySelector("#remTitleInput").value.trim(),u=e.querySelector("#remDateInput").value||x(),h=e.querySelector("#remTimeInput").value||"09:00",k=e.querySelector("#remRepeatInput").value||"none",M=e.querySelector("#remBodyInput").value.trim();l&&(K({kind:"reminder",title:l,dateKey:u,timeStr:h,repeat:k,body:M}),D("Reminder Scheduled",`"${l}" set for ${u} at ${h}.`,"success"),f())});const $=e.querySelector("#oneoraTaskForm");$&&$.addEventListener("submit",r=>{r.preventDefault();const l=e.querySelector("#taskTitleInput").value.trim(),u=e.querySelector("#taskCatInput").value||"To-Do";l&&(K({kind:"task",title:l,category:u,dateKey:x()}),f())});const I=e.querySelector("#oneoraHabitForm");I&&I.addEventListener("submit",r=>{r.preventDefault();const l=e.querySelector("#habitTitleInput").value.trim();l&&(K({kind:"habit",title:l,category:"Habit",dateKey:x(),streak:0,completedDates:[]}),f())});const c=e.querySelector("#waterIncBtn"),v=e.querySelector("#waterDecBtn");c&&c.addEventListener("click",()=>Z(L().count+1)),v&&v.addEventListener("click",()=>Z(L().count-1)),e.querySelectorAll("[data-pl-toggle]").forEach(r=>{r.addEventListener("click",()=>{const l=r.getAttribute("data-pl-toggle");W(l,u=>({status:u.status==="completed"?"active":"completed"})),f()})}),e.querySelectorAll("[data-pl-pin]").forEach(r=>{r.addEventListener("click",()=>{const l=r.getAttribute("data-pl-pin");W(l,u=>({pinned:!u.pinned})),f()})}),e.querySelectorAll("[data-rem-snooze]").forEach(r=>{r.addEventListener("click",()=>{const l=r.getAttribute("data-rem-snooze"),u=new Date(Date.now()+15*6e4),h=k=>String(k).padStart(2,"0");W(l,()=>({dateKey:x(u),timeStr:`${h(u.getHours())}:${h(u.getMinutes())}`,status:"active"})),D("Snoozed 15 min","Reminder moved 15 minutes ahead.","info"),f()})}),e.querySelectorAll("[data-habit-checkin]").forEach(r=>{r.addEventListener("click",()=>{const l=r.getAttribute("data-habit-checkin"),u=x();W(l,h=>{const k=Array.isArray(h.completedDates)?[...h.completedDates]:[];return k.includes(u)?{completedDates:k.filter(V=>V!==u),streak:Math.max(0,(h.streak||1)-1)}:(k.push(u),{completedDates:k.slice(-90),streak:(h.streak||0)+1})}),f()})});const w=e.querySelector("#remTestNotifBtn");w&&w.addEventListener("click",()=>{if(n.AndroidBridge&&typeof n.AndroidBridge.sendTestNotification=="function"){try{n.AndroidBridge.sendTestNotification()}catch(r){}return}if("Notification"in n)if(Notification.permission==="granted"){try{new Notification("ONEORA Reminder Working!",{body:"Notifications are enabled for your scheduled reminders.",icon:"./pwa-192x192.png"})}catch(r){}D("Test Alert Sent","Check your notification tray.","success")}else n.OneoraPermissions&&typeof n.OneoraPermissions.request=="function"?n.OneoraPermissions.request("notifications").then(r=>{if(r&&r.granted){try{new Notification("ONEORA Reminder Working!",{body:"Notifications are now active.",icon:"./pwa-192x192.png"})}catch(l){}D("Notifications Enabled","Your reminders will alert you.","success")}else r&&r.action==="dismiss"?D("In-App Alerts Active","You can enable notifications anytime in settings.","info"):D("Notifications Blocked","Enable notification permission in browser/phone settings.","warning")}).catch(()=>{}):Notification.requestPermission().then(r=>{if(r==="granted"){try{new Notification("ONEORA Reminder Working!",{body:"Notifications are now active.",icon:"./pwa-192x192.png"})}catch(l){}D("Notifications Enabled","Your reminders will alert you.","success")}else D("Notifications Blocked","Enable notification permission in browser/phone settings.","warning")}).catch(()=>{});else D("Reminder Alert Ready","In-app reminder alerts are active.","info")});const O=e.querySelector("#remOpenNotifSettingsBtn");O&&O.addEventListener("click",()=>{if(n.AndroidBridge&&typeof n.AndroidBridge.openNotificationSettings=="function")try{n.AndroidBridge.openNotificationSettings()}catch(r){}});const S=e.querySelector("#remTest10sBtn");S&&S.addEventListener("click",()=>{if(n.AndroidBridge&&typeof n.AndroidBridge.sendDelayedTestAlarm=="function")try{n.AndroidBridge.sendDelayedTestAlarm()}catch(r){}});const N=e.querySelector("#remOpenExactAlarmBtn");N&&N.addEventListener("click",()=>{if(n.AndroidBridge&&typeof n.AndroidBridge.openExactAlarmSettings=="function")try{n.AndroidBridge.openExactAlarmSettings()}catch(r){}});const P=e.querySelector("#remOpenBatteryBtn");P&&P.addEventListener("click",()=>{if(n.AndroidBridge&&typeof n.AndroidBridge.requestIgnoreBatteryOptimizations=="function")try{n.AndroidBridge.requestIgnoreBatteryOptimizations()}catch(r){}}),e.querySelectorAll("[data-cal-open-note]").forEach(r=>{r.addEventListener("click",()=>{const l=r.getAttribute("data-cal-open-note");l&&n.OneoraNotes&&typeof n.OneoraNotes.openNote=="function"&&n.OneoraNotes.openNote(l)})}),n.OneoraNotes&&typeof n.OneoraNotes.bindStatusBannerEvents=="function"&&n.OneoraNotes.bindStatusBannerEvents(e),e.querySelectorAll("[data-pl-del]").forEach(r=>{r.addEventListener("click",()=>{de(r.getAttribute("data-pl-del")),f()})})}const te={init(){oe(),se(),f()},render:f,isSubOpen(){return b!=="hub"},backToHub(){b="hub",f()},openSubTab(e){b=e&&["calendar","notes","reminders","tasks","habits"].includes(e)?e:"hub",typeof n.openOneoraTool=="function"&&n.openOneoraTool("oneoraPlannerTab",{sub:b==="hub"?"":b}),f()},getSummary(){const e=E(),a=x(),t=e.filter(d=>(d.kind==="event"||d.kind==="task")&&d.dateKey===a&&d.status==="active"),i=e.filter(d=>d.kind==="reminder"&&d.status==="active").sort((d,y)=>T(d.dateKey,d.timeStr)-T(y.dateKey,y.timeStr)),o=e.filter(d=>d.kind==="note"&&d.status!=="archived").length,s=L();return{todayKey:a,todayHoliday:R[a]||"",todayEvents:t,upcomingReminders:i,notesCount:o,waterCount:s.count,waterGoal:s.goal,totalActiveTasks:e.filter(d=>d.kind==="task"&&d.status==="active").length}},search(e){const a=String(e||"").trim().toLowerCase();return a?E().filter(t=>t.status!=="archived"&&`${t.title} ${t.body||""} ${t.category||""} ${t.dateKey||""}`.toLowerCase().includes(a)).slice(0,5).map(t=>({id:t.id,kind:t.kind,title:t.title,subtitle:`${t.kind.toUpperCase()} \xB7 ${t.dateKey||"No date"} ${t.timeStr||""}`.trim(),action:()=>{b=t.kind==="reminder"?"reminders":t.kind==="note"?"notes":t.kind==="habit"?"habits":t.kind==="task"?"tasks":"calendar",t.dateKey&&(m=t.dateKey),typeof n.openOneoraTool=="function"&&n.openOneoraTool("oneoraPlannerTab"),f()}})):[]},exportForSync(){return E()},mergeFromSync(e){if(!Array.isArray(e)||!e.length)return;const a=E(),t=new Map(a.map(i=>[i.id,i]));e.forEach(i=>{const o=t.get(i.id);(!o||Number(i.updatedAtMs||0)>Number(o.updatedAtMs||0))&&t.set(i.id,__spreadValues(__spreadValues({},o),i))}),q(Array.from(t.values())),f()}};n.OneoraPlanner=te,document.addEventListener("DOMContentLoaded",()=>te.init())})(window);
