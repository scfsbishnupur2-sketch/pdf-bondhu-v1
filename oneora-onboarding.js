(function(o){"use strict";const O="oneoraOnboardingDone_v1",C="oneoraUserPersona_v1",A="oneoraFontScale_v1",d={student:{id:"student",label:"Student",subtitle:"Reader, PDF notes, Measure, Offline OCR & Games",pastelCat:"pdf",categoryOrder:["pdf","office","smarttools","image","india","lifemoney","games","vault"],starterFavs:["pdfReaderTool","oneoraVoiceHelperTool:voice_notes","oneoraMeasureTool:photo","ocrScanner"],icon:'<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>'},shop_owner:{id:"shop_owner",label:"Shop Owner",subtitle:"Khata/Udhar, GST, Direct WhatsApp, Scanner & Smart Lab",pastelCat:"lifemoney",categoryOrder:["lifemoney","pdf","india","office","smarttools","image","vault","games"],starterFavs:["oneoraMoneyTab:khata","calcGstScreen","oneoraSocialTool:wa_direct","pdfScanner"],icon:'<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/></svg>'},job_seeker:{id:"job_seeker",label:"Job Seeker",subtitle:"Exam KB photos, Application Letters, Resume & Vault first",pastelCat:"india",categoryOrder:["india","pdf","image","office","vault","lifemoney","smarttools","games"],starterFavs:["passportMaker","oneoraVoiceHelperTool:letter_drafts","imageCompress","documentCenter"],icon:'<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>'},general:{id:"general",label:"General",subtitle:"PDF Studio, Smart Lab, Finance, Private Vault & Play Zone",pastelCat:"vault",categoryOrder:["pdf","image","office","lifemoney","india","vault","smarttools","games"],starterFavs:["pdfReaderTool","oneoraMeasureTool:photo","calcSipScreen","oneoraGamesTool:g2048"],icon:'<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="14" rx="1.5"/><rect width="7" height="7" x="3" y="14" rx="1.5"/></svg>'}},b={normal:{id:"normal",label:"Normal",pct:"100%"},large:{id:"large",label:"Large",pct:"112%"},xl:{id:"xl",label:"Extra Large",pct:"124%"}};function p(e){typeof window!="undefined"&&typeof window.haptic=="function"&&window.haptic(e||"light")}function w(){try{const e=localStorage.getItem(C);if(e&&d[e])return e}catch(e){}return"general"}function x(){try{const e=localStorage.getItem(A);if(e&&b[e])return e}catch(e){}return"normal"}function n(e,a){try{if(o.OneoraI18n&&typeof o.OneoraI18n.t=="function"){const r=o.OneoraI18n.t(e,a||"");if(r&&r!==e)return r}}catch(r){}return a||e}function $(e){return n({student:"ob_persona_student",shop_owner:"ob_persona_shop",job_seeker:"ob_persona_job",general:"ob_persona_general"}[e.id]||"",e.label)}function j(e){return n({student:"ob_persona_student_sub",shop_owner:"ob_persona_shop_sub",job_seeker:"ob_persona_job_sub",general:"ob_persona_general_sub"}[e.id]||"",e.subtitle)}function D(e){return n({normal:"ob_scale_normal",large:"ob_scale_large",xl:"ob_scale_xl"}[e.id]||"",e.label)}function h(e,a){const r=x(),l=b[e]||b.normal;try{localStorage.setItem(A,l.id)}catch(i){}document.documentElement.style.fontSize=l.pct,document.documentElement.setAttribute("data-font-scale",l.id),document.querySelectorAll("[data-font-scale]").forEach(i=>{const c=i.getAttribute("data-font-scale")===l.id;i.classList.toggle("is-active",c),i.setAttribute("aria-pressed",c?"true":"false")}),a===!1&&l.id!==r&&(p(8),o.utils&&typeof o.utils.showToast=="function"&&o.utils.showToast("Text Size Updated",`Display text set to ${D(l)} (${l.pct}).`,"success",2e3))}function E(e){const a=d[e]||d.general,r=document.getElementById("pastelHomeCategoriesGrid");if(r){const i={};Array.from(r.querySelectorAll("[data-pastel-cat]")).forEach(c=>{const f=c.getAttribute("data-pastel-cat");f&&(i[f]=c)}),a.categoryOrder.forEach((c,f)=>{const v=i[c];v&&(v.style.setProperty("--stagger-i",String(f)),r.appendChild(v))})}document.querySelectorAll("[data-set-persona]").forEach(i=>{const c=i.getAttribute("data-set-persona")===a.id;i.classList.toggle("is-selected",c),i.setAttribute("aria-pressed",c?"true":"false")});const l=document.getElementById("settingsActivePersonaLabel");l&&(l.textContent=`${a.label} \xB7 ${a.subtitle}`),document.documentElement.setAttribute("data-oneora-persona",a.id)}function _(e,a){const r=d[e]||d.general;try{localStorage.setItem(C,r.id)}catch(l){}E(r.id),document.dispatchEvent(new CustomEvent("oneora:personachange",{detail:{persona:r.id}})),a||(p(12),o.utils&&typeof o.utils.showToast=="function"&&o.utils.showToast("Home Personalised",`Categories arranged for ${r.label}.`,"success"))}function B(){try{return localStorage.getItem(O)==="1"}catch(e){return!0}}function L(){try{localStorage.setItem(O,"1")}catch(e){}}function P(){return`
      <svg viewBox="0 0 280 170" class="w-full max-w-[260px] h-auto mx-auto" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="14" y="14" width="252" height="142" rx="30" fill="#CBBBFF"/>
        <circle cx="222" cy="48" r="24" fill="#FFE7C2" opacity="0.9"/>
        <circle cx="58" cy="126" r="20" fill="#CFF3E2" opacity="0.9"/>
        <rect x="44" y="34" width="122" height="94" rx="22" fill="#FFFFFF"/>
        <rect x="58" y="50" width="38" height="38" rx="14" fill="#FFD6D6"/>
        <path d="M72 62h10M72 69h10M72 76h6" stroke="#B91C47" stroke-width="2.6" stroke-linecap="round"/>
        <rect x="106" y="54" width="46" height="8" rx="4" fill="#2B2236" opacity="0.85"/>
        <rect x="106" y="68" width="34" height="6" rx="3" fill="#5C506B" opacity="0.5"/>
        <rect x="58" y="98" width="94" height="16" rx="8" fill="#5B3FD0"/>
        <rect x="174" y="68" width="66" height="64" rx="20" fill="#FFF7EE"/>
        <path d="M195 100l8 8 16-18" stroke="#5B3FD0" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`}function R(){return`
      <svg viewBox="0 0 280 156" class="w-full max-w-[250px] h-auto mx-auto" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="16" y="12" width="248" height="132" rx="30" fill="#E4D9FF"/>
        <circle cx="64" cy="48" r="18" fill="#CFF3E2"/>
        <circle cx="220" cy="112" r="20" fill="#D6E8FF"/>
        <path d="M140 30l44 16v30c0 28-18 48-44 58-26-10-44-30-44-58V46l44-16z" fill="#FFFFFF"/>
        <path d="M140 42l32 12v22c0 20-13 35-32 43-19-8-32-23-32-43V54l32-12z" fill="#5B3FD0"/>
        <path d="M126 78l10 10 20-22" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`}let u=0,g=w(),y=x(),s=null;function M(){return s||(s=document.createElement("div"),s.id="oneoraOnboardingOverlay",s.className="oneora-ob-overlay animate-fade-in",s.setAttribute("role","dialog"),s.setAttribute("aria-modal","true"),s.setAttribute("aria-label","Welcome to ONEORA"),document.body.appendChild(s),s)}function T(){try{return o.OneoraI18n&&typeof o.OneoraI18n.getLang=="function"?o.OneoraI18n.getLang():localStorage.getItem("oneora_lang_v2")||localStorage.getItem("oneoraLang_v1")||"en"}catch(e){return"en"}}function m(){if(!s)return;const e=3,a=u===e-1,r=T(),l=[0,1,2].map(t=>`<span class="h-2 rounded-full transition-all duration-300 ${t===u?"w-8 bg-[#5B3FD0] dark:bg-[#CBBBFF]":"w-2 bg-[#D9CEE8] dark:bg-[#3A2F52]"}"></span>`).join("");let i="";u===0?i=`
        <div class="space-y-6 text-center animate-fade-in">
          <div class="pt-2">
            <img src="./icon.svg" alt="ONEORA" class="w-20 h-20 rounded-[26px] mx-auto shadow-[0_18px_38px_-14px_rgba(91,63,208,0.45)]" />
          </div>
          <div class="space-y-2">
            <span class="inline-flex items-center px-3.5 py-1 rounded-full text-xs font-extrabold bg-[#E4D9FF] dark:bg-[#2D2347] text-[#3E26A0] dark:text-[#D7C9FF]">${n("ob_badge_welcome","Step 1 of 3 \xB7 Language")}</span>
            <h2 class="text-[28px] font-extrabold tracking-tight leading-tight text-[#2B2236] dark:text-[#F5EEFF]">${n("ob_welcome_title","Choose your language")}</h2>
            <p class="text-sm font-medium text-[#5C506B] dark:text-[#C5B9DA] leading-relaxed max-w-sm mx-auto">${n("ob_welcome_sub","Pick English, \u09AC\u09BE\u0982\u09B2\u09BE or \u0939\u093F\u0928\u094D\u0926\u0940. You can change it anytime in Settings.")}</p>
          </div>
          <div class="pastel-ob-card p-4 space-y-2.5 text-left">
            <div class="text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] px-1">${n("ob_choose_lang","App language")}</div>
            <div class="grid grid-cols-3 gap-2.5">
              ${[{code:"en",label:"English",sub:"Default"},{code:"bn",label:"\u09AC\u09BE\u0982\u09B2\u09BE",sub:"Bengali"},{code:"hi",label:"\u0939\u093F\u0928\u094D\u0926\u0940",sub:"Hindi"}].map(t=>`
                  <button type="button" data-ob-lang="${t.code}" class="pastel-scale-btn flex flex-col items-center justify-center py-3 text-sm ${r===t.code?"is-active":""}">
                    <span class="font-extrabold">${t.label}</span>
                  </button>`).join("")}
            </div>
          </div>
        </div>`:u===1?i=`
        <div class="space-y-5 text-center animate-fade-in">
          <div class="pt-1">${P()}</div>
          <div class="space-y-2">
            <span class="inline-flex items-center px-3.5 py-1 rounded-full text-xs font-extrabold bg-[#CFF3E2] dark:bg-[#1B362E] text-[#0F5137] dark:text-[#B9F2D9]">${n("ob_badge_overview","Step 2 of 3 \xB7 All in one")}</span>
            <h2 class="text-[26px] font-extrabold tracking-tight leading-tight text-[#2B2236] dark:text-[#F5EEFF]">${n("ob_overview_title","Scan, stamp and organize offline")}</h2>
            <p class="text-sm font-medium text-[#5C506B] dark:text-[#C5B9DA] leading-relaxed max-w-sm mx-auto">${n("ob_overview_sub","PDF, photo, office and everyday tools in one app \u2014 your files stay privately on your phone.")}</p>
          </div>
          <div class="pastel-ob-card p-3.5 flex items-center gap-3 text-left">
            <span class="w-10 h-10 rounded-2xl bg-[#E4D9FF] dark:bg-[#2D2347] text-[#5B3FD0] dark:text-[#CBBBFF] inline-flex items-center justify-center shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
            </span>
            <div class="min-w-0">
              <p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">${n("ob_badge_privacy","100% On-Device Privacy")}</p>
              <p class="text-[11px] font-medium text-[#5C506B] dark:text-[#C5B9DA] leading-snug mt-0.5">${n("ob_privacy_title","Your files never leave your device")}</p>
            </div>
          </div>
        </div>`:i=`
        <div class="space-y-4 animate-fade-in">
          <div class="text-center space-y-1.5">
            <span class="inline-flex items-center px-3.5 py-1 rounded-full text-xs font-extrabold bg-[#FFE7C2] dark:bg-[#3D2E1D] text-[#6B3E08] dark:text-[#FFE0B2]">${n("ob_badge_persona","Step 3 of 3 \xB7 Personalise")}</span>
            <h2 class="text-[25px] font-extrabold tracking-tight leading-tight text-[#2B2236] dark:text-[#F5EEFF]">${n("ob_persona_title","How will you use ONEORA?")}</h2>
            <p class="text-xs font-medium text-[#5C506B] dark:text-[#C5B9DA]">${n("ob_persona_sub","We\u2019ll reorder your Home suggestions to put your favourite tools first.")}</p>
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            ${Object.values(d).map(t=>`
                <button type="button" data-ob-persona="${t.id}" data-pastel-cat="${t.pastelCat}" class="pastel-persona-card ${g===t.id?"is-selected":""}" aria-pressed="${g===t.id?"true":"false"}">
                  <div class="flex items-start justify-between gap-2">
                    <span class="pastel-white-tile !w-10 !h-10 !rounded-[14px]">${t.icon}</span>
                    ${g===t.id?'<span class="w-5 h-5 rounded-full bg-[#5B3FD0] text-white inline-flex items-center justify-center shrink-0"><svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span>':""}
                  </div>
                  <div class="mt-2.5">
                    <div class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">${$(t)}</div>
                    <p class="text-[11px] font-semibold text-[#4C3F5E] dark:text-[#D6CAF0] mt-0.5 leading-snug">${j(t)}</p>
                  </div>
                </button>`).join("")}
          </div>
          <div class="pastel-ob-card p-3.5 space-y-2 text-left">
            <div class="flex items-center justify-between gap-2 px-0.5">
              <span class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">${n("ob_text_size","Comfortable Text Size")}</span>
              <span class="text-[10px] font-bold text-[#5C506B] dark:text-[#C5B9DA]">${n("ob_text_size_hint","Change anytime in Settings")}</span>
            </div>
            <div class="grid grid-cols-3 gap-2">
              ${Object.values(b).map(t=>`
                  <button type="button" data-ob-scale="${t.id}" class="pastel-scale-btn text-xs ${y===t.id?"is-active":""}">
                    ${D(t)}
                  </button>`).join("")}
            </div>
          </div>
        </div>`,s.innerHTML=`
      <div class="flex items-center justify-between max-w-md w-full mx-auto">
        <div class="flex items-center gap-2.5">
          <img src="./icon.svg" alt="ONEORA" class="w-9 h-9 rounded-2xl shadow-sm" />
          <span class="text-sm font-extrabold tracking-tight text-[#2B2236] dark:text-[#F5EEFF]">ONEORA</span>
        </div>
        <button type="button" id="oneoraObSkipBtn" class="px-4 py-2 rounded-full text-xs font-extrabold text-[#5C506B] dark:text-[#C5B9DA] hover:bg-black/5 dark:hover:bg-white/10 min-h-[44px] transition">
          ${n("ob_skip","Skip")}
        </button>
      </div>

      <div class="oneora-ob-stage py-4">${i}</div>

      <div class="max-w-md w-full mx-auto space-y-4">
        <div class="flex items-center justify-center gap-2" aria-label="Step ${u+1} of ${e}">${l}</div>
        <div class="flex items-center gap-2.5">
          ${u>0?`<button type="button" id="oneoraObBackBtn" class="px-5 rounded-full bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] min-h-[52px] shadow-sm transition">${n("ob_back","Back")}</button>`:""}
          <button type="button" id="oneoraObNextBtn" class="flex-1 rounded-full bg-[#5B3FD0] hover:bg-[#4B2FC0] text-white text-sm font-extrabold min-h-[52px] px-6 shadow-[0_14px_28px_-14px_rgba(91,63,208,0.65)] transition">
            ${a?n("ob_start","Start Using ONEORA \u2192"):n("ob_continue","Continue")}
          </button>
        </div>
      </div>
    `;const c=s.querySelector("#oneoraObSkipBtn"),f=s.querySelector("#oneoraObBackBtn"),v=s.querySelector("#oneoraObNextBtn");c&&c.addEventListener("click",()=>{p(8),F(!0)}),f&&f.addEventListener("click",()=>{p(8),u=Math.max(0,u-1),m()}),v&&v.addEventListener("click",()=>{if(p(12),u<e-1)u+=1,m();else{_(g,!0),h(y,!0);try{const t=d[g]||d.general;!localStorage.getItem("oneora_favs_v2")&&Array.isArray(t.starterFavs)&&localStorage.setItem("oneora_favs_v2",JSON.stringify(t.starterFavs))}catch(t){}if(F(!0),o.utils&&typeof o.utils.showToast=="function"){const t=d[g]||d.general;o.utils.showToast(n("ob_toast_title","Welcome to ONEORA"),n("ob_toast_body","Home personalised for {persona}.").replace("{persona}",$(t)),"success")}}}),s.querySelectorAll("[data-ob-lang]").forEach(t=>{t.addEventListener("click",()=>{const k=t.getAttribute("data-ob-lang")||"en";if(p(8),o.OneoraI18n&&typeof o.OneoraI18n.setLang=="function")o.OneoraI18n.setLang(k);else if(typeof o.setAppLanguage=="function")o.setAppLanguage(k);else{try{localStorage.setItem("oneora_lang_v2",k)}catch(q){}const I=document.querySelector(`[data-set-lang="${k}"]`);I&&I.click()}m()})}),s.querySelectorAll("[data-ob-persona]").forEach(t=>{t.addEventListener("click",()=>{g=t.getAttribute("data-ob-persona")||"general",_(g,!0),p(10),m()})}),s.querySelectorAll("[data-ob-scale]").forEach(t=>{t.addEventListener("click",()=>{y=t.getAttribute("data-ob-scale")||"normal",h(y,!0),p(8),m()})})}function S(e){u=typeof e=="number"?e:0,g=w(),y=x(),M(),s.classList.remove("hidden"),document.body.style.overflow="hidden",o.OneoraNav&&o.OneoraNav.push("modal:oneoraOnboardingOverlay",function(){F(!1)},{kind:"modal",elementId:"oneoraOnboardingOverlay"}),m()}function F(e){o.OneoraNav&&o.OneoraNav.remove("modal:oneoraOnboardingOverlay"),e&&L(),s&&(s.remove(),s=null),document.body.style.overflow=""}function N(){document.querySelectorAll("[data-set-persona]").forEach(a=>{a.dataset.personaWired||(a.dataset.personaWired="1",a.addEventListener("click",()=>{_(a.getAttribute("data-set-persona")||"general",!1)}))}),document.querySelectorAll("[data-font-scale]").forEach(a=>{a.dataset.scaleWired||(a.dataset.scaleWired="1",a.addEventListener("click",r=>{r&&r.isTrusted===!1||h(a.getAttribute("data-font-scale")||"normal",!1)}))});const e=document.getElementById("settingsReplayOnboardingBtn");e&&!e.dataset.obWired&&(e.dataset.obWired="1",e.addEventListener("click",()=>{p(10),S(0)}))}h(x(),!0),document.addEventListener("DOMContentLoaded",()=>{h(x(),!0),E(w()),N();const e=new URLSearchParams(window.location.search),a=e.has("shortcut")||e.has("shared")||e.has("open")||e.has("tool")||e.has("cat"),r=!!(localStorage.getItem("oneora_recent_tools_v2")||localStorage.getItem("oneora_profile_v2")||localStorage.getItem("oneoraProfile_v1"));!B()&&!r&&!a?setTimeout(()=>S(0),260):r&&!B()&&L()}),o.OneoraOnboarding={open:S,close:()=>F(!0),isDone:B},o.OneoraPersonalization={PERSONAS:d,FONT_SCALES:b,getPersona:w,setPersona:_,applyHomePersona:E,getFontScale:x,applyFontScale:h}})(window);
