(function(t){const ae="oneoraAiHistory_v1",ye="oneoraAiSaveHistory_v1",ve="oneoraSavedLinks_v1",we="oneoraDocExpiries_v1";function v(e){return String(e!=null?e:"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function w(e,i,c="info"){t.utils&&typeof t.utils.showToast=="function"&&t.utils.showToast(e,i,c)}function h(e){try{typeof t.haptic=="function"?t.haptic(e||"light"):t.OneoraHaptics&&typeof t.OneoraHaptics.trigger=="function"&&t.OneoraHaptics.trigger(e||"light")}catch(i){}}let I=localStorage.getItem("oneora_lang_v2")||"en";function re(){return t.OneoraConfig&&typeof t.OneoraConfig.isAiEnabled=="function"?t.OneoraConfig.isAiEnabled():!!(t.FEATURES&&t.FEATURES.ai===!0)}function ke(){return re()&&t.OneoraConfig&&typeof t.OneoraConfig.getAiProxyUrl=="function"?t.OneoraConfig.getAiProxyUrl():""}function ue(){return re()?t.OneoraConfig&&typeof t.OneoraConfig.isAiConfigured=="function"?t.OneoraConfig.isAiConfigured():!!ke():!1}function q(){try{return new Date().toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})}catch(e){return""}}function Le(e){if(e==="formal_letter")return I==="bn"?`\u0985\u09AB\u09B2\u09BE\u0987\u09A8 \u099F\u09C7\u09AE\u09AA\u09CD\u09B2\u09C7\u099F (\u0986\u09A8\u09C1\u09B7\u09CD\u09A0\u09BE\u09A8\u09BF\u0995 \u099A\u09BF\u09A0\u09BF):

\u09A4\u09BE\u09B0\u09BF\u0996: [\u09A4\u09BE\u09B0\u09BF\u0996 \u09B2\u09BF\u0996\u09C1\u09A8]

\u09AA\u09CD\u09B0\u09A4\u09BF,
\u09AE\u09BE\u09A8\u09A8\u09C0\u09DF [\u09AA\u09A6\u09AC\u09C0 / \u0986\u09A7\u09BF\u0995\u09BE\u09B0\u09BF\u0995],
[\u09AA\u09CD\u09B0\u09A4\u09BF\u09B7\u09CD\u09A0\u09BE\u09A8\u09C7\u09B0 \u09A8\u09BE\u09AE]

\u09AC\u09BF\u09B7\u09DF: [\u09B8\u0982\u0995\u09CD\u09B7\u09BF\u09AA\u09CD\u09A4 \u09AC\u09BF\u09B7\u09DF]

\u09AE\u09B9\u09BE\u09B6\u09DF / \u09AE\u09B9\u09BE\u09B6\u09DF\u09BE,
\u09AC\u09BF\u09A8\u09C0\u09A4 \u09A8\u09BF\u09AC\u09C7\u09A6\u09A8 \u098F\u0987 \u09AF\u09C7, \u0986\u09AE\u09BF [\u0986\u09AA\u09A8\u09BE\u09B0 \u09A8\u09BE\u09AE]\u0964 [\u0986\u09AA\u09A8\u09BE\u09B0 \u09AE\u09C2\u09B2 \u0985\u09A8\u09C1\u09B0\u09CB\u09A7 \u09AC\u09BE \u0995\u09BE\u09B0\u09A3 \u098F\u0996\u09BE\u09A8\u09C7 \u09B2\u09BF\u0996\u09C1\u09A8]\u0964

\u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 \u09AC\u09BF\u09B7\u09DF\u099F\u09BF \u09AC\u09BF\u09AC\u09C7\u099A\u09A8\u09BE \u0995\u09B0\u09C7 \u09AA\u09CD\u09B0\u09DF\u09CB\u099C\u09A8\u09C0\u09DF \u09AC\u09CD\u09AF\u09AC\u09B8\u09CD\u09A5\u09BE \u0997\u09CD\u09B0\u09B9\u09A3 \u0995\u09B0\u09B2\u09C7 \u09AC\u09BE\u09A7\u09BF\u09A4 \u09A5\u09BE\u0995\u09AC\u0964

\u09AC\u09BF\u09A8\u09C0\u09A4,
[\u0986\u09AA\u09A8\u09BE\u09B0 \u09A8\u09BE\u09AE]
[\u09AB\u09CB\u09A8 \u09A8\u09AE\u09CD\u09AC\u09B0]`:`Offline Template \u2014 Formal Letter:

Date: [DD/MM/YYYY]

To,
The [Recipient Title],
[Organization / Office Name]

Subject: [Clear one-line subject]

Respected Sir/Madam,
I am [Your Name]. I am writing to kindly request [state your request or issue clearly with relevant dates/IDs].

I would be grateful for your prompt assistance.

Yours faithfully,
[Your Name]
[Contact Number]`;if(e==="leave_request")return I==="bn"?`\u0985\u09AB\u09B2\u09BE\u0987\u09A8 \u099F\u09C7\u09AE\u09AA\u09CD\u09B2\u09C7\u099F (\u099B\u09C1\u099F\u09BF\u09B0 \u0986\u09AC\u09C7\u09A6\u09A8):

\u09AC\u09BF\u09B7\u09DF: \u099B\u09C1\u099F\u09BF\u09B0 \u099C\u09A8\u09CD\u09AF \u0986\u09AC\u09C7\u09A6\u09A8\u09AA\u09A4\u09CD\u09B0\u0964

\u09AE\u09B9\u09BE\u09B6\u09DF,
\u0985\u09B8\u09C1\u09B8\u09CD\u09A5\u09A4\u09BE / \u099C\u09B0\u09C1\u09B0\u09BF \u09AA\u09BE\u09B0\u09BF\u09AC\u09BE\u09B0\u09BF\u0995 \u0995\u09BE\u09B0\u09A3\u09C7\u09B0 \u099C\u09A8\u09CD\u09AF \u0986\u09AE\u09BF [\u09B6\u09C1\u09B0\u09C1\u09B0 \u09A4\u09BE\u09B0\u09BF\u0996] \u09A5\u09C7\u0995\u09C7 [\u09B6\u09C7\u09B7 \u09A4\u09BE\u09B0\u09BF\u0996] \u09AA\u09B0\u09CD\u09AF\u09A8\u09CD\u09A4 \u0989\u09AA\u09B8\u09CD\u09A5\u09BF\u09A4 \u09A5\u09BE\u0995\u09A4\u09C7 \u09AA\u09BE\u09B0\u09AC \u09A8\u09BE\u0964 \u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 \u0989\u0995\u09CD\u09A4 \u09A6\u09BF\u09A8\u0997\u09C1\u09B2\u09BF\u09B0 \u099B\u09C1\u099F\u09BF \u09AE\u099E\u09CD\u099C\u09C1\u09B0 \u0995\u09B0\u09C7 \u09AC\u09BE\u09A7\u09BF\u09A4 \u0995\u09B0\u09AC\u09C7\u09A8\u0964

\u09A7\u09A8\u09CD\u09AF\u09AC\u09BE\u09A6\u09BE\u09A8\u09CD\u09A4\u09C7,
[\u0986\u09AA\u09A8\u09BE\u09B0 \u09A8\u09BE\u09AE]`:`Offline Template \u2014 Leave Request:

Subject: Application for Leave

Dear Sir/Madam,
Due to [medical / personal reason], I will not be able to attend from [Start Date] to [End Date]. Kindly approve my leave for the mentioned dates.

Thank you,
[Your Name]`;if(e==="expenses"){if(t.OneoraMoney&&typeof t.OneoraMoney.getSummary=="function"){const i=t.OneoraMoney.getSummary(),c=i.catSpend?Object.keys(i.catSpend).map(p=>"- "+p+": \u20B9"+i.catSpend[p]).join(`
`):"- No expenses logged yet";return`Offline Expense Snapshot (Local Data):
\u2022 This Month Income: \u20B9`+i.monthIncome+`
\u2022 This Month Expense: \u20B9`+i.monthExpense+`
\u2022 Net Savings: \u20B9`+i.monthSavings+`

Spending by Category:
`+c+`

Quick Savings Tip: Review your top 2 categories and set a weekly cap in Money Manager.`}return"Offline Expense Tip: Log daily expenses under Money Manager to see your monthly income, expense, and savings breakdown offline."}if(e==="planner"){if(t.OneoraPlanner&&typeof t.OneoraPlanner.getSummary=="function"){const i=t.OneoraPlanner.getSummary(),c=(i.todayEvents||[]).map(l=>"\u2022 "+l.title).join(`
`)||"\u2022 No tasks scheduled for today yet",p=(i.upcomingReminders||[]).slice(0,4).map(l=>"\u2022 "+l.title+" ("+l.timeStr+")").join(`
`)||"\u2022 No upcoming reminders";return"Offline Daily Plan ("+i.todayKey+`):

Today's Tasks:
`+c+`

Upcoming Reminders:
`+p+`

Suggested Flow:
1. Morning (9\u201311 AM): Finish your highest-priority task first.
2. Midday: Clear quick messages and bills.
3. Evening: Review tomorrow's checklist in Planner.`}return`Offline Daily Plan:
1. Morning: Focus 90 minutes on your top priority.
2. Afternoon: Handle routine calls and errands.
3. Evening: Plan 3 key tasks for tomorrow.`}return"Offline Starter Template: Use ONEORA's built-in Letter Drafts, Money Manager, Life Planner, and PDF tools anytime without internet."}let Y=!1,K="",H="",G="",xe="",U="";function fe(){return localStorage.getItem(ye)!=="false"}function $e(){try{const e=JSON.parse(localStorage.getItem(ae)||"[]");return Array.isArray(e)?e:[]}catch(e){return[]}}function W(e){if(fe())try{localStorage.setItem(ae,JSON.stringify(e.slice(-30)))}catch(i){}}let g=$e();async function Ne(e){if(!e)return;const i=e.name||"Document",c=i.split(".").pop().toLowerCase();if(e.type.startsWith("image/")){const l=new FileReader;l.onload=()=>{G=String(l.result||""),xe=e.type,U=i,K="",H="",E(),w("Image Attached",`${i} is ready for ONEORA AI analysis.`,"success")},l.readAsDataURL(e);return}if(c==="pdf"&&t.pdfjsLib){w("Reading PDF","Extracting text locally for ONEORA AI...","info");const l=await e.arrayBuffer(),x=await t.pdfjsLib.getDocument({data:l}).promise,d=Math.min(x.numPages,15);let m="";for(let T=1;T<=d;T++){const L=await(await x.getPage(T)).getTextContent();m+=`
--- Page ${T} ---
`+L.items.map(J=>J.str).join(" ")}K=m.trim().slice(0,22e3),H=`${i} (${x.numPages} pages)`,G="",U="",E(),w("PDF Ready for AI",`Extracted text from ${d} page(s). Ask anything!`,"success");return}if(c==="docx"&&t.mammoth){const l=await e.arrayBuffer(),x=await t.mammoth.extractRawText({arrayBuffer:l});K=String(x.value||"").trim().slice(0,22e3),H=i,G="",U="",E(),w("Word Doc Ready",`Extracted text from ${i}.`,"success");return}K=(await e.text()).trim().slice(0,22e3),H=i,G="",U="",E(),w("File Attached",`${i} attached for AI Q&A.`,"success")}function Fe(e,i){h("select");const c=q();g.push({role:"user",text:"Offline Template: "+e,at:c}),g.push({role:"assistant",text:Le(i),at:c,isNew:!0}),W(g),E();const p=document.getElementById("oneoraAiMessages");p&&(p.scrollTop=p.scrollHeight)}async function oe(e,i=""){if(!re()){h("light"),w("Upcoming \u2014 Coming Soon","ONEORA AI is coming soon. All offline tools & templates are ready now.","info"),E();return}const c=String(e||"").trim();if(!c||Y)return;if(!ue()){h("error");const d=I==="bn"?"AI \u098F\u0996\u09A8\u09CB \u09B8\u09C7\u099F \u0986\u09AA \u0995\u09B0\u09BE \u09B9\u09DF\u09A8\u09BF (AI is not set up yet)\u0964 \u0987\u09A8\u09B8\u09CD\u099F\u09B2 \u0995\u09B0\u09BE \u0985\u09CD\u09AF\u09BE\u09AA\u09C7 AI \u099A\u09BE\u09B2\u09C1 \u0995\u09B0\u09A4\u09C7 oneora-config.js \u09AB\u09BE\u0987\u09B2\u09C7 ONEORA_API_BASE \u09B8\u09C7\u099F \u0995\u09B0\u09C1\u09A8\u0964 \u09A8\u09BF\u099A\u09C7\u09B0 \u0985\u09AB\u09B2\u09BE\u0987\u09A8 \u099F\u09C7\u09AE\u09AA\u09CD\u09B2\u09C7\u099F\u0997\u09C1\u09B2\u09CB \u098F\u0996\u09A8\u0987 \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0 \u0995\u09B0\u09A4\u09C7 \u09AA\u09BE\u09B0\u09C7\u09A8\u0964":"AI is not set up yet. Set ONEORA_API_BASE in oneora-config.js to connect your backend server. You can use the Offline Templates above right away!";g.push({role:"user",text:c,at:q()}),g.push({role:"error",text:d,at:q(),isNew:!0}),W(g),w("AI is not set up yet","Set ONEORA_API_BASE in oneora-config.js, or use offline templates.","info"),E();return}if(!navigator.onLine){h("error");const d=I==="bn"?"\u0987\u09A8\u09CD\u099F\u09BE\u09B0\u09A8\u09C7\u099F \u09AA\u09CD\u09B0\u09DF\u09CB\u099C\u09A8 (Needs internet)\u0964 \u0986\u09AA\u09A8\u09BF \u098F\u0996\u09A8 \u0985\u09AB\u09B2\u09BE\u0987\u09A8\u09C7 \u0986\u099B\u09C7\u09A8 \u2014 \u0985\u09A8\u09B2\u09BE\u0987\u09A8 AI-\u098F\u09B0 \u099C\u09A8\u09CD\u09AF \u0987\u09A8\u09CD\u099F\u09BE\u09B0\u09A8\u09C7\u099F \u09A6\u09B0\u0995\u09BE\u09B0, \u09A4\u09AC\u09C7 \u0985\u09AB\u09B2\u09BE\u0987\u09A8 \u099F\u09C7\u09AE\u09AA\u09CD\u09B2\u09C7\u099F \u0993 \u09AC\u09BE\u0995\u09BF \u09B8\u09AC \u099F\u09C1\u09B2\u09B8 \u0995\u09BE\u099C \u0995\u09B0\u099B\u09C7\u0964":"Needs internet. You are currently offline \u2014 connect to Wi-Fi or mobile data to chat with ONEORA AI, or use the Offline Templates above.";g.push({role:"user",text:c,at:q()}),g.push({role:"error",text:d,at:q(),isNew:!0}),W(g),w("Needs internet","Connect to the internet to reach ONEORA AI.","info"),E();return}h("medium");const l=g.filter(d=>d&&(d.role==="user"||d.role==="assistant")&&d.text).slice(-8).map(d=>({role:d.role,text:d.text}));Y=!0,g.forEach(d=>{d&&d.isNew&&(d.isNew=!1)}),g.push({role:"user",text:c,at:q(),isNew:!0}),W(g),E();const x=document.getElementById("oneoraAiMessages");x&&(x.scrollTop=x.scrollHeight);try{const d=ke()||"/api/ai/chat",m={message:c,language:I,template:i||"",docContext:K||"",docName:H||"",imageBase64:G||"",imageMimeType:xe||"",history:l},T=t.apiFetch||t.OneoraConfig&&t.OneoraConfig.apiFetch;if(typeof T!="function")throw new Error("ONEORA API client (oneora-config.js) is unavailable.");const C=await T(d,{method:"POST",body:JSON.stringify(m)});if(!C||!C.ok){h("error");const L=C&&C.error?C.error:"Could not reach ONEORA AI right now.";g.push({role:"error",text:L,at:q(),isNew:!0}),W(g)}else{h("success");const L=C.data&&typeof C.data.reply=="string"&&C.data.reply.trim()?C.data.reply:"No response generated.";g.push({role:"assistant",text:L,at:q(),isNew:!0}),W(g)}}catch(d){h("error");const m=navigator.onLine?d instanceof Error?d.message:"Could not reach ONEORA AI right now.":"Needs internet. You are currently offline \u2014 all offline PDF, Planner, Finance, and Utility tools still work.";g.push({role:"error",text:m,at:q(),isNew:!0}),W(g)}finally{Y=!1,E();const d=document.getElementById("oneoraAiMessages");d&&(d.scrollTop=d.scrollHeight)}}function E(){var e,i,c,p,l,x,d;const m=document.getElementById("oneoraAiRoot");if(!m)return;if(!re()){m.innerHTML=`
        <div class="pastel-stage3-card !rounded-[30px] overflow-hidden">
          <div class="pastel-hero-card !rounded-none !shadow-none p-6 sm:p-8 text-center space-y-4">
            <div class="mx-auto w-16 h-16 rounded-[22px] bg-white/90 dark:bg-[#221C2E]/90 shadow-sm flex items-center justify-center text-[#5B3FD0] dark:text-[#CBBBFF]">
              <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
            </div>
            <div class="space-y-2 max-w-md mx-auto">
              <span class="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-[#FFF1A8] dark:bg-[#3A3219] text-[#6E5000] dark:text-[#FFE88E]">
                Upcoming \xB7 Coming Soon
              </span>
              <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#2B2236] dark:text-[#F5EEFF]">ONEORA AI</h2>
              <p class="text-sm font-medium text-[#4C3F5E] dark:text-[#D6CAF0] leading-relaxed">
                Multilingual Bengali, English &amp; Hindi AI chat, smart document summaries, and voice writing assistance are launching in an upcoming update.
              </p>
            </div>
          </div>

          <div class="p-5 sm:p-6 space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div class="pastel-inset-tile p-4 space-y-1">
                <p class="text-xs font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF]">Document Q&amp;A</p>
                <p class="text-xs font-medium text-[#5C506B] dark:text-[#C5B9DA]">Summarize PDFs &amp; extract key dates in seconds.</p>
              </div>
              <div class="pastel-inset-tile p-4 space-y-1">
                <p class="text-xs font-extrabold text-[#115E42] dark:text-[#6EE7B7]">EN \xB7 \u09AC\u09BE\u0982\u09B2\u09BE \xB7 \u0939\u093F\u0928\u094D\u0926\u0940</p>
                <p class="text-xs font-medium text-[#5C506B] dark:text-[#C5B9DA]">Draft &amp; translate letters naturally in your language.</p>
              </div>
              <div class="pastel-inset-tile p-4 space-y-1">
                <p class="text-xs font-extrabold text-[#804800] dark:text-[#FCD34D]">100% Optional</p>
                <p class="text-xs font-medium text-[#5C506B] dark:text-[#C5B9DA]">Every PDF, Image, Scanner &amp; Finance tool works offline right now.</p>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button type="button" id="aiUpcomingOpenToolsBtn" class="oneora-btn-primary text-xs sm:text-sm px-5 min-h-[46px]">Explore Offline Tools</button>
              <button type="button" id="aiUpcomingOpenLettersBtn" class="oneora-btn-secondary text-xs sm:text-sm px-5 min-h-[46px]">Offline Letter Drafts</button>
            </div>
          </div>
        </div>
      `;const r=document.getElementById("aiUpcomingOpenToolsBtn"),s=document.getElementById("aiUpcomingOpenLettersBtn");r&&r.addEventListener("click",()=>{h("light"),typeof t.openOneoraTool=="function"&&t.openOneoraTool("allToolsHub")}),s&&s.addEventListener("click",()=>{h("light"),typeof t.openOneoraTool=="function"&&t.openOneoraTool("oneoraVoiceHelperTool",{sub:"letter_drafts"})});return}const T=fe(),C=ue(),L=navigator.onLine!==!1,J=C?L?"Online \xB7 Ready":"Needs internet":"AI not set up yet",ce=C?L?"bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0]":"bg-[#FFD6D6] dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF]":"bg-[#FFF1A8] dark:bg-[#3A3219] text-[#6E5000] dark:text-[#FFE88E]",X=[{label:"Summarize Doc",prompt:"Summarize the attached document in clear bullet points with key dates and action items."},{label:"Formal Letter",prompt:"Help me draft a polite, well-structured formal letter for an official request.",offlineKind:"formal_letter"},{label:"Job Application",prompt:"Write a crisp, professional job application email with placeholders I can fill in."},{label:"Translate BN/EN/HI",prompt:"Translate the following text accurately into Bengali, English, and Hindi: "},{label:"Fix Grammar",prompt:"Correct the grammar, clarity, and tone of this text while keeping my meaning: "},{label:"Analyze My Expenses",action:"expenses",offlineKind:"expenses"},{label:"Plan My Day",action:"planner",offlineKind:"planner"}],ee=[{label:"Formal Letter",kind:"formal_letter"},{label:"Leave Request",kind:"leave_request"},{label:"Expense Snapshot",kind:"expenses"},{label:"Daily Plan",kind:"planner"}],te=[{label:"Make it shorter",prompt:"Please make your previous reply shorter and crisper."},{label:"Translate to \u09AC\u09BE\u0982\u09B2\u09BE",prompt:"Translate your previous reply into clear, natural Bengali."},{label:"Bullet points",prompt:"Rewrite your previous reply as clean bullet points."},{label:"More formal tone",prompt:"Rewrite your previous reply in a polite, formal tone."}],j=g.length?g[g.length-1]:null,$=!!(j&&j.role==="assistant"&&!Y);m.innerHTML=`
      <div class="oneora-ai-shell pastel-stage3-card !rounded-[30px] overflow-hidden flex flex-col">
        <!-- Lavender Pastel Header (#CBBBFF / #2F244D) -->
        <div class="oneora-ai-header pastel-hero-card !rounded-none !shadow-none p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3.5 relative z-10">
            <div class="oneora-icon-tile w-12 h-12 rounded-[18px] p-1.5 flex items-center justify-center shrink-0">
              <img src="./icon.svg" alt="ONEORA" class="w-full h-full rounded-xl object-contain" />
            </div>
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <p class="text-[11px] font-extrabold uppercase tracking-wider text-[#432B9F] dark:text-[#DDD0FF]">Multilingual Assistant \xB7 EN \xB7 \u09AC\u09BE\u0982\u09B2\u09BE \xB7 \u0939\u093F\u0928\u094D\u0926\u0940</p>
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${ce}">${v(J)}</span>
              </div>
              <h2 class="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#2B2236] dark:text-[#F5EEFF] leading-tight">ONEORA AI</h2>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2 relative z-10">
            <select id="aiLangSelect" aria-label="AI language" class="oneora-ai-control-pill px-3.5 py-2 rounded-full text-xs font-extrabold min-h-[44px]">
              <option value="en" ${I==="en"?"selected":""}>English</option>
              <option value="bn" ${I==="bn"?"selected":""}>\u09AC\u09BE\u0982\u09B2\u09BE (Bengali)</option>
              <option value="hi" ${I==="hi"?"selected":""}>\u0939\u093F\u0928\u094D\u0926\u0940 (Hindi)</option>
            </select>
            <button type="button" id="aiPrivacyToggleBtn" class="oneora-ai-control-pill px-3.5 py-2 rounded-full text-xs font-extrabold min-h-[44px] transition">${T?"History: On":"Private Mode"}</button>
            <button type="button" id="aiClearChatBtn" class="px-3.5 py-2 rounded-full bg-[#FFD6D6] dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold min-h-[44px] transition">Clear</button>
          </div>
        </div>

        <!-- 1-Tap Glossy Suggestion Chips -->
        <div class="oneora-ai-chips-bar px-4 py-3 border-b border-[var(--oneora-border)] flex items-center gap-2 overflow-x-auto hide-scrollbar" role="list" aria-label="Quick AI suggestions">
          ${X.map((r,s)=>`
            <button type="button" data-ai-tpl="${s}" class="oneora-ai-chip" role="listitem">${v(r.label)}</button>
          `).join("")}
        </div>

        <!-- Friendly Not-Configured or Offline Banner with Offline Templates -->
        ${C?L?"":`
          <div class="px-4 py-3.5 bg-[#FFE7C2] dark:bg-[#3D2E1D] border-b border-[#804800]/15 space-y-2.5 text-xs text-[#5C3400] dark:text-[#FDE68A]">
            <div class="flex items-start gap-2">
              <span class="font-extrabold shrink-0">Needs internet:</span>
              <span class="font-semibold leading-snug">You are offline right now. Connect to chat with ONEORA AI, or tap an Offline Template below:</span>
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${ee.map(r=>`
                <button type="button" data-ai-offline-tpl="${v(r.kind)}" data-ai-offline-label="${v(r.label)}" class="oneora-ai-chip !min-h-[38px] !py-1.5 !text-[11px]">${v(r.label)}</button>
              `).join("")}
            </div>
          </div>
        `:`
          <div class="px-4 py-3.5 bg-[#FFF1A8] dark:bg-[#3A3219] border-b border-[#6E5000]/15 space-y-2.5 text-xs text-[#4A3600] dark:text-[#FFE88E]">
            <div class="flex items-start gap-2">
              <span class="font-extrabold shrink-0">AI is not set up yet:</span>
              <span class="font-semibold leading-snug">Set <code>ONEORA_API_BASE</code> in <code>oneora-config.js</code> to connect your backend server for the installed app. Meanwhile, use these instant Offline Templates:</span>
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${ee.map(r=>`
                <button type="button" data-ai-offline-tpl="${v(r.kind)}" data-ai-offline-label="${v(r.label)}" class="oneora-ai-chip !min-h-[38px] !py-1.5 !text-[11px]">${v(r.label)}</button>
              `).join("")}
            </div>
          </div>
        `}

        <!-- Active Context Bar -->
        ${H||U?`
          <div class="px-4 py-2.5 bg-[#CFF3E2] dark:bg-[#1B362E] border-b border-[#115E42]/15 flex items-center justify-between gap-2 text-xs">
            <span class="font-extrabold text-[#115E42] dark:text-[#A7F3D0] truncate">Attached: ${v(H||U)}</span>
            <button type="button" id="aiClearContextBtn" class="px-3 py-1 rounded-full bg-white/85 dark:bg-[#17131F]/80 text-[#8E1B3B] dark:text-[#FDA4AF] font-extrabold shrink-0 min-h-[36px]">Remove \u2715</button>
          </div>
        `:""}

        <!-- Chat Messages (Rounded Glossy Bubbles + Animated Typing Indicator) -->
        <div id="oneoraAiMessages" class="oneora-ai-messages p-4 sm:p-5 space-y-3.5 min-h-[320px] max-h-[54vh] overflow-y-auto">
          ${g.length?g.map((r,s)=>{const A=s===g.length-1&&r.isNew?" oneora-ai-bubble-enter":"",N=r.role==="user"?"oneora-ai-bubble oneora-ai-bubble-user":r.role==="error"?"oneora-ai-bubble oneora-ai-bubble-err":"oneora-ai-bubble oneora-ai-bubble-bot";return`
              <div class="flex ${r.role==="user"?"justify-end":"justify-start"}${A}">
                <div class="${N}">
                  <div class="whitespace-pre-wrap break-words">${v(r.text)}</div>
                  <div class="flex items-center justify-between gap-3 mt-2.5 text-[11px] opacity-80">
                    <span class="tabular-nums font-semibold">${v(r.at||"")}</span>
                    ${r.role==="assistant"?`<div class="flex items-center gap-1.5"><button type="button" data-ai-copy="${s}" class="oneora-ai-msg-action px-2.5 py-1 rounded-full bg-[#E4D9FF]/75 dark:bg-[#2D2347] text-[#3E26A0] dark:text-[#E4D9FF] font-extrabold min-h-[30px]">Copy</button><button type="button" data-ai-speak="${s}" class="oneora-ai-msg-action px-2.5 py-1 rounded-full bg-[#CFF3E2]/80 dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] font-extrabold min-h-[30px]">Speak</button></div>`:""}
                  </div>
                </div>
              </div>
            `}).join(""):`
            <div class="pastel-empty-state my-4 max-w-md mx-auto">
              <div class="oneora-icon-tile w-16 h-16 rounded-[22px] text-[#3E26A0] dark:text-[#E4D9FF] flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
              </div>
              <p class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">Ask ONEORA AI anything</p>
              <p class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">Attach a PDF, Word doc, or photo to summarize, translate between \u09AC\u09BE\u0982\u09B2\u09BE, English &amp; \u0939\u093F\u0928\u094D\u0926\u0940, analyze monthly spending, or draft formal letters.</p>
              <div class="flex flex-wrap items-center justify-center gap-2 pt-2">
                ${X.slice(0,4).map((r,s)=>`
                  <button type="button" data-ai-tpl="${s}" class="oneora-ai-followup-chip">${v(r.label)}</button>
                `).join("")}
              </div>
            </div>
          `}
          ${$?`
            <div class="oneora-ai-followup-row flex flex-wrap items-center gap-1.5 pt-1" aria-label="Suggested follow-ups">
              ${te.map((r,s)=>`
                <button type="button" data-ai-followup="${s}" class="oneora-ai-followup-chip">${v(r.label)}</button>
              `).join("")}
            </div>
          `:""}
          ${Y?`
            <div id="oneoraAiTypingIndicator" class="flex justify-start oneora-ai-bubble-enter" aria-live="polite">
              <div class="oneora-ai-typing-bubble">
                <span class="oneora-ai-typing-dots" aria-hidden="true">
                  <span class="oneora-ai-dot"></span>
                  <span class="oneora-ai-dot"></span>
                  <span class="oneora-ai-dot"></span>
                </span>
                <span>ONEORA AI is typing\u2026</span>
              </div>
            </div>
          `:""}
        </div>

        <!-- Frosted Pill Composer -->
        <form id="oneoraAiForm" class="oneora-ai-composer p-3 sm:p-4 border-t border-[var(--oneora-border)] flex flex-col gap-2">
          <div class="flex items-center gap-2">
            <label class="oneora-ai-icon-btn cursor-pointer w-11 h-11 rounded-full flex items-center justify-center shrink-0" title="Attach PDF, DOCX, TXT, or Image">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
              <input type="file" id="aiAttachFileInput" accept=".pdf,.docx,.txt,.csv,image/*" class="hidden" />
            </label>
            <button type="button" id="aiVoiceInputBtn" class="oneora-ai-icon-btn w-11 h-11 rounded-full flex items-center justify-center shrink-0" title="Voice Input" aria-label="Voice Input">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
            </button>
            <input type="text" id="aiPromptInput" autocomplete="off" maxlength="4000" placeholder="Ask in English, \u09AC\u09BE\u0982\u09B2\u09BE, or \u0939\u093F\u0928\u094D\u0926\u0940..." class="pastel-pill-input !rounded-full flex-1 min-w-0 text-sm font-medium" />
            <button type="submit" ${Y?"disabled":""} class="oneora-ai-send-btn px-5 h-11 rounded-full text-white text-xs font-extrabold shrink-0 disabled:opacity-50">Send</button>
          </div>
        </form>
      </div>
    `,(e=m.querySelector("#aiLangSelect"))==null||e.addEventListener("change",r=>{I=r.target.value,h("select")}),(i=m.querySelector("#aiPrivacyToggleBtn"))==null||i.addEventListener("click",()=>{h("select");const r=!fe();localStorage.setItem(ye,String(r)),r||localStorage.removeItem(ae),E(),w("Privacy Updated",r?"Chat history saving enabled locally.":"Private mode enabled \u2014 chat history will not be stored.","info")}),(c=m.querySelector("#aiClearChatBtn"))==null||c.addEventListener("click",()=>{h("medium"),g=[],localStorage.removeItem(ae),E()}),(p=m.querySelector("#aiClearContextBtn"))==null||p.addEventListener("click",()=>{h("light"),K="",H="",G="",xe="",U="",E()}),(l=m.querySelector("#aiAttachFileInput"))==null||l.addEventListener("change",r=>{var s;const u=(s=r.target.files)==null?void 0:s[0];u&&(h("light"),Ne(u).then(()=>h("success")).catch(A=>{h("error"),w("Attach Error",A.message,"error")}))}),(x=m.querySelector("#aiVoiceInputBtn"))==null||x.addEventListener("click",()=>{const r=t.SpeechRecognition||t.webkitSpeechRecognition;if(!r){h("error"),w("Voice Input","Speech recognition not available in this browser.","info");return}h("medium");const s=new r;s.lang=I==="bn"?"bn-IN":I==="hi"?"hi-IN":"en-IN",s.onresult=u=>{var A,N,o;const n=((o=(N=(A=u.results)==null?void 0:A[0])==null?void 0:N[0])==null?void 0:o.transcript)||"",a=m.querySelector("#aiPromptInput");a&&(a.value=n,a.focus(),h("success"))},s.start()}),m.querySelectorAll("[data-ai-offline-tpl]").forEach(r=>{r.addEventListener("click",()=>{const s=r.getAttribute("data-ai-offline-tpl")||"formal_letter",u=r.getAttribute("data-ai-offline-label")||"Template";Fe(u,s)})}),m.querySelectorAll("[data-ai-followup]").forEach(r=>{r.addEventListener("click",()=>{const s=te[Number(r.getAttribute("data-ai-followup"))];s&&(h("select"),oe(s.prompt,"Follow-up"))})}),m.querySelectorAll("[data-ai-tpl]").forEach(r=>{r.addEventListener("click",()=>{const s=X[Number(r.getAttribute("data-ai-tpl"))];if(!s)return;h("select");const u=m.querySelector("#aiPromptInput");if((!ue()||!navigator.onLine)&&s.offlineKind){Fe(s.label,s.offlineKind);return}if(s.action==="expenses"&&t.OneoraMoney){const A=t.OneoraMoney.getSummary(),N=`Analyze my monthly spending and suggest 3 realistic ways to save more. This Month Income: \u20B9${A.monthIncome}, Expense: \u20B9${A.monthExpense}, Savings: \u20B9${A.monthSavings}. Top categories: ${JSON.stringify(A.catSpend)}`;oe(N,"Expense Analysis")}else if(s.action==="planner"&&t.OneoraPlanner){const A=t.OneoraPlanner.getSummary(),N=`Create a calm, practical time-blocked daily schedule for today (${A.todayKey}). Today's events/tasks: ${A.todayEvents.map(o=>o.title).join(", ")||"None added yet"}. Upcoming reminders: ${A.upcomingReminders.slice(0,4).map(o=>`${o.title} at ${o.timeStr}`).join(", ")||"None"}.`;oe(N,"Daily Plan")}else u&&(u.value=s.prompt,u.focus())})}),m.querySelectorAll("[data-ai-copy]").forEach(r=>{r.addEventListener("click",()=>{const s=g[Number(r.getAttribute("data-ai-copy"))];s&&navigator.clipboard&&navigator.clipboard.writeText(s.text).then(()=>{h("success"),w("Copied","AI response copied to clipboard.","success")})})}),m.querySelectorAll("[data-ai-speak]").forEach(r=>{r.addEventListener("click",()=>{const s=g[Number(r.getAttribute("data-ai-speak"))];if(s&&"speechSynthesis"in t){h("light"),t.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s.text.slice(0,1200));u.lang=I==="bn"?"bn-IN":I==="hi"?"hi-IN":"en-IN",t.speechSynthesis.speak(u)}})}),(d=m.querySelector("#oneoraAiForm"))==null||d.addEventListener("submit",r=>{r.preventDefault();const s=m.querySelector("#aiPromptInput");if(!s||!s.value.trim())return;const u=s.value;s.value="",oe(u)})}t.addEventListener("online",()=>{document.getElementById("oneoraAiRoot")&&E()}),t.addEventListener("offline",()=>{document.getElementById("oneoraAiRoot")&&E()});let S="hub",ie="collage",se="pwd_clock",ge="expiry",Ee=null,P=null,R=1,Z=[],z=null;function me(){try{return JSON.parse(localStorage.getItem(ve)||"[]")||[]}catch(e){return[]}}function Ae(e){try{localStorage.setItem(ve,JSON.stringify(e))}catch(i){}}function le(){try{return JSON.parse(localStorage.getItem(we)||"[]")||[]}catch(e){return[]}}function Ce(e){try{localStorage.setItem(we,JSON.stringify(e))}catch(i){}document.dispatchEvent(new CustomEvent("oneora:plannerchange"))}const de=[{id:"redact",title:"PDF Redact",desc:"Permanently black-out and flatten private PDF text.",bg:"#FFD6D6",fg:"#8E1B3B",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="9" y1="9" x2="15" y2="15"/><line x1="15" y1="9" x2="9" y2="15"/></svg>'},{id:"collage",title:"Photo Collage",desc:"Combine 2 to 4 photos into a crisp HD grid.",bg:"#D6E8FF",fg:"#1A4B8C",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18"/><path d="M12 3v18"/></svg>'},{id:"watermark",title:"Watermark & BG",desc:"Stamp text watermark or fill transparent PNG backgrounds.",bg:"#EFEAFF",fg:"#5B3FD0",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/></svg>'},{id:"pwd_clock",title:"World Clock & Quick Key",desc:"Check global timezones and generate strong keys.",bg:"#CFF5FA",fg:"#0C667E",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>'},{id:"text_fmt",title:"Text Formatter",desc:"Count words, clean extra spaces and switch letter case.",bg:"#CFF3E2",fg:"#115E42",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>'},{id:"links",title:"Saved Links",desc:"Keep useful portal bookmarks stored offline.",bg:"#FFE7C2",fg:"#804800",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>'},{id:"expiry",title:"Expiry Tracker",desc:"Track Passport, DL, PUC and policy renewal dates.",bg:"#FFF1A8",fg:"#6E5000",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>'},{id:"directory",title:"India Helplines",desc:"Offline emergency numbers and official govt portals.",bg:"#FFD6D6",fg:"#8E1B3B",icon:'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>'}];function Se(e){return!e||e==="hub"?"hub":e==="imgpro"?"collage":e==="smartpro"?"pwd_clock":e==="indiadir"?"expiry":de.some(i=>i.id===e)?e:"hub"}function Re(){return S==="redact"?Me():S==="collage"?(ie="collage",be()):S==="watermark"?(ie="watermark",be()):S==="pwd_clock"||S==="text_fmt"||S==="links"?(se=S,Be()):S==="expiry"||S==="directory"?(ge=S,Ie()):""}function _e(e){const i=e.querySelector("#oneoraExtrasBody")||e;qe(i)}function _(e){const i=document.getElementById("oneoraExtrasRoot");if(!i)return;if(typeof e=="string"&&(S=Se(e)),S==="hub"){z&&(clearInterval(z),z=null),i.innerHTML=`
        <div class="oneora-tile-hub-grid is-wide-desktop pb-6">
          ${de.map(l=>`
            <button type="button" data-extra-tile="${l.id}" class="oneora-tile-hub-card">
              <div class="oneora-tile-hub-icon" style="background:${l.bg};color:${l.fg}">${l.icon}</div>
              <div class="oneora-tile-hub-title">${v(l.title)}</div>
              <div class="oneora-tile-hub-desc">${v(l.desc)}</div>
            </button>
          `).join("")}
        </div>
      `,i.querySelectorAll("[data-extra-tile]").forEach(l=>{l.addEventListener("click",()=>{const x=l.getAttribute("data-extra-tile");x&&(h("light"),_(x))})});return}const c=de.find(l=>l.id===S)||de[0];i.innerHTML=`
      <div class="space-y-4 pb-6">
        <div class="oneora-subscreen-bar">
          <button type="button" id="extrasBackHubBtn" class="oneora-subscreen-back">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
            <span>More Tools</span>
          </button>
          <h3 class="text-[17px] font-extrabold text-[var(--oneora-text)] truncate">${v(c.title)}</h3>
        </div>
        <div id="oneoraExtrasBody">
          ${Re()}
        </div>
      </div>
    `;const p=i.querySelector("#extrasBackHubBtn");p&&p.addEventListener("click",()=>{h("light"),_("hub")}),_e(i)}function Me(){return`
      <div class="bg-white dark:bg-[#151B2F] rounded-3xl border border-[#E6E9F2] dark:border-[#232C4A] p-5 shadow-sm space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="text-base font-extrabold text-[#14182B] dark:text-[#F5F6FC]">Permanent PDF Redaction &amp; Flattening</h3>
            <p class="text-xs text-[#647087] dark:text-[#A5ADC2] mt-0.5">Draw black boxes over sensitive Aadhaar, phone, or bank info. Pages are raster-flattened so hidden text is permanently destroyed.</p>
          </div>
          <label class="cursor-pointer px-4 py-2.5 rounded-xl bg-[#7457E8] hover:bg-[#5E42D4] text-white text-xs font-bold min-h-[42px] inline-flex items-center transition">
            Select PDF
            <input type="file" id="redactPdfInput" accept="application/pdf" class="hidden" />
          </label>
        </div>

        <div id="redactWorkspace" class="${P?"":"hidden"} space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="flex items-center gap-1.5">
              <button type="button" id="redactPrevPage" class="px-3 py-1.5 rounded-lg bg-[#F6F7FB] dark:bg-[#0C1020] font-bold">\u2039 Prev</button>
              <span id="redactPageLabel" class="font-extrabold tabular-nums">Page ${R}</span>
              <button type="button" id="redactNextPage" class="px-3 py-1.5 rounded-lg bg-[#F6F7FB] dark:bg-[#0C1020] font-bold">Next \u203A</button>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" id="redactUndoBtn" class="px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 font-bold">Undo Box</button>
              <button type="button" id="redactExportBtn" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold">Export Permanently Redacted PDF</button>
            </div>
          </div>
          <div class="overflow-auto rounded-2xl border border-[#E6E9F2] dark:border-[#232C4A] bg-[#F6F7FB] dark:bg-[#0C1020] p-3 flex justify-center">
            <canvas id="redactCanvas" class="max-w-full shadow-lg cursor-crosshair touch-none rounded"></canvas>
          </div>
        </div>
      </div>
    `}function be(){return ie==="watermark"?`
        <div class="bg-white dark:bg-[#151B2F] rounded-3xl border border-[#E6E9F2] dark:border-[#232C4A] p-5 shadow-sm space-y-3">
          <h3 class="text-base font-extrabold text-[#14182B] dark:text-[#F5F6FC]">Image Watermark, BG Fill &amp; Metadata</h3>
          <input type="file" id="imgWmFileInput" accept="image/*" class="block w-full text-xs text-[#647087] dark:text-[#A5ADC2]" />
          <div id="imgMetaInfo" class="text-[11px] font-semibold text-[#7457E8] dark:text-[#C4B5FD]"></div>
          <div class="grid grid-cols-2 gap-2">
            <input type="text" id="imgWmTextInput" value="ONEORA" placeholder="Watermark text" class="px-3 py-2 rounded-xl border border-[#E6E9F2] dark:border-[#232C4A] bg-[#F6F7FB] dark:bg-[#0C1020] text-xs font-bold min-h-[40px]" />
            <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#E6E9F2] dark:border-[#232C4A] bg-[#F6F7FB] dark:bg-[#0C1020]">
              <span class="text-[11px] font-bold">BG Color</span>
              <input type="color" id="imgBgColorInput" value="#ffffff" class="w-7 h-7 rounded border-0 cursor-pointer" />
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" id="imgApplyWmBtn" class="px-4 py-2 rounded-xl bg-[#7457E8] hover:bg-[#5E42D4] text-white text-xs font-bold min-h-[40px]">Apply Watermark &amp; Save</button>
            <button type="button" id="imgApplyBgBtn" class="px-4 py-2 rounded-xl bg-[#10152A] dark:bg-[#1D2540] text-white text-xs font-bold min-h-[40px]">Fill Transparent BG &amp; Save</button>
          </div>
        </div>
      `:`
      <div class="bg-white dark:bg-[#151B2F] rounded-3xl border border-[#E6E9F2] dark:border-[#232C4A] p-5 shadow-sm space-y-3">
        <h3 class="text-base font-extrabold text-[#14182B] dark:text-[#F5F6FC]">Offline Photo Collage Maker</h3>
        <p class="text-xs text-[#647087] dark:text-[#A5ADC2]">Pick 2 to 4 photos to build a crisp HD grid collage locally.</p>
        <input type="file" id="collageFilesInput" accept="image/*" multiple class="block w-full text-xs text-[#647087] dark:text-[#A5ADC2]" />
        <div class="flex items-center gap-2">
          <select id="collageLayoutSelect" class="px-3 py-2 rounded-xl border border-[#E6E9F2] dark:border-[#232C4A] bg-[#F6F7FB] dark:bg-[#0C1020] text-xs font-bold min-h-[40px]">
            <option value="2h">2 Photos Side-by-Side</option>
            <option value="2v">2 Photos Vertical</option>
            <option value="4g">4 Photos 2\xD72 Grid</option>
          </select>
          <button type="button" id="collageBuildBtn" class="px-4 py-2 rounded-xl bg-[#7457E8] hover:bg-[#5E42D4] text-white text-xs font-bold min-h-[40px]">Build &amp; Download Collage</button>
        </div>
        <canvas id="collagePreviewCanvas" class="hidden w-full rounded-xl border border-[#E6E9F2] dark:border-[#232C4A]"></canvas>
      </div>
    `}function He(){return`
      <div class="space-y-4">
        <div id="extraImgSubBarWrap">${t.OneoraSegTabs&&typeof t.OneoraSegTabs.renderHtml=="function"?t.OneoraSegTabs.renderHtml({storageKey:"oneora_tab_extras_img",attrName:"data-extra-img-tab",activeTab:ie,equal:!0,tabs:[{id:"collage",label:"Photo Collage"},{id:"watermark",label:"Watermark & BG"}]}):""}</div>
        <div id="extraImgSubBody" class="oneora-seg-panel">${be()}</div>
      </div>
    `}function Be(){const e=me();return se==="text_fmt"?`
        <div class="bg-white dark:bg-[#151B2F] rounded-3xl border border-[#E6E9F2] dark:border-[#232C4A] p-5 shadow-sm space-y-4">
          <h3 class="text-base font-extrabold text-[#14182B] dark:text-[#F5F6FC]">Text Formatter, Case &amp; Word Counter</h3>
          <textarea id="txtFmtInput" rows="5" placeholder="Paste or type text here to count words, clean spaces, or change case..." class="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E9F2] dark:border-[#232C4A] bg-[#F6F7FB] dark:bg-[#0C1020] text-xs text-[#14182B] dark:text-[#F5F6FC]"></textarea>
          <div id="txtFmtStats" class="text-[11px] font-bold text-[#7457E8] dark:text-[#C4B5FD] tabular-nums">0 words \xB7 0 characters \xB7 0 lines</div>
          <div class="flex flex-wrap gap-1.5">
            <button type="button" data-txt-op="upper" class="px-3 py-1.5 rounded-lg bg-[#F6F7FB] dark:bg-[#0C1020] text-xs font-bold">UPPER</button>
            <button type="button" data-txt-op="lower" class="px-3 py-1.5 rounded-lg bg-[#F6F7FB] dark:bg-[#0C1020] text-xs font-bold">lower</button>
            <button type="button" data-txt-op="title" class="px-3 py-1.5 rounded-lg bg-[#F6F7FB] dark:bg-[#0C1020] text-xs font-bold">Title Case</button>
            <button type="button" data-txt-op="clean" class="px-3 py-1.5 rounded-lg bg-[#F6F7FB] dark:bg-[#0C1020] text-xs font-bold">Clean Spaces</button>
            <button type="button" data-txt-op="copy" class="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">Copy</button>
          </div>
        </div>
      `:se==="links"?`
        <div class="bg-white dark:bg-[#151B2F] rounded-3xl border border-[#E6E9F2] dark:border-[#232C4A] p-5 shadow-sm space-y-4">
          <div>
            <h3 class="text-base font-extrabold text-[#14182B] dark:text-[#F5F6FC]">Saved Links &amp; Bookmarks</h3>
            <p class="text-xs text-[#647087] dark:text-[#A5ADC2] mt-0.5">Keep useful portals and quick links offline.</p>
          </div>
          <form id="linkSaverForm" class="flex gap-2">
            <input type="text" id="linkTitleInp" required placeholder="Label" class="w-1/3 px-3 py-2 rounded-xl border border-[#E6E9F2] dark:border-[#232C4A] bg-[#F6F7FB] dark:bg-[#0C1020] text-xs" />
            <input type="url" id="linkUrlInp" required placeholder="https://..." class="flex-1 px-3 py-2 rounded-xl border border-[#E6E9F2] dark:border-[#232C4A] bg-[#F6F7FB] dark:bg-[#0C1020] text-xs" />
            <button type="submit" class="px-3 py-2 rounded-xl bg-[#7457E8] hover:bg-[#5E42D4] text-white text-xs font-bold">Save</button>
          </form>
          <div class="space-y-1.5 max-h-60 overflow-y-auto">
            ${e.length?e.map((i,c)=>`
              <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F6F7FB] dark:bg-[#0C1020] text-xs">
                <a href="${v(i.url)}" target="_blank" rel="noopener noreferrer" class="font-bold text-[#7457E8] dark:text-[#C4B5FD] hover:underline truncate">${v(i.title)}</a>
                <button type="button" data-link-del="${c}" class="text-rose-500 font-bold">\u2715</button>
              </div>
            `).join(""):'<p class="text-xs text-[#647087] dark:text-[#A5ADC2] text-center py-4">No saved bookmarks yet.</p>'}
          </div>
        </div>
      `:`
      <div class="bg-white dark:bg-[#151B2F] rounded-3xl border border-[#E6E9F2] dark:border-[#232C4A] p-5 shadow-sm space-y-4">
        <h3 class="text-base font-extrabold text-[#14182B] dark:text-[#F5F6FC]">Strong Password Generator</h3>
        <div class="flex items-center gap-2">
          <input type="text" id="pwGenOutput" readonly placeholder="Click Generate..." class="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E6E9F2] dark:border-[#232C4A] bg-[#F6F7FB] dark:bg-[#0C1020] font-mono text-sm font-bold text-[#14182B] dark:text-[#F5F6FC] min-h-[44px]" />
          <button type="button" id="pwGenBtn" class="px-4 py-2.5 rounded-xl bg-[#7457E8] hover:bg-[#5E42D4] text-white text-xs font-bold min-h-[44px]">Generate</button>
          <button type="button" id="pwCopyBtn" class="px-3 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold min-h-[44px]">Copy</button>
        </div>
        <div class="flex items-center gap-3 text-xs font-bold text-[#647087] dark:text-[#A5ADC2]">
          <label>Length: <input type="number" id="pwLenInput" value="16" min="8" max="48" class="w-16 px-2 py-1 rounded-lg border border-[#E6E9F2] dark:border-[#232C4A] bg-[#F6F7FB] dark:bg-[#0C1020] ml-1" /></label>
          <label class="flex items-center gap-1"><input type="checkbox" id="pwSymbolsCheck" checked class="accent-[#7457E8]" /> Symbols</label>
        </div>

        <div class="pt-3 border-t border-[#E6E9F2] dark:border-[#232C4A] space-y-2">
          <h4 class="text-sm font-extrabold text-[#14182B] dark:text-[#F5F6FC]">World Clock</h4>
          <div id="worldClockGrid" class="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs"></div>
        </div>

        <div class="pt-3 border-t border-[#E6E9F2] dark:border-[#232C4A] flex flex-wrap gap-2">
          <button type="button" id="androidFlashBtn" class="px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-bold min-h-[40px]">Flashlight Toggle</button>
          <button type="button" id="androidAlarmBtn" class="px-3.5 py-2 rounded-xl bg-[#F3F0FF] dark:bg-[#7457E8]/20 text-[#7457E8] dark:text-[#C4B5FD] border border-[#7457E8]/25 text-xs font-bold min-h-[40px]">Open System Alarm</button>
        </div>
      </div>
    `}function Ue(){return`
      <div class="space-y-4">
        <div id="extraSmartSubBarWrap">${t.OneoraSegTabs&&typeof t.OneoraSegTabs.renderHtml=="function"?t.OneoraSegTabs.renderHtml({storageKey:"oneora_tab_extras_smart",attrName:"data-extra-smart-tab",activeTab:se,equal:!0,tabs:[{id:"pwd_clock",label:"Password & Clock"},{id:"text_fmt",label:"Text Formatter"},{id:"links",label:"Saved Links"}]}):""}</div>
        <div id="extraSmartSubBody" class="oneora-seg-panel">${Be()}</div>
      </div>
    `}function Ie(){const e=le(),i=[["112","National Emergency (All-in-One)"],["100","Police Control Room"],["101","Fire Brigade"],["102 / 108","Ambulance & Medical"],["1091","Women Helpline"],["1098","Childline India"],["1930","National Cyber Crime Helpline"],["139","Indian Railways Enquiry & PNR"]],c=[["DigiLocker Official","https://www.digilocker.gov.in"],["IRCTC / PNR Enquiry","https://www.indianrail.gov.in/enquiry/PNR/PnrEnquiry.html"],["India Post Pincode Finder","https://www.indiapost.gov.in/VAS/Pages/findpincode.aspx"],["EPFO Member Passbook","https://unifiedportal-mem.epfindia.gov.in/memberinterface/"],["Income Tax e-Filing","https://www.incometax.gov.in"],["IMD Official Weather","https://mausam.imd.gov.in"]];return ge==="directory"?`
        <div class="bg-white dark:bg-[#151B2F] rounded-3xl border border-[#E6E9F2] dark:border-[#232C4A] p-5 shadow-sm space-y-4">
          <h3 class="text-base font-extrabold text-[#14182B] dark:text-[#F5F6FC]">India Emergency Numbers (Offline)</h3>
          <div class="grid grid-cols-2 gap-2">
            ${i.map(([p,l])=>`
              <a href="tel:${v(p.split("/")[0].trim())}" class="p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900 flex flex-col">
                <span class="text-sm font-black text-rose-700 dark:text-rose-300 tabular-nums">${v(p)}</span>
                <span class="text-[11px] font-semibold text-[#647087] dark:text-[#A5ADC2]">${v(l)}</span>
              </a>
            `).join("")}
          </div>

          <div class="pt-3 border-t border-[#E6E9F2] dark:border-[#232C4A] space-y-2">
            <h4 class="text-sm font-extrabold text-[#14182B] dark:text-[#F5F6FC]">Verified Official Portals</h4>
            <div class="grid grid-cols-2 gap-2">
              ${c.map(([p,l])=>`
                <a href="${v(l)}" target="_blank" rel="noopener noreferrer" class="px-3 py-2.5 rounded-xl bg-[#F3F0FF]/70 dark:bg-[#0C1020] border border-[#E6E9F2] dark:border-[#232C4A] text-xs font-bold text-[#7457E8] dark:text-[#C4B5FD] hover:border-[#7457E8] truncate transition">${v(p)} \u2197</a>
              `).join("")}
            </div>
          </div>
        </div>
      `:`
      <div class="bg-white dark:bg-[#151B2F] rounded-3xl border border-[#E6E9F2] dark:border-[#232C4A] p-5 shadow-sm space-y-4">
        <h3 class="text-base font-extrabold text-[#14182B] dark:text-[#F5F6FC]">Document Vault Expiry Tracker</h3>
        <p class="text-xs text-[#647087] dark:text-[#A5ADC2]">Track Passport, Driving License, Vehicle Insurance, PUC, or Policy renewal dates.</p>
        <form id="docExpiryForm" class="grid grid-cols-12 gap-2">
          <input type="text" id="expDocName" required placeholder="Document (e.g. Car Insurance)" class="col-span-6 px-3 py-2 rounded-xl border border-[#E6E9F2] dark:border-[#232C4A] bg-[#F6F7FB] dark:bg-[#0C1020] text-xs font-semibold min-h-[40px]" />
          <input type="date" id="expDocDate" required class="col-span-4 px-2 py-2 rounded-xl border border-[#E6E9F2] dark:border-[#232C4A] bg-[#F6F7FB] dark:bg-[#0C1020] text-xs font-bold min-h-[40px]" />
          <button type="submit" class="col-span-2 rounded-xl bg-[#7457E8] hover:bg-[#5E42D4] text-white text-xs font-bold min-h-[40px]">Add</button>
        </form>
        <div class="space-y-2">
          ${e.length?e.map((p,l)=>{const x=Math.ceil((new Date(`${p.date}T00:00:00`).getTime()-Date.now())/864e5),d=x<0?"text-rose-600":x<=30?"text-amber-600":"text-emerald-600";return`
              <div class="flex items-center justify-between p-3 rounded-2xl bg-[#F6F7FB] dark:bg-[#0C1020] border border-[#E6E9F2] dark:border-[#232C4A] text-xs">
                <div>
                  <p class="font-bold text-[#14182B] dark:text-[#F5F6FC]">${v(p.name)}</p>
                  <p class="text-[11px] font-bold ${d} tabular-nums">Expires ${v(p.date)} (${x<0?"Expired":`${x} days left`})</p>
                </div>
                <button type="button" data-exp-del="${l}" class="text-rose-500 font-bold px-2">\u2715</button>
              </div>
            `}).join(""):'<p class="text-xs text-[#647087] dark:text-[#A5ADC2] text-center py-4">No document expiry alerts added yet.</p>'}
        </div>
      </div>
    `}function We(){return`
      <div class="space-y-4">
        <div id="extraIndiaSubBarWrap">${t.OneoraSegTabs&&typeof t.OneoraSegTabs.renderHtml=="function"?t.OneoraSegTabs.renderHtml({storageKey:"oneora_tab_extras_india",attrName:"data-extra-india-tab",activeTab:ge,equal:!0,tabs:[{id:"expiry",label:"Expiry Tracker"},{id:"directory",label:"Helplines & Portals"}]}):""}</div>
        <div id="extraIndiaSubBody" class="oneora-seg-panel">${Ie()}</div>
      </div>
    `}async function V(){if(!P)return;const e=document.getElementById("redactCanvas"),i=document.getElementById("redactPageLabel");if(!e)return;const c=await P.getPage(R),p=c.getViewport({scale:1.35});e.width=p.width,e.height=p.height;const l=e.getContext("2d");await c.render({canvasContext:l,viewport:p}).promise,l.fillStyle="#000000",Z.filter(x=>x.page===R).forEach(x=>{l.fillRect(x.x*e.width,x.y*e.height,x.w*e.width,x.h*e.height)}),i&&(i.textContent=`Page ${R} / ${P.numPages}`)}function qe(e){var i,c,p,l,x,d,m,T,C,L,J,ce,X,ee;const te=e.querySelector("#redactPdfInput");te&&te.addEventListener("change",async o=>{var n,a;const b=(n=o.target.files)==null?void 0:n[0];!b||!t.pdfjsLib||(Ee=await b.arrayBuffer(),P=await t.pdfjsLib.getDocument({data:Ee.slice(0)}).promise,R=1,Z=[],(a=e.querySelector("#redactWorkspace"))==null||a.classList.remove("hidden"),await V())});const j=e.querySelector("#redactCanvas");if(j){let o=!1,n=0,a=0;const b=f=>{const k=j.getBoundingClientRect(),B=f.touches?f.touches[0].clientX:f.clientX,M=f.touches?f.touches[0].clientY:f.clientY;return{x:Math.max(0,Math.min(1,(B-k.left)/k.width)),y:Math.max(0,Math.min(1,(M-k.top)/k.height))}},y=f=>{f.preventDefault(),o=!0;const k=b(f);n=k.x,a=k.y},F=f=>{if(!o)return;o=!1;const k=b(f.changedTouches?{touches:f.changedTouches}:f),B=Math.min(n,k.x),M=Math.min(a,k.y),O=Math.abs(k.x-n),D=Math.abs(k.y-a);O>.01&&D>.01&&(Z.push({page:R,x:B,y:M,w:O,h:D}),V())};j.addEventListener("mousedown",y),j.addEventListener("mouseup",F),j.addEventListener("touchstart",y,{passive:!1}),j.addEventListener("touchend",F),P&&V()}(i=e.querySelector("#redactPrevPage"))==null||i.addEventListener("click",()=>{P&&R>1&&(R-=1,V())}),(c=e.querySelector("#redactNextPage"))==null||c.addEventListener("click",()=>{P&&R<P.numPages&&(R+=1,V())}),(p=e.querySelector("#redactUndoBtn"))==null||p.addEventListener("click",()=>{Z.pop(),V()}),(l=e.querySelector("#redactExportBtn"))==null||l.addEventListener("click",async()=>{if(!(!P||!t.PDFLib)){t.utils.showLoader("Flattening & permanently redacting PDF...");try{const o=await t.PDFLib.PDFDocument.create(),n=document.createElement("canvas"),a=n.getContext("2d");for(let y=1;y<=P.numPages;y++){const F=await P.getPage(y),f=F.getViewport({scale:1.8});n.width=f.width,n.height=f.height,await F.render({canvasContext:a,viewport:f}).promise,a.fillStyle="#000000",Z.filter(O=>O.page===y).forEach(O=>{a.fillRect(O.x*n.width,O.y*n.height,O.w*n.width,O.h*n.height)});const k=n.toDataURL("image/jpeg",.9),B=await o.embedJpg(k);o.addPage([f.width*.5,f.height*.5]).drawImage(B,{x:0,y:0,width:f.width*.5,height:f.height*.5})}const b=await o.save();t.utils.downloadBlob(new Blob([b],{type:"application/pdf"}),`ONEORA_Redacted_Flattened_${Date.now()}.pdf`),w("Permanent Redaction Complete","All redacted areas were permanently raster-flattened.","success")}catch(o){w("Redaction Failed",o instanceof Error?o.message:"Error flattening PDF.","error")}finally{t.utils.hideLoader()}}}),(x=e.querySelector("#collageBuildBtn"))==null||x.addEventListener("click",async()=>{var o;const n=Array.from(((o=e.querySelector("#collageFilesInput"))==null?void 0:o.files)||[]).slice(0,4);if(n.length<2){w("Select Photos","Pick at least 2 photos to create a collage.","info");return}const a=e.querySelector("#collageLayoutSelect").value,b=await Promise.all(n.map(D=>new Promise((pe,he)=>{const ne=new FileReader;ne.onload=()=>{const Q=new Image;Q.onload=()=>pe(Q),Q.onerror=he,Q.src=String(ne.result)},ne.readAsDataURL(D)}))),y=e.querySelector("#collagePreviewCanvas"),F=20,f=a==="2v"?1:2,k=a==="2h"?1:2,B=700,M=700;y.width=f*B+(f+1)*F,y.height=k*M+(k+1)*F;const O=y.getContext("2d");O.fillStyle="#ffffff",O.fillRect(0,0,y.width,y.height),b.slice(0,f*k).forEach((D,pe)=>{const he=pe%f,ne=Math.floor(pe/f),Q=F+he*(B+F),je=F+ne*(M+F),De=Math.max(B/D.width,M/D.height),Pe=B/De,Te=M/De;O.drawImage(D,(D.width-Pe)/2,(D.height-Te)/2,Pe,Te,Q,je,B,M)}),y.classList.remove("hidden"),y.toBlob(D=>{D&&t.utils.downloadBlob(D,`ONEORA_Collage_${Date.now()}.jpg`),w("Collage Saved","HD photo collage downloaded.","success")},"image/jpeg",.92)});let $=null;(d=e.querySelector("#imgWmFileInput"))==null||d.addEventListener("change",o=>{var n;const a=(n=o.target.files)==null?void 0:n[0];if(!a)return;const b=new FileReader;b.onload=()=>{const y=new Image;y.onload=()=>{$=y;const F=e.querySelector("#imgMetaInfo");F&&(F.textContent=`${a.name} \xB7 ${y.width}\xD7${y.height}px \xB7 ${(a.size/1024).toFixed(1)} KB \xB7 ${a.type}`)},y.src=String(b.result)},b.readAsDataURL(a)}),(m=e.querySelector("#imgApplyWmBtn"))==null||m.addEventListener("click",()=>{if(!$){w("Pick Image","Choose an image first.","info");return}const o=e.querySelector("#imgWmTextInput").value||"ONEORA",n=document.createElement("canvas");n.width=$.width,n.height=$.height;const a=n.getContext("2d");a.drawImage($,0,0),a.save(),a.translate(n.width/2,n.height/2),a.rotate(-Math.PI/6),a.font=`bold ${Math.max(24,Math.round(n.width/14))}px Plus Jakarta Sans, sans-serif`,a.fillStyle="rgba(255,255,255,0.45)",a.textAlign="center",a.fillText(o,0,0),a.restore(),n.toBlob(b=>{b&&t.utils.downloadBlob(b,`ONEORA_Watermarked_${Date.now()}.jpg`)},"image/jpeg",.92)}),(T=e.querySelector("#imgApplyBgBtn"))==null||T.addEventListener("click",()=>{if(!$){w("Pick Image","Choose an image first.","info");return}const o=e.querySelector("#imgBgColorInput").value||"#ffffff",n=document.createElement("canvas");n.width=$.width,n.height=$.height;const a=n.getContext("2d");a.fillStyle=o,a.fillRect(0,0,n.width,n.height),a.drawImage($,0,0),n.toBlob(b=>{b&&t.utils.downloadBlob(b,`ONEORA_BG_${Date.now()}.jpg`)},"image/jpeg",.92)});const r=()=>{var o,n;const a=Math.max(8,Math.min(48,Number(((o=e.querySelector("#pwLenInput"))==null?void 0:o.value)||16))),y="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"+(((n=e.querySelector("#pwSymbolsCheck"))==null?void 0:n.checked)!==!1?"!@#$%^&*()-_=+":""),F=new Uint32Array(a);crypto.getRandomValues(F);let f="";for(let B=0;B<a;B++)f+=y[F[B]%y.length];const k=e.querySelector("#pwGenOutput");k&&(k.value=f)};(C=e.querySelector("#pwGenBtn"))==null||C.addEventListener("click",r),(L=e.querySelector("#pwCopyBtn"))==null||L.addEventListener("click",()=>{var o;const n=(o=e.querySelector("#pwGenOutput"))==null?void 0:o.value;n&&navigator.clipboard&&navigator.clipboard.writeText(n).then(()=>w("Password Copied","Copied safely to clipboard.","success"))}),e.querySelector("#pwGenOutput")&&r(),z&&clearInterval(z);const s=e.querySelector("#worldClockGrid");if(s){const o=[["Kolkata (IST)","Asia/Kolkata"],["London","Europe/London"],["New York","America/New_York"],["Dubai","Asia/Dubai"],["Singapore","Asia/Singapore"],["Tokyo","Asia/Tokyo"]],n=()=>{const a=new Date;s.innerHTML=o.map(([b,y])=>{const F=a.toLocaleTimeString("en-IN",{timeZone:y,hour:"2-digit",minute:"2-digit",hour12:!0});return`<div class="p-2.5 rounded-xl bg-slate-50 dark:bg-[#151B2B] border border-slate-200 dark:border-slate-800"><div class="text-[10px] font-bold text-slate-400">${b}</div><div class="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">${F}</div></div>`}).join("")};n(),z=setInterval(n,1e4)}(J=e.querySelector("#androidFlashBtn"))==null||J.addEventListener("click",()=>{t.AndroidBridge&&typeof t.AndroidBridge.toggleFlashlight=="function"?t.AndroidBridge.toggleFlashlight():w("Android Device Feature","Flashlight toggle works natively inside the ONEORA Android APK.","info")}),(ce=e.querySelector("#androidAlarmBtn"))==null||ce.addEventListener("click",()=>{t.AndroidBridge&&typeof t.AndroidBridge.openSystemAlarm=="function"?t.AndroidBridge.openSystemAlarm():w("Android Device Feature","System Alarm shortcut opens Android Clock inside the ONEORA APK.","info")});const u=e.querySelector("#txtFmtInput"),A=e.querySelector("#txtFmtStats"),N=()=>{if(!u||!A)return;const o=u.value,n=o.trim()?o.trim().split(/\s+/).length:0,a=o?o.split(/\n/).length:0;A.textContent=`${n} words \xB7 ${o.length} characters \xB7 ${a} lines`};u==null||u.addEventListener("input",N),e.querySelectorAll("[data-txt-op]").forEach(o=>{o.addEventListener("click",()=>{if(!u)return;const n=o.getAttribute("data-txt-op");n==="upper"?u.value=u.value.toUpperCase():n==="lower"?u.value=u.value.toLowerCase():n==="title"?u.value=u.value.replace(/\w\S*/g,a=>a.charAt(0).toUpperCase()+a.slice(1).toLowerCase()):n==="clean"?u.value=u.value.replace(/[ \t]+/g," ").replace(/\n{3,}/g,`

`).trim():n==="copy"&&navigator.clipboard&&navigator.clipboard.writeText(u.value).then(()=>w("Copied","Formatted text copied.","success")),N()})}),(X=e.querySelector("#linkSaverForm"))==null||X.addEventListener("submit",o=>{o.preventDefault();const n=e.querySelector("#linkTitleInp").value.trim(),a=e.querySelector("#linkUrlInp").value.trim();if(!n||!/^https?:\/\//i.test(a)){w("Invalid URL","Use a valid https:// URL.","error");return}const b=me();b.unshift({title:n,url:a}),Ae(b.slice(0,50)),_()}),e.querySelectorAll("[data-link-del]").forEach(o=>{o.addEventListener("click",()=>{const n=Number(o.getAttribute("data-link-del")),a=me();a.splice(n,1),Ae(a),_()})}),(ee=e.querySelector("#docExpiryForm"))==null||ee.addEventListener("submit",o=>{o.preventDefault();const n=e.querySelector("#expDocName").value.trim(),a=e.querySelector("#expDocDate").value;if(!n||!a)return;const b=le();b.unshift({name:n,date:a}),Ce(b),w("Expiry Tracked",`Renewal alert added for ${n}.`,"success"),_()}),e.querySelectorAll("[data-exp-del]").forEach(o=>{o.addEventListener("click",()=>{const n=Number(o.getAttribute("data-exp-del")),a=le();a.splice(n,1),Ce(a),_()})})}const Oe={init(){E(),_()},renderAi:E,renderExtras:_,isSubOpen(){return S!=="hub"},backToHub(){_("hub")},openAi(){typeof t.openOneoraTool=="function"&&t.openOneoraTool("oneoraAiTab"),E()},openExtraSubTab(e){S=Se(e),typeof t.openOneoraTool=="function"&&t.openOneoraTool("oneoraExtrasTab"),_()},getUpcomingExpiries(){return le().filter(e=>Math.ceil((new Date(`${e.date}T00:00:00`).getTime()-Date.now())/864e5)<=45)}};t.OneoraExtras=Oe,document.addEventListener("DOMContentLoaded",()=>Oe.init())})(window);
