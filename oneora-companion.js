(function(F){const J="oneoraCompanionData_v1",Y="oneoraSecVault_v1",W="oneoraFinanceRecords_v1",X="oneoraPlannerItems_v1";let h="hub",P="hub",D="hub",T="hub",L="invoice",I=null,A=null,j=null;function m(e){return String(e!=null?e:"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function $(){const e=new Date,s=String(e.getMonth()+1).padStart(2,"0"),i=String(e.getDate()).padStart(2,"0");return`${e.getFullYear()}-${s}-${i}`}function q(e){return`${e}_${Date.now()}_${Math.random().toString(36).slice(2,7)}`}function B(e,s,i="info"){F.utils&&typeof F.utils.showToast=="function"&&F.utils.showToast(e,s,i)}function Z(){return{shopping:[],birthdays:[],routines:[],routineChecks:{},exercises:[],exerciseChecks:{},sleepLogs:[],medicines:[],medicineChecks:{},goals:[]}}function w(){try{const e=JSON.parse(localStorage.getItem(J)||"");if(e&&typeof e=="object")return Object.assign(Z(),e)}catch(e){}return Z()}function E(e){try{localStorage.setItem(J,JSON.stringify(e))}catch(s){}document.dispatchEvent(new CustomEvent("oneora:companionchange"))}function K(e){const s=new Uint8Array(e);let i="";for(let r=0;r<s.length;r++)i+=String.fromCharCode(s[r]);return btoa(i)}function z(e){const s=atob(e),i=new Uint8Array(s.length);for(let r=0;r<s.length;r++)i[r]=s.charCodeAt(r);return i}async function ee(e,s){const i=new TextEncoder,r=await crypto.subtle.importKey("raw",i.encode(e),{name:"PBKDF2"},!1,["deriveKey"]);return crypto.subtle.deriveKey({name:"PBKDF2",salt:s,iterations:12e4,hash:"SHA-256"},r,{name:"AES-GCM",length:256},!1,["encrypt","decrypt"])}async function _(e,s,i){const r=crypto.getRandomValues(new Uint8Array(12)),p=new TextEncoder().encode(JSON.stringify(i)),f=await crypto.subtle.encrypt({name:"AES-GCM",iv:r},e,p),l={v:1,alg:"AES-256-GCM",kdf:"PBKDF2-SHA256-120000",salt:s,iv:K(r),ct:K(f),updatedAt:Date.now()};localStorage.setItem(Y,JSON.stringify(l)),document.dispatchEvent(new CustomEvent("oneora:companionchange"))}async function re(e){const s=localStorage.getItem(Y);if(!s)return null;const i=JSON.parse(s),r=z(i.salt),p=await ee(e,r),f=z(i.iv),l=z(i.ct),u=await crypto.subtle.decrypt({name:"AES-GCM",iv:f},p,l),a=JSON.parse(new TextDecoder().decode(u));return I=p,j=i.salt,A={passwords:Array.isArray(a.passwords)?a.passwords:[],notes:Array.isArray(a.notes)?a.notes:[]},A}function le(e=16){const s="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*?",i=new Uint32Array(e);crypto.getRandomValues(i);let r="";for(let p=0;p<e;p++)r+=s[i[p]%s.length];return r}function Q(e){if(!e)return 999;const s=e.split("-").map(Number);if(s.length<3)return 999;const i=new Date,r=new Date(i.getFullYear(),i.getMonth(),i.getDate());let p=new Date(i.getFullYear(),s[1]-1,s[2]);return p<r&&(p=new Date(i.getFullYear()+1,s[1]-1,s[2])),Math.round((p-r)/864e5)}function de(e,s){if(!e||!s)return"";const[i,r]=e.split(":").map(Number),[p,f]=s.split(":").map(Number);if([i,r,p,f].some(Number.isNaN))return"";let l=p*60+f-(i*60+r);l<=0&&(l+=1440);const u=Math.floor(l/60),a=l%60;return`${u}h ${a}m`}function ce(e,s){if(!e||e<=0){B("Enter Estimated Prices","Add estimated \u20B9 costs to checked items before logging to Money.","info");return}try{const i=JSON.parse(localStorage.getItem(W)||"[]"),r=Date.now();i.unshift({id:`fin_${r}_shop`,recordType:"tx",txType:"expense",amount:Math.round(e*100)/100,category:"Groceries & Shopping",account:"UPI",dateKey:$(),note:`Shopping list (${s} item${s===1?"":"s"})`,createdAtMs:r,updatedAtMs:r}),localStorage.setItem(W,JSON.stringify(i)),document.dispatchEvent(new CustomEvent("oneora:moneychange")),B("Logged to Money",`\u20B9${e.toLocaleString("en-IN")} added as an expense.`,"success")}catch(i){B("Could Not Log","Please try again.","error")}}function te(e,s,i,r){try{const p=JSON.parse(localStorage.getItem(X)||"[]"),f=Date.now(),l=`pln_${f}_${Math.random().toString(36).slice(2,5)}`,u=String(s||$()).trim(),a=String(i||"09:00").trim(),g=r==="Birthday"?"yearly":r==="Medicine"?"daily":"none",d=`Added from ONEORA ${r||"Companion"}`;if(p.unshift({id:l,kind:"reminder",type:"reminder",title:e,body:d,notes:d,category:r||"Personal",dateKey:u,timeStr:a,priority:"medium",status:"active",completed:!1,repeat:g,createdAtMs:f,updatedAtMs:f}),localStorage.setItem(X,JSON.stringify(p)),document.dispatchEvent(new CustomEvent("oneora:plannerchange")),F.AndroidBridge&&typeof F.AndroidBridge.scheduleReminder=="function"){let t=f+6e4;const n=u.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/),x=a.match(/^(\d{1,2}):(\d{1,2})/);if(n){const v=new Date(Number(n[1]),Number(n[2])-1,Number(n[3]),x?Number(x[1]):9,x?Number(x[2]):0,0,0);Number.isNaN(v.getTime())||(t=v.getTime())}else{const v=new Date(`${u}T${a}:00`);Number.isNaN(v.getTime())||(t=v.getTime())}F.AndroidBridge.scheduleReminder(l,String(e||"ONEORA Reminder"),`ONEORA ${r||""} Reminder`.trim(),Number(t),g)}B("Reminder Scheduled",`"${e}" added to your Planner & Reminders.`,"success")}catch(p){B("Error","Could not create reminder.","error")}}async function pe(e,s){if(!F.PDFLib){B("PDF Engine Loading","Offline PDF engine is not ready yet. Use Print instead.","info");return}try{const{PDFDocument:i,StandardFonts:r,rgb:p}=F.PDFLib,f=await i.create();let l=f.addPage([595.28,841.89]);const u=await f.embedFont(r.Helvetica),a=await f.embedFont(r.HelveticaBold),g=v=>String(v||"").replace(/₹/g,"INR ").replace(/[^\x20-\x7E]/g," ");let d=790;l.drawRectangle({x:42,y:785,width:511,height:34,color:p(.06,.08,.16)}),l.drawText(g(e).slice(0,65),{x:54,y:797,size:13,font:a,color:p(1,1,1)}),d=755;for(const v of s){if(d<60&&(l=f.addPage([595.28,841.89]),d=795),v.type==="hr"){l.drawLine({start:{x:42,y:d+4},end:{x:553,y:d+4},thickness:.7,color:p(.84,.86,.91)}),d-=12;continue}const o=v.bold?a:u,c=v.size||10.5,b=v.accent?p(.45,.34,.91):v.muted?p(.42,.46,.55):p(.09,.11,.18),k=g(v.text).split(/\s+/);let S="";const C=Math.floor(495/(c*.53));for(const M of k)(S+" "+M).trim().length>C&&S?(d<55&&(l=f.addPage([595.28,841.89]),d=795),l.drawText(S,{x:46,y:d,size:c,font:o,color:b}),d-=c+5,S=M):S=(S?S+" ":"")+M;S&&(l.drawText(S,{x:46,y:d,size:c,font:o,color:b}),d-=c+(v.gap||6))}l.drawText("Generated offline with ONEORA Document Templates Studio",{x:46,y:28,size:8.5,font:u,color:p(.5,.54,.62)});const t=await f.save(),n=new Blob([t],{type:"application/pdf"}),x=`ONEORA_${e.replace(/[^A-Za-z0-9]+/g,"_")}_${$()}.pdf`;F.utils&&typeof F.utils.downloadBlob=="function"&&F.utils.downloadBlob(n,x),B("PDF Ready",`${x} created 100% offline.`,"success")}catch(i){B("PDF Export Failed",i instanceof Error?i.message:"Unable to build PDF.","error")}}const G=[{tab:"lifeplus",sub:"shopping",title:"Shopping List",desc:"Groceries & cost check-off",bg:"linear-gradient(135deg,#0284C7,#06B6D4)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>'},{tab:"lifeplus",sub:"birthdays",title:"Birthdays",desc:"Countdown & yearly alerts",bg:"linear-gradient(135deg,#E11D48,#F43F5E)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3"/><path d="M12 8v3"/><path d="M17 8v3"/></svg>'},{tab:"lifeplus",sub:"routine",title:"Daily Routine",desc:"Morning, afternoon & evening",bg:"linear-gradient(135deg,#D97706,#F59E0B)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/></svg>'},{tab:"lifestyle",sub:"exercise",title:"Exercise",desc:"Daily workout & walk log",bg:"linear-gradient(135deg,#059669,#10B981)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14.4 14.4 9.6 9.6"/><path d="M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829z"/></svg>'},{tab:"lifestyle",sub:"medicines",title:"Medicines",desc:"Dose log & daily reminders",bg:"linear-gradient(135deg,#0D9488,#14B8A6)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/></svg>'},{tab:"lifestyle",sub:"sleep",title:"Sleep Notes",desc:"Bedtime, wake & rest quality",bg:"linear-gradient(135deg,#4F46E5,#6366F1)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>'},{tab:"lifestyle",sub:"goals",title:"Personal Goals",desc:"Milestones & progress slider",bg:"linear-gradient(135deg,#7C3AED,#A855F7)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>'},{tab:"doctemplates",sub:"",title:"Doc Templates",desc:"Invoice, Resume, Receipt PDF",bg:"linear-gradient(135deg,#2563EB,#3B82F6)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/></svg>'},{tab:"securityplus",sub:"",title:"Password Vault",desc:"AES-256 passwords & notes",bg:"linear-gradient(135deg,#5B3FD0,#7C5CFF)",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>'}];function ue(){return T==="lifeplus"?"\u2190 Life+":T==="lifestyle"?"\u2190 Wellness":"\u2190 Companion & Wellness"}function xe(){if(h==="doctemplates")return"Doc Templates";if(h==="securityplus")return"Password Vault";const e=h==="lifeplus"?P:h==="lifestyle"?D:"",s=G.find(i=>i.tab===h&&i.sub===e);return s?s.title:"Companion Tool"}function me(){const e=document.getElementById("oneoraCompanionPanel");e&&(h==="lifeplus"?ve(e):h==="doctemplates"?fe(e):h==="lifestyle"?ye(e):h==="securityplus"&&he(e))}function be(e,s,i){return`
      <div class="space-y-4 pb-6">
        <header>
          <h2 class="text-[28px] sm:text-[32px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF] tracking-tight leading-tight">${e}</h2>
          <p class="text-[13px] font-semibold text-[#5C506B] dark:text-[#C5B9DA] mt-1">${s}</p>
        </header>
        <div class="oneora-tile-hub-grid is-wide-desktop">
          ${i.map(r=>`
            <button type="button" data-comp-tile-tab="${r.tab}" data-comp-tile-sub="${r.sub}" class="oneora-tile-hub-card">
              <div class="oneora-tile-hub-icon" style="background:${r.bg}">${r.icon}</div>
              <div class="oneora-tile-hub-title">${m(r.title)}</div>
              <div class="oneora-tile-hub-desc">${m(r.desc)}</div>
            </button>
          `).join("")}
        </div>
      </div>
    `}function R(e,s){var p,f;const i=document.getElementById("oneoraCompanionRoot");if(!i)return;if(e===""||e===null?(h="hub",P="hub",D="hub",T="hub"):e&&["hub","lifeplus","doctemplates","lifestyle","securityplus"].includes(e)&&(h=e,e==="lifeplus"?(P=s&&["shopping","birthdays","routine"].includes(s)?s:"hub",T=P==="hub"?"hub":"lifeplus"):e==="lifestyle"?(D=s&&["exercise","medicines","sleep","goals"].includes(s)?s:"hub",T=D==="hub"?"hub":"lifestyle"):T="hub"),h==="hub"||h==="lifeplus"&&P==="hub"||h==="lifestyle"&&D==="hub"){const l=h==="lifeplus"?G.filter(g=>g.tab==="lifeplus"):h==="lifestyle"?G.filter(g=>g.tab==="lifestyle"):G,u=h==="lifeplus"?"Life+ Hub":h==="lifestyle"?"Wellness Hub":"Life &amp; Wellness",a=h==="lifeplus"?"Shopping lists, birthday countdowns &amp; daily routines.":h==="lifestyle"?"Exercise, medicines, sleep notes &amp; personal goals.":"Pick a tool for routines, wellness, templates or passwords.";i.innerHTML=`
        <div class="space-y-4">
          ${h!=="hub"?`
            <div class="oneora-subscreen-bar">
              <button type="button" id="compBackToRootHubBtn" class="oneora-subscreen-back">\u2190 All Companion</button>
              <span class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">${u}</span>
            </div>`:""}
          ${be(u,a,l)}
        </div>
      `,(p=i.querySelector("#compBackToRootHubBtn"))==null||p.addEventListener("click",()=>R("hub")),i.querySelectorAll("[data-comp-tile-tab]").forEach(g=>{g.addEventListener("click",()=>{const d=g.getAttribute("data-comp-tile-tab"),t=g.getAttribute("data-comp-tile-sub")||"";T=h==="lifeplus"||h==="lifestyle"?h:"hub",h=d,d==="lifeplus"&&(P=t||"shopping"),d==="lifestyle"&&(D=t||"exercise"),R()})});return}i.innerHTML=`
      <div class="space-y-4 pb-6">
        <div class="oneora-subscreen-bar">
          <button type="button" id="compBackHubBtn" class="oneora-subscreen-back">${ue()}</button>
          <span class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">${m(xe())}</span>
        </div>
        <div id="oneoraCompanionPanel"></div>
      </div>
    `,(f=i.querySelector("#compBackHubBtn"))==null||f.addEventListener("click",()=>se()),me()}function se(){if(h==="lifeplus"&&P!=="hub"&&T==="lifeplus"){P="hub",R();return}if(h==="lifestyle"&&D!=="hub"&&T==="lifestyle"){D="hub",R();return}h="hub",P="hub",D="hub",T="hub",R()}function ve(e){e.innerHTML='<div id="compLifePlusBody"></div>';const s=()=>{var i,r,p,f,l;const u=e.querySelector("#compLifePlusBody");if(!u)return;const a=w(),g=$(),d=new Set(a.routineChecks[g]||[]),t=a.shopping.filter(o=>o.done&&Number(o.price)>0).reduce((o,c)=>o+Number(c.price||0),0),n=a.shopping.filter(o=>o.done).length,x=[...a.birthdays].sort((o,c)=>Q(o.date)-Q(c.date)),v=a.routines.length?Math.round(a.routines.filter(o=>d.has(o.id)).length/a.routines.length*100):0;P==="shopping"?u.innerHTML=`
          <div class="oneora-surface p-5 space-y-4">
            <div class="flex items-center justify-between gap-2">
              <div>
                <h3 class="text-base font-bold text-[#171B2C] dark:text-[#F5F6FC]">Shopping List</h3>
                <p class="text-xs text-[#777F91] dark:text-[#A5ADC2]">Track groceries &amp; essentials, then optionally log spent total to Money.</p>
              </div>
              <span class="text-xs font-bold text-[#7457E8] dark:text-[#B4A5FF] tabular-nums">${a.shopping.filter(o=>!o.done).length} left</span>
            </div>

            <form id="compShopForm" class="grid grid-cols-12 gap-2">
              <input type="text" id="compShopName" required placeholder="Item (e.g. Milk, Rice)" class="col-span-6 oneora-input text-xs" />
              <input type="text" id="compShopQty" placeholder="Qty" class="col-span-3 oneora-input text-xs" />
              <input type="number" id="compShopPrice" min="0" step="1" placeholder="\u20B9 Est." class="col-span-3 oneora-input text-xs" />
              <button type="submit" class="col-span-12 oneora-btn-primary text-xs">Add to Shopping List</button>
            </form>

            <div class="space-y-2 max-h-72 overflow-y-auto pr-0.5">
              ${a.shopping.length?a.shopping.map(o=>`
                <div class="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F6F7FB] dark:bg-[#1D2540]/70 border border-[#E8EAF2] dark:border-[#232C4A]">
                  <label class="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
                    <input type="checkbox" data-shop-toggle="${o.id}" ${o.done?"checked":""} class="w-4 h-4 rounded accent-[#7457E8]" />
                    <span class="text-xs font-semibold truncate ${o.done?"line-through text-[#777F91]":"text-[#171B2C] dark:text-[#F5F6FC]"}">${m(o.name)}${o.qty?` \xB7 ${m(o.qty)}`:""}</span>
                  </label>
                  <div class="flex items-center gap-2 shrink-0">
                    ${Number(o.price)>0?`<span class="text-xs font-bold text-[#171B2C] dark:text-[#F5F6FC] tabular-nums">\u20B9${Number(o.price).toLocaleString("en-IN")}</span>`:""}
                    <button type="button" data-shop-del="${o.id}" class="text-xs text-[#777F91] hover:text-rose-600 px-1.5 py-1">\u2715</button>
                  </div>
                </div>
              `).join(""):`
                <div class="oneora-empty-state py-6">
                  <p class="text-xs font-semibold text-[#171B2C] dark:text-[#F5F6FC]">Your shopping list is empty</p>
                  <p class="text-[11px] text-[#777F91] dark:text-[#A5ADC2] mt-1">Add groceries, medicine, or household items above.</p>
                </div>
              `}
            </div>

            ${n>0?`
              <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E8EAF2] dark:border-[#232C4A]">
                <button type="button" id="compShopLogMoneyBtn" class="oneora-btn-secondary text-xs">Log \u20B9${t.toLocaleString("en-IN")} to Money</button>
                <button type="button" id="compShopClearDoneBtn" class="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline px-2 py-1">Clear Purchased (${n})</button>
              </div>
            `:""}
          </div>
        `:P==="birthdays"?u.innerHTML=`
          <div class="oneora-surface p-5 space-y-4">
            <div class="flex items-center justify-between gap-2">
              <div>
                <h3 class="text-base font-bold text-[#171B2C] dark:text-[#F5F6FC]">Birthdays &amp; Anniversaries</h3>
                <p class="text-xs text-[#777F91] dark:text-[#A5ADC2]">Never miss a special day with live countdowns &amp; planner alerts.</p>
              </div>
              <span class="text-xs font-bold text-[#7457E8] dark:text-[#B4A5FF] tabular-nums">${x.length} saved</span>
            </div>

            <form id="compBdayForm" class="grid grid-cols-12 gap-2">
              <input type="text" id="compBdayName" required placeholder="Person / Event Name" class="col-span-12 sm:col-span-6 oneora-input text-xs" />
              <input type="date" id="compBdayDate" required class="col-span-12 sm:col-span-6 oneora-input text-xs" />
              <select id="compBdayType" class="col-span-5 oneora-input text-xs">
                <option value="" disabled>Select occasion...</option>
                <option value="Birthday" selected>Birthday</option>
                <option value="Anniversary">Anniversary</option>
                <option value="Special Day">Special Day</option>
              </select>
              <input type="text" id="compBdayNote" placeholder="Gift idea or relation" class="col-span-7 oneora-input text-xs" />
              <button type="submit" class="col-span-12 oneora-btn-primary text-xs">Save Special Date</button>
            </form>

            <div class="space-y-2 max-h-72 overflow-y-auto pr-0.5">
              ${x.length?x.map(o=>{const c=Q(o.date),b=c===0?"Today!":c===1?"Tomorrow":`In ${c} days`;return`
                  <div class="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F6F7FB] dark:bg-[#1D2540]/70 border border-[#E8EAF2] dark:border-[#232C4A]">
                    <div class="min-w-0">
                      <p class="text-xs font-bold text-[#171B2C] dark:text-[#F5F6FC] truncate">${m(o.name)} <span class="font-medium text-[#777F91]">\xB7 ${m(o.type)}</span></p>
                      <p class="text-[11px] text-[#777F91] dark:text-[#A5ADC2] tabular-nums mt-0.5">${m(o.date)}${o.note?` \xB7 ${m(o.note)}`:""}</p>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                      <span class="text-[11px] font-bold px-2 py-1 rounded-lg ${c<=7?"bg-[#7457E8]/15 text-[#7457E8] dark:text-[#C4B5FD]":"bg-white dark:bg-[#151B2F] text-[#777F91]"} tabular-nums">${b}</span>
                      <button type="button" data-bday-remind="${o.id}" class="text-[11px] font-bold px-2 py-1 rounded-lg border border-[#E8EAF2] dark:border-[#232C4A] text-[#171B2C] dark:text-[#F5F6FC] hover:border-[#7457E8]" title="Add Yearly Reminder">+ Alert</button>
                      <button type="button" data-bday-del="${o.id}" class="text-xs text-[#777F91] hover:text-rose-600 px-1">\u2715</button>
                    </div>
                  </div>
                `}).join(""):`
                <div class="oneora-empty-state py-6">
                  <p class="text-xs font-semibold text-[#171B2C] dark:text-[#F5F6FC]">No birthdays or anniversaries yet</p>
                  <p class="text-[11px] text-[#777F91] dark:text-[#A5ADC2] mt-1">Add family &amp; friend dates to see live countdowns.</p>
                </div>
              `}
            </div>
          </div>
        `:u.innerHTML=`
          <div class="oneora-surface p-5 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-base font-bold text-[#171B2C] dark:text-[#F5F6FC]">Daily Routine Manager</h3>
                <p class="text-xs text-[#777F91] dark:text-[#A5ADC2]">Build a calm morning, afternoon, and evening routine with daily check-ins.</p>
              </div>
              <div class="text-right">
                <span class="text-sm font-extrabold text-[#7457E8] dark:text-[#B4A5FF] tabular-nums">${v}% today</span>
              </div>
            </div>

            <div class="w-full h-2 rounded-full bg-[#E8EAF2] dark:bg-[#232C4A] overflow-hidden">
              <div class="h-full rounded-full bg-[#7457E8] transition-all" style="width:${v}%"></div>
            </div>

            <form id="compRoutineForm" class="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input type="text" id="compRoutineTitle" required placeholder="Routine step (e.g. Morning walk, Read 15 mins)" class="sm:col-span-6 oneora-input text-xs" />
              <select id="compRoutineBlock" class="sm:col-span-3 oneora-input text-xs">
                <option value="" disabled>Time of day...</option>
                <option value="Morning" selected>Morning</option>
                <option value="Afternoon">Afternoon</option>
                <option value="Evening">Evening</option>
              </select>
              <input type="time" id="compRoutineTime" value="07:00" class="sm:col-span-2 oneora-input text-xs" />
              <button type="submit" class="sm:col-span-1 oneora-btn-primary text-xs">Add</button>
            </form>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
              ${["Morning","Afternoon","Evening"].map(o=>{const c=a.routines.filter(b=>b.block===o);return`
                  <div class="p-3.5 rounded-2xl bg-[#F6F7FB] dark:bg-[#1D2540]/60 border border-[#E8EAF2] dark:border-[#232C4A] space-y-2">
                    <h4 class="text-xs font-bold text-[#171B2C] dark:text-[#F5F6FC]">${o}</h4>
                    ${c.length?c.map(b=>{const y=d.has(b.id);return`
                        <div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-white dark:bg-[#151B2F] border border-[#E8EAF2] dark:border-[#232C4A]">
                          <label class="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                            <input type="checkbox" data-routine-toggle="${b.id}" ${y?"checked":""} class="w-4 h-4 rounded accent-[#7457E8]" />
                            <span class="text-xs font-medium truncate ${y?"line-through text-[#777F91]":"text-[#171B2C] dark:text-[#F5F6FC]"}">${m(b.title)}</span>
                          </label>
                          <span class="text-[10px] font-semibold text-[#777F91] tabular-nums">${m(b.time||"")}</span>
                          <button type="button" data-routine-del="${b.id}" class="text-xs text-[#777F91] hover:text-rose-600 px-1">\u2715</button>
                        </div>
                      `}).join(""):`<p class="text-[11px] text-[#777F91] dark:text-[#A5ADC2]">No ${o.toLowerCase()} steps yet.</p>`}
                  </div>
                `}).join("")}
            </div>
          </div>
        `,(i=u.querySelector("#compShopForm"))==null||i.addEventListener("submit",o=>{o.preventDefault();const c=u.querySelector("#compShopName").value.trim();if(!c)return;const b=w();b.shopping.unshift({id:q("shop"),name:c,qty:u.querySelector("#compShopQty").value.trim(),price:Number(u.querySelector("#compShopPrice").value||0),done:!1}),E(b),s()}),u.querySelectorAll("[data-shop-toggle]").forEach(o=>{o.addEventListener("change",()=>{const c=o.getAttribute("data-shop-toggle"),b=w(),y=b.shopping.find(k=>k.id===c);y&&(y.done=o.checked),E(b),s()})}),u.querySelectorAll("[data-shop-del]").forEach(o=>{o.addEventListener("click",()=>{const c=o.getAttribute("data-shop-del"),b=w();b.shopping=b.shopping.filter(y=>y.id!==c),E(b),s()})}),(r=u.querySelector("#compShopLogMoneyBtn"))==null||r.addEventListener("click",()=>{ce(t,n)}),(p=u.querySelector("#compShopClearDoneBtn"))==null||p.addEventListener("click",()=>{const o=w();o.shopping=o.shopping.filter(c=>!c.done),E(o),s()}),(f=u.querySelector("#compBdayForm"))==null||f.addEventListener("submit",o=>{o.preventDefault();const c=u.querySelector("#compBdayName").value.trim(),b=u.querySelector("#compBdayDate").value;if(!c||!b)return;const y=w();y.birthdays.push({id:q("bday"),name:c,date:b,type:u.querySelector("#compBdayType").value,note:u.querySelector("#compBdayNote").value.trim()}),E(y),s()}),u.querySelectorAll("[data-bday-remind]").forEach(o=>{o.addEventListener("click",()=>{const c=w().birthdays.find(C=>C.id===o.getAttribute("data-bday-remind"));if(!c)return;const b=c.date.split("-"),y=new Date;let k=y.getFullYear();new Date(k,Number(b[1])-1,Number(b[2]))<new Date(y.getFullYear(),y.getMonth(),y.getDate())&&(k+=1),te(`${c.name}'s ${c.type}`,`${k}-${b[1]}-${b[2]}`,"09:00","Birthday")})}),u.querySelectorAll("[data-bday-del]").forEach(o=>{o.addEventListener("click",()=>{const c=w();c.birthdays=c.birthdays.filter(b=>b.id!==o.getAttribute("data-bday-del")),E(c),s()})}),(l=u.querySelector("#compRoutineForm"))==null||l.addEventListener("submit",o=>{o.preventDefault();const c=u.querySelector("#compRoutineTitle").value.trim();if(!c)return;const b=w();b.routines.push({id:q("rtn"),title:c,block:u.querySelector("#compRoutineBlock").value,time:u.querySelector("#compRoutineTime").value}),E(b),s()}),u.querySelectorAll("[data-routine-toggle]").forEach(o=>{o.addEventListener("change",()=>{const c=o.getAttribute("data-routine-toggle"),b=w(),y=new Set(b.routineChecks[g]||[]);o.checked?y.add(c):y.delete(c),b.routineChecks[g]=Array.from(y),E(b),s()})}),u.querySelectorAll("[data-routine-del]").forEach(o=>{o.addEventListener("click",()=>{const c=w();c.routines=c.routines.filter(b=>b.id!==o.getAttribute("data-routine-del")),E(c),s()})})};s()}function fe(e){var s,i;const r=[{id:"invoice",label:"Invoice"},{id:"resume",label:"Resume"},{id:"quotation",label:"Quotation"},{id:"receipt",label:"Receipt"},{id:"letter",label:"Official Letter"}];let p="";if(L==="invoice"||L==="quotation"){const a=L==="invoice";p=`
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Your Business / Name</label>
            <input type="text" id="dtBiz" value="ONEORA Studio" class="oneora-input text-xs" />
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Client / Customer Name</label>
            <input type="text" id="dtClient" placeholder="Client name or company" class="oneora-input text-xs" />
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">${a?"Invoice Number":"Quotation Number"}</label>
            <input type="text" id="dtNum" value="${a?"INV-2026-001":"QTN-2026-001"}" class="oneora-input text-xs" />
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">GST % (0 for No GST)</label>
            <input type="number" id="dtGst" value="18" min="0" max="28" class="oneora-input text-xs" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Items (One per line: Description | Qty | Rate \u20B9)</label>
            <textarea id="dtItems" rows="4" class="oneora-input text-xs font-mono">Design &amp; Consulting | 1 | 5000
Document Processing | 2 | 1200</textarea>
          </div>
          <div class="sm:col-span-2">
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Payment / Terms Note</label>
            <input type="text" id="dtNote" value="Payment via UPI / Bank Transfer within 7 days. Thank you!" class="oneora-input text-xs" />
          </div>
        </div>
      `}else L==="resume"?p=`
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Full Name</label>
            <input type="text" id="dtName" placeholder="e.g. Ananya Sen" class="oneora-input text-xs" />
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Target Role / Title</label>
            <input type="text" id="dtRole" placeholder="e.g. Software Engineer" class="oneora-input text-xs" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Contact (Phone \xB7 Email \xB7 City)</label>
            <input type="text" id="dtContact" placeholder="+91 98XXXXXXXX \xB7 name@email.com \xB7 Kolkata, India" class="oneora-input text-xs" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Professional Summary</label>
            <textarea id="dtSummary" rows="2" placeholder="2-3 lines summarizing your strengths and experience..." class="oneora-input text-xs"></textarea>
          </div>
          <div class="sm:col-span-2">
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Work Experience / Projects</label>
            <textarea id="dtExp" rows="3" placeholder="Company / Project \u2014 Role (Year): Key achievement..." class="oneora-input text-xs"></textarea>
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Education</label>
            <textarea id="dtEdu" rows="2" placeholder="B.Tech / B.Sc \u2014 University (Year)" class="oneora-input text-xs"></textarea>
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Key Skills</label>
            <textarea id="dtSkills" rows="2" placeholder="JavaScript, Excel, Communication, Accounting..." class="oneora-input text-xs"></textarea>
          </div>
        </div>
      `:L==="receipt"?p=`
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Receipt Number</label>
            <input type="text" id="dtRecNo" value="RCPT-${Date.now().toString().slice(-4)}" class="oneora-input text-xs" />
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Date</label>
            <input type="date" id="dtRecDate" value="${$()}" class="oneora-input text-xs" />
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Received From</label>
            <input type="text" id="dtRecFrom" placeholder="Payer full name" class="oneora-input text-xs" />
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Amount Received (\u20B9)</label>
            <input type="number" id="dtRecAmt" placeholder="e.g. 2500" class="oneora-input text-xs" />
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Payment Mode</label>
            <select id="dtRecMode" class="oneora-input text-xs">
              <option value="" disabled>Select payment mode...</option>
              <option value="UPI" selected>UPI</option>
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cheque">Cheque</option>
            </select>
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Received By / Issuer</label>
            <input type="text" id="dtRecBy" placeholder="Your name or business" class="oneora-input text-xs" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Purpose / Description</label>
            <input type="text" id="dtRecPurpose" placeholder="e.g. Monthly Rent / Tuition Fee / Service Payment" class="oneora-input text-xs" />
          </div>
        </div>
      `:p=`
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">From (Sender Name &amp; Address)</label>
            <input type="text" id="dtLetFrom" placeholder="Your name &amp; city" class="oneora-input text-xs" />
          </div>
          <div>
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">To (Recipient / Authority)</label>
            <input type="text" id="dtLetTo" placeholder="The Branch Manager / Principal / HR" class="oneora-input text-xs" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Subject</label>
            <input type="text" id="dtLetSub" placeholder="Application for ..." class="oneora-input text-xs" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-[11px] font-semibold text-[#777F91] mb-1">Letter Body</label>
            <textarea id="dtLetBody" rows="5" placeholder="Respected Sir/Madam,&#10;&#10;I am writing to kindly request..." class="oneora-input text-xs"></textarea>
          </div>
        </div>
      `;e.innerHTML=`
      <div class="oneora-surface p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-base font-bold text-[#171B2C] dark:text-[#F5F6FC]">Document Templates Studio</h3>
            <p class="text-xs text-[#777F91] dark:text-[#A5ADC2]">Build clean A4 documents offline and export straight to PDF.</p>
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${r.map(a=>`
              <button type="button" data-dt-type="${a.id}" class="px-3 py-1.5 rounded-xl text-xs font-semibold min-h-[36px] transition ${L===a.id?"bg-[#7457E8] text-white":"bg-[#F6F7FB] dark:bg-[#1D2540] text-[#171B2C] dark:text-[#F5F6FC] border border-[#E8EAF2] dark:border-[#232C4A]"}">${a.label}</button>
            `).join("")}
          </div>
        </div>

        ${p}

        <div class="p-4 rounded-2xl bg-[#F6F7FB] dark:bg-[#1D2540]/60 border border-[#E8EAF2] dark:border-[#232C4A]">
          <p class="text-[11px] font-bold uppercase tracking-wider text-[#777F91] mb-2">Live Preview</p>
          <div id="dtPreviewBox" class="p-5 rounded-xl bg-white text-[#171B2C] border border-[#E8EAF2] text-xs space-y-2 shadow-xs"></div>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button type="button" id="dtExportPdfBtn" class="oneora-btn-primary text-xs">Export A4 PDF (Offline)</button>
          <button type="button" id="dtPrintBtn" class="oneora-btn-secondary text-xs">Print Document</button>
        </div>
      </div>
    `,e.querySelectorAll("[data-dt-type]").forEach(a=>{a.addEventListener("click",()=>{L=a.getAttribute("data-dt-type"),R()})});function f(){const a=o=>{var c;return(((c=e.querySelector("#"+o))==null?void 0:c.value)||"").trim()};if(L==="invoice"||L==="quotation"){const o=L==="invoice",c=a("dtBiz")||"Your Business",b=a("dtClient")||"Valued Client",y=a("dtNum")||(o?"INV-001":"QTN-001"),k=Math.max(0,Number(a("dtGst")||0)),S=a("dtItems").split(`
`).map(N=>N.trim()).filter(Boolean);let C=0;const M=S.map(N=>{const[ke,Ee,Se]=N.split("|").map(Ae=>(Ae||"").trim()),ae=Math.max(1,Number(Ee||1)),ne=Math.max(0,Number(Se||0)),ie=ae*ne;return C+=ie,{desc:ke||"Item",qty:ae,rate:ne,total:ie}}),V=Math.round(C*(k/100)*100)/100,oe=C+V,U=a("dtNote"),Fe=[{text:`${c} \u2014 ${o?"TAX INVOICE":"QUOTATION"}`,bold:!0,size:13},{text:`${o?"Invoice":"Quote"} #: ${y}   |   Date: ${$()}`,muted:!0},{text:`Bill To: ${b}`,bold:!0},{type:"hr"},...M.map(N=>({text:`${N.desc}   (Qty ${N.qty} x INR ${N.rate.toLocaleString("en-IN")})  =  INR ${N.total.toLocaleString("en-IN")}`})),{type:"hr"},{text:`Subtotal: INR ${C.toLocaleString("en-IN")}`,bold:!0},...k>0?[{text:`GST (${k}%): INR ${V.toLocaleString("en-IN")}`}]:[],{text:`Grand Total: INR ${oe.toLocaleString("en-IN")}`,bold:!0,size:12.5,accent:!0},...U?[{type:"hr"},{text:`Notes: ${U}`,muted:!0}]:[]],we=`
          <div class="flex justify-between items-start border-b border-slate-200 pb-2">
            <div><div class="text-sm font-extrabold">${m(c)}</div><div class="text-[11px] text-slate-500">To: ${m(b)}</div></div>
            <div class="text-right"><div class="text-xs font-bold text-[#7457E8]">${o?"INVOICE":"QUOTATION"}</div><div class="text-[11px] tabular-nums text-slate-500">${m(y)} \xB7 ${$()}</div></div>
          </div>
          <div class="space-y-1 pt-1">
            ${M.map(N=>`<div class="flex justify-between tabular-nums"><span>${m(N.desc)} \xD7 ${N.qty}</span><span class="font-semibold">\u20B9${N.total.toLocaleString("en-IN")}</span></div>`).join("")}
          </div>
          <div class="border-t border-slate-200 pt-2 space-y-0.5 text-right tabular-nums">
            <div class="text-slate-600">Subtotal: \u20B9${C.toLocaleString("en-IN")}</div>
            ${k>0?`<div class="text-slate-600">GST (${k}%): \u20B9${V.toLocaleString("en-IN")}</div>`:""}
            <div class="text-sm font-extrabold text-[#10152A]">Total: \u20B9${oe.toLocaleString("en-IN")}</div>
          </div>
          ${U?`<p class="text-[11px] text-slate-500 pt-1">${m(U)}</p>`:""}
        `;return{title:`${o?"Invoice":"Quotation"}_${y}`,pdfLines:Fe,html:we}}if(L==="resume"){const o=a("dtName")||"Your Full Name",c=a("dtRole")||"Professional Title",b=a("dtContact")||"Phone \xB7 Email \xB7 City",y=a("dtSummary"),k=a("dtExp"),S=a("dtEdu"),C=a("dtSkills"),M=[{text:o,bold:!0,size:15},{text:c,bold:!0,accent:!0,size:11.5},{text:b,muted:!0},{type:"hr"},...y?[{text:"PROFESSIONAL SUMMARY",bold:!0,accent:!0},{text:y,gap:10}]:[],...k?[{text:"EXPERIENCE & PROJECTS",bold:!0,accent:!0},{text:k,gap:10}]:[],...S?[{text:"EDUCATION",bold:!0,accent:!0},{text:S,gap:10}]:[],...C?[{text:"KEY SKILLS",bold:!0,accent:!0},{text:C}]:[]],V=`
          <div class="border-b border-slate-200 pb-2">
            <div class="text-base font-extrabold">${m(o)}</div>
            <div class="text-xs font-bold text-[#7457E8]">${m(c)}</div>
            <div class="text-[11px] text-slate-500 mt-0.5">${m(b)}</div>
          </div>
          ${y?`<div><div class="text-[10px] font-bold uppercase text-slate-500">Summary</div><p class="mt-0.5 whitespace-pre-line">${m(y)}</p></div>`:""}
          ${k?`<div><div class="text-[10px] font-bold uppercase text-slate-500">Experience</div><p class="mt-0.5 whitespace-pre-line">${m(k)}</p></div>`:""}
          ${S?`<div><div class="text-[10px] font-bold uppercase text-slate-500">Education</div><p class="mt-0.5 whitespace-pre-line">${m(S)}</p></div>`:""}
          ${C?`<div><div class="text-[10px] font-bold uppercase text-slate-500">Skills</div><p class="mt-0.5">${m(C)}</p></div>`:""}
        `;return{title:`Resume_${o}`,pdfLines:M,html:V}}if(L==="receipt"){const o=a("dtRecNo")||"RCPT-001",c=a("dtRecDate")||$(),b=a("dtRecFrom")||"Payer Name",y=Number(a("dtRecAmt")||0),k=a("dtRecMode")||"UPI",S=a("dtRecBy")||"Authorized Signatory",C=a("dtRecPurpose")||"Payment Received",M=[{text:`PAYMENT RECEIPT (${o})`,bold:!0,size:14},{text:`Date: ${c}`,muted:!0},{type:"hr"},{text:`Received with thanks from: ${b}`,bold:!0},{text:`Sum of: INR ${y.toLocaleString("en-IN")}`,bold:!0,size:13,accent:!0},{text:`Payment Mode: ${k}`},{text:`Towards: ${C}`,gap:14},{type:"hr"},{text:`Received By: ${S}`,bold:!0}],V=`
          <div class="flex justify-between border-b border-slate-200 pb-2">
            <span class="font-extrabold">PAYMENT RECEIPT</span>
            <span class="text-slate-500 tabular-nums">${m(o)} \xB7 ${m(c)}</span>
          </div>
          <p>Received with thanks from <strong>${m(b)}</strong> the sum of <strong class="text-[#7457E8] tabular-nums">\u20B9${y.toLocaleString("en-IN")}</strong> via <strong>${m(k)}</strong>.</p>
          <p class="text-slate-600">Purpose: ${m(C)}</p>
          <div class="pt-3 text-right text-[11px] font-bold">Authorized By: ${m(S)}</div>
        `;return{title:`Receipt_${o}`,pdfLines:M,html:V}}const g=a("dtLetFrom")||"Sender Name",d=a("dtLetTo")||"Recipient",t=a("dtLetSub")||"Official Request",n=a("dtLetBody")||`Respected Sir/Madam,

Please enter your letter content above.`,x=[{text:`Date: ${$()}`,muted:!0},{text:`From: ${g}`,bold:!0},{text:`To: ${d}`,bold:!0,gap:10},{text:`Subject: ${t}`,bold:!0,accent:!0,gap:10},{type:"hr"},...n.split(`
`).map(o=>({text:o||" "})),{text:`Sincerely, ${g}`,bold:!0,gap:12}],v=`
        <div class="text-[11px] text-slate-500">Date: ${$()}</div>
        <div><strong>From:</strong> ${m(g)}</div>
        <div><strong>To:</strong> ${m(d)}</div>
        <div class="font-bold text-[#7457E8] pt-1">Subject: ${m(t)}</div>
        <div class="whitespace-pre-line border-t border-slate-200 pt-2 leading-relaxed">${m(n)}</div>
        <div class="pt-2 font-bold">Sincerely, ${m(g)}</div>
      `;return{title:`Letter_${t.slice(0,24)}`,pdfLines:x,html:v}}const l=e.querySelector("#dtPreviewBox"),u=()=>{l&&(l.innerHTML=f().html)};u(),e.querySelectorAll("input, textarea, select").forEach(a=>a.addEventListener("input",u)),(s=e.querySelector("#dtExportPdfBtn"))==null||s.addEventListener("click",()=>{const a=f();pe(a.title,a.pdfLines)}),(i=e.querySelector("#dtPrintBtn"))==null||i.addEventListener("click",()=>{F.AndroidBridge&&typeof F.AndroidBridge.printDocument=="function"?F.AndroidBridge.printDocument():window.print()})}function ye(e){e.innerHTML='<div id="compLifestyleBody"></div>';const s=()=>{var i,r,p,f;const l=e.querySelector("#compLifestyleBody");if(!l)return;const u=w(),a=$(),g=new Set(u.exerciseChecks[a]||[]),d=new Set(u.medicineChecks[a]||[]);D==="exercise"?l.innerHTML=`
          <div class="oneora-surface p-5 space-y-4">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-base font-bold text-[#171B2C] dark:text-[#F5F6FC]">Exercise Checklist</h3>
                <p class="text-xs text-[#777F91] dark:text-[#A5ADC2]">Track daily movement, walking, yoga, or home workouts.</p>
              </div>
              <span class="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">${g.size}/${u.exercises.length} done</span>
            </div>

            <form id="compExForm" class="flex gap-2">
              <input type="text" id="compExName" required placeholder="e.g. 30 min Brisk Walk" class="flex-1 oneora-input text-xs" />
              <button type="submit" class="oneora-btn-primary text-xs px-4">Add</button>
            </form>

            <div class="space-y-2">
              ${u.exercises.length?u.exercises.map(t=>{const n=g.has(t.id);return`
                  <div class="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F6F7FB] dark:bg-[#1D2540]/70 border border-[#E8EAF2] dark:border-[#232C4A]">
                    <label class="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
                      <input type="checkbox" data-ex-toggle="${t.id}" ${n?"checked":""} class="w-4 h-4 rounded accent-[#7457E8]" />
                      <span class="text-xs font-semibold truncate ${n?"line-through text-[#777F91]":"text-[#171B2C] dark:text-[#F5F6FC]"}">${m(t.name)}</span>
                    </label>
                    <button type="button" data-ex-del="${t.id}" class="text-xs text-[#777F91] hover:text-rose-600 px-1.5">\u2715</button>
                  </div>
                `}).join(""):`
                <div class="oneora-empty-state py-5">
                  <p class="text-xs font-semibold text-[#171B2C] dark:text-[#F5F6FC]">No exercises added yet</p>
                  <p class="text-[11px] text-[#777F91] mt-0.5">Add a simple daily movement habit to stay consistent.</p>
                </div>
              `}
            </div>
          </div>
        `:D==="medicines"?l.innerHTML=`
          <div class="oneora-surface p-5 space-y-4">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-base font-bold text-[#171B2C] dark:text-[#F5F6FC]">Medicine Tracker</h3>
                <p class="text-xs text-[#777F91] dark:text-[#A5ADC2]">Log daily doses and schedule planner alerts with one tap.</p>
              </div>
              <span class="text-xs font-bold text-[#7457E8] dark:text-[#B4A5FF] tabular-nums">${d.size}/${u.medicines.length} taken</span>
            </div>

            <form id="compMedForm" class="grid grid-cols-12 gap-2">
              <input type="text" id="compMedName" required placeholder="Medicine name" class="col-span-5 oneora-input text-xs" />
              <input type="text" id="compMedDose" placeholder="Dosage (1 tab)" class="col-span-4 oneora-input text-xs" />
              <input type="time" id="compMedTime" value="08:30" class="col-span-3 oneora-input text-xs" />
              <button type="submit" class="col-span-12 oneora-btn-primary text-xs">Add Medicine</button>
            </form>

            <div class="space-y-2">
              ${u.medicines.length?u.medicines.map(t=>{const n=d.has(t.id);return`
                  <div class="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F6F7FB] dark:bg-[#1D2540]/70 border border-[#E8EAF2] dark:border-[#232C4A]">
                    <label class="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
                      <input type="checkbox" data-med-toggle="${t.id}" ${n?"checked":""} class="w-4 h-4 rounded accent-[#7457E8]" />
                      <div class="min-w-0">
                        <p class="text-xs font-semibold truncate ${n?"line-through text-[#777F91]":"text-[#171B2C] dark:text-[#F5F6FC]"}">${m(t.name)}</p>
                        <p class="text-[11px] text-[#777F91] tabular-nums">${m(t.dose||"Standard dose")} \xB7 ${m(t.time||"")}</p>
                      </div>
                    </label>
                    <div class="flex items-center gap-1.5 shrink-0">
                      <button type="button" data-med-remind="${t.id}" class="text-[11px] font-bold px-2 py-1 rounded-lg border border-[#E8EAF2] dark:border-[#232C4A] text-[#171B2C] dark:text-[#F5F6FC] hover:border-[#7457E8]">+ Alert</button>
                      <button type="button" data-med-del="${t.id}" class="text-xs text-[#777F91] hover:text-rose-600 px-1">\u2715</button>
                    </div>
                  </div>
                `}).join(""):`
                <div class="oneora-empty-state py-5">
                  <p class="text-xs font-semibold text-[#171B2C] dark:text-[#F5F6FC]">No medicines tracked</p>
                  <p class="text-[11px] text-[#777F91] mt-0.5">Add supplements or prescriptions to track daily intake.</p>
                </div>
              `}
            </div>
          </div>
        `:D==="sleep"?l.innerHTML=`
          <div class="oneora-surface p-5 space-y-4">
            <div>
              <h3 class="text-base font-bold text-[#171B2C] dark:text-[#F5F6FC]">Sleep Notes</h3>
              <p class="text-xs text-[#777F91] dark:text-[#A5ADC2]">Record sleep &amp; wake times with automatic duration calculation.</p>
            </div>

            <form id="compSleepForm" class="grid grid-cols-12 gap-2">
              <div class="col-span-4">
                <label class="block text-[10px] font-semibold text-[#777F91] mb-1">Bedtime</label>
                <input type="time" id="compSleepBed" value="23:00" class="oneora-input text-xs" />
              </div>
              <div class="col-span-4">
                <label class="block text-[10px] font-semibold text-[#777F91] mb-1">Wake Time</label>
                <input type="time" id="compSleepWake" value="06:30" class="oneora-input text-xs" />
              </div>
              <div class="col-span-4">
                <label class="block text-[10px] font-semibold text-[#777F91] mb-1">Quality</label>
                <select id="compSleepQual" class="oneora-input text-xs">
                  <option value="" disabled>Sleep quality...</option>
                  <option value="Rested" selected>Rested</option>
                  <option value="Fair">Fair</option>
                  <option value="Tired">Tired</option>
                </select>
              </div>
              <input type="text" id="compSleepNote" placeholder="Optional sleep note..." class="col-span-8 oneora-input text-xs" />
              <button type="submit" class="col-span-4 oneora-btn-primary text-xs">Log Sleep</button>
            </form>

            <div class="space-y-2 max-h-56 overflow-y-auto">
              ${u.sleepLogs.slice(0,7).map(t=>`
                <div class="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F6F7FB] dark:bg-[#1D2540]/70 border border-[#E8EAF2] dark:border-[#232C4A]">
                  <div class="min-w-0">
                    <p class="text-xs font-bold text-[#171B2C] dark:text-[#F5F6FC] tabular-nums">${m(t.duration)} \xB7 <span class="text-[#7457E8] dark:text-[#B4A5FF]">${m(t.quality)}</span></p>
                    <p class="text-[11px] text-[#777F91] tabular-nums">${m(t.date)} (${m(t.bed)} \u2192 ${m(t.wake)})${t.note?` \xB7 ${m(t.note)}`:""}</p>
                  </div>
                  <button type="button" data-sleep-del="${t.id}" class="text-xs text-[#777F91] hover:text-rose-600 px-1.5">\u2715</button>
                </div>
              `).join("")||'<p class="text-xs text-[#777F91] text-center py-4">No sleep logs yet.</p>'}
            </div>
          </div>
        `:l.innerHTML=`
          <div class="oneora-surface p-5 space-y-4">
            <div>
              <h3 class="text-base font-bold text-[#171B2C] dark:text-[#F5F6FC]">Personal Goals</h3>
              <p class="text-xs text-[#777F91] dark:text-[#A5ADC2]">Track study, career, reading, or personal milestones.</p>
            </div>

            <form id="compGoalForm" class="grid grid-cols-12 gap-2">
              <input type="text" id="compGoalTitle" required placeholder="Goal (e.g. Finish Python Course)" class="col-span-12 oneora-input text-xs" />
              <select id="compGoalCategory" class="col-span-12 sm:col-span-6 oneora-input text-xs">
                <option value="" disabled>Select goal category...</option>
                <option value="Study & Exams" selected>Study &amp; Exams</option>
                <option value="Career & Skills">Career &amp; Skills</option>
                <option value="Health & Fitness">Health &amp; Fitness</option>
                <option value="Finance & Savings">Finance &amp; Savings</option>
                <option value="Reading & Habits">Reading &amp; Habits</option>
                <option value="Personal">Personal</option>
              </select>
              <input type="date" id="compGoalDate" class="col-span-12 sm:col-span-6 oneora-input text-xs tabular-nums" />
              <button type="submit" class="col-span-12 oneora-btn-primary text-xs">Add Personal Goal</button>
            </form>

            <div class="space-y-2.5 max-h-60 overflow-y-auto">
              ${u.goals.length?u.goals.map(t=>`
                <div class="p-3 rounded-xl bg-[#F6F7FB] dark:bg-[#1D2540]/70 border border-[#E8EAF2] dark:border-[#232C4A] space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <p class="text-xs font-bold text-[#171B2C] dark:text-[#F5F6FC] truncate">${m(t.title)}</p>
                        ${t.category?`<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FFE7C2] dark:bg-[#3D2E1D] text-[#6B3E00] dark:text-[#FDE68A]">${m(t.category)}</span>`:""}
                      </div>
                      ${t.targetDate?`<p class="text-[11px] text-[#777F91] tabular-nums mt-0.5">Target: ${m(t.targetDate)}</p>`:""}
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                      <span class="text-xs font-extrabold text-[#7457E8] dark:text-[#B4A5FF] tabular-nums">${t.progress}%</span>
                      <button type="button" data-goal-del="${t.id}" class="text-xs text-[#777F91] hover:text-rose-600 px-1">\u2715</button>
                    </div>
                  </div>
                  <input type="range" min="0" max="100" step="5" value="${t.progress}" data-goal-range="${t.id}" class="w-full accent-[#7457E8]" />
                </div>
              `).join(""):`
                <div class="oneora-empty-state py-5">
                  <p class="text-xs font-semibold text-[#171B2C] dark:text-[#F5F6FC]">No personal goals yet</p>
                  <p class="text-[11px] text-[#777F91] mt-0.5">Set a target and track progress with the slider.</p>
                </div>
              `}
            </div>
          </div>
        `,(i=l.querySelector("#compExForm"))==null||i.addEventListener("submit",t=>{t.preventDefault();const n=l.querySelector("#compExName").value.trim();if(!n)return;const x=w();x.exercises.push({id:q("ex"),name:n}),E(x),s()}),l.querySelectorAll("[data-ex-toggle]").forEach(t=>{t.addEventListener("change",()=>{const n=w(),x=new Set(n.exerciseChecks[a]||[]);t.checked?x.add(t.getAttribute("data-ex-toggle")):x.delete(t.getAttribute("data-ex-toggle")),n.exerciseChecks[a]=Array.from(x),E(n),s()})}),l.querySelectorAll("[data-ex-del]").forEach(t=>{t.addEventListener("click",()=>{const n=w();n.exercises=n.exercises.filter(x=>x.id!==t.getAttribute("data-ex-del")),E(n),s()})}),(r=l.querySelector("#compMedForm"))==null||r.addEventListener("submit",t=>{t.preventDefault();const n=l.querySelector("#compMedName").value.trim();if(!n)return;const x=w();x.medicines.push({id:q("med"),name:n,dose:l.querySelector("#compMedDose").value.trim(),time:l.querySelector("#compMedTime").value}),E(x),s()}),l.querySelectorAll("[data-med-toggle]").forEach(t=>{t.addEventListener("change",()=>{const n=w(),x=new Set(n.medicineChecks[a]||[]);t.checked?x.add(t.getAttribute("data-med-toggle")):x.delete(t.getAttribute("data-med-toggle")),n.medicineChecks[a]=Array.from(x),E(n),s()})}),l.querySelectorAll("[data-med-remind]").forEach(t=>{t.addEventListener("click",()=>{const n=w().medicines.find(x=>x.id===t.getAttribute("data-med-remind"));n&&te(`Medicine: ${n.name} (${n.dose||"Dose"})`,$(),n.time||"08:30","Medicine")})}),l.querySelectorAll("[data-med-del]").forEach(t=>{t.addEventListener("click",()=>{const n=w();n.medicines=n.medicines.filter(x=>x.id!==t.getAttribute("data-med-del")),E(n),s()})}),(p=l.querySelector("#compSleepForm"))==null||p.addEventListener("submit",t=>{t.preventDefault();const n=l.querySelector("#compSleepBed").value,x=l.querySelector("#compSleepWake").value,v=w();v.sleepLogs.unshift({id:q("slp"),date:$(),bed:n,wake:x,duration:de(n,x),quality:l.querySelector("#compSleepQual").value,note:l.querySelector("#compSleepNote").value.trim()}),E(v),s()}),l.querySelectorAll("[data-sleep-del]").forEach(t=>{t.addEventListener("click",()=>{const n=w();n.sleepLogs=n.sleepLogs.filter(x=>x.id!==t.getAttribute("data-sleep-del")),E(n),s()})}),(f=l.querySelector("#compGoalForm"))==null||f.addEventListener("submit",t=>{var n;t.preventDefault();const x=l.querySelector("#compGoalTitle").value.trim();if(!x)return;const v=w();v.goals.unshift({id:q("goal"),title:x,category:((n=l.querySelector("#compGoalCategory"))==null?void 0:n.value)||"Personal",targetDate:l.querySelector("#compGoalDate").value,progress:0}),E(v),s()}),l.querySelectorAll("[data-goal-range]").forEach(t=>{t.addEventListener("change",()=>{const n=w(),x=n.goals.find(v=>v.id===t.getAttribute("data-goal-range"));x&&(x.progress=Number(t.value||0)),E(n),s()})}),l.querySelectorAll("[data-goal-del]").forEach(t=>{t.addEventListener("click",()=>{const n=w();n.goals=n.goals.filter(x=>x.id!==t.getAttribute("data-goal-del")),E(n),s()})})};s()}function he(e){var s;e.innerHTML=`
      <div class="pastel-stage3-card p-6 sm:p-8 max-w-lg mx-auto text-center space-y-4">
        <div class="w-14 h-14 rounded-[20px] bg-[#E4D9FF] dark:bg-[#2D2347] text-[#5B3FD0] dark:text-[#E4D9FF] mx-auto flex items-center justify-center shadow-sm">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
        </div>
        <div>
          <h3 class="text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Password Vault is now in My Vault</h3>
          <p class="text-xs text-[#5C506B] dark:text-[#C5B9DA] mt-1">All your AES-256 encrypted passwords, secure notes, and private documents live together in one protected Vault.</p>
        </div>
        <button type="button" id="compOpenVaultPasswordsBtn" class="w-full py-3 px-5 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[48px] shadow-sm transition">Open Password Vault in My Vault \u2192</button>
      </div>
    `,(s=e.querySelector("#compOpenVaultPasswordsBtn"))==null||s.addEventListener("click",()=>{typeof F.openVaultPasswordTab=="function"?F.openVaultPasswordTab():typeof F.openOneoraTool=="function"&&F.openOneoraTool("documentCenter",{sub:"passwords"})})}function O(e){var s,i,r,p,f;if(!e)return;const l=!!localStorage.getItem(Y);if(!!!(F.crypto&&F.crypto.subtle)){e.innerHTML=`
        <div class="pastel-stage3-card p-6 text-center space-y-2">
          <h3 class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Secure Context Required</h3>
          <p class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">AES-256 encryption requires HTTPS or the ONEORA Android app.</p>
        </div>
      `;return}if(!I||!A){e.innerHTML=`
        <div class="pastel-stage3-card p-6 sm:p-8 max-w-md mx-auto text-center space-y-4">
          <div class="w-14 h-14 rounded-[20px] bg-[#E4D9FF] dark:bg-[#2D2347] text-[#5B3FD0] dark:text-[#E4D9FF] mx-auto flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </div>
          <div>
            <h3 class="text-lg font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">${l?"Unlock Encrypted Password Vault":"Create Your AES-256 Password Vault"}</h3>
            <p class="text-xs text-[#5C506B] dark:text-[#C5B9DA] mt-1">
              ${l?"Enter your Master Passphrase to decrypt your saved passwords and secure notes locally.":"Set a strong Master Passphrase. Everything is encrypted on-device with PBKDF2 + AES-256-GCM and never leaves your phone."}
            </p>
          </div>

          <form id="secAuthForm" class="space-y-3 text-left">
            <div>
              <label class="block text-[11px] font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Master Passphrase (min 6 chars)</label>
              <input type="password" id="secPassInput" required minlength="6" autocomplete="off" placeholder="Enter master passphrase" class="pastel-pill-input w-full text-sm" />
            </div>
            ${l?"":`
              <div>
                <label class="block text-[11px] font-extrabold text-[#5C506B] dark:text-[#C5B9DA] mb-1">Confirm Passphrase</label>
                <input type="password" id="secPassConfirm" required minlength="6" autocomplete="off" placeholder="Re-enter master passphrase" class="pastel-pill-input w-full text-sm" />
              </div>
            `}
            <button type="submit" class="w-full py-3 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[48px] shadow-sm transition">${l?"Decrypt & Unlock Vault":"Initialize AES-256 Vault"}</button>
          </form>
        </div>
      `,(s=e.querySelector("#secAuthForm"))==null||s.addEventListener("submit",async d=>{d.preventDefault();const t=e.querySelector("#secPassInput").value;if(t.length<6){B("Passphrase Too Short","Use at least 6 characters for strong AES-256 protection.","info");return}try{if(l)await re(t),B("Vault Unlocked","Decrypted locally in memory.","success"),O(e);else{const n=e.querySelector("#secPassConfirm").value;if(t!==n){B("Mismatch","Both passphrases must match.","error");return}const x=crypto.getRandomValues(new Uint8Array(16)),v=K(x),o=await ee(t,x);I=o,j=v,A={passwords:[],notes:[]},await _(o,v,A),B("Vault Created","Your AES-256 encrypted vault is ready.","success"),O(e)}}catch(n){B("Invalid Passphrase","Decryption failed. Please check your master passphrase.","error")}});return}const{passwords:a,notes:g}=A;e.innerHTML=`
      <div class="space-y-4">
        <div class="pastel-stage3-card p-4 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <span class="w-10 h-10 rounded-[14px] bg-[#E4D9FF] dark:bg-[#2D2347] text-[#5B3FD0] dark:text-[#E4D9FF] flex items-center justify-center">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
            </span>
            <div>
              <p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">AES-256-GCM Password Vault Unlocked</p>
              <p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA] tabular-nums">${a.length} passwords \xB7 ${g.length} secure notes encrypted locally</p>
            </div>
          </div>
          <button type="button" id="secLockNowBtn" class="px-4 py-2 rounded-full bg-[#E4D9FF] dark:bg-[#2D2347] text-[#432B9F] dark:text-[#E4D9FF] text-xs font-extrabold min-h-[44px] transition">Lock Vault Now</button>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <!-- Saved Passwords -->
          <div class="pastel-stage3-card p-5 space-y-4">
            <h3 class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Encrypted Passwords</h3>
            <form id="secAddPwdForm" class="space-y-2.5">
              <input type="text" id="secPwdSite" required placeholder="Website / App (e.g. SBI, Gmail)" class="pastel-pill-input w-full text-xs" />
              <input type="text" id="secPwdUser" placeholder="Username / Email / Phone" class="pastel-pill-input w-full text-xs" />
              <div class="flex gap-2">
                <input type="text" id="secPwdVal" required autocomplete="off" placeholder="Password" class="flex-1 pastel-pill-input text-xs font-mono" />
                <button type="button" id="secGenPwdBtn" class="px-4 py-2 rounded-full bg-[#E4D9FF] dark:bg-[#2D2347] text-[#432B9F] dark:text-[#E4D9FF] text-xs font-extrabold min-h-[44px] whitespace-nowrap">Generate</button>
              </div>
              <button type="submit" class="w-full py-3 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[44px] shadow-sm transition">Encrypt &amp; Save Password</button>
            </form>

            <div class="space-y-2 max-h-72 overflow-y-auto">
              ${a.length?a.map(d=>`
                <div class="pastel-inset-tile p-3.5 space-y-1.5">
                  <div class="flex items-center justify-between gap-2">
                    <p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">${m(d.site)}</p>
                    <button type="button" data-sec-del-pwd="${d.id}" class="w-9 h-9 rounded-full text-xs text-[#8E1B3B] dark:text-[#FDA4AF] hover:bg-[#FFD6D6]/60 dark:hover:bg-[#3D212B] flex items-center justify-center">\u2715</button>
                  </div>
                  ${d.user?`<p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA] truncate">${m(d.user)}</p>`:""}
                  <div class="flex items-center justify-between gap-2 pt-1">
                    <code data-sec-pwd-display="${d.id}" class="text-xs font-mono text-[#2B2236] dark:text-[#F5EEFF]">\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022</code>
                    <div class="flex items-center gap-1.5">
                      <button type="button" data-sec-reveal="${d.id}" class="text-[11px] font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF] px-3 py-1.5 rounded-full bg-white dark:bg-[#221C2E] min-h-[36px]">Show</button>
                      <button type="button" data-sec-copy="${d.id}" class="text-[11px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF] px-3 py-1.5 rounded-full bg-white dark:bg-[#221C2E] min-h-[36px]">Copy</button>
                    </div>
                  </div>
                </div>
              `).join(""):`
                <div class="pastel-inset-tile py-6 text-center">
                  <p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">No passwords stored yet</p>
                  <p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA] mt-0.5">Every entry is encrypted with AES-256-GCM before saving.</p>
                </div>
              `}
            </div>
          </div>

          <!-- Secure Notes -->
          <div class="pastel-stage3-card p-5 space-y-4">
            <h3 class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Encrypted Secure Notes</h3>
            <form id="secAddNoteForm" class="space-y-2.5">
              <input type="text" id="secNoteTitle" required placeholder="Note title (e.g. Recovery Codes, Locker Info)" class="pastel-pill-input w-full text-xs" />
              <textarea id="secNoteBody" required rows="3" placeholder="Private content encrypted with AES-256..." class="pastel-pill-input w-full text-xs"></textarea>
              <button type="submit" class="w-full py-3 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[44px] shadow-sm transition">Encrypt &amp; Save Note</button>
            </form>

            <div class="space-y-2 max-h-72 overflow-y-auto">
              ${g.length?g.map(d=>`
                <div class="pastel-inset-tile p-3.5 space-y-1">
                  <div class="flex items-center justify-between gap-2">
                    <p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">${m(d.title)}</p>
                    <button type="button" data-sec-del-note="${d.id}" class="w-9 h-9 rounded-full text-xs text-[#8E1B3B] dark:text-[#FDA4AF] hover:bg-[#FFD6D6]/60 dark:hover:bg-[#3D212B] flex items-center justify-center">\u2715</button>
                  </div>
                  <p class="text-xs text-[#5C506B] dark:text-[#C5B9DA] whitespace-pre-line break-words">${m(d.body)}</p>
                </div>
              `).join(""):`
                <div class="pastel-inset-tile py-6 text-center">
                  <p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">No secure notes yet</p>
                  <p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA] mt-0.5">Store private PINs, backup codes, or sensitive details safely.</p>
                </div>
              `}
            </div>
          </div>
        </div>
      </div>
    `,(i=e.querySelector("#secLockNowBtn"))==null||i.addEventListener("click",()=>{I=null,A=null,B("Vault Locked","Encryption key cleared from memory.","info"),O(e)}),(r=e.querySelector("#secGenPwdBtn"))==null||r.addEventListener("click",()=>{const d=e.querySelector("#secPwdVal");d&&(d.value=le(16))}),(p=e.querySelector("#secAddPwdForm"))==null||p.addEventListener("submit",async d=>{d.preventDefault();const t=e.querySelector("#secPwdSite").value.trim(),n=e.querySelector("#secPwdUser").value.trim(),x=e.querySelector("#secPwdVal").value;!t||!x||(A.passwords.unshift({id:q("pwd"),site:t,user:n,val:x}),await _(I,j,A),B("Saved Securely",`${t} encrypted with AES-256.`,"success"),O(e))}),e.querySelectorAll("[data-sec-reveal]").forEach(d=>{d.addEventListener("click",()=>{const t=d.getAttribute("data-sec-reveal"),n=A.passwords.find(o=>o.id===t),x=e.querySelector(`[data-sec-pwd-display="${t}"]`);if(!n||!x)return;const v=d.textContent==="Hide";x.textContent=v?"\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022":n.val,d.textContent=v?"Show":"Hide"})}),e.querySelectorAll("[data-sec-copy]").forEach(d=>{d.addEventListener("click",async()=>{const t=A.passwords.find(n=>n.id===d.getAttribute("data-sec-copy"));if(t)try{await navigator.clipboard.writeText(t.val),B("Copied",`Password for ${t.site} copied to clipboard.`,"success")}catch(n){B("Copy Notice","Tap Show to copy manually.","info")}})}),e.querySelectorAll("[data-sec-del-pwd]").forEach(d=>{d.addEventListener("click",async()=>{A.passwords=A.passwords.filter(t=>t.id!==d.getAttribute("data-sec-del-pwd")),await _(I,j,A),O(e)})}),(f=e.querySelector("#secAddNoteForm"))==null||f.addEventListener("submit",async d=>{d.preventDefault();const t=e.querySelector("#secNoteTitle").value.trim(),n=e.querySelector("#secNoteBody").value.trim();!t||!n||(A.notes.unshift({id:q("sn"),title:t,body:n}),await _(I,j,A),B("Note Encrypted",`"${t}" saved inside AES-256 vault.`,"success"),O(e))}),e.querySelectorAll("[data-sec-del-note]").forEach(d=>{d.addEventListener("click",async()=>{A.notes=A.notes.filter(t=>t.id!==d.getAttribute("data-sec-del-note")),await _(I,j,A),O(e)})})}function H(e,s){if(e==="securityplus"&&typeof F.openVaultPasswordTab=="function"){F.openVaultPasswordTab();return}typeof F.openOneoraTool=="function"&&F.openOneoraTool("oneoraCompanionTab",{sub:e||"",innerSub:s||""}),R(e||"hub",s||"")}function ge(e){const s=String(e||"").trim().toLowerCase();if(s.length<2)return[];const i=w(),r=[];return i.shopping.forEach(p=>{p.name.toLowerCase().includes(s)&&r.push({title:p.name,subtitle:"LIFE+ \xB7 Shopping List",action:()=>H("lifeplus","shopping")})}),i.birthdays.forEach(p=>{p.name.toLowerCase().includes(s)&&r.push({title:`${p.name} (${p.type})`,subtitle:`LIFE+ \xB7 ${p.date}`,action:()=>H("lifeplus","birthdays")})}),i.goals.forEach(p=>{p.title.toLowerCase().includes(s)&&r.push({title:p.title,subtitle:`LIFESTYLE \xB7 Goal (${p.progress}%)`,action:()=>H("lifestyle","goals")})}),/resume|cv|invoice|quotation|receipt|letter|template/i.test(s)&&r.push({title:"Document Templates Studio (Resume, Invoice, Receipt, Letter)",subtitle:"DOCUMENTS \xB7 Offline PDF Export",action:()=>H("doctemplates")}),/password|vault|secret|secure note/i.test(s)&&r.push({title:"AES-256 Encrypted Password Vault & Secure Notes",subtitle:"VAULT \xB7 Zero-Plaintext On-Device Vault",action:()=>typeof F.openVaultPasswordTab=="function"?F.openVaultPasswordTab():H("securityplus")}),r.slice(0,5)}document.addEventListener("DOMContentLoaded",()=>{R("hub")}),F.OneoraCompanion={openSubTab:H,render:R,isSubOpen:()=>h!=="hub",backToHub:se,renderPasswordVaultInto:O,search:ge}})(window);
