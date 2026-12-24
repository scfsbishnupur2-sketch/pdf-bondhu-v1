var Te=Object.defineProperty,Me=Object.defineProperties;var Oe=Object.getOwnPropertyDescriptors;var me=Object.getOwnPropertySymbols;var qe=Object.prototype.hasOwnProperty,Pe=Object.prototype.propertyIsEnumerable;var ge=(i,B,D)=>B in i?Te(i,B,{enumerable:!0,configurable:!0,writable:!0,value:D}):i[B]=D,he=(i,B)=>{for(var D in B||(B={}))qe.call(B,D)&&ge(i,D,B[D]);if(me)for(var D of me(B))Pe.call(B,D)&&ge(i,D,B[D]);return i},be=(i,B)=>Me(i,Oe(B));(function(i){"use strict";const B="oneora_notes_v2",D="oneora_daily_digest_v1",ye="oneora_reminders_v2",ke="oneoraPlannerItems_v1",ve="oneora_notif_explained_v1",M=[{key:"cream",label:"Cream",dot:"#D6C5B2",bg:"note-color-cream"},{key:"lavender",label:"Lavender",dot:"#B8A1FF",bg:"note-color-lavender"},{key:"mint",label:"Mint",dot:"#76DFB1",bg:"note-color-mint"},{key:"sky",label:"Sky",dot:"#7EC0FF",bg:"note-color-sky"},{key:"peach",label:"Peach",dot:"#FFC478",bg:"note-color-peach"},{key:"rose",label:"Rose",dot:"#FF9EB8",bg:"note-color-rose"}],Be=["Personal","Work","Bills","Medicine","Study","Ideas"],b={search:"",filter:"all",selectedTag:"",editingId:null,composerOpen:!1,draft:null,webTimer:null,firedWebKeys:new Set};function re(e){return String(e).padStart(2,"0")}function A(e=new Date){return`${e.getFullYear()}-${re(e.getMonth()+1)}-${re(e.getDate())}`}function ae(){const e=new Date;return e.setDate(e.getDate()+1),A(e)}function m(e){return String(e==null?"":e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function U(e,n){try{const t=localStorage.getItem(e);if(!t)return n;const o=JSON.parse(t);return o==null?n:o}catch(t){return n}}function J(e,n){try{localStorage.setItem(e,JSON.stringify(n))}catch(t){console.warn("Storage write failed:",e,t)}}function F(e,n,t="info"){i.utils&&typeof i.utils.showToast=="function"&&i.utils.showToast(e,n,t)}function P(e="light"){typeof i.oneoraHaptic=="function"?i.oneoraHaptic(e):typeof i.haptic=="function"&&i.haptic(e)}function we(e){return Array.isArray(e)?e.map((n,t)=>typeof n=="string"?{id:`ci_${Date.now()}_${t}`,text:n,done:!1}:{id:String(n&&n.id||`ci_${Date.now()}_${t}`),text:String(n&&n.text||""),done:!!(n&&n.done)}).filter(n=>n.text.trim().length>0):[]}function Ee(e){return Array.isArray(e)?Array.from(new Set(e.map(n=>String(n||"").trim()).filter(Boolean))).slice(0,8):typeof e=="string"?Array.from(new Set(e.split(",").map(n=>n.trim()).filter(Boolean))).slice(0,8):[]}function Y(e,n=0){const t=new Date().toISOString(),o=String(e&&(e.remindDate||e.dateKey)||"").trim(),a=String(e&&(e.dateKey||e.remindDate)||"").trim(),s=M.some(r=>r.key===(e&&e.color));return{id:String(e&&e.id||`note_${Date.now()}_${n}_${Math.random().toString(36).slice(2,6)}`),title:String(e&&e.title||""),body:String(e&&e.body||""),color:s?e.color:"cream",pinned:!!(e&&e.pinned),tags:Ee(e&&e.tags),checklistMode:!!(e&&e.checklistMode),checklist:we(e&&e.checklist),dateKey:a,remindMe:!!(e&&e.remindMe),remindDate:o||a,remindTime:String(e&&e.remindTime||"09:00").slice(0,5),repeat:["none","daily","weekly","monthly"].includes(e&&e.repeat)?e.repeat:"none",createdAt:String(e&&e.createdAt||e&&e.updatedAt||t),updatedAt:String(e&&e.updatedAt||t)}}function $(){const e=U(B,[]);if(!Array.isArray(e))return[];let n=!1;const t=e.map((o,a)=>((!o||!o.id||typeof o.color=="undefined"||!Array.isArray(o.tags))&&(n=!0),Y(o,a)));return n&&J(B,t),t}function G(e){J(B,e)}function K(){const e=U(D,null);if(!e||typeof e!="object"){const n={enabled:!0,time:"08:00",lastWebDate:""};return J(D,n),n}return{enabled:e.enabled!==!1,time:/^\d{2}:\d{2}$/.test(String(e.time||""))?String(e.time):"08:00",lastWebDate:String(e.lastWebDate||"")}}function X(e){const n=K(),t={enabled:e.enabled!==void 0?!!e.enabled:n.enabled,time:/^\d{2}:\d{2}$/.test(String(e.time||""))?String(e.time):n.time,lastWebDate:e.lastWebDate!==void 0?String(e.lastWebDate):n.lastWebDate};return J(D,t),t}function Z(e,n){const t=e&&/^\d{4}-\d{2}-\d{2}$/.test(e)?e:A(),o=n&&/^\d{2}:\d{2}$/.test(n)?n:"09:00",a=new Date(`${t}T${o}:00`);return isNaN(a.getTime())?Date.now()+6e4:a.getTime()}function se(e,n){if(!n||n==="none")return e;const t=Date.now(),o=new Date(e);let a=0;for(;o.getTime()<=t+5e3&&a<1e3;){if(n==="daily")o.setDate(o.getDate()+1);else if(n==="weekly")o.setDate(o.getDate()+7);else if(n==="monthly")o.setMonth(o.getMonth()+1);else break;a++}return o.getTime()}function H(e){if(e.checklistMode&&Array.isArray(e.checklist)&&e.checklist.length){const t=e.checklist.find(o=>!o.done&&o.text.trim())||e.checklist.find(o=>o.text.trim());if(t)return`${t.done?"\u2713":"\u2610"} ${t.text.trim()}`.slice(0,140)}const n=String(e.body||"").split(/\r?\n/).map(t=>t.trim()).filter(Boolean);return n.length?n[0].slice(0,140):e.tags&&e.tags.length?`Tags: ${e.tags.join(", ")}`.slice(0,140):"Tap to open note in ONEORA"}function Q(e,n){const t=e.remindMe&&e.remindDate||e.dateKey;if(!t)return!1;if(t===n)return!0;if(!e.remindMe||!e.repeat||e.repeat==="none"||n<t)return!1;const o=new Date(`${t}T00:00:00`),a=new Date(`${n}T00:00:00`);return isNaN(o.getTime())||isNaN(a.getTime())?!1:e.repeat==="daily"?!0:e.repeat==="weekly"?o.getDay()===a.getDay():e.repeat==="monthly"?o.getDate()===a.getDate():!1}function de(){const e=A(),n=$().filter(r=>Q(r,e)),t=U(ke,[]),o=Array.isArray(t)?t.filter(r=>r&&r.kind==="reminder"&&r.status==="active"&&r.dateKey===e):[],a=U(ye,[]),s=Array.isArray(a)?a.filter(r=>!r||r.fired?!1:r.triggerAt?A(new Date(r.triggerAt))===e:!0):[];return{tKey:e,notes:n,plannerReminders:o,quickToday:s}}function le(){const{notes:e,plannerReminders:n,quickToday:t}=de(),o=n.length+t.length,a=[...e.slice(0,3).map(l=>l.title||H(l)),...n.slice(0,2).map(l=>l.title),...t.slice(0,2).map(l=>l.title)].filter(Boolean);if(!e.length&&!o)return"No dated notes or reminders yet for today. Tap to plan your day in ONEORA.";const s=[];e.length&&s.push(`${e.length} note${e.length===1?"":"s"}`),o&&s.push(`${o} reminder${o===1?"":"s"}`);const r=a.slice(0,3).join(" \xB7 ");return`${s.join(" & ")} today${r?`: ${r}`:""}`.slice(0,180)}function _(){return!!(i.AndroidBridge&&typeof i.AndroidBridge.scheduleReminder=="function")}function W(){if(_()){const o=typeof i.AndroidBridge.areNotificationsEnabled=="function"?!!i.AndroidBridge.areNotificationsEnabled():!0,a=typeof i.AndroidBridge.isIgnoringBatteryOptimizations=="function"?!!i.AndroidBridge.isIgnoringBatteryOptimizations():!0,s=typeof i.AndroidBridge.canScheduleExactAlarms=="function"?!!i.AndroidBridge.canScheduleExactAlarms():!0;return{isNative:!0,notifBlocked:!o,batteryBlocked:!a,exactBlocked:!s,needsFix:!o||!a}}const n="Notification"in i,t=n?Notification.permission:"unsupported";return{isNative:!1,webSupported:n,webPerm:t,notifBlocked:n&&t==="denied",batteryBlocked:!1,exactBlocked:!1,needsFix:n&&t==="denied"}}function ee(e){if(!_())return;const n=`oneora_note_${e.id}`,t=e.remindDate||e.dateKey;if(!e.remindMe||!t){if(typeof i.AndroidBridge.cancelReminder=="function")try{i.AndroidBridge.cancelReminder(n)}catch(a){}return}let o=Z(t,e.remindTime||"09:00");if(e.repeat&&e.repeat!=="none")o=se(o,e.repeat);else if(o<=Date.now())return;try{i.AndroidBridge.scheduleReminder(n,String(e.title||"ONEORA Note").slice(0,120),H(e),Number(o),String(e.repeat||"none"),String(e.id))}catch(a){console.warn("Note scheduleReminder error:",a)}}function L(){if(!_())return;const e=K();if(!e.enabled){if(typeof i.AndroidBridge.cancelReminder=="function")try{i.AndroidBridge.cancelReminder("oneora_daily_digest")}catch(t){}return}let n=Z(A(),e.time);n<=Date.now()+1e4&&(n=se(n,"daily"));try{i.AndroidBridge.scheduleReminder("oneora_daily_digest","Today's notes and reminders",le(),Number(n),"daily","__digest__")}catch(t){console.warn("Digest scheduleReminder error:",t)}}function te(){_()&&($().forEach(ee),L())}function ne(e){const n=W();if(n.isNative){if(!n.notifBlocked){typeof e=="function"&&e(!0);return}ce(e);return}if("Notification"in i){if(Notification.permission==="granted"){typeof e=="function"&&e(!0);return}ce(e);return}typeof e=="function"&&e(!1)}function ce(e){if(i.OneoraPermissions&&typeof i.OneoraPermissions.request=="function"){i.OneoraPermissions.request("notifications").then(h=>{O(),w(),typeof e=="function"&&e(!!(h&&h.granted))}).catch(()=>{typeof e=="function"&&e(!1)});return}const n=document.getElementById("oneoraNotifPermModal");n&&n.remove();const t=W(),o=t.isNative,a=o&&typeof i.AndroidBridge.hasAskedNotificationPermission=="function"?!!i.AndroidBridge.hasAskedNotificationPermission():!1,s=o&&typeof i.AndroidBridge.shouldShowNotificationRationale=="function"?!!i.AndroidBridge.shouldShowNotificationRationale():!1,r=o&&a&&!s&&t.notifBlocked||!o&&t.webPerm==="denied",l=document.createElement("div");l.id="oneoraNotifPermModal",l.className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center p-0 sm:p-4",l.setAttribute("role","dialog"),l.setAttribute("aria-modal","true"),l.innerHTML=`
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
          <button type="button" data-perm-close aria-label="Close" class="w-10 h-10 rounded-full bg-[var(--oneora-bg)] font-extrabold inline-flex items-center justify-center shrink-0">\u2715</button>
        </div>

        <p class="text-xs sm:text-[13px] font-medium text-[#5C506B] dark:text-[#C5B9DA] leading-relaxed">
          ${r?"Notifications are currently turned off for ONEORA. Open Settings to allow notifications so your note reminders and daily 8:00 AM digest can alert you on time.":"ONEORA uses local offline notifications only for reminders and your daily morning digest you choose \u2014 zero tracking or marketing alerts."}
        </p>

        <div class="space-y-2 pt-1">
          ${r?"":`
            <button type="button" id="oneoraPermAllowBtn" class="w-full min-h-[48px] rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-sm font-extrabold shadow-md transition">
              Allow Notifications
            </button>
          `}
          <button type="button" id="oneoraPermSettingsBtn" class="w-full min-h-[46px] rounded-full ${r?"bg-[#5B3FD0] hover:bg-[#4A30B8] text-white shadow-md":"bg-[#E4D9FF] dark:bg-[#2F244D] text-[#3E26A0] dark:text-[#E4D9FF]"} text-xs font-extrabold transition">
            Open Settings
          </button>
          <button type="button" data-perm-close class="w-full min-h-[42px] rounded-full bg-[var(--oneora-bg)] text-[#5C506B] dark:text-[#C5B9DA] text-xs font-bold">
            Not Now
          </button>
        </div>
      </div>
    `,document.body.appendChild(l);try{localStorage.setItem(ve,"1")}catch(h){}const d=(h=!1)=>{i.OneoraNav&&i.OneoraNav.remove("modal:oneoraNotifPermModal"),l.remove(),O(),typeof e=="function"&&e(h)};i.OneoraNav&&i.OneoraNav.push("modal:oneoraNotifPermModal",()=>d(!1),{kind:"modal",elementId:"oneoraNotifPermModal"}),l.querySelectorAll("[data-perm-close]").forEach(h=>{h.addEventListener("click",()=>d(!1))});const f=l.querySelector("#oneoraPermAllowBtn");f&&f.addEventListener("click",()=>{if(o&&typeof i.AndroidBridge.requestNotificationPermission=="function"){try{i.AndroidBridge.requestNotificationPermission()}catch(h){}d(!1)}else"Notification"in i?Notification.requestPermission().then(h=>{d(h==="granted"),w()}).catch(()=>d(!1)):d(!1)});const p=l.querySelector("#oneoraPermSettingsBtn");p&&p.addEventListener("click",()=>{if(o&&typeof i.AndroidBridge.openNotificationSettings=="function")try{i.AndroidBridge.openNotificationSettings()}catch(h){}else F("Open Browser Settings","Allow notifications for ONEORA in your browser Site Settings.","info");d(!1)})}function fe(){const e=document.getElementById("oneoraRemFixModal");e&&e.remove();const n=W(),t=document.createElement("div");t.id="oneoraRemFixModal",t.className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center p-0 sm:p-4",t.setAttribute("role","dialog"),t.setAttribute("aria-modal","true"),t.innerHTML=`
      <div class="absolute inset-0 bg-[#2B2236]/55 dark:bg-black/75 backdrop-blur-xs" data-fix-close></div>
      <div class="relative z-10 w-full max-w-md bg-white dark:bg-[#221C2E] text-[#2B2236] dark:text-[#F5EEFF] rounded-t-[28px] sm:rounded-[28px] border border-[var(--oneora-border)] p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl space-y-4">
        <div class="flex items-center justify-between gap-2">
          <div>
            <p class="text-[11px] font-extrabold uppercase tracking-wider text-[#B45309] dark:text-[#FCD34D]">Reminder Health</p>
            <h3 class="text-lg font-extrabold">Fix Blocked Reminders</h3>
          </div>
          <button type="button" data-fix-close aria-label="Close" class="w-10 h-10 rounded-full bg-[var(--oneora-bg)] font-extrabold inline-flex items-center justify-center">\u2715</button>
        </div>

        <div class="space-y-2.5">
          <div class="pastel-inset-tile p-3.5 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-xs font-extrabold">${n.notifBlocked?"Notifications are OFF":"Notifications enabled"}</p>
              <p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA]">Required on Android 13+ &amp; browsers to show note alerts.</p>
            </div>
            ${n.notifBlocked?'<button type="button" id="fixNotifBtn" class="px-3.5 py-2 rounded-full bg-[#5B3FD0] text-white text-xs font-extrabold shrink-0 min-h-[40px]">Enable</button>':'<span class="text-xs font-extrabold text-[#13734C] dark:text-[#5EEAD4] shrink-0">\u2713 OK</span>'}
          </div>

          ${n.isNative?`
            <div class="pastel-inset-tile p-3.5 flex items-center justify-between gap-3">
              <div class="min-w-0">
                <p class="text-xs font-extrabold">${n.batteryBlocked?"Battery restriction active":"Battery unrestricted"}</p>
                <p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA]">Set Battery to Unrestricted in App Info so alarms ring reliably.</p>
              </div>
              ${n.batteryBlocked?'<button type="button" id="fixBatteryBtn" class="px-3.5 py-2 rounded-full bg-[#0284C7] text-white text-xs font-extrabold shrink-0 min-h-[40px]">Open Settings</button>':'<span class="text-xs font-extrabold text-[#13734C] dark:text-[#5EEAD4] shrink-0">\u2713 OK</span>'}
            </div>

            <div class="pastel-inset-tile p-3.5 flex items-center justify-between gap-3">
              <div class="min-w-0">
                <p class="text-xs font-extrabold">${n.exactBlocked?"Exact alarms disabled (inexact active)":"Exact alarms allowed"}</p>
                <p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA]">Optional: allow exact timing for minute-accurate alarms.</p>
              </div>
              ${n.exactBlocked?'<button type="button" id="fixExactBtn" class="px-3.5 py-2 rounded-full bg-[#D97706] text-white text-xs font-extrabold shrink-0 min-h-[40px]">Allow</button>':'<span class="text-xs font-extrabold text-[#13734C] dark:text-[#5EEAD4] shrink-0">\u2713 OK</span>'}
            </div>
          `:""}
        </div>

        <div class="flex items-center gap-2 pt-1">
          ${n.isNative?'<button type="button" id="fixTestNotifBtn" class="flex-1 min-h-[44px] rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] text-xs font-extrabold">Test Notification</button>':""}
          <button type="button" data-fix-close class="flex-1 min-h-[44px] rounded-full bg-[var(--oneora-bg)] text-xs font-extrabold">Done</button>
        </div>
      </div>
    `,document.body.appendChild(t);const o=()=>{i.OneoraNav&&i.OneoraNav.remove("modal:oneoraRemFixModal"),t.remove(),O()};i.OneoraNav&&i.OneoraNav.push("modal:oneoraRemFixModal",o,{kind:"modal",elementId:"oneoraRemFixModal"}),t.querySelectorAll("[data-fix-close]").forEach(d=>d.addEventListener("click",o));const a=t.querySelector("#fixNotifBtn");a&&a.addEventListener("click",()=>{n.isNative&&typeof i.AndroidBridge.requestNotificationPermission=="function"?i.AndroidBridge.requestNotificationPermission():n.isNative&&typeof i.AndroidBridge.openNotificationSettings=="function"?i.AndroidBridge.openNotificationSettings():"Notification"in i&&Notification.requestPermission().then(()=>{Notification.permission==="denied"&&F("Blocked by Browser","Open your browser Site Settings and allow Notifications for ONEORA.","warning"),o()})});const s=t.querySelector("#fixBatteryBtn");s&&s.addEventListener("click",()=>{typeof i.AndroidBridge.requestIgnoreBatteryOptimizations=="function"?i.AndroidBridge.requestIgnoreBatteryOptimizations():typeof i.AndroidBridge.openAppSettings=="function"&&i.AndroidBridge.openAppSettings()});const r=t.querySelector("#fixExactBtn");r&&r.addEventListener("click",()=>{typeof i.AndroidBridge.openExactAlarmSettings=="function"&&i.AndroidBridge.openExactAlarmSettings()});const l=t.querySelector("#fixTestNotifBtn");l&&l.addEventListener("click",()=>{typeof i.AndroidBridge.sendTestNotification=="function"&&i.AndroidBridge.sendTestNotification()})}function oe(){const e=W();if(!e.needsFix)return"";const n=e.notifBlocked&&e.batteryBlocked?"Notifications & battery optimization are restricting alerts":e.notifBlocked?"Notification permission is off":"Battery restrictions may delay alarms";return`
      <button type="button" data-oneora-fix-reminders class="oneora-rem-off-banner w-full text-left" role="alert">
        <span class="w-9 h-9 rounded-full bg-[#B45309]/15 dark:bg-[#FCD34D]/20 text-[#92400E] dark:text-[#FCD34D] flex items-center justify-center shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
        </span>
        <span class="min-w-0 flex-1">
          <span class="block text-xs font-extrabold text-[#78350F] dark:text-[#FDE68A]">Reminders are off - tap to fix</span>
          <span class="block text-[11px] font-semibold text-[#92400E]/85 dark:text-[#FCD34D]/80 truncate">${m(n)}</span>
        </span>
        <span class="px-3 py-1.5 rounded-full bg-[#B45309] text-white text-[11px] font-extrabold shrink-0">Fix</span>
      </button>
    `}function ie(e=document){e.querySelectorAll("[data-oneora-fix-reminders]").forEach(n=>{n.dataset.bound!=="1"&&(n.dataset.bound="1",n.addEventListener("click",()=>fe()))})}function O(){const e=oe();["oneoraNotesStatusBanner","prodRemStatusBanner"].forEach(n=>{const t=document.getElementById(n);t&&(t.innerHTML=e,t.classList.toggle("hidden",!e),ie(t))})}function z(){const e=document.getElementById("homeTodayChipsSection"),n=document.getElementById("homeTodayChipsRow"),t=document.getElementById("homeTodayCountBadge");if(!e||!n)return;const{tKey:o,notes:a,plannerReminders:s,quickToday:r}=de(),l=a.length+s.length+r.length;if(e.classList.toggle("hidden",l===0),t&&(t.textContent=`${l}`),l===0){n.innerHTML="";return}const d=[];a.forEach(f=>{const p=M.find(C=>C.key===f.color)||M[0],h=f.remindMe&&f.remindTime?` \xB7 ${f.remindTime}`:"";d.push(`
        <button type="button" data-today-note-id="${m(f.id)}" class="oneora-today-chip ${p.bg}">
          <span class="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15" style="background:${p.dot}"></span>
          ${f.remindMe?'<svg class="w-3.5 h-3.5 shrink-0 opacity-80" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>':""}
          <span class="truncate max-w-[160px] font-extrabold">${m(f.title||H(f))}</span>
          ${h?`<span class="text-[10px] font-bold opacity-75 tabular-nums shrink-0">${m(h)}</span>`:""}
        </button>
      `)}),s.forEach(f=>{d.push(`
        <button type="button" data-today-planner="reminders" class="oneora-today-chip note-color-rose">
          <svg class="w-3.5 h-3.5 shrink-0 text-[#9F1239] dark:text-[#FDA4AF]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          <span class="truncate max-w-[160px] font-extrabold">${m(f.title)}</span>
          ${f.timeStr?`<span class="text-[10px] font-bold opacity-75 tabular-nums shrink-0">${m(f.timeStr)}</span>`:""}
        </button>
      `)}),r.forEach(f=>{const p=f.triggerAt?new Date(f.triggerAt).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}):f.when||"";d.push(`
        <button type="button" data-today-quick-rem="1" class="oneora-today-chip note-color-peach">
          <svg class="w-3.5 h-3.5 shrink-0 text-[#9A5200] dark:text-[#FCD34D]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/></svg>
          <span class="truncate max-w-[160px] font-extrabold">${m(f.title)}</span>
          ${p?`<span class="text-[10px] font-bold opacity-75 tabular-nums shrink-0">${m(p)}</span>`:""}
        </button>
      `)}),n.innerHTML=d.join(""),n.querySelectorAll("[data-today-note-id]").forEach(f=>{f.addEventListener("click",()=>{const p=f.getAttribute("data-today-note-id");p&&R(p)})}),n.querySelectorAll("[data-today-planner]").forEach(f=>{f.addEventListener("click",()=>{i.OneoraPlanner&&typeof i.OneoraPlanner.openSubTab=="function"?i.OneoraPlanner.openSubTab("reminders"):typeof i.openOneoraTool=="function"&&i.openOneoraTool("oneoraPlannerTab")})}),n.querySelectorAll("[data-today-quick-rem]").forEach(f=>{f.addEventListener("click",()=>{typeof i.openOneoraTool=="function"&&i.openOneoraTool("toolRemindersScreen",{originSection:"homeDashboard"})})})}function R(e,n=""){typeof i.openOneoraTool=="function"&&i.openOneoraTool("toolNotesScreen",{originSection:"homeDashboard"}),setTimeout(()=>{if(n){b.filter=n,b.composerOpen=!1,w();return}const o=$().find(a=>a.id===e);o?V(o):w()},100)}async function ue(e){const n=String(e&&e.title||"My Note").trim(),t=e&&e.checklistMode?(e.checklist||[]).map(o=>`${o.done?"[x]":"[ ]"} ${o.text}`).join(`
`):String(e&&e.body||"").trim();if(!n&&!t){F("Empty Note","Write something before exporting to PDF.","info");return}try{const{PDFDocument:o,StandardFonts:a,rgb:s}=i.PDFLib,r=await o.create(),l=`${n}
${t}`,d=/[^\x00-\x7F]/.test(l),f=new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});if(d){const k='26px "Plus Jakarta Sans", "Noto Sans Bengali", "Noto Sans Devanagari", system-ui, sans-serif',I=document.createElement("canvas").getContext("2d");I.font=k;const c=[];for(const y of t.split(/\r?\n/)){if(!y.trim()){c.push("");continue}const u=y.split(/\s+/);let g="";for(const S of u){const E=g?`${g} ${S}`:S;I.measureText(E).width<=1040?g=E:(g&&c.push(g),g=S)}g&&c.push(g)}let x=0,v=0;for(;v===0||x<c.length;){const y=document.createElement("canvas");y.width=1240,y.height=1754;const u=y.getContext("2d");u.fillStyle="#ffffff",u.fillRect(0,0,1240,1754);let g=100;for(v===0&&(u.fillStyle="#64748b",u.font='600 20px "Plus Jakarta Sans", system-ui, sans-serif',u.fillText(`ONEORA Notes  \xB7  ${f}`,100,g),g+=48,u.fillStyle="#2b2236",u.font='800 36px "Plus Jakarta Sans", "Noto Sans Bengali", "Noto Sans Devanagari", system-ui, sans-serif',u.fillText(n,100,g,1040),g+=22,u.strokeStyle="#c7d2fe",u.lineWidth=3,u.beginPath(),u.moveTo(100,g),u.lineTo(1140,g),u.stroke(),g+=46),u.fillStyle="#151b2b",u.font=k;x<c.length&&g<1654;)u.fillText(c[x],100,g),g+=42,x++;const S=y.toDataURL("image/jpeg",.92),E=await fetch(S).then(Ce=>Ce.arrayBuffer()),Ne=await r.embedJpg(E);r.addPage([595.28,841.89]).drawImage(Ne,{x:0,y:0,width:595.28,height:841.89}),v++}}else{const h=await r.embedFont(a.Helvetica),C=await r.embedFont(a.HelveticaBold),N=595.28,T=841.89,k=48,q=N-k*2,j=11.5,I=17.5,c=[];for(const y of t.split(/\r?\n/)){if(!y.trim()){c.push("");continue}const u=y.split(/\s+/);let g="";for(const S of u){const E=g?`${g} ${S}`:S;h.widthOfTextAtSize(E,j)<=q?g=E:(g&&c.push(g),g=S)}g&&c.push(g)}let x=0,v=0;for(;v===0||x<c.length;){const y=r.addPage([N,T]);let u=T-k;for(v===0&&(y.drawText(`ONEORA Notes  |  ${f}`,{x:k,y:u,size:9.5,font:h,color:s(.45,.5,.6)}),u-=24,y.drawText(n.slice(0,72),{x:k,y:u,size:16,font:C,color:s(.17,.13,.21)}),u-=12,y.drawLine({start:{x:k,y:u},end:{x:N-k,y:u},thickness:1,color:s(.8,.84,.96)}),u-=22);x<c.length&&u>k;)y.drawText(c[x],{x:k,y:u,size:j,font:h,color:s(.1,.13,.2)}),u-=I,x++;v++}}const p=n.replace(/[^a-zA-Z0-9_\- ]/g,"").trim().replace(/\s+/g,"_")||"ONEORA_Note";await i.utils.savePdfWithMetadata(r,`${p}.pdf`,n)}catch(o){console.error(o),F("Error","Could not export note to PDF.","error")}}function V(e=null){const n=document.getElementById("oneoraNoteEditorModal");n&&n.remove();const t=Y(e?JSON.parse(JSON.stringify(e)):{id:"",title:"",body:"",color:"cream",pinned:!1,tags:[],checklistMode:!1,checklist:[{id:`ci_${Date.now()}`,text:"",done:!1}],dateKey:"",remindMe:!1,remindDate:A(),remindTime:"09:00",repeat:"none"});t.checklistMode&&!t.checklist.length&&(t.checklist=[{id:`ci_${Date.now()}`,text:"",done:!1}]);const o=document.createElement("div");o.id="oneoraNoteEditorModal",o.className="fixed inset-0 z-[140] flex items-end sm:items-center justify-center p-0 sm:p-4",o.setAttribute("role","dialog"),o.setAttribute("aria-modal","true");function a(){return(M.find(p=>p.key===t.color)||M[0]).bg}function s(){const f=a();o.innerHTML=`
        <div class="absolute inset-0 bg-[#2B2236]/55 dark:bg-black/75 backdrop-blur-xs" data-ne-close></div>
        <div class="relative z-10 w-full max-w-xl ${f} oneora-note-editor-sheet rounded-t-[28px] sm:rounded-[28px] border border-[var(--oneora-border)] p-4 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl max-h-[92dvh] flex flex-col gap-3">
          <div class="flex items-center justify-between gap-2 shrink-0">
            <div class="flex items-center gap-2">
              <button type="button" id="nePinBtn" aria-pressed="${t.pinned}" title="${t.pinned?"Unpin note":"Pin note"}" class="w-10 h-10 rounded-full flex items-center justify-center transition ${t.pinned?"bg-[#5B3FD0] text-white shadow-xs":"bg-white/75 dark:bg-[#17131F]/65 text-[#2B2236] dark:text-[#F5EEFF]"}">
                <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="${t.pinned?"currentColor":"none"}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>
              </button>
              <span class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA]">${e?"Edit Note":"New Note"}</span>
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" id="neVoiceBtn" title="Voice dictate" class="px-3 h-10 rounded-full bg-white/75 dark:bg-[#17131F]/65 text-xs font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF] flex items-center gap-1">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>
                <span>Voice</span>
              </button>
              <button type="button" id="nePdfBtn" class="px-3 h-10 rounded-full bg-white/75 dark:bg-[#17131F]/65 text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">PDF</button>
              <button type="button" data-ne-close aria-label="Close" class="w-10 h-10 rounded-full bg-white/75 dark:bg-[#17131F]/65 font-extrabold inline-flex items-center justify-center">\u2715</button>
            </div>
          </div>

          <div class="flex-1 overflow-y-auto space-y-3 pr-0.5">
            <input type="text" id="neTitleInput" value="${m(t.title)}" maxlength="180" placeholder="Note title (English / \u09AC\u09BE\u0982\u09B2\u09BE / \u0939\u093F\u0928\u094D\u0926\u0940)..." class="w-full px-3.5 py-2.5 rounded-2xl bg-white/80 dark:bg-[#17131F]/70 border border-[var(--oneora-border)] text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] focus:outline-none focus:ring-2 focus:ring-[#5B3FD0]" />

            <!-- Mode Toggle & Color Swatches -->
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="inline-flex items-center p-1 rounded-full bg-white/70 dark:bg-[#17131F]/65 border border-[var(--oneora-border)]">
                <button type="button" id="neModeTextBtn" class="px-3 py-1.5 rounded-full text-[11px] font-extrabold transition ${t.checklistMode?"text-[#5C506B] dark:text-[#C5B9DA]":"bg-[#5B3FD0] text-white shadow-xs"}">Text Note</button>
                <button type="button" id="neModeCheckBtn" class="px-3 py-1.5 rounded-full text-[11px] font-extrabold transition ${t.checklistMode?"bg-[#5B3FD0] text-white shadow-xs":"text-[#5C506B] dark:text-[#C5B9DA]"}">Checklist</button>
              </div>
              <div class="flex items-center gap-1.5" aria-label="Note colour label">
                ${M.map(p=>`
                  <button type="button" data-ne-color="${p.key}" title="${p.label}" aria-label="${p.label} colour" class="w-7 h-7 rounded-full border-2 transition ${t.color===p.key?"border-[#5B3FD0] scale-110 shadow-xs":"border-black/15 opacity-85"}" style="background:${p.dot}"></button>
                `).join("")}
              </div>
            </div>

            ${t.checklistMode?`
              <div class="rounded-2xl bg-white/80 dark:bg-[#17131F]/70 border border-[var(--oneora-border)] p-3 space-y-2">
                <div id="neChecklistItems" class="space-y-2">
                  ${t.checklist.map((p,h)=>`
                    <div class="flex items-center gap-2">
                      <input type="checkbox" data-ci-check="${h}" ${p.done?"checked":""} class="w-5 h-5 accent-[#5B3FD0] rounded shrink-0" />
                      <input type="text" data-ci-text="${h}" value="${m(p.text)}" placeholder="Checklist item..." class="flex-1 bg-transparent text-xs font-semibold text-[#2B2236] dark:text-[#F5EEFF] border-b border-transparent focus:border-[#5B3FD0] focus:outline-none py-1 ${p.done?"line-through opacity-55":""}" />
                      <button type="button" data-ci-del="${h}" aria-label="Remove item" class="w-8 h-8 rounded-full text-xs font-extrabold text-[#8E1B3B] dark:text-[#FDA4AF] hover:bg-black/5">\u2715</button>
                    </div>
                  `).join("")}
                </div>
                <button type="button" id="neAddCheckItemBtn" class="w-full py-2 rounded-xl bg-[#EFEAFF] dark:bg-[#2F244D] text-[#5B3FD0] dark:text-[#CBBBFF] text-xs font-extrabold min-h-[38px]">+ Add Checklist Item</button>
              </div>
            `:`
              <textarea id="neBodyInput" rows="5" maxlength="8000" placeholder="Write your note here... First line appears in reminder notifications." class="w-full px-3.5 py-3 rounded-2xl bg-white/80 dark:bg-[#17131F]/70 border border-[var(--oneora-border)] text-xs sm:text-[13px] leading-relaxed text-[#2B2236] dark:text-[#F5EEFF] focus:outline-none focus:ring-2 focus:ring-[#5B3FD0]">${m(t.body)}</textarea>
            `}

            <!-- Tags -->
            <div class="rounded-2xl bg-white/75 dark:bg-[#17131F]/65 border border-[var(--oneora-border)] p-3 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] font-extrabold uppercase tracking-wider text-[#5C506B] dark:text-[#C5B9DA]">Tags</span>
                <div class="flex items-center gap-1 flex-wrap justify-end">
                  ${Be.filter(p=>!t.tags.includes(p)).slice(0,4).map(p=>`
                    <button type="button" data-ne-suggest-tag="${m(p)}" class="px-2 py-0.5 rounded-full bg-white/90 dark:bg-[#221C2E] border border-[var(--oneora-border)] text-[10px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">+${m(p)}</button>
                  `).join("")}
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-1.5">
                ${t.tags.map(p=>`
                  <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E4D9FF] dark:bg-[#2F244D] text-[#3E26A0] dark:text-[#E4D9FF] text-[11px] font-extrabold">
                    #${m(p)}
                    <button type="button" data-ne-del-tag="${m(p)}" class="ml-0.5 font-extrabold opacity-75 hover:opacity-100">\xD7</button>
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
                  <input type="checkbox" id="neRemindToggle" ${t.remindMe?"checked":""} class="w-5 h-5 accent-[#5B3FD0] rounded" />
                </label>
              </div>

              <div class="flex flex-wrap items-center gap-1.5">
                <button type="button" data-ne-quick-date="${A()}" class="px-3 py-1 rounded-full text-[11px] font-extrabold border ${t.dateKey===A()?"bg-[#5B3FD0] text-white border-[#5B3FD0]":"bg-white dark:bg-[#221C2E] border-[var(--oneora-border)]"}">Today</button>
                <button type="button" data-ne-quick-date="${ae()}" class="px-3 py-1 rounded-full text-[11px] font-extrabold border ${t.dateKey===ae()?"bg-[#5B3FD0] text-white border-[#5B3FD0]":"bg-white dark:bg-[#221C2E] border-[var(--oneora-border)]"}">Tomorrow</button>
                <button type="button" data-ne-quick-date="" class="px-3 py-1 rounded-full text-[11px] font-extrabold border ${!t.dateKey&&!t.remindMe?"bg-[#5B3FD0] text-white border-[#5B3FD0]":"bg-white dark:bg-[#221C2E] border-[var(--oneora-border)]"}">No date</button>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div>
                  <label class="block text-[10px] font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Date</label>
                  <input type="date" id="neDateInput" value="${m(t.remindDate||t.dateKey)}" class="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] text-xs font-bold" />
                </div>
                ${t.remindMe?`
                  <div>
                    <label class="block text-[10px] font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Time</label>
                    <input type="time" id="neTimeInput" value="${m(t.remindTime||"09:00")}" class="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] text-xs font-bold" />
                  </div>
                  <div class="col-span-2 sm:col-span-1">
                    <label class="block text-[10px] font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Repeat</label>
                    <select id="neRepeatInput" class="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] text-xs font-bold">
                      <option value="none" ${t.repeat==="none"?"selected":""}>Does not repeat</option>
                      <option value="daily" ${t.repeat==="daily"?"selected":""}>Daily</option>
                      <option value="weekly" ${t.repeat==="weekly"?"selected":""}>Weekly</option>
                      <option value="monthly" ${t.repeat==="monthly"?"selected":""}>Monthly</option>
                    </select>
                  </div>
                `:""}
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2 pt-1 shrink-0">
            ${e?'<button type="button" id="neDeleteBtn" class="px-4 min-h-[46px] rounded-full bg-[#FFD6D6] dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold">Delete</button>':""}
            <button type="button" id="neSaveBtn" class="flex-1 min-h-[48px] rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-sm font-extrabold shadow-md transition">
              ${e?"Save Changes":"Save Note"}
            </button>
          </div>
        </div>
      `,d()}function r(){const f=o.querySelector("#neTitleInput");f&&(t.title=f.value);const p=o.querySelector("#neBodyInput");p&&(t.body=p.value);const h=o.querySelector("#neDateInput");h&&(t.dateKey=h.value,t.remindDate=h.value);const C=o.querySelector("#neTimeInput");C&&(t.remindTime=C.value||"09:00");const N=o.querySelector("#neRepeatInput");N&&(t.repeat=N.value||"none"),t.checklistMode&&(t.checklist=Array.from(o.querySelectorAll("[data-ci-text]")).map((T,k)=>{const q=o.querySelector(`[data-ci-check="${k}"]`);return{id:t.checklist[k]&&t.checklist[k].id||`ci_${Date.now()}_${k}`,text:T.value,done:q?q.checked:!1}}))}function l(){i.OneoraNav&&i.OneoraNav.remove("modal:oneoraNoteEditorModal"),o&&o.parentNode&&o.remove()}function d(){o.querySelectorAll("[data-ne-close]").forEach(c=>{c.addEventListener("click",l)});const f=o.querySelector("#nePinBtn");f&&f.addEventListener("click",()=>{r(),t.pinned=!t.pinned,P("select"),s()}),o.querySelectorAll("[data-ne-color]").forEach(c=>{c.addEventListener("click",()=>{r(),t.color=c.getAttribute("data-ne-color")||"cream",P("light"),s()})});const p=o.querySelector("#neModeTextBtn"),h=o.querySelector("#neModeCheckBtn");p&&p.addEventListener("click",()=>{r(),t.checklistMode&&(t.body=t.checklist.map(c=>c.text.trim()).filter(Boolean).join(`
`),t.checklistMode=!1,s())}),h&&h.addEventListener("click",()=>{if(r(),!t.checklistMode){const c=String(t.body||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);t.checklist=c.length?c.map((x,v)=>({id:`ci_${Date.now()}_${v}`,text:x,done:!1})):[{id:`ci_${Date.now()}`,text:"",done:!1}],t.checklistMode=!0,s()}});const C=o.querySelector("#neAddCheckItemBtn");C&&C.addEventListener("click",()=>{r(),t.checklist.push({id:`ci_${Date.now()}_${Math.random().toString(36).slice(2,5)}`,text:"",done:!1}),s();const c=o.querySelectorAll("[data-ci-text]");c.length&&c[c.length-1].focus()}),o.querySelectorAll("[data-ci-del]").forEach(c=>{c.addEventListener("click",()=>{r();const x=parseInt(c.getAttribute("data-ci-del"),10);t.checklist.splice(x,1),t.checklist.length||t.checklist.push({id:`ci_${Date.now()}`,text:"",done:!1}),s()})}),o.querySelectorAll("[data-ci-text]").forEach(c=>{c.addEventListener("keydown",x=>{if(x.key==="Enter"){x.preventDefault(),r(),t.checklist.push({id:`ci_${Date.now()}_${Math.random().toString(36).slice(2,5)}`,text:"",done:!1}),s();const v=o.querySelectorAll("[data-ci-text]");v.length&&v[v.length-1].focus()}})});const N=o.querySelector("#neTagInput");N&&N.addEventListener("keydown",c=>{if(c.key==="Enter"||c.key===","){c.preventDefault();const x=N.value.replace(/,/g,"").trim();x&&!t.tags.includes(x)&&t.tags.length<8&&(r(),t.tags.push(x),s())}}),o.querySelectorAll("[data-ne-suggest-tag]").forEach(c=>{c.addEventListener("click",()=>{const x=c.getAttribute("data-ne-suggest-tag");x&&!t.tags.includes(x)&&t.tags.length<8&&(r(),t.tags.push(x),s())})}),o.querySelectorAll("[data-ne-del-tag]").forEach(c=>{c.addEventListener("click",()=>{const x=c.getAttribute("data-ne-del-tag");r(),t.tags=t.tags.filter(v=>v!==x),s()})}),o.querySelectorAll("[data-ne-quick-date]").forEach(c=>{c.addEventListener("click",()=>{r();const x=c.getAttribute("data-ne-quick-date")||"";t.dateKey=x,t.remindDate=x,x||(t.remindMe=!1),s()})});const T=o.querySelector("#neRemindToggle");T&&T.addEventListener("change",()=>{r(),t.remindMe=T.checked,t.remindMe&&(!t.remindDate&&!t.dateKey&&(t.dateKey=A(),t.remindDate=A()),ne()),s()});const k=o.querySelector("#neVoiceBtn");k&&k.addEventListener("click",()=>{const c=i.SpeechRecognition||i.webkitSpeechRecognition;if(!c){F("Voice Not Supported","Speech recognition is unavailable on this browser.","info");return}const x=new c,v=i.OneoraI18n;x.lang=v&&v.getLocale?v.getLocale():"en-IN",k.textContent="Listening...",x.onresult=y=>{const u=y.results&&y.results[0]&&y.results[0][0]&&y.results[0][0].transcript||"";u&&(r(),t.checklistMode?t.checklist.push({id:`ci_${Date.now()}`,text:u,done:!1}):t.body=(t.body?`${t.body}
`:"")+u,t.title.trim()||(t.title=u.slice(0,60)),s())},x.onend=()=>{k.textContent="Voice"},x.onerror=()=>{k.textContent="Voice"},x.start()});const q=o.querySelector("#nePdfBtn");q&&q.addEventListener("click",()=>{r(),ue(t)});const j=o.querySelector("#neDeleteBtn");j&&e&&j.addEventListener("click",()=>{pe(e.id),l()});const I=o.querySelector("#neSaveBtn");I&&I.addEventListener("click",()=>{r();const c=o.querySelector("#neTagInput");if(c&&c.value.trim()){const E=c.value.replace(/,/g,"").trim();E&&!t.tags.includes(E)&&t.tags.push(E)}const x=t.checklist.filter(E=>E.text.trim());if(!(t.title.trim()||t.body.trim()||t.checklistMode&&x.length)){F("Empty Note","Write a title, note text, or checklist item first.","info");return}const y=new Date().toISOString(),u=Y(be(he({},t),{id:e?e.id:`note_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,title:t.title.trim()||"Quick Note",body:t.body.trim(),checklist:x,dateKey:t.remindMe?t.remindDate||t.dateKey||A():t.dateKey,remindDate:t.remindMe?t.remindDate||t.dateKey||A():t.dateKey,createdAt:e?e.createdAt:y,updatedAt:y})),g=$(),S=g.findIndex(E=>E.id===u.id);S>=0?g[S]=u:g.unshift(u),G(g),ee(u),L(),w(),z(),i.OneoraPlanner&&typeof i.OneoraPlanner.render=="function"&&i.OneoraPlanner.render(),P("success"),F(e?"Note Updated":"Note Saved",u.remindMe?`Reminder set for ${u.remindDate} at ${u.remindTime}.`:"Saved privately on your device.","success"),l()})}s(),document.body.appendChild(o),i.OneoraNav&&i.OneoraNav.push("modal:oneoraNoteEditorModal",l,{kind:"modal",elementId:"oneoraNoteEditorModal"}),setTimeout(()=>{const f=o.querySelector("#neTitleInput");f&&!e&&f.focus()},60)}function pe(e){const n=$().filter(t=>t.id!==e);if(G(n),_()&&typeof i.AndroidBridge.cancelReminder=="function")try{i.AndroidBridge.cancelReminder(`oneora_note_${e}`)}catch(t){}L(),w(),z(),i.OneoraPlanner&&typeof i.OneoraPlanner.render=="function"&&i.OneoraPlanner.render(),F("Deleted","Note removed.")}function De(e){const n=$(),t=n.findIndex(o=>o.id===e);t<0||(n[t].pinned=!n[t].pinned,n[t].updatedAt=new Date().toISOString(),G(n),P("select"),w())}function Ae(e,n){const t=$(),o=t.find(a=>a.id===e);!o||!Array.isArray(o.checklist)||!o.checklist[n]||(o.checklist[n].done=!o.checklist[n].done,o.updatedAt=new Date().toISOString(),G(t),ee(o),P("light"),w())}function w(){const e=document.getElementById("oneoraPremiumNotesRoot");if(!e)return;const n=$().sort((d,f)=>{const p=+!!f.pinned-+!!d.pinned;return p!==0?p:new Date(f.updatedAt||0).getTime()-new Date(d.updatedAt||0).getTime()}),t=A(),o=Array.from(new Set(n.flatMap(d=>d.tags||[]))),a=b.search.trim().toLowerCase(),s=n.filter(d=>!(b.filter==="pinned"&&!d.pinned||b.filter==="checklist"&&!d.checklistMode||b.filter==="reminder"&&!d.remindMe||b.filter==="today"&&!Q(d,t)||b.selectedTag&&!(d.tags||[]).includes(b.selectedTag)||a&&![d.title,d.body,(d.tags||[]).join(" "),(d.checklist||[]).map(p=>p.text).join(" ")].join(" ").toLowerCase().includes(a))),r=K(),l=oe();e.innerHTML=`
      <div class="space-y-3.5">
        <div id="oneoraNotesStatusBanner" class="${l?"":"hidden"}">${l}</div>

        <!-- Top Toolbar Card: New Note + Search + Digest Bar -->
        <div class="pastel-stage3-card p-4 sm:p-5 space-y-3.5">
          <div class="flex items-center justify-between gap-2.5">
            <div>
              <h3 class="text-base sm:text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Notes &amp; Checklists</h3>
              <p class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA] tabular-nums">${n.length} saved \xB7 ${n.filter(d=>d.remindMe).length} with reminders</p>
            </div>
            <button type="button" id="oneoraNewNoteBtn" class="px-4 py-2.5 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[44px] shadow-sm flex items-center gap-1.5 transition">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>New Note</span>
            </button>
          </div>

          <!-- Search Box -->
          <div class="relative">
            <input type="search" id="oneoraNotesSearchInput" value="${m(b.search)}" placeholder="Search notes, checklists, or tags..." class="pastel-pill-input w-full !pl-9 text-xs font-semibold" />
            <svg class="w-4 h-4 text-[#5C506B] dark:text-[#C5B9DA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          </div>

          <!-- Filter Pills (Max 3 per row on mobile) & Wrapped Tags -->
          <div class="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5">
            ${[{id:"all",label:"All"},{id:"today",label:"Today"},{id:"reminder",label:"Reminders"},{id:"pinned",label:"Pinned"},{id:"checklist",label:"Checklists"}].map(d=>`
              <button type="button" data-note-filter="${d.id}" class="px-3 py-1.5 rounded-full text-[11px] font-extrabold whitespace-nowrap text-center min-h-[36px] transition ${b.filter===d.id&&!b.selectedTag?"bg-[#5B3FD0] text-white shadow-xs":"bg-[var(--oneora-bg)] text-[#5C506B] dark:text-[#C5B9DA] border border-[var(--oneora-border)]"}">${d.label}</button>
            `).join("")}
          </div>
          ${o.length?`
          <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
            ${o.map(d=>`
              <button type="button" data-note-tag-filter="${m(d)}" class="px-3 py-1 rounded-full text-[11px] font-extrabold whitespace-nowrap min-h-[32px] transition ${b.selectedTag===d?"bg-[#9A5200] text-white shadow-xs":"bg-[#EFEAFF] dark:bg-[#2F244D] text-[#3E26A0] dark:text-[#E4D9FF]"}">#${m(d)}</button>
            `).join("")}
          </div>
          `:""}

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
              <input type="time" id="oneoraDigestTimeInput" value="${m(r.time)}" ${r.enabled?"":"disabled"} aria-label="Daily digest time" class="px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] text-xs font-bold tabular-nums ${r.enabled?"":"opacity-45"}" />
              <label class="inline-flex items-center gap-1.5 cursor-pointer min-h-[36px]">
                <input type="checkbox" id="oneoraDigestToggle" ${r.enabled?"checked":""} class="w-5 h-5 accent-[#5B3FD0] rounded" />
                <span class="text-[11px] font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF]">${r.enabled?"On":"Off"}</span>
              </label>
            </div>
          </div>
        </div>

        <!-- Notes Cards Grid -->
        ${s.length?`
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${s.map(d=>Fe(d)).join("")}
          </div>
        `:`
          <div class="pastel-stage3-card p-6 text-center space-y-2.5">
            <p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">${n.length?"No matching notes":"No notes yet"}</p>
            <p class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">${n.length?"Try clearing search or switching filter pills.":"Create colour-coded notes, checklists, and timed reminders offline."}</p>
            <button type="button" id="oneoraEmptyNewNoteBtn" class="px-4 py-2 rounded-full bg-[#5B3FD0] text-white text-xs font-extrabold min-h-[40px]">+ Create Note</button>
          </div>
        `}
      </div>
    `,$e(e)}function Fe(e){const n=M.find(s=>s.key===e.color)||M[0],t=e.checklistMode?(e.checklist||[]).filter(s=>s.done).length:0,o=e.checklistMode?(e.checklist||[]).length:0,a=e.remindMe&&(e.remindDate||e.dateKey)?`${e.remindDate||e.dateKey} \xB7 ${e.remindTime||"09:00"}${e.repeat&&e.repeat!=="none"?` \xB7 ${e.repeat}`:""}`:e.dateKey?e.dateKey:"";return`
      <article class="oneora-note-card ${n.bg} rounded-[24px] border border-[var(--oneora-border)] p-4 flex flex-col justify-between gap-3 transition" data-note-card="${m(e.id)}">
        <div class="space-y-2 min-w-0">
          <div class="flex items-start justify-between gap-2">
            <button type="button" data-note-open="${m(e.id)}" class="min-w-0 flex-1 text-left focus:outline-none">
              <h4 class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] leading-snug line-clamp-2">${m(e.title||"Untitled Note")}</h4>
            </button>
            <button type="button" data-note-pin="${m(e.id)}" aria-label="${e.pinned?"Unpin note":"Pin note"}" title="${e.pinned?"Pinned":"Pin note"}" class="w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition ${e.pinned?"bg-[#5B3FD0] text-white":"bg-white/70 dark:bg-[#17131F]/60 text-[#5C506B] dark:text-[#C5B9DA]"}">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="${e.pinned?"currentColor":"none"}" stroke="currentColor" stroke-width="2.2"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>
            </button>
          </div>

          ${e.checklistMode?`
            <div class="space-y-1.5 pt-0.5">
              ${(e.checklist||[]).slice(0,5).map((s,r)=>`
                <label class="flex items-center gap-2 text-xs font-semibold text-[#2B2236] dark:text-[#F5EEFF] cursor-pointer min-h-[28px]">
                  <input type="checkbox" data-card-check="${m(e.id)}:${r}" ${s.done?"checked":""} class="w-4 h-4 accent-[#5B3FD0] rounded shrink-0" />
                  <span class="truncate ${s.done?"line-through opacity-55":""}">${m(s.text)}</span>
                </label>
              `).join("")}
              ${o>5?`<button type="button" data-note-open="${m(e.id)}" class="text-[11px] font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF]">+${o-5} more items (${t}/${o} done)</button>`:""}
            </div>
          `:`
            <button type="button" data-note-open="${m(e.id)}" class="block w-full text-left focus:outline-none">
              <p class="text-xs text-[#42335C] dark:text-[#D6CAF0] line-clamp-4 whitespace-pre-line leading-relaxed">${m(e.body||"")}</p>
            </button>
          `}

          ${e.tags&&e.tags.length||a?`
            <div class="flex flex-wrap items-center gap-1.5 pt-1">
              ${a?`
                <button type="button" data-note-open="${m(e.id)}" class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${e.remindMe?"bg-[#5B3FD0]/12 dark:bg-[#5B3FD0]/35 text-[#3E26A0] dark:text-[#E4D9FF]":"bg-white/75 dark:bg-[#17131F]/65 text-[#5C506B] dark:text-[#C5B9DA]"}">
                  ${e.remindMe?'<svg class="w-3 h-3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/></svg>':""}
                  <span>${m(a)}</span>
                </button>
              `:""}
              ${(e.tags||[]).map(s=>`<span class="px-2 py-0.5 rounded-full bg-white/70 dark:bg-[#17131F]/60 text-[10px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">#${m(s)}</span>`).join("")}
            </div>
          `:""}
        </div>

        <div class="flex items-center justify-between gap-2 pt-2 border-t border-black/8 dark:border-white/10">
          <button type="button" data-note-open="${m(e.id)}" class="text-[11px] font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF] py-1">Edit</button>
          <div class="flex items-center gap-1.5">
            <button type="button" data-note-pdf="${m(e.id)}" class="px-2.5 py-1 rounded-full bg-white/80 dark:bg-[#17131F]/70 text-[11px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF] min-h-[32px]">PDF</button>
            <button type="button" data-note-del="${m(e.id)}" class="px-2.5 py-1 rounded-full bg-[#FFD6D6]/85 dark:bg-[#3D212B] text-[11px] font-extrabold text-[#8E1B3B] dark:text-[#FDA4AF] min-h-[32px]">Delete</button>
          </div>
        </div>
      </article>
    `}function $e(e){ie(e);const n=e.querySelector("#oneoraNewNoteBtn"),t=e.querySelector("#oneoraEmptyNewNoteBtn");n&&n.addEventListener("click",()=>V(null)),t&&t.addEventListener("click",()=>V(null));const o=e.querySelector("#oneoraNotesSearchInput");o&&o.addEventListener("input",()=>{b.search=o.value;const r=o.selectionStart;w();const l=document.getElementById("oneoraNotesSearchInput");if(l){l.focus();try{l.setSelectionRange(r,r)}catch(d){}}}),e.querySelectorAll("[data-note-filter]").forEach(r=>{r.addEventListener("click",()=>{b.filter=r.getAttribute("data-note-filter")||"all",b.selectedTag="",P("light"),w()})}),e.querySelectorAll("[data-note-tag-filter]").forEach(r=>{r.addEventListener("click",()=>{const l=r.getAttribute("data-note-tag-filter")||"";b.selectedTag=b.selectedTag===l?"":l,P("light"),w()})});const a=e.querySelector("#oneoraDigestToggle"),s=e.querySelector("#oneoraDigestTimeInput");a&&a.addEventListener("change",()=>{const r=a.checked;X({enabled:r}),r?ne(()=>{L()}):L(),F("Daily Digest",r?`Scheduled daily at ${K().time}.`:"Daily digest turned off."),w()}),s&&s.addEventListener("change",()=>{const r=s.value||"08:00";X({time:r,lastWebDate:""}),L(),F("Digest Time Updated",`Today's notes & reminders digest set for ${r}.`,"success")}),e.querySelectorAll("[data-note-open]").forEach(r=>{r.addEventListener("click",()=>{const l=r.getAttribute("data-note-open"),d=$().find(f=>f.id===l);d&&V(d)})}),e.querySelectorAll("[data-note-pin]").forEach(r=>{r.addEventListener("click",l=>{l.stopPropagation(),De(r.getAttribute("data-note-pin"))})}),e.querySelectorAll("[data-note-pdf]").forEach(r=>{r.addEventListener("click",l=>{l.stopPropagation();const d=$().find(f=>f.id===r.getAttribute("data-note-pdf"));d&&ue(d)})}),e.querySelectorAll("[data-note-del]").forEach(r=>{r.addEventListener("click",l=>{l.stopPropagation(),pe(r.getAttribute("data-note-del"))})}),e.querySelectorAll("[data-card-check]").forEach(r=>{r.addEventListener("change",l=>{l.stopPropagation();const d=(r.getAttribute("data-card-check")||"").split(":");d.length===2&&Ae(d[0],parseInt(d[1],10))})})}function Se(){b.webTimer&&clearInterval(b.webTimer),b.webTimer=setInterval(()=>{if(_())return;const e=Date.now(),n=A();$().forEach(a=>{if(!a.remindMe||!Q(a,n))return;const s=Z(n,a.remindTime||"09:00"),r=`${a.id}:${n}:${a.remindTime}`;if(s<=e&&e-s<12e4&&!b.firedWebKeys.has(r)){b.firedWebKeys.add(r);const l=H(a);if(F(`Reminder: ${a.title||"Note"}`,l,"info"),"Notification"in i&&Notification.permission==="granted")try{const d=new Notification(a.title||"ONEORA Note",{body:l,icon:"./pwa-192x192.png"});d.onclick=()=>{try{i.focus()}catch(f){}R(a.id)}}catch(d){}}});const o=K();if(o.enabled&&o.lastWebDate!==n){const a=Z(n,o.time);if(a<=e&&e-a<36e5){X({lastWebDate:n});const s=le();if(F("Today's notes and reminders",s,"info"),"Notification"in i&&Notification.permission==="granted")try{const r=new Notification("Today's notes and reminders",{body:s,icon:"./pwa-192x192.png"});r.onclick=()=>{try{i.focus()}catch(l){}R("","today")}}catch(r){}}}},2e4)}function xe(){w(),z(),O(),te(),Se(),i.addEventListener("oneora:notifperm",()=>{O(),te(),w()}),i.addEventListener("focus",()=>{O()}),document.addEventListener("visibilitychange",()=>{document.visibilityState==="visible"&&(O(),z())})}i.openOneoraNote=function(e){R(e)},i.openOneoraNotificationTarget=function(e,n){return e==="oneoraDigest"||n==="__digest__"?(R("","today"),!0):e==="oneoraNote"&&n?(R(n),!0):e&&typeof i.openOneoraTool=="function"?(i.openOneoraTool(e,n?{noteId:n}:{}),!0):!1},i.OneoraNotes={init:xe,render:w,renderHomeTodayChips:z,refreshAllStatusBanners:O,getNotes:$,doesNoteMatchDate:Q,getFirstLineForNotification:H,openNote:R,openEditor:V,openTroubleshooter:fe,maybeAskNotificationPermissionOnFirstReminder:ne,getReminderHealth:W,renderStatusBannerHtml:oe,bindStatusBannerEvents:ie,syncDailyDigestAlarm:L,syncAllNoteAlarms:te},document.addEventListener("DOMContentLoaded",xe)})(window);
