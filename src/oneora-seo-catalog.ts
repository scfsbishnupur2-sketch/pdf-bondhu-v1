import { SITE_CONFIG } from './site-config.ts';

export interface OneoraSeoFaq {
  q: string;
  a: string;
}

export interface OneoraSeoTool {
  slug: string;
  toolId: string;
  sub?: string;
  cat: 'pdf' | 'image' | 'office' | 'lifemoney' | 'india' | 'vault' | 'smarttools' | 'games';
  catLabel: string;
  name: string;
  shortTitle: string;
  description: string;
  offline: boolean;
  phonePreferred?: boolean;
  desktopNote?: string;
  highlights: string[];
  faqs: OneoraSeoFaq[];
}

export const ONEORA_CATEGORIES: Array<{
  key: OneoraSeoTool['cat'];
  label: string;
  accent: string;
  tint: string;
  desc: string;
}> = [
  { key: 'pdf', label: 'PDF Studio', accent: '#E11D48', tint: '#FFD6D6', desc: 'Read, scan, merge, split, compress, edit, sign & redact PDFs offline.' },
  { key: 'image', label: 'Photo Lab', accent: '#2563EB', tint: '#D6E8FF', desc: 'Passport photos, exact KB compressor, cropper, converter & offline OCR.' },
  { key: 'office', label: 'Work Desk', accent: '#059669', tint: '#CFF3E2', desc: 'Bangla Unicode-Bijoy, Excel helper, CSV viewer, spreadsheet cleaner & ZIP.' },
  { key: 'lifemoney', label: 'Everyday Hub', accent: '#D97706', tint: '#FFE7C2', desc: 'Khata ledger, expense manager, SIP/Gold/EMI, planner, WhatsApp & Health.' },
  { key: 'india', label: 'Bharat Desk', accent: '#CA8A04', tint: '#FFF1A8', desc: 'Land & plot area converter, application letters & verified govt checklists.' },
  { key: 'vault', label: 'Private Vault', accent: '#5B3FD0', tint: '#E4D9FF', desc: 'AES-256 encrypted document & password vault, PIN safety & ONEORA AI.' },
  { key: 'smarttools', label: 'Smart Lab', accent: '#0891B2', tint: '#CCF2F4', desc: 'Photo ruler, unit converter, compass, sound meter, color detector & GPS cam.' },
  { key: 'games', label: 'Play Zone', accent: '#DB2777', tint: '#FBD6EE', desc: '11 offline mini-games including 2048, Cricket Scorer, Tic Tac Toe & Wheel.' },
];

type RawToolSeed = {
  slug: string;
  toolId: string;
  sub?: string;
  cat: OneoraSeoTool['cat'];
  name: string;
  description: string;
  offline?: boolean;
  phonePreferred?: boolean;
  desktopNote?: string;
  highlights?: string[];
  faqs?: OneoraSeoFaq[];
};

const CAT_LABELS: Record<OneoraSeoTool['cat'], string> = {
  pdf: 'PDF Studio',
  image: 'Photo Lab',
  office: 'Work Desk',
  lifemoney: 'Everyday Hub',
  india: 'Bharat Desk',
  vault: 'Private Vault',
  smarttools: 'Smart Lab',
  games: 'Play Zone',
};

