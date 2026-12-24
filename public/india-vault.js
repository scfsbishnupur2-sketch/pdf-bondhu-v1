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
(function(global) {
  const TOOL_CATALOG = [
    // PDF Studio
    { id: "pdfReaderTool", cat: "pdf", name: "Document Reader", desc: "All-Document Reader — PDF, Word, Excel, PPT, Photo & ZIP full-screen, ad-free", popular: true, keywords: "read pdf viewer open word doc docx excel xls xlsx csv ppt pptx powerpoint rtf txt photo image zip extract reader ad free night mode sepia search" },
    { id: "pdfScanner", cat: "pdf", name: "Document Scanner", desc: "AI Document Scanner — Auto 4-corner crop, Magic Color & instant PDF", popular: true, keywords: "scan document camera adobe auto crop photo to pdf" },
    { id: "pdfCompress", cat: "pdf", name: "Compress PDF", desc: "Shrink PDF to exact KB or MB size locally", popular: true, keywords: "compress pdf reduce pdf size shrink kb mb small" },
    { id: "pdfIncreaseSize", cat: "pdf", name: "Increase PDF Size", desc: "Pad PDF up to exact KB or MB size locally without changing pages", popular: true, isNew: true, keywords: "increase pdf size pad pdf bigger kb mb minimum size portal upload" },
    { id: "pdfMerge", cat: "pdf", name: "Merge PDF", desc: "Combine two or more PDFs into one file", popular: true, keywords: "merge pdf merge two pdfs combine join pdf" },
    { id: "pdfSplit", cat: "pdf", name: "Split PDF", desc: "Split & Extract specific pages or page ranges cleanly", popular: false, keywords: "split pdf extract pages cut remove pages" },
    { id: "pdfEdit", cat: "pdf", name: "Edit PDF", desc: "Add text, whiteout, highlight, draw & insert images", popular: true, keywords: "edit pdf write text whiteout highlight draw annotate" },
    { id: "pdfOrganize", cat: "pdf", name: "Organize PDF", desc: "Rotate, reorder or delete PDF pages visually", popular: false, keywords: "rotate pdf organize reorder pages delete flip" },
    { id: "pdfWatermark", cat: "pdf", name: "Watermark PDF", desc: "Stamp custom watermarks & page numbering on PDFs", popular: false, keywords: "watermark stamp page numbers footer header pdf" },
    { id: "pdfSign", cat: "pdf", name: "Sign PDF", desc: "PDF E-Signature — Draw or upload signature & attest pages", popular: false, keywords: "sign pdf e-signature attest draw signature" },
    { id: "pdfSigVerify", cat: "pdf", name: "Verify Signature", desc: "Verify Digital Signature on e-Aadhaar, PAN & Govt PDFs", popular: true, keywords: "verify digital signature aadhaar pan certificate check" },
    { id: "pdfSecurityTool", cat: "pdf", name: "Lock / Unlock PDF", desc: "Protect with 128-bit password or unlock authorized PDFs", popular: false, keywords: "password protect lock unlock decrypt remove password pdf" },
    { id: "pdfToImgTool", cat: "pdf", name: "PDF to Images", desc: "Export PDF pages to HD JPG/PNG or bulk ZIP", popular: false, keywords: "pdf to image jpg png convert pages export zip" },
    { id: "pdfCompareTool", cat: "pdf", name: "Compare PDFs", desc: "Side-by-side visual preview & text diff checker for two PDFs", popular: false, keywords: "compare pdf diff differences check two pdfs" },
    { id: "pdfRepair", cat: "pdf", name: "Repair PDF", desc: "Repair Corrupted PDF — fix damaged XRef tables & rescue pages", popular: false, keywords: "repair pdf fix corrupted broken damaged recover" },
    { id: "textToPdf", cat: "pdf", name: "Text to PDF", desc: "Turn letters, applications or notes into clean A4 PDF", popular: false, keywords: "text to pdf notes letter application write" },
    { id: "pdfMetadataTool", cat: "pdf", name: "PDF Metadata", desc: "PDF Metadata Viewer & Editor — Title, Author, Subject & Date", popular: false, keywords: "metadata viewer editor author title date properties" },
    // Photo Lab
    { id: "passportMaker", cat: "image", name: "Passport Photo", desc: "Passport Photo Maker — 35×45mm India/PAN/Visa photo & A4 sheet", popular: true, keywords: "make passport photo size maker sheet a4 4x6 background" },
    { id: "imageCompress", cat: "image", name: "KB Size Reducer", desc: "Image Size Reducer (KB) — shrink photo to 20KB, 50KB, 100KB or custom", popular: true, keywords: "reduce image size kb compress photo shrink" },
    { id: "imageIncreaseSize", cat: "image", name: "Increase Image Size", desc: "Increase JPG, PNG or WebP to exact KB or MB size locally", popular: true, isNew: true, keywords: "increase image size kb mb photo pad bigger minimum size upload" },
    { id: "imgToPdf", cat: "image", name: "Images to PDF", desc: "Convert JPG, PNG & WebP photos into a clean PDF", popular: true, keywords: "convert image to pdf jpg to pdf photos album" },
    { id: "imgResize", cat: "image", name: "Signature Resizer", desc: "Signature & ID Photo Resizer — exact px & KB for PAN, SSC, UPSC", popular: false, keywords: "signature resizer id card photo resizer exam form" },
    { id: "idCardMaker", cat: "image", name: "ID Card Maker", desc: "ID Card 2-in-1 A4 Maker — Front & Back Aadhaar/PAN/Voter on 1 page", popular: false, keywords: "id card front back aadhaar pan voter a4 pdf" },
    { id: "imgCropTool", cat: "image", name: "Image Cropper", desc: "Crop, rotate & flip images with exact aspect ratios", popular: false, keywords: "image cropper crop photo cut aspect ratio rotate" },
    { id: "imgConvert", cat: "image", name: "Image Converter", desc: "Image Format Converter — switch between JPG, PNG & WebP offline", popular: false, keywords: "image converter format jpg png webp" },
    { id: "ocrScanner", cat: "image", name: "Offline OCR", desc: "Offline Bengali + English OCR — extract text from photos & PDFs + send to Bijoy", popular: true, keywords: "ocr text extractor bengali bangla english offline scan text bijoy image to text" },
    // Work Desk
    { id: "oneoraOfficeProTool", sub: "bangla_convert", cat: "office", name: "Unicode ↔ Bijoy", desc: "Offline Bangla Unicode (Avro) ↔ Bijoy (SutonnyMJ) Converter with history", popular: true, isNew: true, keywords: "bangla bengali unicode bijoy avro sutonnymj ansi font converter office typing" },
    { id: "oneoraOfficeProTool", sub: "excel_helper", cat: "office", name: "Excel Helper", desc: "Live Column Stats, 1-tap SUM/AVG/Sort/Clean in Reader + Formula Builder", popular: true, keywords: "excel helper formula sum average vlookup if countif sort clean spreadsheet xlsx csv" },
    { id: "excelMerge", cat: "office", name: "Excel Merger", desc: "Combine multiple Excel & CSV spreadsheets cleanly", popular: false, keywords: "excel merger merge xlsx combine spreadsheets" },
    { id: "excelCleaner", cat: "office", name: "Excel Cleaner", desc: "Remove duplicate rows from spreadsheets automatically", popular: false, keywords: "excel cleaner remove duplicates clean rows" },
    { id: "pdfToExcel", cat: "office", name: "PDF to Excel", desc: "Extract PDF tables & lines into Excel (.xlsx)", popular: false, keywords: "pdf to excel table extract spreadsheet" },
    { id: "csvViewerTool", cat: "office", name: "CSV Viewer", desc: "CSV & Spreadsheet Viewer — preview tables & convert CSV to Excel", popular: false, keywords: "csv viewer spreadsheet preview csv to excel" },
    { id: "zipStudioTool", cat: "office", name: "ZIP Studio", desc: "ZIP Creator & Extractor — compress files to ZIP or unzip archives", popular: false, keywords: "zip creator extractor archive compress unzip" },
    // Calculators Hub & 12 Individual Calculator Screens
    { id: "calcHubScreen", cat: "daily", name: "Calculators", desc: "EMI, SIP, Gold, GST, Loan Compare & trading", popular: true, keywords: "calculate gst calculate emi calculator scientific age percentage sip lumpsum gold brokerage loan comparison" },
    { id: "calcEmiScreen", cat: "finance", hubChild: true, name: "Loan & EMI", desc: "Monthly loan EMI, interest & full report", popular: true, keywords: "emi loan home car personal interest prepayment amortization calculator লোন ইএমআই" },
    { id: "calcSipScreen", cat: "finance", hubChild: true, name: "SIP Calculator", desc: "Mutual fund SIP wealth growth & Step-Up plan", popular: true, keywords: "sip mutual fund wealth return step up inflation calculator finance এসআইপি" },
    { id: "calcLumpsumScreen", cat: "finance", hubChild: true, name: "Lumpsum Calculator", desc: "One-time mutual fund investment growth", popular: false, keywords: "lumpsum mutual fund compounding wealth calculator" },
    { id: "calcGoldScreen", cat: "finance", name: "Gold & Price Tools", desc: "24K/22K/18K gold in Gram & Vori/Ana", popular: true, keywords: "gold price rate sonar dam vori ana roti hallmark 22k 24k making charge gst jewellery সোনা ভরি আনা" },
    { id: "calcGstScreen", cat: "finance", hubChild: true, name: "GST Calculator", desc: "CGST, SGST & IGST add or remove tax billing", popular: false, keywords: "gst cgst sgst igst tax shop billing calculator জিএসটি" },
    { id: "calcDiscountScreen", cat: "finance", hubChild: true, name: "Discount Calculator", desc: "Stacked sale deals, coupons & final price", popular: false, keywords: "discount mrp coupon off sale final price calculator ছাড় ডিসকাউন্ট" },
    { id: "calcPercentageScreen", cat: "daily", hubChild: true, name: "Percentage", desc: "Quick X% of Y & percent change calculator", popular: false, keywords: "percentage percent change discount ratio calculator" },
    { id: "calcAgeScreen", cat: "daily", hubChild: true, name: "Age Calculator", desc: "Exact age in years, months & days", popular: false, keywords: "age calculator birthday date difference exact years months days" },
    { id: "calcScientificScreen", cat: "daily", hubChild: true, name: "Scientific Calculator", desc: "Trig, logs, powers & standard keypad", popular: false, keywords: "scientific calculator math sin cos tan log sqrt calculator" },
    { id: "calcBrokerageScreen", cat: "finance", hubChild: true, name: "Option Brokerage", desc: "NSE/BSE F&O brokerage, STT & breakeven", popular: true, isNew: true, keywords: "option brokerage scalping nifty banknifty sensex stt charges breakeven trading অপশন ব্রোকারেজ" },
    { id: "calcRiskRewardScreen", cat: "finance", hubChild: true, name: "Risk-Reward", desc: "Position sizing, stop-loss & R:R ratio", popular: false, keywords: "risk reward stop loss target lot size position sizing trading" },
    { id: "calcLoanCompareScreen", cat: "finance", hubChild: true, name: "Loan Comparison", desc: "Compare 2 loans, EMI & total interest savings", popular: false, isNew: true, keywords: "loan comparison compare two loans emi interest savings bank rate tenure calculator" },
    // Unit Converters Hub & 10 Standalone Converter Screens
    { id: "convHubScreen", cat: "daily", name: "Unit Converters", desc: "Length, weight, area, temp, currency & bill", popular: true, keywords: "unit converter length weight area volume temp speed time data currency electricity bill" },
    { id: "convLengthScreen", cat: "daily", hubChild: true, name: "Length Converter", desc: "Meters, cm, km, feet, inches & miles", popular: false, keywords: "length converter meter feet inch cm km miles" },
    { id: "convWeightScreen", cat: "daily", hubChild: true, name: "Weight Converter", desc: "Kilograms, grams, pounds, ounces & tonnes", popular: false, keywords: "weight converter kg gram pound lb ounce tonne" },
    { id: "convAreaScreen", cat: "daily", hubChild: true, name: "Area Converter", desc: "Sq ft, sq meter, acre, hectare & bigha", popular: false, keywords: "area converter sq ft sq meter acre hectare bigha" },
    { id: "convVolumeScreen", cat: "daily", hubChild: true, name: "Volume Converter", desc: "Liters, milliliters, gallons & cubic feet", popular: false, keywords: "volume converter liter ml gallon cup fluid oz" },
    { id: "convTemperatureScreen", cat: "daily", hubChild: true, name: "Temperature", desc: "Celsius, Fahrenheit & Kelvin converter", popular: false, keywords: "temperature converter celsius fahrenheit kelvin" },
    { id: "convSpeedScreen", cat: "daily", hubChild: true, name: "Speed Converter", desc: "km/h, m/s, mph & knots converter", popular: false, keywords: "speed converter kmh mph mps knots" },
    { id: "convTimeScreen", cat: "daily", hubChild: true, name: "Time Converter", desc: "Seconds, minutes, hours, days & weeks", popular: false, keywords: "time converter seconds minutes hours days weeks" },
    { id: "convDataScreen", cat: "daily", hubChild: true, name: "Data Storage", desc: "Bytes, KB, MB, GB & TB converter", popular: false, keywords: "data storage converter kb mb gb tb bytes" },
    { id: "convCurrencyScreen", cat: "finance", hubChild: true, name: "Currency Converter", desc: "INR, USD, EUR, GBP, AED & BDT rates", popular: false, keywords: "currency converter inr usd eur gbp aed bdt exchange" },
    { id: "convElectricityScreen", cat: "daily", hubChild: true, name: "Electricity Bill", desc: "Estimate monthly home kWh charges & tariff", popular: false, keywords: "electricity bill unit kwh tariff estimator power calculator" },
    // Standalone Everyday Productivity Tools (plus legacy Notes & Timer Hub kept searchable)
    { id: "notesTimerHubScreen", cat: "daily", hubChild: true, name: "Notes & Timer", desc: "Notes, to-do, shopping, timer & reminders", popular: false, keywords: "notes todo shopping list stopwatch timer reminders" },
    { id: "toolNotesScreen", cat: "daily", name: "Notes", desc: "Pin, color-tag & export notes to PDF", popular: true, keywords: "quick notes memo checklist pin pdf export" },
    { id: "toolTodoScreen", cat: "daily", name: "To-Do", desc: "Checkable daily tasks saved offline", popular: false, keywords: "todo list tasks checklist daily" },
    { id: "toolShoppingScreen", cat: "daily", name: "Shopping List", desc: "Grocery & market list with running total", popular: false, keywords: "shopping list grocery market price total" },
    { id: "toolTimerScreen", cat: "daily", name: "Timer & Stopwatch", desc: "Countdown alert timer & precision stopwatch", popular: false, keywords: "timer stopwatch countdown alarm lap clock" },
    { id: "toolRemindersScreen", cat: "daily", name: "Reminders", desc: "Timed alerts synced privately on phone", popular: false, keywords: "reminders alarm medicine bill daily alert" },
    // QR Tools Hub & 3 Standalone Screens
    { id: "qrSpeedHubScreen", cat: "daily", name: "QR Tools", desc: "QR scanner, UPI/Wi-Fi QR maker & speed test", popular: true, keywords: "create qr code qr scanner wifi qr barcode internet speed test" },
    { id: "toolQrScanScreen", cat: "daily", hubChild: true, name: "QR Scanner", desc: "Decode QR & barcodes via camera or image", popular: true, keywords: "qr scanner barcode reader camera scan image" },
    { id: "toolQrMakerScreen", cat: "daily", hubChild: true, name: "QR Maker", desc: "Create URL, UPI & Wi-Fi QR code PNGs", popular: true, keywords: "qr generator maker wifi qr upi url png" },
    { id: "toolSpeedTestScreen", cat: "daily", hubChild: true, name: "Quick Speed Test", desc: "Instant ping & HTTP download throughput", popular: false, needsInternet: true, keywords: "speed test ping download mbps internet wifi" },
    // Everyday Social & Voice Tools
    { id: "oneoraSocialTool", sub: "wa_direct", cat: "daily", name: "Direct WhatsApp Chat", desc: "Message any WhatsApp number without saving contact + Chat QR", popular: true, keywords: "whatsapp direct chat message without saving number wa.me qr link phone হোয়াটসঅ্যাপ" },
    { id: "oneoraSocialTool", sub: "social_img", cat: "image", name: "Social Image Compressor", desc: "Offline WhatsApp DP, Status, Instagram, YouTube & Facebook compressor", popular: true, keywords: "social image compressor resizer whatsapp dp status instagram post youtube thumbnail facebook cover ছবি" },
    { id: "oneoraSocialTool", sub: "ai_social", cat: "daily", hubChild: true, name: "AI Caption & Bio", desc: "Bengali/English/Banglish Captions, Profile Bios & Hashtags (Needs internet + offline templates)", popular: false, needsInternet: true, keywords: "ai caption bio hashtag generator instagram facebook whatsapp status youtube bengali banglish ক্যাপশন" },
    { id: "oneoraVoiceHelperTool", sub: "voice_notes", cat: "daily", name: "Voice Typing", desc: "Voice-to-Text in Bengali, English & Hindi — dictate notes & save offline", popular: true, keywords: "voice to text bengali bangla speech typing dictation mic notes audio ভয়েস বাংলা টাইপিং" },
    { id: "oneoraVoiceHelperTool", sub: "letter_drafts", cat: "india", name: "Letters & Applications", desc: "108 offline drafts in English, Bengali & Hindi — PDF & DOCX", popular: true, keywords: "letter application draft bengali hindi dorkhasto leave bank kyc job complaint pdf docx ration card certificate fir rti দরখাস্ত চিঠি আবেদনপত্র पत्र आवेदन" },
    { id: "oneoraVoiceHelperTool", sub: "quick_reminders", cat: "daily", hubChild: true, name: "Offline Reminders", desc: "Quick Medicine, Bill, EMI & Call Reminders — synced offline with Life Planner", popular: false, keywords: "reminder medicine bill emi alarm alert daily helper offline planner রিমাইন্ডার" },
    // Bharat Desk, Private Vault, Planner, Money, AI & Pro Extras
    { id: "oneoraUtilitiesSafetyTool", sub: "land_converter", cat: "india", name: "Land & Plot Area", desc: "Indian Land Converter (Bigha, Katha, Shatak/Decimal, Sq Ft) & 4-Side Amin Plot Valuation", popular: true, keywords: "land converter bigha katha shatak decimal chhatak acre plot area amin valuation jomi map wb assam bihar জমি বিঘা কাঠা শতক" },
    { id: "oneoraUtilitiesSafetyTool", sub: "password_safety", cat: "vault", name: "Password & PIN", desc: "Cryptographic Password, Memorable Passphrase, Secure PIN Generator & Local Strength Check", popular: true, keywords: "password generator pin otp passphrase strength checker safety security vault offline পাসওয়ার্ড পিন" },
    { id: "oneoraUtilitiesSafetyTool", sub: "speed_test", cat: "daily", name: "Internet Speed Test", desc: "Real Ping, Jitter, Download & Upload Speed Test with history (Needs internet)", popular: true, needsInternet: true, keywords: "internet speed test ping jitter download upload mbps wifi 5g 4g network bandwidth স্পিড টেস্ট" },
    { id: "indiaEssentials", cat: "india", name: "Bharat Desk", desc: "Official Govt Portals, PAN/Aadhaar/Passport checklists", popular: false, keywords: "india bharat government portal pan aadhaar voter passport checklist scholarship" },
    { id: "documentCenter", cat: "vault", name: "Document Vault", desc: "Personal Document Center — Folders, PIN, Biometric & AES-256 Vault", popular: false, keywords: "my files document center vault folders pin biometric encrypt" },
    { id: "oneoraPlannerTab", cat: "life", name: "Life Planner & Calendar", desc: "Calendar, date notes, reminders, tasks & habits offline", popular: true, keywords: "planner calendar date notes reminders medicine birthday tasks habits daily schedule" },
    { id: "oneoraCompanionTab", sub: "lifeplus", cat: "life", hubChild: true, name: "Life+ Hub", desc: "Shopping Lists, Birthday Countdowns & Daily Routine Builder", popular: false, keywords: "shopping list grocery birthday anniversary countdown daily routine morning evening" },
    { id: "oneoraCompanionTab", sub: "doctemplates", cat: "pdf", name: "Doc Templates", desc: "Document Templates Studio — Offline Resume, GST Invoice, Quotation & Letters", popular: true, keywords: "resume cv maker invoice gst quotation receipt official letter template a4 pdf" },
    { id: "oneoraCompanionTab", sub: "lifestyle", cat: "lifestyle", hubChild: true, name: "Wellness Hub", desc: "Lifestyle & Wellness — Exercise, Sleep Notes, Medicine & Personal Goals", popular: false, keywords: "exercise workout sleep notes medicine tracker personal goals wellness health" },
    { id: "documentCenter", sub: "passwords", cat: "vault", name: "Password Vault", desc: "AES-256 Password Vault & Secure Notes — zero-plaintext offline", popular: true, keywords: "password vault manager secure notes aes 256 encryption secret pin generator" },
    { id: "oneoraMoneyTab", cat: "finance", name: "Money Manager", desc: "Money & Expense Manager — Income, Budgets, Goals, Bills, SIP & Reports", popular: true, keywords: "money expense income budget savings goals bills debt sip fuel split salary report" },
    { id: "oneoraMoneyTab", sub: "khata", cat: "finance", name: "Khata / Udhar", desc: "Khata Book — Parties, দিলাম / পেলাম ledger, WhatsApp reminders & PDF statements", popular: true, keywords: "khata udhar ledger party customer supplier dilam pelam baki credit debit reminder statement খাতা ধার বাকি দিলাম পেলাম" },
    { id: "oneoraAiTab", cat: "ai", name: "ONEORA AI", desc: (global.FEATURES && global.FEATURES.ai === true) ? "Multilingual Bengali/English/Hindi AI Chat, Voice & Document Q&A" : "Upcoming · Coming soon — Multilingual AI chat & document assistant", popular: Boolean(global.FEATURES && global.FEATURES.ai === true), needsInternet: true, keywords: "ai assistant chat summarize pdf letter email translate grammar voice" },
    { id: "oneoraExtrasTab", cat: "pdf", name: "Redact & Pro", desc: "PDF Redact, Collage, Watermark, Password Gen, World Clock & Expiry", popular: false, keywords: "redact flatten pdf collage watermark background color password generator world clock text formatter links emergency helpline expiry" },
    // Smart Lab · Measure Suite
    { id: "oneoraMeasureTool", sub: "photo", cat: "smarttools", name: "Measure", desc: "Photo Ruler, Height & Distance, Screen Ruler, Bubble Level, Volume & Units", popular: true, isNew: true, keywords: "measure photo ruler calibrate line polygon rectangle circle angle height distance level bubble inclinometer volume unit converter পরিমাপ মাপ রুলার" },
    { id: "oneoraMeasureTool", sub: "height", cat: "smarttools", name: "Height & Distance", desc: "Camera + phone tilt trigonometry to estimate distance & object height", popular: true, keywords: "height distance measure camera tilt sensor trigonometry eye height crosshair উচ্চতা দূরত্ব" },
    { id: "oneoraMeasureTool", sub: "ruler", cat: "smarttools", name: "Ruler, Level & Angle", desc: "Card-calibrated Screen Ruler, 2-axis Bubble Level & Protractor Inclinometer", popular: false, keywords: "screen ruler cm inch card calibrate bubble spirit level inclinometer angle meter রুলার লেভেল কোণ" },
    { id: "oneoraMeasureTool", sub: "volume", cat: "smarttools", name: "Volume Helper", desc: "Cuboid, Cube, Cylinder & Sphere volume and surface area calculator", popular: false, keywords: "volume helper cuboid cube cylinder sphere liter surface area calculator আয়তন ঘনক" },
    { id: "oneoraMeasureTool", sub: "units", cat: "smarttools", name: "Unit Converter Pro", desc: "Basic, Living, Science & Misc units — all conversions at once + favourites", popular: true, keywords: "unit converter length area weight volume temperature speed pressure energy power time data fuel cooking shoe clothing currency offline একক রূপান্তর" },
    // Smart Lab · Sensor & Light Suite
    { id: "oneoraSensorsTool", sub: "compass", cat: "smarttools", name: "Compass", desc: "Magnetic heading, degrees, N/E/S/W dial, tilt bubble & bearing lock", popular: true, keywords: "compass direction north south east west heading degree tilt bearing lock কম্পাস দিক নির্ণয়" },
    { id: "oneoraSensorsTool", sub: "metal", cat: "smarttools", name: "Metal Detector", desc: "Magnetic field in µT with radial gauge, live graph, beep & vibration", popular: true, keywords: "metal detector magnetic field microtesla sensor beep vibrate graph ধাতু শনাক্তকারী" },
    { id: "oneoraSensorsTool", sub: "sound", cat: "smarttools", name: "Sound Meter", desc: "Approximate microphone dB gauge with min/avg/max, live graph & calibration", popular: true, keywords: "sound meter decibel db noise microphone graph calibration approximate শব্দ মিটার ডেসিবেল" },
    { id: "oneoraSensorsTool", sub: "light", cat: "smarttools", name: "Light Meter", desc: "Illuminance in lux via ambient sensor or camera brightness estimate", popular: false, keywords: "light meter lux illuminance foot candles brightness ambient sensor camera আলোর মিটার লাক্স" },
    { id: "oneoraSensorsTool", sub: "flashlight", cat: "smarttools", name: "Flashlight", desc: "Rear LED torch, international SOS Morse signal, strobe & screen light", popular: true, keywords: "flashlight torch led sos morse strobe light lamp টর্চ ফ্ল্যাশলাইট" },
    { id: "oneoraSensorsTool", sub: "magnifier", cat: "smarttools", name: "Magnifier", desc: "Camera zoom up to 8× with freeze frame, flash & reading contrast", popular: false, keywords: "magnifier magnifying glass camera zoom freeze flash read fine print ম্যাগনিফায়ার জুম" },
    { id: "oneoraSensorsTool", sub: "mirror", cat: "smarttools", name: "Mirror", desc: "Front camera mirror with ring-light border, flip view, zoom & freeze", popular: false, keywords: "mirror front camera selfie ring light flip freeze আয়না মিরর" },
    // Smart Lab · Camera & Vision Suite
    { id: "oneoraCamToolsTool", sub: "gpscam", cat: "smarttools", name: "GPS Map Camera", desc: "Burn lat/lon (Decimal & DMS), altitude, compass, address, mini map & GPS EXIF", popular: true, isNew: true, keywords: "gps map camera geotag stamp latitude longitude dms altitude exif photo location জিপিএস ম্যাপ ক্যামেরা" },
    { id: "oneoraCamToolsTool", sub: "color", cat: "smarttools", name: "Color Detector", desc: "Live camera or image color picker — HEX, RGB, HSL, CMYK, color name & palette", popular: true, keywords: "color detector picker hex rgb hsl cmyk palette swatch camera colour রঙ শনাক্তকারী" },
    { id: "oneoraCamToolsTool", sub: "motion", cat: "smarttools", name: "Motion Cam", desc: "Auto-capture movement with frame difference, sensitivity, gallery & wake lock", popular: false, keywords: "motion cam detector security camera auto capture frame diff timestamp মোশন ক্যামেরা" },
    // Play Zone (17 Offline Games — 6 New Stage 5 Puzzles)
    { id: "oneoraGamesTool", sub: "arrow_flow", cat: "games", name: "Arrow Flow", desc: "Slide clear arrows off the board in fewest moves · levels, hints & undo", popular: false, isNew: true, keywords: "arrow flow puzzle slide direction game offline তীর পাজল एरो गेम" },
    { id: "oneoraGamesTool", sub: "block_fit", cat: "games", name: "Block Fit", desc: "Place pastel shapes on 8×8 grid to clear lines & chain combos", popular: false, isNew: true, keywords: "block fit puzzle grid combo lines game offline ব্লক ফিট ब्लॉक गेम" },
    { id: "oneoraGamesTool", sub: "math_grid", cat: "games", name: "Math Grid", desc: "Equation crossword puzzle · 3 difficulties, hints & daily challenge", popular: false, isNew: true, keywords: "math grid crossword equations puzzle game offline অঙ্ক ধাঁধা मैथ ग्रिड" },
    { id: "oneoraGamesTool", sub: "word_hunt", cat: "games", name: "Word Hunt", desc: "Daily themed word search in English, Bengali & Hindi", popular: false, isNew: true, keywords: "word hunt search english bengali hindi daily game offline শব্দ খোঁজা वर्ड हंट" },
    { id: "oneoraGamesTool", sub: "sudoku", cat: "games", name: "Sudoku", desc: "Classic 9×9 logic · 4 levels, pencil notes, undo & hints", popular: false, isNew: true, keywords: "sudoku 9x9 puzzle notes hints offline সুডোকু सुडोकू" },
    { id: "oneoraGamesTool", sub: "tile_merge", cat: "games", name: "Tile Merge", desc: "Slide pastel orbs to fuse matching tiers into radiant gems", popular: false, isNew: true, keywords: "tile merge orb gem puzzle slide game offline টাইল মার্জ टाइल मर्ज" },
    { id: "oneoraGamesTool", sub: "g2048", cat: "games", name: "2048", desc: "Classic 4×4 sliding tile puzzle with undo & local high score", popular: true, keywords: "2048 puzzle number tile game offline গেম" },
    { id: "oneoraGamesTool", sub: "tictactoe", cat: "games", name: "Tic Tac Toe", desc: "Play vs Friend or vs Computer (Casual & Unbeatable AI)", popular: true, keywords: "tic tac toe xo game friend computer ai offline" },
    { id: "oneoraGamesTool", sub: "rps", cat: "games", name: "Rock Paper Scissors", desc: "Fast offline showdown with win streak & best score", popular: false, keywords: "rock paper scissors rps game hand offline" },
    { id: "oneoraGamesTool", sub: "tower", cat: "games", name: "Tower Block", desc: "Precision timing canvas stacker — drop blocks to build sky high", popular: true, keywords: "tower block stacker arcade canvas timing game offline" },
    { id: "oneoraGamesTool", sub: "cricket", cat: "games", name: "Cricket Scorer", desc: "Overs, wickets, extras, run rate & shareable offline PDF scorecard", popular: true, keywords: "cricket scorer scorecard runs overs wickets extras pdf match ক্রিকেট স্কোর" },
    { id: "oneoraGamesTool", sub: "coin", cat: "games", name: "Coin Toss", desc: "Animated Heads / Tails coin flip with live toss tally", popular: false, keywords: "coin toss flip heads tails decision টস কয়েন" },
    { id: "oneoraGamesTool", sub: "dice", cat: "games", name: "Dice Roller", desc: "Roll 1 to 6 dice with SVG pips & instant total sum", popular: false, keywords: "dice roller ludo board game 1-6 লুডু ছক্কা" },
    { id: "oneoraGamesTool", sub: "math", cat: "games", name: "Math Game", desc: "60-second mental math sprint with Easy, Medium & Hard modes", popular: false, keywords: "math game quiz brain sprint arithmetic high score অঙ্ক গেম" },
    { id: "oneoraGamesTool", sub: "tug", cat: "games", name: "Tug of War", desc: "2-player split-screen tap battle or play solo vs Bot", popular: false, keywords: "tug of war 2 player party tap battle rope game" },
    { id: "oneoraGamesTool", sub: "wheel", cat: "games", name: "Lucky Wheel", desc: "Customizable spinner wheel with editable options & tick sound", popular: true, keywords: "lucky wheel spin decision picker editable options লাকি হুইল" },
    { id: "oneoraGamesTool", sub: "bottle", cat: "games", name: "Spin the Bottle", desc: "Interactive party bottle spinner with smooth physics", popular: false, keywords: "spin the bottle party game truth dare offline" },
    // Everyday Hub · Health Hub
    { id: "oneoraHealthTool", sub: "bmi", cat: "lifestyle", name: "Wellness & Health", desc: "BMI, BMR/Daily Calories & Water Tracker linked to ONEORA Reminders", popular: true, keywords: "wellness health bmi bmr calories tdee water tracker hydration reminder fitness স্বাস্থ্য জল" }
  ];
  const FAV_KEY = "oneora_favs_v2";
  const RECENT_TOOLS_KEY = "oneora_recent_tools_v2";
  const RECENT_DOCS_KEY = "oneora_recent_docs_v2";
  const RECENT_SEARCH_KEY = "oneora_recent_search_v2";
  const PROFILE_KEY = "oneora_profile_v2";
  const THEME_MODE_KEY = "oneora_theme_mode_v2";
  const CAT_VIEW_MODE_KEY = "oneora_cat_view_mode_v1";
  const NAV_RESTORE_KEY = "oneora_nav_restore_v1";
  const HUB_SECTION_IDS = new Set([
    "calcHubScreen",
    "convHubScreen",
    "notesTimerHubScreen",
    "qrSpeedHubScreen",
    "oneoraPlannerTab",
    "oneoraMoneyTab",
    "oneoraMeasureTool",
    "oneoraSensorsTool",
    "oneoraCamToolsTool",
    "oneoraGamesTool",
    "oneoraHealthTool"
  ]);
  let activeToolId = "homeDashboard";
  let activeToolSub = "";
  let activePastelCat = null;
  let toolOriginCat = null;
  let toolOriginSection = null;
  let enteredViaDirectSub = false;
  let lastToolOrigin = null;
  let sheetToolCtx = null;
  let activeCatFilter = "all";
  let catSkeletonTimer = null;
  let allToolsSkeletonTimer = null;
  let allToolsScrollLockUntil = 0;
  let allToolsScrollTicking = false;
  let catScrollTicking = false;
  let catHeaderCollapsed = false;
  let restoringNavState = false;
  const screenScrollMap = new Map();
  const activeFloatingLayers = new Set();
  let activeEnterEl = null;
  let activeEnterTimer = null;
  let activeEnterHandler = null;
  let activeExitHandler = null;
  function saveNavRestoreState(stateObj) {
    if (restoringNavState || !stateObj) return;
    try {
      const payload = JSON.stringify({
        sectionId: stateObj.sectionId || "homeDashboard",
        sub: stateObj.sub || "",
        pastelCat: stateObj.pastelCat || "",
        fromCat: stateObj.fromCat || "",
        originSection: stateObj.originSection || "",
        ts: Date.now()
      });
      if (global.sessionStorage) global.sessionStorage.setItem(NAV_RESTORE_KEY, payload);
      localStorage.setItem(NAV_RESTORE_KEY, payload);
    } catch (e) {
    }
  }
  function clearNavRestoreState() {
    try {
      if (global.sessionStorage) global.sessionStorage.removeItem(NAV_RESTORE_KEY);
      localStorage.removeItem(NAV_RESTORE_KEY);
    } catch (e) {
    }
  }
  function tr(key, fallback) {
    try {
      if (global.OneoraI18n && typeof global.OneoraI18n.t === "function") {
        return global.OneoraI18n.t(key, fallback);
      }
    } catch (e) {
    }
    return fallback;
  }
  function prefersReducedMotion() {
    try {
      return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) {
      return false;
    }
  }
  function getCatViewMode() {
    try {
      const saved = localStorage.getItem(CAT_VIEW_MODE_KEY);
      if (saved === "list" || saved === "grid") return saved;
    } catch (e) {
    }
    return "grid";
  }
  function setCatViewMode(mode) {
    const resolved = mode === "list" ? "list" : "grid";
    try {
      localStorage.setItem(CAT_VIEW_MODE_KEY, resolved);
    } catch (e) {
    }
    syncCatViewToggleUi(resolved);
    return resolved;
  }
  function syncCatViewToggleUi(mode = getCatViewMode()) {
    const isList = mode === "list";
    const segPairs = [
      ["pastelCatViewSegment", "pastelCatSegmentThumb"],
      ["allToolsViewSegment", "allToolsSegmentThumb"]
    ];
    segPairs.forEach(function(pair) {
      const seg = document.getElementById(pair[0]);
      if (!seg) return;
      seg.setAttribute("data-active-view", isList ? "list" : "grid");
      const thumb = document.getElementById(pair[1]);
      if (thumb) {
        thumb.style.transform = isList ? "translate3d(100%, 0, 0)" : "translate3d(0%, 0, 0)";
      }
      seg.querySelectorAll("[data-cat-view]").forEach(function(optBtn) {
        const match = optBtn.getAttribute("data-cat-view") === (isList ? "list" : "grid");
        optBtn.classList.toggle("is-active", match);
        optBtn.setAttribute("aria-pressed", match ? "true" : "false");
      });
    });
    const btn = document.getElementById("pastelCatViewToggleBtn");
    const gridIcon = document.getElementById("pastelCatIconGrid");
    const listIcon = document.getElementById("pastelCatIconList");
    if (!btn) return;
    btn.setAttribute("aria-pressed", isList ? "true" : "false");
    btn.setAttribute("aria-label", isList ? tr("viewGrid", "Switch to Grid view") : tr("viewList", "Switch to List view"));
    btn.title = isList ? tr("viewGrid", "Grid view") : tr("viewList", "List view");
    if (gridIcon) gridIcon.classList.toggle("hidden", !isList);
    if (listIcon) listIcon.classList.toggle("hidden", isList);
  }
  function setVendorLoadingVisible(show) {
    let bar = document.getElementById("oneoraVendorLoadingBar");
    if (show) {
      if (!bar) {
        bar = document.createElement("div");
        bar.id = "oneoraVendorLoadingBar";
        bar.setAttribute("aria-hidden", "true");
        document.body.appendChild(bar);
      }
      bar.classList.remove("hidden");
    } else if (bar) {
      bar.classList.add("hidden");
    }
  }
  function oneoraHaptic(pattern = "light") {
    if (typeof global.haptic === "function") global.haptic(pattern);
  }
  if (typeof global.oneoraHaptic !== "function") global.oneoraHaptic = oneoraHaptic;
  const PASTEL_CATEGORIES = {
    pdf: {
      key: "pdf",
      label: "PDF Studio",
      subtitle: "Reader, scan, merge & sign",
      svg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>',
      match: (t) => t.cat === "pdf"
    },
    image: {
      key: "image",
      label: "Photo Lab",
      subtitle: "Passport, KB resize & OCR",
      svg: '<rect width="18" height="18" x="3" y="3" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
      match: (t) => t.cat === "image"
    },
    office: {
      key: "office",
      label: "Work Desk",
      subtitle: "Bijoy, Excel, CSV & ZIP",
      svg: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/>',
      match: (t) => t.cat === "office"
    },
    lifemoney: {
      key: "lifemoney",
      label: "Everyday Hub",
      subtitle: "Khata, finance, voice & daily",
      svg: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
      match: (t) => t.cat === "life" || t.cat === "finance" || t.cat === "lifestyle" || t.cat === "daily" || (t.id === "oneoraSocialTool" && t.sub === "social_img")
    },
    india: {
      key: "india",
      label: "Bharat Desk",
      subtitle: "Land area, letters & IDs",
      svg: '<path d="M3 22h18"/><path d="M6 18v-7"/><path d="M10 18v-7"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="m12 2 9 5H3l9-5Z"/>',
      match: (t) => t.cat === "india" || t.id === "idCardMaker" || t.id === "imgResize" || t.id === "pdfSigVerify"
    },
    vault: {
      key: "vault",
      label: "Private Vault",
      subtitle: "AES vault, PIN & security",
      svg: '<rect x="3" y="11" width="18" height="11" rx="3"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
      match: (t) => t.cat === "vault" || t.id === "pdfSecurityTool" || t.id === "oneoraExtrasTab"
    },
    smarttools: {
      key: "smarttools",
      label: "Smart Lab",
      subtitle: "Measure, sensors & GPS cam",
      svg: '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/><path d="m17.5 15.5 2-2"/>',
      match: (t) => t.cat === "smarttools" || t.cat === "ai"
    },
    games: {
      key: "games",
      label: "Play Zone",
      subtitle: "2048, cricket & offline games",
      svg: '<line x1="6" x2="10" y1="12" y2="12"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="15" x2="15.01" y1="13" y2="13"/><line x1="18" x2="18.01" y1="11" y2="11"/><rect width="20" height="12" x="2" y="6" rx="2"/>',
      match: (t) => t.cat === "games"
    }
  };
  function getToolCatalogKey(t) {
    return t && t.sub ? `${t.id}:${t.sub}` : (t ? t.id : "");
  }
  function formatToolCountLabel(count) {
    const n = Number(count) || 0;
    const word = n === 1 ? tr("catToolsWordSingular", "tool") : tr("catToolsWordPlural", "tools");
    const numStr = global.OneoraI18n && typeof global.OneoraI18n.formatNumber === "function"
      ? global.OneoraI18n.formatNumber(n)
      : String(n);
    const lang = global.OneoraI18n && typeof global.OneoraI18n.getLang === "function"
      ? global.OneoraI18n.getLang()
      : "en";
    if (lang === "bn") return `${numStr}${word}`;
    return `${numStr} ${word}`;
  }
  const PASTEL_CATEGORY_SECTIONS = {
    pdf: [
      { key: "create", i18n: "secCreate", fallback: "Create", keys: ["pdfScanner", "textToPdf", "oneoraCompanionTab:doctemplates"] },
      { key: "edit", i18n: "secEdit", fallback: "Edit", keys: ["pdfReaderTool", "pdfEdit", "pdfMerge", "pdfSplit", "pdfOrganize", "pdfWatermark", "pdfSign"] },
      { key: "convert", i18n: "secConvert", fallback: "Convert", keys: ["pdfToImgTool", "pdfCompress", "pdfIncreaseSize", "pdfCompareTool", "pdfRepair", "pdfMetadataTool"] },
      { key: "protect", i18n: "secProtect", fallback: "Protect", keys: ["pdfSecurityTool", "pdfSigVerify", "oneoraExtrasTab"] }
    ],
    image: [
      { key: "identity", i18n: "secIdentity", fallback: "Identity", keys: ["passportMaker", "imgResize", "idCardMaker"] },
      { key: "resize", i18n: "secResize", fallback: "Resize", keys: ["imageCompress", "imageIncreaseSize", "oneoraSocialTool:social_img"] },
      { key: "convert", i18n: "secConvert", fallback: "Convert", keys: ["imgToPdf", "imgConvert"] },
      { key: "enhance", i18n: "secEnhance", fallback: "Enhance", keys: ["imgCropTool", "ocrScanner"] }
    ],
    office: [
      { key: "spreadsheets", i18n: "secSpreadsheets", fallback: "Spreadsheets", keys: ["oneoraOfficeProTool:excel_helper", "excelMerge", "excelCleaner", "csvViewerTool"] },
      { key: "convertText", i18n: "secConvertText", fallback: "Convert & Text", keys: ["oneoraOfficeProTool:bangla_convert", "pdfToExcel"] },
      { key: "archives", i18n: "secArchives", fallback: "Archives", keys: ["zipStudioTool"] }
    ],
    lifemoney: [
      { key: "moneyCalc", i18n: "secMoneyCalc", fallback: "Money & Calculators", keys: ["calcHubScreen", "oneoraMoneyTab", "oneoraMoneyTab:khata", "calcGoldScreen"] },
      { key: "dailyProd", i18n: "secDailyProd", fallback: "Daily Productivity", keys: ["toolNotesScreen", "toolTodoScreen", "toolShoppingScreen", "toolTimerScreen", "toolRemindersScreen", "oneoraPlannerTab"] },
      { key: "convUtils", i18n: "secConvUtils", fallback: "Converters & Utilities", keys: ["convHubScreen", "qrSpeedHubScreen", "oneoraVoiceHelperTool:voice_notes", "oneoraUtilitiesSafetyTool:speed_test"] },
      { key: "socialWell", i18n: "secSocialWell", fallback: "Social & Wellness", keys: ["oneoraSocialTool:wa_direct", "oneoraSocialTool:social_img", "oneoraHealthTool:bmi"] }
    ],
    india: [
      { key: "landLetters", i18n: "secLandLetters", fallback: "Land, Letters & Govt", keys: ["oneoraVoiceHelperTool:letter_drafts", "oneoraUtilitiesSafetyTool:land_converter", "indiaEssentials"] },
      { key: "idCerts", i18n: "secIdCerts", fallback: "Identity & Certificates", keys: ["pdfSigVerify", "idCardMaker", "imgResize"] }
    ],
    vault: [
      { key: "storageSecrets", i18n: "secStorageSecrets", fallback: "Storage & Secrets", keys: ["documentCenter", "documentCenter:passwords"] },
      { key: "protectLocks", i18n: "secProtectLocks", fallback: "Protection & Locks", keys: ["oneoraUtilitiesSafetyTool:password_safety", "pdfSecurityTool", "oneoraExtrasTab"] }
    ],
    smarttools: [
      { key: "measure", i18n: "secMeasure", fallback: "Measure", keys: ["oneoraMeasureTool:photo", "oneoraMeasureTool:height", "oneoraMeasureTool:ruler", "oneoraMeasureTool:volume", "oneoraMeasureTool:units"] },
      { key: "sensorsLight", i18n: "secSensorsLight", fallback: "Sensors & Light", keys: ["oneoraSensorsTool:compass", "oneoraSensorsTool:metal", "oneoraSensorsTool:sound", "oneoraSensorsTool:light", "oneoraSensorsTool:flashlight", "oneoraSensorsTool:magnifier", "oneoraSensorsTool:mirror"] },
      { key: "cameraAi", i18n: "secCameraAi", fallback: "Camera & Vision", keys: ["oneoraCamToolsTool:gpscam", "oneoraCamToolsTool:color", "oneoraCamToolsTool:motion", "oneoraAiTab"] }
    ],
    games: [
      { key: "puzzlesArcade", i18n: "secPuzzlesArcade", fallback: "Puzzles & Arcade", keys: ["oneoraGamesTool:g2048", "oneoraGamesTool:tower", "oneoraGamesTool:math"] },
      { key: "matchSports", i18n: "secMatchSports", fallback: "Quick Match & Sports", keys: ["oneoraGamesTool:tictactoe", "oneoraGamesTool:rps", "oneoraGamesTool:cricket", "oneoraGamesTool:tug"] },
      { key: "partySpinners", i18n: "secPartySpinners", fallback: "Party & Spinners", keys: ["oneoraGamesTool:wheel", "oneoraGamesTool:dice", "oneoraGamesTool:coin", "oneoraGamesTool:bottle"] }
    ]
  };
  function getPastelCatForTool(tool) {
    if (!tool) return "pdf";
    if (tool.cat === "pdf") return "pdf";
    if (tool.cat === "image") return "image";
    if (tool.cat === "office") return "office";
    if (tool.cat === "india") return "india";
    if (tool.cat === "smarttools" || tool.cat === "ai") return "smarttools";
    if (tool.cat === "games") return "games";
    if (tool.cat === "vault") return "vault";
    if (tool.cat === "life" || tool.cat === "finance" || tool.cat === "lifestyle" || tool.cat === "daily") return "lifemoney";
    return "pdf";
  }
  function normalizePastelCat(cat) {
    if (!cat) return "all";
    if (PASTEL_CATEGORIES[cat]) return cat;
    if (cat === "life" || cat === "finance" || cat === "lifestyle" || cat === "daily") return "lifemoney";
    if (cat === "ai") return "smarttools";
    return "all";
  }
  function loadJson(key, fb) {
    try {
      return JSON.parse(localStorage.getItem(key) || "") || fb;
    } catch (e) {
      return fb;
    }
  }
  function saveJson(key, v) {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch (e) {
    }
  }
  function escHtml(s) {
    return String(s != null ? s : "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  let activeExitTimer = null;
  let activeExitEl = null;
  let lastCategoryOriginKey = null;
  let lastCategoryOriginRect = null;

  function isMotionSimplified() {
    if (prefersReducedMotion()) return true;
    try {
      var root = document.documentElement;
      return Boolean(root && (root.classList.contains("oneora-reduce-effects") || root.classList.contains("oneora-reduced-motion")));
    } catch (e) {
      return false;
    }
  }

  function getScreenScrollKey(sectionId, catKey) {
    if (sectionId === "pastelCategoryScreen") {
      return "pastelCategoryScreen:" + (catKey || activePastelCat || "");
    }
    return String(sectionId || "");
  }

  function instantScrollTo(y) {
    const top = Math.max(0, Math.round(Number(y) || 0));
    try {
      window.scrollTo({ top, left: 0, behavior: "instant" });
    } catch (e) {
      try {
        window.scrollTo(0, top);
      } catch (e2) {}
    }
    try {
      if (document.documentElement && document.documentElement.scrollTop !== top) {
        document.documentElement.scrollTop = top;
      }
      if (document.body && document.body.scrollTop !== top) {
        document.body.scrollTop = top;
      }
    } catch (e) {}
  }

  function registerFloatingLayer(layer, maxMs) {
    if (!layer) return;
    activeFloatingLayers.add(layer);
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      activeFloatingLayers.delete(layer);
      if (layer._oneoraTimer) {
        clearTimeout(layer._oneoraTimer);
        layer._oneoraTimer = null;
      }
      layer.removeEventListener("transitionend", cleanup);
      if (layer.parentNode) layer.parentNode.removeChild(layer);
    };
    layer._oneoraCleanup = cleanup;
    layer.addEventListener("transitionend", cleanup, { once: true });
    layer._oneoraTimer = setTimeout(cleanup, maxMs || 340);
  }

  function clearFloatingTransitionLayers() {
    activeFloatingLayers.forEach((layer) => {
      if (layer && typeof layer._oneoraCleanup === "function") {
        layer._oneoraCleanup();
      } else if (layer && layer.parentNode) {
        layer.parentNode.removeChild(layer);
      }
    });
    activeFloatingLayers.clear();
    try {
      document.querySelectorAll(".oneora-shared-ghost, .oneora-cat-flip-layer").forEach((el) => {
        if (el.parentNode) el.parentNode.removeChild(el);
      });
    } catch (e) {}
  }

  function stripScreenAnimClasses(el) {
    if (!el) return;
    el.classList.remove(
      "oneora-screen-exiting",
      "oneora-screen-exit-scale",
      "oneora-screen-exit-back",
      "oneora-screen-enter-forward",
      "oneora-screen-enter-back",
      "oneora-screen-enter-fade",
      "oneora-screen-enter-expand",
      "oneora-screen-enter-pop"
    );
  }

  function resetScreenInlineStyles(el) {
    if (!el) return;
    el.style.top = "";
    el.style.left = "";
    el.style.width = "";
    el.style.height = "";
    el.style.opacity = "";
    el.style.transform = "";
    el.style.willChange = "";
  }

  function clearActiveEnterAnim() {
    if (activeEnterTimer) {
      clearTimeout(activeEnterTimer);
      activeEnterTimer = null;
    }
    if (activeEnterEl) {
      if (activeEnterHandler) {
        activeEnterEl.removeEventListener("animationend", activeEnterHandler);
      }
      stripScreenAnimClasses(activeEnterEl);
      resetScreenInlineStyles(activeEnterEl);
      activeEnterEl = null;
    }
    activeEnterHandler = null;
  }

  function clearActiveExitScreen() {
    if (activeExitTimer) {
      clearTimeout(activeExitTimer);
      activeExitTimer = null;
    }
    if (activeExitEl) {
      if (activeExitHandler) {
        activeExitEl.removeEventListener("transitionend", activeExitHandler);
      }
      stripScreenAnimClasses(activeExitEl);
      resetScreenInlineStyles(activeExitEl);
      activeExitEl.classList.add("hidden");
      activeExitEl.classList.remove("flex", "flex-col");
      activeExitEl.style.visibility = "hidden";
      activeExitEl.style.pointerEvents = "none";
      activeExitEl.setAttribute("aria-hidden", "true");
      activeExitEl = null;
    }
    activeExitHandler = null;
  }

  function openSection(sectionId, options = {}) {
    const sections = document.querySelectorAll(".tab-content");
    const target = document.getElementById(sectionId);
    if (!target) return;
    const prevToolId = activeToolId;
    const prevPastelCat = activePastelCat;
    const prevSec = prevToolId && prevToolId !== sectionId ? document.getElementById(prevToolId) : null;

    if (prevToolId && prevToolId !== sectionId && prevSec && !prevSec.classList.contains("hidden")) {
      const currentY = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
      screenScrollMap.set(getScreenScrollKey(prevToolId, prevPastelCat), currentY);
    }

    if (prevToolId === "documentCenter" && sectionId !== "documentCenter" && hasVaultPin()) {
      vaultUnlocked = false;
      activeVaultKey = null;
      vaultBioAutoPrompted = false;
    }

    // Cancel any in-flight transitions and floating layers atomically so rapid taps never ghost
    clearActiveEnterAnim();
    clearActiveExitScreen();
    if (!options.keepFlipLayer) {
      clearFloatingTransitionLayers();
    }
    if (sectionId !== "pastelCategoryScreen" && catSkeletonTimer) {
      clearTimeout(catSkeletonTimer);
      catSkeletonTimer = null;
    }

    const topTabs = ["homeDashboard", "myFilesTab", "documentCenter", "profileSettingsTab"];
    const isTopTab = topTabs.includes(sectionId);
    const isCategoryScreen = sectionId === "pastelCategoryScreen";

    let dir = options.transition || "";
    if (!dir) {
      if (sectionId === "homeDashboard") dir = "back";
      else if (isCategoryScreen && !topTabs.includes(prevToolId)) dir = "back";
      else if (isTopTab && topTabs.includes(prevToolId)) dir = "fade";
      else dir = "forward";
    }
    const isBackNav = Boolean(options._fromNavPop || dir === "back" || dir === "back-pop");

    // Strictly hide every non-target screen immediately (zero overlapping full screens)
    sections.forEach((sec) => {
      if (sec === target) return;
      stripScreenAnimClasses(sec);
      resetScreenInlineStyles(sec);
      sec.classList.add("hidden");
      sec.classList.remove("flex", "flex-col");
      sec.style.visibility = "hidden";
      sec.style.pointerEvents = "none";
      sec.setAttribute("aria-hidden", "true");
    });

    // Reset target scroll and inline styles BEFORE revealing it
    stripScreenAnimClasses(target);
    resetScreenInlineStyles(target);
    target.scrollTop = 0;
    const nextCatKey = options.pastelCat || (isCategoryScreen ? activePastelCat : "");
    const targetScrollY = isBackNav ? (screenScrollMap.get(getScreenScrollKey(sectionId, nextCatKey)) || 0) : 0;

    // Position viewport before target becomes visible to avoid any jump
    target.style.visibility = "";
    target.style.pointerEvents = "";
    target.removeAttribute("aria-hidden");
    target.classList.remove("hidden");
    target.classList.add("flex", "flex-col");
    instantScrollTo(targetScrollY);

    if (isCategoryScreen) {
      const catStickyBar = document.getElementById("pastelCatStickyBar");
      const catHeader = document.getElementById("pastelCatHeader");
      catHeaderCollapsed = targetScrollY > 56;
      if (catStickyBar) catStickyBar.classList.toggle("is-collapsed", catHeaderCollapsed);
      if (catHeader) catHeader.classList.toggle("is-collapsed", catHeaderCollapsed);
    } else {
      const catStickyBar = document.getElementById("pastelCatStickyBar");
      const catHeader = document.getElementById("pastelCatHeader");
      catHeaderCollapsed = false;
      if (catStickyBar) catStickyBar.classList.remove("is-collapsed");
      if (catHeader) catHeader.classList.remove("is-collapsed");
    }

    if (!isMotionSimplified() && options.transition !== "none" && prevToolId !== sectionId) {
      let cls = "oneora-screen-enter-forward";
      if (dir === "expand") cls = "oneora-screen-enter-expand";
      else if (dir === "back-pop") cls = "oneora-screen-enter-pop";
      else if (dir === "back") cls = "oneora-screen-enter-back";
      else if (dir === "fade") cls = "oneora-screen-enter-fade";
      activeEnterEl = target;
      target.style.willChange = "transform, opacity";
      target.classList.add(cls);
      const cleanupAnim = () => {
        if (activeEnterEl === target) {
          clearActiveEnterAnim();
        } else {
          stripScreenAnimClasses(target);
          resetScreenInlineStyles(target);
        }
      };
      activeEnterHandler = cleanupAnim;
      target.addEventListener("animationend", cleanupAnim, { once: true });
      activeEnterTimer = setTimeout(cleanupAnim, 300);
    }
    activeToolId = sectionId;
    if (global.OneoraLoader && typeof global.OneoraLoader.loadMany === "function") {
      const vendorMap = {
        pdfScanner: ["pdflib"],
        pdfMerge: ["pdflib"],
        pdfSplit: ["pdflib", "pdfjs"],
        pdfCompress: ["pdflib", "pdfjs"],
        pdfIncreaseSize: ["pdflib"],
        pdfEdit: ["pdflib", "pdfjs"],
        pdfOrganize: ["pdflib", "pdfjs"],
        pdfWatermark: ["pdflib"],
        pdfSign: ["pdflib", "pdfjs"],
        pdfSigVerify: ["pdfjs"],
        pdfSecurityTool: ["pdflib", "pdfjs"],
        pdfToImgTool: ["pdfjs", "jszip"],
        pdfCompareTool: ["pdfjs"],
        pdfRepair: ["pdflib", "pdfjs"],
        textToPdf: ["pdflib"],
        pdfMetadataTool: ["pdflib"],
        imgToPdf: ["pdflib"],
        idCardMaker: ["pdflib"],
        oneoraExtrasTab: ["pdflib", "pdfjs"],
        oneoraCompanionTab: ["pdflib"],
        documentCenter: ["pdflib"],
        excelMerge: ["xlsx"],
        excelCleaner: ["xlsx"],
        pdfToExcel: ["pdfjs", "xlsx"],
        csvViewerTool: ["xlsx"],
        zipStudioTool: ["jszip"],
        imgCropTool: ["cropper"],
        ocrScanner: ["tesseract", "pdfjs", "pdflib"],
        oneoraOfficeProTool: ["xlsx"],
        toolQrScanScreen: ["jsqr"],
        toolQrMakerScreen: ["qrcode"],
        toolNotesScreen: ["pdflib"],
        calcEmiScreen: ["pdflib"],
        calcSipScreen: ["pdflib"],
        calcLumpsumScreen: ["pdflib"],
        calcGoldScreen: ["pdflib"],
        calcGstScreen: ["pdflib"],
        calcDiscountScreen: ["pdflib"],
        calcBrokerageScreen: ["pdflib"],
        calcRiskRewardScreen: ["pdflib"],
        calcLoanCompareScreen: ["pdflib"],
        oneoraFinCalcTool: ["pdflib"]
      };
      const needed = vendorMap[sectionId];
      if (needed && needed.length) {
        setVendorLoadingVisible(true);
        global.OneoraLoader.loadMany(needed).catch(function() {
        }).then(function() {
          setVendorLoadingVisible(false);
        });
      }
    }
    enteredViaDirectSub = Boolean(options.sub);
    const parentHubAttr = (!isTopTab && !isCategoryScreen) ? target.getAttribute("data-parent-hub") : null;
    if (isTopTab) {
      activeToolSub = typeof options.sub === "string" ? options.sub : "";
      toolOriginCat = null;
      toolOriginSection = null;
      if (sectionId === "homeDashboard") activePastelCat = null;
    } else if (!isCategoryScreen) {
      activeToolSub = typeof options.sub === "string" ? options.sub : (prevToolId === sectionId ? activeToolSub : "");
      toolOriginCat = options.fromCat || null;
      toolOriginSection = parentHubAttr || options.originSection || (options.fromCat ? "pastelCategoryScreen" : null);
    }
    const backBar = document.getElementById("toolContextBackBar");
    const backTitle = document.getElementById("toolContextTitle");
    const backSub = document.getElementById("toolContextSub");
    const backLabel = document.getElementById("toolContextBackLabel");
    const backIcon = document.getElementById("toolContextIconTile");
    const backPinBtn = document.getElementById("toolContextPinBtn");
    if (backBar) {
      const hideBackBar = isTopTab || isCategoryScreen;
      backBar.classList.toggle("hidden", hideBackBar);
      if (!hideBackBar) {
        const meta = TOOL_CATALOG.find((t) => t.id === sectionId && (!options.sub || t.sub === options.sub)) || TOOL_CATALOG.find((t) => t.id === sectionId);
        const catKey = options.fromCat || getPastelCatForTool(meta);
        const catCfg = PASTEL_CATEGORIES[catKey];
        backBar.setAttribute("data-pastel-cat", catKey);
        if (backTitle) {
          backTitle.textContent = meta ? meta.name : sectionId === "profileSettingsTab" ? "More" : sectionId === "allToolsHub" ? "All Tools" : "ONEORA";
        }
        if (backSub) {
          backSub.textContent = meta ? `${catCfg ? catCfg.label + " · " : ""}${meta.desc}` : "100% offline · Private on device";
        }
        if (backIcon) {
          const vis = meta ? getToolVisual(meta) : { svg: catCfg && catCfg.svg || '<circle cx="12" cy="12" r="9"/>' };
          backIcon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${vis.svg}</svg>`;
        }
        if (backPinBtn) {
          const favKey = meta ? meta.sub ? `${meta.id}:${meta.sub}` : meta.id : "";
          backPinBtn.classList.toggle("hidden", !favKey);
          backPinBtn.setAttribute("data-active-fav-key", favKey);
          const isFav = favKey ? getFavourites().includes(favKey) : false;
          const svg = backPinBtn.querySelector("svg");
          if (svg) svg.setAttribute("fill", isFav ? "currentColor" : "none");
          backPinBtn.classList.toggle("!text-[#5B3FD0]", isFav);
        }
        if (backLabel) {
          if (toolOriginSection === "allToolsHub") {
            backLabel.textContent = "Back to All Tools";
          } else if (toolOriginSection === "homeDashboard") {
            backLabel.textContent = "Back to Home";
          } else if (toolOriginSection === "recentActivityTab") {
            backLabel.textContent = "Back to Recent";
          } else if (toolOriginSection === "calcHubScreen") {
            backLabel.textContent = "Back to Calculators";
          } else if (toolOriginSection === "convHubScreen") {
            backLabel.textContent = "Back to Converters";
          } else if (toolOriginSection === "notesTimerHubScreen") {
            backLabel.textContent = "Back to Notes & Timer";
          } else if (toolOriginSection === "qrSpeedHubScreen") {
            backLabel.textContent = "Back to QR & Speed";
          } else if (toolOriginSection === "indiaEssentials") {
            backLabel.textContent = "Back to Bharat Desk";
          } else if (toolOriginCat && PASTEL_CATEGORIES[toolOriginCat]) {
            backLabel.textContent = `Back to ${PASTEL_CATEGORIES[toolOriginCat].label}`;
          } else {
            backLabel.textContent = "Back";
          }
        }
      }
    }
    let activeNavKey = "";
    if (isTopTab) activeNavKey = sectionId;
    else if (sectionId === "oneoraAiTab") activeNavKey = "profileSettingsTab";
    else if (sectionId === "allToolsHub" || sectionId === "pastelCategoryScreen") activeNavKey = "homeDashboard";
    document.querySelectorAll(".pb-nav-btn").forEach((btn) => {
      const match = btn.getAttribute("data-nav-target") === activeNavKey;
      btn.setAttribute("aria-current", match ? "page" : "false");
      btn.classList.toggle("pb-nav-active", match);
    });
    if (!options.silent) oneoraHaptic("select");
    if (global.OneoraMotion && typeof global.OneoraMotion.positionNavCapsule === "function") {
      requestAnimationFrame(function() { global.OneoraMotion.positionNavCapsule(!options.silent); });
    }
    if (!isTopTab && !isCategoryScreen || sectionId === "documentCenter" || sectionId === "oneoraPlannerTab" || sectionId === "oneoraMoneyTab") {
      recordRecentTool(sectionId, options.sub || "");
    }
    if (sectionId === "myFilesTab" && global.OneoraMyFiles && typeof global.OneoraMyFiles.refresh === "function") {
      global.OneoraMyFiles.refresh();
    }
    if (sectionId === "recentActivityTab") renderRecentActivityTab();
    if (sectionId === "homeDashboard") {
      renderHomeDynamicWidgets();
      if (global.OneoraMotion && typeof global.OneoraMotion.refreshHomeCountUpStats === "function") {
        global.OneoraMotion.refreshHomeCountUpStats(false);
      }
    }
    if (sectionId === "allToolsHub") openAllToolsWithSkeleton();
    if (sectionId === "documentCenter") {
      if (options.sub === "passwords" || options.sub === "files") {
        activeVaultSubTab = options.sub;
      }
      refreshVaultView();
    }
    if (sectionId === "profileSettingsTab") {
      refreshStorageOverview();
      if (global.OneoraProfile && typeof global.OneoraProfile.refresh === "function") {
        global.OneoraProfile.refresh();
      }
    }
    if (sectionId === "oneoraPlannerTab" && global.OneoraPlanner) {
      global.OneoraPlanner.render(options.sub || "hub");
    }
    if (sectionId === "oneoraMoneyTab" && global.OneoraMoney) {
      if (typeof global.OneoraMoney.setSubTab === "function") {
        global.OneoraMoney.setSubTab(options.sub || "hub");
      } else {
        global.OneoraMoney.render();
      }
    }
    if (sectionId === "oneoraFinCalcTool" && global.OneoraFinCalc) {
      global.OneoraFinCalc.render(null, options.sub || "hub");
    }
    if (sectionId === "oneoraSocialTool" && global.OneoraSocialTools) {
      global.OneoraSocialTools.render(null, options.sub || "hub");
    }
    if (sectionId === "oneoraVoiceHelperTool" && global.OneoraVoiceHelper) {
      global.OneoraVoiceHelper.render(null, options.sub || "hub");
    }
    if (sectionId === "oneoraOfficeProTool" && global.OneoraOfficePro) {
      global.OneoraOfficePro.render(null, options.sub || "hub");
    }
    if (sectionId === "oneoraUtilitiesSafetyTool" && global.OneoraUtilitiesSafety) {
      global.OneoraUtilitiesSafety.render(null, options.sub || "hub");
    }
    if (sectionId === "oneoraMeasureTool" && global.OneoraMeasure) {
      global.OneoraMeasure.render(options.sub || "hub");
    }
    if (sectionId === "oneoraSensorsTool" && global.OneoraSensors) {
      global.OneoraSensors.render(options.sub || "hub");
    }
    if (sectionId === "oneoraCamToolsTool" && global.OneoraCamTools) {
      global.OneoraCamTools.render(options.sub || "hub", Object.assign({ fromSectionOpen: true }, options));
    }
    if (sectionId === "oneoraGamesTool" && global.OneoraGames) {
      global.OneoraGames.render(options.sub || "hub");
    }
    if (sectionId === "oneoraHealthTool" && global.OneoraHealth) {
      global.OneoraHealth.render(options.sub || "hub");
    }
    if (sectionId === "oneoraAiTab" && global.OneoraExtras) global.OneoraExtras.renderAi();
    if (sectionId === "oneoraExtrasTab" && global.OneoraExtras) global.OneoraExtras.renderExtras(options.sub || "hub");
    if (sectionId === "oneoraCompanionTab" && global.OneoraCompanion) global.OneoraCompanion.render(options.sub || "hub", options.innerSub || "");
    document.dispatchEvent(new CustomEvent("oneora:sectionchange", {
      detail: {
        sectionId,
        sub: options.sub || "",
        fromCat: toolOriginCat || "",
        instantCamera: options.instantCamera !== false,
        keepSession: Boolean(options.keepSession)
      }
    }));
    if (global.OneoraNav) {
      if (prevToolId && prevToolId !== sectionId) {
        global.OneoraNav.clear(function(layer) {
          return layer.kind === "sub";
        });
      }
      if (sectionId === "homeDashboard") {
        global.OneoraNav.clear(function(layer) {
          return layer.kind === "screen" || layer.kind === "sub";
        });
      } else if (!options._fromNavPop) {
        if (isTopTab || isCategoryScreen) {
          if (!options._preserveStack) {
            global.OneoraNav.clear(function(layer) {
              return layer.kind === "screen" || layer.kind === "sub";
            });
          }
          if (isCategoryScreen) {
            global.OneoraNav.push("screen:pastelCategoryScreen", function() {
              closePastelCategoryToHome();
            }, { kind: "screen", elementId: "pastelCategoryScreen" });
          } else {
            global.OneoraNav.push("screen:" + sectionId, function() {
              openSection("homeDashboard", { transition: "back", _fromNavPop: true });
            }, { kind: "screen", elementId: sectionId });
          }
        } else {
          const selfMeta = TOOL_CATALOG.find((t) => t.id === sectionId && (!options.sub || t.sub === options.sub)) || TOOL_CATALOG.find((t) => t.id === sectionId);
          const parentMeta = parentHubAttr ? TOOL_CATALOG.find((t) => t.id === parentHubAttr) : null;
          const resolvedHubCat = options.fromCat || activePastelCat || getPastelCatForTool(parentMeta || selfMeta);
          const isHubScreen = HUB_SECTION_IDS.has(sectionId);
          const backTargetId = parentHubAttr || toolOriginSection || (isHubScreen ? "pastelCategoryScreen" : (prevToolId && prevToolId !== sectionId && !topTabs.includes(prevToolId) ? prevToolId : "homeDashboard"));
          const backTargetCat = toolOriginCat || (backTargetId === "pastelCategoryScreen" ? (prevPastelCat || activePastelCat || resolvedHubCat || "") : (parentHubAttr ? resolvedHubCat : ""));

          if (parentHubAttr && document.getElementById(parentHubAttr)) {
            global.OneoraNav.clear(function(layer) {
              return layer.kind === "screen" && layer.id !== "screen:pastelCategoryScreen" && layer.id !== ("screen:" + parentHubAttr);
            });
            if (!global.OneoraNav.has("screen:pastelCategoryScreen") && resolvedHubCat && PASTEL_CATEGORIES[resolvedHubCat]) {
              global.OneoraNav.push("screen:pastelCategoryScreen", function() {
                closePastelCategoryToHome();
              }, { kind: "screen", elementId: "pastelCategoryScreen" });
            }
            if (!global.OneoraNav.has("screen:" + parentHubAttr)) {
              global.OneoraNav.push("screen:" + parentHubAttr, function() {
                if (resolvedHubCat && PASTEL_CATEGORIES[resolvedHubCat]) {
                  openPastelCategory(resolvedHubCat, { transition: "back", instant: true, _fromNavPop: true });
                } else {
                  openSection("homeDashboard", { transition: "back", _fromNavPop: true });
                }
              }, { kind: "screen", elementId: parentHubAttr });
            }
          } else if (isHubScreen && resolvedHubCat && PASTEL_CATEGORIES[resolvedHubCat]) {
            if (!global.OneoraNav.has("screen:pastelCategoryScreen")) {
              global.OneoraNav.clear(function(layer) {
                return layer.kind === "screen" && layer.id !== "screen:pastelCategoryScreen";
              });
              global.OneoraNav.push("screen:pastelCategoryScreen", function() {
                closePastelCategoryToHome();
              }, { kind: "screen", elementId: "pastelCategoryScreen" });
            }
          } else if (prevToolId && prevToolId !== sectionId && !topTabs.includes(prevToolId) && !global.OneoraNav.has("screen:" + prevToolId)) {
            if (prevToolId === "pastelCategoryScreen") {
              global.OneoraNav.push("screen:pastelCategoryScreen", function() {
                closePastelCategoryToHome();
              }, { kind: "screen", elementId: "pastelCategoryScreen" });
            } else {
              global.OneoraNav.push("screen:" + prevToolId, function() {
                openSection("homeDashboard", { transition: "back", _fromNavPop: true });
              }, { kind: "screen", elementId: prevToolId });
            }
          }

          global.OneoraNav.push("screen:" + sectionId, function() {
            playSharedElementReverseTransition(function() {
              if (parentHubAttr && document.getElementById(parentHubAttr)) {
                openSection(parentHubAttr, {
                  transition: "back",
                  fromCat: resolvedHubCat || "",
                  originSection: "pastelCategoryScreen",
                  _fromNavPop: true
                });
              } else if (backTargetId === "pastelCategoryScreen" && backTargetCat && PASTEL_CATEGORIES[backTargetCat]) {
                openPastelCategory(backTargetCat, { transition: "back", instant: true, _fromNavPop: true });
              } else if (backTargetId && backTargetId !== sectionId && document.getElementById(backTargetId)) {
                openSection(backTargetId, { transition: "back", _fromNavPop: true });
              } else if (backTargetCat && PASTEL_CATEGORIES[backTargetCat]) {
                openPastelCategory(backTargetCat, { transition: "back", instant: true, _fromNavPop: true });
              } else {
                openSection("homeDashboard", { transition: "back", _fromNavPop: true });
              }
            });
          }, { kind: "screen", elementId: sectionId });
        }
      } else if (!global.OneoraNav.has("screen:" + sectionId)) {
        if (isCategoryScreen) {
          global.OneoraNav.push("screen:pastelCategoryScreen", function() {
            closePastelCategoryToHome();
          }, { kind: "screen", elementId: "pastelCategoryScreen" });
        } else {
          global.OneoraNav.push("screen:" + sectionId, function() {
            openSection("homeDashboard", { transition: "back", _fromNavPop: true });
          }, { kind: "screen", elementId: sectionId });
        }
      }
    }
    if (sectionId === "homeDashboard") {
      clearNavRestoreState();
    } else {
      saveNavRestoreState({
        sectionId,
        sub: activeToolSub,
        pastelCat: activePastelCat || "",
        fromCat: toolOriginCat || "",
        originSection: toolOriginSection || ""
      });
    }
  }
  global.openOneoraTool = openSection;
  global.getOneoraToolCatalog = function() {
    return TOOL_CATALOG.slice();
  };
  function playSharedElementTransition(sourceEl, tool, catKey, openFn, originSection) {
    const resolvedCat = catKey || getPastelCatForTool(tool);
    const toolKey = tool ? (tool.sub ? `${tool.id}:${tool.sub}` : tool.id) : "";
    if (sourceEl && tool) {
      try {
        const r = sourceEl.getBoundingClientRect();
        if (r && r.width > 20 && r.height > 20) {
          lastToolOrigin = {
            tool,
            toolKey,
            catKey: resolvedCat,
            originSection: originSection || activeToolId || "homeDashboard",
            rect: { left: r.left, top: r.top, width: r.width, height: r.height }
          };
        }
      } catch (e) {}
    }
    if (!sourceEl || !tool || isMotionSimplified()) {
      if (typeof openFn === "function") openFn();
      return;
    }
    try {
      const rect = sourceEl.getBoundingClientRect();
      if (!rect || rect.width < 20 || rect.height < 20) {
        if (typeof openFn === "function") openFn();
        return;
      }
      const vis = getToolVisual(tool);
      const ghost = document.createElement("div");
      ghost.className = "oneora-shared-ghost";
      ghost.setAttribute("data-pastel-cat", resolvedCat);
      ghost.style.width = `${rect.width}px`;
      ghost.style.height = `${rect.height}px`;
      ghost.style.transform = `translate3d(${rect.left}px, ${rect.top}px, 0) scale(1, 1)`;
      ghost.style.opacity = "1";
      ghost.innerHTML = `
        <span class="pastel-grad-icon" style="--tool-grad:${vis.grad}">
          <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${vis.svg}</svg>
        </span>
        <div class="min-w-0 flex-1">
          <div class="text-sm font-extrabold truncate">${escHtml(tool.name)}</div>
          <div class="text-xs opacity-75 truncate">${escHtml(tool.desc)}</div>
        </div>`;
      clearFloatingTransitionLayers();
      document.body.appendChild(ghost);
      registerFloatingLayer(ghost, 300);
      if (typeof openFn === "function") openFn();
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const destEl = document.getElementById("toolContextBackBar") || document.getElementById(tool.id);
          const dRect = destEl && !destEl.classList.contains("hidden") ? destEl.getBoundingClientRect() : null;
          const targetLeft = dRect && dRect.width > 40 ? dRect.left : Math.max(16, (window.innerWidth - Math.min(720, window.innerWidth - 32)) / 2);
          const targetTop = dRect && dRect.height > 20 ? dRect.top : 74;
          const targetW = dRect && dRect.width > 40 ? dRect.width : Math.min(720, window.innerWidth - 32);
          const targetH = dRect && dRect.height > 20 ? Math.min(dRect.height, 92) : 76;
          const sx = Math.max(0.5, Math.min(2.4, targetW / rect.width));
          const sy = Math.max(0.35, Math.min(1.6, targetH / rect.height));
          ghost.style.transform = `translate3d(${targetLeft}px, ${targetTop}px, 0) scale(${sx}, ${sy})`;
          ghost.style.opacity = "0";
        });
      });
    } catch (e) {
      if (typeof openFn === "function") openFn();
    }
  }
  function playSharedElementReverseTransition(navigateBackFn) {
    const origin = lastToolOrigin;
    const fromEl = document.getElementById("toolContextBackBar") || document.getElementById(activeToolId);
    const fromRect = fromEl && !fromEl.classList.contains("hidden") && !isMotionSimplified() ? fromEl.getBoundingClientRect() : null;
    if (typeof navigateBackFn === "function") navigateBackFn();
    if (!origin || !origin.tool || !fromRect || fromRect.width < 40 || isMotionSimplified()) {
      lastToolOrigin = null;
      return;
    }
    try {
      const vis = getToolVisual(origin.tool);
      const ghost = document.createElement("div");
      ghost.className = "oneora-shared-ghost";
      ghost.setAttribute("data-pastel-cat", origin.catKey || getPastelCatForTool(origin.tool));
      const startH = Math.min(fromRect.height, 92);
      ghost.style.width = `${Math.round(fromRect.width)}px`;
      ghost.style.height = `${Math.round(startH)}px`;
      ghost.style.transform = `translate3d(${Math.round(fromRect.left)}px, ${Math.round(fromRect.top)}px, 0) scale(1, 1)`;
      ghost.style.opacity = "0.96";
      ghost.innerHTML = `
        <span class="pastel-grad-icon" style="--tool-grad:${vis.grad}">
          <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${vis.svg}</svg>
        </span>
        <div class="min-w-0 flex-1">
          <div class="text-sm font-extrabold truncate">${escHtml(origin.tool.name)}</div>
          <div class="text-xs opacity-75 truncate">${escHtml(origin.tool.desc)}</div>
        </div>`;
      document.body.appendChild(ghost);
      registerFloatingLayer(ghost, 300);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const targetContainer = origin.originSection === "allToolsHub"
            ? document.getElementById("allToolsHub")
            : origin.originSection === "pastelCategoryScreen"
              ? document.getElementById("pastelCategoryScreen")
              : document.getElementById("homeDashboard");
          const matchedCard = targetContainer && origin.toolKey
            ? targetContainer.querySelector(`[data-longpress-fav="${origin.toolKey}"]`)
            : null;
          const mRect = matchedCard ? matchedCard.getBoundingClientRect() : null;
          const toRect = mRect && mRect.width > 30 && mRect.height > 30 && mRect.bottom > 0 && mRect.top < window.innerHeight
            ? mRect
            : origin.rect;
          if (!toRect) {
            ghost.style.opacity = "0";
            return;
          }
          const sx = Math.max(0.25, Math.min(1.5, toRect.width / fromRect.width));
          const sy = Math.max(0.4, Math.min(2.2, toRect.height / Math.max(44, startH)));
          ghost.style.transform = `translate3d(${Math.round(toRect.left)}px, ${Math.round(toRect.top)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
          ghost.style.opacity = "0";
        });
      });
    } catch (e) {}
    lastToolOrigin = null;
  }
  function syncCatFilterChipsUi(activeFilter = activeCatFilter) {
    const wrap = document.getElementById("pastelCatFilterChips");
    if (!wrap) return;
    wrap.querySelectorAll("[data-cat-filter]").forEach((btn) => {
      const isMatch = btn.getAttribute("data-cat-filter") === activeFilter;
      btn.classList.toggle("is-active", isMatch);
      btn.setAttribute("aria-selected", isMatch ? "true" : "false");
    });
  }
  function syncCategoryHeaderCollapse() {
    const stickyBar = document.getElementById("pastelCatStickyBar");
    const header = document.getElementById("pastelCatHeader");
    if (!stickyBar && !header) return;
    if (activeToolId !== "pastelCategoryScreen") {
      catHeaderCollapsed = false;
      if (stickyBar) stickyBar.classList.remove("is-collapsed");
      if (header) header.classList.remove("is-collapsed");
      return;
    }
    const y = Math.max(0, window.scrollY || window.pageYOffset || 0);
    // Hysteresis prevents any boundary flicker while scrolling smoothly
    if (!catHeaderCollapsed && y > 56) catHeaderCollapsed = true;
    else if (catHeaderCollapsed && y < 28) catHeaderCollapsed = false;
    if (stickyBar) stickyBar.classList.toggle("is-collapsed", catHeaderCollapsed);
    if (header) header.classList.toggle("is-collapsed", catHeaderCollapsed);
  }
  function renderCategorySkeleton(catKey) {
    const listEl = document.getElementById("pastelCatToolsList");
    const popSec = document.getElementById("pastelCatPopularSection");
    if (popSec) popSec.classList.add("hidden");
    if (!listEl) return;
    const mode = getCatViewMode();
    listEl.classList.remove("pastel-cat-sections-wrap");
    listEl.classList.toggle("pastel-cat-grid", mode === "grid");
    listEl.classList.toggle("pastel-cat-list", mode === "list");
    const count = 6;
    let html = "";
    for (let i = 0; i < count; i++) {
      if (mode === "list") {
        html += `
          <div class="pastel-cat-skeleton-card" aria-hidden="true">
            <div class="pastel-skel-bar w-11 h-11 rounded-2xl shrink-0"></div>
            <div class="flex-1 space-y-2">
              <div class="pastel-skel-bar h-3.5 w-2/5"></div>
              <div class="pastel-skel-bar h-3 w-4/5"></div>
            </div>
          </div>`;
      } else {
        html += `
          <div class="pastel-cat-skeleton-card" aria-hidden="true">
            <div class="flex items-center justify-between">
              <div class="pastel-skel-bar w-11 h-11 rounded-2xl"></div>
              <div class="pastel-skel-bar w-6 h-6 rounded-full"></div>
            </div>
            <div class="space-y-2 mt-4">
              <div class="pastel-skel-bar h-3.5 w-3/4"></div>
              <div class="pastel-skel-bar h-2.5 w-full"></div>
              <div class="pastel-skel-bar h-2.5 w-2/3"></div>
            </div>
            <div class="pastel-skel-bar h-4 w-16 mt-3"></div>
          </div>`;
      }
    }
    listEl.innerHTML = html;
  }
  function buildCategoryFlipLayer(cfg, rect) {
    const layer = document.createElement("div");
    layer.className = "oneora-cat-flip-layer";
    layer.setAttribute("data-pastel-cat", cfg.key);
    layer.style.width = `${Math.round(rect.width)}px`;
    layer.style.height = `${Math.round(rect.height)}px`;
    layer.style.transform = `translate3d(${Math.round(rect.left)}px, ${Math.round(rect.top)}px, 0) scale(1, 1)`;
    layer.style.opacity = "1";
    layer.innerHTML = `
      <div class="flex items-center gap-3.5 min-w-0">
        <span class="pastel-white-tile !w-12 !h-12 !rounded-[18px] shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${cfg.svg}</svg>
        </span>
        <div class="min-w-0">
          <div class="text-lg font-extrabold leading-tight truncate">${escHtml(cfg.label)}</div>
          <div class="text-xs font-semibold opacity-75 truncate mt-0.5">${escHtml(cfg.subtitle)}</div>
        </div>
      </div>`;
    return layer;
  }

  function playCategoryFlipExpand(sourceEl, cfg) {
    if (!sourceEl || !cfg || isMotionSimplified()) return false;
    try {
      const fromRect = sourceEl.getBoundingClientRect();
      if (!fromRect || fromRect.width < 40 || fromRect.height < 40) return false;
      lastCategoryOriginKey = cfg.key;
      lastCategoryOriginRect = {
        left: fromRect.left,
        top: fromRect.top,
        width: fromRect.width,
        height: fromRect.height
      };
      clearFloatingTransitionLayers();
      const layer = buildCategoryFlipLayer(cfg, fromRect);
      document.body.appendChild(layer);
      registerFloatingLayer(layer, 320);
      requestAnimationFrame(function() {
        requestAnimationFrame(function() {
          const destHeader = document.getElementById("pastelCatHeader") || document.getElementById("pastelCategoryScreen");
          const toRect = destHeader ? destHeader.getBoundingClientRect() : null;
          const targetLeft = toRect && toRect.width > 60 ? toRect.left : 16;
          const targetTop = toRect && toRect.height > 40 ? toRect.top : 74;
          const targetW = toRect && toRect.width > 60 ? toRect.width : Math.min(820, window.innerWidth - 32);
          const targetH = toRect && toRect.height > 40 ? toRect.height : 180;
          const sx = Math.max(0.6, Math.min(3.5, targetW / fromRect.width));
          const sy = Math.max(0.5, Math.min(2.6, targetH / fromRect.height));
          layer.style.transform = `translate3d(${Math.round(targetLeft)}px, ${Math.round(targetTop)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
          layer.style.opacity = "0";
        });
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  function closePastelCategoryToHome() {
    const catKey = activePastelCat || lastCategoryOriginKey;
    const cfg = catKey && PASTEL_CATEGORIES[catKey] ? PASTEL_CATEGORIES[catKey] : null;
    const headerEl = document.getElementById("pastelCatHeader");
    const fromRect = headerEl && !isMotionSimplified() ? headerEl.getBoundingClientRect() : null;
    if (global.OneoraNav) global.OneoraNav.remove("screen:pastelCategoryScreen");
    oneoraHaptic("light");
    openSection("homeDashboard", { transition: "back-pop", _fromNavPop: true });
    if (!cfg || !fromRect || fromRect.width < 60 || isMotionSimplified()) return;
    try {
      const layer = buildCategoryFlipLayer(cfg, fromRect);
      document.body.appendChild(layer);
      registerFloatingLayer(layer, 320);
      requestAnimationFrame(function() {
        requestAnimationFrame(function() {
          const homeCard = document.querySelector(`#pastelHomeCategoriesGrid [data-open-pastel-cat="${cfg.key}"]`);
          const cardRect = homeCard ? homeCard.getBoundingClientRect() : null;
          const toRect = cardRect && cardRect.width > 40 && cardRect.height > 40 ? cardRect : lastCategoryOriginRect;
          if (!toRect) {
            layer.style.opacity = "0";
            return;
          }
          const sx = Math.max(0.25, Math.min(1.5, toRect.width / fromRect.width));
          const sy = Math.max(0.25, Math.min(1.5, toRect.height / fromRect.height));
          layer.style.transform = `translate3d(${Math.round(toRect.left)}px, ${Math.round(toRect.top)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
          layer.style.opacity = "0";
          if (homeCard) {
            homeCard.classList.add("oneora-cat-card-landed");
            setTimeout(() => homeCard.classList.remove("oneora-cat-card-landed"), 340);
          }
        });
      });
    } catch (e) {}
  }

  function openPastelCategory(catKey, options = {}) {
    const resolved = PASTEL_CATEGORIES[catKey] ? catKey : normalizePastelCat(catKey);
    const cfg = PASTEL_CATEGORIES[resolved];
    if (!cfg) {
      openSection("allToolsHub");
      return;
    }
    const sourceEl = options.sourceEl || (activeToolId === "homeDashboard" ? document.querySelector(`#pastelHomeCategoriesGrid [data-open-pastel-cat="${cfg.key}"]`) : null);
    activePastelCat = cfg.key;
    activeCatFilter = "all";
    const screen = document.getElementById("pastelCategoryScreen");
    const headerEl = document.getElementById("pastelCatHeader");
    const iconEl = document.getElementById("pastelCatIconTile");
    const compactIconEl = document.getElementById("pastelCatCompactIcon");
    const titleEl = document.getElementById("pastelCatTitle");
    const compactTitleEl = document.getElementById("pastelCatCompactTitle");
    const subEl = document.getElementById("pastelCatSubtitle");
    const searchEl = document.getElementById("pastelCatSearchInput");
    if (screen) screen.setAttribute("data-pastel-cat", cfg.key);
    if (headerEl) headerEl.classList.remove("is-collapsed");
    if (iconEl) {
      iconEl.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${cfg.svg}</svg>`;
    }
    if (compactIconEl) {
      compactIconEl.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${cfg.svg}</svg>`;
    }
    const catLabel = tr("cat_" + cfg.key, cfg.label);
    const catDesc = tr("catDesc_" + cfg.key, cfg.subtitle);
    if (titleEl) titleEl.textContent = catLabel;
    if (compactTitleEl) compactTitleEl.textContent = catLabel;
    if (subEl) subEl.textContent = catDesc;
    if (searchEl) searchEl.value = "";
    const clearSearchBtn = document.getElementById("pastelCatSearchClearBtn");
    if (clearSearchBtn) clearSearchBtn.classList.add("hidden");
    const catScanBtn = document.getElementById("pastelCatScanNowBtn");
    if (catScanBtn) {
      const showScanBtn = cfg.key === "pdf";
      catScanBtn.classList.toggle("hidden", !showScanBtn);
      catScanBtn.classList.toggle("inline-flex", showScanBtn);
      catScanBtn.hidden = !showScanBtn;
    }
    syncCatViewToggleUi();
    syncCatFilterChipsUi("all");
    clearTimeout(catSkeletonTimer);
    catSkeletonTimer = null;
    const shouldExpand = Boolean(sourceEl && !options.transition && !isMotionSimplified());
    if (shouldExpand) {
      playCategoryFlipExpand(sourceEl, cfg);
    }
    const useSkeleton = !options.instant && !isMotionSimplified();
    if (useSkeleton) {
      // Paint lightweight skeleton before the screen animates so zero list layout runs mid-transition
      renderCategorySkeleton(cfg.key);
    }
    openSection("pastelCategoryScreen", {
      transition: options.transition || (shouldExpand ? "expand" : "forward"),
      _fromNavPop: Boolean(options._fromNavPop),
      pastelCat: cfg.key,
      keepFlipLayer: shouldExpand
    });
    if (!useSkeleton) {
      renderPastelCategoryList(cfg.key, "");
    } else {
      const catScreen = document.getElementById("pastelCategoryScreen");
      let rendered = false;
      const finishRender = () => {
        if (rendered) return;
        rendered = true;
        if (catSkeletonTimer) {
          clearTimeout(catSkeletonTimer);
          catSkeletonTimer = null;
        }
        if (catScreen) catScreen.removeEventListener("animationend", finishRender);
        if (activeToolId === "pastelCategoryScreen" && activePastelCat === cfg.key) {
          renderPastelCategoryList(cfg.key, "");
        }
      };
      if (catScreen) catScreen.addEventListener("animationend", finishRender, { once: true });
      catSkeletonTimer = setTimeout(finishRender, 265);
    }
  }
  global.openPastelCategory = openPastelCategory;
  global.closePastelCategoryToHome = closePastelCategoryToHome;
  function renderPastelCategoryList(catKey, query = "") {
    const cfg = PASTEL_CATEGORIES[catKey];
    const listEl = document.getElementById("pastelCatToolsList");
    const countEl = document.getElementById("pastelCatCountText");
    const popSec = document.getElementById("pastelCatPopularSection");
    const popRow = document.getElementById("pastelCatPopularRow");
    const clearSearchBtn = document.getElementById("pastelCatSearchClearBtn");
    if (!cfg || !listEl) return;
    const catLabel = tr("cat_" + cfg.key, cfg.label);
    const catDesc = tr("catDesc_" + cfg.key, cfg.subtitle);
    const titleEl = document.getElementById("pastelCatTitle");
    const compactTitleEl = document.getElementById("pastelCatCompactTitle");
    const subEl = document.getElementById("pastelCatSubtitle");
    if (titleEl) titleEl.textContent = catLabel;
    if (compactTitleEl) compactTitleEl.textContent = catLabel;
    if (subEl) subEl.textContent = catDesc;
    const mode = getCatViewMode();
    const q = String(query || "").trim().toLowerCase();
    if (clearSearchBtn) clearSearchBtn.classList.toggle("hidden", !q);
    const allInCat = TOOL_CATALOG.filter((t) => cfg.match(t) && (q ? true : !t.hubChild));
    const filtered = allInCat.filter((t) => {
      return !q || `${t.name} ${t.desc} ${t.keywords}`.toLowerCase().includes(q);
    });
    if (countEl) {
      countEl.textContent = formatToolCountLabel(filtered.length);
    }
    const popularTools = !q ? allInCat.filter((t) => t.popular) : [];
    if (popSec && popRow) {
      if (popularTools.length >= 3) {
        popSec.classList.remove("hidden");
        popRow.innerHTML = renderToolGrid(popularTools, {
          catKey: cfg.key,
          variant: "carousel",
          originSection: "pastelCategoryScreen",
          innerOnly: true
        });
        bindToolCards(popRow);
      } else {
        popSec.classList.add("hidden");
        popRow.innerHTML = "";
      }
    }
    if (!filtered.length) {
      listEl.classList.remove("pastel-cat-sections-wrap", "pastel-cat-list");
      listEl.classList.add("pastel-cat-grid");
      const emptyHintText = tr("catEmptyHint", "Try a different keyword or clear the search.");
      listEl.innerHTML = `
        <div class="col-span-2 oneora-empty-state flex flex-col items-center gap-2 py-10">
          <div class="pastel-white-tile pastel-cat-glass-tile mb-1">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          </div>
          <p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">${escHtml(tr("catEmptyTitle", "No matching tools"))}</p>
          <p class="text-xs text-[#5C506B] dark:text-[#C5B9DA] text-center max-w-xs">${escHtml(emptyHintText)}</p>
          ${q ? `<button type="button" id="pastelCatResetFilterBtn" class="mt-2 px-4 py-2 rounded-full pastel-cat-accent-cta text-xs font-extrabold min-h-[44px]">${escHtml(tr("catClearFilterBtn", "Show all"))}</button>` : ""}
        </div>`;
      const resetBtn = document.getElementById("pastelCatResetFilterBtn");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          activeCatFilter = "all";
          const s = document.getElementById("pastelCatSearchInput");
          if (s) s.value = "";
          renderPastelCategoryList(cfg.key, "");
        });
      }
      return;
    }
    const sectionDefs = !q ? PASTEL_CATEGORY_SECTIONS[cfg.key] : null;
    if (Array.isArray(sectionDefs) && sectionDefs.length > 0) {
      const assignedKeys = new Set();
      const toolByKey = new Map();
      filtered.forEach((t) => toolByKey.set(getToolCatalogKey(t), t));
      const renderedSections = [];
      let staggerOffset = 0;

      // Stage 3: Featured large FIRST card for Letters & Applications inside Bharat Desk
      if (cfg.key === "india" && !q) {
        const lettersTool = toolByKey.get("oneoraVoiceHelperTool:letter_drafts");
        if (lettersTool) {
          assignedKeys.add("oneoraVoiceHelperTool:letter_drafts");
          const curLang = (global.OneoraI18n && typeof global.OneoraI18n.getLang === "function")
            ? global.OneoraI18n.getLang()
            : "en";
          const fTitle = curLang === "bn" ? "চিঠি ও আবেদনপত্র"
            : curLang === "hi" ? "पत्र एवं आवेदन"
            : "Letters & Applications";
          const fSub = curLang === "bn" ? "১০৮টি অফলাইন খসড়া · ইংরেজি, বাংলা ও হিন্দি · PDF ও DOCX"
            : curLang === "hi" ? "108 ऑफ़लाइन प्रारूप · अंग्रेज़ी, बांग्ला व हिन्दी · PDF व DOCX"
            : "108 offline drafts · English, Bengali & Hindi · PDF & DOCX";
          const fCta = curLang === "bn" ? "লাইব্রেরি খুলুন"
            : curLang === "hi" ? "लाइब्रेरी खोलें"
            : "Open Library";
          const fMeta = curLang === "bn" ? "প্রকল্প • সনদ • ব্যাংক • চাকরি • আইন • কৃষি"
            : curLang === "hi" ? "योजना • प्रमाण पत्र • बैंक • नौकरी • कानून • किसान"
            : "Schemes • Certificates • Banking • Job • Legal • Farmers";
          renderedSections.push(`
            <button type="button" id="oneoraFeaturedLettersCard" class="oneora-letters-featured-card">
              <div class="oneora-letters-featured-top">
                <div class="oneora-letters-featured-icon" aria-hidden="true">
                  <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>
                </div>
                <div class="oneora-letters-featured-copy">
                  <div class="oneora-letters-featured-title">${escHtml(fTitle)}</div>
                  <div class="oneora-letters-featured-sub">${escHtml(fSub)}</div>
                </div>
              </div>
              <div class="oneora-letters-featured-foot">
                <span class="oneora-letters-featured-meta">${escHtml(fMeta)}</span>
                <span class="oneora-letters-featured-cta">${escHtml(fCta)} →</span>
              </div>
            </button>`);
        }
      }

      // Stage 5: Featured New Puzzle Games thumbnail showcase inside Play Zone
      if (cfg.key === "games" && !q && global.OneoraGamesPlus && typeof global.OneoraGamesPlus.getCatalogMeta === "function") {
        const plusItems = global.OneoraGamesPlus.getCatalogMeta();
        const plusSecLabel = global.OneoraGamesPlus.getLabel("newGamesSec");
        const newBadgeTxt = global.OneoraGamesPlus.getLabel("newBadge");
        plusItems.forEach((m) => assignedKeys.add("oneoraGamesTool:" + m.id));
        const thumbsHtml = plusItems.map((m) => `
          <button type="button" class="ogp-pz-card" data-open-new-game="${escHtml(m.id)}">
            <div class="ogp-pz-thumb">
              ${global.OneoraGamesPlus.getThumbnailSvg(m.id)}
              <span class="ogp-new-badge">${escHtml(newBadgeTxt)}</span>
            </div>
            <div class="ogp-pz-body">
              <div class="ogp-pz-title">${escHtml(m.title)}</div>
              <div class="ogp-pz-desc">${escHtml(m.desc)}</div>
            </div>
          </button>`).join("");
        renderedSections.push(`
          <div class="oneora-cat-purpose-section">
            <div class="oneora-cat-section-head">
              <span class="oneora-cat-accent-bar" aria-hidden="true"></span>
              <h3 class="oneora-cat-section-title">${escHtml(plusSecLabel)}</h3>
              <span class="oneora-cat-section-count tabular-nums">${plusItems.length}</span>
            </div>
            <div class="ogp-pz-grid">${thumbsHtml}</div>
          </div>`);
      }

      sectionDefs.forEach((sec) => {
        const secTools = [];
        sec.keys.forEach((k) => {
          const matched = toolByKey.get(k);
          if (matched && !assignedKeys.has(k)) {
            assignedKeys.add(k);
            secTools.push(matched);
          }
        });
        if (!secTools.length) return;
        const secLabel = tr(sec.i18n, sec.fallback);
        const cardsHtml = renderToolGrid(secTools, {
          catKey: cfg.key,
          mode,
          originSection: "pastelCategoryScreen",
          staggerBase: staggerOffset,
          innerOnly: true
        });
        staggerOffset += secTools.length;
        renderedSections.push(`
          <div class="oneora-cat-purpose-section">
            <div class="oneora-cat-section-head">
              <span class="oneora-cat-accent-bar" aria-hidden="true"></span>
              <h3 class="oneora-cat-section-title">${escHtml(secLabel)}</h3>
              <span class="oneora-cat-section-count tabular-nums">${secTools.length}</span>
            </div>
            <div class="${mode === "list" ? "pastel-cat-list" : "pastel-cat-grid"}">
              ${cardsHtml}
            </div>
          </div>`);
      });
      const leftovers = filtered.filter((t) => !assignedKeys.has(getToolCatalogKey(t)));
      if (leftovers.length > 0) {
        const cardsHtml = renderToolGrid(leftovers, {
          catKey: cfg.key,
          mode,
          originSection: "pastelCategoryScreen",
          staggerBase: staggerOffset,
          innerOnly: true
        });
        renderedSections.push(`
          <div class="oneora-cat-purpose-section">
            <div class="oneora-cat-section-head">
              <span class="oneora-cat-accent-bar" aria-hidden="true"></span>
              <h3 class="oneora-cat-section-title">${escHtml(tr("catFilterAll", "All"))}</h3>
              <span class="oneora-cat-section-count tabular-nums">${leftovers.length}</span>
            </div>
            <div class="${mode === "list" ? "pastel-cat-list" : "pastel-cat-grid"}">
              ${cardsHtml}
            </div>
          </div>`);
      }
      listEl.classList.remove("pastel-cat-grid", "pastel-cat-list");
      listEl.classList.add("pastel-cat-sections-wrap");
      listEl.innerHTML = renderedSections.join("");
      const featBtn = listEl.querySelector("#oneoraFeaturedLettersCard");
      if (featBtn) {
        featBtn.addEventListener("click", () => {
          try { if (global.haptics && typeof global.haptics.light === "function") global.haptics.light(); } catch (e) {}
          openSection("oneoraVoiceHelperTool", {
            sub: "letter_drafts",
            fromCat: "india",
            originSection: "pastelCategoryScreen"
          });
        });
      }
      listEl.querySelectorAll("[data-open-new-game]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const gid = btn.getAttribute("data-open-new-game");
          try { if (global.haptics && typeof global.haptics.light === "function") global.haptics.light(); } catch (e) {}
          openSection("oneoraGamesTool", {
            sub: gid,
            fromCat: "games",
            originSection: "pastelCategoryScreen"
          });
        });
      });
      bindToolCards(listEl);
      return;
    }
    listEl.classList.remove("pastel-cat-sections-wrap");
    listEl.classList.toggle("pastel-cat-grid", mode === "grid");
    listEl.classList.toggle("pastel-cat-list", mode === "list");
    listEl.innerHTML = renderToolGrid(filtered, {
      catKey: cfg.key,
      mode,
      originSection: "pastelCategoryScreen",
      innerOnly: true
    });
    bindToolCards(listEl);
  }
  function openPastelToolSheet(tool, catKey) {
    const sheet = document.getElementById("pastelToolSheet");
    if (!sheet || !tool) {
      if (tool) openSection(tool.id, { sub: tool.sub || "", fromCat: catKey || "" });
      return;
    }
    const resolvedCat = PASTEL_CATEGORIES[catKey] ? catKey : getPastelCatForTool(tool);
    const cfg = PASTEL_CATEGORIES[resolvedCat] || PASTEL_CATEGORIES.pdf;
    const vis = getToolVisual(tool);
    const key = tool.sub ? `${tool.id}:${tool.sub}` : tool.id;
    const isFav = getFavourites().includes(key);
    sheetToolCtx = { tool, catKey: resolvedCat, key };
    sheet.setAttribute("data-pastel-cat", resolvedCat);
    const iconEl = document.getElementById("pastelSheetIcon");
    const catLabelEl = document.getElementById("pastelSheetCatLabel");
    const titleEl = document.getElementById("pastelSheetTitle");
    const descEl = document.getElementById("pastelSheetDesc");
    const pinTextEl = document.getElementById("pastelSheetPinText");
    const pinBtn = document.getElementById("pastelSheetPinBtn");
    if (iconEl) {
      iconEl.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${vis.svg}</svg>`;
    }
    if (catLabelEl) catLabelEl.textContent = cfg.label;
    if (titleEl) titleEl.textContent = tool.name;
    if (descEl) descEl.textContent = tool.desc;
    if (pinTextEl) pinTextEl.textContent = isFav ? "Pinned" : "Pin";
    if (pinBtn) {
      const starSvg = pinBtn.querySelector("svg");
      if (starSvg) starSvg.setAttribute("fill", isFav ? "currentColor" : "none");
      pinBtn.classList.toggle("!text-[#5B3FD0]", isFav);
    }
    if (global.OneoraSheets && typeof global.OneoraSheets.open === "function") {
      global.OneoraSheets.open(sheet, { haptic: "medium", onClose: closePastelToolSheet });
    } else {
      sheet.classList.remove("hidden");
      sheet.classList.add("flex");
      oneoraHaptic("medium");
    }
  }
  function closePastelToolSheet() {
    const sheet = document.getElementById("pastelToolSheet");
    if (!sheet) return;
    if (global.OneoraSheets && typeof global.OneoraSheets.close === "function") {
      global.OneoraSheets.close(sheet);
    } else {
      sheet.classList.add("hidden");
      sheet.classList.remove("flex");
    }
  }
  global.closePastelToolSheet = closePastelToolSheet;
  function wirePastelSheetAndCategories() {
    document.querySelectorAll("[data-open-pastel-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        oneoraHaptic("medium");
        openPastelCategory(btn.getAttribute("data-open-pastel-cat"), { sourceEl: btn });
      });
    });
    const catBackBtn = document.getElementById("pastelCatBackBtn");
    if (catBackBtn) {
      catBackBtn.addEventListener("click", () => {
        if (global.OneoraNav && global.OneoraNav.pop()) return;
        closePastelCategoryToHome();
      });
    }
    const catScanBtn = document.getElementById("pastelCatScanNowBtn");
    if (catScanBtn) {
      catScanBtn.addEventListener("click", () => {
        oneoraHaptic("medium");
        openSection("pdfScanner", { fromCat: "pdf", instantCamera: true });
      });
    }
    const catSearch = document.getElementById("pastelCatSearchInput");
    const catSearchClearBtn = document.getElementById("pastelCatSearchClearBtn");
    if (catSearch) {
      catSearch.addEventListener("input", () => {
        if (catSearchClearBtn) {
          catSearchClearBtn.classList.toggle("hidden", !String(catSearch.value || "").trim());
        }
        if (activePastelCat) renderPastelCategoryList(activePastelCat, catSearch.value);
      });
    }
    if (catSearchClearBtn && catSearch) {
      catSearchClearBtn.addEventListener("click", () => {
        oneoraHaptic("light");
        catSearch.value = "";
        catSearchClearBtn.classList.add("hidden");
        catSearch.focus();
        if (activePastelCat) renderPastelCategoryList(activePastelCat, "");
      });
    }
    const wireSegmentedViewControl = (segId) => {
      const segEl = document.getElementById(segId);
      if (!segEl) return;
      syncCatViewToggleUi();
      segEl.addEventListener("click", (e) => {
        const opt = e.target && e.target.closest ? e.target.closest("[data-cat-view]") : null;
        if (!opt) return;
        const nextMode = opt.getAttribute("data-cat-view") === "list" ? "list" : "grid";
        if (nextMode === getCatViewMode()) return;
        oneoraHaptic("select");
        setCatViewMode(nextMode);
        if (activePastelCat) {
          const q = catSearch ? catSearch.value : "";
          renderPastelCategoryList(activePastelCat, q);
        }
        renderAllToolsGrid(currentAllToolsCat);
        renderHomeDynamicWidgets();
        renderRecentActivityTab();
      });
    };
    wireSegmentedViewControl("pastelCatViewSegment");
    wireSegmentedViewControl("allToolsViewSegment");
    const viewToggleBtn = document.getElementById("pastelCatViewToggleBtn");
    if (viewToggleBtn) {
      syncCatViewToggleUi();
      viewToggleBtn.addEventListener("click", () => {
        oneoraHaptic("select");
        const nextMode = getCatViewMode() === "grid" ? "list" : "grid";
        setCatViewMode(nextMode);
        if (activePastelCat) {
          const q = catSearch ? catSearch.value : "";
          renderPastelCategoryList(activePastelCat, q);
        }
        renderAllToolsGrid(currentAllToolsCat);
        renderHomeDynamicWidgets();
        renderRecentActivityTab();
      });
    }
    const filterWrap = document.getElementById("pastelCatFilterChips");
    if (filterWrap) {
      filterWrap.addEventListener("click", (e) => {
        const chip = e.target && e.target.closest ? e.target.closest("[data-cat-filter]") : null;
        if (!chip) return;
        oneoraHaptic(8);
        activeCatFilter = chip.getAttribute("data-cat-filter") || "all";
        syncCatFilterChipsUi(activeCatFilter);
        if (activePastelCat) {
          const q = catSearch ? catSearch.value : "";
          renderPastelCategoryList(activePastelCat, q);
        }
      });
    }
    window.addEventListener("scroll", () => {
      if (catScrollTicking || activeToolId !== "pastelCategoryScreen") return;
      catScrollTicking = true;
      requestAnimationFrame(() => {
        catScrollTicking = false;
        syncCategoryHeaderCollapse();
      });
    }, { passive: true });
    const sheet = document.getElementById("pastelToolSheet");
    const closeBtn = document.getElementById("pastelSheetCloseBtn");
    const pinBtn = document.getElementById("pastelSheetPinBtn");
    const openBtn = document.getElementById("pastelSheetOpenBtn");
    if (closeBtn) closeBtn.addEventListener("click", closePastelToolSheet);
    if (sheet) {
      sheet.addEventListener("click", (e) => {
        if (e.target === sheet) closePastelToolSheet();
      });
    }
    if (pinBtn) {
      pinBtn.addEventListener("click", () => {
        if (!sheetToolCtx) return;
        const added = toggleFavourite(sheetToolCtx.key);
        const pinTextEl = document.getElementById("pastelSheetPinText");
        if (pinTextEl) pinTextEl.textContent = added ? "Pinned" : "Pin";
        const starSvg = pinBtn.querySelector("svg");
        if (starSvg) starSvg.setAttribute("fill", added ? "currentColor" : "none");
        pinBtn.classList.toggle("!text-[#5B3FD0]", added);
      });
    }
    if (openBtn) {
      openBtn.addEventListener("click", () => {
        if (!sheetToolCtx) return;
        const { tool, catKey } = sheetToolCtx;
        closePastelToolSheet();
        openSection(tool.id, { sub: tool.sub || "", fromCat: activeToolId === "pastelCategoryScreen" ? catKey : "" });
      });
    }
  }
  function wireNavigation() {
    document.querySelectorAll(".pb-nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-nav-target");
        if (target) openSection(target);
      });
    });
    const centerScanBtn = document.getElementById("navCenterScanBtn");
    if (centerScanBtn) {
      centerScanBtn.addEventListener("click", () => {
        oneoraHaptic("medium");
        openSection("pdfScanner", { instantCamera: true, forceSystemCamera: true });
      });
    }
    const navigateBackFromTool = () => {
      oneoraHaptic("light");
      if (global.OneoraNav && global.OneoraNav.pop()) return;
      playSharedElementReverseTransition(() => {
        if (toolOriginSection === "pastelCategoryScreen" && toolOriginCat && PASTEL_CATEGORIES[toolOriginCat]) {
          openPastelCategory(toolOriginCat, { transition: "back", instant: true });
        } else if (toolOriginSection && document.getElementById(toolOriginSection)) {
          openSection(toolOriginSection, { transition: "back" });
        } else if (toolOriginCat && PASTEL_CATEGORIES[toolOriginCat]) {
          openPastelCategory(toolOriginCat, { transition: "back", instant: true });
        } else {
          openSection("homeDashboard", { transition: "back" });
        }
      });
    };
    const backBtn = document.getElementById("toolContextBackBtn");
    if (backBtn) {
      backBtn.addEventListener("click", navigateBackFromTool);
    }
    const backPinBtn = document.getElementById("toolContextPinBtn");
    if (backPinBtn) {
      backPinBtn.addEventListener("click", () => {
        const favKey = backPinBtn.getAttribute("data-active-fav-key");
        if (!favKey) return;
        const added = toggleFavourite(favKey, true);
        const svg = backPinBtn.querySelector("svg");
        if (svg) svg.setAttribute("fill", added ? "currentColor" : "none");
        backPinBtn.classList.toggle("!text-[#5B3FD0]", added);
      });
    }
    if (global.OneoraNav) {
      global.OneoraNav.setHomeChecker(() => activeToolId === "homeDashboard");
      global.OneoraNav.setReturnHomeFn(() => openSection("homeDashboard", { transition: "back", _fromNavPop: true }));
      const getSubHubModules = () => ({
        indiaEssentials: global.OneoraIndiaDesk,
        oneoraFinCalcTool: global.OneoraFinCalc,
        oneoraMoneyTab: global.OneoraMoney,
        oneoraPlannerTab: global.OneoraPlanner,
        oneoraHealthTool: global.OneoraHealth,
        oneoraCompanionTab: global.OneoraCompanion,
        oneoraMeasureTool: global.OneoraMeasure,
        oneoraSensorsTool: global.OneoraSensors,
        oneoraCamToolsTool: global.OneoraCamTools,
        oneoraUtilitiesSafetyTool: global.OneoraUtilitiesSafety,
        oneoraGamesTool: global.OneoraGames,
        oneoraExtrasTab: global.OneoraExtras,
        oneoraSocialTool: global.OneoraSocialTools,
        oneoraVoiceHelperTool: global.OneoraVoiceHelper,
        oneoraOfficeProTool: global.OneoraOfficePro
      });
      const syncActiveSubHubNavLayer = () => {
        if (!global.OneoraNav || !activeToolId) return;
        const mod = getSubHubModules()[activeToolId];
        const subId = "sub:" + activeToolId;
        if (!enteredViaDirectSub && mod && typeof mod.isSubOpen === "function" && mod.isSubOpen()) {
          if (!global.OneoraNav.has(subId)) {
            const capturedToolId = activeToolId;
            global.OneoraNav.push(subId, () => {
              const m = getSubHubModules()[capturedToolId];
              if (m && typeof m.backToHub === "function") m.backToHub();
            }, { kind: "sub", elementId: capturedToolId });
          }
        } else {
          global.OneoraNav.remove(subId);
        }
      };
      const mainEl = document.getElementById("mainContent");
      if (mainEl) {
        mainEl.addEventListener("click", () => {
          setTimeout(syncActiveSubHubNavLayer, 0);
        });
      }
    }
  }
  function getFavourites() {
    return loadJson(FAV_KEY, ["pdfReaderTool", "pdfScanner", "pdfCompress", "passportMaker", "imageCompress"]);
  }
  function toggleFavourite(toolKey, announce = false) {
    var _a;
    const favs = getFavourites();
    const idx = favs.indexOf(toolKey);
    const added = idx < 0;
    if (added) favs.unshift(toolKey);
    else favs.splice(idx, 1);
    saveJson(FAV_KEY, favs.slice(0, 12));
    oneoraHaptic(added ? [12, 24, 14] : 10);
    if (announce && global.utils && typeof global.utils.showToast === "function") {
      const meta = findToolByKey(toolKey);
      global.utils.showToast(
        added ? "Pinned to Favourites" : "Removed from Favourites",
        meta ? meta.name : "Updated your favourites list"
      );
    }
    renderHomeDynamicWidgets();
    renderAllToolsGrid();
    if (activeToolId === "pastelCategoryScreen" && activePastelCat) {
      const q = ((_a = document.getElementById("pastelCatSearchInput")) == null ? void 0 : _a.value) || "";
      renderPastelCategoryList(activePastelCat, q);
    }
    return added;
  }
  function recordRecentTool(toolId, sub = "") {
    const key = sub ? `${toolId}:${sub}` : toolId;
    const arr = loadJson(RECENT_TOOLS_KEY, []).filter((x) => x !== key);
    arr.unshift(key);
    saveJson(RECENT_TOOLS_KEY, arr.slice(0, 10));
  }
  function findToolByKey(key) {
    const [id, sub] = String(key).split(":");
    return TOOL_CATALOG.find((t) => t.id === id && (!sub || t.sub === sub)) || TOOL_CATALOG.find((t) => t.id === id);
  }
  function hookDownloadTracker() {
    if (!global.utils || typeof global.utils.downloadBlob !== "function" || global.utils._pb2Hooked) return;
    const origDownload = global.utils.downloadBlob.bind(global.utils);
    global.utils.downloadBlob = function(blob, filename, opts) {
      const skipRecord = Boolean(opts && opts.fromMyFiles);
      if (!skipRecord) {
        try {
          const docs = loadJson(RECENT_DOCS_KEY, []);
          docs.unshift({
            name: filename || "Document",
            size: blob ? blob.size : 0,
            type: blob && blob.type || "application/octet-stream",
            toolId: activeToolId,
            createdAt: (/* @__PURE__ */ new Date()).toISOString()
          });
          saveJson(RECENT_DOCS_KEY, docs.slice(0, 25));
          if (global.OneoraMyFiles && typeof global.OneoraMyFiles.recordFile === "function") {
            global.OneoraMyFiles.recordFile(blob, filename || "Document", { toolId: activeToolId });
          }
          document.dispatchEvent(new CustomEvent("oneora:taskcompleted", {
            detail: { filename: filename || "Document", toolId: activeToolId }
          }));
        } catch (e) {
        }
      }
      return origDownload(blob, filename);
    };
    global.utils._pb2Hooked = true;
  }
  const TOOL_VISUALS = {
    pdfReaderTool: { bg: "from-emerald-500 to-teal-600", svg: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>' },
    pdfScanner: { bg: "from-cyan-500 to-teal-500", svg: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><rect x="7" y="6" width="10" height="12" rx="1.5"/>' },
    pdfCompress: { bg: "from-rose-500 to-pink-500", svg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 11v6"/><path d="m9 14 3 3 3-3"/>' },
    pdfIncreaseSize: { bg: "from-violet-600 to-indigo-600", svg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 17v-6"/><path d="m9 14 3-3 3 3"/>' },
    pdfMerge: { bg: "from-blue-600 to-violet-600", svg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6"/><path d="M9 15h6"/>' },
    pdfSplit: { bg: "from-orange-500 to-amber-500", svg: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/>' },
    pdfEdit: { bg: "from-indigo-600 to-purple-600", svg: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>' },
    pdfOrganize: { bg: "from-emerald-500 to-green-500", svg: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>' },
    pdfWatermark: { bg: "from-violet-600 to-fuchsia-600", svg: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>' },
    pdfSign: { bg: "from-sky-500 to-indigo-600", svg: '<path d="M20 19H4"/><path d="M4 15c2-4 5-6 7-3s3 1 5-4 4-4 4-4"/>' },
    pdfSigVerify: { bg: "from-emerald-600 to-teal-500", svg: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>' },
    pdfSecurityTool: { bg: "from-purple-600 to-indigo-700", svg: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>' },
    pdfToImgTool: { bg: "from-pink-500 to-rose-500", svg: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>' },
    pdfCompareTool: { bg: "from-blue-500 to-cyan-500", svg: '<rect x="3" y="4" width="7" height="16" rx="1.5"/><rect x="14" y="4" width="7" height="16" rx="1.5"/>' },
    pdfRepair: { bg: "from-amber-500 to-orange-600", svg: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>' },
    textToPdf: { bg: "from-indigo-500 to-blue-600", svg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>' },
    pdfMetadataTool: { bg: "from-fuchsia-500 to-purple-600", svg: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>' },
    passportMaker: { bg: "from-sky-500 to-blue-600", svg: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7 21v-2a5 5 0 0 1 10 0v2"/>' },
    imageCompress: { bg: "from-green-500 to-emerald-500", svg: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>' },
    imageIncreaseSize: { bg: "from-blue-600 to-sky-500", svg: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 16V8"/><path d="m9 11 3-3 3 3"/>' },
    imgToPdf: { bg: "from-red-500 to-rose-500", svg: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 12h8"/><path d="M12 8v8"/>' },
    imgResize: { bg: "from-teal-500 to-cyan-600", svg: '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>' },
    idCardMaker: { bg: "from-blue-600 to-indigo-600", svg: '<rect width="20" height="14" x="2" y="5" rx="2"/><circle cx="8" cy="12" r="2"/><line x1="13" y1="10" x2="18" y2="10"/><line x1="13" y1="14" x2="17" y2="14"/>' },
    imgCropTool: { bg: "from-amber-500 to-orange-500", svg: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>' },
    imgConvert: { bg: "from-orange-500 to-rose-500", svg: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>' },
    ocrScanner: { bg: "from-indigo-500 to-violet-600", svg: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M8 12h8"/><path d="M8 9h5"/><path d="M8 15h6"/>' },
    bangla_convert: { bg: "from-emerald-600 to-teal-600", svg: '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>' },
    excel_helper: { bg: "from-emerald-600 to-green-600", svg: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 3v18"/><path d="m13 13 4 4"/><path d="m17 13-4 4"/>' },
    excelMerge: { bg: "from-emerald-600 to-green-600", svg: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/>' },
    excelCleaner: { bg: "from-lime-500 to-emerald-600", svg: '<path d="M3 6h18"/><path d="M7 12h10"/><path d="M10 18h4"/>' },
    pdfToExcel: { bg: "from-green-600 to-emerald-700", svg: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="m9 9 6 6"/><path d="m15 9-6 6"/>' },
    csvViewerTool: { bg: "from-teal-600 to-emerald-500", svg: '<path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/>' },
    zipStudioTool: { bg: "from-violet-600 to-indigo-600", svg: '<path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/>' },
    calcHubScreen: { bg: "from-amber-500 to-orange-500", tone: "tone-amber", svg: '<rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><path d="M8 11h.01"/><path d="M12 11h.01"/><path d="M16 11h.01"/><path d="M8 15h.01"/><path d="M12 15h.01"/><path d="M16 15h.01"/>' },
    calcEmiScreen: { bg: "from-blue-600 to-indigo-600", tone: "tone-blue", svg: '<rect width="18" height="14" x="3" y="5" rx="2"/><path d="M3 10h18"/><path d="M7 15h4"/>' },
    calcSipScreen: { bg: "from-emerald-600 to-green-500", tone: "tone-emerald", svg: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>' },
    calcLumpsumScreen: { bg: "from-teal-600 to-cyan-500", tone: "tone-emerald", svg: '<path d="M12 2v20"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>' },
    calcGoldScreen: { bg: "from-amber-600 to-yellow-500", tone: "tone-amber", svg: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>' },
    calcGstScreen: { bg: "from-orange-600 to-amber-500", tone: "tone-amber", svg: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M9 14l6-6"/>' },
    calcDiscountScreen: { bg: "from-pink-500 to-rose-500", tone: "tone-rose", svg: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>' },
    calcPercentageScreen: { bg: "from-violet-500 to-indigo-500", tone: "tone-violet", svg: '<line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>' },
    calcAgeScreen: { bg: "from-sky-500 to-blue-600", tone: "tone-blue", svg: '<rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>' },
    calcScientificScreen: { bg: "from-indigo-500 to-purple-600", tone: "tone-violet", svg: '<rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><path d="M8 11h.01"/><path d="M12 11h.01"/><path d="M16 11h.01"/><path d="M8 15h.01"/><path d="M12 15h.01"/><path d="M16 15h.01"/>' },
    calcBrokerageScreen: { bg: "from-violet-600 to-fuchsia-600", tone: "tone-violet", svg: '<path d="M3 3v18h18"/><path d="M8 14v-4"/><path d="M12 17V7"/><path d="M16 15v-5"/><path d="M20 11V5"/>' },
    calcRiskRewardScreen: { bg: "from-emerald-600 to-cyan-600", tone: "tone-emerald", svg: '<circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/>' },
    calcLoanCompareScreen: { bg: "from-sky-500 to-indigo-600", tone: "tone-blue", svg: '<path d="M16 3h5v5"/><path d="M8 3H3v5"/><path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3"/><path d="m15 9 6-6"/>' },
    convHubScreen: { bg: "from-cyan-500 to-blue-600", tone: "tone-blue", svg: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>' },
    convLengthScreen: { bg: "from-sky-500 to-indigo-600", tone: "tone-blue", svg: '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m8.5 6.5 2-2"/>' },
    convWeightScreen: { bg: "from-emerald-600 to-teal-500", tone: "tone-emerald", svg: '<circle cx="12" cy="6" r="2"/><path d="M5 10h14l2 10H3l2-10Z"/>' },
    convAreaScreen: { bg: "from-amber-600 to-orange-500", tone: "tone-amber", svg: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16"/><path d="M10 4v16"/>' },
    convVolumeScreen: { bg: "from-blue-600 to-cyan-500", tone: "tone-blue", svg: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>' },
    convTemperatureScreen: { bg: "from-rose-600 to-orange-500", tone: "tone-rose", svg: '<path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/>' },
    convSpeedScreen: { bg: "from-violet-600 to-indigo-600", tone: "tone-violet", svg: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>' },
    convTimeScreen: { bg: "from-teal-600 to-emerald-500", tone: "tone-emerald", svg: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>' },
    convDataScreen: { bg: "from-fuchsia-600 to-purple-600", tone: "tone-violet", svg: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/>' },
    convCurrencyScreen: { bg: "from-green-600 to-emerald-500", tone: "tone-emerald", svg: '<path d="M6 3h12"/><path d="M6 8h12"/><path d="m6 13 8.5 8"/><path d="M6 13h3"/><path d="M9 13c6.667 0 6.667-10 0-10"/>' },
    convElectricityScreen: { bg: "from-amber-500 to-yellow-500", tone: "tone-amber", svg: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>' },
    notesTimerHubScreen: { bg: "from-pink-500 to-violet-600", tone: "tone-violet", svg: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>' },
    toolNotesScreen: { bg: "from-amber-500 to-orange-600", tone: "tone-amber", svg: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>' },
    toolTodoScreen: { bg: "from-violet-600 to-indigo-600", tone: "tone-violet", svg: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>' },
    toolShoppingScreen: { bg: "from-emerald-600 to-green-500", tone: "tone-emerald", svg: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>' },
    toolTimerScreen: { bg: "from-sky-500 to-blue-600", tone: "tone-blue", svg: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/><path d="M12 2v3"/>' },
    toolRemindersScreen: { bg: "from-pink-500 to-rose-500", tone: "tone-rose", svg: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>' },
    qrSpeedHubScreen: { bg: "from-emerald-500 to-cyan-500", tone: "tone-emerald", svg: '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/>' },
    toolQrScanScreen: { bg: "from-violet-600 to-purple-600", tone: "tone-violet", svg: '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/>' },
    toolQrMakerScreen: { bg: "from-emerald-600 to-cyan-600", tone: "tone-emerald", svg: '<rect width="6" height="6" x="3" y="3" rx="1"/><rect width="6" height="6" x="15" y="3" rx="1"/><rect width="6" height="6" x="3" y="15" rx="1"/><path d="M15 15h6v6h-6z"/>' },
    toolSpeedTestScreen: { bg: "from-sky-500 to-blue-600", tone: "tone-blue", svg: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>' },
    indiaEssentials: { bg: "from-orange-500 via-amber-500 to-emerald-600", svg: '<path d="M3 22h18"/><path d="M6 18v-7"/><path d="M10 18v-7"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="m12 2 9 5H3l9-5Z"/>' },
    documentCenter: { bg: "from-teal-500 to-emerald-600", svg: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>' },
    oneoraPlannerTab: { bg: "from-indigo-600 to-cyan-500", svg: '<rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>' },
    oneoraMoneyTab: { bg: "from-emerald-600 to-teal-500", svg: '<path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>' },
    oneoraAiTab: { tone: "tone-violet", svg: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>' },
    oneoraExtrasTab: { tone: "", svg: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="9" y1="12" x2="15" y2="12"/>' },
    lifeplus: { tone: "tone-violet", svg: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>' },
    doctemplates: { tone: "tone-blue", svg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>' },
    lifestyle: { tone: "tone-emerald", svg: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>' },
    securityplus: { tone: "tone-emerald", svg: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>' },
    khata: { tone: "tone-emerald", svg: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="M9 7h6"/><path d="M9 11h6"/>' },
    sip: { tone: "tone-emerald", svg: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>' },
    gold: { tone: "tone-amber", svg: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>' },
    emi: { tone: "tone-blue", svg: '<rect width="18" height="14" x="3" y="5" rx="2"/><path d="M3 10h18"/><path d="M7 15h4"/>' },
    gst: { tone: "tone-amber", svg: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M9 14l6-6"/><circle cx="9.5" cy="8.5" r="0.8"/><circle cx="14.5" cy="13.5" r="0.8"/>' },
    trading: { tone: "tone-violet", svg: '<path d="M3 3v18h18"/><path d="M8 14v-4"/><path d="M12 17V7"/><path d="M16 15v-5"/><path d="M20 11V5"/>' },
    wa_direct: { tone: "tone-emerald", svg: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>' },
    social_img: { tone: "tone-blue", svg: '<rect width="18" height="18" x="3" y="3" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>' },
    ai_social: { tone: "tone-violet", svg: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>' },
    voice_notes: { tone: "tone-rose", svg: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>' },
    letter_drafts: { tone: "tone-amber", svg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>' },
    quick_reminders: { tone: "tone-amber", svg: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>' },
    land_converter: { tone: "tone-amber", svg: '<path d="M3 17l6-6 4 4 8-8"/><path d="M3 21h18"/><path d="M3 3v18"/>' },
    password_safety: { tone: "tone-violet", svg: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/><circle cx="12" cy="16" r="1"/>' },
    speed_test: { tone: "tone-blue", svg: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>' },
    oneoraMeasureTool: { grad: "linear-gradient(135deg, #0891B2 0%, #2563EB 100%)", tone: "tone-blue", svg: '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/>' },
    photo: { grad: "linear-gradient(135deg, #0891B2 0%, #2563EB 100%)", tone: "tone-blue", svg: '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/>' },
    height: { grad: "linear-gradient(135deg, #0D9488 0%, #06B6D4 100%)", tone: "tone-emerald", svg: '<path d="M12 2v20"/><path d="m8 6 4-4 4 4"/><path d="m8 18 4 4 4-4"/><circle cx="12" cy="12" r="2"/>' },
    ruler: { grad: "linear-gradient(135deg, #4F46E5 0%, #0EA5E9 100%)", tone: "tone-violet", svg: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><line x1="3" y1="12" x2="7" y2="12"/><line x1="17" y1="12" x2="21" y2="12"/>' },
    volume: { grad: "linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)", tone: "tone-violet", svg: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>' },
    units: { grad: "linear-gradient(135deg, #059669 0%, #0891B2 100%)", tone: "tone-emerald", svg: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>' },
    oneoraSensorsTool: { grad: "linear-gradient(135deg, #4F46E5 0%, #0891B2 100%)", tone: "tone-blue", svg: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>' },
    compass: { grad: "linear-gradient(135deg, #4F46E5 0%, #06B6D4 100%)", tone: "tone-blue", svg: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>' },
    metal: { grad: "linear-gradient(135deg, #E11D48 0%, #F59E0B 100%)", tone: "tone-rose", svg: '<path d="m6 15-4-4 6.75-6.77a7.79 7.79 0 0 1 11 11L13 22l-4-4 6.39-6.36a2.14 2.14 0 0 0-3-3L6 15"/>' },
    sound: { grad: "linear-gradient(135deg, #059669 0%, #0EA5E9 100%)", tone: "tone-emerald", svg: '<path d="M2 10v3"/><path d="M6 6v11"/><path d="M10 3v18"/><path d="M14 8v7"/><path d="M18 5v13"/><path d="M22 10v3"/>' },
    light: { grad: "linear-gradient(135deg, #F59E0B 0%, #EAB308 100%)", tone: "tone-amber", svg: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>' },
    flashlight: { grad: "linear-gradient(135deg, #EA580C 0%, #F59E0B 100%)", tone: "tone-amber", svg: '<path d="M18 6c0 2-2 2-2 4v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4V2h12z"/><line x1="6" y1="6" x2="18" y2="6"/><line x1="12" y1="12" x2="12" y2="12.01"/>' },
    magnifier: { grad: "linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)", tone: "tone-violet", svg: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/>' },
    mirror: { grad: "linear-gradient(135deg, #EC4899 0%, #8B5CF6 100%)", tone: "tone-rose", svg: '<rect x="5" y="2" width="14" height="20" rx="7"/><path d="m9 9 3-3"/><path d="m10 13 5-5"/>' },
    oneoraCamToolsTool: { grad: "linear-gradient(135deg, #0D9488 0%, #2563EB 100%)", tone: "tone-blue", svg: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>' },
    gpscam: { grad: "linear-gradient(135deg, #059669 0%, #0284C7 100%)", tone: "tone-emerald", svg: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>' },
    color: { grad: "linear-gradient(135deg, #EC4899 0%, #F59E0B 50%, #06B6D4 100%)", tone: "tone-violet", svg: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>' },
    motion: { grad: "linear-gradient(135deg, #E11D48 0%, #7C3AED 100%)", tone: "tone-rose", svg: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>' },
    oneoraGamesTool: { grad: "linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)", tone: "tone-violet", svg: '<line x1="6" x2="10" y1="12" y2="12"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="15" x2="15.01" y1="13" y2="13"/><line x1="18" x2="18.01" y1="11" y2="11"/><rect width="20" height="12" x="2" y="6" rx="2"/>' },
    arrow_flow: { grad: "linear-gradient(135deg, #5B3FD0 0%, #0EA5E9 100%)", tone: "tone-violet", svg: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>' },
    block_fit: { grad: "linear-gradient(135deg, #10B981 0%, #3B82F6 100%)", tone: "tone-emerald", svg: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>' },
    math_grid: { grad: "linear-gradient(135deg, #F59E0B 0%, #EC4899 100%)", tone: "tone-amber", svg: '<path d="M5 8h6"/><path d="M8 5v6"/><path d="M13 16h6"/><path d="M13 12h6"/>' },
    word_hunt: { grad: "linear-gradient(135deg, #EC4899 0%, #7C3AED 100%)", tone: "tone-rose", svg: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35"/><path d="M8 11h6"/>' },
    sudoku: { grad: "linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)", tone: "tone-blue", svg: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path d="M15 3v18"/><path d="M3 9h18"/><path d="M3 15h18"/>' },
    tile_merge: { grad: "linear-gradient(135deg, #06B6D4 0%, #F59E0B 100%)", tone: "tone-blue", svg: '<circle cx="9" cy="12" r="5"/><circle cx="16" cy="9" r="3.5"/><circle cx="15.5" cy="16" r="2.5"/>' },
    g2048: { grad: "linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)", tone: "tone-amber", svg: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>' },
    tictactoe: { grad: "linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)", tone: "tone-violet", svg: '<path d="M9 3v18"/><path d="M15 3v18"/><path d="M3 9h18"/><path d="M3 15h18"/>' },
    rps: { grad: "linear-gradient(135deg, #EC4899 0%, #F43F5E 100%)", tone: "tone-rose", svg: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/>' },
    tower: { grad: "linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%)", tone: "tone-blue", svg: '<rect x="4" y="16" width="16" height="5" rx="1"/><rect x="6" y="10" width="12" height="5" rx="1"/><rect x="8" y="4" width="8" height="5" rx="1"/>' },
    cricket: { grad: "linear-gradient(135deg, #059669 0%, #10B981 100%)", tone: "tone-emerald", svg: '<circle cx="17" cy="7" r="3"/><path d="m14 10-9 9"/><path d="m4 17 3 3"/><path d="M7 21h14"/>' },
    coin: { grad: "linear-gradient(135deg, #D97706 0%, #FBBF24 100%)", tone: "tone-amber", svg: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10"/><path d="M9 10h6"/>' },
    dice: { grad: "linear-gradient(135deg, #7C3AED 0%, #2563EB 100%)", tone: "tone-violet", svg: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1" fill="currentColor"/>' },
    math: { grad: "linear-gradient(135deg, #0891B2 0%, #4F46E5 100%)", tone: "tone-blue", svg: '<path d="M5 12h14"/><path d="M12 5v14"/>' },
    tug: { grad: "linear-gradient(135deg, #E11D48 0%, #5B3FD0 100%)", tone: "tone-rose", svg: '<path d="M3 12h18"/><path d="m7 8-4 4 4 4"/><path d="m17 8 4 4-4 4"/>' },
    wheel: { grad: "linear-gradient(135deg, #EC4899 0%, #F59E0B 100%)", tone: "tone-amber", svg: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M3 12h18"/><path d="m5.6 5.6 12.8 12.8"/>' },
    bottle: { grad: "linear-gradient(135deg, #059669 0%, #06B6D4 100%)", tone: "tone-emerald", svg: '<path d="M10 2h4v4l3 4v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V10l3-4V2z"/>' },
    oneoraHealthTool: { grad: "linear-gradient(135deg, #059669 0%, #0891B2 100%)", tone: "tone-emerald", svg: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M12 8v5"/><path d="M9.5 10.5h5"/>' },
    bmi: { grad: "linear-gradient(135deg, #059669 0%, #0891B2 100%)", tone: "tone-emerald", svg: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>' }
  };
  const TOOL_GRAD_MAP = {
    "from-emerald-500 to-teal-600": "linear-gradient(135deg, #10B981 0%, #0D9488 100%)",
    "from-cyan-500 to-teal-500": "linear-gradient(135deg, #06B6D4 0%, #14B8A6 100%)",
    "from-rose-500 to-pink-500": "linear-gradient(135deg, #F43F5E 0%, #EC4899 100%)",
    "from-blue-600 to-violet-600": "linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)",
    "from-orange-500 to-amber-500": "linear-gradient(135deg, #F97316 0%, #F59E0B 100%)",
    "from-indigo-600 to-purple-600": "linear-gradient(135deg, #4F46E5 0%, #9333EA 100%)",
    "from-emerald-500 to-green-500": "linear-gradient(135deg, #10B981 0%, #22C55E 100%)",
    "from-violet-600 to-fuchsia-600": "linear-gradient(135deg, #7C3AED 0%, #C026D3 100%)",
    "from-sky-500 to-indigo-600": "linear-gradient(135deg, #0EA5E9 0%, #4F46E5 100%)",
    "from-emerald-600 to-teal-500": "linear-gradient(135deg, #059669 0%, #14B8A6 100%)",
    "from-purple-600 to-indigo-700": "linear-gradient(135deg, #9333EA 0%, #4338CA 100%)",
    "from-pink-500 to-rose-500": "linear-gradient(135deg, #EC4899 0%, #F43F5E 100%)",
    "from-blue-500 to-cyan-500": "linear-gradient(135deg, #3B82F6 0%, #06B6D4 100%)",
    "from-amber-500 to-orange-600": "linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)",
    "from-indigo-500 to-blue-600": "linear-gradient(135deg, #6366F1 0%, #2563EB 100%)",
    "from-fuchsia-500 to-purple-600": "linear-gradient(135deg, #D946EF 0%, #9333EA 100%)",
    "from-sky-500 to-blue-600": "linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%)",
    "from-green-500 to-emerald-500": "linear-gradient(135deg, #22C55E 0%, #10B981 100%)",
    "from-red-500 to-rose-500": "linear-gradient(135deg, #EF4444 0%, #F43F5E 100%)",
    "from-teal-500 to-cyan-600": "linear-gradient(135deg, #14B8A6 0%, #0891B2 100%)",
    "from-blue-600 to-indigo-600": "linear-gradient(135deg, #2563EB 0%, #4F46E5 100%)",
    "from-amber-500 to-orange-500": "linear-gradient(135deg, #F59E0B 0%, #F97316 100%)",
    "from-orange-500 to-rose-500": "linear-gradient(135deg, #F97316 0%, #F43F5E 100%)",
    "from-indigo-500 to-violet-600": "linear-gradient(135deg, #6366F1 0%, #7C3AED 100%)",
    "from-emerald-600 to-teal-600": "linear-gradient(135deg, #059669 0%, #0D9488 100%)",
    "from-emerald-600 to-green-600": "linear-gradient(135deg, #059669 0%, #16A34A 100%)",
    "from-lime-500 to-emerald-600": "linear-gradient(135deg, #84CC16 0%, #059669 100%)",
    "from-green-600 to-emerald-700": "linear-gradient(135deg, #16A34A 0%, #047857 100%)",
    "from-teal-600 to-emerald-500": "linear-gradient(135deg, #0D9488 0%, #10B981 100%)",
    "from-violet-600 to-indigo-600": "linear-gradient(135deg, #7C3AED 0%, #4F46E5 100%)",
    "from-cyan-500 to-blue-600": "linear-gradient(135deg, #06B6D4 0%, #2563EB 100%)",
    "from-pink-500 to-violet-600": "linear-gradient(135deg, #EC4899 0%, #7C3AED 100%)",
    "from-emerald-500 to-cyan-500": "linear-gradient(135deg, #10B981 0%, #06B6D4 100%)",
    "from-orange-500 via-amber-500 to-emerald-600": "linear-gradient(135deg, #F97316 0%, #F59E0B 50%, #059669 100%)",
    "from-teal-500 to-emerald-600": "linear-gradient(135deg, #14B8A6 0%, #059669 100%)",
    "from-indigo-600 to-cyan-500": "linear-gradient(135deg, #4F46E5 0%, #06B6D4 100%)"
  };
  const TONE_GRAD_MAP = {
    "tone-rose": "linear-gradient(135deg, #F43F5E 0%, #FB7185 100%)",
    "tone-blue": "linear-gradient(135deg, #2563EB 0%, #38BDF8 100%)",
    "tone-emerald": "linear-gradient(135deg, #059669 0%, #34D399 100%)",
    "tone-amber": "linear-gradient(135deg, #D97706 0%, #FBBF24 100%)",
    "tone-violet": "linear-gradient(135deg, #5B3FD0 0%, #A78BFA 100%)"
  };
  function getToolTone(tool) {
    const vis = TOOL_VISUALS[tool.sub || tool.id] || TOOL_VISUALS[tool.id];
    if (vis && vis.tone) return vis.tone;
    if (tool.cat === "pdf") return "tone-rose";
    if (tool.cat === "image") return "tone-blue";
    if (tool.cat === "office" || tool.cat === "finance" || tool.cat === "vault" || tool.cat === "lifestyle") return "tone-emerald";
    if (tool.cat === "daily" || tool.cat === "india") return "tone-amber";
    return "tone-violet";
  }
  function getToolVisual(tool) {
    const vis = TOOL_VISUALS[tool.sub || tool.id] || TOOL_VISUALS[tool.id] || {
      svg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>'
    };
    const tone = getToolTone(tool);
    const grad = vis.grad || (vis.bg && TOOL_GRAD_MAP[vis.bg]) || TONE_GRAD_MAP[tone] || TONE_GRAD_MAP["tone-violet"];
    return { svg: vis.svg, tone, grad };
  }
  /* ==========================================================================
     SHARED ToolCard & ToolGrid COMPONENT
     Used identically everywhere: Category screens, All Tools, Search,
     Pinned Favourites, Popular Tools, and Recent Activity.
     ========================================================================== */
  function renderToolCard(tool, options) {
    const opts = options || {};
    const mode = opts.mode || getCatViewMode();
    const variant = opts.variant || "default";
    const resolvedCat = opts.catKey && PASTEL_CATEGORIES[opts.catKey] ? opts.catKey : getPastelCatForTool(tool);
    const key = tool.sub ? `${tool.id}:${tool.sub}` : tool.id;
    const favs = Array.isArray(opts.favs) ? opts.favs : getFavourites();
    const isFav = favs.includes(key);
    const showStar = opts.showStar !== false;
    const vis = getToolVisual(tool);
    const isOnline = Boolean(tool.needsInternet);
    const badgeOnlineTxt = tr("badgeOnline", "Needs internet");
    const onlineCloudHtml = isOnline
      ? `<span class="oneora-cloud-icon" title="${escHtml(badgeOnlineTxt)}" aria-label="${escHtml(badgeOnlineTxt)}"><svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg></span>`
      : "";
    const tagBadges = [];
    if (tool.isNew) {
      tagBadges.push(`<span class="oneora-tool-tag-badge is-new">${escHtml(tr("badgeNew", "New"))}</span>`);
    } else if (tool.premium) {
      tagBadges.push(`<span class="oneora-tool-tag-badge is-premium">${escHtml(tr("badgePremium", "Premium"))}</span>`);
    }
    const badgesRowHtml = `${onlineCloudHtml}${tagBadges.join("")}`;
    const idx = typeof opts.index === "number" ? opts.index : 0;
    const staggerStyle = `--stagger-i:${Math.min(idx, 10)}`;
    const originAttr = opts.originSection ? ` data-sheet-origin="${escHtml(opts.originSection)}"` : "";
    const pinAriaLabel = isFav ? tr("unpinFavLabel", "Unpin favourite") : tr("pinFavLabel", "Pin favourite");
    const starBtnList = showStar
      ? `<button type="button" data-fav-key="${key}" aria-label="${escHtml(pinAriaLabel)}" class="pb-fav-btn w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition ${isFav ? "is-pinned-star text-[#5B3FD0] dark:text-[#CBBBFF] bg-white/85 dark:bg-[#17131F]/60 shadow-xs" : "text-[#5C506B]/60 dark:text-[#C5B9DA]/50 hover:text-[#5B3FD0]"}">
           <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="${isFav ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
         </button>`
      : "";
    if (mode === "list" && variant !== "carousel") {
      return `
        <div class="pastel-tool-row pastel-stagger" style="${staggerStyle}" data-pastel-cat="${resolvedCat}" data-cat-direct-open="1" data-sheet-tool="${tool.id}" data-sheet-sub="${tool.sub || ""}" data-sheet-cat="${resolvedCat}" data-longpress-fav="${key}"${originAttr}>
          <button type="button" class="pastel-row-open text-left flex items-center gap-3.5 flex-1 min-w-0 focus:outline-none min-h-[44px]">
            <span class="pastel-grad-icon" style="--tool-grad:${vis.grad}">
              <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${vis.svg}</svg>
            </span>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 min-w-0 flex-wrap">
                <h3 class="text-sm sm:text-[15px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF] leading-snug line-clamp-2">${escHtml(tool.name)}</h3>
                ${badgesRowHtml}
              </div>
              <p class="text-xs text-[#5C506B] dark:text-[#C5B9DA] mt-0.5 line-clamp-1">${escHtml(tool.desc)}</p>
            </div>
          </button>
          ${starBtnList}
        </div>`;
    }
    const carouselClass = variant === "carousel" ? " is-fav-carousel-card" : "";
    const starBtnCard = showStar
      ? `<button type="button" data-fav-key="${key}" aria-label="${escHtml(pinAriaLabel)}" class="pb-fav-btn pastel-card-pin ${isFav ? "is-pinned-star text-[#5B3FD0] dark:text-[#CBBBFF] bg-[#EFEAFF]/80 dark:bg-[#17131F]/65" : "text-[#5C506B]/60 dark:text-[#C5B9DA]/55 hover:text-[#5B3FD0]"}">
           <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="${isFav ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
         </button>`
      : "";
    return `
      <div class="pastel-tool-card pastel-stagger${carouselClass}" style="${staggerStyle}" data-pastel-cat="${resolvedCat}" data-cat-direct-open="1" data-sheet-tool="${tool.id}" data-sheet-sub="${tool.sub || ""}" data-sheet-cat="${resolvedCat}" data-longpress-fav="${key}"${originAttr}>
        <button type="button" class="pastel-row-open pastel-card-open focus:outline-none">
          <div class="pastel-card-top w-full flex items-start justify-between mb-2.5 pr-9">
            <span class="pastel-grad-icon" style="--tool-grad:${vis.grad}">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${vis.svg}</svg>
            </span>
          </div>
          <div class="pastel-card-body w-full min-w-0 flex-1 flex flex-col justify-start gap-1.5">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 min-w-0">
                <h3 class="text-[14px] sm:text-[15px] font-extrabold text-[#2B2236] dark:text-[#F5EEFF] leading-snug line-clamp-2 min-w-0">${escHtml(tool.name)}</h3>
                ${onlineCloudHtml}
              </div>
              <p class="text-[11.5px] sm:text-xs text-[#5C506B] dark:text-[#C5B9DA] mt-1 leading-snug line-clamp-1">${escHtml(tool.desc)}</p>
            </div>
            ${tagBadges.length ? `<div class="pt-0.5 flex flex-wrap items-center gap-1">${tagBadges.join("")}</div>` : ""}
          </div>
        </button>
        ${starBtnCard}
      </div>`;
  }
  function renderToolGrid(tools, options) {
    const opts = options || {};
    const list = Array.isArray(tools) ? tools : [];
    const variant = opts.variant || "default";
    const mode = variant === "carousel" ? "grid" : (opts.mode || getCatViewMode());
    const favs = getFavourites();
    const staggerBase = typeof opts.staggerBase === "number" ? opts.staggerBase : 0;
    const cardsHtml = list.map((tool, idx) => renderToolCard(tool, {
      mode,
      variant,
      catKey: opts.catKey || "",
      index: staggerBase + idx,
      showStar: opts.showStar !== false,
      originSection: opts.originSection || "",
      favs
    })).join("");
    if (opts.innerOnly) return cardsHtml;
    const wrapperClass = variant === "carousel"
      ? "oneora-fav-carousel hide-scrollbar pb-1.5"
      : (mode === "list" ? "pastel-cat-list" : "pastel-cat-grid");
    return `<div class="${wrapperClass}">${cardsHtml}</div>`;
  }
  function bindPastelSheetRows(container, bindOpts) {
    if (!container) return;
    const opts = bindOpts || {};
    container.querySelectorAll("[data-sheet-tool]").forEach((row) => {
      if (row.getAttribute("data-tool-bound") === "1") return;
      row.setAttribute("data-tool-bound", "1");
      const toolId = row.getAttribute("data-sheet-tool");
      const sub = row.getAttribute("data-sheet-sub") || "";
      const catKey = row.getAttribute("data-sheet-cat") || "";
      const originSec = row.getAttribute("data-sheet-origin") || "";
      const directOpen = row.getAttribute("data-cat-direct-open") === "1";
      const favKey = row.getAttribute("data-longpress-fav") || (sub ? `${toolId}:${sub}` : toolId);
      const openBtn = row.querySelector(".pastel-row-open");
      let pressTimer = null;
      let didLongPress = false;
      const startLongPress = () => {
        didLongPress = false;
        clearTimeout(pressTimer);
        pressTimer = setTimeout(() => {
          didLongPress = true;
          toggleFavourite(favKey, true);
        }, 520);
      };
      const cancelLongPress = () => clearTimeout(pressTimer);
      if (openBtn) {
        openBtn.addEventListener("pointerdown", startLongPress);
        openBtn.addEventListener("pointerup", cancelLongPress);
        openBtn.addEventListener("pointerleave", cancelLongPress);
        openBtn.addEventListener("pointercancel", cancelLongPress);
        openBtn.addEventListener("click", (e) => {
          if (didLongPress) {
            e.preventDefault();
            didLongPress = false;
            return;
          }
          const tool = TOOL_CATALOG.find((t) => t.id === toolId && (!sub || t.sub === sub)) || TOOL_CATALOG.find((t) => t.id === toolId);
          if (!tool) return;
          if (typeof opts.onBeforeOpen === "function") opts.onBeforeOpen(tool, row);
          if (tool.id === "pdfScanner") {
            oneoraHaptic("medium");
            openSection("pdfScanner", {
              fromCat: catKey || "pdf",
              originSection: originSec || activeToolId,
              instantCamera: true
            });
            return;
          }
          if (tool.id === "oneoraCamToolsTool" && (tool.sub || "") === "gpscam") {
            oneoraHaptic("medium");
            openSection("oneoraCamToolsTool", {
              sub: "gpscam",
              fromCat: catKey || "smarttools",
              originSection: originSec || activeToolId,
              instantCamera: true
            });
            return;
          }
          if (directOpen) {
            oneoraHaptic("light");
            playSharedElementTransition(row, tool, catKey, () => {
              openSection(tool.id, {
                sub: tool.sub || "",
                fromCat: catKey || "",
                originSection: originSec || activeToolId,
                transition: "forward"
              });
            }, originSec || activeToolId);
            return;
          }
          openPastelToolSheet(tool, catKey);
        });
      }
    });
    container.querySelectorAll(".pb-fav-btn").forEach((btn) => {
      if (btn.getAttribute("data-fav-bound") === "1") return;
      btn.setAttribute("data-fav-bound", "1");
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFavourite(btn.getAttribute("data-fav-key"), true);
      });
    });
  }
  function bindToolCards(container, bindOpts) {
    if (!container) return;
    bindPastelSheetRows(container, bindOpts);
    container.querySelectorAll("[data-open-tool]").forEach((btn) => {
      if (btn.getAttribute("data-open-bound") === "1") return;
      btn.setAttribute("data-open-bound", "1");
      btn.addEventListener("click", () => {
        oneoraHaptic("light");
        openSection(btn.getAttribute("data-open-tool"), {
          sub: btn.getAttribute("data-open-sub") || btn.getAttribute("data-tool-sub") || "",
          originSection: btn.getAttribute("data-origin-section") || "",
          fromCat: btn.getAttribute("data-origin-cat") || ""
        });
      });
    });
  }
  global.OneoraToolGrid = {
    renderCard: renderToolCard,
    renderGrid: renderToolGrid,
    bind: bindToolCards,
    getMode: getCatViewMode,
    setMode: setCatViewMode
  };
  function syncHomeCategoryCardCounts() {
    Object.keys(PASTEL_CATEGORIES).forEach((key) => {
      const countEl = document.querySelector(`#pastelHomeCategoriesGrid [data-open-pastel-cat="${key}"] .pastel-cat-sub`);
      if (!countEl) return;
      const count = TOOL_CATALOG.filter((t) => !t.hubChild && PASTEL_CATEGORIES[key].match(t)).length;
      countEl.textContent = formatToolCountLabel(count);
    });
  }
  function renderHomeDynamicWidgets() {
    syncHomeCategoryCardCounts();
    if (global.OneoraNotes && typeof global.OneoraNotes.renderHomeTodayChips === "function") {
      global.OneoraNotes.renderHomeTodayChips();
    }
    const favWrap = document.getElementById("homeFavToolsRow");
    if (favWrap) {
      const favTools = getFavourites().map(findToolByKey).filter(Boolean).slice(0, 8);
      favWrap.innerHTML = renderToolGrid(favTools, { variant: "carousel", originSection: "homeDashboard", innerOnly: true });
      bindToolCards(favWrap);
    }
    const recWrap = document.getElementById("homeRecentToolsRow");
    const recSec = document.getElementById("homeRecentToolsSection");
    if (recWrap && recSec) {
      const recTools = loadJson(RECENT_TOOLS_KEY, []).map(findToolByKey).filter(Boolean).slice(0, 6);
      recSec.classList.toggle("hidden", recTools.length === 0);
      recWrap.innerHTML = recTools.map((t) => {
        const vis = getToolVisual(t);
        return `
          <button type="button" data-open-tool="${t.id}" data-open-sub="${t.sub || ""}" class="pl-2 pr-3.5 py-1.5 rounded-xl bg-white dark:bg-[#151B2F] border border-[#E8EAF2] dark:border-[#232C4A] hover:border-[#7457E8] text-xs font-semibold text-[#171B2C] dark:text-[#F5F6FC] whitespace-nowrap shrink-0 transition min-h-[40px] flex items-center gap-2">
            <span class="oneora-icon-well ${vis.tone} !w-6 !h-6 !rounded-md">
              <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${vis.svg}</svg>
            </span>
            ${escHtml(t.name)}
          </button>`;
      }).join("");
      bindToolCards(recWrap);
    }
    const popGrid = document.getElementById("homePopularToolsGrid");
    if (popGrid) {
      const popular = TOOL_CATALOG.filter((t) => !t.hubChild && t.popular).slice(0, 6);
      popGrid.innerHTML = renderToolGrid(popular, { originSection: "homeDashboard", innerOnly: true });
      bindToolCards(popGrid);
    }
    const docsList = document.getElementById("homeRecentDocsList");
    if (docsList) {
      const docs = loadJson(RECENT_DOCS_KEY, []).slice(0, 4);
      if (!docs.length) {
        const i18n = global.OneoraI18n;
        const emptyTxt = i18n ? i18n.t("recentDocsEmpty") : "No processed documents yet.";
        docsList.innerHTML = `
          <div class="oneora-empty-state flex flex-col items-center gap-2">
            <p class="text-xs font-semibold text-[#171B2C] dark:text-[#F5F6FC]">${escHtml(emptyTxt)}</p>
            <p class="text-[11px] text-[#777F91] dark:text-[#A5ADC2]">PDFs, invoices, resumes, and photos you process offline appear right here.</p>
            <button type="button" data-open-tool="pdfScanner" class="mt-1 px-3.5 py-2 rounded-xl bg-[#7457E8] hover:bg-[#5E42D4] text-white text-xs font-bold min-h-[36px] transition">Scan or Open a Document</button>
          </div>`;
        bindToolCards(docsList);
      } else {
        docsList.innerHTML = docs.map(
          (d) => `
            <div class="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-[#151B2F] border border-[#E8EAF2] dark:border-[#232C4A]">
              <div class="min-w-0">
                <div class="text-xs font-bold text-[#171B2C] dark:text-[#F5F6FC] truncate">${escHtml(d.name)}</div>
                <div class="text-[11px] text-[#777F91] dark:text-[#A5ADC2] tabular-nums mt-0.5">${global.utils.formatBytes(d.size)} · ${new Date(d.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</div>
              </div>
              <button type="button" data-open-tool="${d.toolId || "homeDashboard"}" class="px-3 py-1.5 rounded-lg bg-[#F3F0FF] dark:bg-[#7457E8]/20 text-[#7457E8] dark:text-[#C4B5FD] text-[11px] font-bold whitespace-nowrap min-h-[34px]">Repeat</button>
            </div>`
        ).join("");
        bindToolCards(docsList);
      }
    }
  }
  function initSmartSearch() {
    const input = document.getElementById("smartSearchInput");
    const panel = document.getElementById("smartSearchDropdown");
    const resultsEl = document.getElementById("smartSearchResults");
    const recentChips = document.getElementById("smartRecentSearches");
    const popularChips = document.querySelectorAll(".smart-popular-chip");
    if (!input || !panel || !resultsEl) return;
    function saveSearchTerm(q) {
      const clean = q.trim();
      if (clean.length < 2) return;
      const arr = loadJson(RECENT_SEARCH_KEY, []).filter((x) => x.toLowerCase() !== clean.toLowerCase());
      arr.unshift(clean);
      saveJson(RECENT_SEARCH_KEY, arr.slice(0, 6));
      renderRecentSearches();
    }
    function renderRecentSearches() {
      if (!recentChips) return;
      const arr = loadJson(RECENT_SEARCH_KEY, []);
      if (!arr.length) {
        recentChips.innerHTML = "";
        return;
      }
      recentChips.innerHTML = arr.map((s) => `<button type="button" data-q="${escHtml(s)}" class="smart-rec-chip px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-[#293B80] hover:text-white transition">${escHtml(s)}</button>`).join("");
      recentChips.querySelectorAll(".smart-rec-chip").forEach((b) => {
        b.addEventListener("click", () => {
          input.value = b.getAttribute("data-q");
          runSearch(input.value);
        });
      });
    }
    function runSearch(rawQuery) {
      const q = rawQuery.trim().toLowerCase();
      if (!q) {
        panel.classList.add("hidden");
        return;
      }
      const tokens = q.split(/\s+/).filter(Boolean);
      const scored = TOOL_CATALOG.map((tool) => {
        const nameLow = tool.name.toLowerCase();
        const hay = `${tool.name} ${tool.desc} ${tool.keywords} ${tool.cat}`.toLowerCase();
        let score = 0;
        if (nameLow.startsWith(q)) score += 18;
        else if (nameLow.includes(q)) score += 14;
        if (hay.includes(q)) score += 10;
        tokens.forEach((tok) => {
          if (nameLow.includes(tok)) score += 5;
          if (hay.includes(tok)) score += 3;
        });
        return { tool, score };
      }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 8);
      panel.classList.remove("hidden");
      const topToolsCount = TOOL_CATALOG.filter((t) => !t.hubChild).length;
      const seeAllFooterHtml = `<button type="button" id="smartSearchSeeAllBtn" class="mt-2 w-full py-2.5 px-4 rounded-2xl bg-[#EFEAFF] dark:bg-[#2F244D] text-[#5B3FD0] dark:text-[#CBBBFF] text-xs font-extrabold flex items-center justify-between hover:opacity-95 transition"><span>See all ${topToolsCount} tools</span><span>→</span></button>`;
      if (!scored.length) {
        const i18n = global.OneoraI18n;
        const emptyMsg = i18n ? i18n.t("noSearchResults") : "No matching tool found.";
        resultsEl.innerHTML = `<div class="p-4 text-xs text-slate-500 dark:text-slate-400 text-center">${escHtml(emptyMsg)}</div>${seeAllFooterHtml}`;
      } else {
        resultsEl.innerHTML = renderToolGrid(
          scored.map((x) => x.tool),
          { originSection: "homeDashboard" }
        ) + seeAllFooterHtml;
        bindToolCards(resultsEl, {
          onBeforeOpen: () => {
            saveSearchTerm(input.value);
            panel.classList.add("hidden");
          }
        });
      }
      const seeAllBtn = document.getElementById("smartSearchSeeAllBtn");
      if (seeAllBtn) {
        seeAllBtn.addEventListener("click", () => {
          const curQ = input.value.trim();
          panel.classList.add("hidden");
          openSection("allToolsHub", { originSection: "homeDashboard" });
          const allSearchEl = document.getElementById("allToolsSearchInput");
          if (allSearchEl && curQ) {
            allSearchEl.value = curQ;
            renderAllToolsGrid("all");
          }
        });
      }
    }
    input.addEventListener("input", () => runSearch(input.value));
    input.addEventListener("focus", () => {
      if (input.value.trim()) runSearch(input.value);
    });
    document.addEventListener("click", (e) => {
      if (!panel.contains(e.target) && e.target !== input) panel.classList.add("hidden");
    });
    popularChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        input.value = chip.getAttribute("data-q") || chip.textContent;
        input.focus();
        runSearch(input.value);
      });
    });
    renderRecentSearches();
  }
  let currentAllToolsCat = "all";
  const ALL_TOOLS_PASTEL_GROUPS = [
    { key: "pdf", label: "PDF Studio" },
    { key: "image", label: "Photo Lab" },
    { key: "office", label: "Work Desk" },
    { key: "lifemoney", label: "Everyday Hub" },
    { key: "india", label: "Bharat Desk" },
    { key: "vault", label: "Private Vault" },
    { key: "smarttools", label: "Smart Lab" },
    { key: "games", label: "Play Zone" }
  ];
  function renderAllToolsFavourites(hideForSearch = false) {
    const block = document.getElementById("allToolsFavBlock");
    const row = document.getElementById("allToolsFavRow");
    if (!block || !row) return;
    const favTools = hideForSearch ? [] : getFavourites().map(findToolByKey).filter(Boolean).slice(0, 12);
    block.classList.toggle("hidden", favTools.length === 0);
    row.innerHTML = favTools.length
      ? renderToolGrid(favTools, {
          variant: "carousel",
          originSection: "allToolsHub",
          innerOnly: true
        })
      : "";
    if (favTools.length) bindToolCards(row);
  }
  function renderAllToolsRecent(hideForSearch = false) {
    const block = document.getElementById("allToolsRecentBlock");
    const row = document.getElementById("allToolsRecentRow");
    if (!block || !row) return;
    const recTools = hideForSearch ? [] : loadJson(RECENT_TOOLS_KEY, []).map(findToolByKey).filter(Boolean).slice(0, 10);
    block.classList.toggle("hidden", recTools.length === 0);
    row.innerHTML = recTools.length
      ? renderToolGrid(recTools, {
          variant: "carousel",
          originSection: "allToolsHub",
          innerOnly: true
        })
      : "";
    if (recTools.length) bindToolCards(row);
  }
  function syncAllToolsActiveChip(activeKey = "all", scrollChipIntoView = false) {
    const strip = document.getElementById("allToolsStickyChips");
    if (!strip) return;
    let matchedBtn = null;
    strip.querySelectorAll(".alltools-cat-btn").forEach((btn) => {
      const act = btn.getAttribute("data-cat") === activeKey;
      btn.setAttribute("aria-pressed", act ? "true" : "false");
      btn.classList.toggle("is-active", act);
      if (act) matchedBtn = btn;
    });
    if (scrollChipIntoView && matchedBtn && typeof matchedBtn.scrollIntoView === "function") {
      try {
        matchedBtn.scrollIntoView({ behavior: "smooth", inline: "nearest", block: "nearest" });
      } catch (e) {}
    }
  }
  function renderAllToolsSkeleton() {
    const grid = document.getElementById("allToolsHubGrid");
    if (!grid) return;
    const mode = getCatViewMode();
    const wrapperClass = mode === "list" ? "pastel-cat-list" : "pastel-cat-grid";
    let cards = "";
    for (let i = 0; i < 6; i++) {
      if (mode === "list") {
        cards += `
          <div class="pastel-cat-skeleton-card" aria-hidden="true">
            <div class="pastel-skel-bar w-11 h-11 rounded-2xl shrink-0"></div>
            <div class="flex-1 space-y-2">
              <div class="pastel-skel-bar h-3.5 w-2/5"></div>
              <div class="pastel-skel-bar h-3 w-4/5"></div>
            </div>
          </div>`;
      } else {
        cards += `
          <div class="pastel-cat-skeleton-card" aria-hidden="true">
            <div class="flex items-center justify-between">
              <div class="pastel-skel-bar w-11 h-11 rounded-2xl"></div>
              <div class="pastel-skel-bar w-6 h-6 rounded-full"></div>
            </div>
            <div class="space-y-2 mt-4">
              <div class="pastel-skel-bar h-3.5 w-3/4"></div>
              <div class="pastel-skel-bar h-2.5 w-full"></div>
            </div>
            <div class="pastel-skel-bar h-4 w-16 mt-3"></div>
          </div>`;
      }
    }
    grid.innerHTML = `<div class="${wrapperClass}">${cards}</div>`;
  }
  function openAllToolsWithSkeleton() {
    clearTimeout(allToolsSkeletonTimer);
    renderAllToolsFavourites(false);
    renderAllToolsRecent(false);
    const countBadge = document.getElementById("allToolsCountBadge");
    if (countBadge) countBadge.textContent = `${TOOL_CATALOG.filter((t) => !t.hubChild).length} tools`;
    const searchInput = document.getElementById("allToolsSearchInput");
    const hasSearch = Boolean(searchInput && searchInput.value.trim());
    if (hasSearch || isMotionSimplified()) {
      renderAllToolsGrid(currentAllToolsCat);
      return;
    }
    renderAllToolsSkeleton();
    allToolsSkeletonTimer = setTimeout(() => {
      renderAllToolsGrid(currentAllToolsCat);
    }, 110);
  }
  function syncAllToolsScrollSpy() {
    if (activeToolId !== "allToolsHub") return;
    if (Date.now() < allToolsScrollLockUntil) return;
    const searchInput = document.getElementById("allToolsSearchInput");
    if (searchInput && searchInput.value.trim()) return;
    const sections = Array.from(document.querySelectorAll("#allToolsHubGrid .oneora-alltools-section"));
    if (!sections.length) return;
    const threshold = window.innerWidth >= 1024 ? 120 : 168;
    let activeKey = "all";
    for (let i = 0; i < sections.length; i++) {
      const rect = sections[i].getBoundingClientRect();
      if (rect.top <= threshold) {
        activeKey = sections[i].getAttribute("data-alltools-section") || activeKey;
      } else {
        break;
      }
    }
    syncAllToolsActiveChip(activeKey, true);
  }
  function renderAllToolsGrid(filterCat = currentAllToolsCat) {
    var _a;
    clearTimeout(allToolsSkeletonTimer);
    currentAllToolsCat = normalizePastelCat(filterCat);
    syncCatViewToggleUi();
    const countBadge = document.getElementById("allToolsCountBadge");
    if (countBadge) countBadge.textContent = `${TOOL_CATALOG.filter((t) => !t.hubChild).length} tools`;
    const grid = document.getElementById("allToolsHubGrid");
    const searchInput = document.getElementById("allToolsSearchInput");
    const searchVal = (((_a = searchInput) == null ? void 0 : _a.value) || "").trim().toLowerCase();
    const clearBtn = document.getElementById("allToolsSearchClearBtn");
    if (clearBtn) {
      clearBtn.classList.toggle("hidden", !searchVal);
      clearBtn.classList.toggle("inline-flex", Boolean(searchVal));
    }
    renderAllToolsFavourites(Boolean(searchVal));
    renderAllToolsRecent(Boolean(searchVal));
    if (!grid) return;
    syncAllToolsActiveChip(currentAllToolsCat, false);
    const catCfg = PASTEL_CATEGORIES[currentAllToolsCat];
    const filtered = TOOL_CATALOG.filter((t) => {
      if (!searchVal && t.hubChild) return false;
      const catOk = currentAllToolsCat === "all" || (catCfg ? catCfg.match(t) : t.cat === currentAllToolsCat);
      const qOk = !searchVal || `${t.name} ${t.desc} ${t.keywords}`.toLowerCase().includes(searchVal);
      return catOk && qOk;
    });
    if (!filtered.length) {
      grid.innerHTML = `
        <div class="oneora-empty-state py-10 px-4 flex flex-col items-center gap-2.5 text-center">
          <div class="w-12 h-12 rounded-2xl bg-[#EFEAFF] dark:bg-[#2A2044] text-[#5B3FD0] dark:text-[#CBBBFF] flex items-center justify-center mb-0.5">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          </div>
          <p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">No tool found - try 'merge' or 'emi'</p>
          <p class="text-xs text-[#5C506B] dark:text-[#C5B9DA]">Tap a quick suggestion below or clear your search filter.</p>
          <div class="flex flex-wrap items-center justify-center gap-2 mt-1">
            <button type="button" data-alltools-suggest="merge" class="px-3.5 py-2 rounded-full bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] text-xs font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF] min-h-[38px] hover:border-[#5B3FD0] transition">merge</button>
            <button type="button" data-alltools-suggest="emi" class="px-3.5 py-2 rounded-full bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] text-xs font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF] min-h-[38px] hover:border-[#5B3FD0] transition">emi</button>
            <button type="button" data-alltools-suggest="compress" class="px-3.5 py-2 rounded-full bg-white dark:bg-[#221C2E] border border-[var(--oneora-border)] text-xs font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF] min-h-[38px] hover:border-[#5B3FD0] transition">compress</button>
            <button type="button" data-alltools-reset="1" class="px-4 py-2 rounded-full bg-[#5B3FD0] text-white text-xs font-extrabold min-h-[38px] transition">Clear search</button>
          </div>
        </div>`;
      grid.querySelectorAll("[data-alltools-suggest]").forEach((b) => {
        b.addEventListener("click", () => {
          oneoraHaptic("select");
          if (searchInput) searchInput.value = b.getAttribute("data-alltools-suggest") || "";
          renderAllToolsGrid("all");
        });
      });
      const resetAllBtn = grid.querySelector("[data-alltools-reset]");
      if (resetAllBtn) {
        resetAllBtn.addEventListener("click", () => {
          oneoraHaptic("select");
          if (searchInput) searchInput.value = "";
          renderAllToolsGrid("all");
        });
      }
      return;
    }
    const viewMode = getCatViewMode();
    if (currentAllToolsCat === "all" && !searchVal) {
      grid.innerHTML = ALL_TOOLS_PASTEL_GROUPS.map((grp) => {
        const cfg = PASTEL_CATEGORIES[grp.key];
        const items = TOOL_CATALOG.filter((t) => cfg && !t.hubChild && cfg.match(t));
        if (!items.length) return "";
        return `
          <div id="allToolsSec_${grp.key}" class="oneora-alltools-section space-y-3" data-pastel-cat="${grp.key}" data-alltools-section="${grp.key}">
            <div class="flex items-center justify-between gap-2 px-1">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="oneora-cat-accent-bar" aria-hidden="true"></span>
                <h3 class="text-base font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">${escHtml(grp.label)}</h3>
                <span class="text-[11px] font-extrabold tabular-nums px-2 py-0.5 rounded-lg bg-white/85 dark:bg-[#221C2E] text-[#5C506B] dark:text-[#C5B9DA] border border-[var(--oneora-border)]">${items.length}</span>
              </div>
              <button type="button" data-open-pastel-cat-inline="${grp.key}" class="text-xs font-extrabold text-[#5B3FD0] dark:text-[#CBBBFF] min-h-[44px] px-2 flex items-center whitespace-nowrap hover:underline">See all →</button>
            </div>
            ${renderToolGrid(items, { catKey: grp.key, mode: viewMode, originSection: "allToolsHub" })}
          </div>
        `;
      }).join("");
    } else {
      const explicitCat = currentAllToolsCat === "all" ? "" : currentAllToolsCat;
      grid.innerHTML = renderToolGrid(filtered, {
        catKey: explicitCat,
        mode: viewMode,
        originSection: "allToolsHub"
      });
    }
    bindToolCards(grid);
    grid.querySelectorAll("[data-open-pastel-cat-inline]").forEach((b) => {
      b.addEventListener("click", () => {
        oneoraHaptic("medium");
        openPastelCategory(b.getAttribute("data-open-pastel-cat-inline"), { sourceEl: b.closest("[data-pastel-cat]") || b });
      });
    });
  }
  global.openAllToolsCategory = (cat) => {
    const resolved = normalizePastelCat(cat);
    if (resolved !== "all" && PASTEL_CATEGORIES[resolved]) {
      openPastelCategory(resolved);
      return;
    }
    currentAllToolsCat = "all";
    openSection("allToolsHub");
    renderAllToolsGrid("all");
  };
  function bindRecentSwipeRows(container) {
    if (!container) return;
    const rows = Array.from(container.querySelectorAll(".pastel-swipe-row"));
    function closeAllExcept(exceptRow) {
      rows.forEach((r) => {
        if (r !== exceptRow) {
          r.classList.remove("is-open", "is-dragging");
          const c = r.querySelector(".pastel-swipe-card");
          if (c) c.style.transform = "";
        }
      });
    }
    rows.forEach((row) => {
      const card = row.querySelector(".pastel-swipe-card");
      const toggleBtn = row.querySelector("[data-swipe-toggle]");
      if (!card) return;
      if (toggleBtn) {
        toggleBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          oneoraHaptic(8);
          const willOpen = !row.classList.contains("is-open");
          closeAllExcept(row);
          row.classList.toggle("is-open", willOpen);
          card.style.transform = "";
        });
      }
      let startX = 0;
      let startY = 0;
      let currentOffset = 0;
      let dragging = false;
      let lockedAxis = null;
      card.addEventListener("pointerdown", (e) => {
        if (e.target.closest("button")) return;
        startX = e.clientX;
        startY = e.clientY;
        currentOffset = row.classList.contains("is-open") ? -196 : 0;
        dragging = true;
        lockedAxis = null;
      });
      card.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (!lockedAxis) {
          if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
          lockedAxis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
          if (lockedAxis === "y") {
            dragging = false;
            return;
          }
          closeAllExcept(row);
          row.classList.add("is-dragging");
        }
        const nextX = Math.max(-210, Math.min(0, currentOffset + dx));
        card.style.transform = `translateX(${nextX}px)`;
      });
      function endDrag(e) {
        if (!dragging) return;
        dragging = false;
        row.classList.remove("is-dragging");
        if (lockedAxis !== "x") return;
        const dx = e.clientX - startX;
        const finalX = currentOffset + dx;
        card.style.transform = "";
        if (finalX < -64) {
          row.classList.add("is-open");
          oneoraHaptic(8);
        } else {
          row.classList.remove("is-open");
        }
      }
      card.addEventListener("pointerup", endDrag);
      card.addEventListener("pointercancel", endDrag);
    });
    container.querySelectorAll("[data-recent-action]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const action = btn.getAttribute("data-recent-action");
        const idx = Number(btn.getAttribute("data-recent-idx"));
        const docs = loadJson(RECENT_DOCS_KEY, []);
        const item = docs[idx];
        if (!item) return;
        oneoraHaptic(10);
        if (action === "open") {
          const target = item.toolId && document.getElementById(item.toolId) ? item.toolId : "documentCenter";
          openSection(target);
        } else if (action === "share") {
          const summary = `${item.name} (${global.utils.formatBytes(item.size)}) — processed offline with ONEORA`;
          if (navigator.share) {
            try {
              await navigator.share({ title: item.name, text: summary });
              return;
            } catch (_) {
            }
          }
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              await navigator.clipboard.writeText(summary);
              global.utils.showToast("Details Copied", "Document summary copied to clipboard.", "success");
              return;
            }
          } catch (_) {
          }
          global.utils.showToast("Ready in Vault", "Open Vault to share the saved document file directly.", "info");
        } else if (action === "delete") {
          docs.splice(idx, 1);
          saveJson(RECENT_DOCS_KEY, docs);
          renderRecentActivityTab();
          global.utils.showToast("Removed from Recent", `"${item.name}" cleared from recent history.`, "info");
        }
      });
    });
  }
  function renderRecentActivityTab() {
    const toolsWrap = document.getElementById("recentTabToolsList");
    const docsWrap = document.getElementById("recentTabDocsList");
    if (toolsWrap) {
      const rec = loadJson(RECENT_TOOLS_KEY, []).map(findToolByKey).filter(Boolean);
      const mode = getCatViewMode();
      toolsWrap.className = rec.length ? (mode === "list" ? "pastel-cat-list" : "pastel-cat-grid") : "";
      toolsWrap.innerHTML = rec.length
        ? renderToolGrid(rec, { mode, originSection: "recentActivityTab", innerOnly: true })
        : `<div class="col-span-full pastel-empty-state">
            <span class="pastel-white-tile !w-12 !h-12 !rounded-[18px] !text-[#5B3FD0] dark:!text-[#CBBBFF]">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            </span>
            <p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">No recent tools yet</p>
            <p class="text-xs font-medium text-[#5C506B] dark:text-[#C5B9DA]">Open any PDF, Image, or India tool and it will appear here.</p>
          </div>`;
      bindToolCards(toolsWrap);
    }
    if (docsWrap) {
      const docs = loadJson(RECENT_DOCS_KEY, []);
      docsWrap.innerHTML = docs.length ? docs.map((d, idx) => {
        const safeName = escHtml(d.name || "Document");
        const toolObj = findToolByKey(d.toolId);
        const cat = toolObj ? normalizePastelCat(toolObj.cat) : "pdf";
        return `
              <div class="pastel-swipe-row pastel-stagger" style="--stagger-i:${Math.min(idx, 10)}" data-pastel-cat="${cat}">
                <div class="pastel-swipe-actions" aria-label="Document actions">
                  <button type="button" data-recent-action="open" data-recent-idx="${idx}" class="pastel-swipe-btn is-open" aria-label="Open tool for ${safeName}">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                    <span>Open</span>
                  </button>
                  <button type="button" data-recent-action="share" data-recent-idx="${idx}" class="pastel-swipe-btn is-share" aria-label="Share ${safeName}">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                    <span>Share</span>
                  </button>
                  <button type="button" data-recent-action="delete" data-recent-idx="${idx}" class="pastel-swipe-btn is-delete" aria-label="Remove ${safeName}">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
                    <span>Remove</span>
                  </button>
                </div>
                <div class="pastel-swipe-card">
                  <div class="flex items-center gap-3 min-w-0 flex-1">
                    <span class="pastel-white-tile !w-11 !h-11 !rounded-[16px] shrink-0" style="background:var(--cat-bg, #E4D9FF);color:var(--cat-accent, #5B3FD0);">
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                    </span>
                    <div class="min-w-0 flex-1">
                      <div class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">${safeName}</div>
                      <div class="text-xs font-semibold text-[#5C506B] dark:text-[#C5B9DA] tabular-nums mt-0.5">${global.utils.formatBytes(d.size)} · ${new Date(d.createdAt).toLocaleString("en-IN")}</div>
                    </div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <button type="button" data-open-tool="${d.toolId || "homeDashboard"}" class="px-3.5 py-2 rounded-full bg-[#E4D9FF] dark:bg-[#2D2347] text-[#3E26A0] dark:text-[#D7C9FF] text-xs font-extrabold whitespace-nowrap min-h-[44px]">Open</button>
                    <button type="button" data-swipe-toggle="1" aria-label="Show swipe actions for ${safeName}" title="Swipe actions" class="w-11 h-11 rounded-full bg-[var(--oneora-bg)] border border-[var(--oneora-border)] text-[#5C506B] dark:text-[#C5B9DA] inline-flex items-center justify-center shrink-0">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/><circle cx="5" cy="12" r="1.3"/></svg>
                    </button>
                  </div>
                </div>
              </div>`;
      }).join("") : `<div class="pastel-empty-state">
            <span class="pastel-white-tile !w-12 !h-12 !rounded-[18px] !text-[#5B3FD0] dark:!text-[#CBBBFF]">
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            </span>
            <p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">No processed documents yet</p>
            <p class="text-xs font-medium text-[#5C506B] dark:text-[#C5B9DA]">Scan, merge, or compress a file and swipe left here for quick actions.</p>
          </div>`;
      bindToolCards(docsWrap);
      bindRecentSwipeRows(docsWrap);
    }
  }
  const VAULT_DB_NAME = "OneoraVaultDB_v2";
  const VAULT_STORE = "documents";
  const VAULT_FOLDERS_KEY = "oneora_vault_folders_v2";
  const VAULT_PIN_HASH_KEY = "oneora_vault_pin_hash_v2";
  let vaultUnlocked = false;
  let vaultBioAutoPrompted = false;
  let activeVaultKey = null;
  let activeVaultFolder = "All";
  let activeVaultTag = "All";
  const VAULT_EXPIRY_KEY = "oneoraDocExpiries_v1";
  function parseTagString(raw) {
    return Array.from(
      new Set(
        String(raw || "").split(",").map((t) => t.replace(/^#/, "").trim()).filter(Boolean).map((t) => t.slice(0, 24))
      )
    ).slice(0, 8);
  }
  function loadVaultExpiries() {
    try {
      const arr = JSON.parse(localStorage.getItem(VAULT_EXPIRY_KEY) || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }
  function saveVaultExpiries(arr) {
    try {
      localStorage.setItem(VAULT_EXPIRY_KEY, JSON.stringify(arr));
    } catch (e) {
    }
    document.dispatchEvent(new CustomEvent("oneora:plannerchange"));
  }
  function renderVaultExpiries() {
    const listEl = document.getElementById("vaultExpiryList");
    const badgeEl = document.getElementById("vaultExpiryCountBadge");
    if (!listEl) return;
    const list = loadVaultExpiries().sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
    if (badgeEl) {
      const urgentCount = list.filter((it) => {
        const days = Math.ceil(((/* @__PURE__ */ new Date(`${it.date}T00:00:00`)).getTime() - Date.now()) / 864e5);
        return days <= 30;
      }).length;
      badgeEl.textContent = urgentCount > 0 ? `${urgentCount} due soon · ${list.length} total` : `${list.length} tracked`;
    }
    if (!list.length) {
      listEl.innerHTML = `
        <div class="pastel-empty-state !py-6">
          <div class="w-12 h-12 rounded-2xl bg-[#FFF1A8] dark:bg-[#3A3219] text-[#6B5000] dark:text-[#FDE68A] flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          </div>
          <p class="text-xs font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">No expiry reminders yet</p>
          <p class="text-[11px] text-[#5C506B] dark:text-[#C5B9DA] max-w-xs">Tap <strong>+ Add reminder</strong> to track Passport, Driving Licence, Insurance, PAN/KYC, or Warranty dates.</p>
        </div>`;
      return;
    }
    listEl.innerHTML = list.map((it) => {
      const days = Math.ceil(((/* @__PURE__ */ new Date(`${it.date}T00:00:00`)).getTime() - Date.now()) / 864e5);
      let badgeCls = "bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0]";
      let statusLabel = `${days}d left`;
      if (days < 0) {
        badgeCls = "bg-[#FFD6D6] dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF]";
        statusLabel = `Expired ${Math.abs(days)}d ago`;
      } else if (days <= 30) {
        badgeCls = "bg-[#FFF1A8] dark:bg-[#3A3219] text-[#6B5000] dark:text-[#FDE68A]";
        statusLabel = days === 0 ? "Expires today" : `Due in ${days}d`;
      }
      return `
        <div class="pastel-inset-tile p-3.5 flex flex-wrap items-center justify-between gap-2.5">
          <div class="min-w-0 flex-1">
            <p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">${escHtml(it.title || it.doc || "Document")}</p>
            <p class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA] tabular-nums mt-0.5">
              Expires ${escHtml(it.date || "")}${it.note ? ` · ${escHtml(it.note)}` : ""}
            </p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span class="px-3 py-1 rounded-full text-[11px] font-extrabold tabular-nums ${badgeCls}">${escHtml(statusLabel)}</span>
            <button type="button" data-vault-exp-del="${escHtml(it.id)}" aria-label="Delete expiry reminder" class="w-11 h-11 rounded-full bg-[#FFD6D6]/70 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold flex items-center justify-center transition">✕</button>
          </div>
        </div>`;
    }).join("");
    listEl.querySelectorAll("[data-vault-exp-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        var _a, _b;
        const id = btn.getAttribute("data-vault-exp-del");
        const next = loadVaultExpiries().filter((x) => String(x.id) !== String(id));
        saveVaultExpiries(next);
        renderVaultExpiries();
        if (global.oneoraHaptic) global.oneoraHaptic(8);
        (_b = (_a = global.utils) == null ? void 0 : _a.showToast) == null ? void 0 : _b.call(_a, "Removed", "Expiry reminder deleted.", "info");
      });
    });
  }
  async function openVaultDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(VAULT_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(VAULT_STORE)) {
          db.createObjectStore(VAULT_STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function vaultGetAll() {
    const db = await openVaultDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(VAULT_STORE, "readonly");
      const req = tx.objectStore(VAULT_STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }
  async function vaultPut(record) {
    const db = await openVaultDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(VAULT_STORE, "readwrite");
      tx.objectStore(VAULT_STORE).put(record);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }
  async function vaultDelete(id) {
    const db = await openVaultDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(VAULT_STORE, "readwrite");
      tx.objectStore(VAULT_STORE).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }
  async function sha256Hex(str) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  async function deriveAesKey(pin) {
    const baseKey = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", salt: new TextEncoder().encode("oneora-vault-salt-v2"), iterations: 6e4, hash: "SHA-256" },
      baseKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }
  async function encryptBuffer(arrayBuf, key) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const enc = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, arrayBuf);
    return { encrypted: true, iv: Array.from(iv), data: enc };
  }
  async function decryptRecordToBlob(rec) {
    if (rec.encrypted && rec.iv && activeVaultKey) {
      const iv = new Uint8Array(rec.iv);
      const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, activeVaultKey, rec.data);
      return new Blob([plain], { type: rec.mimeType || "application/octet-stream" });
    }
    return new Blob([rec.data], { type: rec.mimeType || "application/octet-stream" });
  }
  function hasVaultPin() {
    try {
      return Boolean(localStorage.getItem(VAULT_PIN_HASH_KEY));
    } catch (e) {
      return false;
    }
  }
  let activeVaultSubTab = "files";
  let activeMetaVaultRec = null;
  function applyVaultSubTabUi() {
    const filesBtn = document.getElementById("vaultSubTabFilesBtn");
    const pwdsBtn = document.getElementById("vaultSubTabPasswordsBtn");
    const filesPane = document.getElementById("vaultFilesPane");
    const pwdsPane = document.getElementById("vaultPasswordsPane");
    const pwdsHost = document.getElementById("vaultPasswordVaultHost");
    const isPwds = activeVaultSubTab === "passwords";
    if (filesBtn) filesBtn.classList.toggle("is-active", !isPwds);
    if (pwdsBtn) pwdsBtn.classList.toggle("is-active", isPwds);
    if (filesPane) filesPane.classList.toggle("hidden", isPwds);
    if (pwdsPane) pwdsPane.classList.toggle("hidden", !isPwds);
    if (isPwds && pwdsHost && global.OneoraCompanion && typeof global.OneoraCompanion.renderPasswordVaultInto === "function") {
      global.OneoraCompanion.renderPasswordVaultInto(pwdsHost);
    }
  }
  global.openVaultPasswordTab = function() {
    activeVaultSubTab = "passwords";
    openSection("documentCenter", { sub: "passwords" });
  };
  async function openVaultPdfMetadataEditor(rec) {
    var _a, _b, _c, _d, _e, _f, _g;
    const modal = document.getElementById("vaultPdfMetaModal");
    const fileLabel = document.getElementById("vaultMetaFileName");
    const infoBadge = document.getElementById("vaultMetaInfoBadge");
    const titleInp = document.getElementById("vaultMetaTitle");
    const authorInp = document.getElementById("vaultMetaAuthor");
    const subjectInp = document.getElementById("vaultMetaSubject");
    const keywordsInp = document.getElementById("vaultMetaKeywords");
    const dateInp = document.getElementById("vaultMetaCreationDate");
    if (!modal || !window.PDFLib) return;
    try {
      (_b = (_a = global.utils) == null ? void 0 : _a.showLoader) == null ? void 0 : _b.call(_a, "Reading PDF Properties...", "text-[#5B3FD0]");
      const blob = await decryptRecordToBlob(rec);
      const ab = await blob.arrayBuffer();
      const doc = await window.PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });
      activeMetaVaultRec = rec;
      if (fileLabel) fileLabel.textContent = rec.name || "Document.pdf";
      const pages = doc.getPageCount();
      const creator = doc.getCreator() || doc.getProducer() || "Standard PDF";
      if (infoBadge) {
        infoBadge.textContent = `${pages} page(s) · ${global.utils.formatBytes(ab.byteLength)} · ${creator}`;
      }
      if (titleInp) titleInp.value = doc.getTitle() || "";
      if (authorInp) authorInp.value = doc.getAuthor() || "";
      if (subjectInp) subjectInp.value = doc.getSubject() || "";
      const rawKw = doc.getKeywords();
      if (keywordsInp) {
        keywordsInp.value = Array.isArray(rawKw) ? rawKw.join(", ") : rawKw || "";
      }
      const cd = doc.getCreationDate();
      if (dateInp) {
        dateInp.value = cd && ((_c = global.utils) == null ? void 0 : _c.toLocalDateTimeInputValue) ? global.utils.toLocalDateTimeInputValue(cd) : "";
      }
      modal.classList.remove("hidden");
      modal.classList.add("flex");
      if (global.OneoraNav) {
        global.OneoraNav.push("modal:vaultPdfMetaModal", () => {
          modal.classList.add("hidden");
          modal.classList.remove("flex");
          activeMetaVaultRec = null;
        }, { kind: "modal", elementId: "vaultPdfMetaModal" });
      }
      if (global.oneoraHaptic) global.oneoraHaptic(8);
    } catch (err) {
      console.error("Vault PDF metadata inspect failed:", err);
      (_e = (_d = global.utils) == null ? void 0 : _d.showToast) == null ? void 0 : _e.call(_d, "Unable to Inspect PDF", "Unlock Vault or verify this PDF is not corrupted/password-locked.", "error");
    } finally {
      (_g = (_f = global.utils) == null ? void 0 : _f.hideLoader) == null ? void 0 : _g.call(_f);
    }
  }
  async function saveVaultPdfMetadata(alsoDownload = false) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m;
    if (!activeMetaVaultRec || !window.PDFLib) return;
    const modal = document.getElementById("vaultPdfMetaModal");
    const titleVal = (((_a = document.getElementById("vaultMetaTitle")) == null ? void 0 : _a.value) || "").trim();
    const authorVal = (((_b = document.getElementById("vaultMetaAuthor")) == null ? void 0 : _b.value) || "").trim();
    const subjectVal = (((_c = document.getElementById("vaultMetaSubject")) == null ? void 0 : _c.value) || "").trim();
    const kwRaw = ((_d = document.getElementById("vaultMetaKeywords")) == null ? void 0 : _d.value) || "";
    const dateVal = ((_e = document.getElementById("vaultMetaCreationDate")) == null ? void 0 : _e.value) || "";
    try {
      (_g = (_f = global.utils) == null ? void 0 : _f.showLoader) == null ? void 0 : _g.call(_f, "Updating PDF Metadata...", "text-[#5B3FD0]");
      const blob = await decryptRecordToBlob(activeMetaVaultRec);
      const ab = await blob.arrayBuffer();
      const doc = await window.PDFLib.PDFDocument.load(ab, { ignoreEncryption: true });
      doc.setTitle(titleVal);
      doc.setAuthor(authorVal);
      doc.setSubject(subjectVal);
      const kwList = kwRaw.split(",").map((s) => s.trim()).filter(Boolean);
      doc.setKeywords(kwList);
      if (dateVal) {
        const parsed = new Date(dateVal);
        if (!isNaN(parsed.getTime())) doc.setCreationDate(parsed);
      }
      doc.setModificationDate(/* @__PURE__ */ new Date());
      const outBytes = await doc.save();
      const outBuf = outBytes.buffer.slice(outBytes.byteOffset, outBytes.byteOffset + outBytes.byteLength);
      let payload = { encrypted: false, iv: null, data: outBuf };
      if (activeVaultKey) {
        payload = await encryptBuffer(outBuf, activeVaultKey);
      }
      const updatedRec = __spreadValues(__spreadProps(__spreadValues({}, activeMetaVaultRec), {
        size: outBytes.byteLength,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      }), payload);
      await vaultPut(updatedRec);
      activeMetaVaultRec = null;
      if (modal) {
        modal.classList.add("hidden");
        modal.classList.remove("flex");
      }
      await refreshVaultView();
      if (global.oneoraHaptic) global.oneoraHaptic(12);
      if (alsoDownload) {
        const dlBlob = new Blob([outBytes], { type: "application/pdf" });
        global.utils.downloadBlob(dlBlob, updatedRec.name || "Updated_Metadata.pdf");
      } else {
        document.dispatchEvent(new CustomEvent("oneora:taskcompleted", {
          detail: { filename: updatedRec.name || "Document.pdf", toolId: "documentCenter" }
        }));
      }
      (_i = (_h = global.utils) == null ? void 0 : _h.showToast) == null ? void 0 : _i.call(_h, "PDF Metadata Updated", `Saved properties directly inside "${updatedRec.name}".`, "success");
    } catch (err) {
      console.error("Vault PDF metadata save failed:", err);
      (_k = (_j = global.utils) == null ? void 0 : _j.showToast) == null ? void 0 : _k.call(_j, "Metadata Save Failed", "Could not write updated metadata to this PDF.", "error");
    } finally {
      (_m = (_l = global.utils) == null ? void 0 : _l.hideLoader) == null ? void 0 : _m.call(_l);
    }
  }
  async function refreshVaultView() {
    var _a, _b;
    const lockGate = document.getElementById("vaultLockGate");
    const contentWrap = document.getElementById("vaultMainContent");
    const bioBtn = document.getElementById("vaultBiometricUnlockBtn");
    const pinStatus = document.getElementById("vaultPinStatusBadge");
    const lockNowBtn = document.getElementById("vaultLockNowBtn");
    if (!lockGate || !contentWrap) return;
    const pinEnabled = hasVaultPin();
    if (pinStatus) {
      pinStatus.textContent = pinEnabled ? "App Lock On · PIN & Fingerprint" : "On-Device Vault · Unlocked";
    }
    if (lockNowBtn) {
      lockNowBtn.classList.toggle("hidden", !pinEnabled || !vaultUnlocked);
    }
    if (pinEnabled && !vaultUnlocked) {
      lockGate.classList.remove("hidden");
      contentWrap.classList.add("hidden");
      const canAndroidBio = Boolean(global.AndroidBridge && global.AndroidBridge.isBiometricAvailable && global.AndroidBridge.isBiometricAvailable());
      if (bioBtn) {
        bioBtn.classList.toggle("hidden", !canAndroidBio);
        if (!canAndroidBio && global.PublicKeyCredential && typeof global.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === "function") {
          global.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then((ok) => {
            if (ok) bioBtn.classList.remove("hidden");
          }).catch(() => {
          });
        }
      }
      if (canAndroidBio && !vaultBioAutoPrompted && activeToolId === "documentCenter") {
        vaultBioAutoPrompted = true;
        setTimeout(() => {
          try {
            if (!vaultUnlocked && global.AndroidBridge && global.AndroidBridge.authenticateBiometric) {
              global.AndroidBridge.authenticateBiometric("Unlock ONEORA Vault", "Use fingerprint or device screen lock");
            }
          } catch (e) {
          }
        }, 120);
      } else if (activeToolId === "documentCenter") {
        setTimeout(() => {
          var _a2;
          (_a2 = document.getElementById("vaultUnlockPinInput")) == null ? void 0 : _a2.focus();
        }, 100);
      }
      return;
    }
    lockGate.classList.add("hidden");
    contentWrap.classList.remove("hidden");
    applyVaultSubTabUi();
    renderVaultExpiries();
    const folders = loadJson(VAULT_FOLDERS_KEY, ["Personal", "ID Cards", "Bills & Receipts", "Study & Office"]);
    const targetFolderSel = document.getElementById("vaultUploadFolderSelect");
    if (targetFolderSel) {
      const currentVal = targetFolderSel.value;
      targetFolderSel.innerHTML = `<option value="" disabled>Select folder...</option>` + folders.map((f) => `<option value="${escHtml(f)}">${escHtml(f)}</option>`).join("");
      targetFolderSel.value = folders.includes(currentVal) ? currentVal : folders[0] || "Personal";
    }
    const docs = await vaultGetAll();
    const totalVaultBytes = docs.reduce((s, d) => s + (d.size || 0), 0);
    const storageLabel = document.getElementById("vaultStorageSummary");
    if (storageLabel) {
      storageLabel.textContent = `${docs.length} file(s) · ${global.utils.formatBytes(totalVaultBytes)} stored locally`;
    }
    const filterCard = document.getElementById("vaultFilterCard");
    const foldersRow = document.getElementById("vaultFoldersRow");
    const tagsRow = document.getElementById("vaultTagsRow");
    const searchSortRow = document.getElementById("vaultSearchSortRow");
    if (filterCard) filterCard.classList.toggle("hidden", docs.length === 0);
    const folderBar = document.getElementById("vaultFoldersBar");
    const showFolders = docs.length > 0 && folders.length > 0;
    if (foldersRow) foldersRow.classList.toggle("hidden", !showFolders);
    if (folderBar && showFolders) {
      const allFolders = ["All", "Favourites", ...folders];
      folderBar.innerHTML = allFolders.map(
        (f) => `<button type="button" data-folder="${escHtml(f)}" class="vault-folder-btn pastel-pill-tab ${activeVaultFolder === f ? "is-active" : ""}">${escHtml(f)}</button>`
      ).join("");
      folderBar.querySelectorAll(".vault-folder-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeVaultFolder = btn.getAttribute("data-folder");
          if (global.oneoraHaptic) global.oneoraHaptic(8);
          refreshVaultView();
        });
      });
    }
    const tagsBar = document.getElementById("vaultTagsBar");
    const discoveredTags = /* @__PURE__ */ new Set();
    docs.forEach((d) => {
      if (Array.isArray(d.tags)) d.tags.forEach((t) => t && discoveredTags.add(t));
    });
    const showTags = docs.length > 0 && discoveredTags.size > 0;
    if (tagsRow) tagsRow.classList.toggle("hidden", !showTags);
    if (searchSortRow) {
      searchSortRow.classList.toggle("border-t", showFolders || showTags);
      searchSortRow.classList.toggle("pt-2", showFolders || showTags);
    }
    if (tagsBar) {
      if (!showTags) {
        activeVaultTag = "All";
        tagsBar.innerHTML = "";
      } else {
        const allTags = ["All", ...Array.from(discoveredTags)];
        if (!allTags.includes(activeVaultTag)) activeVaultTag = "All";
        tagsBar.innerHTML = allTags.map(
          (t) => `<button type="button" data-vault-tag="${escHtml(t)}" class="px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap min-h-[44px] transition ${activeVaultTag === t ? "bg-[#5B3FD0] text-white shadow-sm" : "bg-[#FFF7EE] dark:bg-[#17131F] text-[#5C506B] dark:text-[#C5B9DA] border border-[#2B2236]/10 dark:border-[#F5EEFF]/12"}">${t === "All" ? "All Tags" : "#" + escHtml(t)}</button>`
        ).join("");
        tagsBar.querySelectorAll("[data-vault-tag]").forEach((btn) => {
          btn.addEventListener("click", () => {
            activeVaultTag = btn.getAttribute("data-vault-tag") || "All";
            if (global.oneoraHaptic) global.oneoraHaptic(6);
            refreshVaultView();
          });
        });
      }
    }
    const q = (((_a = document.getElementById("vaultSearchInput")) == null ? void 0 : _a.value) || "").trim().toLowerCase().replace(/^#/, "");
    const sortBy = ((_b = document.getElementById("vaultSortSelect")) == null ? void 0 : _b.value) || "date_desc";
    let list = docs.filter((d) => {
      const tags = Array.isArray(d.tags) ? d.tags : [];
      if (activeVaultFolder === "Favourites" && !d.favourite) return false;
      if (activeVaultFolder !== "All" && activeVaultFolder !== "Favourites" && d.folder !== activeVaultFolder) return false;
      if (activeVaultTag !== "All" && !tags.some((t) => t.toLowerCase() === activeVaultTag.toLowerCase())) return false;
      if (q) {
        const hay = `${d.name} ${d.folder || ""} ${tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (sortBy === "name" || sortBy === "name_asc") list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortBy === "size" || sortBy === "size_desc") list.sort((a, b) => (b.size || 0) - (a.size || 0));
    else if (sortBy === "fav") list.sort((a, b) => Number(Boolean(b.favourite)) - Number(Boolean(a.favourite)) || new Date(b.createdAt) - new Date(a.createdAt));
    else list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const listEl = document.getElementById("vaultFilesList");
    if (!listEl) return;
    if (!list.length) {
      listEl.innerHTML = `
        <div class="col-span-full pastel-empty-state">
          <div class="w-16 h-16 rounded-[22px] bg-[#E4D9FF] dark:bg-[#2D2347] text-[#5B3FD0] dark:text-[#CBBBFF] flex items-center justify-center shadow-sm">
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="M9 12h6"/><path d="M12 9v6"/></svg>
          </div>
          <p class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF]">No documents found here</p>
          <p class="text-xs text-[#5C506B] dark:text-[#C5B9DA] max-w-sm">Tap <strong>Import Files</strong> above to keep IDs, bills, PDFs, or certificates privately encrypted on your device.</p>
        </div>`;
      return;
    }
    listEl.innerHTML = list.map((d) => {
      const ext = (String(d.name || "").split(".").pop() || "FILE").toUpperCase().slice(0, 4);
      const isPdf = d.mimeType === "application/pdf" || /\.pdf$/i.test(d.name || "");
      const tags = Array.isArray(d.tags) ? d.tags : [];
      return `
        <div class="pastel-stage3-card p-4 sm:p-5 flex flex-col gap-3.5">
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-start gap-3 min-w-0 flex-1">
              <div class="w-12 h-12 rounded-2xl bg-[#E4D9FF] dark:bg-[#2D2347] text-[#432B9F] dark:text-[#E4D9FF] flex items-center justify-center text-[11px] font-extrabold shrink-0">
                ${escHtml(ext)}
              </div>
              <div class="min-w-0 flex-1">
                <div class="text-sm font-extrabold text-[#2B2236] dark:text-[#F5EEFF] truncate">${escHtml(d.name)}</div>
                <div class="text-[11px] font-semibold text-[#5C506B] dark:text-[#C5B9DA] mt-0.5 tabular-nums">${escHtml(d.folder || "Personal")} · ${global.utils.formatBytes(d.size)}${d.encrypted ? " · AES-256" : ""}</div>
                ${tags.length ? `<div class="flex flex-wrap items-center gap-1.5 mt-2">${tags.map((t) => `<span class="pastel-tag-chip">#${escHtml(t)}</span>`).join("")}</div>` : ""}
              </div>
            </div>
            <button type="button" data-id="${d.id}" aria-label="Toggle favourite" class="vault-fav-btn w-11 h-11 rounded-full flex items-center justify-center text-lg transition ${d.favourite ? "bg-[#FFF1A8] dark:bg-[#3A3219] text-[#A16207] dark:text-[#FDE68A]" : "bg-[#FFF7EE] dark:bg-[#17131F] text-[#9A8FA8] hover:text-[#A16207]"}">★</button>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 pt-3 border-t border-[#2B2236]/8 dark:border-[#F5EEFF]/10">
            <button type="button" data-id="${d.id}" class="vault-preview-btn px-3.5 py-2 rounded-full bg-[#5B3FD0] hover:bg-[#4A30B8] text-white text-xs font-extrabold min-h-[44px] transition">Preview</button>
            ${isPdf ? `<button type="button" data-id="${d.id}" class="vault-meta-btn px-3.5 py-2 rounded-full bg-[#E4D9FF] dark:bg-[#2D2347] text-[#3E26A0] dark:text-[#E4D9FF] text-xs font-extrabold min-h-[44px] transition">Metadata</button>` : ""}
            <button type="button" data-id="${d.id}" class="vault-dl-btn px-3.5 py-2 rounded-full bg-[#FFF7EE] dark:bg-[#17131F] text-[#2B2236] dark:text-[#F5EEFF] border border-[#2B2236]/10 dark:border-[#F5EEFF]/12 text-xs font-bold min-h-[44px]">Save</button>
            <button type="button" data-id="${d.id}" class="vault-share-btn px-3.5 py-2 rounded-full bg-[#CFF3E2] dark:bg-[#1B362E] text-[#115E42] dark:text-[#A7F3D0] text-xs font-extrabold min-h-[44px]">Share</button>
            <button type="button" data-id="${d.id}" class="vault-tag-btn px-3.5 py-2 rounded-full bg-[#E4D9FF]/80 dark:bg-[#2D2347] text-[#3E26A0] dark:text-[#E4D9FF] text-xs font-bold min-h-[44px]">+ Tag</button>
            <button type="button" data-id="${d.id}" class="vault-ren-btn px-3 py-2 rounded-full bg-[#FFF7EE] dark:bg-[#17131F] text-[#5C506B] dark:text-[#C5B9DA] text-xs font-bold min-h-[44px]">Rename</button>
            <button type="button" data-id="${d.id}" class="vault-del-btn ml-auto px-3 py-2 rounded-full bg-[#FFD6D6]/70 dark:bg-[#3D212B] text-[#8E1B3B] dark:text-[#FDA4AF] text-xs font-extrabold min-h-[44px]">Delete</button>
          </div>
        </div>`;
    }).join("");
    const byId = new Map(list.map((d) => [d.id, d]));
    listEl.querySelectorAll(".vault-meta-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rec = byId.get(btn.getAttribute("data-id"));
        if (rec) openVaultPdfMetadataEditor(rec);
      });
    });
    listEl.querySelectorAll(".vault-fav-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const rec = byId.get(btn.getAttribute("data-id"));
        if (!rec) return;
        rec.favourite = !rec.favourite;
        await vaultPut(rec);
        if (global.oneoraHaptic) global.oneoraHaptic(8);
        refreshVaultView();
      });
    });
    listEl.querySelectorAll(".vault-dl-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const rec = byId.get(btn.getAttribute("data-id"));
        if (!rec) return;
        try {
          const blob = await decryptRecordToBlob(rec);
          global.utils.downloadBlob(blob, rec.name);
        } catch (e) {
          global.utils.showToast("Locked File", "Unlock with your Vault PIN first to decrypt this file.", "error");
        }
      });
    });
    listEl.querySelectorAll(".vault-share-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const rec = byId.get(btn.getAttribute("data-id"));
        if (!rec) return;
        try {
          const blob = await decryptRecordToBlob(rec);
          if (typeof global.shareFile === "function") {
            await global.shareFile(blob, rec.name, {
              title: rec.name,
              mimeType: rec.mimeType || "application/octet-stream"
            });
            return;
          }
          global.utils.downloadBlob(blob, rec.name);
        } catch (e) {
          global.utils.showToast("Locked File", "Unlock with your Vault PIN first to share this file.", "error");
        }
      });
    });
    listEl.querySelectorAll(".vault-preview-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const rec = byId.get(btn.getAttribute("data-id"));
        if (!rec) return;
        const modal = document.getElementById("vaultPreviewModal");
        const titleEl = document.getElementById("vaultPreviewTitle");
        const bodyEl = document.getElementById("vaultPreviewBody");
        if (!modal || !bodyEl) return;
        try {
          const blob = await decryptRecordToBlob(rec);
          const url = URL.createObjectURL(blob);
          titleEl.textContent = rec.name;
          if ((rec.mimeType || "").startsWith("image/")) {
            bodyEl.innerHTML = `<img src="${url}" alt="${escHtml(rec.name)}" class="max-w-full max-h-[68vh] mx-auto rounded-2xl shadow" />`;
          } else if (rec.mimeType === "application/pdf" || rec.name.toLowerCase().endsWith(".pdf")) {
            bodyEl.innerHTML = `<canvas id="vaultPdfPreviewCanvas" class="max-w-full mx-auto rounded-xl shadow bg-white"></canvas>`;
            const pdfDoc = await window.pdfjsLib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
            const pg = await pdfDoc.getPage(1);
            const vp = pg.getViewport({ scale: 1.4 });
            const c = document.getElementById("vaultPdfPreviewCanvas");
            c.width = vp.width;
            c.height = vp.height;
            await pg.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
          } else if ((rec.mimeType || "").startsWith("text/")) {
            const txt = await blob.text();
            bodyEl.innerHTML = `<pre class="text-xs font-mono whitespace-pre-wrap text-[#2B2236] dark:text-[#F5EEFF] p-3">${escHtml(txt.slice(0, 8e3))}</pre>`;
          } else {
            bodyEl.innerHTML = `<p class="text-xs text-[#5C506B] dark:text-[#C5B9DA] text-center py-8">Preview not available for this file type. Use Save or Share.</p>`;
          }
          modal.classList.remove("hidden");
          modal.classList.add("flex");
          if (global.OneoraNav) {
            global.OneoraNav.push("modal:vaultPreviewModal", () => {
              modal.classList.add("hidden");
              modal.classList.remove("flex");
            }, { kind: "modal", elementId: "vaultPreviewModal" });
          }
        } catch (e) {
          global.utils.showToast("Preview Failed", "Could not decrypt or render this file.", "error");
        }
      });
    });
    listEl.querySelectorAll(".vault-tag-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rec = byId.get(btn.getAttribute("data-id"));
        if (!rec) return;
        const row = document.getElementById("vaultTagEditRow");
        const label = document.getElementById("vaultTagEditLabel");
        const input = document.getElementById("vaultTagEditInput");
        const saveBtn = document.getElementById("vaultTagEditSaveBtn");
        if (!row || !input || !saveBtn) return;
        row.classList.remove("hidden");
        if (label) label.textContent = `Tags for ${rec.name}`;
        input.value = Array.isArray(rec.tags) ? rec.tags.join(", ") : "";
        input.focus();
        row.scrollIntoView({ behavior: "smooth", block: "center" });
        saveBtn.onclick = async () => {
          rec.tags = parseTagString(input.value);
          await vaultPut(rec);
          row.classList.add("hidden");
          if (global.oneoraHaptic) global.oneoraHaptic(10);
          refreshVaultView();
          global.utils.showToast("Tags Saved", rec.tags.length ? `Tagged with ${rec.tags.map((t) => "#" + t).join(" ")}` : "Tags cleared.");
        };
      });
    });
    listEl.querySelectorAll(".vault-ren-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const rec = byId.get(btn.getAttribute("data-id"));
        if (!rec) return;
        const inlineWrap = document.getElementById("vaultRenameRow");
        const inlineInput = document.getElementById("vaultRenameInput");
        const inlineSave = document.getElementById("vaultRenameSaveBtn");
        if (!inlineWrap || !inlineInput || !inlineSave) return;
        inlineWrap.classList.remove("hidden");
        inlineInput.value = rec.name;
        inlineInput.focus();
        inlineWrap.scrollIntoView({ behavior: "smooth", block: "center" });
        inlineSave.onclick = async () => {
          const next = inlineInput.value.trim();
          if (next) {
            rec.name = next;
            await vaultPut(rec);
            inlineWrap.classList.add("hidden");
            refreshVaultView();
            global.utils.showToast("Renamed", `File renamed to "${next}".`);
          }
        };
      });
    });
    listEl.querySelectorAll(".vault-del-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await vaultDelete(btn.getAttribute("data-id"));
        if (global.oneoraHaptic) global.oneoraHaptic(8);
        refreshVaultView();
        global.utils.showToast("Deleted", "File removed from local Vault.");
      });
    });
  }
  function initDocumentCenter() {
    const importInput = document.getElementById("vaultImportInput");
    const importTagsInput = document.getElementById("vaultImportTagsInput");
    const folderInput = document.getElementById("vaultNewFolderInput");
    const folderAddBtn = document.getElementById("vaultAddFolderBtn");
    const searchInput = document.getElementById("vaultSearchInput");
    const sortSel = document.getElementById("vaultSortSelect");
    const pinInput = document.getElementById("vaultUnlockPinInput");
    const pinUnlockBtn = document.getElementById("vaultUnlockPinBtn");
    const bioUnlockBtn = document.getElementById("vaultBiometricUnlockBtn");
    const setPinInput = document.getElementById("vaultSetupPinInput");
    const setPinBtn = document.getElementById("vaultSetupPinBtn");
    const lockNowBtn = document.getElementById("vaultLockNowBtn");
    const closePrev = document.getElementById("vaultPreviewCloseBtn");
    const renameCancelBtn = document.getElementById("vaultRenameCancelBtn");
    const tagCancelBtn = document.getElementById("vaultTagEditCancelBtn");
    const expiryForm = document.getElementById("vaultExpiryForm");
    if (closePrev) {
      closePrev.addEventListener("click", () => {
        if (global.OneoraNav) global.OneoraNav.remove("modal:vaultPreviewModal");
        const m = document.getElementById("vaultPreviewModal");
        if (m) {
          m.classList.add("hidden");
          m.classList.remove("flex");
        }
      });
    }
    if (renameCancelBtn) {
      renameCancelBtn.addEventListener("click", () => {
        var _a;
        (_a = document.getElementById("vaultRenameRow")) == null ? void 0 : _a.classList.add("hidden");
      });
    }
    if (tagCancelBtn) {
      tagCancelBtn.addEventListener("click", () => {
        var _a;
        (_a = document.getElementById("vaultTagEditRow")) == null ? void 0 : _a.classList.add("hidden");
      });
    }
    const vaultFilesTabBtn = document.getElementById("vaultSubTabFilesBtn");
    const vaultPwdsTabBtn = document.getElementById("vaultSubTabPasswordsBtn");
    if (vaultFilesTabBtn) {
      vaultFilesTabBtn.addEventListener("click", () => {
        activeVaultSubTab = "files";
        if (global.oneoraHaptic) global.oneoraHaptic(8);
        applyVaultSubTabUi();
      });
    }
    if (vaultPwdsTabBtn) {
      vaultPwdsTabBtn.addEventListener("click", () => {
        activeVaultSubTab = "passwords";
        if (global.oneoraHaptic) global.oneoraHaptic(8);
        applyVaultSubTabUi();
      });
    }
    const metaModal = document.getElementById("vaultPdfMetaModal");
    const metaCloseBtn = document.getElementById("vaultMetaCloseBtn");
    const metaCancelBtn = document.getElementById("vaultMetaCancelBtn");
    const metaSaveBtn = document.getElementById("vaultMetaSaveBtn");
    const metaSaveDlBtn = document.getElementById("vaultMetaSaveDownloadBtn");
    function closeVaultMetaModal() {
      if (!metaModal) return;
      if (global.OneoraNav) global.OneoraNav.remove("modal:vaultPdfMetaModal");
      metaModal.classList.add("hidden");
      metaModal.classList.remove("flex");
      activeMetaVaultRec = null;
    }
    if (metaCloseBtn) metaCloseBtn.addEventListener("click", closeVaultMetaModal);
    if (metaCancelBtn) metaCancelBtn.addEventListener("click", closeVaultMetaModal);
    if (metaModal) {
      metaModal.addEventListener("click", (e) => {
        if (e.target === metaModal) closeVaultMetaModal();
      });
    }
    if (metaSaveBtn) metaSaveBtn.addEventListener("click", () => saveVaultPdfMetadata(false));
    if (metaSaveDlBtn) metaSaveDlBtn.addEventListener("click", () => saveVaultPdfMetadata(true));
    const expirySheet = document.getElementById("vaultExpirySheet");
    const openExpirySheetBtn = document.getElementById("vaultOpenExpirySheetBtn");
    const closeExpirySheetBtn = document.getElementById("vaultExpirySheetCloseBtn");
    const expirySheetBackdrop = document.getElementById("vaultExpirySheetBackdrop");
    function openExpirySheet() {
      if (!expirySheet) return;
      expirySheet.classList.remove("hidden");
      if (global.OneoraNav) {
        global.OneoraNav.push("sheet:vaultExpirySheet", closeExpirySheet, { kind: "sheet", elementId: "vaultExpirySheet" });
      }
      if (global.oneoraHaptic) global.oneoraHaptic(8);
      setTimeout(() => {
        var _a;
        return (_a = document.getElementById("vaultExpiryTypeSelect")) == null ? void 0 : _a.focus();
      }, 80);
    }
    function closeExpirySheet() {
      if (!expirySheet) return;
      if (global.OneoraNav) global.OneoraNav.remove("sheet:vaultExpirySheet");
      expirySheet.classList.add("hidden");
    }
    if (openExpirySheetBtn) openExpirySheetBtn.addEventListener("click", openExpirySheet);
    if (closeExpirySheetBtn) closeExpirySheetBtn.addEventListener("click", closeExpirySheet);
    if (expirySheetBackdrop) expirySheetBackdrop.addEventListener("click", closeExpirySheet);
    if (expiryForm) {
      expiryForm.addEventListener("submit", (e) => {
        var _a, _b, _c, _d;
        e.preventDefault();
        const typeSelect = document.getElementById("vaultExpiryTypeSelect");
        const docInput = document.getElementById("vaultExpiryDocInput");
        const dateInput = document.getElementById("vaultExpiryDateInput");
        const noteInput = document.getElementById("vaultExpiryNoteInput");
        const docType = String((typeSelect == null ? void 0 : typeSelect.value) || "").trim();
        const customTitle = String((docInput == null ? void 0 : docInput.value) || "").trim();
        const date = String((dateInput == null ? void 0 : dateInput.value) || "").trim();
        const note = String((noteInput == null ? void 0 : noteInput.value) || "").trim();
        if (!docType || !date) {
          (_b = (_a = global.utils) == null ? void 0 : _a.showToast) == null ? void 0 : _b.call(_a, "Select Details", "Choose a document type and expiry date.", "info");
          return;
        }
        const title = customTitle ? docType === "Other" ? customTitle : `${docType} · ${customTitle}` : docType;
        const list = loadVaultExpiries();
        list.unshift({
          id: `exp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          type: docType,
          title,
          date,
          note
        });
        saveVaultExpiries(list);
        if (typeSelect) typeSelect.value = "";
        if (docInput) docInput.value = "";
        if (dateInput) dateInput.value = "";
        if (noteInput) noteInput.value = "";
        closeExpirySheet();
        if (global.oneoraHaptic) global.oneoraHaptic(10);
        renderVaultExpiries();
        (_d = (_c = global.utils) == null ? void 0 : _c.showToast) == null ? void 0 : _d.call(_c, "Expiry Saved", `Tracking "${title}" for ${date}.`, "success");
      });
    }
    if (importInput) {
      importInput.addEventListener("change", async (e) => {
        var _a;
        const files = Array.from(e.target.files || []);
        importInput.value = "";
        if (!files.length) return;
        const folder = ((_a = document.getElementById("vaultUploadFolderSelect")) == null ? void 0 : _a.value) || "Personal";
        const initialTags = parseTagString((importTagsInput == null ? void 0 : importTagsInput.value) || "");
        global.utils.showLoader("Securing Files in Local Vault...", "text-[#5B3FD0]");
        try {
          for (const f of files) {
            const ab = await f.arrayBuffer();
            let payload = { encrypted: false, iv: null, data: ab };
            if (activeVaultKey) {
              payload = await encryptBuffer(ab, activeVaultKey);
            }
            await vaultPut(__spreadValues({
              id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
              name: f.name,
              size: f.size,
              mimeType: f.type || "application/octet-stream",
              folder,
              tags: initialTags,
              favourite: false,
              createdAt: (/* @__PURE__ */ new Date()).toISOString()
            }, payload));
          }
          if (importTagsInput) importTagsInput.value = "";
          await refreshVaultView();
          global.utils.showToast("Saved to Vault", `${files.length} file(s) stored locally${activeVaultKey ? " with AES-256 encryption" : ""}.`);
        } catch (err) {
          console.error(err);
          global.utils.showToast("Import Failed", "Could not save file to local storage.", "error");
        } finally {
          global.utils.hideLoader();
        }
      });
    }
    global.saveBlobToOneoraVault = async function(blobOrBuffer, filename, mimeType = "application/pdf", folder = "Personal") {
      var _a, _b, _c, _d;
      try {
        const ab = blobOrBuffer instanceof ArrayBuffer ? blobOrBuffer : blobOrBuffer && typeof blobOrBuffer.arrayBuffer === "function" ? await blobOrBuffer.arrayBuffer() : null;
        if (!ab) return false;
        let payload = { encrypted: false, iv: null, data: ab };
        if (activeVaultKey) {
          payload = await encryptBuffer(ab, activeVaultKey);
        }
        await vaultPut(__spreadValues({
          id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          name: filename || "Document.pdf",
          size: ab.byteLength,
          mimeType,
          folder,
          tags: [],
          favourite: false,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        }, payload));
        await refreshVaultView();
        (_b = (_a = global.utils) == null ? void 0 : _a.showToast) == null ? void 0 : _b.call(_a, "Saved to Vault", `"${filename}" stored safely in My Vault.`);
        return true;
      } catch (err) {
        console.error("Vault save helper error:", err);
        (_d = (_c = global.utils) == null ? void 0 : _c.showToast) == null ? void 0 : _d.call(_c, "Vault Save Failed", "Could not store file in My Vault.", "error");
        return false;
      }
    };
    if (folderAddBtn && folderInput) {
      folderAddBtn.addEventListener("click", () => {
        const name = folderInput.value.trim();
        if (!name) return;
        const folders = loadJson(VAULT_FOLDERS_KEY, ["Personal", "ID Cards", "Bills & Receipts", "Study & Office"]);
        if (!folders.includes(name)) {
          folders.push(name);
          saveJson(VAULT_FOLDERS_KEY, folders);
        }
        folderInput.value = "";
        activeVaultFolder = name;
        if (global.oneoraHaptic) global.oneoraHaptic(8);
        refreshVaultView();
      });
    }
    if (searchInput) searchInput.addEventListener("input", refreshVaultView);
    if (sortSel) sortSel.addEventListener("change", refreshVaultView);
    if (pinUnlockBtn && pinInput) {
      const tryUnlockPin = async () => {
        const pin = pinInput.value.trim();
        const savedHash = localStorage.getItem(VAULT_PIN_HASH_KEY);
        if (!pin || await sha256Hex(pin) !== savedHash) {
          global.utils.showToast("Wrong PIN", "Please enter your Vault PIN.", "error");
          return;
        }
        activeVaultKey = await deriveAesKey(pin);
        vaultUnlocked = true;
        pinInput.value = "";
        if (global.oneoraHaptic) global.oneoraHaptic(12);
        refreshVaultView();
      };
      pinUnlockBtn.addEventListener("click", tryUnlockPin);
      pinInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          tryUnlockPin();
        }
      });
    }
    if (bioUnlockBtn) {
      global.onAndroidBiometricResult = (ok, errMsg) => {
        if (ok) {
          vaultUnlocked = true;
          vaultBioAutoPrompted = false;
          refreshVaultView();
          global.utils.showToast("Biometric Verified", "Personal Vault unlocked.");
        } else if (errMsg) {
          global.utils.showToast("Biometric Cancelled", errMsg, "info");
        }
      };
      bioUnlockBtn.addEventListener("click", () => {
        if (global.AndroidBridge && global.AndroidBridge.authenticateBiometric) {
          global.AndroidBridge.authenticateBiometric("Unlock ONEORA Vault", "Use fingerprint or device screen lock");
        } else {
          global.utils.showToast("Use Vault PIN", "Fingerprint unlock runs inside the ONEORA Android app; enter your PIN above on web.", "info");
          pinInput == null ? void 0 : pinInput.focus();
        }
      });
    }
    if (setPinBtn && setPinInput) {
      setPinBtn.addEventListener("click", async () => {
        const pin = setPinInput.value.trim();
        if (!pin) {
          if (hasVaultPin()) {
            localStorage.removeItem(VAULT_PIN_HASH_KEY);
            activeVaultKey = null;
            vaultUnlocked = true;
            vaultBioAutoPrompted = false;
            refreshVaultView();
            global.utils.showToast("Vault PIN Removed", "Your Vault is now unlocked without a PIN.", "info");
          } else {
            global.utils.showToast("Enter a PIN", "Type a 4 to 8 digit numeric PIN to enable protection.", "info");
          }
          return;
        }
        if (!/^\d{4,8}$/.test(pin)) {
          global.utils.showToast("Invalid PIN", "Enter a 4 to 8 digit numeric PIN.", "error");
          return;
        }
        localStorage.setItem(VAULT_PIN_HASH_KEY, await sha256Hex(pin));
        activeVaultKey = await deriveAesKey(pin);
        vaultUnlocked = true;
        vaultBioAutoPrompted = false;
        setPinInput.value = "";
        if (global.oneoraHaptic) global.oneoraHaptic(12);
        refreshVaultView();
        global.utils.showToast("Vault App Lock Enabled", "Vault will ask for Fingerprint or PIN when reopened.");
      });
    }
    if (lockNowBtn) {
      lockNowBtn.addEventListener("click", () => {
        if (!hasVaultPin()) {
          global.utils.showToast("Set PIN First", "Set a 4–8 digit PIN below to lock your Vault.", "info");
          return;
        }
        vaultUnlocked = false;
        activeVaultKey = null;
        vaultBioAutoPrompted = false;
        if (global.oneoraHaptic) global.oneoraHaptic(10);
        refreshVaultView();
      });
    }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && hasVaultPin() && vaultUnlocked) {
        vaultUnlocked = false;
        activeVaultKey = null;
        vaultBioAutoPrompted = false;
        if (activeToolId === "documentCenter") refreshVaultView();
      }
    });
    document.addEventListener("oneora:plannerchange", renderVaultExpiries);
  }
  function initIndiaEssentials() {
    const CHECK_KEY = "oneora_india_checklist_v2";
    const saved = loadJson(CHECK_KEY, {});
    document.querySelectorAll(".india-check-item").forEach((chk) => {
      const id = chk.getAttribute("data-check-id");
      if (id && saved[id]) chk.checked = true;
      chk.addEventListener("change", () => {
        const cur = loadJson(CHECK_KEY, {});
        cur[id] = chk.checked;
        saveJson(CHECK_KEY, cur);
      });
    });
  }
  async function refreshStorageOverview() {
    const el = document.getElementById("settingsStorageUsageText");
    if (!el) return;
    try {
      const docs = await vaultGetAll();
      const vaultBytes = docs.reduce((s, d) => s + (d.size || 0), 0);
      let quotaStr = "";
      if (navigator.storage && navigator.storage.estimate) {
        const est = await navigator.storage.estimate();
        if (est && est.usage !== void 0 && est.quota) {
          quotaStr = ` · Total App Cache: ${global.utils.formatBytes(est.usage)}`;
        }
      }
      el.textContent = `Vault: ${docs.length} file(s) (${global.utils.formatBytes(vaultBytes)})${quotaStr}`;
    } catch (e) {
      el.textContent = "100% Local On-Device Storage";
    }
  }
  function initProfileAndSettings() {
    const nameInput = document.getElementById("profileUserNameInput");
    const authorInput = document.getElementById("profileDefaultAuthorInput");
    const saveProfileBtn = document.getElementById("profileSaveBtn");
    const avatarInitials = document.querySelectorAll(".pb-user-initials");
    function syncProfileUi() {
      const prof = loadJson(PROFILE_KEY, { name: "", author: localStorage.getItem("oneora_default_author") || "ONEORA" });
      if (nameInput) nameInput.value = prof.name || "";
      if (authorInput) authorInput.value = prof.author || "";
      const init = (prof.name || "ON").trim().slice(0, 2).toUpperCase();
      avatarInitials.forEach((el) => el.textContent = init);
      const i18n = global.OneoraI18n;
      if (i18n) i18n.applyTranslations();
    }
    if (saveProfileBtn) {
      saveProfileBtn.addEventListener("click", () => {
        const name = ((nameInput == null ? void 0 : nameInput.value) || "").trim();
        const author = ((authorInput == null ? void 0 : authorInput.value) || "").trim();
        saveJson(PROFILE_KEY, { name, author });
        if (author) localStorage.setItem("oneora_default_author", author);
        syncProfileUi();
        global.utils.showToast("Profile Updated", "Saved locally on your device.");
      });
    }
    syncProfileUi();
    function applyThemeMode(mode, animate) {
      if (animate && global.OneoraMotion && typeof global.OneoraMotion.triggerThemeTransition === "function") {
        global.OneoraMotion.triggerThemeTransition();
      }
      localStorage.setItem(THEME_MODE_KEY, mode);
      const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
      const isDark = mode === "dark" || mode === "system" && prefersDark;
      document.documentElement.classList.toggle("dark", isDark);
      localStorage.setItem("oneora_theme", isDark ? "dark" : "light");
      const meta = document.getElementById("metaThemeColor");
      if (meta) meta.setAttribute("content", isDark ? "#110D1B" : "#FFF7EE");
      document.querySelectorAll("[data-theme-mode]").forEach((btn) => {
        const act = btn.getAttribute("data-theme-mode") === mode;
        btn.classList.toggle("bg-[#5B3FD0]", act);
        btn.classList.toggle("text-white", act);
        btn.classList.toggle("border-[#5B3FD0]", act);
      });
    }
    document.querySelectorAll("[data-theme-mode]").forEach((btn) => {
      btn.addEventListener("click", () => applyThemeMode(btn.getAttribute("data-theme-mode"), true));
    });
    const savedMode = localStorage.getItem(THEME_MODE_KEY) || (document.documentElement.classList.contains("dark") ? "dark" : "light");
    applyThemeMode(savedMode, false);
    const clearHistBtn = document.getElementById("settingsClearHistoryBtn");
    if (clearHistBtn) {
      clearHistBtn.addEventListener("click", () => {
        localStorage.removeItem(RECENT_TOOLS_KEY);
        localStorage.removeItem(RECENT_DOCS_KEY);
        localStorage.removeItem(RECENT_SEARCH_KEY);
        renderHomeDynamicWidgets();
        renderRecentActivityTab();
        global.utils.showToast("History Cleared", "Recent tools, documents & searches cleared.");
      });
    }
    const infoModal = document.getElementById("settingsInfoModal");
    const infoTitle = document.getElementById("settingsInfoModalTitle");
    const infoBody = document.getElementById("settingsInfoModalBody");
    const infoClose = document.getElementById("settingsInfoModalClose");
    const INFO_DOCS = {
      privacy: {
        title: "Privacy Policy — ONEORA",
        html: `<p><strong>Offline-First On-Device Processing:</strong> Every PDF tool, image reducer, passport photo maker, OCR scan, Excel operation, planner entry, expense ledger, and encrypted vault runs locally on your device.</p>
               <p><strong>Optional Cloud Sync &amp; AI:</strong> Your documents are never uploaded unless you explicitly attach one to ONEORA AI or sign in with Google to sync Planner &amp; Money data to your private owner-only Firebase Firestore database.</p>
               <p><strong>Encrypted Local Vault:</strong> Files added to Personal Document Center with a Vault PIN are encrypted using Web Crypto PBKDF2 + AES-256-GCM in local IndexedDB.</p>
               <p><strong>Minimal Permissions:</strong> Camera, Notification, and Alarm permissions are requested strictly when you scan a document, scan QR, or set a reminder.</p>`
      },
      terms: {
        title: "Terms & Conditions — ONEORA",
        html: `<p><strong>Personal &amp; Everyday Productivity:</strong> ONEORA provides free offline-first document, planner, finance, and utility tools.</p>
               <p><strong>Independent Application:</strong> ONEORA is an independent app and is <strong>not affiliated with or endorsed by any Government of India agency</strong>. Official links in Bharat Desk open official .gov.in / .nic.in portals.</p>
               <p><strong>Authorized Use Only:</strong> PDF Password Removal must only be used on documents you own or are legally authorized to unlock.</p>`
      },
      help: {
        title: "Help & Support — ONEORA",
        html: `<p><strong>Where are my saved files stored?</strong> On Android APK, saved files go to <code>Downloads/ONEORA/</code>. On Web/Desktop, they save to your browser Downloads folder.</p>
               <p><strong>Does ONEORA work offline?</strong> Yes! Core PDF, Image, Office, Planner, Money Manager, Calculators, and Document Vault tools run completely offline in Airplane Mode.</p>
               <p><strong>Need assistance?</strong> Tap Send Feedback in Profile to reach ONEORA.</p>`
      },
      about: {
        title: "About ONEORA v4.7.0",
        html: `<p><strong>ONEORA — One App, More Possibilities.</strong></p>
               <p>Your all-in-one offline-first super app combining PDF Studio, Photo Lab, Work Desk, Everyday Hub, Bharat Desk, Private Vault, Smart Lab, and Play Zone in English, বাংলা, and हिन्दी.</p>
               <p><strong>Made with care by ONEORA</strong><br/><strong>Version:</strong> 4.7.0 (ONEORA Super App Edition)</p>`
      }
    };
    document.querySelectorAll("[data-info-doc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const doc = INFO_DOCS[btn.getAttribute("data-info-doc")];
        if (!doc || !infoModal) return;
        infoTitle.textContent = doc.title;
        infoBody.innerHTML = doc.html;
        infoModal.classList.remove("hidden");
        infoModal.classList.add("flex");
        if (global.OneoraNav) {
          global.OneoraNav.push("modal:settingsInfoModal", () => {
            infoModal.classList.add("hidden");
            infoModal.classList.remove("flex");
          }, { kind: "modal", elementId: "settingsInfoModal" });
        }
      });
    });
    if (infoClose && infoModal) {
      infoClose.addEventListener("click", () => {
        if (global.OneoraNav) global.OneoraNav.remove("modal:settingsInfoModal");
        infoModal.classList.add("hidden");
        infoModal.classList.remove("flex");
      });
    }
    const shareBtn = document.getElementById("settingsShareAppBtn");
    if (shareBtn) {
      shareBtn.addEventListener("click", () => {
        var _a;
        if (global.OneoraProfile && typeof global.OneoraProfile.shareApp === "function") return;
        const shareUrl = window.location.origin;
        const shareMsg = "Try ONEORA — One App, More Possibilities. Offline-first PDF, Image, Office, Daily Planner, Money Manager & AI Super App: " + shareUrl;
        if (global.AndroidBridge && global.AndroidBridge.shareText) {
          global.AndroidBridge.shareText("ONEORA — One App, More Possibilities", shareMsg);
        } else if (navigator.share) {
          navigator.share({ title: "ONEORA", text: shareMsg, url: shareUrl }).catch(() => {
          });
        } else {
          (_a = navigator.clipboard) == null ? void 0 : _a.writeText(shareUrl).then(() => global.utils.showToast("Link Copied!", shareUrl));
        }
      });
    }
    const rateBtn = document.getElementById("settingsRateAppBtn");
    if (rateBtn) {
      rateBtn.addEventListener("click", () => {
        if (global.OneoraProfile && typeof global.OneoraProfile.openRateSheet === "function") return;
        const openFb = document.getElementById("settingsFeedbackBtn");
        if (openFb) openFb.click();
        else global.utils.showToast("Thank You!", "Thank you for supporting ONEORA!", "info");
      });
    }
  }
  let CURRENT_BUILD = "";
  let CURRENT_VERSION = "3.0.4";
  function initLiveAutoUpdater() {
    const isAndroidApk = Boolean(global.AndroidBridge && typeof global.AndroidBridge.checkForUpdateNow === "function");
    const banner = document.getElementById("liveUpdateBanner");
    const applyBtn = document.getElementById("liveUpdateApplyBtn");
    const dismissBtn = document.getElementById("liveUpdateDismissBtn");
    const headerRefreshBtn = document.getElementById("headerRefreshUpdateBtn");
    const settingsCheckBtn = document.getElementById("settingsCheckUpdateBtn");
    const versionText = document.getElementById("settingsAppVersionText");

    function updateVersionLabel(ver, build) {
      if (!versionText) return;
      const vStr = ver || CURRENT_VERSION;
      const bStr = build ? ` · Build ${build}` : "";
      versionText.textContent = `ONEORA v${vStr}${bStr} · Auto-Updates Enabled`;
    }
    updateVersionLabel(
      isAndroidApk && typeof global.AndroidBridge.getAppVersion === "function"
        ? global.AndroidBridge.getAppVersion()
        : CURRENT_VERSION,
      ""
    );

    // Record the build that is currently loaded in this session (never trigger a banner from the initial read)
    (async () => {
      try {
        const res = await fetch(`./version.json?t=${Date.now()}`, { cache: "no-store" });
        if (!res.ok) return;
        const info = await res.json();
        if (info && info.version) CURRENT_VERSION = String(info.version);
        if (info && info.build) CURRENT_BUILD = String(info.build);
        updateVersionLabel(CURRENT_VERSION, CURRENT_BUILD);
      } catch (e) {
      }
    })();

    function showUpdateBanner(note) {
      if (!banner) return;
      const msgEl = document.getElementById("liveUpdateBannerText");
      if (msgEl && note) msgEl.textContent = note;
      banner.classList.remove("hidden");
      banner.classList.add("flex");
    }
    function hideUpdateBanner() {
      if (!banner) return;
      banner.classList.add("hidden");
      banner.classList.remove("flex");
    }
    async function applyFreshReload() {
      hideUpdateBanner();
      if (global.AndroidBridge && typeof global.AndroidBridge.reloadApp === "function") {
        global.AndroidBridge.reloadApp();
        return;
      }
      try {
        if ("serviceWorker" in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg) {
            await reg.update().catch(() => {
            });
            const sw = reg.waiting || reg.active;
            if (sw) {
              sw.postMessage({ type: "CLEAR_SHELL_CACHE" });
              sw.postMessage({ type: "SKIP_WAITING" });
            }
          }
        }
        if (window.caches) {
          const names = await caches.keys();
          await Promise.all(
            names
              .filter((n) => n.startsWith("oneora-shell"))
              .map((n) => caches.delete(n))
          );
        }
      } catch (e) {
      }
      const cleanUrl = window.location.href.split("#")[0].split("?")[0];
      window.location.replace(`${cleanUrl}?v=${Date.now()}`);
    }
    async function checkLiveUpdate(manual = false) {
      if (!navigator.onLine) {
        if (manual) global.utils.showToast("Offline Mode", "Connect to internet once to check for new updates.", "info");
        return;
      }
      // Inside native Android APK, MainActivity.kt manages SHA-256 OTA updates exclusively
      if (isAndroidApk) {
        if (manual) {
          global.utils.showToast("Checking Updates...", "Syncing latest ONEORA version from server...", "info");
          global.AndroidBridge.checkForUpdateNow();
        }
        return;
      }
      if (manual) {
        global.utils.showToast("Checking Updates...", "Looking for the latest ONEORA release...", "info");
      }
      try {
        const res = await fetch(`./version.json?t=${Date.now()}`, { cache: "no-store" });
        if (!res.ok) throw new Error("offline");
        const info = await res.json();
        const remoteBuild = info && info.build ? String(info.build) : "";
        if (!CURRENT_BUILD && remoteBuild) {
          CURRENT_BUILD = remoteBuild;
          if (info && info.version) CURRENT_VERSION = String(info.version);
          updateVersionLabel(CURRENT_VERSION, CURRENT_BUILD);
          if (manual) {
            global.utils.showToast("You Are Up to Date!", `ONEORA v${CURRENT_VERSION} is the latest version.`);
          }
          return;
        }
        if (remoteBuild && CURRENT_BUILD && remoteBuild !== CURRENT_BUILD) {
          if (manual) {
            global.utils.showToast("Update Found!", `Updating to v${info.version || "Latest"}...`);
            setTimeout(() => applyFreshReload(), 600);
          } else {
            showUpdateBanner(`New update v${info.version || "Latest"} ready! Tap Refresh to load instantly.`);
          }
        } else if (manual) {
          if ("serviceWorker" in navigator) {
            navigator.serviceWorker.getRegistration().then((r) => r && r.update().catch(() => {
            }));
          }
          global.utils.showToast("You Are Up to Date!", `ONEORA v${CURRENT_VERSION} is the latest version.`);
        }
      } catch (e) {
        if (manual) {
          global.utils.showToast("Up to Date", "Could not reach update server right now.", "info");
        }
      }
    }
    const onUpdateReady = () => {
      showUpdateBanner("New ONEORA update downloaded! Tap Refresh — no new APK needed.");
    };
    const onUpdateStatus = (status, message) => {
      if (status === "uptodate") hideUpdateBanner();
      global.utils.showToast(
        status === "uptodate" ? "Up to Date" : "App Update",
        message || "Update check complete.",
        status === "error" ? "error" : "info"
      );
    };
    global.onOneoraUpdateReady = onUpdateReady;
    global.onOneoraUpdateStatus = onUpdateStatus;
    if (applyBtn) applyBtn.addEventListener("click", applyFreshReload);
    if (dismissBtn) dismissBtn.addEventListener("click", hideUpdateBanner);
    if (headerRefreshBtn) headerRefreshBtn.addEventListener("click", () => checkLiveUpdate(true));
    if (settingsCheckBtn) settingsCheckBtn.addEventListener("click", () => checkLiveUpdate(true));
    if (!isAndroidApk) {
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
          checkLiveUpdate(false);
        }
      });
    }
  }
  function initFeedbackComposer() {
    const modal = document.getElementById("feedbackModal");
    const closeBtn = document.getElementById("feedbackCloseBtn");
    const openBtns = [
      document.getElementById("homeFeedbackBtn"),
      document.getElementById("settingsFeedbackBtn")
    ].filter(Boolean);
    const starBtns = document.querySelectorAll(".fb-star-btn");
    const typeBtns = document.querySelectorAll(".fb-type-btn");
    const nameInput = document.getElementById("fbSenderName");
    const msgInput = document.getElementById("fbMessageInput");
    const waBtn = document.getElementById("fbSendWhatsappBtn");
    const mailBtn = document.getElementById("fbSendEmailBtn");
    const copyBtn = document.getElementById("fbCopyTextBtn");
    let rating = 5;
    let fbType = "UI / Feature Idea";
    function paintStars() {
      starBtns.forEach((btn) => {
        const v = Number(btn.getAttribute("data-star"));
        btn.classList.toggle("text-amber-400", v <= rating);
        btn.classList.toggle("text-slate-300", v > rating);
        btn.classList.toggle("dark:text-slate-600", v > rating);
      });
    }
    paintStars();
    starBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        rating = Number(btn.getAttribute("data-star")) || 5;
        paintStars();
      });
    });
    typeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        fbType = btn.getAttribute("data-fb-type") || "Feedback";
        typeBtns.forEach((b) => {
          const act = b === btn;
          b.className = act ? "fb-type-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-[#7457E8] text-white shadow-sm" : "fb-type-btn px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#F6F7FB] dark:bg-[#1D2540] text-[#647087] dark:text-[#A5ADC2]";
        });
      });
    });
    function openModal() {
      if (!modal) return;
      const prof = loadJson(PROFILE_KEY, {});
      if (nameInput && !nameInput.value && prof.name) nameInput.value = prof.name;
      modal.classList.remove("hidden");
      modal.classList.add("flex");
      if (global.OneoraNav) {
        global.OneoraNav.push("modal:feedbackModal", closeModal, { kind: "modal", elementId: "feedbackModal" });
      }
    }
    function closeModal() {
      if (global.OneoraNav) global.OneoraNav.remove("modal:feedbackModal");
      if (!modal) return;
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    }
    openBtns.forEach((b) => b.addEventListener("click", openModal));
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    function buildFeedbackPayload() {
      const sender = ((nameInput == null ? void 0 : nameInput.value) || "").trim() || "An ONEORA User";
      const msg = ((msgInput == null ? void 0 : msgInput.value) || "").trim();
      if (!msg) {
        global.utils.showToast("Write Your Feedback", "Please type a short message or suggestion first.", "error");
        return null;
      }
      const stars = "★".repeat(rating) + "☆".repeat(5 - rating);
      const env = global.AndroidBridge ? "Android APK" : "Web / PWA";
      return `ONEORA v${CURRENT_VERSION} Feedback
From: ${sender}
Rating: ${stars} (${rating}/5)
Topic: ${fbType}
Platform: ${env}

Message:
${msg}`;
    }
    if (waBtn) {
      waBtn.addEventListener("click", () => {
        const text = buildFeedbackPayload();
        if (!text) return;
        const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
        window.location.href = url;
        closeModal();
      });
    }
    if (mailBtn) {
      mailBtn.addEventListener("click", () => {
        const text = buildFeedbackPayload();
        if (!text) return;
        const subject = encodeURIComponent(`[ONEORA Feedback] ${fbType} (${rating}/5)`);
        const body = encodeURIComponent(text);
        window.location.href = `mailto:support@oneora.app?subject=${subject}&body=${body}`;
        closeModal();
      });
    }
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        var _a;
        const text = buildFeedbackPayload();
        if (!text) return;
        (_a = navigator.clipboard) == null ? void 0 : _a.writeText(text).then(() => {
          global.utils.showToast("Feedback Copied!", "Paste it in WhatsApp or chat to send to ONEORA.");
          closeModal();
        });
      });
    }
  }
  document.addEventListener("DOMContentLoaded", () => {
    hookDownloadTracker();
    wireNavigation();
    wirePastelSheetAndCategories();
    initSmartSearch();
    initDocumentCenter();
    initIndiaEssentials();
    initProfileAndSettings();
    initLiveAutoUpdater();
    initFeedbackComposer();
    document.querySelectorAll(".alltools-cat-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        oneoraHaptic("select");
        const targetCat = normalizePastelCat(btn.getAttribute("data-cat") || "all");
        const searchEl = document.getElementById("allToolsSearchInput");
        if (searchEl && searchEl.value) searchEl.value = "";
        if (targetCat === "all") {
          renderAllToolsGrid("all");
          const gridTop = document.getElementById("allToolsHubGrid");
          if (gridTop && typeof gridTop.scrollIntoView === "function") {
            allToolsScrollLockUntil = Date.now() + 650;
            gridTop.scrollIntoView({ behavior: "smooth", block: "start" });
          }
          return;
        }
        if (currentAllToolsCat !== "all" || !document.getElementById(`allToolsSec_${targetCat}`)) {
          renderAllToolsGrid("all");
        }
        syncAllToolsActiveChip(targetCat, true);
        const secEl = document.getElementById(`allToolsSec_${targetCat}`);
        if (secEl && typeof secEl.scrollIntoView === "function") {
          allToolsScrollLockUntil = Date.now() + 750;
          requestAnimationFrame(() => {
            secEl.scrollIntoView({ behavior: "smooth", block: "start" });
          });
        }
      });
    });
    window.addEventListener("scroll", () => {
      if (allToolsScrollTicking || activeToolId !== "allToolsHub") return;
      allToolsScrollTicking = true;
      requestAnimationFrame(() => {
        allToolsScrollTicking = false;
        syncAllToolsScrollSpy();
      });
    }, { passive: true });
    const allSearch = document.getElementById("allToolsSearchInput");
    if (allSearch) allSearch.addEventListener("input", () => renderAllToolsGrid(currentAllToolsCat));
    const allSearchClear = document.getElementById("allToolsSearchClearBtn");
    if (allSearchClear) {
      allSearchClear.addEventListener("click", () => {
        oneoraHaptic("select");
        if (allSearch) {
          allSearch.value = "";
          allSearch.focus();
        }
        renderAllToolsGrid("all");
      });
    }
    document.querySelectorAll("[data-open-tool]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const isHeroTile = btn.id === "homeQuickScanTile" || btn.id === "homeQuickGpsCamTile";
        if (isHeroTile) oneoraHaptic("medium");
        openSection(btn.getAttribute("data-open-tool"), {
          sub: btn.getAttribute("data-open-sub") || btn.getAttribute("data-tool-sub") || "",
          originSection: btn.getAttribute("data-origin-section") || "",
          fromCat: btn.getAttribute("data-origin-cat") || "",
          forceSystemCamera: btn.id === "homeQuickGpsCamTile"
        });
      });
    });
    document.querySelectorAll("[data-open-cat]").forEach((btn) => {
      btn.addEventListener("click", () => global.openAllToolsCategory(btn.getAttribute("data-open-cat")));
    });
    renderHomeDynamicWidgets();
    renderAllToolsGrid("all");
    refreshStorageOverview();
    document.addEventListener("oneora:langchange", () => {
      renderHomeDynamicWidgets();
      syncCatViewToggleUi();
      if (activeToolId === "pastelCategoryScreen" && activePastelCat) {
        const s = document.getElementById("pastelCatSearchInput");
        renderPastelCategoryList(activePastelCat, s ? s.value : "");
      }
    });
    (function initPwaInstallUi() {
      let deferredInstallPrompt = null;
      const card = document.getElementById("settingsPwaInstallCard");
      const btn = document.getElementById("settingsInstallPwaBtn");
      const hint = document.getElementById("settingsPwaInstallHint");
      if (!btn || !card) return;
      const isStandalone = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true || Boolean(global.AndroidBridge);
      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent || "");
      if (isStandalone) {
        btn.classList.add("hidden");
        if (hint) {
          hint.textContent = "ONEORA is installed! Long-press the app icon for Scan, Merge PDF & Add Expense shortcuts, or share files directly to ONEORA.";
        }
        return;
      }
      window.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        deferredInstallPrompt = e;
        btn.textContent = "Install ONEORA App";
      });
      window.addEventListener("appinstalled", () => {
        var _a, _b;
        deferredInstallPrompt = null;
        btn.classList.add("hidden");
        if (hint) hint.textContent = "ONEORA is now installed on your device!";
        (_b = (_a = global.utils) == null ? void 0 : _a.showToast) == null ? void 0 : _b.call(_a, "ONEORA Installed", "App shortcuts & offline mode are ready.", "success");
      });
      btn.addEventListener("click", async () => {
        var _a, _b, _c, _d;
        oneoraHaptic(10);
        if (deferredInstallPrompt) {
          try {
            await deferredInstallPrompt.prompt();
            const choice = await deferredInstallPrompt.userChoice;
            if (choice && choice.outcome === "accepted") {
              deferredInstallPrompt = null;
            }
          } catch (_) {
          }
          return;
        }
        if (isIos) {
          (_b = (_a = global.utils) == null ? void 0 : _a.showToast) == null ? void 0 : _b.call(_a, "Install on iPhone / iPad", 'Tap the Share icon in Safari, then choose "Add to Home Screen".', "info");
        } else {
          (_d = (_c = global.utils) == null ? void 0 : _c.showToast) == null ? void 0 : _d.call(_c, "Install ONEORA", 'Open your browser menu (⋮) and tap "Install app" or "Add to Home screen".', "info");
        }
      });
    })();
    async function consumePwaShareTarget() {
      var _a, _b, _c, _d, _e, _f;
      try {
        if (!("caches" in window)) return;
        const cache = await caches.open("oneora-share-target-v1");
        const metaRes = await cache.match("./__oneora_shared_meta.json");
        if (!metaRes) return;
        const meta = await metaRes.json();
        const fileEntries = Array.isArray(meta.files) ? meta.files : [];
        const loadedFiles = [];
        for (let i = 0; i < fileEntries.length; i++) {
          const fMeta = fileEntries[i];
          const res = await cache.match(fMeta.key);
          if (!res) continue;
          const bytes = new Uint8Array(await res.arrayBuffer());
          loadedFiles.push({
            name: fMeta.name || `shared_${i + 1}`,
            mime: fMeta.type || res.headers.get("Content-Type") || "application/octet-stream",
            bytes
          });
        }
        const keys = await cache.keys();
        await Promise.all(keys.map((k) => cache.delete(k)));
        if (loadedFiles.length > 1 && loadedFiles.every((f) => f.mime.startsWith("image/")) && typeof global._convertImagesToA4PdfBytes === "function") {
          const pdfBytes = await global._convertImagesToA4PdfBytes(loadedFiles);
          if (typeof global._openPdfBytesInReader === "function") {
            await global._openPdfBytesInReader(pdfBytes, `Shared_Photos_${loadedFiles.length}_Pages.pdf`);
            (_b = (_a = global.utils) == null ? void 0 : _a.showToast) == null ? void 0 : _b.call(_a, "Opened in ONEORA", `Combined ${loadedFiles.length} shared photos into 1 clean PDF.`, "success");
            return;
          }
        }
        if (loadedFiles.length >= 1 && typeof global.openUniversalDocumentFile === "function") {
          const first = loadedFiles[0];
          await global.openUniversalDocumentFile(first.bytes, first.name, first.mime);
          (_d = (_c = global.utils) == null ? void 0 : _c.showToast) == null ? void 0 : _d.call(_c, "Opened with ONEORA", `Loaded "${first.name}" offline on your device.`, "success");
          return;
        }
        const sharedSnippet = [meta.title, meta.text, meta.url].filter(Boolean).join(" — ");
        if (sharedSnippet) {
          openSection("oneoraAiTab");
          const aiInput = document.getElementById("oneoraAiInput");
          if (aiInput) aiInput.value = sharedSnippet;
          (_f = (_e = global.utils) == null ? void 0 : _e.showToast) == null ? void 0 : _f.call(_e, "Shared Text Received", "Pasted into ONEORA workspace.", "success");
        }
      } catch (err) {
        console.warn("PWA share target consume error:", err);
      }
    }
    setTimeout(() => {
      try {
        const params = new URLSearchParams(window.location.search);
        const isShared = params.get("shared") === "1";
        const actionParam = params.get("action") || "";
        if (isShared) {
          consumePwaShareTarget();
          try {
            window.history.replaceState({}, document.title, window.location.pathname);
          } catch (_) {
          }
          return;
        }
        let shortcutTool = "";
        let shortcutNoteId = "";
        if (global.AndroidBridge && typeof global.AndroidBridge.getPendingShortcutTool === "function") {
          shortcutTool = global.AndroidBridge.getPendingShortcutTool() || "";
        }
        if (global.AndroidBridge && typeof global.AndroidBridge.getPendingShortcutNoteId === "function") {
          shortcutNoteId = global.AndroidBridge.getPendingShortcutNoteId() || "";
        }
        if (!shortcutTool) {
          shortcutTool = params.get("shortcut") || "";
        }
        if ((shortcutTool === "oneoraNote" || shortcutTool === "oneoraDigest") && typeof global.openOneoraNotificationTarget === "function") {
          global.openOneoraNotificationTarget(shortcutTool, shortcutNoteId);
          try {
            window.history.replaceState({}, document.title, window.location.pathname);
          } catch (_) {
          }
        } else if (shortcutTool && document.getElementById(shortcutTool)) {
          openSection(shortcutTool, shortcutTool === "oneoraMoneyTab" && actionParam === "add_expense" ? { sub: "add" } : {});
          if (shortcutTool === "oneoraMoneyTab" && actionParam === "add_expense") {
            setTimeout(() => {
              var _a, _b;
              const amountInput = document.getElementById("moneyTxAmount") || document.querySelector('#oneoraMoneyTab input[type="number"]');
              if (amountInput) {
                amountInput.scrollIntoView({ behavior: "smooth", block: "center" });
                amountInput.focus();
              }
              (_b = (_a = global.utils) == null ? void 0 : _a.showToast) == null ? void 0 : _b.call(_a, "Add Expense Shortcut", "Enter amount & category to record offline.", "info");
            }, 260);
          }
          try {
            window.history.replaceState({}, document.title, window.location.pathname);
          } catch (_) {
          }
          return;
        }
        const resolveDeepLinkTool = (rawSlug, rawToolId, rawSub) => {
          const norm = (s) => String(s || "").trim().toLowerCase();
          const slug = norm(rawSlug);
          const slugUnder = slug.replace(/-/g, "_");
          const dir = global.ONEORA_SEO_DIRECTORY && Array.isArray(global.ONEORA_SEO_DIRECTORY.tools) ? global.ONEORA_SEO_DIRECTORY.tools : [];
          if (slug) {
            const matchSeo = dir.find((t) => norm(t.slug) === slug);
            if (matchSeo && matchSeo.toolId && document.getElementById(matchSeo.toolId)) {
              return { id: matchSeo.toolId, sub: matchSeo.sub || "", cat: matchSeo.cat || "" };
            }
            const matchCat = TOOL_CATALOG.find((t) => {
              const nameSlug = norm(t.name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
              return norm(t.sub) === slug || norm(t.sub) === slugUnder || norm(t.id) === slug || nameSlug === slug;
            });
            if (matchCat && document.getElementById(matchCat.id)) {
              return { id: matchCat.id, sub: matchCat.sub || "", cat: matchCat.cat || "" };
            }
          }
          if (rawToolId && document.getElementById(rawToolId)) {
            return { id: rawToolId, sub: rawSub || "", cat: "" };
          }
          return null;
        };
        const applyHashOrQueryTool = () => {
          const h = String(window.location.hash || "").replace(/^#/, "");
          let slugParam = "";
          let subParam = "";
          let toolParam = "";
          if (h) {
            const hp = new URLSearchParams(h.indexOf("=") >= 0 ? h : ("tool=" + h));
            slugParam = hp.get("tool") || "";
            subParam = hp.get("sub") || "";
          }
          const qp = new URLSearchParams(window.location.search);
          if (!slugParam && qp.get("tool")) {
            toolParam = qp.get("tool") || "";
            subParam = subParam || qp.get("sub") || "";
            // Allow ?tool=<slug> as well
            slugParam = toolParam;
          }
          if (!slugParam && !toolParam) return false;
          const resolved = resolveDeepLinkTool(slugParam, toolParam, subParam);
          if (!resolved) return false;
          openSection(resolved.id, resolved.sub ? { sub: resolved.sub, fromCat: resolved.cat || undefined } : (resolved.cat ? { fromCat: resolved.cat } : {}));
          return true;
        };
        global.addEventListener("hashchange", () => {
          applyHashOrQueryTool();
        });
        if (applyHashOrQueryTool()) {
          return;
        }
        // Restore previous screen if Android recreated the Activity after camera, gallery, or Open With
        if (activeToolId === "homeDashboard") {
          const urOverlay = document.getElementById("oneoraUniversalReaderOverlay");
          const urOpen = Boolean(urOverlay && !urOverlay.classList.contains("hidden"));
          if (!urOpen) {
            let savedRaw = "";
            try {
              savedRaw = (global.sessionStorage && global.sessionStorage.getItem(NAV_RESTORE_KEY)) || localStorage.getItem(NAV_RESTORE_KEY) || "";
            } catch (_) {
            }
            if (savedRaw) {
              try {
                const saved = JSON.parse(savedRaw);
                if (saved && saved.sectionId && saved.sectionId !== "homeDashboard" && saved.ts && (Date.now() - Number(saved.ts) < 2 * 60 * 60 * 1000)) {
                  restoringNavState = true;
                  if (saved.sectionId === "pastelCategoryScreen" && saved.pastelCat) {
                    openPastelCategory(saved.pastelCat, { instant: true, transition: "none", silent: true });
                  } else if (document.getElementById(saved.sectionId)) {
                    openSection(saved.sectionId, {
                      sub: saved.sub || "",
                      fromCat: saved.fromCat || "",
                      originSection: saved.originSection || "",
                      transition: "none",
                      silent: true,
                      noAutoCam: true
                    });
                  }
                  restoringNavState = false;
                }
              } catch (_) {
                restoringNavState = false;
              }
            }
          }
        }
      } catch (e) {
        console.warn("Shortcut route check failed:", e);
      }
    }, 220);
    const persistActiveNavOnLeave = () => {
      if (activeToolId && activeToolId !== "homeDashboard") {
        saveNavRestoreState({
          sectionId: activeToolId,
          sub: activeToolSub,
          pastelCat: activePastelCat || "",
          fromCat: toolOriginCat || "",
          originSection: toolOriginSection || ""
        });
      }
    };
    window.addEventListener("pagehide", persistActiveNavOnLeave);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) persistActiveNavOnLeave();
    });
    // Live sync exact localized tool counts onto Home category cards
    syncHomeCategoryCardCounts();
  });
})(window);