const RAW_TOOLS: RawToolSeed[] = [
  // PDF Studio
  {
    slug: 'document-reader',
    toolId: 'pdfReaderTool',
    cat: 'pdf',
    name: 'All-Document Reader',
    description: 'Read PDF, Word (DOCX), Excel (XLSX/CSV), PowerPoint (PPTX), photos, and ZIP archives offline with night mode, sepia mode, and instant search.',
    highlights: ['Opens PDF, DOCX, XLSX, CSV, PPTX, TXT & ZIP locally', 'Wide desktop reading & big spreadsheet view', 'Zero ads and zero cloud uploads'],
  },
  {
    slug: 'document-scanner',
    toolId: 'pdfScanner',
    cat: 'pdf',
    name: 'Document Scanner',
    description: 'Scan documents, bills, ID cards, and books into crisp multi-page PDFs with auto 4-corner crop, original color preservation, and optional Magic Color.',
    phonePreferred: true,
    desktopNote: 'On desktop, drag-and-drop photos or use a connected webcam to crop, enhance, and export clean PDFs.',
    highlights: ['Auto 4-corner document edge detection', 'Original Color, Magic Color, Grayscale & B&W filters', 'Multi-page PDF export 100% offline'],
  },
  {
    slug: 'compress-pdf',
    toolId: 'pdfCompress',
    cat: 'pdf',
    name: 'Compress PDF',
    description: 'Shrink any PDF to an exact KB or MB target size locally in your browser without uploading private files to external servers.',
    highlights: ['Target exact KB/MB sizes for exam & govt portals', 'Fine-tune DPI and JPEG quality offline', 'Works on large multi-page PDFs with zero size cap'],
  },
  {
    slug: 'increase-pdf-size',
    toolId: 'pdfIncreaseSize',
    cat: 'pdf',
    name: 'Increase PDF Size',
    description: 'Pad any PDF up to an exact KB or MB target size offline without altering a single page, then verify validity automatically.',
    highlights: ['Presets for 100 KB, 200 KB, 500 KB, 1 MB & custom targets', 'Pages stay 100% untouched with valid invisible stream padding', 'Automatic re-open & page-count verification offline'],
  },
  {
    slug: 'merge-pdf',
    toolId: 'pdfMerge',
    cat: 'pdf',
    name: 'Merge PDF',
    description: 'Combine two or more PDF documents into one clean, ordered PDF file completely offline on desktop or mobile.',
    highlights: ['Drag-and-drop unlimited PDF files', 'Reorder pages and files before merging', '100% local processing — documents never leave your device'],
    faqs: [
      { q: 'Does Merge PDF upload my files to a server?', a: 'No. ONEORA merges PDFs directly inside your browser using local offline libraries, so bank statements and IDs stay completely private.' },
      { q: 'Is there a file count or size limit?', a: 'There is no artificial server upload limit. You can combine multiple PDFs as fast as your device memory allows.' },
      { q: 'Does Merge PDF work offline on Windows, Mac, and Android?', a: 'Yes. Once ONEORA is loaded or installed as a PWA, Merge PDF works even in airplane mode.' },
    ],
  },
  {
    slug: 'split-pdf',
    toolId: 'pdfSplit',
    cat: 'pdf',
    name: 'Split PDF',
    description: 'Extract specific pages or custom page ranges from any PDF into a lightweight new document offline.',
    highlights: ['Extract ranges like 1-3, 5, 8-10', 'Instant offline download', 'Preserves original text and vector quality'],
  },
  {
    slug: 'edit-pdf',
    toolId: 'pdfEdit',
    cat: 'pdf',
    name: 'Edit PDF',
    description: 'Add text, whiteout, highlights, freehand drawings, and images onto any PDF page locally.',
    highlights: ['Text boxes, highlighter, whiteout & image stamps', 'Visual page canvas with zoom', 'Saves clean flattened PDF locally'],
  },
  {
    slug: 'organize-pdf',
    toolId: 'pdfOrganize',
    cat: 'pdf',
    name: 'Organize PDF',
    description: 'Rotate, reorder, or delete individual PDF pages visually with drag-and-drop thumbnails.',
    highlights: ['Visual thumbnail grid for all pages', 'Rotate 90°/180°, reorder, or remove pages', 'Zero quality loss on untouched pages'],
  },
  {
    slug: 'watermark-pdf',
    toolId: 'pdfWatermark',
    cat: 'pdf',
    name: 'Watermark PDF',
    description: 'Stamp custom diagonal text watermarks, headers, footers, and page numbers across your PDF offline.',
    highlights: ['Custom text, opacity, angle & size', 'Automatic page numbering', 'Instant local export'],
  },
  {
    slug: 'sign-pdf',
    toolId: 'pdfSign',
    cat: 'pdf',
    name: 'Sign PDF',
    description: 'Draw or upload your signature and attest PDF pages cleanly offline with drag placement.',
    highlights: ['Draw smoothly with mouse, trackpad, or touch', 'Upload transparent signature PNG', 'Place & resize on any page'],
  },
  {
    slug: 'verify-pdf-signature',
    toolId: 'pdfSigVerify',
    cat: 'pdf',
    name: 'Verify PDF Signature',
    description: 'Inspect digital signature metadata and certificate details on e-Aadhaar, PAN, and government PDFs offline.',
    highlights: ['Reads embedded PDF signature dictionaries locally', 'Generates printable verification summary', 'Zero document upload'],
  },
  {
    slug: 'lock-unlock-pdf',
    toolId: 'pdfSecurityTool',
    cat: 'pdf',
    name: 'Lock / Unlock PDF',
    description: 'Protect sensitive PDFs with a password or unlock authorized PDFs you own completely offline.',
    highlights: ['Local password protection & removal', 'Never transmits your password over the internet', 'Works on bank & utility statements'],
  },
  {
    slug: 'pdf-to-images',
    toolId: 'pdfToImgTool',
    cat: 'pdf',
    name: 'PDF to Images',
    description: 'Convert PDF pages into crisp HD JPG or lossless PNG images and download individually or as a ZIP archive.',
    highlights: ['Select DPI and JPG/PNG output format', 'Bulk download all pages in one ZIP', 'Runs locally in browser'],
  },
  {
    slug: 'compare-pdfs',
    toolId: 'pdfCompareTool',
    cat: 'pdf',
    name: 'Compare PDFs',
    description: 'Side-by-side visual comparison and text difference checker for two versions of a PDF document.',
    highlights: ['Side-by-side desktop view', 'Highlights text additions and deletions', 'Private local comparison'],
  },
  {
    slug: 'repair-pdf',
    toolId: 'pdfRepair',
    cat: 'pdf',
    name: 'Repair PDF',
    description: 'Rescue damaged PDFs by rebuilding broken XRef tables and recovering readable pages locally.',
    highlights: ['Reconstructs corrupted PDF structure', 'Recovers accessible pages into a fresh PDF', '100% offline rescue'],
  },
  {
    slug: 'text-to-pdf',
    toolId: 'textToPdf',
    cat: 'pdf',
    name: 'Text to PDF',
    description: 'Turn letters, notes, and applications into clean formatted A4 PDF documents offline.',
    highlights: ['Clean A4 typography and margins', 'Supports English, Bengali & Hindi text', 'Instant PDF download or print'],
  },
  {
    slug: 'pdf-metadata',
    toolId: 'pdfMetadataTool',
    cat: 'pdf',
    name: 'PDF Metadata Editor',
    description: 'View and edit PDF Title, Author, Subject, Keywords, and Producer properties locally.',
    highlights: ['Inspect hidden PDF metadata fields', 'Strip or update author & title tags', 'Offline local rewrite'],
  },
  {
    slug: 'document-templates',
    toolId: 'oneoraCompanionTab',
    sub: 'doctemplates',
    cat: 'pdf',
    name: 'Document Templates Studio',
    description: 'Create print-ready Resumes/CVs, GST Invoices, Quotations, and Official Letters as A4 PDFs offline.',
    highlights: ['Resume, GST Invoice, Quotation & Letter templates', 'Live preview & clean A4 PDF export', 'Saved locally on device'],
  },
  {
    slug: 'redact-pdf-pro',
    toolId: 'oneoraExtrasTab',
    cat: 'pdf',
    name: 'Redact PDF & Pro Extras',
    description: 'Permanently black out confidential details via raster-flattened PDF redaction, plus collage, world clock, and expiry alerts.',
    highlights: ['Permanent raster-flattened redaction (text cannot be copied)', 'Photo collage & background color tools', 'Offline utility suite'],
  },

  // Photo Lab
  {
    slug: 'passport-photo-maker',
    toolId: 'passportMaker',
    cat: 'image',
    name: 'Passport Photo Maker',
    description: 'Create 35×45mm India Passport, PAN, Visa, and Stamp photos with printable A4 and 4×6 sheets offline.',
    highlights: ['India Passport, PAN, Visa & custom mm presets', 'Printable multi-photo A4 & 4×6 sheets', 'Background color & border controls'],
  },
  {
    slug: 'image-kb-reducer',
    toolId: 'imageCompress',
    cat: 'image',
    name: 'Image KB Size Reducer',
    description: 'Compress JPG, PNG, and WebP photos to exact 20KB, 50KB, 100KB, or custom file sizes for exam and government forms.',
    highlights: ['Exact target KB presets (20KB, 50KB, 100KB, 200KB)', 'Live before/after size comparison', 'Runs 100% offline'],
  },
  {
    slug: 'increase-image-size',
    toolId: 'imageIncreaseSize',
    cat: 'image',
    name: 'Increase Image Size',
    description: 'Increase JPG, PNG, or WebP photo file size to an exact KB or MB target using spec-valid metadata while keeping the picture identical.',
    highlights: ['Presets for 100 KB, 200 KB, 500 KB, 1 MB & custom targets', 'Valid JPEG COM, PNG tEXt & WebP XMP metadata padding', 'Live preview & verified identical decode offline'],
  },
  {
    slug: 'images-to-pdf',
    toolId: 'imgToPdf',
    cat: 'image',
    name: 'Images to PDF',
    description: 'Convert multiple JPG, PNG, and WebP photos into a clean, ordered A4 or fit-to-image PDF offline.',
    highlights: ['Drag-and-drop multiple photos at once', 'Reorder pages & choose A4 or auto margins', 'Instant offline PDF export'],
  },
  {
    slug: 'signature-resizer',
    toolId: 'imgResize',
    cat: 'image',
    name: 'Signature & ID Photo Resizer',
    description: 'Resize photos and signatures to exact pixel dimensions and KB limits for PAN, SSC, UPSC, and job forms.',
    highlights: ['Built-in PAN, SSC, UPSC & Rail form presets', 'Exact width × height pixels + KB cap', 'Private offline processing'],
  },
  {
    slug: 'id-card-maker',
    toolId: 'idCardMaker',
    cat: 'image',
    name: 'ID Card 2-in-1 A4 Maker',
    description: 'Place front and back sides of Aadhaar, PAN, Voter ID, or Driving License neatly on one printable A4 PDF page.',
    highlights: ['Standard CR80 credit-card scale on A4', 'Crop & align front + back cleanly', 'Zero upload — stays on your device'],
  },
  {
    slug: 'image-cropper',
    toolId: 'imgCropTool',
    cat: 'image',
    name: 'Image Cropper',
    description: 'Crop, rotate, and flip photos with exact aspect ratios (Free, 1:1, 4:3, 16:9, Passport) offline.',
    highlights: ['Precision crop box with aspect ratio locks', '90° rotate & horizontal/vertical flip', 'Instant PNG/JPG export'],
  },
  {
    slug: 'image-converter',
    toolId: 'imgConvert',
    cat: 'image',
    name: 'Image Format Converter',
    description: 'Convert images seamlessly between JPG, PNG, and WebP formats offline with adjustable quality.',
    highlights: ['Batch-friendly JPG, PNG & WebP conversion', 'Quality slider & transparent background handling', 'No internet needed'],
  },
  {
    slug: 'offline-ocr',
    toolId: 'ocrScanner',
    cat: 'image',
    name: 'Offline Bengali & English OCR',
    description: 'Extract editable text from photos and scanned PDFs in English and Bengali (বাংলা) completely offline using bundled Tesseract data.',
    highlights: ['Bundled English + Bengali traineddata (zero CDN)', 'One-tap send extracted Bengali text to Bijoy converter', 'Works in airplane mode'],
  },
  {
    slug: 'social-image-resizer',
    toolId: 'oneoraSocialTool',
    sub: 'social_img',
    cat: 'image',
    name: 'Social Image Resizer',
    description: 'Resize and compress images for WhatsApp DP, Status, Instagram Posts, YouTube Thumbnails, and Facebook Covers offline.',
    highlights: ['Ready presets for WhatsApp, Instagram, YouTube & Facebook', 'Smart aspect crop & KB optimization', '100% local processing'],
  },

  // Work Desk
  {
    slug: 'unicode-bijoy-converter',
    toolId: 'oneoraOfficeProTool',
    sub: 'bangla_convert',
    cat: 'office',
    name: 'Bangla Unicode ↔ Bijoy Converter',
    description: 'Convert Bengali text accurately between Unicode (Avro) and Bijoy ANSI (SutonnyMJ) completely offline with conversion history.',
    highlights: ['Two-way Unicode (Avro) ↔ Bijoy (SutonnyMJ)', 'Handles juktakkhor, reph & kar ordering cleanly', 'Saved local conversion history'],
  },
  {
    slug: 'excel-helper',
    toolId: 'oneoraOfficeProTool',
    sub: 'excel_helper',
    cat: 'office',
    name: 'Excel Helper & Formula Builder',
    description: 'Inspect spreadsheet column stats, run 1-tap SUM/AVG/Sort/Clean, and build Excel formulas (VLOOKUP, IF, SUMIF) offline.',
    highlights: ['Wide desktop spreadsheet grid & instant stats', 'Interactive SUM, AVERAGE, IF & VLOOKUP builder', 'Exports clean XLSX & CSV'],
  },
  {
    slug: 'excel-merger',
    toolId: 'excelMerge',
    cat: 'office',
    name: 'Excel & CSV Merger',
    description: 'Combine multiple Excel (.xlsx/.xls) and CSV spreadsheets into one unified workbook offline.',
    highlights: ['Merge multiple sheets or stack rows cleanly', 'Handles XLSX, XLS & CSV', 'Zero cloud upload'],
  },
  {
    slug: 'excel-cleaner',
    toolId: 'excelCleaner',
    cat: 'office',
    name: 'Excel Duplicate Cleaner',
    description: 'Remove duplicate rows and tidy up messy Excel and CSV tables automatically in your browser.',
    highlights: ['Detects and removes exact duplicate rows', 'Shows before/after row count summary', 'Exports cleaned XLSX immediately'],
  },
  {
    slug: 'pdf-to-excel',
    toolId: 'pdfToExcel',
    cat: 'office',
    name: 'PDF to Excel Converter',
    description: 'Extract text lines and structured tables from PDF statements into editable Excel (.xlsx) spreadsheets offline.',
    highlights: ['Parses PDF rows & columns locally', 'Downloads real .xlsx file', 'Ideal for invoices & bank tables'],
  },
  {
    slug: 'csv-viewer',
    toolId: 'csvViewerTool',
    cat: 'office',
    name: 'CSV & Spreadsheet Viewer',
    description: 'Preview, search, and filter large CSV and Excel spreadsheets in a comfortable wide desktop table and convert CSV to XLSX.',
    highlights: ['Large desktop sticky-header table view', 'Instant filter & CSV ↔ Excel conversion', '100% offline'],
  },
  {
    slug: 'zip-studio',
    toolId: 'zipStudioTool',
    cat: 'office',
    name: 'ZIP Creator & Extractor',
    description: 'Compress multiple files into a single ZIP archive or inspect and extract ZIP contents locally.',
    highlights: ['Drag-and-drop files to create ZIP', 'Browse & extract individual files from archives', 'No server upload'],
  },

  // Everyday Hub
  {
    slug: 'money-manager',
    toolId: 'oneoraMoneyTab',
    cat: 'lifemoney',
    name: 'Money & Expense Manager',
    description: 'Track daily expenses, income, monthly budgets, bills, and savings goals offline with PDF, Excel, and CSV report exports.',
    highlights: ['15 categories, 5 payment modes & budget progress', '6-month cashflow charts', 'One-click PDF, Excel & CSV reports'],
  },
  {
    slug: 'khata-udhar',
    toolId: 'oneoraMoneyTab',
    sub: 'khata',
    cat: 'lifemoney',
    name: 'Khata / Udhar Ledger',
    description: 'Manage customer and supplier দিলাম / পেলাম credit-debit balances offline with WhatsApp reminders and PDF party statements.',
    highlights: ['Track customer & supplier Udhar balances', 'WhatsApp payment reminder links', 'Printable A4 PDF ledger statements'],
  },
  {
    slug: 'sip-lumpsum-calculator',
    toolId: 'calcSipScreen',
    cat: 'lifemoney',
    name: 'SIP & Lumpsum Calculator',
    description: 'Calculate mutual fund SIP and Lumpsum wealth growth with annual step-up, inflation adjustment, and year-by-year schedules.',
    highlights: ['Monthly SIP + Lumpsum + annual Step-Up', 'Inflation-adjusted real value calculation', 'Year-wise growth breakdown table'],
  },
  {
    slug: 'gold-price-calculator',
    toolId: 'calcGoldScreen',
    cat: 'lifemoney',
    name: 'Gold Jewellery Price Calculator',
    description: 'Calculate 24K/22K/18K gold jewellery cost using Gram or traditional Bengali Vori/Ana/Roti weight, making charges, and 3% GST.',
    highlights: ['Supports Gram and Vori / Ana / Roti / Point', '24K, 22K, 18K purity with making charge & 3% GST', 'Instant itemized billing summary'],
  },
  {
    slug: 'loan-emi-calculator',
    toolId: 'calcEmiScreen',
    cat: 'lifemoney',
    name: 'Loan & EMI Calculator',
    description: 'Compute Home, Car, and Personal Loan monthly EMIs, prepayment interest savings, and full amortization schedules offline.',
    highlights: ['Accurate EMI, total interest & payoff breakdown', 'Prepayment savings simulator', 'Printable amortization schedule'],
  },
  {
    slug: 'gst-discount-calculator',
    toolId: 'calcGstScreen',
    cat: 'lifemoney',
    name: 'GST & Discount Calculator',
    description: 'Add or remove GST (CGST/SGST/IGST) at 5%/12%/18%/28% and calculate stacked retail discounts offline.',
    highlights: ['Add-GST & Remove-GST reverse calculation', 'Automatic CGST + SGST split', 'Stacked coupon discount math'],
  },
  {
    slug: 'option-brokerage-calculator',
    toolId: 'calcBrokerageScreen',
    cat: 'lifemoney',
    name: 'NSE/BSE Option Brokerage Calculator',
    description: 'Calculate F&O option brokerage, STT, exchange charges, GST, breakeven points, and scalping risk-reward offline.',
    highlights: ['Nifty, BankNifty, Sensex & custom lot sizes', 'Complete statutory charge & breakeven math', 'Position sizing & risk-reward planner'],
  },
  {
    slug: 'loan-comparison',
    toolId: 'calcLoanCompareScreen',
    cat: 'lifemoney',
    name: 'Loan Comparison Calculator',
    description: 'Compare two Home, Car, or Personal Loan offers side by side offline to find the lowest monthly EMI and maximum total interest savings.',
    highlights: ['Side-by-side Loan A vs Loan B comparison', 'Instant monthly EMI & total interest savings winner', 'Printable PDF summary & copy offline'],
  },
  {
    slug: 'life-planner',
    toolId: 'oneoraPlannerTab',
    cat: 'lifemoney',
    name: 'Daily Life Planner',
    description: 'Organize your calendar with Indian holidays, date notes, reminders, daily tasks, and habit streaks offline.',
    highlights: ['Interactive calendar with Indian holidays', 'Reminders, tasks, notes & habit streaks', 'Optional owner-only cloud backup'],
  },
  {
    slug: 'life-plus-hub',
    toolId: 'oneoraCompanionTab',
    sub: 'lifeplus',
    cat: 'lifemoney',
    name: 'Life+ Hub',
    description: 'Keep shopping lists, birthday & anniversary countdowns, and daily morning/evening routines organized offline.',
    highlights: ['Checkable grocery & shopping lists', 'Birthday & event countdowns', 'Custom daily routine builder'],
  },
  {
    slug: 'health-fitness',
    toolId: 'oneoraHealthTool',
    sub: 'bmi',
    cat: 'lifemoney',
    name: 'Health & Fitness Hub (BMI, BMR & Water)',
    description: 'Calculate BMI, BMR/daily calorie targets, and track daily water intake linked directly to ONEORA Reminders.',
    highlights: ['BMI calculator (metric & imperial) with history', 'Mifflin-St Jeor BMR & TDEE daily calorie breakdown', 'Water tracker synced with ONEORA Reminders (Not medical advice)'],
  },
  {
    slug: 'wellness-hub',
    toolId: 'oneoraCompanionTab',
    sub: 'lifestyle',
    cat: 'lifemoney',
    name: 'Wellness Hub',
    description: 'Log exercise sessions, sleep notes, medicine schedules, and personal wellness goals privately on your device.',
    highlights: ['Private offline exercise & sleep logs', 'Medicine tracking & personal goals', 'Zero third-party health tracking'],
  },
  {
    slug: 'daily-calculators',
    toolId: 'calcHubScreen',
    cat: 'lifemoney',
    name: 'Calculators Hub (12 Offline Calculators)',
    description: 'All-in-one EMI, SIP, Lumpsum, Gold, GST, Discount, Percentage, Age, Scientific, Brokerage, Risk-Reward & Loan Comparison calculators offline.',
    highlights: ['12 dedicated calculator screens in a 2-column hub', 'Keyboard-friendly on desktop', 'Works completely offline'],
  },
  {
    slug: 'unit-electricity-converters',
    toolId: 'convHubScreen',
    cat: 'lifemoney',
    name: 'Unit & Electricity Bill Converter',
    description: 'Convert Length, Weight, Area, Volume, Temperature, Speed, Time, Data, Currency and estimate monthly home electricity bills offline.',
    highlights: ['10 dedicated converter screens', 'Appliance kWh & tariff bill estimator', 'Zero internet required'],
  },
  {
    slug: 'notes',
    toolId: 'toolNotesScreen',
    cat: 'lifemoney',
    name: 'Offline Notes',
    description: 'Write, color-tag, pin, search, and export notes directly to A4 PDF offline on your phone or browser.',
    highlights: ['Pin & color-code private notes locally', 'Export notes directly to PDF', '100% offline storage'],
  },
  {
    slug: 'todo-list',
    toolId: 'toolTodoScreen',
    cat: 'lifemoney',
    name: 'Daily To-Do List',
    description: 'Manage your daily tasks and check off completed items privately offline with zero account required.',
    highlights: ['Fast single-tap task entry', 'Persistent offline checklist', 'Zero cloud tracking'],
  },
  {
    slug: 'shopping-list',
    toolId: 'toolShoppingScreen',
    cat: 'lifemoney',
    name: 'Grocery & Shopping List',
    description: 'Track market items, quantities, and itemized prices offline with an instant running budget total.',
    highlights: ['Live running total in INR (₹)', 'Quick check-off at the market', 'Saved privately on device'],
  },
  {
    slug: 'timer-stopwatch',
    toolId: 'toolTimerScreen',
    cat: 'lifemoney',
    name: 'Timer & Stopwatch',
    description: 'Run a precision stopwatch or countdown timer with alarm alert offline in your browser or mobile app.',
    highlights: ['Accurate lap-ready stopwatch & countdown timer', 'Built-in alert chime', 'Works 100% offline'],
  },
  {
    slug: 'reminders',
    toolId: 'toolRemindersScreen',
    cat: 'lifemoney',
    name: 'Daily Reminders',
    description: 'Set timed medicine, bill, EMI, and daily alerts stored privately on your device offline.',
    highlights: ['Local timed alerts stored on device', 'Works seamlessly with notification permissions', 'Private & offline'],
  },
  {
    slug: 'notes-timer-hub',
    toolId: 'toolNotesScreen',
    cat: 'lifemoney',
    name: 'Quick Notes, To-Do & Timer',
    description: 'Take instant offline notes, manage checklists, track shopping budgets, set reminders, and run a precision stopwatch or timer.',
    highlights: ['Separate Notes, To-Do, Shopping, Timer & Reminders', 'Export notes directly to PDF', 'Saved automatically in device storage'],
  },
  {
    slug: 'qr-speed-tools',
    toolId: 'qrSpeedHubScreen',
    cat: 'lifemoney',
    name: 'QR Tools & Scanner',
    description: 'Generate high-contrast QR codes for links, UPI, and Wi-Fi, scan QR codes from camera or images, or test download speed.',
    highlights: ['Dedicated QR Scanner, QR Maker & Speed Test screens', 'Scan from image file on desktop or camera on phone', 'Download crisp PNG QR codes'],
  },
  {
    slug: 'direct-whatsapp',
    toolId: 'oneoraSocialTool',
    sub: 'wa_direct',
    cat: 'lifemoney',
    name: 'Direct WhatsApp Message',
    description: 'Start a WhatsApp chat with any phone number without saving it to your contacts, plus reusable quick templates and QR chat links.',
    highlights: ['Message unsaved numbers via official wa.me link', 'Country code selector & quick message templates', 'Generate scannable WhatsApp chat QR'],
  },
  {
    slug: 'ai-caption-bio',
    toolId: 'oneoraSocialTool',
    sub: 'ai_social',
    cat: 'lifemoney',
    name: 'AI Caption, Bio & Hashtags',
    description: 'Generate engaging English, Bengali, and Banglish captions, social bios, and hashtags with built-in offline templates.',
    offline: false,
    highlights: ['Offline starter templates + optional AI generation', 'Supports English, Bengali & Banglish tone', 'One-click copy for Instagram, Facebook & YouTube'],
  },
  {
    slug: 'bengali-voice-typing',
    toolId: 'oneoraVoiceHelperTool',
    sub: 'voice_notes',
    cat: 'lifemoney',
    name: 'Bengali & Multilingual Voice Typing',
    description: 'Dictate notes using speech-to-text in Bengali, English, and Hindi, read text aloud, and save drafts locally.',
    highlights: ['Supports বাংলা, English & हिन्दी speech recognition', 'Built-in Text-to-Speech playback', 'Save & copy transcripts offline'],
  },
  {
    slug: 'offline-reminders',
    toolId: 'oneoraVoiceHelperTool',
    sub: 'quick_reminders',
    cat: 'lifemoney',
    name: 'Quick Offline Reminders',
    description: 'Create quick medicine, bill, EMI, and call reminders synced seamlessly with ONEORA Daily Life Planner.',
    highlights: ['One-tap presets for Medicine, Bills & Calls', 'Synced with Life Planner alerts', 'Works completely offline'],
  },
  {
    slug: 'internet-speed-test',
    toolId: 'oneoraUtilitiesSafetyTool',
    sub: 'speed_test',
    cat: 'lifemoney',
    name: 'Internet Speed Test',
    description: 'Measure real Ping, Jitter, Download, and Upload Mbps directly against the ONEORA server with local history.',
    offline: false,
    highlights: ['Real Ping, Jitter, Download & Upload measurement', 'Saves local test history for comparison', 'Zero ad clutter'],
  },

  // Bharat Desk
  {
    slug: 'land-plot-area-converter',
    toolId: 'oneoraUtilitiesSafetyTool',
    sub: 'land_converter',
    cat: 'india',
    name: 'Indian Land & Plot Area Converter',
    description: 'Convert Bigha, Katha, Shatak/Decimal, Chhatak, Acre, and Sq Ft (West Bengal, Assam, Bihar & standard) plus 4-side Amin plot valuation.',
    highlights: ['West Bengal, Assam, Bihar & custom state Bigha/Katha', '4-side irregular Amin plot area & price valuation', '100% offline'],
  },
  {
    slug: 'letter-application-drafts',
    toolId: 'oneoraVoiceHelperTool',
    sub: 'letter_drafts',
    cat: 'india',
    name: 'Bengali & English Letter Drafts',
    description: 'Generate Bengali (দরখাস্ত) and English school leave, bank KYC, job, and civic complaint letters and export clean A4 PDFs.',
    highlights: ['Ready Bengali & English formal letter templates', 'Fill names/dates and download A4 PDF', 'Works completely offline'],
  },
  {
    slug: 'india-essentials-portals',
    toolId: 'indiaEssentials',
    cat: 'india',
    name: 'Bharat Desk & Checklists',
    description: 'Verified official government portal directory and offline document checklists for PAN, Aadhaar, Voter ID, Passport, and Scholarships.',
    highlights: ['Official verified .gov.in directory', 'Offline checklists for PAN, Aadhaar & Passport', 'Zero deceptive third-party links'],
  },

  // Private Vault
  {
    slug: 'document-vault',
    toolId: 'documentCenter',
    cat: 'vault',
    name: 'AES-256 Encrypted Document Vault',
    description: 'Organize important documents in local folders protected by PIN and AES-256-GCM encryption directly on your device.',
    highlights: ['Zero-cloud AES-256 local encryption', 'PIN lock & organized document folders', 'Full local backup export'],
  },
  {
    slug: 'password-vault',
    toolId: 'documentCenter',
    sub: 'passwords',
    cat: 'vault',
    name: 'AES-256 Password Vault',
    description: 'Store sensitive logins and secure notes encrypted locally with zero plaintext ever written to disk or sent online.',
    highlights: ['AES-256 encrypted storage in IndexedDB', 'Instant search & one-tap copy', '100% offline privacy'],
  },
  {
    slug: 'password-pin-generator',
    toolId: 'oneoraUtilitiesSafetyTool',
    sub: 'password_safety',
    cat: 'vault',
    name: 'Password & PIN Generator',
    description: 'Generate cryptographically random passwords, memorable passphrases, and secure PINs using Web Crypto API offline.',
    highlights: ['Uses browser crypto.getRandomValues()', 'Passphrase, PIN & entropy strength checker', 'Never transmits generated secrets'],
  },
  {
    slug: 'oneora-ai-assistant',
    toolId: 'oneoraAiTab',
    cat: 'vault',
    name: 'ONEORA Multilingual AI Assistant',
    description: 'Chat, summarize attached documents, draft letters, and ask questions in English, Bengali (বাংলা), and Hindi (हिन्दी).',
    offline: false,
    highlights: ['Natural English, Bengali & Hindi responses', 'Attach PDF/text context for quick Q&A', 'Optional — all core tools stay offline'],
  },

  // Smart Lab
  {
    slug: 'measure',
    toolId: 'oneoraMeasureTool',
    sub: 'photo',
    cat: 'smarttools',
    name: 'Photo Ruler & Measure Suite',
    description: 'Measure lengths, perimeters, areas, and angles directly on any photo using a credit card, coin, or A4 reference calibration.',
    desktopNote: 'Photo Ruler, Volume Helper, and Unit Converter Pro work smoothly with mouse and keyboard on desktop. Tilt-based Height & Bubble Level are designed for phones.',
    highlights: ['Calibrate with credit card, coin, A4, or custom length', 'Draw Line, Polyline, Polygon, Rectangle, Circle & Angle', 'Save & share annotated measurement images'],
  },
  {
    slug: 'height-distance-measure',
    toolId: 'oneoraMeasureTool',
    sub: 'height',
    cat: 'smarttools',
    name: 'Height & Distance Estimator',
    description: 'Estimate distance and object height using camera aiming and phone tilt trigonometry (camera/sensor based, not ARCore).',
    phonePreferred: true,
    desktopNote: 'Requires a mobile orientation sensor (accelerometer/gyroscope). Install ONEORA on your phone to use camera tilt aiming.',
    highlights: ['Top & bottom crosshair aiming', 'Uses eye height + tilt angle trigonometry', 'Honest accuracy tips included'],
  },
  {
    slug: 'screen-ruler-level',
    toolId: 'oneoraMeasureTool',
    sub: 'ruler',
    cat: 'smarttools',
    name: 'Screen Ruler, Level & Angle Meter',
    description: 'Card-calibrated on-screen cm/inch ruler, 2-axis bubble spirit level, and protractor inclinometer offline.',
    phonePreferred: true,
    desktopNote: 'Screen Ruler can be calibrated on any monitor using a standard credit/debit card. Bubble Level & Inclinometer require mobile motion sensors.',
    highlights: ['Card-calibrated cm & inch on-screen ruler', '2-axis spirit bubble level', 'Live angle inclinometer'],
  },
  {
    slug: 'volume-helper',
    toolId: 'oneoraMeasureTool',
    sub: 'volume',
    cat: 'smarttools',
    name: '3D Volume & Surface Area Helper',
    description: 'Compute exact volume, liters, and surface area for Cuboids, Cubes, Cylinders, and Spheres offline.',
    highlights: ['Cuboid, Cube, Cylinder & Sphere calculators', 'Converts seamlessly to liters & cubic units', 'Fast keyboard entry on desktop'],
  },
  {
    slug: 'unit-converter-pro',
    toolId: 'oneoraMeasureTool',
    sub: 'units',
    cat: 'smarttools',
    name: 'Unit Converter Pro',
    description: 'Convert Length, Area, Weight, Volume, Temperature, Speed, Pressure, Energy, Data, Fuel, Cooking, Shoe Sizes, and Currency offline — showing all units at once.',
    highlights: ['Basic, Living, Science & Misc tabs', 'Shows every target unit simultaneously', 'Pin favourite units for instant access'],
  },
  {
    slug: 'compass',
    toolId: 'oneoraSensorsTool',
    sub: 'compass',
    cat: 'smarttools',
    name: 'Compass',
    description: 'Precision SVG compass dial showing magnetic heading in degrees, N/E/S/W direction, tilt bubble, and bearing lock.',
    phonePreferred: true,
    desktopNote: 'Requires a mobile magnetometer/compass sensor. Install ONEORA on your smartphone for live compass readings.',
    highlights: ['Smooth 360° SVG compass dial', 'Tilt level indicator & bearing lock', 'Screenshot capture'],
  },
  {
    slug: 'metal-detector',
    toolId: 'oneoraSensorsTool',
    sub: 'metal',
    cat: 'smarttools',
    name: 'Metal Detector (µT)',
    description: 'Measure surrounding magnetic field strength in microtesla (µT) with a live radial gauge, signal graph, beep, and vibration alert.',
    phonePreferred: true,
    desktopNote: 'Requires a smartphone magnetometer sensor. Open ONEORA on your phone to detect magnetic field changes.',
    highlights: ['Live microtesla (µT) radial gauge & waveform', 'Adjustable threshold audio beep & haptic pulse', 'Works offline'],
  },
  {
    slug: 'sound-meter',
    toolId: 'oneoraSensorsTool',
    sub: 'sound',
    cat: 'smarttools',
    name: 'Sound Meter (dB)',
    description: 'Measure approximate ambient sound levels in decibels (dB) via microphone with current, min, average, max, live graph, and calibration offset.',
    desktopNote: 'Works on desktop and laptops with any connected microphone once mic permission is granted.',
    highlights: ['Live approximate dB gauge & scrolling graph', 'Current, Min, Avg & Max tracking', 'Saved calibration offset'],
  },
  {
    slug: 'light-meter',
    toolId: 'oneoraSensorsTool',
    sub: 'light',
    cat: 'smarttools',
    name: 'Light Meter (Lux)',
    description: 'Estimate illuminance in lux and foot-candles via ambient light sensor or camera brightness estimation offline.',
    phonePreferred: true,
    desktopNote: 'Uses an ambient light sensor on supported devices or falls back to webcam brightness estimation on desktop.',
    highlights: ['Logarithmic lux SVG dial', 'AmbientLightSensor + camera luma fallback', 'Lighting reference guide'],
  },
  {
    slug: 'flashlight',
    toolId: 'oneoraSensorsTool',
    sub: 'flashlight',
    cat: 'smarttools',
    name: 'Flashlight, SOS & Strobe',
    description: 'Control rear LED torch, international SOS Morse signal, adjustable 1–10Hz strobe, and bright screen light mode.',
    phonePreferred: true,
    desktopNote: 'Desktop computers do not have a rear camera LED flash, so ONEORA automatically switches to bright full-screen Light & SOS mode.',
    highlights: ['Rear LED torch (Android/supported browsers)', 'International SOS Morse & 1–10Hz strobe', 'Clean Screen Light fallback'],
  },
  {
    slug: 'magnifier',
    toolId: 'oneoraSensorsTool',
    sub: 'magnifier',
    cat: 'smarttools',
    name: 'Camera Magnifier',
    description: 'Zoom in up to 8× on fine print with freeze-frame, high-contrast reading filter, and torch toggle.',
    phonePreferred: true,
    desktopNote: 'Works with any connected desktop webcam, or install ONEORA on your phone for rear-camera macro zoom.',
    highlights: ['Up to 8× smooth zoom + freeze frame', 'High-contrast reading mode', 'Snapshot save'],
  },
  {
    slug: 'mirror',
    toolId: 'oneoraSensorsTool',
    sub: 'mirror',
    cat: 'smarttools',
    name: 'Pocket Mirror',
    description: 'Front camera mirror with glowing ring-light frame, flip toggle, zoom slider, and freeze frame.',
    desktopNote: 'Works with your laptop or desktop webcam once camera permission is granted.',
    highlights: ['Bright adjustable ring-light border', 'Mirror flip, zoom & freeze frame', 'Zero photo upload'],
  },
  {
    slug: 'gps-map-camera',
    toolId: 'oneoraCamToolsTool',
    sub: 'gpscam',
    cat: 'smarttools',
    name: 'GPS Map Camera',
    description: 'Capture photos with burned-in latitude/longitude (Decimal & DMS), altitude, accuracy, compass heading, timestamp, address, mini-map, and GPS EXIF tags.',
    phonePreferred: true,
    desktopNote: 'Works with a desktop webcam (browser location on desktop is usually Wi-Fi/IP approximate). Best accuracy on smartphones with GPS.',
    highlights: ['3 stamp templates + custom project note', 'Burns GPS coordinates, date/time & optional mini-map into JPEG', 'Embeds real GPS EXIF metadata locally'],
  },
  {
    slug: 'color-detector',
    toolId: 'oneoraCamToolsTool',
    sub: 'color',
    cat: 'smarttools',
    name: 'Color Detector & Palette Picker',
    description: 'Point your camera or upload any image to inspect exact HEX, RGB, HSL, CMYK values, nearest color name, history, and 6-color palette.',
    desktopNote: 'Great on desktop! Upload any image or screenshot to pick exact HEX/RGB/HSL/CMYK colors and extract palettes.',
    highlights: ['Instant HEX, RGB, HSL, CMYK & nearest color name', 'Upload any image or use live camera', 'Auto-extract 6-color palette + copy history'],
  },
  {
    slug: 'motion-cam',
    toolId: 'oneoraCamToolsTool',
    sub: 'motion',
    cat: 'smarttools',
    name: 'Motion Cam Detector',
    description: 'Detect movement using local frame-difference analysis with adjustable sensitivity, timestamped auto-capture gallery, and screen wake lock.',
    desktopNote: 'Works on desktop and laptops with any connected webcam — great for desk or doorway monitoring completely offline.',
    highlights: ['1–10 sensitivity & configurable capture cooldown', 'Timestamped local capture gallery', 'Screen Wake Lock support'],
  },

  // Play Zone
  {
    slug: '2048',
    toolId: 'oneoraGamesTool',
    sub: 'g2048',
    cat: 'games',
    name: '2048 Puzzle',
    description: 'Play classic 4×4 2048 offline with smooth keyboard arrow keys on desktop, swipe gestures on mobile, undo, and saved local high score.',
    highlights: ['Arrow keys / WASD on desktop & touch swipe on phone', 'Undo last move & persistent high score', '100% offline with zero ads'],
  },
  {
    slug: 'tic-tac-toe',
    toolId: 'oneoraGamesTool',
    sub: 'tictactoe',
    cat: 'games',
    name: 'Tic Tac Toe',
    description: 'Play Tic Tac Toe offline against a friend on the same screen or challenge Casual and Unbeatable Minimax AI.',
    highlights: ['2-Player local mode & Computer AI (Casual / Hard)', 'Win streak & scoreboard saved locally', 'Instant offline fun'],
  },
  {
    slug: 'rock-paper-scissors',
    toolId: 'oneoraGamesTool',
    sub: 'rps',
    cat: 'games',
    name: 'Rock Paper Scissors',
    description: 'Fast, crisp offline Rock Paper Scissors showdown with live win streak tracking and sound/haptic toggles.',
    highlights: ['Instant rounds & streak counter', 'Best streak saved locally', 'Works completely offline'],
  },
  {
    slug: 'tower-block',
    toolId: 'oneoraGamesTool',
    sub: 'tower',
    cat: 'games',
    name: 'Tower Block',
    description: 'Precision timing arcade stacker — press Space or tap at the exact moment to stack blocks sky high offline.',
    highlights: ['Smooth 60fps canvas gameplay', 'Spacebar / click on desktop & tap on mobile', 'Local high score saved'],
  },
  {
    slug: 'cricket-scorer',
    toolId: 'oneoraGamesTool',
    sub: 'cricket',
    cat: 'games',
    name: 'Gully & Club Cricket Scorer',
    description: 'Score local cricket matches offline with runs, overs, wickets, wides, no-balls, run rate, undo, and shareable PDF scorecards.',
    highlights: ['Tracks overs, wickets, extras, CRR & target', 'One-click offline PDF scorecard export', 'Auto-saves match progress locally'],
  },
  {
    slug: 'coin-toss',
    toolId: 'oneoraGamesTool',
    sub: 'coin',
    cat: 'games',
    name: 'Coin Toss',
    description: 'Flip a fair animated Heads or Tails coin offline with live session toss tally.',
    highlights: ['Fair cryptographic randomness', 'Smooth flip animation & tally', 'Works offline'],
  },
  {
    slug: 'dice-roller',
    toolId: 'oneoraGamesTool',
    sub: 'dice',
    cat: 'games',
    name: 'Dice Roller (1–6 Dice)',
    description: 'Roll 1 to 6 animated SVG dice offline with instant total sum for Ludo and board games.',
    highlights: ['Roll 1 to 6 dice simultaneously', 'Crisp SVG pips & instant sum', 'Offline ready'],
  },
  {
    slug: 'math-game',
    toolId: 'oneoraGamesTool',
    sub: 'math',
    cat: 'games',
    name: '60-Second Math Sprint',
    description: 'Sharpen mental arithmetic with a 60-second offline quiz across Easy, Medium, and Hard difficulty levels.',
    highlights: ['Easy, Medium & Hard modes', 'Streak bonus & high scores saved locally', 'Great with desktop number keys'],
  },
  {
    slug: 'tug-of-war',
    toolId: 'oneoraGamesTool',
    sub: 'tug',
    cat: 'games',
    name: 'Tug of War',
    description: '2-player split-screen tap battle (or A vs L keys on desktop) plus solo mode against an adjustable Bot.',
    highlights: ['2-Player local party battle or Solo vs Bot', 'Responsive rope gauge & sound FX', '100% offline'],
  },
  {
    slug: 'lucky-wheel',
    toolId: 'oneoraGamesTool',
    sub: 'wheel',
    cat: 'games',
    name: 'Lucky Wheel Decision Spinner',
    description: 'Create a custom spinner wheel with editable options, vibrant Pastel slices, and smooth spin physics offline.',
    highlights: ['Add, edit, or reset any options', 'Smooth canvas spin & winner announcement', 'Options saved locally'],
  },
  {
    slug: 'spin-the-bottle',
    toolId: 'oneoraGamesTool',
    sub: 'bottle',
    cat: 'games',
    name: 'Spin the Bottle',
    description: 'Interactive offline party bottle spinner with smooth deceleration physics for group games.',
    highlights: ['Smooth realistic spin physics', 'Clean Pastel party table', 'Works completely offline'],
  },
];

type CategoryTipsMap = Record<
  OneoraSeoTool['cat'],
  {
    introContext: string;
    tips: string[];
    privacyDetail: string;
  }
>;

const CATEGORY_GUIDE_COPY: CategoryTipsMap = {
  pdf: {
    introContext:
      'PDF files are used daily for exam portals, bank statements, Aadhaar/PAN KYC uploads, office contracts, and study notes. Most online PDF websites upload your private documents to remote cloud servers and throttle file size behind paid subscriptions. ONEORA runs the entire PDF engine locally inside your browser or Android app.',
    tips: [
      'Check portal upload limits before exporting—use Compress PDF or Increase PDF Size when an application portal asks for an exact KB or MB range.',
      'On desktop computers, drag and drop PDF files directly onto the browser window and press Ctrl+K anytime to switch between PDF tools without losing your flow.',
      'Always keep an original copy of legal or signed documents before flattening edits, redactions, or password changes.',
      'Install ONEORA as a Progressive Web App (PWA) so you can open, merge, split, or sign PDFs even on a train or in low-network areas.',
    ],
    privacyDetail:
      'Your PDFs are read and written strictly inside local browser memory. No pages, passwords, or signatures are transmitted to any processing server.',
  },
  image: {
    introContext:
      'Government job forms, passport portals, school admissions, and social platforms each demand strict pixel sizes, aspect ratios, or exact KB limits. ONEORA handles image processing right inside your browser canvas and local Web Workers so personal IDs and family photos never leave your device.',
    tips: [
      'Start with the sharpest, well-lit photo you have before resizing or compressing to preserve crisp facial details and readable signatures.',
      'When preparing exam or KYC uploads, double-check whether the portal requires JPG or PNG and verify the final KB readout before saving.',
      'Use drag-and-drop on Windows, Mac, or Linux to batch-load photos rapidly, or tap Install App for one-tap offline access on your phone.',
      'For printable passport or ID sheets, select 100% scale ("Actual Size") in your printer dialog so millimeter dimensions stay accurate.',
    ],
    privacyDetail:
      'Every photo crop, KB resize, format conversion, and offline OCR scan runs completely on-device without uploading images to remote servers.',
  },
  office: {
    introContext:
      'Working with Bengali fonts, messy CSV exports, multi-sheet Excel workbooks, or ZIP bundles often forces you to install heavy desktop software or upload confidential business spreadsheets online. ONEORA brings lightweight, offline-capable Office utilities straight to your browser.',
    tips: [
      'On wide computer monitors, ONEORA automatically expands spreadsheet and converter panels so you can review columns comfortably side by side.',
      'Always preview converted CSV/XLSX rows or Bijoy/Unicode Bengali text before exporting to ensure special characters and column headers look clean.',
      'Use Ctrl+K on desktop to jump quickly between Excel Helper, Duplicate Cleaner, CSV Viewer, and ZIP Studio during office workflows.',
      'Export a backup copy before deduplicating or merging large workbooks so you can compare results anytime.',
    ],
    privacyDetail:
      'Spreadsheets, text conversions, and ZIP archives are parsed and generated locally in your browser—your client lists and business records stay private.',
  },
  lifemoney: {
    introContext:
      'Everyday budgeting, Khata ledgers, loan EMI planning, gold jewellery math, daily routines, and quick reminders should be fast, dependable, and available even without mobile data. ONEORA saves your personal records in local device storage with optional offline exports.',
    tips: [
      'Use regular JSON, CSV, Excel, or PDF exports from Money Manager, Khata, and Planner so you always have an offline backup of important records.',
      'When calculating SIP, EMI, GST, Gold Vori/Ana/Roti, or F&O brokerage, compare multiple scenarios side by side before making financial decisions.',
      'Keep reminders and habit checklists pinned by installing ONEORA to your phone home screen or desktop dock as a PWA.',
      'Note that all financial and wellness calculations are informational estimates—verify tax, investment, or medical decisions with qualified professionals.',
    ],
    privacyDetail:
      'Your expenses, Khata party entries, planner tasks, and health logs are stored locally on your device by default and are never shared with ad networks.',
  },
  india: {
    introContext:
      'Indian paperwork, regional land measurements (Bigha, Katha, Shatak, Decimal, Acre), bilingual Bengali/English formal applications, and verified portal checklists require local context that generic global apps miss. ONEORA tailors these utilities specifically for everyday workflows across India.',
    tips: [
      'When converting land area, verify the state-specific standard (such as West Bengal, Assam, Bihar, or standard survey units) before quoting figures.',
      'Use official government links only as verified reference shortcuts—always confirm the latest fee, deadline, and eligibility rules on the official portal.',
      'Export Bengali (দরখাস্ত) and English application letters directly to clean A4 PDF format ready for printing or digital submission.',
      'Save checklists locally so you can tick off required documents offline while visiting a cyber cafe, bank, or government office.',
    ],
    privacyDetail:
      'All land calculations, letter drafts, and document checklists run offline on your device without collecting personal identity numbers.',
  },
  vault: {
    introContext:
      'Sensitive passwords, identity scans, and recovery notes deserve strong local encryption rather than plain text files or unverified cloud lockers. ONEORA uses standard browser Web Crypto (AES-256-GCM) to protect vault records directly on your own hardware.',
    tips: [
      'Choose a memorable but strong PIN or passphrase—because ONEORA does not store your Vault PIN on any server, it cannot be recovered if forgotten.',
      'Use the cryptographically random Password & PIN Generator to create unique credentials for banking, email, and government portals.',
      'Export encrypted backups periodically before clearing browser site data or switching to a new phone or computer.',
      'Never display or share your Vault screen in public; lock the Vault immediately when stepping away from a shared computer.',
    ],
    privacyDetail:
      'Encryption and decryption happen strictly inside your device using Web Crypto API. Plaintext vault secrets are never transmitted over the network.',
  },
  smarttools: {
    introContext:
      'Quick measurements, unit conversions, color inspection, and camera/sensor helpers save time at home, in the workshop, or on site. ONEORA groups practical everyday instruments in one clean workspace and clearly adapts to what your browser or phone hardware supports.',
    tips: [
      'Calibrate Photo Ruler or Screen Ruler using a standard bank card, coin, or A4 sheet so pixel-to-millimeter readings stay as accurate as possible.',
      'Tools that rely on mobile sensors (such as Compass, Metal Detector, Bubble Level, or rear LED Torch) work best on phones with built-in hardware sensors; desktop browsers automatically explain supported alternatives.',
      'For Color Detector and Unit Converter Pro, desktop computers offer a wide, comfortable view where you can upload screenshots or compare all units at once.',
      'Remember that phone sensor and camera estimates are convenient everyday guides, not certified laboratory or legal survey instruments.',
    ],
    privacyDetail:
      'Camera, microphone, and GPS permissions are requested only when you actively open a tool that needs them, and media frames stay on your device.',
  },
  games: {
    introContext:
      'Short breaks, travel commutes, or friendly local gully cricket matches are better with lightweight games that open instantly offline—without 100 MB downloads, mandatory accounts, or noisy pop-ups interrupting play.',
    tips: [
      'On desktop computers, use keyboard controls (arrow keys for 2048, Space for Tower Block, A and L keys for 2-player Tug of War) for crisp responsiveness.',
      'On phones and tablets, swipe and tap gestures work smoothly even in airplane mode once ONEORA is cached or installed as a PWA.',
      'Your local high scores, custom Lucky Wheel lists, and Cricket Scorer match sheets stay saved right on your device.',
      'In Cricket Scorer, you can export a clean PDF scorecard after the final over to share with your team.',
    ],
    privacyDetail:
      'All 11 mini-games run 100% offline in your browser with local high-score storage and zero gameplay tracking.',
  },
};

function buildDefaultFaqs(seed: RawToolSeed): OneoraSeoFaq[] {
  const offlineAnswer =
    seed.offline === false
      ? `${seed.name} uses an internet connection for live server features, while keeping your workspace settings and local history private on your device.`
      : `Yes. ${seed.name} runs 100% locally in your browser using bundled offline libraries—your files and inputs are processed on your device and are not uploaded to remote servers.`;

  const baseFaqs: OneoraSeoFaq[] = [
    {
      q: `Does ${seed.name} work offline and keep my files private?`,
      a: offlineAnswer,
    },
    {
      q: `Can I use ${seed.name} on both desktop computers and mobile phones?`,
      a: seed.desktopNote
        ? `${seed.desktopNote} You can also install ONEORA as a PWA on Windows, macOS, Linux, ChromeOS, or Android.`
        : `Yes. ONEORA automatically adapts with a responsive desktop sidebar, wide panels, drag-and-drop, and Ctrl+K search on computers, plus touch-friendly controls on mobile phones.`,
    },
    {
      q: `Is ${seed.name} free to use without creating an account?`,
      a: `Yes, ${seed.name} is free to open directly in your browser with no mandatory sign-up, watermark, or server upload queue.`,
    },
    {
      q: `How do I install ONEORA for faster offline access to ${seed.name}?`,
      a: `Click the Install App button in ONEORA (or use your browser's Install / Add to Home Screen option). Once installed as a PWA, ${seed.name} launches like a native app and works offline.`,
    },
  ];

  if (seed.faqs && seed.faqs.length) {
    const merged = [...seed.faqs];
    for (const f of baseFaqs) {
      if (merged.length >= 4) break;
      if (!merged.some((existing) => existing.q.toLowerCase() === f.q.toLowerCase())) {
        merged.push(f);
      }
    }
    return merged;
  }
  return baseFaqs;
}

export const ONEORA_SEO_TOOLS: OneoraSeoTool[] = RAW_TOOLS.map((seed) => ({
  slug: seed.slug,
  toolId: seed.toolId,
  sub: seed.sub,
  cat: seed.cat,
  catLabel: CAT_LABELS[seed.cat],
  name: seed.name,
  shortTitle: `${seed.name} — Free ${seed.offline === false ? 'Web' : 'Offline'} Tool | ONEORA`,
  description: seed.description,
  offline: seed.offline !== false,
  phonePreferred: Boolean(seed.phonePreferred),
  desktopNote: seed.desktopNote,
  highlights: seed.highlights || ['Fast local processing', 'Light & Dark mode support', 'Installable PWA'],
  faqs: buildDefaultFaqs(seed),
}));

const TOOL_BY_SLUG = new Map<string, OneoraSeoTool>(ONEORA_SEO_TOOLS.map((t) => [t.slug, t]));

export function getSeoToolBySlug(slug: string): OneoraSeoTool | undefined {
  return TOOL_BY_SLUG.get(String(slug || '').trim().toLowerCase());
}

export function getToolAppUrl(tool: OneoraSeoTool): string {
  const qs = new URLSearchParams();
  qs.set('tool', tool.toolId);
  if (tool.sub) qs.set('sub', tool.sub);
  return `/app?${qs.toString()}`;
}

function escHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escJsonLd(obj: unknown): string {
  return JSON.stringify(obj).replace(/<\/script/gi, '<\\/script');
}

function renderSharedPageShell(opts: {
  title: string;
  description: string;
  canonicalPath: string;
  baseUrl?: string;
  jsonLdBlocks: unknown[];
  bodyHtml: string;
  includeAdsRuntime?: boolean;
}): string {
  const origin = (opts.baseUrl || SITE_CONFIG.SITE_URL).replace(/\/+$/, '');
  const canonical = `${origin}${opts.canonicalPath}`;
  const jsonLdTags = opts.jsonLdBlocks
    .map((block) => `<script type="application/ld+json">${escJsonLd(block)}</script>`)
    .join('\n  ');

  const adScripts = opts.includeAdsRuntime
    ? `\n  <script src="/oneora-config.js" defer></script>\n  <script src="/oneora-ads.js" defer></script>`
    : '';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escHtml(opts.title)}</title>
  <meta name="description" content="${escHtml(opts.description)}" />
  <link rel="canonical" href="${escHtml(canonical)}" />
  <meta name="theme-color" content="#FFF7EE" />
  <link rel="icon" type="image/svg+xml" href="/icon.svg" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <link rel="manifest" href="/manifest.json" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${escHtml(SITE_CONFIG.SITE_NAME)}" />
  <meta property="og:url" content="${escHtml(canonical)}" />
  <meta property="og:title" content="${escHtml(opts.title)}" />
  <meta property="og:description" content="${escHtml(opts.description)}" />
  <meta property="og:image" content="${escHtml(origin)}/pwa-512x512.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escHtml(opts.title)}" />
  <meta name="twitter:description" content="${escHtml(opts.description)}" />
  <meta name="twitter:image" content="${escHtml(origin)}/pwa-512x512.png" />
  ${jsonLdTags}
  <script>
    (function(){
      try {
        var s = localStorage.getItem('oneora_site_theme') || localStorage.getItem('oneora_theme');
        var dark = s ? s === 'dark' : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
        document.documentElement.classList.toggle('dark', dark);
      } catch(e){}
    })();
  </script>
  <style>
    @font-face { font-family: 'Plus Jakarta Sans'; src: url('/fonts/plus-jakarta-sans-400.woff2') format('woff2'); font-weight: 400; font-display: swap; }
    @font-face { font-family: 'Plus Jakarta Sans'; src: url('/fonts/plus-jakarta-sans-600.woff2') format('woff2'); font-weight: 600; font-display: swap; }
    @font-face { font-family: 'Plus Jakarta Sans'; src: url('/fonts/plus-jakarta-sans-700.woff2') format('woff2'); font-weight: 700; font-display: swap; }
    @font-face { font-family: 'Plus Jakarta Sans'; src: url('/fonts/plus-jakarta-sans-800.woff2') format('woff2'); font-weight: 800; font-display: swap; }
    :root {
      --bg: #FFF7EE; --surface: #FFFFFF; --surface-soft: #F9F2FF; --text: #2B2236; --muted: #5C506B;
      --border: #E8DFEE; --accent: #5B3FD0; --accent-hover: #492EC0; --accent-soft: #EFEAFF;
      --shadow: 0 12px 32px -16px rgba(43, 34, 54, 0.14);
    }
    html.dark {
      --bg: #17131F; --surface: #221C2E; --surface-soft: #2A2239; --text: #F5EEFF; --muted: #C5B9DA;
      --border: #362C4A; --accent: #8B72F8; --accent-hover: #7658F2; --accent-soft: #2F244D;
      --shadow: 0 14px 36px -16px rgba(0, 0, 0, 0.55);
    }
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Plus Jakarta Sans', 'Noto Sans Bengali', system-ui, -apple-system, sans-serif;
      background: var(--bg); color: var(--text); line-height: 1.65; -webkit-font-smoothing: antialiased;
    }
    a { color: inherit; text-decoration: none; }
    .hidden { display: none !important; }
    .wrap { max-width: 1120px; margin: 0 auto; padding: 0 20px; }
    header.top {
      position: sticky; top: 0; z-index: 40;
      background: color-mix(in srgb, var(--bg) 90%, transparent);
      backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--border);
    }
    .top-inner { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 64px; }
    .brand { display: inline-flex; align-items: center; gap: 10px; font-weight: 800; font-size: 1.1rem; letter-spacing: -0.02em; }
    .brand img { width: 34px; height: 34px; border-radius: 10px; }
    .nav { display: flex; align-items: center; gap: 18px; font-size: 0.88rem; font-weight: 600; color: var(--muted); }
    .nav a:hover { color: var(--accent); }
    .actions { display: flex; align-items: center; gap: 8px; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      min-height: 44px; padding: 0 18px; border-radius: 14px; font-weight: 700; font-size: 0.9rem;
      border: 1px solid transparent; cursor: pointer; transition: transform 0.15s ease, background 0.15s ease;
    }
    .btn:active { transform: scale(0.98); }
    .btn-primary { background: var(--accent); color: #FFFFFF; }
    .btn-primary:hover { background: var(--accent-hover); }
    .btn-secondary { background: var(--surface); color: var(--text); border-color: var(--border); }
    .btn-secondary:hover { border-color: var(--accent); color: var(--accent); }
    .btn-icon { width: 44px; padding: 0; }
    main { padding: 38px 0 64px; }
    .crumb { font-size: 0.82rem; font-weight: 600; color: var(--muted); margin-bottom: 18px; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .crumb a:hover { color: var(--accent); text-decoration: underline; }
    .hero-card {
      background: var(--surface); border: 1px solid var(--border); border-radius: 28px;
      padding: clamp(24px, 4vw, 42px); box-shadow: var(--shadow); margin-bottom: 26px;
    }
    .eyebrow { display: inline-flex; align-items: center; gap: 8px; font-size: 0.78rem; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; color: var(--accent); margin-bottom: 10px; }
    h1 { font-size: clamp(1.85rem, 3.6vw, 2.75rem); font-weight: 800; letter-spacing: -0.03em; line-height: 1.14; margin-bottom: 14px; }
    .lead { font-size: 1.03rem; color: var(--muted); max-width: 760px; margin-bottom: 22px; }
    .cta-row { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
    .note-box {
      margin-top: 20px; padding: 14px 16px; border-radius: 16px;
      background: var(--accent-soft); border: 1px solid var(--border);
      font-size: 0.88rem; color: var(--text);
    }
    .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; margin-bottom: 26px; }
    .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
    .card {
      background: var(--surface); border: 1px solid var(--border); border-radius: 22px;
      padding: 24px; box-shadow: var(--shadow);
    }
    .card h2 { font-size: 1.22rem; font-weight: 800; letter-spacing: -0.02em; margin-bottom: 12px; }
    .card h3 { font-size: 1.02rem; font-weight: 800; margin: 14px 0 6px; }
    .card p, .card li { color: var(--muted); font-size: 0.94rem; }
    .card p + p { margin-top: 10px; }
    .prose-stack { display: grid; gap: 18px; margin-bottom: 28px; }
    .check-list { list-style: none; display: grid; gap: 10px; }
    .check-list li { display: flex; align-items: baseline; gap: 10px; }
    .check-list li::before { content: "✓"; color: var(--accent); font-weight: 800; }
    .step-list { padding-left: 20px; display: grid; gap: 10px; color: var(--muted); font-size: 0.94rem; }
    .step-list strong { color: var(--text); }
    .faq-stack { display: grid; gap: 10px; }
    details.faq { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 16px 18px; }
    details.faq summary { cursor: pointer; font-weight: 700; font-size: 0.96rem; list-style: none; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    details.faq summary::-webkit-details-marker { display: none; }
    details.faq summary::after { content: "+"; font-size: 1.2rem; color: var(--accent); font-weight: 800; }
    details.faq[open] summary::after { content: "−"; }
    details.faq p { margin-top: 10px; font-size: 0.92rem; color: var(--muted); }
    .rel-card {
      display: flex; flex-direction: column; gap: 6px; padding: 16px; border-radius: 18px;
      background: var(--surface); border: 1px solid var(--border); transition: border-color 0.15s ease, transform 0.15s ease;
    }
    .rel-card:hover { border-color: var(--accent); transform: translateY(-2px); }
    .rel-card strong { font-size: 0.96rem; color: var(--text); }
    .rel-card span { font-size: 0.82rem; color: var(--muted); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .form-field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
    .form-field label { font-size: 0.85rem; font-weight: 700; }
    .form-field input, .form-field textarea {
      width: 100%; padding: 12px 14px; border-radius: 12px; border: 1px solid var(--border);
      background: var(--bg); color: var(--text); font: inherit; font-size: 0.94rem;
    }
    .form-field input:focus, .form-field textarea:focus { outline: 2px solid var(--accent); border-color: var(--accent); }
    .oneora-ad-slot { margin: 26px 0; }
    .oneora-ad-shell {
      background: var(--surface); border: 1px solid var(--border); border-radius: 18px;
      padding: 12px 16px; min-height: 92px;
    }
    .oneora-ad-meta {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      font-size: 0.74rem; color: var(--muted); margin-bottom: 8px;
    }
    .oneora-ad-badge {
      display: inline-flex; padding: 2px 8px; border-radius: 999px; font-weight: 800;
      background: var(--accent-soft); color: var(--accent);
    }
    .oneora-ad-remove-link {
      background: transparent; border: none; color: var(--accent); font-weight: 700;
      cursor: pointer; font-size: 0.75rem;
    }
    .oneora-ad-placeholder-title { font-weight: 800; font-size: 0.86rem; color: var(--text); }
    .oneora-ad-placeholder-sub { font-size: 0.78rem; color: var(--muted); margin-top: 2px; }
    .oneora-cmp-banner {
      position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%); z-index: 95;
      width: calc(100% - 24px); max-width: 560px;
    }
    .oneora-cmp-card {
      background: var(--surface); border: 1px solid var(--border); border-radius: 22px;
      padding: 18px 20px; box-shadow: 0 24px 48px -18px rgba(0,0,0,0.32);
    }
    .oneora-cmp-head { display: flex; justify-content: space-between; align-items: start; gap: 12px; margin-bottom: 8px; }
    .oneora-cmp-eyebrow { font-size: 0.72rem; font-weight: 800; text-transform: uppercase; color: var(--accent); }
    .oneora-cmp-title { font-size: 1rem; font-weight: 800; margin-top: 2px; }
    .oneora-cmp-close { background: transparent; border: none; color: var(--muted); cursor: pointer; font-size: 1rem; padding: 4px; }
    .oneora-cmp-body { font-size: 0.85rem; color: var(--muted); margin-bottom: 10px; }
    .oneora-cmp-status { font-size: 0.8rem; color: var(--muted); margin-bottom: 12px; }
    .oneora-cmp-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .oneora-cmp-btn-primary, .oneora-cmp-btn-secondary, .oneora-cmp-btn-ghost {
      min-height: 40px; padding: 0 14px; border-radius: 12px; font-weight: 700; font-size: 0.82rem; cursor: pointer;
    }
    .oneora-cmp-btn-primary { background: var(--accent); color: #fff; border: none; }
    .oneora-cmp-btn-secondary { background: var(--accent-soft); color: var(--accent); border: 1px solid var(--border); }
    .oneora-cmp-btn-ghost { background: transparent; color: var(--muted); border: 1px solid var(--border); }
    footer.foot { border-top: 1px solid var(--border); padding: 28px 0; font-size: 0.86rem; color: var(--muted); }
    .foot-inner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; }
    .foot-links { display: flex; flex-wrap: wrap; gap: 16px; font-weight: 600; }
    .foot-links a:hover { color: var(--accent); }
    @media (max-width: 860px) {
      .nav { display: none; }
      .grid-2, .grid-3 { grid-template-columns: 1fr; }
    }
    @media print {
      header.top, footer.foot, .cta-row, .no-print, .oneora-ad-slot { display: none !important; }
      body { background: #fff !important; color: #111 !important; }
      .hero-card, .card, details.faq { box-shadow: none !important; border-color: #ddd !important; }
    }
  </style>
</head>
<body>
  <header class="top">
    <div class="wrap top-inner">
      <a href="/app" class="brand" aria-label="ONEORA Web App">
        <img src="/icon.svg" alt="ONEORA Logo" />
        <span>ONEORA</span>
      </a>
      <nav class="nav" aria-label="Website Navigation">
        <a href="/#all-tools">All Tools</a>
        <a href="/about.html">About</a>
        <a href="/privacy.html">Privacy</a>
        <a href="/terms.html">Terms</a>
        <a href="/disclaimer.html">Disclaimer</a>
        <a href="/contact.html">Contact</a>
      </nav>
      <div class="actions">
        <button type="button" id="seoThemeBtn" class="btn btn-secondary btn-icon" aria-label="Toggle Light or Dark Mode" title="Toggle Light / Dark Mode">◐</button>
        <button type="button" id="seoInstallBtn" class="btn btn-secondary" style="display:none;">Install App</button>
        <a href="/app" class="btn btn-primary">Open Web App</a>
      </div>
    </div>
  </header>
  <main>
    <div class="wrap">
      ${opts.bodyHtml}
    </div>
  </main>
  <footer class="foot">
    <div class="wrap foot-inner">
      <div><strong>ONEORA</strong> · ${escHtml(SITE_CONFIG.TAGLINE)} · Made with care by ${escHtml(SITE_CONFIG.AUTHOR)}</div>
      <div class="foot-links">
        <a href="/app">Open Web App</a>
        <a href="/">Home</a>
        <a href="/#all-tools">All Tools</a>
        <a href="/about.html">About</a>
        <a href="/privacy.html">Privacy Policy</a>
        <a href="/terms.html">Terms</a>
        <a href="/disclaimer.html">Disclaimer</a>
        <a href="/contact.html">Contact</a>
      </div>
    </div>
  </footer>
  <script>
    (function(){
      var root = document.documentElement;
      var tBtn = document.getElementById('seoThemeBtn');
      if (tBtn) {
        tBtn.addEventListener('click', function(){
          var next = !root.classList.contains('dark');
          root.classList.toggle('dark', next);
          try { localStorage.setItem('oneora_site_theme', next ? 'dark' : 'light'); } catch(e){}
        });
      }
      var deferred = null;
      var iBtns = document.querySelectorAll('#seoInstallBtn, [data-pwa-install]');
      var isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
      if (!isStandalone) {
        window.addEventListener('beforeinstallprompt', function(e){
          e.preventDefault();
          deferred = e;
          iBtns.forEach(function(b){ b.style.display = 'inline-flex'; });
        });
        iBtns.forEach(function(b){
          b.addEventListener('click', function(){
            if (deferred) {
              deferred.prompt();
              deferred.userChoice.then(function(){ deferred = null; });
            } else {
              window.location.href = '/app?install=1';
            }
          });
        });
      }
    })();
  </script>${adScripts}
</body>
</html>`;
}

export function renderToolSeoHtml(tool: OneoraSeoTool, baseUrl = SITE_CONFIG.SITE_URL): string {
  const origin = baseUrl.replace(/\/+$/, '');
  const appUrl = getToolAppUrl(tool);
  const related = ONEORA_SEO_TOOLS.filter((t) => t.cat === tool.cat && t.slug !== tool.slug).slice(0, 6);
  const catGuide = CATEGORY_GUIDE_COPY[tool.cat];
  const canonicalPath = `/tools/${tool.slug}/`;
  const canonicalUrl = `${origin}${canonicalPath}`;

  const appJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: `${tool.name} — ONEORA`,
    applicationCategory: 'ProductivityApplication',
    operatingSystem: 'Web, Windows, macOS, Linux, Android, iOS',
    url: canonicalUrl,
    description: tool.description,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
    featureList: tool.highlights,
    author: { '@type': 'Organization', name: SITE_CONFIG.AUTHOR },
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: tool.faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'ONEORA', item: `${origin}/` },
      { '@type': 'ListItem', position: 2, name: tool.catLabel, item: `${origin}/#all-tools` },
      { '@type': 'ListItem', position: 3, name: tool.name, item: canonicalUrl },
    ],
  };

  const deviceGuide = tool.desktopNote
    ? tool.desktopNote
    : tool.phonePreferred
      ? `${tool.name} is designed to take advantage of mobile phone cameras or built-in sensors when available, while still offering helpful desktop fallbacks or clear guidance when opened on a computer browser.`
      : `${tool.name} works smoothly across desktop computers (Windows, macOS, Linux, ChromeOS) and mobile phones (Android, iOS). On larger screens, ONEORA unlocks a responsive sidebar, wider tool panels, drag-and-drop file loading, and Ctrl+K quick navigation.`;

  const bodyHtml = `
    <nav class="crumb" aria-label="Breadcrumb">
      <a href="/">ONEORA</a>
      <span aria-hidden="true">/</span>
      <a href="/#all-tools">${escHtml(tool.catLabel)}</a>
      <span aria-hidden="true">/</span>
      <span>${escHtml(tool.name)}</span>
    </nav>

    <section class="hero-card">
      <div class="eyebrow">${escHtml(tool.catLabel)} · ${tool.offline ? '100% On-Device &amp; Offline Ready' : 'Web Connected Feature'}</div>
      <h1>${escHtml(tool.name)}</h1>
      <p class="lead">${escHtml(tool.description)}</p>
      <div class="cta-row">
        <a href="${escHtml(appUrl)}" class="btn btn-primary">Open tool →</a>
        <button type="button" data-pwa-install class="btn btn-secondary">Install ONEORA App</button>
        <a href="/#all-tools" class="btn btn-secondary">All ${ONEORA_SEO_TOOLS.length} Tools</a>
      </div>
      <div class="note-box"><strong>Desktop &amp; Phone Compatibility:</strong> ${escHtml(deviceGuide)}</div>
    </section>

    <section class="grid-2">
      <div class="card">
        <h2>Why use ${escHtml(tool.name)} in ONEORA?</h2>
        <p>${escHtml(catGuide.introContext)}</p>
        <ul class="check-list" style="margin-top:14px;">
          ${tool.highlights.map((h) => `<li>${escHtml(h)}</li>`).join('')}
          <li>Works directly in Chrome, Edge, Firefox, Safari, and the ONEORA Android app</li>
          <li>Supports English, বাংলা (Bengali) &amp; हिन्दी (Hindi) with Light &amp; Dark themes</li>
        </ul>
      </div>
      <div class="card">
        <h2>How to use ${escHtml(tool.name)} step by step</h2>
        <ol class="step-list">
          <li><strong>Launch the tool:</strong> Click <strong>Open tool</strong> above to load ${escHtml(tool.name)} directly inside the ONEORA web workspace—no account creation or file upload queue required.</li>
          <li><strong>Add your input or files:</strong> Select files from your computer or phone, or drag and drop supported documents directly onto the browser window.</li>
          <li><strong>Adjust options &amp; preview:</strong> Fine-tune settings, presets, or filters locally and inspect the instant live preview before exporting.</li>
          <li><strong>Save, share, or print:</strong> Download your finished output directly to your device, print cleanly without toolbar clutter, or install ONEORA as a PWA for instant offline access next time.</li>
        </ol>
      </div>
    </section>

    <section class="grid-2">
      <div class="card">
        <h2>Practical Tips &amp; Best Practices</h2>
        <ul class="check-list">
          ${catGuide.tips.map((tip) => `<li>${escHtml(tip)}</li>`).join('')}
        </ul>
      </div>
      <div class="card">
        <h2>Privacy &amp; On-Device Processing</h2>
        <p>${escHtml(catGuide.privacyDetail)}</p>
        <p>Unlike cloud converter sites that store temporary copies of your documents on third-party servers, ONEORA executes ${escHtml(tool.name)} right inside your browser or Android WebView. You stay in full control of your files, can work completely offline after installation, and can clear local data anytime.</p>
        <p style="margin-top:12px;">Read our full <a href="/privacy.html" style="color:var(--accent);text-decoration:underline;font-weight:700;">Privacy Policy</a> and <a href="/disclaimer.html" style="color:var(--accent);text-decoration:underline;font-weight:700;">Disclaimer</a> for transparent details on permissions, optional advertising consent, and data deletion.</p>
      </div>
    </section>

    <!-- Lazy, consent-gated Web AdSense slot (collapsed when ADS_ENABLED = false or before CMP consent; never placed over buttons) -->
    <div class="oneora-ad-slot hidden no-print" data-oneora-ad-slot="tool"></div>

    <section style="margin-bottom:32px;">
      <h2 style="font-size:1.35rem;font-weight:800;letter-spacing:-0.02em;margin-bottom:14px;">Frequently Asked Questions about ${escHtml(tool.name)}</h2>
      <div class="faq-stack">
        ${tool.faqs
          .map(
            (f, idx) => `<details class="faq"${idx === 0 ? ' open' : ''}>
          <summary>${escHtml(f.q)}</summary>
          <p>${escHtml(f.a)}</p>
        </details>`
          )
          .join('')}
      </div>
    </section>

    ${
      related.length
        ? `<section>
      <h2 style="font-size:1.25rem;font-weight:800;letter-spacing:-0.02em;margin-bottom:14px;">Related ${escHtml(tool.catLabel)} Tools</h2>
      <div class="grid-3">
        ${related
          .map(
            (r) => `<a href="/tools/${escHtml(r.slug)}/" class="rel-card">
          <strong>${escHtml(r.name)}</strong>
          <span>${escHtml(r.description)}</span>
        </a>`
          )
          .join('')}
      </div>
    </section>`
        : ''
    }
  `;

  return renderSharedPageShell({
    title: tool.shortTitle,
    description: tool.description,
    canonicalPath,
    baseUrl: origin,
    jsonLdBlocks: [appJsonLd, faqJsonLd, breadcrumbJsonLd],
    bodyHtml,
    includeAdsRuntime: true,
  });
}

export type StaticSitePageKey = 'about' | 'privacy' | 'terms' | 'contact' | 'disclaimer';

export function renderStaticSitePageHtml(
  page: StaticSitePageKey,
  baseUrl = SITE_CONFIG.SITE_URL
): string {
  const origin = baseUrl.replace(/\/+$/, '');
  const contactEmail = SITE_CONFIG.CONTACT_EMAIL;

  if (page === 'about') {
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'AboutPage',
      name: 'About ONEORA',
      description:
        'Learn about ONEORA — the calm, offline-first super-app unifying PDF Studio, Photo Lab, Work Desk, Everyday Hub, Bharat Desk, Private Vault, Smart Lab, and Play Zone.',
      url: `${origin}/about.html`,
    };
    return renderSharedPageShell({
      title: 'About ONEORA — One App, More Possibilities',
      description:
        'ONEORA brings ~90 offline PDF, Office, Image, Finance, Planner, Smart Measure, Sensor, and Game tools into one fast, privacy-first web and Android app.',
      canonicalPath: '/about.html',
      baseUrl: origin,
      jsonLdBlocks: [jsonLd],
      bodyHtml: `
        <section class="hero-card">
          <div class="eyebrow">About ONEORA</div>
          <h1>One calm, offline-first workspace for everyday life.</h1>
          <p class="lead"><strong>${escHtml(SITE_CONFIG.AUTHOR)}</strong> was built to replace dozens of ad-heavy, cloud-uploading single-purpose websites and apps with one dependable suite that runs smoothly on desktop computers, mobile browsers, and Android phones.</p>
          <div class="cta-row">
            <a href="/app" class="btn btn-primary">Open Web App →</a>
            <button type="button" data-pwa-install class="btn btn-secondary">Install ONEORA App</button>
            <a href="/#all-tools" class="btn btn-secondary">Explore All ${ONEORA_SEO_TOOLS.length} Tools</a>
          </div>
        </section>
        <section class="grid-2">
          <div class="card">
            <h2>Local-First Privacy by Design</h2>
            <p>Core PDF, Image, OCR, Office, Khata, Money Manager, Planner, AES-256 Vault, Measure, and Game engines run right inside your browser or Android WebView. Your bank statements, IDs, bills, and family records are processed on your device and are not uploaded to remote processing servers.</p>
          </div>
          <div class="card">
            <h2>Desktop &amp; Mobile Harmony</h2>
            <p>On computers, ONEORA provides a persistent sidebar, wide two-panel workspaces, drag-and-drop file loading, and Ctrl+K command search. On phones, it works both as an installable offline PWA and as a native Android app with system camera scanning and hardware sensor support.</p>
          </div>
          <div class="card">
            <h2>Built for India &amp; Global Everyday Use</h2>
            <p>Includes English, বাংলা (Bengali), and हिन्दी (Hindi) interface options, Bengali Unicode ↔ Bijoy conversion, Indian Land &amp; Plot area converters (Bigha, Katha, Shatak, Decimal), Gold Vori/Ana/Roti math, Khata ledgers, and printable passport/ID photo sheets.</p>
          </div>
          <div class="card">
            <h2>Transparent Policies &amp; Support</h2>
            <p>We believe everyday utility apps should be clear about how they work. Review our <a href="/privacy.html" style="color:var(--accent);text-decoration:underline;font-weight:700;">Privacy Policy</a>, <a href="/terms.html" style="color:var(--accent);text-decoration:underline;font-weight:700;">Terms of Use</a>, and <a href="/disclaimer.html" style="color:var(--accent);text-decoration:underline;font-weight:700;">Disclaimer</a>, or reach out anytime via our <a href="/contact.html" style="color:var(--accent);text-decoration:underline;font-weight:700;">Contact page</a>.</p>
          </div>
        </section>
      `,
    });
  }

  if (page === 'privacy') {
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Privacy Policy — ONEORA',
      description:
        'Honest privacy policy explaining on-device file processing, camera/microphone/location permissions, AdMob and AdSense advertising cookies & identifiers, Google Play Billing, and data deletion in ONEORA.',
      url: `${origin}/privacy.html`,
    };
    return renderSharedPageShell({
      title: 'Privacy Policy — ONEORA',
      description:
        'Read how ONEORA processes files on your device, handles camera, microphone and location permissions, uses AdMob/AdSense with consent, processes Play Billing, and lets you delete your data.',
      canonicalPath: '/privacy.html',
      baseUrl: origin,
      jsonLdBlocks: [jsonLd],
      bodyHtml: `
        <section class="hero-card">
          <div class="eyebrow">Privacy Policy · Last Updated: December 2026</div>
          <h1>Honest, transparent privacy for your files and device.</h1>
          <p class="lead">ONEORA is built as a local-first web application (PWA) and Android app. This Privacy Policy explains plainly what stays on your device, when permissions are used, how advertising and Google Play Billing work, and how you can delete your data at any time.</p>
        </section>
        <section class="prose-stack">
          <div class="card">
            <h2>1. Files &amp; Personal Records Are Processed on Your Device</h2>
            <p>Your PDFs, scanned document photos, images, spreadsheets, text conversions, Khata/expense entries, daily planner tasks, and AES-256 encrypted Vault items are processed locally on your computer or phone. <strong>We do not upload your files to our servers</strong> for PDF merging, compression, scanning, image resizing, OCR, or vault encryption.</p>
            <p>App data you choose to save (such as recent settings, Khata entries, planner notes, or vault records) is stored locally in your browser or Android WebView storage (<code>localStorage</code> and <code>IndexedDB</code>).</p>
          </div>

          <div class="card">
            <h2>2. Camera, Microphone &amp; Location Permissions</h2>
            <p>ONEORA requests sensitive device permissions <strong>only for the specific tools that require them</strong>, and never accesses them silently in the background:</p>
            <ul class="check-list" style="margin-top:10px;">
              <li><strong>Camera:</strong> Used only when you open Document Scanner, GPS Map Camera, Camera Magnifier, Pocket Mirror, Color Detector, Motion Cam, or QR Scanner. Captured photos remain on your device.</li>
              <li><strong>Microphone:</strong> Used only when you open Sound Meter (dB) or Voice Typing. Audio is analyzed locally for decibel levels or speech recognition and is not recorded or uploaded to ONEORA servers.</li>
              <li><strong>Location (GPS):</strong> Used only when you explicitly open GPS Map Camera to stamp latitude, longitude, altitude, and accuracy onto your photo. Optional street-address lookup and map preview tiles request network data only while online and can be skipped or used offline with raw coordinates.</li>
            </ul>
          </div>

          <div class="card">
            <h2>3. Advertising (Google AdMob &amp; Google AdSense)</h2>
            <p>To keep ONEORA's core tools free, we may display ads in the Android app via <strong>Google AdMob</strong> and on the website (landing, tool guide pages, and result screens) via <strong>Google AdSense</strong>. Ads are never placed over tool action buttons and are never shown inside the camera, document scanner, or encrypted Vault.</p>
            <p>When advertising is enabled, Google and its advertising partners may use <strong>advertising identifiers</strong> (such as the Android Advertising ID in the app) and <strong>browser cookies or local storage</strong> (on the website) to serve, personalize, cap, and measure ads, as well as to prevent fraud.</p>
            <p><strong>Consent where required:</strong> Where required by law (including the EEA, UK, Switzerland, and other applicable regions), we request your consent before loading personalized or non-personalized ads via Google UMP (Android) or our web Consent Management Platform (CMP). You can choose non-personalized ads, withdraw consent anytime in ONEORA Settings, or reset/limit your device Advertising ID in Android System Settings. Your local documents, photos, and Vault contents are never shared with ad networks.</p>
          </div>

          <div class="card">
            <h2>4. Google Play Billing (Optional Upgrades)</h2>
            <p>Optional paid upgrades or ad-free plans on Android (such as ONEORA PLUS) are processed securely through <strong>Google Play Billing</strong>. Google Play handles all payment credentials, invoicing, renewals, and refunds under Google Play's terms and privacy policy. ONEORA never collects or stores your credit card, UPI, or bank account details—we receive only purchase confirmation tokens and subscription entitlement status needed to unlock your plan.</p>
          </div>

          <div class="card">
            <h2>5. Optional Cloud Sync &amp; Feedback</h2>
            <p>Signing in with Google for Cloud Sync is completely optional. If you choose to enable Cloud Sync, only your synced Planner and Money records are stored in your private, account-restricted cloud database so they can sync across your devices. If you submit a feedback or support message, only the details you type are sent.</p>
          </div>

          <div class="card">
            <h2>6. Data Deletion &amp; Your Controls</h2>
            <p>You remain in control of your data at all times:</p>
            <ul class="check-list" style="margin-top:10px;">
              <li><strong>Delete Local Data:</strong> Clear saved records anytime inside ONEORA Settings, or clear site data / app storage in your browser or Android Settings (uninstalling the Android app also removes local app data).</li>
              <li><strong>Delete Cloud Sync Data:</strong> If you ever signed in for optional Cloud Sync, open <strong>Profile &amp; Settings → Delete Cloud Data</strong> inside ONEORA to permanently erase your cloud records, or email us to request manual deletion.</li>
              <li><strong>Withdraw Ad Consent or Reset Ad ID:</strong> Update your ad preference anytime in ONEORA Settings, clear browser cookies, or reset/delete your Advertising ID in Android Settings → Google → Ads.</li>
            </ul>
          </div>

          <div class="card">
            <h2>7. Contact for Privacy &amp; Deletion Requests</h2>
            <p>If you have questions about this Privacy Policy or want to request data deletion, contact us at:</p>
            <p style="margin-top:10px;"><strong>Email:</strong> <a href="mailto:${escHtml(contactEmail)}" style="color:var(--accent);text-decoration:underline;font-weight:700;">${escHtml(contactEmail)}</a> <em>(replace with your live support email in <code>site.config.json</code> before public launch)</em><br />
            <strong>Developer:</strong> ${escHtml(SITE_CONFIG.AUTHOR)} · <a href="/contact.html" style="color:var(--accent);text-decoration:underline;">Contact Page</a></p>
          </div>
        </section>
      `,
    });
  }

  if (page === 'terms') {
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Terms of Use — ONEORA',
      url: `${origin}/terms.html`,
    };
    return renderSharedPageShell({
      title: 'Terms of Use — ONEORA',
      description: 'Terms of use governing the ONEORA website, offline PWA, and Android productivity application.',
      canonicalPath: '/terms.html',
      baseUrl: origin,
      jsonLdBlocks: [jsonLd],
      bodyHtml: `
        <section class="hero-card">
          <div class="eyebrow">Terms of Use · Last Updated: December 2026</div>
          <h1>Clear, fair terms for using ONEORA.</h1>
          <p class="lead">By accessing the ONEORA website, installing the Progressive Web App (PWA), or using the ONEORA Android app, you agree to these terms.</p>
        </section>
        <section class="grid-2">
          <div class="card">
            <h2>1. Authorized Document &amp; Tool Use</h2>
            <p>PDF lock, unlock, edit, redact, metadata, and signature utilities may only be used on documents you own or are legally authorized to modify. Graphical signatures placed using Sign PDF are visual image stamps and do not replace government-issued cryptographic Digital Signature Certificates (DSC).</p>
          </div>
          <div class="card">
            <h2>2. Informational Estimates Only</h2>
            <p>Calculators, health trackers, and camera/sensor measurement utilities are provided for everyday convenience and informational estimates only. Please see our full <a href="/disclaimer.html" style="color:var(--accent);text-decoration:underline;font-weight:700;">Disclaimer</a> before relying on outputs for legal, medical, financial, or engineering decisions.</p>
          </div>
          <div class="card">
            <h2>3. Local Storage &amp; Backups</h2>
            <p>Because ONEORA stores files, notes, Khata ledgers, and Vault items locally on your device for privacy, clearing browser site data, formatting your device, or uninstalling the app without exporting a backup will permanently erase local data. You are responsible for keeping backups of critical files.</p>
          </div>
          <div class="card">
            <h2>4. Ads, Optional Upgrades &amp; Google Play Billing</h2>
            <p>Core offline tools are offered free of charge and may be supported by Google AdSense (web) or Google AdMob (Android) as described in our <a href="/privacy.html" style="color:var(--accent);text-decoration:underline;font-weight:700;">Privacy Policy</a>. Optional paid subscriptions or one-time ad-free upgrades on Android are billed and managed exclusively through Google Play Billing, subject to Google Play's cancellation and refund policies.</p>
          </div>
          <div class="card">
            <h2>5. Intellectual Property &amp; Acceptable Use</h2>
            <p>The ONEORA brand, interface design, and source assets belong to ${escHtml(SITE_CONFIG.AUTHOR)}. You retain 100% ownership of all documents, images, and records you create or process with ONEORA. You agree not to misuse or attempt to disrupt our web endpoints.</p>
          </div>
          <div class="card">
            <h2>6. Updates &amp; Contact</h2>
            <p>ONEORA is provided "as is" without warranties of uninterrupted availability. We may update features and these terms as the product evolves. Questions? Email <a href="mailto:${escHtml(contactEmail)}" style="color:var(--accent);text-decoration:underline;font-weight:700;">${escHtml(contactEmail)}</a> or visit our <a href="/contact.html" style="color:var(--accent);text-decoration:underline;">Contact page</a>.</p>
          </div>
        </section>
      `,
    });
  }

  if (page === 'disclaimer') {
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Disclaimer — ONEORA',
      url: `${origin}/disclaimer.html`,
    };
    return renderSharedPageShell({
      title: 'Disclaimer — ONEORA',
      description:
        'Important accuracy, medical, financial, sensor, and government-portal independence disclaimers for ONEORA tools.',
      canonicalPath: '/disclaimer.html',
      baseUrl: origin,
      jsonLdBlocks: [jsonLd],
      bodyHtml: `
        <section class="hero-card">
          <div class="eyebrow">Disclaimer · Last Updated: December 2026</div>
          <h1>Important accuracy &amp; independence disclosures.</h1>
          <p class="lead">ONEORA offers ~90 everyday productivity, calculation, measurement, and reference utilities. Please read these practical limits carefully before relying on tool results.</p>
        </section>
        <section class="grid-2">
          <div class="card">
            <h2>1. Financial, Tax, Gold &amp; Land Calculators</h2>
            <p>SIP, Lumpsum, Loan EMI, GST, NSE/BSE Brokerage, Gold Jewellery (Vori/Ana/Roti/Gram), and Indian Land Area (Bigha/Katha/Shatak/Acre) calculators provide mathematical estimates for planning and quick reference. Actual bank EMIs, broker contract notes, tax liabilities, jewellery making charges, and local revenue land measurements vary by institution and state rules. Always verify final numbers with a qualified accountant, broker, bank, or licensed land surveyor.</p>
          </div>
          <div class="card">
            <h2>2. Health &amp; Fitness Tools (Not Medical Advice)</h2>
            <p>BMI, BMR/daily calorie calculators, water reminders, and wellness logs in ONEORA are general informational tools only. They do not provide medical diagnosis, treatment, or dietary prescriptions. Consult a qualified doctor or healthcare professional for medical advice.</p>
          </div>
          <div class="card">
            <h2>3. Camera, GPS &amp; Sensor Measurements</h2>
            <p>Photo Ruler, Height &amp; Distance Estimator, Screen Ruler, Bubble Level, Compass, Metal Detector (µT), Sound Meter (dB), Light Meter (Lux), and GPS Map Camera rely on consumer phone or browser sensors and user calibration. Results are approximate everyday estimates and must not be used in place of calibrated laboratory, legal, safety, or professional surveying instruments.</p>
          </div>
          <div class="card">
            <h2>4. Government Portal Links &amp; PDF Signatures</h2>
            <p>ONEORA is an independent utility application and is <strong>not affiliated with, endorsed by, or connected to any government agency</strong> (including UIDAI, Income Tax India, Passport Seva, or state portals). Official portal links in Bharat Desk are provided solely as convenience bookmarks. Graphical signatures added with Sign PDF are visual annotations, not government-issued cryptographic digital signatures.</p>
          </div>
        </section>
      `,
    });
  }

  // Contact page
  const contactJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Contact ONEORA',
    url: `${origin}/contact.html`,
  };
  return renderSharedPageShell({
    title: 'Contact & Support — ONEORA',
    description:
      'Contact ONEORA for bug reports, privacy or data-deletion requests, feature ideas, or website and Android support.',
    canonicalPath: '/contact.html',
    baseUrl: origin,
    jsonLdBlocks: [contactJsonLd],
    bodyHtml: `
      <section class="grid-2" style="align-items:start;">
        <div class="hero-card" style="margin-bottom:0;">
          <div class="eyebrow">Support &amp; Feedback</div>
          <h1>Get in touch with ONEORA.</h1>
          <p class="lead">Have a bug report, feature request, Bengali/Hindi translation suggestion, or a privacy / data-deletion enquiry? Reach out anytime.</p>
          <p style="font-size:0.93rem;color:var(--muted);line-height:1.95;">
            <strong style="color:var(--text);">Support Email:</strong> <a href="mailto:${escHtml(contactEmail)}" style="color:var(--accent);text-decoration:underline;font-weight:700;">${escHtml(contactEmail)}</a><br />
            <strong style="color:var(--text);">Developer:</strong> ${escHtml(SITE_CONFIG.AUTHOR)}<br />
            <strong style="color:var(--text);">Platforms:</strong> Web (Desktop &amp; Mobile), Installable PWA &amp; Android<br />
            <strong style="color:var(--text);">Languages:</strong> English, বাংলা &amp; हिन्दी
          </p>
          <div class="cta-row" style="margin-top:20px;">
            <a href="/app" class="btn btn-primary">Open Web App →</a>
            <a href="/privacy.html" class="btn btn-secondary">Privacy Policy</a>
            <a href="/disclaimer.html" class="btn btn-secondary">Disclaimer</a>
          </div>
        </div>
        <form id="oneoraContactPageForm" class="card" novalidate>
          <h2>Send a Message</h2>
          <div class="form-field">
            <label for="cpName">Your Name</label>
            <input id="cpName" type="text" required maxlength="80" placeholder="Enter your name" />
          </div>
          <div class="form-field">
            <label for="cpEmail">Email Address</label>
            <input id="cpEmail" type="email" required maxlength="120" placeholder="you@example.com" />
          </div>
          <div class="form-field">
            <label for="cpTopic">Topic</label>
            <input id="cpTopic" type="text" maxlength="100" placeholder="Bug report, feature request, privacy or deletion request" />
          </div>
          <div class="form-field">
            <label for="cpMsg">Message</label>
            <textarea id="cpMsg" rows="4" required maxlength="1200" placeholder="Tell us how we can help..."></textarea>
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%;">Submit Message</button>
          <p id="cpStatus" role="status" aria-live="polite" style="margin-top:12px;font-size:0.88rem;font-weight:700;min-height:22px;"></p>
        </form>
      </section>
      <script>
        (function(){
          var form = document.getElementById('oneoraContactPageForm');
          var status = document.getElementById('cpStatus');
          if (!form) return;
          form.addEventListener('submit', function(e){
            e.preventDefault();
            var name = (document.getElementById('cpName').value || '').trim();
            var email = (document.getElementById('cpEmail').value || '').trim();
            var topic = (document.getElementById('cpTopic').value || '').trim();
            var msg = (document.getElementById('cpMsg').value || '').trim();
            if (!name || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || msg.length < 8) {
              status.style.color = '#DC2626';
              status.textContent = 'Please enter your name, a valid email address, and at least 8 characters.';
              return;
            }
            var payload = {
              type: topic || 'Website Contact',
              contact: name + ' <' + email + '>',
              message: msg
            };
            status.style.color = '#5B3FD0';
            status.textContent = 'Sending message…';
            fetch('/api/feedback', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
              body: JSON.stringify(payload)
            }).then(function(res){
              if (res && res.ok) {
                status.style.color = '#059669';
                status.textContent = 'Thank you, ' + name + '! Your message has been sent.';
                form.reset();
                return;
              }
              throw new Error('fallback');
            }).catch(function(){
              try {
                var saved = JSON.parse(localStorage.getItem('oneora_contact_drafts_v1') || '[]');
                saved.unshift({ name: name, email: email, topic: topic, msg: msg, ts: Date.now() });
                localStorage.setItem('oneora_contact_drafts_v1', JSON.stringify(saved.slice(0, 10)));
              } catch(_) {}
              status.style.color = '#059669';
              status.textContent = 'Message saved locally. You can also email us directly at ${escHtml(contactEmail)}.';
              form.reset();
            });
          });
        })();
      </script>
    `,
  });
}

export function generateSitemapXml(baseUrl = SITE_CONFIG.SITE_URL): string {
  const origin = baseUrl.replace(/\/+$/, '');
  const staticUrls = [
    { loc: `${origin}/`, changefreq: 'weekly', priority: '1.0' },
    { loc: `${origin}/app`, changefreq: 'weekly', priority: '0.95' },
    { loc: `${origin}/about.html`, changefreq: 'monthly', priority: '0.7' },
    { loc: `${origin}/privacy.html`, changefreq: 'monthly', priority: '0.6' },
    { loc: `${origin}/terms.html`, changefreq: 'monthly', priority: '0.6' },
    { loc: `${origin}/disclaimer.html`, changefreq: 'monthly', priority: '0.6' },
    { loc: `${origin}/contact.html`, changefreq: 'monthly', priority: '0.6' },
  ];

  const toolUrls = ONEORA_SEO_TOOLS.map((t) => ({
    loc: `${origin}/tools/${t.slug}/`,
    changefreq: 'weekly',
    priority: '0.85',
  }));

  const all = [...staticUrls, ...toolUrls];
  const entries = all
    .map(
      (u) =>
        `  <url>\n    <loc>${escHtml(u.loc)}</loc>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

