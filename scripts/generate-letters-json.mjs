import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.resolve(__dirname, "../public/data/letters-templates.json");

const CATEGORIES = [
  { id: "schemes", icon: "shield", en: "Govt Schemes", bn: "সরকারি প্রকল্প", hi: "सरकारी योजनाएं" },
  { id: "certs", icon: "award", en: "Certificates", bn: "সনদপত্র", hi: "प्रमाण पत्र" },
  { id: "ids", icon: "card", en: "ID & Documents", bn: "পরিচয়পত্র ও নথি", hi: "पहचान पत्र व दस्तावेज़" },
  { id: "education", icon: "book", en: "Education", bn: "শিক্ষা", hi: "शिक्षा" },
  { id: "job", icon: "briefcase", en: "Job & Work", bn: "চাকরি ও কর্মক্ষেত্র", hi: "नौकरी व कार्य" },
  { id: "banking", icon: "bank", en: "Banking", bn: "ব্যাংকিং", hi: "बैंकिंग" },
  { id: "civic", icon: "building", en: "Utilities & Civic", bn: "নাগরিক ও পরিষেবা", hi: "नागरिक सुविधाएं" },
  { id: "legal", icon: "scale", en: "Police & Legal", bn: "পুলিশ ও আইন", hi: "पुलिस व कानूनी" },
  { id: "health", icon: "heart", en: "Health", bn: "স্বাস্থ্য", hi: "स्वास्थ्य" },
  { id: "farmers", icon: "leaf", en: "Farmers", bn: "কৃষি ও কৃষক", hi: "किसान" }
];

// Reusable template-specific field definitions in EN / BN / HI
const F = {
  ref: { key: "ref_no", en: "Reference / Card / Application No.", bn: "রেফারেন্স / কার্ড / আবেদন নম্বর", hi: "संदर्भ / कार्ड / आवेदन संख्या", ph: "e.g. WB/2026/00124" },
  aadhaar: { key: "id_last4", en: "ID / Aadhaar (last 4 digits)", bn: "পরিচয়পত্র / আধার (শেষ ৪ সংখ্যা)", hi: "पहचान / आधार (अंतिम 4 अंक)", ph: "XXXX" },
  dob: { key: "dob", en: "Date of Birth / Age", bn: "জন্মতারিখ / বয়স", hi: "जन्म तिथि / आयु", ph: "DD/MM/YYYY" },
  member: { key: "member_name", en: "Family Member / Person Name", bn: "পরিবারের সদস্য / ব্যক্তির নাম", hi: "परिवार के सदस्य / व्यक्ति का नाम", ph: "Full name" },
  relation: { key: "relation", en: "Relation", bn: "সম্পর্ক", hi: "संबंध", ph: "Son / Daughter / Spouse" },
  reason: { key: "reason", en: "Reason / Brief Details", bn: "কারণ / সংক্ষিপ্ত বিবরণ", hi: "कारण / संक्षिप्त विवरण", ph: "Write brief details" },
  amount: { key: "amount", en: "Amount (₹)", bn: "টাকার পরিমাণ (₹)", hi: "राशि (₹)", ph: "e.g. 15000" },
  acct: { key: "account_no", en: "Account / Consumer / Policy No.", bn: "অ্যাকাউন্ট / গ্রাহক / পলিসি নম্বর", hi: "खाता / उपभोक्ता / पॉलिसी संख्या", ph: "Account / ID number" },
  wrongVal: { key: "wrong_val", en: "Incorrect Entry", bn: "ভুল তথ্য", hi: "गलत विवरण", ph: "Current incorrect detail" },
  rightVal: { key: "right_val", en: "Correct Entry", bn: "সঠিক তথ্য", hi: "सही विवरण", ph: "Correct detail to update" },
  dates: { key: "period", en: "Date Range / Duration", bn: "সময়সীমা / তারিখ", hi: "अवधि / दिनांक", ph: "From DD/MM to DD/MM" },
  classInfo: { key: "class_info", en: "Class / Course / Roll No.", bn: "শ্রেণি / কোর্স / রোল নম্বর", hi: "कक्षा / पाठ्यक्रम / रोल नंबर", ph: "e.g. Class X, Roll 12" },
  role: { key: "role_info", en: "Designation / Post / Dept.", bn: "পদবি / বিভাগ", hi: "पद / विभाग", ph: "Post or department" },
  land: { key: "land_info", en: "Mouza / Plot / Khata / Area", bn: "মৌজা / দাগ / খতিয়ান / জমির পরিমাণ", hi: "मौजा / खसरा / खाता / क्षेत्रफल", ph: "Plot & area details" },
  item: { key: "item_desc", en: "Item / Document / Crop Details", bn: "বস্তু / নথি / ফসলের বিবরণ", hi: "वस्तु / दस्तावेज़ / फसल विवरण", ph: "Describe item" },
  place: { key: "location", en: "Ward / Village / Exact Location", bn: "ওয়ার্ড / গ্রাম / সঠিক স্থান", hi: "वार्ड / गांव / सटीक स्थान", ph: "Location details" },
  income: { key: "annual_income", en: "Annual Family Income (₹)", bn: "বার্ষিক পারিবারিক আয় (₹)", hi: "वार्षिक पारिवारिक आय (₹)", ph: "e.g. 85000" },
  txDate: { key: "tx_date", en: "Transaction / Incident Date", bn: "লেনদেন / ঘটনার তারিখ", hi: "लेन-देन / घटना की तिथि", ph: "DD/MM/YYYY" },
  encl: { key: "enclosures", en: "Documents Attached", bn: "সংযুক্ত নথিপত্র", hi: "संलग्न दस्तावेज़", ph: "ID proof, copy of card" }
};

function makeDraft({ officeEn, officeBn, officeHi, subjEn, subjBn, subjHi, bodyEn, bodyBn, bodyHi, extraEn = "", extraBn = "", extraHi = "" }) {
  const en = [
    `Date: {{date}}`,
    ``,
    `To,`,
    `{{office}}`,
    `(${officeEn})`,
    ``,
    `Subject: ${subjEn}`,
    ``,
    `Respected Sir / Madam,`,
    ``,
    bodyEn,
    extraEn ? `\n${extraEn}` : "",
    ``,
    `I kindly request you to consider my application and take necessary action at the earliest. Copies of supporting documents are enclosed for verification.`,
    ``,
    `Thanking you,`,
    ``,
    `Yours faithfully,`,
    `Name: {{name}}`,
    `Address: {{address}}`,
    `Phone: {{phone}}`
  ].filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n");

  const bn = [
    `তারিখ: {{date}}`,
    ``,
    `প্রতি,`,
    `{{office}}`,
    `(${officeBn})`,
    ``,
    `বিষয়: ${subjBn}`,
    ``,
    `মহাশয় / মহাশয়া,`,
    ``,
    bodyBn,
    extraBn ? `\n${extraBn}` : "",
    ``,
    `অতএব বিনীত অনুরোধ, আমার আবেদনটি সহানুভূতির সঙ্গে বিবেচনা করে প্রয়োজনীয় ব্যবস্থা গ্রহণ করলে বিশেষ উপকৃত হব। যাচাইয়ের জন্য প্রয়োজনীয় নথিপত্রের অনুলিপি সংযুক্ত করা হলো।`,
    ``,
    `বিনীত নিবেদক / নিবেদিকা,`,
    `নাম: {{name}}`,
    `ঠিকানা: {{address}}`,
    `ফোন: {{phone}}`
  ].filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n");

  const hi = [
    `दिनांक: {{date}}`,
    ``,
    `सेवा में,`,
    `{{office}}`,
    `(${officeHi})`,
    ``,
    `विषय: ${subjHi}`,
    ``,
    `महोदय / महोदया,`,
    ``,
    bodyHi,
    extraHi ? `\n${extraHi}` : "",
    ``,
    `अतः आपसे विनम्र अनुरोध है कि मेरे आवेदन पर सहानुभूतिपूर्वक विचार कर आवश्यक कार्रवाई करने की कृपा करें। सत्यापन हेतु आवश्यक दस्तावेज़ों की प्रतियाँ संलग्न हैं।`,
    ``,
    `धन्यवाद सहित,`,
    ``,
    `भवदीय / भवदीया,`,
    `नाम: {{name}}`,
    `पता: {{address}}`,
    `फ़ोन: {{phone}}`
  ].filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n");

  return { en, bn, hi };
}

function t(id, cat, title, desc, fields, opts) {
  const defaultOffice = opts.defaultOffice || {
    en: "The Concerned Officer",
    bn: "সংশ্লিষ্ট আধিকারিক",
    hi: "संबंधित अधिकारी"
  };
  const body = makeDraft({
    officeEn: defaultOffice.en,
    officeBn: defaultOffice.bn,
    officeHi: defaultOffice.hi,
    subjEn: opts.subj.en,
    subjBn: opts.subj.bn,
    subjHi: opts.subj.hi,
    bodyEn: opts.body.en,
    bodyBn: opts.body.bn,
    bodyHi: opts.body.hi,
    extraEn: opts.extra ? opts.extra.en : "",
    extraBn: opts.extra ? opts.extra.bn : "",
    extraHi: opts.extra ? opts.extra.hi : ""
  });
  return {
    id,
    cat,
    title,
    desc,
    defaultOffice,
    fields: fields.map((f) => ({ key: f.key, en: f.en, bn: f.bn, hi: f.hi, ph: f.ph })),
    body,
    keywords: [id, cat, title.en, title.bn, title.hi, desc.en, opts.kw || ""].join(" ").toLowerCase()
  };
}

const TEMPLATES = [
  // =========================================================================
  // 1. GOVERNMENT SCHEMES & BENEFITS (22)
  // =========================================================================
  t("sch_annapurna", "schemes",
    { en: "Annapurna Yojana Application", bn: "অন্নপূর্ণা যোজনার আবেদন", hi: "अन्नपूर्णा योजना आवेदन" },
    { en: "Apply for monthly food grain benefit under Annapurna scheme.", bn: "অন্নপূর্ণা প্রকল্পে মাসিক খাদ্যশস্যের সুবিধার জন্য আবেদন।", hi: "अन्नपूर्णा योजना के अंतर्गत मासिक राशन लाभ हेतु आवेदन।" },
    [F.dob, F.aadhaar, F.income],
    {
      defaultOffice: { en: "Block Development Officer / Food Supply Office", bn: "ব্লক উন্নয়ন আধিকারিক / খাদ্য দপ্তর", hi: "खंड विकास अधिकारी / खाद्य आपूर्ति कार्यालय" },
      subj: { en: "Application for Annapurna Yojana Benefit", bn: "অন্নপূর্ণা যোজনার সুবিধার জন্য আবেদন", hi: "अन्नपूर्णा योजना का लाभ प्रदान करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, residing at {{address}}, respectfully submit that I am an eligible citizen (DOB/Age: {{dob}}, ID last 4: {{id_last4}}) with annual family income of ₹{{annual_income}}. I do not receive any regular pension and kindly request enrollment under Annapurna Yojana.",
        bn: "আমি {{name}}, ঠিকানা: {{address}}, বিনীতভাবে জানাচ্ছি যে আমি একজন যোগ্য নাগরিক (জন্মতারিখ/বয়স: {{dob}}, পরিচয়পত্রের শেষ ৪ সংখ্যা: {{id_last4}}) এবং আমার বার্ষিক পারিবারিক আয় ₹{{annual_income}}। আমি কোনো নিয়মিত পেনশন পাই না, তাই অন্নপূর্ণা যোজনায় নাম নথিভুক্ত করার অনুরোধ করছি।",
        hi: "मैं {{name}}, निवासी {{address}}, विनम्रतापूर्वक निवेदन करता/करती हूँ कि मैं एक पात्र नागरिक हूँ (जन्म तिथि/आयु: {{dob}}, पहचान अंतिम 4 अंक: {{id_last4}}) तथा मेरी वार्षिक पारिवारिक आय ₹{{annual_income}} है। मुझे कोई नियमित पेंशन नहीं मिलती है, अतः अन्नपूर्णा योजना में नाम जोड़ने की कृपा करें।"
      },
      kw: "food grain senior citizen ration yojana"
    }
  ),
  t("sch_old_age_pension", "schemes",
    { en: "Old Age Pension Application", bn: "বার্ধক্য ভাতার আবেদন", hi: "वृद्धावस्था पेंशन आवेदन" },
    { en: "Apply for monthly senior citizen old age pension.", bn: "বয়স্ক নাগরিকদের মাসিক বার্ধক্য ভাতার জন্য আবেদন।", hi: "वरिष्ठ नागरिकों हेतु मासिक वृद्धावस्था पेंशन आवेदन।" },
    [F.dob, F.income, F.acct],
    {
      defaultOffice: { en: "Block Development Officer / Municipality", bn: "বিডিও অফিস / পৌরসভা", hi: "खंड विकास अधिकारी / नगरपालिका" },
      subj: { en: "Application for Old Age Pension", bn: "বার্ধক্য ভাতা মঞ্জুরের জন্য আবেদন", hi: "वृद्धावस्था पेंशन स्वीकृत करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, aged/born {{dob}}, residing at {{address}}, have no regular source of livelihood (annual income: ₹{{annual_income}}). Kindly approve Old Age Pension credited to my bank account {{account_no}}.",
        bn: "আমি {{name}}, জন্মতারিখ/বয়স: {{dob}}, ঠিকানা: {{address}}, আমার কোনো নিয়মিত আয়ের উৎস নেই (বার্ষিক আয়: ₹{{annual_income}})। অনুগ্রহ করে আমার ব্যাংক অ্যাকাউন্ট {{account_no}}-এ মাসিক বার্ধক্য ভাতা মঞ্জুর করুন।",
        hi: "मैं {{name}}, जन्म तिथि/आयु: {{dob}}, निवासी {{address}}, मेरी आय का कोई नियमित साधन नहीं है (वार्षिक आय: ₹{{annual_income}})। कृपया मेरे बैंक खाते {{account_no}} में मासिक वृद्धावस्था पेंशन स्वीकृत करें।"
      },
      kw: "senior pension vridha briddha bhata"
    }
  ),
  t("sch_widow_pension", "schemes",
    { en: "Widow Pension Application", bn: "বিধবা ভাতার আবেদন", hi: "विधवा पेंशन आवेदन" },
    { en: "Request monthly financial assistance under Widow Pension.", bn: "বিধবা ভাতা প্রকল্পে মাসিক আর্থিক সহায়তার আবেদন।", hi: "विधवा पेंशन योजना के अंतर्गत मासिक सहायता हेतु आवेदन।" },
    [F.member, F.income, F.acct],
    {
      defaultOffice: { en: "Block Development Officer / Social Welfare Office", bn: "বিডিও অফিস / সমাজকল্যাণ দপ্তর", hi: "खंड विकास अधिकारी / समाज कल्याण कार्यालय" },
      subj: { en: "Application for Widow Pension Scheme", bn: "বিধবা ভাতার জন্য আবেদন", hi: "विधवा पेंशन योजना हेतु आवेदन" },
      body: {
        en: "I, {{name}}, wife of late {{member_name}}, residing at {{address}}, am facing financial hardship (annual family income: ₹{{annual_income}}). Kindly sanction Widow Pension into my bank account {{account_no}}.",
        bn: "আমি {{name}}, স্বামী স্বর্গীয় {{member_name}}, ঠিকানা: {{address}}, বর্তমানে আর্থিক কষ্টের মধ্যে রয়েছি (বার্ষিক আয়: ₹{{annual_income}})। অনুগ্রহ করে আমার ব্যাংক অ্যাকাউন্ট {{account_no}}-এ বিধবা ভাতা মঞ্জুর করুন।",
        hi: "मैं {{name}}, स्वर्गीय {{member_name}} की पत्नी, निवासी {{address}}, आर्थिक कठिनाई का सामना कर रही हूँ (वार्षिक आय: ₹{{annual_income}})। कृपया मेरे बैंक खाते {{account_no}} में विधवा पेंशन स्वीकृत करें।"
      },
      kw: "widow bidhoba vidhwa pension"
    }
  ),
  t("sch_disability_pension", "schemes",
    { en: "Disability Pension Application", bn: "প্রতিবন্ধী ভাতার আবেদন", hi: "दिव्यांग पेंशन आवेदन" },
    { en: "Apply for monthly pension for persons with disabilities.", bn: "বিশেষভাবে সক্ষম ব্যক্তিদের মাসিক ভাতার জন্য আবেদন।", hi: "दिव्यांगजन हेतु मासिक पेंशन के लिए आवेदन।" },
    [F.ref, F.dob, F.acct],
    {
      defaultOffice: { en: "Block Development Officer / Social Welfare Office", bn: "বিডিও অফিস / সমাজকল্যাণ দপ্তর", hi: "खंड विकास अधिकारी / समाज कल्याण कार्यालय" },
      subj: { en: "Application for Disability Pension", bn: "প্রতিবন্ধী ভাতার জন্য আবেদন", hi: "दिव्यांग पेंशन हेतु आवेदन" },
      body: {
        en: "I, {{name}}, DOB/Age: {{dob}}, residing at {{address}}, hold Disability Certificate / UDID No. {{ref_no}}. Kindly approve monthly Disability Pension to my bank account {{account_no}}.",
        bn: "আমি {{name}}, জন্মতারিখ/বয়স: {{dob}}, ঠিকানা: {{address}}, আমার প্রতিবন্ধী শংসাপত্র / UDID নম্বর {{ref_no}}। অনুগ্রহ করে আমার ব্যাংক অ্যাকাউন্ট {{account_no}}-এ মাসিক প্রতিবন্ধী ভাতা মঞ্জুর করুন।",
        hi: "मैं {{name}}, जन्म तिथि/आयु: {{dob}}, निवासी {{address}}, मेरा दिव्यांग प्रमाण पत्र / UDID संख्या {{ref_no}} है। कृपया मेरे बैंक खाते {{account_no}} में मासिक दिव्यांग पेंशन स्वीकृत करें।"
      },
      kw: "udid handicapped divyang pratibandhi"
    }
  ),
  t("sch_lakshmir_bhandar", "schemes",
    { en: "Lakshmir Bhandar Application", bn: "লক্ষ্মীর ভাণ্ডার আবেদন", hi: "लक्ष्मी भंडार आवेदन" },
    { en: "Application or status correction for Lakshmir Bhandar scheme.", bn: "লক্ষ্মীর ভাণ্ডার প্রকল্পে আবেদন বা তথ্য সংশোধনের চিঠি।", hi: "लक्ष्मी भंडार योजना में आवेदन या विवरण सुधार हेतु पत्र।" },
    [F.ref, F.acct, F.reason],
    {
      defaultOffice: { en: "Duare Sarkar Camp / BDO / Municipality Office", bn: "দুয়ারে সরকার ক্যাম্প / বিডিও / পৌরসভা", hi: "दुआरे सरकार शिविर / बीडीओ / नगरपालिका" },
      subj: { en: "Request regarding Lakshmir Bhandar Scheme", bn: "লক্ষ্মীর ভাণ্ডার প্রকল্প সংক্রান্ত আবেদন", hi: "लक्ष्मी भंडार योजना से संबंधित आवेदन" },
      body: {
        en: "I, {{name}}, residing at {{address}}, am submitting this request regarding Lakshmir Bhandar (Ref/Swasthya Sathi No.: {{ref_no}}, Bank Account: {{account_no}}). Details: {{reason}}.",
        bn: "আমি {{name}}, ঠিকানা: {{address}}, লক্ষ্মীর ভাণ্ডার প্রকল্প সংক্রান্ত এই আবেদনটি জমা দিচ্ছি (রেফারেন্স/স্বাস্থ্যসাথী নং: {{ref_no}}, ব্যাংক অ্যাকাউন্ট: {{account_no}})। বিবরণ: {{reason}}।",
        hi: "मैं {{name}}, निवासी {{address}}, लक्ष्मी भंडार योजना हेतु यह आवेदन प्रस्तुत कर रही हूँ (संदर्भ/कार्ड संख्या: {{ref_no}}, बैंक खाता: {{account_no}})। विवरण: {{reason}}।"
      },
      kw: "wb women grant laxmi bhandar"
    }
  ),
  t("sch_kanyashree", "schemes",
    { en: "Kanyashree Scheme Application", bn: "কন্যাশ্রী প্রকল্পের আবেদন", hi: "कन्याश्री योजना आवेदन" },
    { en: "Request enrollment, renewal or grant release under Kanyashree.", bn: "কন্যাশ্রী প্রকল্পে নাম নথিভুক্তি বা অনুদান সংক্রান্ত আবেদন।", hi: "कन्याश्री योजना में नामांकन या अनुदान हेतु आवेदन।" },
    [F.classInfo, F.ref, F.acct],
    {
      defaultOffice: { en: "Head of Institution / Block Social Welfare Office", bn: "বিদ্যালয়ের প্রধান শিক্ষক / ব্লক সমাজকল্যাণ দপ্তর", hi: "संस्था प्रमुख / खंड समाज कल्याण अधिकारी" },
      subj: { en: "Application for Kanyashree Prakalpa (K1/K2/K3)", bn: "কন্যাশ্রী প্রকল্পের (K1/K2/K3) জন্য আবেদন", hi: "कन्याश्री प्रकल्प (K1/K2/K3) हेतु आवेदन" },
      body: {
        en: "I, {{name}}, studying in {{class_info}}, submit my request for Kanyashree Prakalpa (ID/Ref: {{ref_no}}). Kindly verify my details and process the grant to my account {{account_no}}.",
        bn: "আমি {{name}}, শ্রেণি/কোর্স: {{class_info}}, কন্যাশ্রী প্রকল্পের (আইডি/রেফারেন্স: {{ref_no}}) জন্য আবেদন করছি। অনুগ্রহ করে আমার তথ্য যাচাই করে ব্যাংক অ্যাকাউন্ট {{account_no}}-এ অনুদান মঞ্জুর করুন।",
        hi: "मैं {{name}}, कक्षा/पाठ्यक्रम: {{class_info}}, कन्याश्री योजना (आईडी/संदर्भ: {{ref_no}}) हेतु आवेदन कर रही हूँ। कृपया मेरे विवरण सत्यापित कर मेरे खाते {{account_no}} में राशि जारी करें।"
      },
      kw: "girl student wb k1 k2"
    }
  ),
  t("sch_swasthya_sathi", "schemes",
    { en: "Swasthya Sathi Card Application", bn: "স্বাস্থ্যসাথী কার্ডের আবেদন", hi: "स्वास्थ्य साथी कार्ड आवेदन" },
    { en: "Apply for new Swasthya Sathi card or add family member.", bn: "নতুন স্বাস্থ্যসাথী কার্ড বা পরিবারের সদস্য যুক্ত করার আবেদন।", hi: "नया स्वास्थ्य साथी कार्ड या सदस्य जोड़ने हेतु आवेदन।" },
    [F.ref, F.member, F.relation],
    {
      defaultOffice: { en: "Block Development Officer / Swasthya Sathi Cell", bn: "বিডিও অফিস / স্বাস্থ্যসাথী সেল", hi: "खंड विकास अधिकारी / स्वास्थ्य साथी प्रकोष्ठ" },
      subj: { en: "Request for Swasthya Sathi Card / Member Update", bn: "স্বাস্থ্যসাথী কার্ড / সদস্য সংযোজনের আবেদন", hi: "स्वास्थ्य साथी कार्ड / सदस्य नाम जोड़ने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, residing at {{address}}, request issuance / update of Swasthya Sathi Card (Card/URN No.: {{ref_no}}). Family member details: {{member_name}} ({{relation}}).",
        bn: "আমি {{name}}, ঠিকানা: {{address}}, স্বাস্থ্যসাথী কার্ড ইস্যু বা আপডেটের (কার্ড/URN নং: {{ref_no}}) অনুরোধ করছি। সদস্যের বিবরণ: {{member_name}} ({{relation}})।",
        hi: "मैं {{name}}, निवासी {{address}}, स्वास्थ्य साथी कार्ड जारी करने / अद्यतन करने (कार्ड/URN सं.: {{ref_no}}) का अनुरोध करता/करती हूँ। सदस्य विवरण: {{member_name}} ({{relation}})।"
      },
      kw: "health card wb urn"
    }
  ),
  t("sch_pm_awas", "schemes",
    { en: "PM Awas Yojana Application", bn: "প্রধানমন্ত্রী আবাস যোজনার আবেদন", hi: "पीएम आवास योजना आवेदन" },
    { en: "Apply for housing assistance under PM Awas Yojana.", bn: "প্রধানমন্ত্রী আবাস যোজনায় গৃহ নির্মাণের সহায়তার আবেদন।", hi: "प्रधानमंत्री आवास योजना के तहत आवास सहायता आवेदन।" },
    [F.income, F.land, F.aadhaar],
    {
      defaultOffice: { en: "BDO / Panchayat / Municipal Commissioner", bn: "বিডিও / পঞ্চায়েত / পৌর কমিশনার", hi: "बीडीओ / पंचायत / नगर आयुक्त" },
      subj: { en: "Application for Housing under PM Awas Yojana", bn: "প্রধানমন্ত্রী আবাস যোজনায় ঘরের জন্য আবেদন", hi: "प्रधानमंत्री आवास योजना के अंतर्गत आवास हेतु आवेदन" },
      body: {
        en: "I, {{name}}, residing at {{address}}, do not own a pucca house. With annual family income ₹{{annual_income}} and plot details {{land_info}} (ID last 4: {{id_last4}}), I kindly request inclusion in PM Awas Yojana.",
        bn: "আমি {{name}}, ঠিকানা: {{address}}, আমার কোনো পাকা বাড়ি নেই। আমার বার্ষিক পারিবারিক আয় ₹{{annual_income}} এবং জমির বিবরণ {{land_info}} (পরিচয়পত্রের শেষ ৪ সংখ্যা: {{id_last4}})। অনুগ্রহ করে প্রধানমন্ত্রী আবাস যোজনায় আমার নাম নথিভুক্ত করুন।",
        hi: "मैं {{name}}, निवासी {{address}}, मेरे पास कोई पक्का मकान नहीं है। मेरी वार्षिक आय ₹{{annual_income}} एवं भूमि विवरण {{land_info}} है (पहचान अंतिम 4 अंक: {{id_last4}})। कृपया पीएम आवास योजना में मेरा नाम शामिल करें।"
      },
      kw: "pmay house housing bangla abas"
    }
  ),
  t("sch_pm_kisan_fix", "schemes",
    { en: "PM-KISAN Correction Request", bn: "পিএম-কিষাণ তথ্য সংশোধনের আবেদন", hi: "पीएम-किसान विवरण सुधार आवेदन" },
    { en: "Correct name, bank account, or e-KYC issue in PM-KISAN.", bn: "পিএম-কিষাণ অ্যাকাউন্টের নাম, ব্যাংক বা ই-কেওয়াইসি সংশোধন।", hi: "पीएम-किसान में नाम, बैंक खाता या ई-केवाईसी सुधार हेतु।" },
    [F.ref, F.wrongVal, F.rightVal],
    {
      defaultOffice: { en: "Block Agriculture Officer / Krishi Office", bn: "ব্লক কৃষি আধিকারিক / কৃষি দপ্তর", hi: "खंड कृषि अधिकारी / कृषि कार्यालय" },
      subj: { en: "Correction Request for PM-KISAN Beneficiary Record", bn: "পিএম-কিষাণ নথিতে তথ্য সংশোধনের আবেদন", hi: "पीएम-किसान लाभार्थी रिकॉर्ड सुधार हेतु आवेदन" },
      body: {
        en: "I, {{name}}, am a PM-KISAN beneficiary (Reg. No.: {{ref_no}}). Please correct my record from '{{wrong_val}}' to '{{right_val}}' so that pending installments are credited smoothly.",
        bn: "আমি {{name}}, একজন পিএম-কিষাণ উপভোক্তা (রেজিস্ট্রেশন নং: {{ref_no}})। অনুগ্রহ করে আমার তথ্য '{{wrong_val}}' থেকে পরিবর্তন করে '{{right_val}}' করুন যাতে কিস্তির টাকা সঠিকভাবে জমা হয়।",
        hi: "मैं {{name}}, पीएम-किसान लाभार्थी हूँ (पंजीयन सं.: {{ref_no}})। कृपया मेरे रिकॉर्ड में '{{wrong_val}}' को सुधार कर '{{right_val}}' कर दें ताकि किश्त समय पर प्राप्त हो सके।"
      },
      kw: "kisan installment ekyc correction"
    }
  ),
  t("sch_kcc_apply", "schemes",
    { en: "Kisan Credit Card Application", bn: "কিষাণ ক্রেডিট কার্ড (KCC) আবেদন", hi: "किसान क्रेडिट कार्ड (KCC) आवेदन" },
    { en: "Request new Kisan Credit Card under government farmer scheme.", bn: "সরকারি কৃষি প্রকল্পে নতুন কিষাণ ক্রেডিট কার্ডের আবেদন।", hi: "सरकारी योजना के तहत नए किसान क्रेडिट कार्ड हेतु आवेदन।" },
    [F.land, F.amount, F.item],
    {
      defaultOffice: { en: "Branch Manager / Agriculture Office", bn: "ব্যাংক শাখা ব্যবস্থাপক / কৃষি দপ্তর", hi: "शाखा प्रबंधक / कृषि कार्यालय" },
      subj: { en: "Application for Kisan Credit Card (KCC)", bn: "কিষাণ ক্রেডিট কার্ড (KCC) ইস্যুর আবেদন", hi: "किसान क्रेडिट कार्ड (KCC) जारी करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, cultivate agricultural land ({{land_info}}) growing {{item_desc}}. I request a Kisan Credit Card with credit limit of ₹{{amount}} to support seasonal farming expenses.",
        bn: "আমি {{name}}, চাষযোগ্য জমি ({{land_info}})-তে {{item_desc}} চাষ করি। মৌসুমি চাষের খরচের জন্য আমি ₹{{amount}} সীমার একটি কিষাণ ক্রেডিট কার্ডের আবেদন করছি।",
        hi: "मैं {{name}}, कृषि भूमि ({{land_info}}) पर {{item_desc}} की खेती करता/करती हूँ। मौसमी कृषि व्यय हेतु मैं ₹{{amount}} की सीमा वाले किसान क्रेडिट कार्ड का आवेदन करता/करती हूँ।"
      },
      kw: "kcc farmer card loan"
    }
  ),
  t("sch_ayushman", "schemes",
    { en: "Ayushman Bharat Card Application", bn: "আয়ুষ্মান ভারত কার্ডের আবেদন", hi: "आयुष्मान भारत कार्ड आवेदन" },
    { en: "Apply for PM-JAY / Ayushman Bharat health coverage card.", bn: "আয়ুষ্মান ভারত স্বাস্থ্যবিমা কার্ডের জন্য আবেদন।", hi: "आयुष्मान भारत (पीएम-जेएवाई) स्वास्थ्य कार्ड हेतु आवेदन।" },
    [F.aadhaar, F.ref, F.member],
    {
      defaultOffice: { en: "District Health Office / Common Service Centre", bn: "জেলা স্বাস্থ্য দপ্তর / সেবা কেন্দ্র", hi: "जिला स्वास्थ्य कार्यालय / जन सेवा केंद्र" },
      subj: { en: "Application for Ayushman Bharat (PM-JAY) Card", bn: "আয়ুষ্মান ভারত কার্ড ইস্যুর আবেদন", hi: "आयुष्मान भारत कार्ड जारी करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, residing at {{address}}, request issuance of Ayushman Bharat (PM-JAY) card (Ration/Family ID: {{ref_no}}, Aadhaar last 4: {{id_last4}}). Family head/member: {{member_name}}.",
        bn: "আমি {{name}}, ঠিকানা: {{address}}, আয়ুষ্মান ভারত (PM-JAY) কার্ড ইস্যুর আবেদন করছি (রেশন/ফ্যামিলি আইডি: {{ref_no}}, আধার শেষ ৪ সংখ্যা: {{id_last4}})। পরিবারের প্রধান/সদস্য: {{member_name}}।",
        hi: "मैं {{name}}, निवासी {{address}}, आयुष्मान भारत (पीएम-जेएवाई) कार्ड जारी करने का अनुरोध करता/करती हूँ (राशन/फैमिली आईडी: {{ref_no}}, आधार अंतिम 4 अंक: {{id_last4}})। सदस्य: {{member_name}}।"
      },
      kw: "pmjay health insurance card"
    }
  ),
  t("sch_ujjwala", "schemes",
    { en: "Ujjwala Gas Connection Application", bn: "উজ্জ্বলা গ্যাস সংযোগের আবেদন", hi: "उज्ज्वला गैस कनेक्शन आवेदन" },
    { en: "Apply for subsidized LPG connection under PM Ujjwala Yojana.", bn: "প্রধানমন্ত্রী উজ্জ্বলা যোজনায় এলপিজি গ্যাস সংযোগের আবেদন।", hi: "पीएम उज्ज्वला योजना के तहत गैस कनेक्शन हेतु आवेदन।" },
    [F.ref, F.aadhaar, F.acct],
    {
      defaultOffice: { en: "LPG Gas Distributor Agency", bn: "এলপিজি গ্যাস ডিস্ট্রিবিউটর অফিস", hi: "एलपीजी गैस एजेंसी कार्यालय" },
      subj: { en: "Application for LPG Connection under PM Ujjwala Yojana", bn: "উজ্জ্বলা যোজনায় গ্যাস সংযোগের আবেদন", hi: "पीएम उज्ज्वला योजना के अंतर्गत गैस कनेक्शन आवेदन" },
      body: {
        en: "I, {{name}}, residing at {{address}}, do not have an LPG connection in my household. With Ration Card {{ref_no}}, ID last 4: {{id_last4}}, and Bank Account {{account_no}}, I apply for PM Ujjwala Yojana.",
        bn: "আমি {{name}}, ঠিকানা: {{address}}, আমার পরিবারে কোনো এলপিজি গ্যাস সংযোগ নেই। রেশন কার্ড নং {{ref_no}}, পরিচয়পত্রের শেষ ৪ সংখ্যা {{id_last4}} এবং ব্যাংক অ্যাকাউন্ট {{account_no}} দিয়ে উজ্জ্বলা যোজনায় আবেদন করছি।",
        hi: "मैं {{name}}, निवासी {{address}}, मेरे परिवार में कोई एलपीजी गैस कनेक्शन नहीं है। राशन कार्ड {{ref_no}}, पहचान अंतिम 4 अंक {{id_last4}} तथा बैंक खाता {{account_no}} सहित उज्ज्वला योजना हेतु आवेदन करती हूँ।"
      },
      kw: "lpg gas cylinder ujjwala"
    }
  ),
  t("sch_sukanya", "schemes",
    { en: "Sukanya Samriddhi Account Request", bn: "সুকন্যা সমৃদ্ধি অ্যাকাউন্টের আবেদন", hi: "सुकन्या समृद्धि खाता आवेदन" },
    { en: "Request to open a Sukanya Samriddhi savings account for daughter.", bn: "কন্যাসন্তানের নামে সুকন্যা সমৃদ্ধি অ্যাকাউন্ট খোলার আবেদন।", hi: "पुत्री के नाम सुकन्या समृद्धि खाता खोलने हेतु आवेदन।" },
    [F.member, F.dob, F.amount],
    {
      defaultOffice: { en: "Post Master / Bank Branch Manager", bn: "পোস্টমাস্টার / ব্যাংক শাখা ব্যবস্থাপক", hi: "पोस्टमास्टर / बैंक शाखा प्रबंधक" },
      subj: { en: "Request to Open Sukanya Samriddhi Yojana Account", bn: "সুকন্যা সমৃদ্ধি যোজনায় অ্যাকাউন্ট খোলার আবেদন", hi: "सुकन्या समृद्धि योजना खाता खोलने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, legal guardian of my daughter {{member_name}} (DOB: {{dob}}), wish to open a Sukanya Samriddhi Yojana account with an initial deposit of ₹{{amount}}.",
        bn: "আমি {{name}}, আমার কন্যা {{member_name}} (জন্মতারিখ: {{dob}})-এর অভিভাবক হিসেবে ₹{{amount}} প্রাথমিক জমা দিয়ে একটি সুকন্যা সমৃদ্ধি যোজনা অ্যাকাউন্ট খুলতে চাই।",
        hi: "मैं {{name}}, अपनी पुत्री {{member_name}} (जन्म तिथि: {{dob}}) के अभिभावक के रूप में ₹{{amount}} की प्रारंभिक राशि के साथ सुकन्या समृद्धि खाता खोलना चाहता/चाहती हूँ।"
      },
      kw: "ssy girl post office savings"
    }
  ),
  t("sch_mgnrega", "schemes",
    { en: "MGNREGA Job Card Application", bn: "১০০ দিনের কাজের জব কার্ডের আবেদন", hi: "मनरेगा जॉब कार्ड आवेदन" },
    { en: "Apply for a new MGNREGA job card or employment demand.", bn: "নতুন মনরেগা জব কার্ড বা কাজের চাহিদার জন্য আবেদন।", hi: "नया मनरेगा जॉब कार्ड या कार्य की मांग हेतु आवेदन।" },
    [F.place, F.aadhaar, F.acct],
    {
      defaultOffice: { en: "Gram Panchayat Pradhan / Programme Officer", bn: "গ্রাম পঞ্চায়েত প্রধান / প্রোগ্রাম অফিসার", hi: "ग्राम पंचायत प्रधान / कार्यक्रम अधिकारी" },
      subj: { en: "Application for MGNREGA Job Card", bn: "মনরেগা জব কার্ডের জন্য আবেদন", hi: "मनरेगा जॉब कार्ड हेतु आवेदन" },
      body: {
        en: "I, {{name}}, adult resident of {{location}}, request issuance of a household MGNREGA Job Card (ID last 4: {{id_last4}}, Bank Account: {{account_no}}) so our family may seek local guaranteed employment.",
        bn: "আমি {{name}}, {{location}}-এর বাসিন্দা, আমাদের পরিবারের জন্য একটি মনরেগা জব কার্ড ইস্যুর (পরিচয়পত্র শেষ ৪ সংখ্যা: {{id_last4}}, ব্যাংক অ্যাকাউন্ট: {{account_no}}) আবেদন করছি।",
        hi: "मैं {{name}}, निवासी {{location}}, अपने परिवार के लिए मनरेगा जॉब कार्ड जारी करने (पहचान अंतिम 4 अंक: {{id_last4}}, बैंक खाता: {{account_no}}) का अनुरोध करता/करती हूँ।"
      },
      kw: "100 days nrega job card"
    }
  ),
  t("sch_scholarship", "schemes",
    { en: "Govt Scholarship Application", bn: "সরকারি স্কলারশিপের আবেদন", hi: "सरकारी छात्रवृत्ति आवेदन" },
    { en: "Request financial scholarship support for ongoing studies.", bn: "পড়াশোনা চালিয়ে যাওয়ার জন্য সরকারি বৃত্তির আবেদন।", hi: "अध्ययन जारी रखने हेतु सरकारी छात्रवृत्ति के लिए आवेदन।" },
    [F.classInfo, F.income, F.acct],
    {
      defaultOffice: { en: "Principal / District Scholarship Officer", bn: "অধ্যক্ষ / জেলা স্কলারশিপ আধিকারিক", hi: "प्रधानाचार्य / जिला छात्रवृत्ति अधिकारी" },
      subj: { en: "Application for Government Scholarship", bn: "সরকারি স্কলারশিপ মঞ্জুরের জন্য আবেদন", hi: "सरकारी छात्रवृत्ति स्वीकृत करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, a regular student of {{class_info}}, come from a family with annual income of ₹{{annual_income}}. I kindly request approval of the government scholarship to my bank account {{account_no}}.",
        bn: "আমি {{name}}, {{class_info}}-এর নিয়মিত শিক্ষার্থী। আমার পরিবারের বার্ষিক আয় ₹{{annual_income}}। পড়াশোনা চালিয়ে যাওয়ার জন্য অনুগ্রহ করে আমার ব্যাংক অ্যাকাউন্ট {{account_no}}-এ সরকারি স্কলারশিপ মঞ্জুর করুন।",
        hi: "मैं {{name}}, {{class_info}} का/की नियमित छात्र/छात्रा हूँ। मेरे परिवार की वार्षिक आय ₹{{annual_income}} है। कृपया मेरे बैंक खाते {{account_no}} में सरकारी छात्रवृत्ति स्वीकृत करें।"
      },
      kw: "aikyashree svmcm nsp stipend"
    }
  ),
  t("sch_ration_new", "schemes",
    { en: "New Ration Card Application", bn: "নতুন রেশন কার্ডের আবেদন", hi: "नया राशन कार्ड आवेदन" },
    { en: "Apply for a brand-new family digital ration card.", bn: "পরিবারের জন্য নতুন ডিজিটাল রেশন কার্ডের আবেদন।", hi: "परिवार हेतु नया डिजिटल राशन कार्ड बनाने के लिए आवेदन।" },
    [F.place, F.income, F.aadhaar],
    {
      defaultOffice: { en: "Inspector of Food & Supplies / Ration Office", bn: "খাদ্য ও সরবরাহ দপ্তর / রেশন অফিস", hi: "खाद्य एवं आपूर्ति निरीक्षक / राशन कार्यालय" },
      subj: { en: "Application for New Ration Card", bn: "নতুন রেশন কার্ড ইস্যুর জন্য আবেদন", hi: "नया राशन कार्ड जारी करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, residing at {{location}}, request issuance of a new ration card for my family (annual income: ₹{{annual_income}}, ID last 4: {{id_last4}}). We currently do not hold any active ration card.",
        bn: "আমি {{name}}, {{location}}-এর বাসিন্দা, আমার পরিবারের জন্য নতুন রেশন কার্ডের আবেদন করছি (বার্ষিক আয়: ₹{{annual_income}}, পরিচয়পত্রের শেষ ৪ সংখ্যা: {{id_last4}})। বর্তমানে আমাদের কোনো রেশন কার্ড নেই।",
        hi: "मैं {{name}}, निवासी {{location}}, अपने परिवार हेतु नया राशन कार्ड जारी करने का निवेदन करता/करती हूँ (वार्षिक आय: ₹{{annual_income}}, पहचान अंतिम 4 अंक: {{id_last4}})। हमारे पास वर्तमान में कोई राशन कार्ड नहीं है।"
      },
      kw: "food card pds new ration"
    }
  ),
  t("sch_ration_add", "schemes",
    { en: "Ration Card – Add Member", bn: "রেশন কার্ডে সদস্য যোগ", hi: "राशन कार्ड – सदस्य का नाम जोड़ना" },
    { en: "Add a newborn, spouse or dependent to existing ration card.", bn: "বিদ্যমান রেশন কার্ডে নতুন সদস্যের নাম যুক্ত করার আবেদন।", hi: "मौजूदा राशन कार्ड में नए सदस्य का नाम जोड़ने हेतु आवेदन।" },
    [F.ref, F.member, F.relation],
    {
      defaultOffice: { en: "Food & Supplies Officer / Ration Office", bn: "খাদ্য ও সরবরাহ আধিকারিক / রেশন অফিস", hi: "खाद्य आपूर्ति अधिकारी / राशन कार्यालय" },
      subj: { en: "Request to Add Family Member in Ration Card", bn: "রেশন কার্ডে পরিবারের সদস্যের নাম সংযোজনের আবেদন", hi: "राशन कार्ड में परिवार के सदस्य का नाम जोड़ने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, holder of Ration Card No. {{ref_no}}, kindly request inclusion of {{member_name}} ({{relation}}) in our family ration card. Birth / marriage / ID proof is enclosed.",
        bn: "আমি {{name}}, রেশন কার্ড নং {{ref_no}}-এর গ্রাহক, আমাদের পারিবারিক রেশন কার্ডে {{member_name}} ({{relation}})-এর নাম যুক্ত করার অনুরোধ করছি। প্রয়োজনীয় প্রমাণপত্র সংযুক্ত করা হলো।",
        hi: "मैं {{name}}, राशन कार्ड संख्या {{ref_no}} धारक, हमारे परिवार के राशन कार्ड में {{member_name}} ({{relation}}) का नाम जोड़ने का अनुरोध करता/करती हूँ। आवश्यक प्रमाण संलग्न है।"
      },
      kw: "add name newborn wife ration"
    }
  ),
  t("sch_ration_del", "schemes",
    { en: "Ration Card – Delete Member", bn: "রেশন কার্ড থেকে নাম বাতিল", hi: "राशन कार्ड – सदस्य का नाम हटाना" },
    { en: "Remove a migrated or deceased member from ration card.", bn: "স্থানান্তরিত বা মৃত সদস্যের নাম রেশন কার্ড থেকে বাদ দেওয়ার আবেদন।", hi: "स्थानांतरित या दिवंगत सदस्य का नाम राशन कार्ड से हटाने हेतु।" },
    [F.ref, F.member, F.reason],
    {
      defaultOffice: { en: "Food & Supplies Officer / Ration Office", bn: "খাদ্য ও সরবরাহ আধিকারিক / রেশন অফিস", hi: "खाद्य आपूर्ति अधिकारी / राशन कार्यालय" },
      subj: { en: "Request to Delete Name from Ration Card", bn: "রেশন কার্ড থেকে সদস্যের নাম বাদ দেওয়ার আবেদন", hi: "राशन कार्ड से सदस्य का नाम हटाने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, holder of Ration Card No. {{ref_no}}, request deletion of {{member_name}} from our card due to: {{reason}}. Supporting document is enclosed.",
        bn: "আমি {{name}}, রেশন কার্ড নং {{ref_no}}-এর গ্রাহক, এই কারণে {{member_name}}-এর নাম কার্ড থেকে বাদ দেওয়ার আবেদন করছি: {{reason}}। প্রমাণপত্র সংযুক্ত করা হলো।",
        hi: "मैं {{name}}, राशन कार्ड सं. {{ref_no}} धारक, निम्न कारण से {{member_name}} का नाम कार्ड से हटाने का अनुरोध करता/करती हूँ: {{reason}}। संबंधित प्रमाण संलग्न है।"
      },
      kw: "surrender remove delete name ration"
    }
  ),
  t("sch_ration_fix", "schemes",
    { en: "Ration Card – Correction", bn: "রেশন কার্ড তথ্য সংশোধন", hi: "राशन कार्ड – विवरण सुधार" },
    { en: "Fix spelling of name, age, address or guardian in ration card.", bn: "রেশন কার্ডে নাম, বয়স, ঠিকানা বা অভিভাবকের তথ্য সংশোধন।", hi: "राशन कार्ड में नाम, आयु, पता या अभिभावक का विवरण सुधारें।" },
    [F.ref, F.wrongVal, F.rightVal],
    {
      defaultOffice: { en: "Food & Supplies Officer / Ration Office", bn: "খাদ্য ও সরবরাহ আধিকারিক / রেশন অফিস", hi: "खाद्य आपूर्ति अधिकारी / राशन कार्यालय" },
      subj: { en: "Application for Correction in Ration Card", bn: "রেশন কার্ডের তথ্য সংশোধনের আবেদন", hi: "राशन कार्ड में विवरण सुधार हेतु आवेदन" },
      body: {
        en: "I, {{name}}, hold Ration Card No. {{ref_no}}. Please rectify the printed detail from '{{wrong_val}}' to '{{right_val}}' as per my attached valid ID proof.",
        bn: "আমি {{name}}, রেশন কার্ড নং {{ref_no}}-এর গ্রাহক। সংযুক্ত বৈধ পরিচয়পত্র অনুযায়ী অনুগ্রহ করে '{{wrong_val}}' সংশোধন করে '{{right_val}}' করুন।",
        hi: "मैं {{name}}, राशन कार्ड सं. {{ref_no}} धारक हूँ। संलग्न वैध पहचान पत्र के अनुसार कृपया '{{wrong_val}}' को सुधार कर '{{right_val}}' कर दें।"
      },
      kw: "spelling update correction ration"
    }
  ),
  t("sch_ration_dup", "schemes",
    { en: "Duplicate Ration Card Request", bn: "ডুপ্লিকেট রেশন কার্ডের আবেদন", hi: "डुप्लीकेट राशन कार्ड आवेदन" },
    { en: "Request a replacement card for lost or damaged ration card.", bn: "হারানো বা নষ্ট হয়ে যাওয়া রেশন কার্ডের ডুপ্লিকেট কপির আবেদন।", hi: "खोए या खराब राशन कार्ड की डुप्लीकेट प्रति हेतु आवेदन।" },
    [F.ref, F.reason],
    {
      defaultOffice: { en: "Food & Supplies Officer / Ration Office", bn: "খাদ্য ও সরবরাহ আধিকারিক / রেশন অফিস", hi: "खाद्य आपूर्ति अधिकारी / राशन कार्यालय" },
      subj: { en: "Application for Duplicate Ration Card", bn: "ডুপ্লিকেট রেশন কার্ড ইস্যুর আবেদন", hi: "डुप्लीकेट राशन कार्ड जारी करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, holder of Ration Card No. {{ref_no}}, request a duplicate copy because the original card is {{reason}}. Supporting GD/declaration is enclosed.",
        bn: "আমি {{name}}, রেশন কার্ড নং {{ref_no}}-এর গ্রাহক, মূল কার্ডটি {{reason}} হওয়ায় ডুপ্লিকেট রেশন কার্ড ইস্যুর আবেদন করছি।",
        hi: "मैं {{name}}, राशन कार्ड सं. {{ref_no}} धारक, मूल कार्ड {{reason}} होने के कारण डुप्लीकेट राशन कार्ड जारी करने का अनुरोध करता/करती हूँ।"
      },
      kw: "lost damaged duplicate ration"
    }
  ),
  t("sch_bpl_card", "schemes",
    { en: "BPL Card / List Inclusion", bn: "বিপিএল কার্ড / তালিকায় অন্তর্ভুক্তি", hi: "बीपीएल कार्ड / सूची में नाम जोड़ना" },
    { en: "Apply for BPL status verification and card issuance.", bn: "বিপিএল তালিকায় নাম অন্তর্ভুক্তি ও কার্ডের জন্য আবেদন।", hi: "बीपीएल सूची में नाम शामिल करने व कार्ड हेतु आवेदन।" },
    [F.income, F.place, F.encl],
    {
      defaultOffice: { en: "Block Development Officer / Panchayat Office", bn: "বিডিও অফিস / পঞ্চায়েত দপ্তর", hi: "खंड विकास अधिकारी / पंचायत कार्यालय" },
      subj: { en: "Application for Inclusion in BPL List / Card", bn: "বিপিএল তালিকায় নাম অন্তর্ভুক্তি ও কার্ডের আবেদন", hi: "बीपीएल सूची में नाम शामिल करने व कार्ड हेतु आवेदन" },
      body: {
        en: "I, {{name}}, residing at {{location}}, belong to an economically weaker household with total annual income of ₹{{annual_income}}. Kindly inspect and include our family in the BPL category. Enclosed: {{enclosures}}.",
        bn: "আমি {{name}}, {{location}}-এর বাসিন্দা, আমাদের পরিবার আর্থিকভাবে দুর্বল এবং বার্ষিক আয় ₹{{annual_income}}। অনুগ্রহ করে তদন্ত করে বিপিএল তালিকায় আমাদের নাম অন্তর্ভুক্ত করুন। সংযুক্ত: {{enclosures}}।",
        hi: "मैं {{name}}, निवासी {{location}}, आर्थिक रूप से कमजोर परिवार से हूँ और वार्षिक आय ₹{{annual_income}} है। कृपया जांच कर हमें बीपीएल श्रेणी में शामिल करें। संलग्न: {{enclosures}}।"
      },
      kw: "below poverty line bpl"
    }
  ),
  t("sch_grievance", "schemes",
    { en: "Scheme Grievance Letter", bn: "প্রকল্প সংক্রান্ত অভিযোগপত্র", hi: "सरकारी योजना शिकायत पत्र" },
    { en: "Raise grievance for delayed benefit, rejection or portal error.", bn: "ভাতা না পাওয়া, আবেদন বাতিল বা পোর্টালের ভুলের অভিযোগ।", hi: "लाभ में देरी, अस्वीकृति या पोर्टल त्रुटि हेतु शिकायत पत्र।" },
    [F.ref, F.reason, F.dates],
    {
      defaultOffice: { en: "District Magistrate / Grievance Redressal Officer", bn: "জেলাশাসক / অভিযোগ নিষ্পত্তি আধিকারিক", hi: "जिलाधिकारी / शिकायत निवारण अधिकारी" },
      subj: { en: "Grievance Regarding Pending Government Scheme Benefit", bn: "সরকারি প্রকল্পের সুবিধা না পাওয়ার বিষয়ে অভিযোগ", hi: "सरकारी योजना के लंबित लाभ के संबंध में शिकायत" },
      body: {
        en: "I, {{name}}, submitted application Ref. No. {{ref_no}} during {{period}}, however I am facing this issue: {{reason}}. Kindly review my grievance and resolve it promptly.",
        bn: "আমি {{name}}, {{period}} সময়ে আবেদন নং {{ref_no}} জমা দিয়েছিলাম, কিন্তু এই সমস্যার সম্মুখীন হচ্ছি: {{reason}}। অনুগ্রহ করে বিষয়টি খতিয়ে দেখে দ্রুত সমাধান করুন।",
        hi: "मैं {{name}}, अवधि {{period}} के दौरान आवेदन संख्या {{ref_no}} जमा किया था, किंतु यह समस्या आ रही है: {{reason}}। कृपया शिकायत की समीक्षा कर शीघ्र समाधान करें।"
      },
      kw: "complaint grievance delayed scheme"
    }
  ),

  // =========================================================================
  // 2. CERTIFICATES (12)
  // =========================================================================
  t("cert_caste", "certs",
    { en: "Caste Certificate Application", bn: "জাতিগত শংসাপত্রের আবেদন", hi: "जाति प्रमाण पत्र आवेदन" },
    { en: "Request issuance of official caste certificate.", bn: "সরকারি জাতিগত শংসাপত্র ইস্যুর জন্য আবেদন।", hi: "सरकारी जाति प्रमाण पत्र जारी करने हेतु आवेदन।" },
    [F.member, F.reason, F.encl],
    {
      defaultOffice: { en: "Sub-Divisional Officer / Tehsildar", bn: "মহকুমা শাসক (SDO) / তহশিলদার", hi: "उप-विभागीय अधिकारी / तहसीलदार" },
      subj: { en: "Application for Caste Certificate", bn: "জাতিগত শংসাপত্রের জন্য আবেদন", hi: "जाति प्रमाण पत्र जारी करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, son/daughter of {{member_name}}, residing at {{address}}, respectfully apply for a Caste Certificate for the following purpose/community details: {{reason}}. Attached: {{enclosures}}.",
        bn: "আমি {{name}}, পিতা/মাতা {{member_name}}, ঠিকানা: {{address}}, নিম্নলিখিত উদ্দেশ্য/সম্প্রদায়ের বিবরণসহ জাতিগত শংসাপত্রের আবেদন করছি: {{reason}}। সংযুক্ত: {{enclosures}}।",
        hi: "मैं {{name}}, पुत्र/पुत्री {{member_name}}, निवासी {{address}}, निम्न उद्देश्य/समुदाय विवरण सहित जाति प्रमाण पत्र हेतु आवेदन करता/करती हूँ: {{reason}}। संलग्न: {{enclosures}}।"
      },
      kw: "caste jati praman patra"
    }
  ),
  t("cert_income", "certs",
    { en: "Income Certificate Application", bn: "আয়ের শংসাপত্রের আবেদন", hi: "आय प्रमाण पत्र आवेदन" },
    { en: "Apply for annual family income certificate.", bn: "বার্ষিক পারিবারিক আয়ের শংসাপত্রের জন্য আবেদন।", hi: "वार्षिक पारिवारिक आय प्रमाण पत्र हेतु आवेदन।" },
    [F.income, F.reason, F.encl],
    {
      defaultOffice: { en: "BDO / SDO / Tehsildar Office", bn: "বিডিও / এসডিও / তহশিলদার অফিস", hi: "बीडीओ / एसडीओ / तहसीलदार कार्यालय" },
      subj: { en: "Application for Income Certificate", bn: "আয়ের শংসাপত্র ইস্যুর জন্য আবেদন", hi: "आय प्रमाण पत्र जारी करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, residing at {{address}}, state that my total annual family income from all sources is approximately ₹{{annual_income}}. I require an Income Certificate for: {{reason}}. Attached: {{enclosures}}.",
        bn: "আমি {{name}}, ঠিকানা: {{address}}, জানাচ্ছি যে সকল উৎস মিলিয়ে আমার পরিবারের বার্ষিক আয় প্রায় ₹{{annual_income}}। এই প্রয়োজনে আয়ের শংসাপত্র দরকার: {{reason}}। সংযুক্ত: {{enclosures}}।",
        hi: "मैं {{name}}, निवासी {{address}}, घोषित करता/करती हूँ कि सभी स्रोतों से मेरी वार्षिक पारिवारिक आय ₹{{annual_income}} है। मुझे निम्न कार्य हेतु आय प्रमाण पत्र चाहिए: {{reason}}। संलग्न: {{enclosures}}।"
      },
      kw: "aay praman patra income"
    }
  ),
  t("cert_domicile", "certs",
    { en: "Domicile / Residential Certificate", bn: "বসবাসের শংসাপত্রের আবেদন", hi: "निवास / मूल निवास प्रमाण पत्र आवेदन" },
    { en: "Request permanent residential or domicile certificate.", bn: "স্থায়ী বাসিন্দা বা ডমিসাইল শংসাপত্রের আবেদন।", hi: "स्थायी निवासी / मूल निवास प्रमाण पत्र हेतु आवेदन।" },
    [F.dates, F.reason, F.place],
    {
      defaultOffice: { en: "SDO / District Magistrate / Tehsildar", bn: "এসডিও / জেলাশাসক / তহশিলদার", hi: "एसडीओ / जिलाधिकारी / तहसीलदार" },
      subj: { en: "Application for Domicile / Residential Certificate", bn: "বসবাসের / ডমিসাইল শংসাপত্রের আবেদন", hi: "मूल निवास / आवासीय प्रमाण पत्र हेतु आवेदन" },
      body: {
        en: "I, {{name}}, have been residing permanently at {{location}} ({{address}}) during {{period}}. I require a Domicile / Residential Certificate for: {{reason}}.",
        bn: "আমি {{name}}, {{period}} সময় ধরে {{location}} ({{address}})-এ স্থায়ীভাবে বসবাস করছি। এই প্রয়োজনে বসবাসের শংসাপত্র দরকার: {{reason}}।",
        hi: "मैं {{name}}, {{period}} से {{location}} ({{address}}) में स्थायी रूप से निवास कर रहा/रही हूँ। मुझे निम्न उद्देश्य हेतु निवास प्रमाण पत्र चाहिए: {{reason}}।"
      },
      kw: "niwas praman patra domicile resident"
    }
  ),
  t("cert_birth", "certs",
    { en: "Birth Certificate Application", bn: "জন্ম শংসাপত্রের আবেদন", hi: "जन्म प्रमाण पत्र आवेदन" },
    { en: "Request registration or copy of birth certificate.", bn: "জন্ম নিবন্ধন বা জন্ম শংসাপত্রের কপির জন্য আবেদন।", hi: "जन्म पंजीकरण या जन्म प्रमाण पत्र प्रति हेतु आवेदन।" },
    [F.member, F.dob, F.place],
    {
      defaultOffice: { en: "Registrar of Births & Deaths / Municipality", bn: "জন্ম-মৃত্যু নিবন্ধক / পৌরসভা / পঞ্চায়েত", hi: "जन्म-मृत्यु रजिस्ट्रार / नगरपालिका / पंचायत" },
      subj: { en: "Application for Birth Certificate", bn: "জন্ম শংসাপত্র ইস্যুর আবেদন", hi: "जन्म प्रमाण पत्र जारी करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, kindly request issuance of a Birth Certificate for {{member_name}}, born on {{dob}} at {{location}}. Hospital discharge summary / ID proofs are enclosed.",
        bn: "আমি {{name}}, বিনীতভাবে {{member_name}}-এর জন্ম শংসাপত্র ইস্যুর আবেদন করছি, জন্মতারিখ: {{dob}}, জন্মস্থান: {{location}}। হাসপাতালের কাগজপত্র ও পরিচয়পত্র সংযুক্ত করা হলো।",
        hi: "मैं {{name}}, {{member_name}} (जन्म तिथि: {{dob}}, जन्म स्थान: {{location}}) का जन्म प्रमाण पत्र जारी करने का अनुरोध करता/करती हूँ। अस्पताल व पहचान प्रमाण संलग्न हैं।"
      },
      kw: "janam praman patra birth"
    }
  ),
  t("cert_death", "certs",
    { en: "Death Certificate Application", bn: "মৃত্যু শংসাপত্রের আবেদন", hi: "मृत्यु प्रमाण पत्र आवेदन" },
    { en: "Apply for official death certificate copy.", bn: "সরকারি মৃত্যু শংসাপত্রের কপির জন্য আবেদন।", hi: "आधिकारिक मृत्यु प्रमाण पत्र प्रति हेतु आवेदन।" },
    [F.member, F.txDate, F.place],
    {
      defaultOffice: { en: "Registrar of Births & Deaths / Municipality", bn: "জন্ম-মৃত্যু নিবন্ধক / পৌরসভা / পঞ্চায়েত", hi: "जन्म-मृत्यु रजिस्ट्रार / नगरपालिका / पंचायत" },
      subj: { en: "Application for Death Certificate", bn: "মৃত্যু শংসাপত্র ইস্যুর আবেদন", hi: "मृत्यु प्रमाण पत्र जारी करने हेतु आवेदन" },
      body: {
        en: "With grief, I, {{name}}, inform you that {{member_name}} passed away on {{tx_date}} at {{location}}. Kindly issue the official Death Certificate. Supporting records are enclosed.",
        bn: "দুঃখের সঙ্গে জানাচ্ছি যে, {{member_name}} গত {{tx_date}} তারিখে {{location}}-এ পরলোকগমন করেছেন। অনুগ্রহ করে সরকারি মৃত্যু শংসাপত্র ইস্যু করুন।",
        hi: "खेद के साथ सूचित करना है कि {{member_name}} का निधन दिनांक {{tx_date}} को {{location}} में हो गया है। कृपया आधिकारिक मृत्यु प्रमाण पत्र जारी करें।"
      },
      kw: "mrityu praman patra death"
    }
  ),
  t("cert_marriage", "certs",
    { en: "Marriage Certificate Application", bn: "বিবাহ শংসাপত্রের আবেদন", hi: "विवाह प्रमाण पत्र आवेदन" },
    { en: "Request registration and copy of marriage certificate.", bn: "বিবাহ নিবন্ধন ও শংসাপত্রের জন্য আবেদন।", hi: "विवाह पंजीकरण व प्रमाण पत्र हेतु आवेदन।" },
    [F.member, F.txDate, F.place],
    {
      defaultOffice: { en: "Marriage Registrar Office", bn: "বিবাহ নিবন্ধন আধিকারিক (Marriage Registrar)", hi: "विवाह पंजीयक कार्यालय" },
      subj: { en: "Application for Marriage Registration Certificate", bn: "বিবাহ নিবন্ধন শংসাপত্রের আবেদন", hi: "विवाह पंजीकरण प्रमाण पत्र हेतु आवेदन" },
      body: {
        en: "I, {{name}}, solemnized my marriage with {{member_name}} on {{tx_date}} at {{location}}. Kindly register our marriage and issue the official Marriage Certificate.",
        bn: "আমি {{name}}, গত {{tx_date}} তারিখে {{location}}-এ {{member_name}}-এর সঙ্গে বিবাহবন্ধনে আবদ্ধ হয়েছি। অনুগ্রহ করে আমাদের বিবাহ নিবন্ধন করে শংসাপত্র প্রদান করুন।",
        hi: "मैं {{name}}, मेरा विवाह दिनांक {{tx_date}} को {{location}} में {{member_name}} के साथ संपन्न हुआ। कृपया हमारा विवाह पंजीकृत कर प्रमाण पत्र जारी करें।"
      },
      kw: "vivah bibaha marriage registration"
    }
  ),
  t("cert_character", "certs",
    { en: "Character Certificate Request", bn: "চারিত্রিক শংসাপত্রের আবেদন", hi: "चरित्र प्रमाण पत्र आवेदन" },
    { en: "Request character verification certificate for job or study.", bn: "চাকরি বা ভর্তির জন্য চারিত্রিক শংসাপত্রের আবেদন।", hi: "नौकरी या प्रवेश हेतु चरित्र प्रमाण पत्र के लिए आवेदन।" },
    [F.reason, F.dates, F.encl],
    {
      defaultOffice: { en: "Police Station / Principal / Panchayat Office", bn: "থানা / অধ্যক্ষ / পঞ্চায়েত দপ্তর", hi: "थाना / प्रधानाचार्य / पंचायत कार्यालय" },
      subj: { en: "Request for Character Certificate", bn: "চারিত্রিক শংসাপত্র প্রদানের আবেদন", hi: "चरित्र प्रमाण पत्र प्रदान करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, residing at {{address}}, have maintained a clean record during {{period}}. I require a Character Certificate for: {{reason}}. Enclosed: {{enclosures}}.",
        bn: "আমি {{name}}, ঠিকানা: {{address}}, {{period}} সময় ধরে আমার বিরুদ্ধে কোনো বিরূপ রেকর্ড নেই। এই প্রয়োজনে চারিত্রিক শংসাপত্র দরকার: {{reason}}। সংযুক্ত: {{enclosures}}।",
        hi: "मैं {{name}}, निवासी {{address}}, {{period}} अवधि के दौरान मेरा आचरण स्वच्छ रहा है। मुझे निम्न कार्य हेतु चरित्र प्रमाण पत्र चाहिए: {{reason}}। संलग्न: {{enclosures}}।"
      },
      kw: "charitra conduct police verification"
    }
  ),
  t("cert_obc", "certs",
    { en: "OBC Certificate Application", bn: "ওবিসি (OBC) শংসাপত্রের আবেদন", hi: "ओबीसी प्रमाण पत्र आवेदन" },
    { en: "Apply for Other Backward Class (OBC) certificate.", bn: "অন্যান্য অনগ্রসর শ্রেণি (OBC) শংসাপত্রের আবেদন।", hi: "अन्य पिछड़ा वर्ग (ओबीसी) प्रमाण पत्र हेतु आवेदन।" },
    [F.member, F.income, F.encl],
    {
      defaultOffice: { en: "Sub-Divisional Officer / Tehsildar", bn: "মহকুমা শাসক (SDO) / তহশিলদার", hi: "उप-विभागीय अधिकारी / तहसीलदार" },
      subj: { en: "Application for OBC (NCL/CL) Certificate", bn: "ওবিসি (OBC) শংসাপত্রের জন্য আবেদন", hi: "ओबीसी प्रमाण पत्र जारी करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, child of {{member_name}}, with annual family income ₹{{annual_income}}, request issuance of an OBC Certificate for education and employment purposes. Attached: {{enclosures}}.",
        bn: "আমি {{name}}, পিতা/মাতা {{member_name}}, বার্ষিক পারিবারিক আয় ₹{{annual_income}}, শিক্ষা ও চাকরির প্রয়োজনে ওবিসি শংসাপত্রের আবেদন করছি। সংযুক্ত: {{enclosures}}।",
        hi: "मैं {{name}}, पुत्र/पुत्री {{member_name}}, वार्षिक पारिवारिक आय ₹{{annual_income}}, शिक्षा एवं रोजगार हेतु ओबीसी प्रमाण पत्र के लिए आवेदन करता/करती हूँ। संलग्न: {{enclosures}}।"
      },
      kw: "obc ncl backward class"
    }
  ),
  t("cert_sc_st", "certs",
    { en: "SC / ST Certificate Application", bn: "এসসি / এসটি শংসাপত্রের আবেদন", hi: "एससी / एसटी प्रमाण पत्र आवेदन" },
    { en: "Apply for Scheduled Caste or Scheduled Tribe certificate.", bn: "তফসিলি জাতি বা উপজাতি (SC/ST) শংসাপত্রের আবেদন।", hi: "अनुसूचित जाति / जनजाति प्रमाण पत्र हेतु आवेदन।" },
    [F.member, F.reason, F.encl],
    {
      defaultOffice: { en: "Sub-Divisional Officer / Tehsildar", bn: "মহকুমা শাসক (SDO) / তহশিলদার", hi: "उप-विभागीय अधिकारी / तहसीलदार" },
      subj: { en: "Application for SC / ST Community Certificate", bn: "SC / ST শংসাপত্র ইস্যুর আবেদন", hi: "अनुसूचित जाति / जनजाति प्रमाण पत्र आवेदन" },
      body: {
        en: "I, {{name}}, child of {{member_name}}, residing at {{address}}, respectfully apply for an SC / ST Certificate (category/sub-caste details: {{reason}}). Attached: {{enclosures}}.",
        bn: "আমি {{name}}, পিতা/মাতা {{member_name}}, ঠিকানা: {{address}}, SC / ST শংসাপত্রের আবেদন করছি (বিভাগ/উপজাতি: {{reason}})। সংযুক্ত: {{enclosures}}।",
        hi: "मैं {{name}}, पुत्र/पुत्री {{member_name}}, निवासी {{address}}, अनुसूचित जाति / जनजाति प्रमाण पत्र हेतु आवेदन करता/करती हूँ (श्रेणी विवरण: {{reason}})। संलग्न: {{enclosures}}।"
      },
      kw: "scheduled caste tribe sc st"
    }
  ),
  t("cert_noc", "certs",
    { en: "No-Objection Certificate (NOC)", bn: "অনাপত্তিপত্র (NOC) আবেদন", hi: "अनापत्ति प्रमाण पत्र (NOC) आवेदन" },
    { en: "General request for an official No-Objection Certificate.", bn: "যেকোনো দাপ্তরিক কাজের জন্য অনাপত্তিপত্র (NOC) চাওয়ার চিঠি।", hi: "सरकारी या आधिकारिक कार्य हेतु अनापत्ति प्रमाण पत्र आवेदन।" },
    [F.reason, F.ref],
    {
      defaultOffice: { en: "The Competent Authority", bn: "সংশ্লিষ্ট কর্তৃপক্ষ", hi: "सक्षम प्राधिकारी" },
      subj: { en: "Request for No-Objection Certificate (NOC)", bn: "অনাপত্তিপত্র (NOC) প্রদানের আবেদন", hi: "अनापत्ति प्रमाण पत्र (NOC) जारी करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, Ref. No. {{ref_no}}, kindly request issuance of a No-Objection Certificate (NOC) for: {{reason}}.",
        bn: "আমি {{name}}, রেফারেন্স নং {{ref_no}}, নিম্নলিখিত কাজের জন্য একটি অনাপত্তিপত্র (NOC) প্রদানের অনুরোধ করছি: {{reason}}।",
        hi: "मैं {{name}}, संदर्भ सं. {{ref_no}}, निम्न कार्य हेतु अनापत्ति प्रमाण पत्र (NOC) जारी करने का निवेदन करता/करती हूँ: {{reason}}।"
      },
      kw: "noc no objection"
    }
  ),
  t("cert_land_ror", "certs",
    { en: "Land Records Copy (RoR / Khatian)", bn: "জমির পর্চা / খতিয়ান কপির আবেদন", hi: "भूमि अभिलेख / खतौनी नकल आवेदन" },
    { en: "Request certified copy of land record / khatian / jamabandi.", bn: "জমির খতিয়ান, পর্চা বা দাগ তথ্যের প্রত্যয়িত কপির আবেদন।", hi: "खसरा / खतौनी / जमाबंदी की प्रमाणित नकल हेतु आवेदन।" },
    [F.land, F.reason],
    {
      defaultOffice: { en: "BL&LRO / Tehsil Land Records Office", bn: "বিএলআরও (BL&LRO) / ভূমি দপ্তর", hi: "तहसील भूमि अभिलेख कार्यालय" },
      subj: { en: "Application for Certified Copy of Land Record (RoR)", bn: "জমির পর্চা / খতিয়ান কপির জন্য আবেদন", hi: "भूमि अभिलेख / खतौनी की प्रमाणित प्रति हेतु आवेदन" },
      body: {
        en: "I, {{name}}, request a certified copy of the Record of Rights (RoR / Khatian) for the property described as {{land_info}}. Purpose: {{reason}}.",
        bn: "আমি {{name}}, {{land_info}} জমির খতিয়ান / পর্চার প্রত্যয়িত অনুলিপির জন্য আবেদন করছি। উদ্দেশ্য: {{reason}}।",
        hi: "मैं {{name}}, भूमि विवरण {{land_info}} के लिए खतौनी / भूमि अभिलेख की प्रमाणित नकल हेतु आवेदन करता/करती हूँ। उद्देश्य: {{reason}}।"
      },
      kw: "porcha khatian khasra khatauni jamabandi"
    }
  ),
  t("cert_land_mutation", "certs",
    { en: "Land Mutation Application", bn: "জমির নামজারি / মিউটেশন আবেদন", hi: "भूमि दाखिल-खारिज (म्यूटेशन) आवेदन" },
    { en: "Apply for ownership transfer mutation in land records.", bn: "জমির মালিকানা পরিবর্তনের জন্য নামজারি / মিউটেশনের আবেদন।", hi: "भूमि अभिलेख में नाम हस्तांतरण (दाखिल-खारिज) हेतु आवेदन।" },
    [F.land, F.ref, F.member],
    {
      defaultOffice: { en: "BL&LRO / Circle Officer / Tehsildar", bn: "বিএলআরও (BL&LRO) / সার্কেল অফিসার", hi: "तहसीलदार / अंचलाधिकारी" },
      subj: { en: "Application for Land Mutation (Name Transfer)", bn: "জমির মিউটেশন / নামজারির জন্য আবেদন", hi: "भूमि दाखिल-खारिज (म्यूटेशन) हेतु आवेदन" },
      body: {
        en: "I, {{name}}, acquired land ({{land_info}}) from {{member_name}} vide Deed / Ref. No. {{ref_no}}. Kindly update the land records and complete mutation in my name.",
        bn: "আমি {{name}}, {{member_name}}-এর কাছ থেকে দলিল/নথি নং {{ref_no}} মারফত {{land_info}} জমিটি অর্জন করেছি। অনুগ্রহ করে আমার নামে নামজারি (মিউটেশন) সম্পন্ন করুন।",
        hi: "मैंने {{name}}, {{member_name}} से दस्तावेज़/बैनामा संख्या {{ref_no}} के माध्यम से भूमि ({{land_info}}) प्राप्त की है। कृपया अभिलेख में मेरे नाम दाखिल-खारिज करने की कृपा करें।"
      },
      kw: "namjari dakhil kharij mutation deed"
    }
  ),

  // =========================================================================
  // 3. ID & DOCUMENTS (8)
  // =========================================================================
  t("id_aadhaar_update", "ids",
    { en: "Aadhaar Update Request", bn: "আধার তথ্য আপডেটের আবেদন", hi: "आधार विवरण सुधार आवेदन" },
    { en: "Request correction of name, DOB, address or mobile in Aadhaar.", bn: "আধার কার্ডে নাম, জন্মতারিখ, ঠিকানা বা মোবাইল আপডেট।", hi: "आधार में नाम, जन्मतिथि, पता या मोबाइल सुधार हेतु अनुरोध।" },
    [F.aadhaar, F.wrongVal, F.rightVal],
    {
      defaultOffice: { en: "Aadhaar Seva Kendra / UIDAI Officer", bn: "আধার সেবা কেন্দ্র / আধিকারিক", hi: "आधार सेवा केंद्र / अधिकारी" },
      subj: { en: "Request for Demographic Update in Aadhaar", bn: "আধার কার্ডের তথ্য সংশোধনের অনুরোধ", hi: "आधार कार्ड में विवरण सुधार हेतु अनुरोध" },
      body: {
        en: "I, {{name}}, holding Aadhaar ending with {{id_last4}}, request updating my record from '{{wrong_val}}' to '{{right_val}}'. Valid supporting proof is enclosed.",
        bn: "আমি {{name}}, আধার নং (শেষ ৪ সংখ্যা: {{id_last4}}), আমার তথ্য '{{wrong_val}}' থেকে '{{right_val}}'-এ আপডেট করার অনুরোধ করছি।",
        hi: "मैं {{name}}, आधार (अंतिम 4 अंक: {{id_last4}}), अपने विवरण को '{{wrong_val}}' से बदलकर '{{right_val}}' करने का अनुरोध करता/करती हूँ।"
      },
      kw: "uidai aadhar update"
    }
  ),
  t("id_pan_fix", "ids",
    { en: "PAN Card Correction Request", bn: "প্যান কার্ড সংশোধনের আবেদন", hi: "पैन कार्ड सुधार आवेदन" },
    { en: "Request correction of PAN name, father name or DOB.", bn: "প্যান কার্ডে নাম, পিতার নাম বা জন্মতারিখ সংশোধনের চিঠি।", hi: "पैन कार्ड में नाम, पिता का नाम या जन्मतिथि सुधार हेतु।" },
    [F.ref, F.wrongVal, F.rightVal],
    {
      defaultOffice: { en: "PAN Facilitation Centre / Income Tax Officer", bn: "প্যান সেবা কেন্দ্র / আয়কর আধিকারিক", hi: "पैन सुविधा केंद्र / आयकर अधिकारी" },
      subj: { en: "Request for Correction in PAN Card Details", bn: "প্যান কার্ডের তথ্য সংশোধনের আবেদন", hi: "पैन कार्ड विवरण में सुधार हेतु अनुरोध" },
      body: {
        en: "I, {{name}}, PAN No. {{ref_no}}, request rectification of my PAN database entry from '{{wrong_val}}' to '{{right_val}}' as per my Aadhaar/ID proof.",
        bn: "আমি {{name}}, প্যান নং {{ref_no}}, আমার পরিচয়পত্র অনুযায়ী প্যান কার্ডের তথ্য '{{wrong_val}}' থেকে '{{right_val}}' করার অনুরোধ করছি।",
        hi: "मैं {{name}}, पैन संख्या {{ref_no}}, अपने पहचान पत्र के अनुसार पैन रिकॉर्ड में '{{wrong_val}}' को सुधार कर '{{right_val}}' करने का अनुरोध करता/करती हूँ।"
      },
      kw: "nsdl uti pan correction"
    }
  ),
  t("id_voter_fix", "ids",
    { en: "Voter ID Correction Request", bn: "ভোটার কার্ড সংশোধনের আবেদন", hi: "वोटर आईडी सुधार आवेदन" },
    { en: "Correct EPIC details, photo or constituency address.", bn: "ভোটার কার্ডে নাম, ছবি বা ঠিকানা সংশোধনের আবেদন।", hi: "मतदाता पहचान पत्र में विवरण या पता सुधार हेतु आवेदन।" },
    [F.ref, F.wrongVal, F.rightVal],
    {
      defaultOffice: { en: "Electoral Registration Officer (ERO) / BLO", bn: "নির্বাচনী নিবন্ধন আধিকারিক / বিএলও", hi: "निर्वाचक निबंधन अधिकारी / बीएलओ" },
      subj: { en: "Correction Request in Voter ID (EPIC)", bn: "ভোটার পরিচয়পত্র (EPIC) সংশোধনের আবেদন", hi: "मतदाता पहचान पत्र (EPIC) में सुधार हेतु आवेदन" },
      body: {
        en: "I, {{name}}, hold Voter ID (EPIC) No. {{ref_no}}. Please correct '{{wrong_val}}' to '{{right_val}}' in the electoral roll and issue an updated EPIC card.",
        bn: "আমি {{name}}, ভোটার কার্ড নং {{ref_no}}। অনুগ্রহ করে ভোটার তালিকায় '{{wrong_val}}' সংশোধন করে '{{right_val}}' করুন এবং আপডেটেড কার্ড ইস্যু করুন।",
        hi: "मैं {{name}}, मतदाता पहचान पत्र सं. {{ref_no}}। कृपया मतदाता सूची में '{{wrong_val}}' को सुधार कर '{{right_val}}' करें और नया कार्ड जारी करें।"
      },
      kw: "epic election voter correction"
    }
  ),
  t("id_driving_lic", "ids",
    { en: "Driving Licence Request", bn: "ড্রাইভিং লাইসেন্সের আবেদন", hi: "ड्राइविंग लाइसेंस आवेदन" },
    { en: "Request new DL, renewal, duplicate or address change at RTO.", bn: "আরটিও-তে নতুন ড্রাইভিং লাইসেন্স, নবায়ন বা ঠিকানা পরিবর্তনের চিঠি।", hi: "आरटीओ में नया, नवीनीकरण या डुप्लीकेट ड्राइविंग लाइसेंस आवेदन।" },
    [F.ref, F.reason],
    {
      defaultOffice: { en: "Regional Transport Officer (RTO)", bn: "আঞ্চলিক পরিবহন আধিকারিক (RTO)", hi: "क्षेत्रीय परिवहन अधिकारी (RTO)" },
      subj: { en: "Application Regarding Driving Licence", bn: "ড্রাইভিং লাইসেন্স সংক্রান্ত আবেদন", hi: "ड्राइविंग लाइसेंस से संबंधित आवेदन" },
      body: {
        en: "I, {{name}}, residing at {{address}}, submit this request for my Driving Licence (Ref/DL No.: {{ref_no}}): {{reason}}.",
        bn: "আমি {{name}}, ঠিকানা: {{address}}, আমার ড্রাইভিং লাইসেন্স (রেফারেন্স/ডিএল নং: {{ref_no}}) সংক্রান্ত আবেদন করছি: {{reason}}।",
        hi: "मैं {{name}}, निवासी {{address}}, अपने ड्राइविंग लाइसेंस (संदर्भ/डीएल सं.: {{ref_no}}) हेतु यह अनुरोध प्रस्तुत करता/करती हूँ: {{reason}}।"
      },
      kw: "dl rto parivahan license"
    }
  ),
  t("id_passport", "ids",
    { en: "Passport Application / Inquiry", bn: "পাসপোর্ট আবেদন / অনুসন্ধান", hi: "पासपोर्ट आवेदन / पूछताछ पत्र" },
    { en: "Request assistance, expedited verification or status update.", bn: "পাসপোর্ট ভেরিফিকেশন বা স্ট্যাটাস আপডেটের আবেদন।", hi: "पासपोर्ट सत्यापन या स्थिति की जानकारी हेतु आवेदन।" },
    [F.ref, F.reason],
    {
      defaultOffice: { en: "Regional Passport Officer (RPO)", bn: "আঞ্চলিক পাসপোর্ট আধিকারিক (RPO)", hi: "क्षेत्रीय पासपोर्ट अधिकारी (RPO)" },
      subj: { en: "Request Regarding Passport File / Verification", bn: "পাসপোর্ট ফাইল / ভেরিফিকেশন সংক্রান্ত আবেদন", hi: "पासपोर्ट फ़ाइल / सत्यापन के संबंध में अनुरोध" },
      body: {
        en: "I, {{name}}, File / ARN No. {{ref_no}}, kindly submit this request concerning my passport application: {{reason}}.",
        bn: "আমি {{name}}, ফাইল/ARN নং {{ref_no}}, আমার পাসপোর্ট আবেদন সংক্রান্ত এই অনুরোধটি করছি: {{reason}}।",
        hi: "मैं {{name}}, फ़ाइल/ARN सं. {{ref_no}}, अपने पासपोर्ट आवेदन से संबंधित यह अनुरोध कर रहा/रही हूँ: {{reason}}।"
      },
      kw: "rpo psk arn passport"
    }
  ),
  t("id_lost_doc", "ids",
    { en: "Lost Document Report", bn: "হারানো নথিপত্রের অভিযোগ", hi: "खोए दस्तावेज़ की रिपोर्ट" },
    { en: "Formal intimation for misplaced ID cards or certificates.", bn: "পরিচয়পত্র বা জরুরি সার্টিফিকেট হারিয়ে যাওয়ার লিখিত অভিযোগ।", hi: "पहचान पत्र या प्रमाण पत्र खोने की औपचारिक सूचना।" },
    [F.item, F.txDate, F.place],
    {
      defaultOffice: { en: "Officer-in-Charge, Police Station / Authority", bn: "থানার ভারপ্রাপ্ত আধিকারিক / সংশ্লিষ্ট দপ্তর", hi: "थाना प्रभारी / संबंधित अधिकारी" },
      subj: { en: "Report of Lost Document(s)", bn: "জরুরি নথিপত্র হারিয়ে যাওয়ার অভিযোগ", hi: "महत्वपूर्ण दस्तावेज़ खोने की सूचना" },
      body: {
        en: "I, {{name}}, report that on {{tx_date}} near {{location}}, I lost the following document(s): {{item_desc}}. Kindly record this lost report and provide an acknowledgment copy.",
        bn: "আমি {{name}}, জানাচ্ছি যে গত {{tx_date}} তারিখে {{location}}-এর কাছাকাছি আমার নিম্নলিখিত নথিপত্র হারিয়ে গেছে: {{item_desc}}। অনুগ্রহ করে বিষয়টি নথিভুক্ত করে একটি রসিদ প্রদান করুন।",
        hi: "मैं {{name}}, सूचित करता/करती हूँ कि दिनांक {{tx_date}} को {{location}} के पास मेरे निम्न दस्तावेज़ खो गए हैं: {{item_desc}}। कृपया इसकी रिपोर्ट दर्ज कर पावती प्रदान करें।"
      },
      kw: "lost id certificate misplaced gd"
    }
  ),
  t("id_dup_cert", "ids",
    { en: "Duplicate Certificate Request", bn: "ডুপ্লিকেট সার্টিফিকেটের আবেদন", hi: "डुप्लीकेट प्रमाण पत्र आवेदन" },
    { en: "Request duplicate marksheet or official certificate.", bn: "হারানো মার্কশিট বা সরকারি শংসাপত্রের ডুপ্লিকেট কপি।", hi: "खोई मार्कशीट या प्रमाण पत्र की डुप्लीकेट प्रति हेतु।" },
    [F.item, F.ref, F.reason],
    {
      defaultOffice: { en: "Issuing Board / University / Office", bn: "সংশ্লিষ্ট বোর্ড / বিশ্ববিদ্যালয় / দপ্তর", hi: "जारीकर्ता बोर्ड / विश्वविद्यालय / कार्यालय" },
      subj: { en: "Application for Duplicate Certificate", bn: "ডুপ্লিকেট সার্টিফিকেট ইস্যুর আবেদন", hi: "डुप्लीकेट प्रमाण पत्र जारी करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, request a duplicate copy of {{item_desc}} (Ref/Roll No.: {{ref_no}}) because the original was {{reason}}. Necessary fee / affidavit copy is attached.",
        bn: "আমি {{name}}, মূল কপিটি {{reason}} হওয়ায় {{item_desc}} (রোল/রেফারেন্স নং: {{ref_no}})-এর একটি ডুপ্লিকেট কপি ইস্যুর আবেদন করছি।",
        hi: "मैं {{name}}, मूल प्रति {{reason}} होने के कारण {{item_desc}} (रोल/संदर्भ सं.: {{ref_no}}) की डुप्लीकेट प्रति जारी करने का अनुरोध करता/करती हूँ।"
      },
      kw: "marksheet duplicate reissue"
    }
  ),
  t("id_name_change", "ids",
    { en: "Name Correction Request", bn: "নাম সংশোধনের আবেদন", hi: "नाम सुधार / परिवर्तन अनुरोध" },
    { en: "Request uniform name correction across official records.", bn: "সরকারি বা দাপ্তরিক নথিতে নামের বানান সংশোধনের আবেদন।", hi: "सरकारी या कार्यालयी अभिलेख में नाम सुधार हेतु अनुरोध।" },
    [F.wrongVal, F.rightVal, F.ref],
    {
      defaultOffice: { en: "The Head of Office / Registrar", bn: "দপ্তর প্রধান / রেজিস্ট্রার", hi: "कार्यालय प्रमुख / रजिस्ट्रार" },
      subj: { en: "Request for Name Correction in Records", bn: "নথিতে নাম সংশোধনের আবেদন", hi: "अभिलेखों में नाम सुधार हेतु अनुरोध" },
      body: {
        en: "I, {{name}}, Ref. No. {{ref_no}}, state that my name is incorrectly recorded as '{{wrong_val}}'. My correct name is '{{right_val}}'. Kindly update all relevant records.",
        bn: "আমি {{name}}, রেফারেন্স নং {{ref_no}}, নথিতে আমার নাম ভুলভাবে '{{wrong_val}}' লেখা রয়েছে। আমার সঠিক নাম '{{right_val}}'। অনুগ্রহ করে তথ্যটি সংশোধন করুন।",
        hi: "मैं {{name}}, संदर्भ सं. {{ref_no}}, अभिलेख में मेरा नाम त्रुटिवश '{{wrong_val}}' दर्ज है। मेरा सही नाम '{{right_val}}' है। कृपया अभिलेख अद्यतन करें।"
      },
      kw: "gazette affidavit spelling name"
    }
  ),

  // =========================================================================
  // 4. EDUCATION (10)
  // =========================================================================
  t("edu_leave", "education",
    { en: "School / College Leave Application", bn: "স্কুল / কলেজের ছুটির আবেদন", hi: "स्कूल / कॉलेज अवकाश आवेदन" },
    { en: "Simple leave letter for illness, family event or urgent work.", bn: "অসুস্থতা বা জরুরি কাজের জন্য স্কুল-কলেজে ছুটির দরখাস্ত।", hi: "बीमारी या आवश्यक कार्य हेतु अवकाश प्रार्थना पत्र।" },
    [F.classInfo, F.dates, F.reason],
    {
      defaultOffice: { en: "The Principal / Class Teacher", bn: "প্রধান শিক্ষক / শ্রেণিশিক্ষক", hi: "प्रधानाचार्य / कक्षा अध्यापक" },
      subj: { en: "Application for Leave of Absence", bn: "ছুটি মঞ্জুরের জন্য আবেদন", hi: "अवकाश प्रदान करने हेतु प्रार्थना पत्र" },
      body: {
        en: "I, {{name}}, student of {{class_info}}, request leave during {{period}} due to: {{reason}}. I will complete any missed notes and assignments upon returning.",
        bn: "আমি {{name}}, {{class_info}}-এর শিক্ষার্থী, নিম্নলিখিত কারণে {{period}} পর্যন্ত উপস্থিত থাকতে পারব না: {{reason}}। বিদ্যালয়ে ফিরে বাকি পড়াশোনা সম্পন্ন করে নেব।",
        hi: "मैं {{name}}, {{class_info}} का/की छात्र/छात्रा हूँ। निम्न कारण से {{period}} तक उपस्थित नहीं हो पाऊँगा/पाऊँगी: {{reason}}। लौटने पर मैं शेष कार्य पूरा कर लूँगा/लूँगी।"
      },
      kw: "absent sick school chuti"
    }
  ),
  t("edu_tc", "education",
    { en: "Transfer Certificate (TC)", bn: "ট্রান্সফার সার্টিফিকেট (TC) আবেদন", hi: "स्थानांतरण प्रमाण पत्र (TC) आवेदन" },
    { en: "Apply for School Leaving / Transfer Certificate.", bn: "স্কুল ছাড়ার বা ট্রান্সফার সার্টিফিকেটের (TC) আবেদন।", hi: "विद्यालय छोड़ने / टीसी जारी करने हेतु आवेदन।" },
    [F.classInfo, F.reason, F.ref],
    {
      defaultOffice: { en: "The Principal / Headmaster", bn: "অধ্যক্ষ / প্রধান শিক্ষক", hi: "प्रधानाचार्य / प्रधानाध्यापक" },
      subj: { en: "Application for Transfer Certificate (TC)", bn: "ট্রান্সফার সার্টিফিকেট (TC) প্রদানের আবেদন", hi: "स्थानांतरण प्रमाण पत्र (TC) हेतु आवेदन" },
      body: {
        en: "I, {{name}}, studied in {{class_info}} (Reg/Admission No.: {{ref_no}}). All school dues are cleared. Kindly issue my Transfer Certificate due to: {{reason}}.",
        bn: "আমি {{name}}, {{class_info}}-এর শিক্ষার্থী (ভর্তি/রেজি. নং: {{ref_no}})। আমার সকল পাওনা পরিশোধ করা হয়েছে। এই কারণে আমার ট্রান্সফার সার্টিফিকেট (TC) প্রদানের অনুরোধ করছি: {{reason}}।",
        hi: "मैं {{name}}, {{class_info}} का/की छात्र/छात्रा (प्रवेश सं.: {{ref_no}}) हूँ। मेरा सभी शुल्क जमा है। निम्न कारण से कृपया मेरा टीसी जारी करें: {{reason}}।"
      },
      kw: "slc school leaving tc"
    }
  ),
  t("edu_fee_concession", "education",
    { en: "Fee Concession Application", bn: "বেতন / ফি মকুবের আবেদন", hi: "शुल्क माफी प्रार्थना पत्र" },
    { en: "Request partial or full tuition fee waiver on financial grounds.", bn: "আর্থিক অসুবিধার কারণে স্কুল বা কলেজের ফি মকুবের আবেদন।", hi: "आर्थिक स्थिति के कारण शुल्क माफी हेतु आवेदन।" },
    [F.classInfo, F.income, F.reason],
    {
      defaultOffice: { en: "The Principal / Head of Institution", bn: "অধ্যক্ষ / প্রধান শিক্ষক", hi: "प्रधानाचार्य / संस्था प्रमुख" },
      subj: { en: "Application for Tuition Fee Concession", bn: "শিক্ষাগত ফি মকুবের জন্য আবেদন", hi: "शिक्षण शुल्क माफी हेतु आवेदन" },
      body: {
        en: "I, {{name}}, of {{class_info}}, submit that my family's annual income is ₹{{annual_income}} ({{reason}}). Kindly grant full/partial fee concession so I may continue my studies.",
        bn: "আমি {{name}}, {{class_info}}-এর শিক্ষার্থী, আমার পরিবারের বার্ষিক আয় ₹{{annual_income}} ({{reason}})। পড়াশোনা চালিয়ে যাওয়ার জন্য অনুগ্রহ করে আমার ফি মকুব করুন।",
        hi: "मैं {{name}}, {{class_info}} का/की छात्र/छात्रा हूँ। मेरे परिवार की वार्षिक आय ₹{{annual_income}} है ({{reason}})। कृपया शुल्क माफी प्रदान करें ताकि मेरी पढ़ाई जारी रह सके।"
      },
      kw: "waiver tuition fee poor student"
    }
  ),
  t("edu_scholarship", "education",
    { en: "Institution Scholarship Request", bn: "শিক্ষা প্রতিষ্ঠান বৃত্তির আবেদন", hi: "संस्थान छात्रवृत्ति आवेदन" },
    { en: "Apply for merit or need-based college/school scholarship.", bn: "মেধা বা আর্থিক সহায়তাভিত্তিক প্রাতিষ্ঠানিক বৃত্তির আবেদন।", hi: "योग्यता या आवश्यकता आधारित छात्रवृत्ति आवेदन।" },
    [F.classInfo, F.income, F.reason],
    {
      defaultOffice: { en: "The Principal / Scholarship Committee", bn: "অধ্যক্ষ / স্কলারশিপ কমিটি", hi: "प्रधानाचार्य / छात्रवृत्ति समिति" },
      subj: { en: "Application for Merit / Need-Based Scholarship", bn: "মেধা / আর্থিক বৃত্তির জন্য আবেদন", hi: "छात्रवृत्ति प्रदान करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, studying in {{class_info}}, request consideration for scholarship support (family income: ₹{{annual_income}}). Details: {{reason}}.",
        bn: "আমি {{name}}, {{class_info}}-এর শিক্ষার্থী, বৃত্তির জন্য আবেদন করছি (পারিবারিক আয়: ₹{{annual_income}})। বিবরণ: {{reason}}।",
        hi: "मैं {{name}}, {{class_info}} का/की छात्र/छात्रा हूँ। छात्रवृत्ति हेतु आवेदन कर रहा/रही हूँ (पारिवारिक आय: ₹{{annual_income}})। विवरण: {{reason}}।"
      },
      kw: "merit stipend college"
    }
  ),
  t("edu_bonafide", "education",
    { en: "Bonafide Certificate Request", bn: "বোনাফাইড সার্টিফিকেটের আবেদন", hi: "बोनाफाइड प्रमाण पत्र आवेदन" },
    { en: "Request bonafide student certificate for bank, pass or scholarship.", bn: "ব্যাংক, স্কলারশিপ বা পাসের জন্য বোনাফাইড সার্টিফিকেট।", hi: "बैंक, पास या छात्रवृत्ति हेतु बोनाफाइड प्रमाण पत्र आवेदन।" },
    [F.classInfo, F.reason],
    {
      defaultOffice: { en: "The Principal / Academic Office", bn: "অধ্যক্ষ / একাডেমিক অফিস", hi: "प्रधानाचार्य / शैक्षणिक कार्यालय" },
      subj: { en: "Request for Bonafide Student Certificate", bn: "বোনাফাইড স্টুডেন্ট সার্টিফিকেটের আবেদন", hi: "बोनाफाइड छात्र प्रमाण पत्र हेतु अनुरोध" },
      body: {
        en: "I, {{name}}, am a bonafide student of {{class_info}}. Kindly issue a Bonafide Certificate required for: {{reason}}.",
        bn: "আমি {{name}}, {{class_info}}-এর একজন নিয়মিত শিক্ষার্থী। এই প্রয়োজনে অনুগ্রহ করে একটি বোনাফাইড সার্টিফিকেট ইস্যু করুন: {{reason}}।",
        hi: "मैं {{name}}, {{class_info}} का/की नियमित छात्र/छात्रा हूँ। मुझे निम्न कार्य हेतु बोनाफाइड प्रमाण पत्र प्रदान करने की कृपा करें: {{reason}}।"
      },
      kw: "bonafide student proof"
    }
  ),
  t("edu_admission", "education",
    { en: "Admission Request Letter", bn: "ভর্তির জন্য আবেদনপত্র", hi: "प्रवेश हेतु प्रार्थना पत्र" },
    { en: "Request seat/admission into a class, school or college.", bn: "স্কুল বা কলেজে নতুন ভর্তির জন্য আবেদনপত্র।", hi: "स्कूल या कॉलेज में प्रवेश हेतु आवेदन पत्र।" },
    [F.classInfo, F.reason],
    {
      defaultOffice: { en: "The Principal / Admission Officer", bn: "অধ্যক্ষ / ভর্তি আধিকারিক", hi: "प्रधानाचार्य / प्रवेश अधिकारी" },
      subj: { en: "Application for Admission", bn: "ভর্তির জন্য আবেদন", hi: "प्रवेश प्रदान करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, wish to seek admission to {{class_info}} in your esteemed institution. Background / marks details: {{reason}}.",
        bn: "আমি {{name}}, আপনার প্রতিষ্ঠানে {{class_info}}-এ ভর্তি হতে ইচ্ছুক। পূর্ববর্তী ফলাফল ও বিবরণ: {{reason}}।",
        hi: "मैं {{name}}, आपके प्रतिष्ठित संस्थान में {{class_info}} में प्रवेश लेना चाहता/चाहती हूँ। शैक्षणिक विवरण: {{reason}}।"
      },
      kw: "seat enroll admission"
    }
  ),
  t("edu_reeval", "education",
    { en: "Exam Re-evaluation Request", bn: "পরীক্ষার খাতা পুনর্মূল্যায়ন আবেদন", hi: "उत्तरपुस्तिका पुनर्मूल्यांकन आवेदन" },
    { en: "Request rechecking or review of exam paper marks.", bn: "পরীক্ষার নম্বর পুনরায় যাচাই বা রিভিউ করার আবেদন।", hi: "परीक्षा अंकों की पुनः जांच / पुनर्मूल्यांकन हेतु आवेदन।" },
    [F.classInfo, F.ref, F.item],
    {
      defaultOffice: { en: "Controller of Examinations", bn: "পরীক্ষা নিয়ন্ত্রক", hi: "परीक्षा नियंत्रक" },
      subj: { en: "Application for Re-evaluation / Rechecking", bn: "উত্তরপত্র পুনর্মূল্যায়নের জন্য আবেদন", hi: "उत्तरपुस्तिका पुनर्मूल्यांकन हेतु आवेदन" },
      body: {
        en: "I, {{name}}, {{class_info}} (Roll/Reg No.: {{ref_no}}), respectfully request re-evaluation of the following paper(s): {{item_desc}}.",
        bn: "আমি {{name}}, {{class_info}} (রোল/রেজি. নং: {{ref_no}}), নিম্নলিখিত বিষয়গুলির উত্তরপত্র পুনর্মূল্যায়নের আবেদন করছি: {{item_desc}}।",
        hi: "मैं {{name}}, {{class_info}} (रोल/पंजी. सं.: {{ref_no}}), निम्न विषय(यों) के पुनर्मूल्यांकन का निवेदन करता/करती हूँ: {{item_desc}}।"
      },
      kw: "review scrutiny marks recheck"
    }
  ),
  t("edu_study_loan", "education",
    { en: "Education Bank Loan Request", bn: "শিক্ষা ঋণের জন্য ব্যাংকে আবেদন", hi: "शिक्षा ऋण हेतु बैंक आवेदन" },
    { en: "Request student education loan for higher studies.", bn: "উচ্চশিক্ষার জন্য ব্যাংকে এডুকেশন লোনের আবেদন।", hi: "उच्च शिक्षा हेतु बैंक में शिक्षा ऋण के लिए आवेदन।" },
    [F.classInfo, F.amount, F.acct],
    {
      defaultOffice: { en: "The Branch Manager", bn: "শাখা ব্যবস্থাপক", hi: "शाखा प्रबंधक" },
      subj: { en: "Application for Education Loan", bn: "শিক্ষা ঋণ (Education Loan) মঞ্জুরের আবেদন", hi: "शिक्षा ऋण स्वीकृति हेतु आवेदन" },
      body: {
        en: "I, {{name}}, have secured admission in {{class_info}}. To cover tuition and study expenses, I request an education loan of ₹{{amount}} (Account Ref: {{account_no}}).",
        bn: "আমি {{name}}, {{class_info}}-এ ভর্তির সুযোগ পেয়েছি। পড়াশোনার খরচের জন্য আমি ₹{{amount}} শিক্ষা ঋণের আবেদন করছি (অ্যাকাউন্ট রেফ: {{account_no}})।",
        hi: "मैं {{name}}, मुझे {{class_info}} में प्रवेश मिला है। अध्ययन व्यय हेतु मैं ₹{{amount}} के शिक्षा ऋण का अनुरोध करता/करती हूँ (खाता सं.: {{account_no}})।"
      },
      kw: "student loan higher education"
    }
  ),
  t("edu_hostel", "education",
    { en: "Hostel Accommodation Request", bn: "হোস্টেল আসনের জন্য আবেদন", hi: "छात्रावास (हॉस्टल) आवंटन आवेदन" },
    { en: "Apply for a seat in school, college or university hostel.", bn: "স্কুল বা কলেজের হোস্টেলে থাকার জন্য আবেদন।", hi: "विद्यालय या कॉलेज छात्रावास में सीट हेतु आवेदन।" },
    [F.classInfo, F.reason],
    {
      defaultOffice: { en: "The Hostel Warden / Principal", bn: "হোস্টেল ওয়ার্ডেন / অধ্যক্ষ", hi: "छात्रावास अधीक्षक / प्रधानाचार्य" },
      subj: { en: "Application for Hostel Seat", bn: "হোস্টেলে আসন বরাদ্দের আবেদন", hi: "छात्रावास में स्थान आवंटन हेतु आवेदन" },
      body: {
        en: "I, {{name}}, student of {{class_info}}, kindly request hostel accommodation because: {{reason}}. I promise to follow all hostel rules.",
        bn: "আমি {{name}}, {{class_info}}-এর শিক্ষার্থী, নিম্নলিখিত কারণে হোস্টেলে থাকার জন্য আবেদন করছি: {{reason}}। আমি হোস্টেলের সকল নিয়ম মেনে চলব।",
        hi: "मैं {{name}}, {{class_info}} का/की छात्र/छात्रा हूँ। निम्न कारण से छात्रावास में स्थान हेतु आवेदन करता/करती हूँ: {{reason}}। मैं सभी नियमों का पालन करूँगा/करूँगी।"
      },
      kw: "hostel room warden seat"
    }
  ),
  t("edu_migration", "education",
    { en: "Migration Certificate Request", bn: "মাইগ্রেশন সার্টিফিকেটের আবেদন", hi: "माइग्रेशन प्रमाण पत्र आवेदन" },
    { en: "Request migration certificate for changing university/board.", bn: "বিশ্ববিদ্যালয় বা বোর্ড পরিবর্তনের জন্য মাইগ্রেশন সার্টিফিকেট।", hi: "विश्वविद्यालय या बोर्ड बदलने हेतु माइग्रेशन प्रमाण पत्र आवेदन।" },
    [F.classInfo, F.ref, F.reason],
    {
      defaultOffice: { en: "The Registrar / Board Secretary", bn: "রেজিস্ট্রার / বোর্ড সচিব", hi: "रजिस्ट्रार / बोर्ड सचिव" },
      subj: { en: "Application for Migration Certificate", bn: "মাইগ্রেশন সার্টিফিকেটের জন্য আবেদন", hi: "माइग्रेशन प्रमाण पत्र हेतु आवेदन" },
      body: {
        en: "I, {{name}}, completed/enrolled in {{class_info}} (Reg. No.: {{ref_no}}). Kindly issue my Migration Certificate for: {{reason}}.",
        bn: "আমি {{name}}, {{class_info}} (রেজি. নং: {{ref_no}})-এর শিক্ষার্থী। এই উদ্দেশ্যে অনুগ্রহ করে আমার মাইগ্রেশন সার্টিফিকেট ইস্যু করুন: {{reason}}।",
        hi: "मैं {{name}}, {{class_info}} (पंजी. सं.: {{ref_no}})। कृपया निम्न उद्देश्य हेतु मेरा माइग्रेशन प्रमाण पत्र जारी करें: {{reason}}।"
      },
      kw: "university transfer migration"
    }
  ),

  // =========================================================================
  // 5. JOB & WORK (10)
  // =========================================================================
  t("job_apply", "job",
    { en: "Job Application Letter", bn: "চাকরির আবেদনপত্র", hi: "नौकरी हेतु आवेदन पत्र" },
    { en: "Clean cover letter for applying to private or office roles.", bn: "যেকোনো পদের জন্য পেশাদার চাকরির আবেদনপত্র।", hi: "किसी भी पद के लिए पेशेवर नौकरी आवेदन पत्र।" },
    [F.role, F.reason, F.encl],
    {
      defaultOffice: { en: "The HR Manager / Hiring Authority", bn: "এইচআর ম্যানেজার / নিয়োগ কর্তৃপক্ষ", hi: "एचआर प्रबंधक / नियुक्ति अधिकारी" },
      subj: { en: "Application for the Post of {{role_info}}", bn: "{{role_info}} পদের জন্য আবেদন", hi: "{{role_info}} पद हेतु आवेदन" },
      body: {
        en: "With reference to the opening for {{role_info}}, I, {{name}}, submit my candidature. Relevant skills & experience: {{reason}}. Enclosed: {{enclosures}}.",
        bn: "{{role_info}} পদে নিয়োগের বিজ্ঞপ্তি অনুযায়ী আমি {{name}} আমার আবেদন জমা দিচ্ছি। যোগ্যতা ও অভিজ্ঞতা: {{reason}}। সংযুক্ত: {{enclosures}}।",
        hi: "{{role_info}} पद के संदर्भ में मैं {{name}} अपना आवेदन प्रस्तुत करता/करती हूँ। मेरी योग्यता व अनुभव: {{reason}}। संलग्न: {{enclosures}}।"
      },
      kw: "resume cv cover letter job"
    }
  ),
  t("job_resign", "job",
    { en: "Resignation Letter", bn: "পদত্যাগপত্র", hi: "त्यागपत्र (इस्तीफा)" },
    { en: "Polite formal resignation with notice period / last working day.", bn: "নোটিশ পিরিয়ড ও শেষ কর্মদিবস উল্লেখসহ ভদ্র পদত্যাগপত্র।", hi: "अंतिम कार्यदिवस के उल्लेख सहित औपचारिक त्यागपत्र।" },
    [F.role, F.txDate, F.reason],
    {
      defaultOffice: { en: "The Manager / HR Department", bn: "ব্যবস্থাপক / এইচআর বিভাগ", hi: "प्रबंधक / मानव संसाधन विभाग" },
      subj: { en: "Formal Resignation from the Post of {{role_info}}", bn: "{{role_info}} পদ থেকে পদত্যাগপত্র", hi: "{{role_info}} पद से त्यागपत्र" },
      body: {
        en: "I, {{name}}, serving as {{role_info}}, respectfully tender my resignation effective last working day {{tx_date}}. Reason: {{reason}}. I will ensure a smooth handover of responsibilities.",
        bn: "আমি {{name}}, {{role_info}} পদে কর্মরত, {{tx_date}} তারিখে শেষ কর্মদিবস হিসেবে পদত্যাগপত্র জমা দিচ্ছি। কারণ: {{reason}}। আমি দায়িত্ব সঠিকভাবে হস্তান্তর করে যাব।",
        hi: "मैं {{name}}, {{role_info}} के पद पर कार्यरत, {{tx_date}} को अंतिम कार्यदिवस मानते हुए अपना त्यागपत्र प्रस्तुत करता/करती हूँ। कारण: {{reason}}। मैं सभी कार्य सुचारू रूप से सौंप दूँगा/दूँगी।"
      },
      kw: "quit notice period resignation"
    }
  ),
  t("job_exp", "job",
    { en: "Experience Letter Request", bn: "অভিজ্ঞতার শংসাপত্রের আবেদন", hi: "अनुभव प्रमाण पत्र अनुरोध" },
    { en: "Request work experience and relieving certificate from HR.", bn: "অফিস থেকে অভিজ্ঞতা ও রিলিভিং সার্টিফিকেটের আবেদন।", hi: "कार्यालय से अनुभव एवं कार्यमुक्ति प्रमाण पत्र हेतु।" },
    [F.role, F.dates, F.ref],
    {
      defaultOffice: { en: "The HR Manager", bn: "এইচআর ম্যানেজার", hi: "एचआर प्रबंधक" },
      subj: { en: "Request for Experience & Relieving Certificate", bn: "অভিজ্ঞতা ও রিলিভিং সার্টিফিকেটের আবেদন", hi: "अनुभव व कार्यमुक्ति प्रमाण पत्र हेतु अनुरोध" },
      body: {
        en: "I, {{name}} (Emp ID: {{ref_no}}), worked as {{role_info}} during {{period}}. Kindly issue my Experience and Relieving Certificate for my future career records.",
        bn: "আমি {{name}} (এমপ্লয়ি আইডি: {{ref_no}}), {{period}} সময়ে {{role_info}} পদে কাজ করেছি। ভবিষ্যৎ প্রয়োজনে অনুগ্রহ করে আমার অভিজ্ঞতা ও রিলিভিং সার্টিফিকেট ইস্যু করুন।",
        hi: "मैं {{name}} (कर्मचारी आईडी: {{ref_no}}), अवधि {{period}} के दौरान {{role_info}} पद पर कार्यरत रहा/रही। कृपया मेरा अनुभव व कार्यमुक्ति प्रमाण पत्र जारी करें।"
      },
      kw: "relieving experience letter"
    }
  ),
  t("job_leave", "job",
    { en: "Office Leave Application", bn: "অফিসের ছুটির আবেদন", hi: "कार्यालय अवकाश आवेदन" },
    { en: "Request casual, earned or urgent leave from manager.", bn: "ব্যক্তিগত বা জরুরি কারণে অফিস থেকে ছুটির আবেদন।", hi: "आकस्मिक या आवश्यक कार्य हेतु कार्यालय से अवकाश आवेदन।" },
    [F.role, F.dates, F.reason],
    {
      defaultOffice: { en: "The Reporting Manager", bn: "রিপোর্টিং ম্যানেজার", hi: "रिपोर्टिंग प्रबंधक" },
      subj: { en: "Leave Application ({{period}})", bn: "ছুটির আবেদন ({{period}})", hi: "अवकाश आवेदन ({{period}})" },
      body: {
        en: "I, {{name}} ({{role_info}}), kindly request leave during {{period}} due to: {{reason}}. I will remain reachable for urgent queries and resume work promptly.",
        bn: "আমি {{name}} ({{role_info}}), এই কারণে {{period}} পর্যন্ত ছুটি মঞ্জুরের অনুরোধ করছি: {{reason}}। জরুরি প্রয়োজনে ফোনে যোগাযোগ করা যাবে।",
        hi: "मैं {{name}} ({{role_info}}), निम्न कारण से {{period}} के लिए अवकाश चाहता/चाहती हूँ: {{reason}}। आवश्यक स्थिति में मैं फ़ोन पर उपलब्ध रहूँगा/रहूँगी।"
      },
      kw: "casual leave office chuti"
    }
  ),
  t("job_salary_cert", "job",
    { en: "Salary Certificate Request", bn: "বেতন শংসাপত্রের আবেদন", hi: "वेतन प्रमाण पत्र अनुरोध" },
    { en: "Request salary slip / employment income certificate.", bn: "ঋণ, ভিসা বা ভাড়ার জন্য স্যালারি সার্টিফিকেটের আবেদন।", hi: "ऋण, वीज़ा या अन्य कार्य हेतु वेतन प्रमाण पत्र आवेदन।" },
    [F.role, F.ref, F.reason],
    {
      defaultOffice: { en: "The Accounts / HR Department", bn: "অ্যাকাউন্টস / এইচআর বিভাগ", hi: "लेखा / एचआर विभाग" },
      subj: { en: "Request for Salary Certificate", bn: "স্যালারি সার্টিফিকেট প্রদানের আবেদন", hi: "वेतन प्रमाण पत्र जारी करने हेतु अनुरोध" },
      body: {
        en: "I, {{name}}, {{role_info}} (Emp ID: {{ref_no}}), require an official Salary Certificate showing my monthly earnings for: {{reason}}.",
        bn: "আমি {{name}}, {{role_info}} (এমপ্লয়ি আইডি: {{ref_no}}), এই প্রয়োজনে আমার মাসিক বেতনের সরকারি শংসাপত্র দরকার: {{reason}}।",
        hi: "मैं {{name}}, {{role_info}} (कर्मचारी आईडी: {{ref_no}}), मुझे निम्न कार्य हेतु आधिकारिक वेतन प्रमाण पत्र की आवश्यकता है: {{reason}}।"
      },
      kw: "pay slip salary certificate"
    }
  ),
  t("job_increment", "job",
    { en: "Salary Increment Request", bn: "বেতন বৃদ্ধির আবেদন", hi: "वेतन वृद्धि अनुरोध पत्र" },
    { en: "Professional request for annual appraisal / salary hike.", bn: "কাজের মূল্যায়ন ও অভিজ্ঞতার ভিত্তিতে বেতন বৃদ্ধির আবেদন।", hi: "कार्य प्रदर्शन के आधार पर वेतन वृद्धि का अनुरोध।" },
    [F.role, F.dates, F.reason],
    {
      defaultOffice: { en: "The Manager / Director", bn: "ম্যানেজার / ডিরেক্টর", hi: "प्रबंधक / निदेशक" },
      subj: { en: "Request for Salary Review & Increment", bn: "বেতন পর্যালোচনা ও বৃদ্ধির আবেদন", hi: "वेतन समीक्षा एवं वृद्धि हेतु अनुरोध" },
      body: {
        en: "I, {{name}}, serving as {{role_info}} during {{period}}, submit my request for a salary increment. Key contributions & reason: {{reason}}.",
        bn: "আমি {{name}}, {{period}} সময় ধরে {{role_info}} পদে নিষ্ঠার সঙ্গে দায়িত্ব পালন করছি। অবদান ও বিবরণ: {{reason}}। অনুগ্রহ করে আমার বেতন বৃদ্ধির বিষয়টি বিবেচনা করুন।",
        hi: "मैं {{name}}, {{period}} से {{role_info}} के पद पर निष्ठा से कार्य कर रहा/रही हूँ। प्रमुख योगदान: {{reason}}। कृपया वेतन वृद्धि पर विचार करें।"
      },
      kw: "hike appraisal promotion salary"
    }
  ),
  t("job_transfer", "job",
    { en: "Job Transfer Request", bn: "বদলির জন্য আবেদনপত্র", hi: "स्थानांतरण (ट्रांसफर) अनुरोध पत्र" },
    { en: "Request branch or city transfer on personal/family grounds.", bn: "পারিবারিক বা ব্যক্তিগত কারণে অন্য শাখায় বদলির আবেদন।", hi: "पारिवारिक या व्यक्तिगत कारण से शाखा/शहर बदलने का अनुरोध।" },
    [F.role, F.place, F.reason],
    {
      defaultOffice: { en: "The HR / Transfer Authority", bn: "এইচআর / বদলি কর্তৃপক্ষ", hi: "एचआर / स्थानांतरण अधिकारी" },
      subj: { en: "Request for Transfer to {{location}}", bn: "{{location}}-এ বদলির জন্য আবেদন", hi: "{{location}} में स्थानांतरण हेतु आवेदन" },
      body: {
        en: "I, {{name}}, working as {{role_info}}, kindly request transfer to {{location}} due to: {{reason}}. I will continue serving with full dedication.",
        bn: "আমি {{name}}, {{role_info}} পদে কর্মরত, এই কারণে {{location}} শাখায় বদলির অনুরোধ করছি: {{reason}}। নতুন স্থানেও নিষ্ঠার সঙ্গে কাজ করব।",
        hi: "मैं {{name}}, {{role_info}} के पद पर कार्यरत, निम्न कारण से {{location}} में स्थानांतरण का अनुरोध करता/करती हूँ: {{reason}}।"
      },
      kw: "relocation branch transfer"
    }
  ),
  t("job_noc", "job",
    { en: "Employer NOC Request", bn: "কর্মস্থলের অনাপত্তিপত্র (NOC) আবেদন", hi: "नियोक्ता अनापत्ति प्रमाण पत्र (NOC) अनुरोध" },
    { en: "Ask employer for NOC for passport, visa or higher exam.", bn: "পাসপোর্ট, ভিসা বা উচ্চতর পরীক্ষার জন্য অফিসের NOC আবেদন।", hi: "पासपोर्ट, वीज़ा या परीक्षा हेतु कार्यालय से NOC का अनुरोध।" },
    [F.role, F.ref, F.reason],
    {
      defaultOffice: { en: "The HR Manager / Head of Department", bn: "এইচআর ম্যানেজার / বিভাগীয় প্রধান", hi: "एचआर प्रबंधक / विभागाध्यक्ष" },
      subj: { en: "Request for No-Objection Certificate (NOC)", bn: "অফিস থেকে অনাপত্তিপত্র (NOC) পাওয়ার আবেদন", hi: "अनापत्ति प्रमाण पत्र (NOC) जारी करने हेतु अनुरोध" },
      body: {
        en: "I, {{name}}, {{role_info}} (Emp ID: {{ref_no}}), request a No-Objection Certificate from the organization for: {{reason}}.",
        bn: "আমি {{name}}, {{role_info}} (আইডি: {{ref_no}}), নিম্নলিখিত উদ্দেশ্যে প্রতিষ্ঠানের অনাপত্তিপত্র (NOC) প্রদানের অনুরোধ করছি: {{reason}}।",
        hi: "मैं {{name}}, {{role_info}} (आईडी: {{ref_no}}), निम्न उद्देश्य हेतु संगठन से अनापत्ति प्रमाण पत्र (NOC) प्रदान करने का अनुरोध करता/करती हूँ: {{reason}}।"
      },
      kw: "employer noc exam passport"
    }
  ),
  t("job_hr_complaint", "job",
    { en: "Complaint Letter to HR", bn: "এইচআর-এর কাছে অভিযোগপত্র", hi: "एचआर विभाग को शिकायत पत्र" },
    { en: "Raise workplace concern, unpaid dues or harassment formally.", bn: "বকেয়া বেতন বা কর্মক্ষেত্রের কোনো সমস্যা সম্পর্কে এইচআর-এ অভিযোগ।", hi: "कार्यस्थल की समस्या या लंबित भुगतान हेतु एचआर को शिकायत।" },
    [F.role, F.txDate, F.reason],
    {
      defaultOffice: { en: "The Head of HR / Grievance Cell", bn: "এইচআর প্রধান / অভিযোগ সেল", hi: "एचआर प्रमुख / शिकायत निवारण प्रकोष्ठ" },
      subj: { en: "Formal Workplace Grievance", bn: "কর্মক্ষেত্র সংক্রান্ত লিখিত অভিযোগ", hi: "कार्यस्थल संबंधी औपचारिक शिकायत" },
      body: {
        en: "I, {{name}}, working as {{role_info}}, am formally reporting an issue noticed on {{tx_date}}: {{reason}}. Kindly look into this matter confidentially and take fair action.",
        bn: "আমি {{name}}, {{role_info}} পদে কর্মরত, {{tx_date}} তারিখের একটি বিষয় আনুষ্ঠানিকভাবে জানাচ্ছি: {{reason}}। অনুগ্রহ করে গোপনীয়তার সঙ্গে তদন্ত করে ন্যায্য ব্যবস্থা নিন।",
        hi: "मैं {{name}}, {{role_info}} के पद पर कार्यरत, दिनांक {{tx_date}} के इस मामले की औपचारिक सूचना दे रहा/रही हूँ: {{reason}}। कृपया गोपनीय जांच कर उचित कार्रवाई करें।"
      },
      kw: "hr grievance unpaid salary complaint"
    }
  ),
  t("job_join_ext", "job",
    { en: "Joining Extension Request", bn: "যোগদানের সময় বাড়ানোর আবেদন", hi: "कार्यग्रहण तिथि बढ़ाने हेतु अनुरोध" },
    { en: "Request more time before joining a new job offer.", bn: "নতুন চাকরিতে যোগদানের তারিখ পিছিয়ে দেওয়ার অনুরোধ।", hi: "नई नौकरी में कार्यग्रहण की तिथि बढ़ाने हेतु पत्र।" },
    [F.role, F.txDate, F.reason],
    {
      defaultOffice: { en: "The HR Manager", bn: "এইচআর ম্যানেজার", hi: "एचआर प्रबंधक" },
      subj: { en: "Request for Extension of Joining Date", bn: "যোগদানের তারিখ বাড়ানোর অনুরোধ", hi: "कार्यग्रहण तिथि बढ़ाने हेतु अनुरोध" },
      body: {
        en: "Thank you for offering me the role of {{role_info}}. Due to {{reason}}, I kindly request extending my joining date to {{tx_date}}.",
        bn: "{{role_info}} পদে আমাকে সুযোগ দেওয়ার জন্য ধন্যবাদ। {{reason}}-এর কারণে অনুগ্রহ করে আমার যোগদানের তারিখ {{tx_date}} পর্যন্ত বৃদ্ধি করুন।",
        hi: "{{role_info}} पद का प्रस्ताव देने हेतु धन्यवाद। {{reason}} के कारण कृपया मेरी कार्यग्रहण तिथि {{tx_date}} तक बढ़ाने की कृपा करें।"
      },
      kw: "offer joining extension"
    }
  ),

  // =========================================================================
  // 6. BANKING (10)
  // =========================================================================
  t("bank_kyc", "banking",
    { en: "Bank KYC Update Application", bn: "ব্যাংক কেওয়াইসি (KYC) আপডেট", hi: "बैंक केवाईसी (KYC) अपडेट आवेदन" },
    { en: "Submit Aadhaar/PAN to reactivate or update bank KYC.", bn: "ব্যাংক অ্যাকাউন্টের কেওয়াইসি আপডেট বা সচল করার আবেদন।", hi: "बैंक खाते का केवाईसी अपडेट कराने हेतु आवेदन।" },
    [F.acct, F.aadhaar, F.encl],
    {
      defaultOffice: { en: "The Branch Manager", bn: "শাখা ব্যবস্থাপক", hi: "शाखा प्रबंधक" },
      subj: { en: "Request for KYC Update in Bank Account", bn: "ব্যাংক অ্যাকাউন্টের KYC আপডেটের আবেদন", hi: "बैंक खाते में KYC अद्यतन करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, maintain Account No. {{account_no}} with your branch (ID last 4: {{id_last4}}). Kindly update my KYC records. Attached: {{enclosures}}.",
        bn: "আমি {{name}}, আপনার শাখায় আমার অ্যাকাউন্ট নং {{account_no}} (পরিচয়পত্র শেষ ৪ সংখ্যা: {{id_last4}})। অনুগ্রহ করে আমার KYC আপডেট করুন। সংযুক্ত: {{enclosures}}।",
        hi: "मैं {{name}}, आपकी शाखा में मेरा खाता संख्या {{account_no}} है (पहचान अंतिम 4 अंक: {{id_last4}})। कृपया मेरा KYC अपडेट करें। संलग्न: {{enclosures}}।"
      },
      kw: "kyc rekyc inactive bank"
    }
  ),
  t("bank_cheque", "banking",
    { en: "Cheque Book Request", bn: "চেক বইয়ের জন্য আবেদন", hi: "चेक बुक जारी करने हेतु आवेदन" },
    { en: "Request issuance of a new bank cheque book.", bn: "ব্যাংক থেকে নতুন চেক বই নেওয়ার জন্য আবেদন।", hi: "नई चेक बुक प्राप्त करने हेतु बैंक में आवेदन।" },
    [F.acct, F.item],
    {
      defaultOffice: { en: "The Branch Manager", bn: "শাখা ব্যবস্থাপক", hi: "शाखा प्रबंधक" },
      subj: { en: "Request for Issuance of New Cheque Book", bn: "নতুন চেক বই প্রদানের আবেদন", hi: "नई चेक बुक जारी करने हेतु अनुरोध" },
      body: {
        en: "I, {{name}}, hold Account No. {{account_no}}. Please issue a new cheque book ({{item_desc}}) and dispatch it to my registered address {{address}}.",
        bn: "আমি {{name}}, অ্যাকাউন্ট নং {{account_no}}-এর গ্রাহক। অনুগ্রহ করে একটি নতুন চেক বই ({{item_desc}}) ইস্যু করে আমার নথিভুক্ত ঠিকানা {{address}}-এ পাঠান।",
        hi: "मैं {{name}}, खाता संख्या {{account_no}} धारक हूँ। कृपया नई चेक बुक ({{item_desc}}) जारी कर मेरे पंजीकृत पते {{address}} पर भेज दें।"
      },
      kw: "chequebook leaves bank"
    }
  ),
  t("bank_close", "banking",
    { en: "Bank Account Closing Request", bn: "ব্যাংক অ্যাকাউন্ট বন্ধের আবেদন", hi: "बैंक खाता बंद करने हेतु आवेदन" },
    { en: "Request closure of savings or current account & balance payout.", bn: "ব্যাংক অ্যাকাউন্ট বন্ধ করে অবশিষ্ট টাকা তোলার আবেদন।", hi: "बचत या चालू खाता बंद कर शेष राशि निकालने का आवेदन।" },
    [F.acct, F.reason],
    {
      defaultOffice: { en: "The Branch Manager", bn: "শাখা ব্যবস্থাপক", hi: "शाखा प्रबंधक" },
      subj: { en: "Request to Close Bank Account", bn: "ব্যাংক অ্যাকাউন্ট বন্ধ করার আবেদন", hi: "बैंक खाता बंद करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, request closure of Account No. {{account_no}} due to: {{reason}}. Kindly settle and transfer the remaining balance along with interest. Passbook/card surrendered.",
        bn: "আমি {{name}}, এই কারণে অ্যাকাউন্ট নং {{account_no}} বন্ধ করার আবেদন করছি: {{reason}}। অনুগ্রহ করে সুদসহ অবশিষ্ট ব্যালেন্স পরিশোধ করুন। পাসবুক/কার্ড জমা দেওয়া হলো।",
        hi: "मैं {{name}}, निम्न कारण से खाता संख्या {{account_no}} बंद करने का अनुरोध करता/करती हूँ: {{reason}}। कृपया शेष राशि ब्याज सहित प्रदान करें। पासबुक/कार्ड संलग्न है।"
      },
      kw: "close savings current account"
    }
  ),
  t("bank_loan", "banking",
    { en: "Loan Request Letter", bn: "ব্যাংক ঋণের আবেদনপত্র", hi: "बैंक ऋण आवेदन पत्र" },
    { en: "Request personal, shop or business loan from bank.", bn: "ব্যক্তিগত বা ব্যবসার প্রয়োজনে ব্যাংক ঋণের আবেদন।", hi: "व्यक्तिगत या व्यावसायिक ऋण हेतु बैंक में आवेदन।" },
    [F.acct, F.amount, F.reason],
    {
      defaultOffice: { en: "The Branch Manager", bn: "শাখা ব্যবস্থাপক", hi: "शाखा प्रबंधक" },
      subj: { en: "Application for Loan of ₹{{amount}}", bn: "₹{{amount}} ঋণের জন্য আবেদন", hi: "₹{{amount}} ऋण स्वीकृति हेतु आवेदन" },
      body: {
        en: "I, {{name}} (Account No.: {{account_no}}), request sanction of a loan of ₹{{amount}} for: {{reason}}. Necessary income and identity documents are attached.",
        bn: "আমি {{name}} (অ্যাকাউন্ট নং: {{account_no}}), এই প্রয়োজনে ₹{{amount}} ঋণ মঞ্জুরের আবেদন করছি: {{reason}}। আয় ও পরিচয়ের নথিপত্র সংযুক্ত করা হলো।",
        hi: "मैं {{name}} (खाता सं.: {{account_no}}), निम्न कार्य हेतु ₹{{amount}} का ऋण स्वीकृत करने का आवेदन करता/करती हूँ: {{reason}}। आय व पहचान दस्तावेज़ संलग्न हैं।"
      },
      kw: "personal business mudra loan"
    }
  ),
  t("bank_card_block", "banking",
    { en: "Debit / Credit Card Block", bn: "এটিএম / ডেবিট কার্ড ব্লক করার চিঠি", hi: "डेबिट / क्रेडिट कार्ड ब्लॉक अनुरोध" },
    { en: "Immediately block lost, stolen or compromised card.", bn: "হারানো বা চুরি যাওয়া এটিএম/ডেবিট কার্ড ব্লক করার আবেদন।", hi: "खोए या चोरी हुए एटीएम/क्रेडिट कार्ड को ब्लॉक कराने हेतु।" },
    [F.acct, F.ref, F.txDate],
    {
      defaultOffice: { en: "The Branch Manager", bn: "শাখা ব্যবস্থাপক", hi: "शाखा प्रबंधक" },
      subj: { en: "Urgent Request to Block Debit / Credit Card", bn: "এটিএম / ডেবিট কার্ড অবিলম্বে ব্লক করার আবেদন", hi: "डेबिट / क्रेडिट कार्ड तुरंत ब्लॉक करने हेतु अनुरोध" },
      body: {
        en: "I, {{name}} (Account No.: {{account_no}}), lost/noticed risk on my card ending {{ref_no}} on {{tx_date}}. Kindly block it permanently and issue a replacement card.",
        bn: "আমি {{name}} (অ্যাকাউন্ট নং: {{account_no}}), {{tx_date}} তারিখে আমার কার্ড (শেষ ৪ সংখ্যা: {{ref_no}}) হারিয়ে/ঝুঁকিপূর্ণ হয়েছে। অনুগ্রহ করে কার্ডটি স্থায়ীভাবে ব্লক করে নতুন কার্ড ইস্যু করুন।",
        hi: "मैं {{name}} (खाता सं.: {{account_no}}), दिनांक {{tx_date}} को मेरा कार्ड (अंतिम अंक: {{ref_no}}) खो गया है। कृपया इसे तुरंत स्थायी रूप से ब्लॉक करें और नया कार्ड जारी करें।"
      },
      kw: "atm hotlist block card lost"
    }
  ),
  t("bank_statement", "banking",
    { en: "Bank Statement Request", bn: "ব্যাংক স্টেটমেন্টের আবেদন", hi: "बैंक स्टेटमेंट अनुरोध पत्र" },
    { en: "Request stamped bank statement for loan, tax or visa.", bn: "ঋণ, ট্যাক্স বা ভিসার জন্য সিলমোহরসহ ব্যাংক স্টেটমেন্ট।", hi: "ऋण, कर या वीज़ा हेतु प्रमाणित बैंक स्टेटमेंट के लिए।" },
    [F.acct, F.dates, F.reason],
    {
      defaultOffice: { en: "The Branch Manager", bn: "শাখা ব্যবস্থাপক", hi: "शाखा प्रबंधक" },
      subj: { en: "Request for Signed Bank Statement ({{period}})", bn: "সিলমোহরসহ ব্যাংক স্টেটমেন্টের আবেদন ({{period}})", hi: "प्रमाणित बैंक स्टेटमेंट हेतु अनुरोध ({{period}})" },
      body: {
        en: "I, {{name}}, Account No. {{account_no}}, kindly request a signed and stamped bank statement for the period {{period}} required for: {{reason}}.",
        bn: "আমি {{name}}, অ্যাকাউন্ট নং {{account_no}}, এই প্রয়োজনে {{period}} সময়ের একটি স্বাক্ষরিত ও সিলমোহরযুক্ত ব্যাংক স্টেটমেন্টের অনুরোধ করছি: {{reason}}।",
        hi: "मैं {{name}}, खाता सं. {{account_no}}, मुझे निम्न कार्य हेतु अवधि {{period}} का हस्ताक्षरित व मुहरबंद बैंक स्टेटमेंट चाहिए: {{reason}}।"
      },
      kw: "passbook transaction statement"
    }
  ),
  t("bank_name_change", "banking",
    { en: "Bank Name Correction", bn: "ব্যাংক অ্যাকাউন্টে নাম সংশোধন", hi: "बैंक खाते में नाम सुधार" },
    { en: "Fix name spelling mismatch in bank records/passbook.", bn: "ব্যাংক পাসবুক বা নথিতে নামের বানান সংশোধনের আবেদন।", hi: "बैंक पासबुक व खाते में नाम सुधार हेतु आवेदन।" },
    [F.acct, F.wrongVal, F.rightVal],
    {
      defaultOffice: { en: "The Branch Manager", bn: "শাখা ব্যবস্থাপক", hi: "शाखा प्रबंधक" },
      subj: { en: "Request for Name Correction in Account", bn: "ব্যাংক অ্যাকাউন্টে নাম সংশোধনের আবেদন", hi: "बैंक खाते में नाम सुधार हेतु अनुरोध" },
      body: {
        en: "I, {{name}}, Account No. {{account_no}}, request updating my account name from '{{wrong_val}}' to '{{right_val}}' as per my PAN/Aadhaar proof.",
        bn: "আমি {{name}}, অ্যাকাউন্ট নং {{account_no}}, আমার প্যান/আধার কার্ড অনুযায়ী অ্যাকাউন্টে নাম '{{wrong_val}}' থেকে সংশোধন করে '{{right_val}}' করার অনুরোধ করছি।",
        hi: "मैं {{name}}, खाता सं. {{account_no}}, अपने पैन/आधार के अनुसार खाते में नाम '{{wrong_val}}' से सुधार कर '{{right_val}}' करने का निवेदन करता/करती हूँ।"
      },
      kw: "passbook spelling bank name"
    }
  ),
  t("bank_mobile", "banking",
    { en: "Mobile Number Update in Bank", bn: "ব্যাংকে মোবাইল নম্বর পরিবর্তন", hi: "बैंक में मोबाइल नंबर बदलना" },
    { en: "Update or link a new mobile number for SMS/UPI alerts.", bn: "এসএমএস বা ইউপিআই-এর জন্য ব্যাংকে মোবাইল নম্বর আপডেট।", hi: "एसएमएस/यूपीआई हेतु बैंक में नया मोबाइल नंबर लिंक करें।" },
    [F.acct, F.wrongVal, F.rightVal],
    {
      defaultOffice: { en: "The Branch Manager", bn: "শাখা ব্যবস্থাপক", hi: "शाखा प्रबंधक" },
      subj: { en: "Request to Update Registered Mobile Number", bn: "নিবন্ধিত মোবাইল নম্বর পরিবর্তনের আবেদন", hi: "पंजीकृत मोबाइल नंबर अद्यतन करने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, Account No. {{account_no}}, request updating my linked mobile number from '{{wrong_val}}' to '{{right_val}}' for alerts and banking services.",
        bn: "আমি {{name}}, অ্যাকাউন্ট নং {{account_no}}, এসএমএস ও ব্যাংকিং পরিষেবার জন্য আমার মোবাইল নম্বর '{{wrong_val}}' থেকে '{{right_val}}'-এ আপডেট করার অনুরোধ করছি।",
        hi: "मैं {{name}}, खाता सं. {{account_no}}, बैंकिंग सेवाओं हेतु मेरा पंजीकृत मोबाइल नंबर '{{wrong_val}}' से बदलकर '{{right_val}}' करने का अनुरोध करता/करती हूँ।"
      },
      kw: "phone sms upi link bank"
    }
  ),
  t("bank_dispute", "banking",
    { en: "Transaction Dispute Letter", bn: "ভুল / অযাচিত লেনদেনের অভিযোগ", hi: "अनधिकृत / विफल लेन-देन शिकायत" },
    { en: "Dispute failed UPI/ATM debit or unauthorized charge.", bn: "ব্যর্থ এটিএম/ইউপিআই বা অজানা কাটা টাকার অভিযোগপত্র।", hi: "विफल यूपीआई/एटीएम या अनधिकृत निकासी की शिकायत।" },
    [F.acct, F.amount, F.txDate, F.ref],
    {
      defaultOffice: { en: "The Branch Manager / Nodal Officer", bn: "শাখা ব্যবস্থাপক / নোডাল অফিসার", hi: "शाखा प्रबंधक / नोडल अधिकारी" },
      subj: { en: "Dispute of Failed / Unauthorized Transaction of ₹{{amount}}", bn: "₹{{amount}} ব্যর্থ / অযাচিত লেনদেনের অভিযোগ", hi: "₹{{amount}} के विफल / अनधिकृत लेन-देन की शिकायत" },
      body: {
        en: "I, {{name}}, Account No. {{account_no}}, dispute a transaction of ₹{{amount}} dated {{tx_date}} (UTR / Ref: {{ref_no}}). Kindly investigate and reverse the amount at the earliest.",
        bn: "আমি {{name}}, অ্যাকাউন্ট নং {{account_no}}, {{tx_date}} তারিখের ₹{{amount}} টাকার লেনদেনটি (UTR/রেফ: {{ref_no}}) নিয়ে অভিযোগ জানাচ্ছি। অনুগ্রহ করে তদন্ত করে টাকাটি ফেরত দেওয়ার ব্যবস্থা করুন।",
        hi: "मैं {{name}}, खाता सं. {{account_no}}, दिनांक {{tx_date}} के ₹{{amount}} के लेन-देन (UTR/संदर्भ: {{ref_no}}) पर आपत्ति दर्ज करता/करती हूँ। कृपया जांच कर राशि वापस करें।"
      },
      kw: "upi failed atm debit refund fraud"
    }
  ),
  t("bank_fd", "banking",
    { en: "Fixed Deposit Renewal / Closure", bn: "ফিক্সড ডিপোজিট নবায়ন / ভাঙানো", hi: "फिक्स्ड डिपॉजिट नवीनीकरण / बंद अनुरोध" },
    { en: "Request renewal or premature withdrawal of Fixed Deposit.", bn: "ফিক্সড ডিপোজিট রিনিউ বা মেয়াদপূর্তির আগে তোলার আবেদন।", hi: "एफडी नवीनीकरण या समयपूर्व निकासी हेतु आवेदन।" },
    [F.acct, F.ref, F.reason],
    {
      defaultOffice: { en: "The Branch Manager", bn: "শাখা ব্যবস্থাপক", hi: "शाखा प्रबंधक" },
      subj: { en: "Request Regarding Fixed Deposit (FD)", bn: "ফিক্সড ডিপোজিট (FD) সংক্রান্ত আবেদন", hi: "फिक्स्ड डिपॉजिट (FD) संबंधी आवेदन" },
      body: {
        en: "I, {{name}}, hold FD Receipt No. {{ref_no}} linked to Account No. {{account_no}}. Please process my request: {{reason}}.",
        bn: "আমি {{name}}, আমার অ্যাকাউন্ট নং {{account_no}}-এর সঙ্গে যুক্ত FD নং {{ref_no}} সম্পর্কে এই আবেদন করছি: {{reason}}।",
        hi: "मैं {{name}}, मेरे खाते सं. {{account_no}} से संबद्ध FD सं. {{ref_no}} के संबंध में यह अनुरोध करता/करती हूँ: {{reason}}।"
      },
      kw: "fd term deposit bank"
    }
  ),

  // =========================================================================
  // 7. UTILITIES & CIVIC (10)
  // =========================================================================
  t("civic_elec_new", "civic",
    { en: "New Electricity Connection", bn: "নতুন বিদ্যুৎ সংযোগের আবেদন", hi: "नया बिजली कनेक्शन आवेदन" },
    { en: "Request new domestic or shop electricity connection.", bn: "বাড়ি বা দোকানে নতুন বিদ্যুৎ সংযোগের জন্য আবেদন।", hi: "घर या दुकान हेतु नया बिजली कनेक्शन लेने का आवेदन।" },
    [F.place, F.item],
    {
      defaultOffice: { en: "The Station Manager / Electricity Board", bn: "স্টেশন ম্যানেজার / বিদ্যুৎ দপ্তর", hi: "सहायक अभियंता / विद्युत बोर्ड" },
      subj: { en: "Application for New Electricity Connection", bn: "নতুন বিদ্যুৎ সংযোগের জন্য আবেদন", hi: "नए बिजली कनेक्शन हेतु आवेदन" },
      body: {
        en: "I, {{name}}, residing at {{location}}, request a new electricity connection (Load/Type: {{item_desc}}). Property and ID proofs are enclosed.",
        bn: "আমি {{name}}, {{location}}-এর বাসিন্দা, আমার বাড়ি/দোকানের জন্য নতুন বিদ্যুৎ সংযোগের আবেদন করছি (লোড/ধরন: {{item_desc}})। প্রয়োজনীয় নথিপত্র সংযুক্ত করা হলো।",
        hi: "मैं {{name}}, निवासी {{location}}, नए बिजली कनेक्शन (लोड/प्रकार: {{item_desc}}) हेतु आवेदन करता/करती हूँ। संपत्ति व पहचान दस्तावेज़ संलग्न हैं।"
      },
      kw: "wbsedcl cesc power connection"
    }
  ),
  t("civic_meter", "civic",
    { en: "Electricity Meter Change", bn: "বিদ্যুৎ মিটার পরিবর্তনের আবেদন", hi: "बिजली मीटर बदलने हेतु आवेदन" },
    { en: "Report faulty, burnt or fast electricity meter for replacement.", bn: "খারাপ বা দ্রুত ঘোরা বিদ্যুৎ মিটার বদলানোর আবেদন।", hi: "खराब या तेज चलने वाले मीटर को बदलने का अनुरोध।" },
    [F.acct, F.reason],
    {
      defaultOffice: { en: "The Assistant Engineer / Electricity Office", bn: "সহকারী প্রকৌশলী / বিদ্যুৎ অফিস", hi: "सहायक अभियंता / विद्युत कार्यालय" },
      subj: { en: "Request for Replacement of Faulty Meter", bn: "ত্রুটিপূর্ণ বিদ্যুৎ মিটার পরিবর্তনের আবেদন", hi: "खराब बिजली मीटर बदलने हेतु अनुरोध" },
      body: {
        en: "I, {{name}}, Consumer ID {{account_no}}, report that my electricity meter is faulty: {{reason}}. Kindly inspect and replace the meter promptly.",
        bn: "আমি {{name}}, গ্রাহক আইডি {{account_no}}, জানাচ্ছি যে আমার বিদ্যুৎ মিটারটি ত্রুটিপূর্ণ: {{reason}}। অনুগ্রহ করে পরীক্ষা করে মিটারটি পরিবর্তন করুন।",
        hi: "मैं {{name}}, उपभोक्ता संख्या {{account_no}}, सूचित करता/करती हूँ कि मेरा मीटर खराब है: {{reason}}। कृपया जांच कर मीटर बदलवाने की कृपा करें।"
      },
      kw: "faulty meter burnt electric"
    }
  ),
  t("civic_bill_dispute", "civic",
    { en: "Electricity Bill Dispute", bn: "অতিরিক্ত বিদ্যুৎ বিলের অভিযোগ", hi: "बिजली बिल सुधार शिकायत" },
    { en: "Dispute abnormally high or incorrect electricity bill.", bn: "অস্বাভাবিক বা ভুল বিদ্যুৎ বিল সংশোধনের আবেদন।", hi: "अधिक या गलत बिजली बिल में सुधार हेतु शिकायत।" },
    [F.acct, F.amount, F.dates],
    {
      defaultOffice: { en: "The Station Manager / Billing Officer", bn: "স্টেশন ম্যানেজার / বিলিং অফিসার", hi: "सहायक अभियंता / बिलिंग अधिकारी" },
      subj: { en: "Dispute Regarding Excessive Electricity Bill", bn: "অতিরিক্ত বিদ্যুৎ বিল সংশোধনের আবেদন", hi: "अधिक बिजली बिल सुधार हेतु शिकायत" },
      body: {
        en: "I, {{name}}, Consumer ID {{account_no}}, received an unusually high bill of ₹{{amount}} for {{period}}. Kindly verify the actual meter reading and issue a corrected bill.",
        bn: "আমি {{name}}, গ্রাহক আইডি {{account_no}}, {{period}} সময়ের জন্য ₹{{amount}} টাকার অস্বাভাবিক বিল পেয়েছি। অনুগ্রহ করে মিটার রিডিং যাচাই করে সঠিক বিল ইস্যু করুন।",
        hi: "मैं {{name}}, उपभोक्ता सं. {{account_no}}, अवधि {{period}} हेतु मुझे ₹{{amount}} का अत्यधिक बिल प्राप्त हुआ है। कृपया मीटर रीडिंग जांचकर संशोधित बिल जारी करें।"
      },
      kw: "high bill electricity dispute"
    }
  ),
  t("civic_water", "civic",
    { en: "Water Connection Request", bn: "পানীয় জলের সংযোগের আবেদন", hi: "पानी कनेक्शन हेतु आवेदन" },
    { en: "Apply for municipal or panchayat piped water connection.", bn: "পৌরসভা বা পঞ্চায়েতের পানীয় জলের লাইন নেওয়ার আবেদন।", hi: "नगरपालिका या पंचायत से पेयजल कनेक्शन हेतु आवेदन।" },
    [F.place, F.encl],
    {
      defaultOffice: { en: "The Municipal Engineer / Panchayat Office", bn: "পৌর প্রকৌশলী / পঞ্চায়েত দপ্তর", hi: "जल विभाग / नगरपालिका / पंचायत" },
      subj: { en: "Application for Domestic Water Connection", bn: "বাড়িতে পানীয় জলের সংযোগের আবেদন", hi: "घरेलू पेयजल कनेक्शन हेतु आवेदन" },
      body: {
        en: "I, {{name}}, residing at {{location}}, kindly request a new household water supply connection. Attached: {{enclosures}}.",
        bn: "আমি {{name}}, {{location}}-এর বাসিন্দা, আমার বাড়িতে নতুন পানীয় জলের সংযোগ প্রদানের অনুরোধ করছি। সংযুক্ত: {{enclosures}}।",
        hi: "मैं {{name}}, निवासी {{location}}, अपने घर में नया पेयजल कनेक्शन प्रदान करने का अनुरोध करता/करती हूँ। संलग्न: {{enclosures}}।"
      },
      kw: "jal pipe water supply"
    }
  ),
  t("civic_drainage", "civic",
    { en: "Drainage Repair Complaint", bn: "নর্দমা / জলনিকাশি সংস্কারের অভিযোগ", hi: "नाली सफाई व मरम्मत शिकायत" },
    { en: "Report clogged or broken drain causing waterlogging.", bn: "বদ্ধ বা ভাঙা নর্দমা ও জলজমার সমস্যা নিয়ে অভিযোগ।", hi: "जाम या टूटी नाली व जलभराव की शिकायत।" },
    [F.place, F.reason],
    {
      defaultOffice: { en: "The Councillor / Municipal Office / Panchayat", bn: "কাউন্সিলর / পৌরসভা / পঞ্চায়েত", hi: "पार्षद / नगरपालिका / ग्राम पंचायत" },
      subj: { en: "Complaint Regarding Clogged / Damaged Drain at {{location}}", bn: "{{location}}-এর নর্দমা সংস্কারের অভিযোগ", hi: "{{location}} में नाली की सफाई व मरम्मत हेतु शिकायत" },
      body: {
        en: "Residents of {{location}} are facing serious inconvenience due to blocked/broken drainage: {{reason}}. Kindly arrange immediate cleaning and repair to prevent health hazards.",
        bn: "{{location}}-এর বাসিন্দারা নর্দমা অবরুদ্ধ/ভাঙা থাকায় চরম সমস্যায় ভুগছেন: {{reason}}। জনস্বাস্থ্যের কথা ভেবে দ্রুত সংস্কার ও পরিষ্কারের ব্যবস্থা করুন।",
        hi: "{{location}} के निवासी जाम/टूटी नाली के कारण गंभीर परेशानी झेल रहे हैं: {{reason}}। कृपया स्वच्छता एवं स्वास्थ्य हेतु शीघ्र सफाई व मरम्मत कराएं।"
      },
      kw: "sewer drain waterlogging"
    }
  ),
  t("civic_road", "civic",
    { en: "Road Repair Request", bn: "রাস্তা মেরামতের আবেদন", hi: "सड़क मरम्मत हेतु आवेदन" },
    { en: "Request repair of potholes or damaged local road.", bn: "এলাকার ভাঙা রাস্তা ও খানাখন্দ মেরামতের আবেদন।", hi: "खराब व गड्ढों वाली सड़क की मरम्मत हेतु अनुरोध।" },
    [F.place, F.reason],
    {
      defaultOffice: { en: "The Municipal Commissioner / BDO / Pradhan", bn: "পৌর কমিশনার / বিডিও / প্রধান", hi: "नगर आयुक्त / बीडीओ / ग्राम प्रधान" },
      subj: { en: "Request for Repair of Road at {{location}}", bn: "{{location}}-এর রাস্তা মেরামতের আবেদন", hi: "{{location}} में सड़क मरम्मत हेतु अनुरोध" },
      body: {
        en: "The road at {{location}} is badly damaged ({{reason}}), making travel risky especially for elderly, children and patients. Kindly prioritize repair work.",
        bn: "{{location}}-এর রাস্তাটি অত্যন্ত খারাপ অবস্থায় রয়েছে ({{reason}}), ফলে রোগী, শিশু ও বৃদ্ধদের চলাচলে ঝুঁকি বাড়ছে। অনুগ্রহ করে দ্রুত মেরামতের ব্যবস্থা করুন।",
        hi: "{{location}} की सड़क अत्यंत जर्जर अवस्था में है ({{reason}}), जिससे बच्चों, बुजुर्गों और रोगियों को खतरा है। कृपया शीघ्र मरम्मत करवाएं।"
      },
      kw: "pothole damaged road"
    }
  ),
  t("civic_light", "civic",
    { en: "Streetlight Repair Request", bn: "রাস্তার বাতি (স্ট্রিটলাইট) মেরামত", hi: "स्ट्रीट लाइट मरम्मत शिकायत" },
    { en: "Report non-working streetlight pole for safety at night.", bn: "রাতে নিরাপত্তার জন্য অকেজো স্ট্রিটলাইট মেরামতের আবেদন।", hi: "रात्रि सुरक्षा हेतु बंद स्ट्रीट लाइट ठीक कराने का आवेदन।" },
    [F.place, F.ref],
    {
      defaultOffice: { en: "The Lighting Department / Municipality / Panchayat", bn: "আলো বিভাগ / পৌরসভা / পঞ্চায়েত", hi: "विद्युत विभाग / नगरपालिका / पंचायत" },
      subj: { en: "Request to Repair Streetlight at {{location}}", bn: "{{location}}-এ স্ট্রিটলাইট মেরামতের আবেদন", hi: "{{location}} की स्ट्रीट लाइट मरम्मत हेतु अनुरोध" },
      body: {
        en: "The streetlight at {{location}} (Pole No.: {{ref_no}}) has been non-functional, causing darkness and safety concern at night. Kindly repair/replace it soon.",
        bn: "{{location}} এলাকার স্ট্রিটলাইট (পোল নং: {{ref_no}}) দীর্ঘদিন ধরে বন্ধ রয়েছে, ফলে রাতে নিরাপত্তাহীনতা বাড়ছে। অনুগ্রহ করে দ্রুত মেরামত করুন।",
        hi: "{{location}} की स्ट्रीट लाइट (पोल सं.: {{ref_no}}) खराब होने से रात में अंधेरा व असुरक्षा रहती है। कृपया इसे शीघ्र ठीक कराएं।"
      },
      kw: "street lamp pole light"
    }
  ),
  t("civic_tree", "civic",
    { en: "Tree Cutting Permission", bn: "ঝুঁকিপূর্ণ গাছ কাটার অনুমতি", hi: "पेड़ काटने / छंटाई की अनुमति" },
    { en: "Seek permission to prune or remove a dangerous leaning tree.", bn: "বাড়ি বা তারের ওপর ঝুঁকে পড়া গাছ ছাঁটাই বা কাটার অনুমতি।", hi: "खतरनाक रूप से झुके पेड़ की छंटाई/हटाने की अनुमति।" },
    [F.place, F.reason],
    {
      defaultOffice: { en: "The Forest Officer / Municipality / Panchayat", bn: "বন দপ্তর / পৌরসভা / পঞ্চায়েত", hi: "वन अधिकारी / नगरपालिका / पंचायत" },
      subj: { en: "Permission to Prune / Remove Hazardous Tree", bn: "ঝুঁকিপূর্ণ গাছ ছাঁটাই / কাটার অনুমতি", hi: "खतरनाक पेड़ छंटाई / हटाने की अनुमति हेतु आवेदन" },
      body: {
        en: "I, {{name}}, state that a tree at {{location}} poses danger ({{reason}}). Kindly inspect and grant permission for safe pruning or removal.",
        bn: "আমি {{name}}, জানাচ্ছি যে {{location}}-এ একটি গাছ ঝুঁকিপূর্ণ অবস্থায় রয়েছে ({{reason}})। অনুগ্রহ করে পরিদর্শন করে নিরাপদে ছাঁটাই বা কাটার অনুমতি দিন।",
        hi: "मैं {{name}}, सूचित करता/करती हूँ कि {{location}} स्थित पेड़ खतरा बन गया है ({{reason}})। कृपया निरीक्षण कर सुरक्षित छंटाई या हटाने की अनुमति दें।"
      },
      kw: "prune tree permission forest"
    }
  ),
  t("civic_general", "civic",
    { en: "Panchayat / Municipality Request", bn: "পঞ্চায়েত / পৌরসভায় সাধারণ আবেদন", hi: "पंचायत / नगरपालिका सामान्य आवेदन" },
    { en: "Flexible template for any local civic or ward request.", bn: "এলাকার যেকোনো নাগরিক সমস্যা বা পরিষেবার জন্য আবেদন।", hi: "स्थानीय नागरिक समस्या या सेवा हेतु सामान्य आवेदन।" },
    [F.place, F.reason],
    {
      defaultOffice: { en: "The Pradhan / Chairman / Executive Officer", bn: "প্রধান / চেয়ারম্যান / এক্সিকিউটিভ অফিসার", hi: "ग्राम प्रधान / अध्यक्ष / अधिशासी अधिकारी" },
      subj: { en: "Civic Request from Resident of {{location}}", bn: "{{location}}-এর নাগরিক সমস্যা সংক্রান্ত আবেদন", hi: "{{location}} के नागरिक द्वारा सेवा अनुरोध" },
      body: {
        en: "I, {{name}}, residing at {{location}}, bring to your kind attention the following local issue/request: {{reason}}. Kindly take necessary action.",
        bn: "আমি {{name}}, {{location}}-এর বাসিন্দা, আপনার সদয় দৃষ্টি আকর্ষণ করছি: {{reason}}। অনুগ্রহ করে প্রয়োজনীয় ব্যবস্থা গ্রহণ করুন।",
        hi: "मैं {{name}}, निवासी {{location}}, आपका ध्यान निम्न स्थानीय समस्या/अनुरोध की ओर दिलाना चाहता/चाहती हूँ: {{reason}}। कृपया उचित कार्रवाई करें।"
      },
      kw: "ward civic municipal panchayat"
    }
  ),
  t("civic_trade", "civic",
    { en: "Trade Licence Application", bn: "ট্রেড লাইসেন্সের আবেদন", hi: "व्यापार लाइसेंस (ट्रेड लाइसेंस) आवेदन" },
    { en: "Apply for new or renewal of shop / business trade licence.", bn: "দোকান বা ব্যবসার নতুন ট্রেড লাইসেন্স বা নবায়নের আবেদন।", hi: "दुकान या व्यवसाय हेतु नए या नवीनीकरण ट्रेड लाइसेंस आवेदन।" },
    [F.item, F.place, F.ref],
    {
      defaultOffice: { en: "The Licence Officer / Municipality / Panchayat", bn: "লাইসেন্স আধিকারিক / পৌরসভা / পঞ্চায়েত", hi: "लाइसेंस अधिकारी / नगरपालिका / पंचायत" },
      subj: { en: "Application for Trade Licence", bn: "ট্রেড লাইসেন্স ইস্যু / নবায়নের আবেদন", hi: "ट्रेड लाइसेंस जारी / नवीनीकरण हेतु आवेदन" },
      body: {
        en: "I, {{name}}, operate/propose a business ({{item_desc}}) at {{location}} (Ref/Old Licence: {{ref_no}}). Kindly issue / renew my Trade Licence.",
        bn: "আমি {{name}}, {{location}}-এ একটি ব্যবসা ({{item_desc}}) পরিচালনা করছি (রেফ/পুরোনো লাইসেন্স: {{ref_no}})। অনুগ্রহ করে আমার ট্রেড লাইসেন্স ইস্যু / নবায়ন করুন।",
        hi: "मैं {{name}}, {{location}} पर व्यवसाय ({{item_desc}}) संचालित करता/करती हूँ (संदर्भ/पुराना लाइसेंस: {{ref_no}})। कृपया मेरा ट्रेड लाइसेंस जारी/नवीनीकृत करें।"
      },
      kw: "shop business trade licence"
    }
  ),

  // =========================================================================
  // 8. POLICE & LEGAL (10)
  // =========================================================================
  t("leg_fir", "legal",
    { en: "FIR Registration Request", bn: "এফআইআর (FIR) দায়েরের আবেদন", hi: "एफआईआर (FIR) दर्ज करने हेतु आवेदन" },
    { en: "Formal written request to Officer-in-Charge to register an FIR.", bn: "কোনো অপরাধ বা ক্ষতির ঘটনায় থানায় FIR দায়েরের আবেদন।", hi: "किसी घटना पर थाना प्रभारी से एफआईआर दर्ज करने का अनुरोध।" },
    [F.txDate, F.place, F.reason],
    {
      defaultOffice: { en: "The Officer-in-Charge, Police Station", bn: "ভারপ্রাপ্ত আধিকারিক (OC), থানা", hi: "थाना प्रभारी" },
      subj: { en: "Request to Register FIR", bn: "এফআইআর (FIR) দায়েরের আবেদন", hi: "एफआईआर (FIR) दर्ज करने हेतु प्रार्थना पत्र" },
      body: {
        en: "I, {{name}}, report an incident that occurred on {{tx_date}} at {{location}}: {{reason}}. Kindly register an FIR under applicable sections, investigate, and provide a free copy.",
        bn: "আমি {{name}}, জানাচ্ছি যে গত {{tx_date}} তারিখে {{location}}-এ একটি ঘটনা ঘটেছে: {{reason}}। অনুগ্রহ করে যথাযথ ধারায় FIR দায়ের করে তদন্ত শুরু করুন এবং একটি কপি প্রদান করুন।",
        hi: "मैं {{name}}, सूचित करता/करती हूँ कि दिनांक {{tx_date}} को {{location}} में निम्न घटना घटित हुई: {{reason}}। कृपया उचित धाराओं में एफआईआर दर्ज कर जांच करें व प्रति प्रदान करें।"
      },
      kw: "police fir crime complaint"
    }
  ),
  t("leg_lost_article", "legal",
    { en: "Lost Article Report (GD Entry)", bn: "বস্তু হারানোর সাধারণ ডায়েরি (GD)", hi: "वस्तु खोने की रिपोर्ट (जनरल डायरी)" },
    { en: "Report lost mobile, wallet, keys or bag at police station.", bn: "মোবাইল, ব্যাগ বা জরুরি জিনিস হারিয়ে যাওয়ার জিডি এন্ট্রি।", hi: "मोबाइल, बैग या सामान खोने की सूचना दर्ज कराने हेतु।" },
    [F.item, F.txDate, F.place],
    {
      defaultOffice: { en: "The Officer-in-Charge, Police Station", bn: "ভারপ্রাপ্ত আধিকারিক, থানা", hi: "थाना प्रभारी" },
      subj: { en: "General Diary Entry for Lost Article", bn: "হারানো বস্তু সংক্রান্ত সাধারণ ডায়েরি (GD)", hi: "खोई हुई वस्तु हेतु जनरल डायरी सूचना" },
      body: {
        en: "I, {{name}}, report that on {{tx_date}} near {{location}}, I lost: {{item_desc}}. Kindly record a GD entry and provide the acknowledgment number.",
        bn: "আমি {{name}}, জানাচ্ছি যে {{tx_date}} তারিখে {{location}}-এর কাছে আমার এই জিনিসটি হারিয়ে গেছে: {{item_desc}}। অনুগ্রহ করে জিডি এন্ট্রি করে নম্বর প্রদান করুন।",
        hi: "मैं {{name}}, सूचित करता/करती हूँ कि दिनांक {{tx_date}} को {{location}} के पास मेरा सामान खो गया: {{item_desc}}। कृपया रिपोर्ट दर्ज कर रसीद संख्या दें।"
      },
      kw: "gd missing mobile phone lost"
    }
  ),
  t("leg_complaint", "legal",
    { en: "General Police Complaint", bn: "থানায় সাধারণ অভিযোগপত্র", hi: "पुलिस शिकायत पत्र" },
    { en: "Report threat, scam, trespassing or local dispute calmly.", bn: "হুমকি, প্রতারণা বা বিবাদ সংক্রান্ত লিখিত অভিযোগপত্র।", hi: "धमकी, धोखाधड़ी या विवाद की लिखित पुलिस शिकायत।" },
    [F.txDate, F.place, F.reason],
    {
      defaultOffice: { en: "The Officer-in-Charge, Police Station", bn: "ভারপ্রাপ্ত আধিকারিক, থানা", hi: "थाना प्रभारी" },
      subj: { en: "Formal Written Complaint", bn: "লিখিত অভিযোগপত্র", hi: "औपचारिक लिखित शिकायत" },
      body: {
        en: "I, {{name}}, reside at {{address}}. On {{tx_date}} at {{location}}, the following incident occurred: {{reason}}. Kindly look into this matter and ensure safety and lawful action.",
        bn: "আমি {{name}}, ঠিকানা: {{address}}। {{tx_date}} তারিখে {{location}}-এ নিম্নলিখিত ঘটনা ঘটেছে: {{reason}}। অনুগ্রহ করে তদন্ত করে আইনানুগ ব্যবস্থা ও নিরাপত্তা নিশ্চিত করুন।",
        hi: "मैं {{name}}, निवासी {{address}}। दिनांक {{tx_date}} को {{location}} पर निम्न घटना हुई: {{reason}}। कृपया जांच कर सुरक्षा एवं विधिक कार्रवाई सुनिश्चित करें।"
      },
      kw: "police dispute scam threat"
    }
  ),
  t("leg_rti", "legal",
    { en: "RTI Application (Sec. 6(1))", bn: "তথ্য জানার অধিকার (RTI) আবেদন", hi: "सूचना का अधिकार (RTI) आवेदन" },
    { en: "Seek official information from public authority under RTI Act.", bn: "আরটিআই আইনের অধীনে সরকারি দপ্তর থেকে তথ্য জানার আবেদন।", hi: "आरटीआई अधिनियम के अंतर्गत सरकारी सूचना मांगने हेतु।" },
    [F.item, F.ref],
    {
      defaultOffice: { en: "Public Information Officer (PIO)", bn: "জন তথ্য আধিকারিক (PIO)", hi: "लोक सूचना अधिकारी (PIO)" },
      subj: { en: "Application under Section 6(1) of RTI Act, 2005", bn: "তথ্য অধিকার আইন, ২০০৫-এর ধারা ৬(১) অনুযায়ী আবেদন", hi: "सूचना का अधिकार अधिनियम, 2005 की धारा 6(1) अंतर्गत आवेदन" },
      body: {
        en: "I, {{name}}, an Indian citizen, request the following information under the RTI Act, 2005: {{item_desc}}. Application fee details / IPO No.: {{ref_no}}. Please send the reply to {{address}}.",
        bn: "আমি {{name}}, একজন ভারতীয় নাগরিক, তথ্য অধিকার আইন ২০০৫ অনুযায়ী নিম্নলিখিত তথ্য চাইছি: {{item_desc}}। আবেদন ফি / IPO নং: {{ref_no}}। উত্তর {{address}} ঠিকানায় পাঠান।",
        hi: "मैं {{name}}, भारतीय नागरिक, आरटीआई अधिनियम 2005 के अंतर्गत निम्न सूचना चाहता/चाहती हूँ: {{item_desc}}। शुल्क / IPO विवरण: {{ref_no}}। उत्तर {{address}} पर भेजें।"
      },
      kw: "pio right to information rti"
    }
  ),
  t("leg_consumer", "legal",
    { en: "Consumer Complaint Letter", bn: "ক্রেতা সুরক্ষা অভিযোগপত্র", hi: "उपभोक्ता शिकायत पत्र" },
    { en: "Claim refund or replacement for defective goods / poor service.", bn: "ত্রুটিপূর্ণ পণ্য বা খারাপ পরিষেবার বিরুদ্ধে ক্রেতা অভিযোগ।", hi: "खराब उत्पाद या अनुचित सेवा के विरुद्ध उपभोक्ता शिकायत।" },
    [F.item, F.amount, F.ref],
    {
      defaultOffice: { en: "The Grievance Officer / Consumer Commission", bn: "অভিযোগ আধিকারিক / ক্রেতা সুরক্ষা কমিশন", hi: "शिकायत अधिकारी / उपभोक्ता आयोग" },
      subj: { en: "Consumer Complaint for Defective Product / Service", bn: "ত্রুটিপূর্ণ পণ্য / পরিষেবা সংক্রান্ত অভিযোগ", hi: "त्रुटिपूर्ण उत्पाद / सेवा संबंधी शिकायत" },
      body: {
        en: "I, {{name}}, purchased/availed {{item_desc}} worth ₹{{amount}} vide Invoice/Order No. {{ref_no}}. Despite requests, the issue remains unresolved. Kindly refund or replace immediately.",
        bn: "আমি {{name}}, ইনভয়েস/অর্ডার নং {{ref_no}}-এ ₹{{amount}} মূল্যের {{item_desc}} কিনেছিলাম। বারবার জানানো সত্ত্বেও সমাধান হয়নি। অনুগ্রহ করে অবিলম্বে অর্থ ফেরত বা পরিবর্তনের ব্যবস্থা করুন।",
        hi: "मैंने {{name}}, बिल/ऑर्डर सं. {{ref_no}} से ₹{{amount}} मूल्य का {{item_desc}} खरीदा था। समस्या अभी तक हल नहीं हुई है। कृपया तुरंत रिफंड या बदलाव करें।"
      },
      kw: "refund defective consumer forum"
    }
  ),
  t("leg_notice_reply", "legal",
    { en: "Reply to Official Notice", bn: "সরকারি / আইনি নোটিশের উত্তর", hi: "नोटिस का लिखित उत्तर" },
    { en: "Calm formal response referencing notice number and facts.", bn: "নোটিশ নম্বর উল্লেখ করে তথ্যভিত্তিক আনুষ্ঠানিক উত্তর।", hi: "नोटिस संख्या के संदर्भ सहित तथ्यात्मक लिखित उत्तर।" },
    [F.ref, F.txDate, F.reason],
    {
      defaultOffice: { en: "The Issuing Authority / Counsel", bn: "নোটিশ প্রেরক কর্তৃপক্ষ / আইনজীবী", hi: "नोटिस जारीकर्ता अधिकारी / अधिवक्ता" },
      subj: { en: "Reply to Notice No. {{ref_no}} dated {{tx_date}}", bn: "নোটিশ নং {{ref_no}} (তারিখ {{tx_date}})-এর উত্তর", hi: "नोटिस सं. {{ref_no}} (दिनांक {{tx_date}}) का उत्तर" },
      body: {
        en: "In response to your notice Ref. No. {{ref_no}} dated {{tx_date}}, I, {{name}}, submit the factual position as follows: {{reason}}. I reserve all rights under law.",
        bn: "আপনার নোটিশ নং {{ref_no}} (তারিখ: {{tx_date}})-এর উত্তরে আমি {{name}} প্রকৃত তথ্য জানাচ্ছি: {{reason}}। আইনগত সকল অধিকার আমার সংরক্ষিত রইল।",
        hi: "आपके नोटिस सं. {{ref_no}} (दिनांक {{tx_date}}) के उत्तर में मैं {{name}} तथ्यात्मक स्थिति प्रस्तुत करता/करती हूँ: {{reason}}। सभी कानूनी अधिकार सुरक्षित हैं।"
      },
      kw: "reply notice show cause"
    }
  ),
  t("leg_notice", "legal",
    { en: "Legal Notice Draft", bn: "আইনি নোটিশের খসড়া", hi: "कानूनी नोटिस प्रारूप" },
    { en: "Draft demand notice for unpaid dues or breach (review before sending).", bn: "বকেয়া টাকা বা চুক্তিভঙ্গের জন্য আইনি নোটিশের খসড়া।", hi: "बकाया राशि या अनुबंध उल्लंघन हेतु कानूनी नोटिस प्रारूप।" },
    [F.member, F.amount, F.reason],
    {
      defaultOffice: { en: "The Recipient / Opposite Party", bn: "প্রাপক / বিপরীত পক্ষ", hi: "प्राप्तकर्ता / विपक्षी पक्ष" },
      subj: { en: "Formal Legal Notice – Demand for Resolution", bn: "আইনি নোটিশ – সমাধানের দাবি", hi: "कानूनी नोटिस – समाधान हेतु मांग" },
      body: {
        en: "To {{member_name}}, despite reminders, you have failed to settle the matter concerning ₹{{amount}}: {{reason}}. Kindly resolve this within 15 days, failing which legal remedies may be pursued.",
        bn: "{{member_name}}-এর প্রতি, বারবার অনুরোধ সত্ত্বেও ₹{{amount}} সংক্রান্ত বিষয়টি নিষ্পত্তি হয়নি: {{reason}}। অনুগ্রহ করে ১৫ দিনের মধ্যে সমাধান করুন, অন্যথায় আইনানুগ ব্যবস্থা নেওয়া হবে।",
        hi: "{{member_name}} को सूचित किया जाता है कि ₹{{amount}} संबंधी विषय का समाधान अभी तक नहीं हुआ है: {{reason}}। कृपया 15 दिनों के भीतर समाधान करें, अन्यथा कानूनी कार्रवाई की जाएगी।"
      },
      kw: "advocate demand notice legal"
    }
  ),
  t("leg_affidavit", "legal",
    { en: "General Affidavit Draft", bn: "সাধারণ হলফনামার খসড়া", hi: "सामान्य शपथ पत्र प्रारूप" },
    { en: "Self-declaration draft for notary stamping (verify locally).", bn: "নোটারি বা সরকারি কাজের জন্য হলফনামার খসড়া।", hi: "नोटरी या आधिकारिक कार्य हेतु शपथ पत्र का प्रारूप।" },
    [F.member, F.reason],
    {
      defaultOffice: { en: "The Notary Public / Executive Magistrate", bn: "নোটারি পাবলিক / ম্যাজিস্ট্রেট", hi: "नोटरी पब्लिक / मजिस्ट्रेट" },
      subj: { en: "Affidavit / Solemn Declaration", bn: "হলফনামা / ঘোষণা পত্র", hi: "शपथ पत्र / घोषणा पत्र" },
      body: {
        en: "I, {{name}}, son/daughter/spouse of {{member_name}}, residing at {{address}}, solemnly affirm and declare as follows: {{reason}}. The above statement is true to the best of my knowledge.",
        bn: "আমি {{name}}, পিতা/স্বামী {{member_name}}, ঠিকানা: {{address}}, সজ্ঞানে ও শপথপূর্বক ঘোষণা করছি যে: {{reason}}। আমার জ্ঞানমতে উপরিউক্ত সকল তথ্য সত্য।",
        hi: "मैं {{name}}, पुत्र/पुत्री/पत्नी {{member_name}}, निवासी {{address}}, सत्यनिष्ठा से घोषणा करता/करती हूँ कि: {{reason}}। उपरोक्त सभी तथ्य मेरे ज्ञान में पूर्णतः सत्य हैं।"
      },
      kw: "notary declaration oath affidavit"
    }
  ),
  t("leg_rent", "legal",
    { en: "Rent Agreement Request", bn: "বাড়িভাড়া চুক্তিপত্রের খসড়া অনুরোধ", hi: "किराया अनुबंध (रेंट एग्रीमेंट) प्रारूप" },
    { en: "Outline key rent terms between landlord and tenant.", bn: "বাড়িওয়ালা ও ভাড়াটিয়ার মধ্যে ভাড়ার চুক্তির সংক্ষিপ্ত খসড়া।", hi: "मकान मालिक व किरायेदार के बीच किराया अनुबंध का प्रारूप।" },
    [F.member, F.amount, F.dates, F.place],
    {
      defaultOffice: { en: "Landlord / Tenant / Drafting Office", bn: "বাড়িওয়ালা / ভাড়াটিয়া / নথি দপ্তর", hi: "मकान मालिक / किरायेदार / कार्यालय" },
      subj: { en: "Draft Terms for Rental Agreement", bn: "বাড়িভাড়া চুক্তিপত্রের খসড়া শর্তাবলী", hi: "किराया अनुबंध की प्रस्तावित शर्तें" },
      body: {
        en: "Proposed rental terms between {{name}} and {{member_name}} for premises at {{location}}: monthly rent ₹{{amount}} for duration {{period}}. Both parties will execute the formal stamped agreement as per local laws.",
        bn: "{{location}} বাড়িটি ভাড়া দেওয়ার বিষয়ে {{name}} এবং {{member_name}}-এর প্রস্তাবিত শর্ত: মাসিক ভাড়া ₹{{amount}}, মেয়াদ {{period}}। উভয় পক্ষ আইন মেনে স্ট্যাম্প চুক্তিপত্র স্বাক্ষর করবেন।",
        hi: "{{location}} परिसर हेतु {{name}} व {{member_name}} के बीच प्रस्तावित शर्तें: मासिक किराया ₹{{amount}}, अवधि {{period}}। दोनों पक्ष नियमानुसार स्टाम्प अनुबंध निष्पादित करेंगे।"
      },
      kw: "lease landlord tenant rent"
    }
  ),
  t("leg_nuisance", "legal",
    { en: "Noise / Nuisance Complaint", bn: "শব্দদূষণ / উপদ্রবের অভিযোগ", hi: "ध्वनि प्रदूषण / उपद्रव शिकायत" },
    { en: "Report excessive loudspeaker noise or public nuisance.", bn: "অতিরিক্ত লাউডস্পিকার বা শব্দদূষণ নিয়ে থানায় অভিযোগ।", hi: "तेज़ लाउडस्पीकर या सार्वजनिक उपद्रव की शिकायत।" },
    [F.place, F.txDate, F.reason],
    {
      defaultOffice: { en: "The Officer-in-Charge / Municipal Authority", bn: "ভারপ্রাপ্ত আধিকারিক / পৌরসভা", hi: "थाना प्रभारी / नगर अधिकारी" },
      subj: { en: "Complaint Regarding Noise / Public Nuisance", bn: "শব্দদূষণ / উপদ্রব সংক্রান্ত অভিযোগ", hi: "ध्वनि प्रदूषण / सार्वजनिक उपद्रव की शिकायत" },
      body: {
        en: "I report excessive noise/nuisance at {{location}} on {{tx_date}}: {{reason}}. Students, elderly and patients are severely affected. Kindly take prompt remedial action.",
        bn: "{{location}}-এ গত {{tx_date}} তারিখে অতিরিক্ত শব্দ/উপদ্রবের ঘটনা ঘটছে: {{reason}}। এতে শিক্ষার্থী, বৃদ্ধ ও রোগীদের ভীষণ কষ্ট হচ্ছে। অনুগ্রহ করে দ্রুত ব্যবস্থা নিন।",
        hi: "{{location}} में दिनांक {{tx_date}} को अत्यधिक शोर/उपद्रव हो रहा है: {{reason}}। इससे छात्र, बुजुर्ग व रोगी प्रभावित हैं। कृपया शीघ्र कार्रवाई करें।"
      },
      kw: "loudspeaker dj noise complaint"
    }
  ),

  // =========================================================================
  // 9. HEALTH (6)
  // =========================================================================
  t("hlt_med_leave", "health",
    { en: "Medical Leave Application", bn: "চিকিৎসা ছুটির আবেদন (মেডিকেল লিভ)", hi: "चिकित्सा अवकाश आवेदन" },
    { en: "Request sick or recovery leave with doctor advice reference.", bn: "অসুস্থতা ও বিশ্রামের জন্য চিকিৎসকের পরামর্শসহ ছুটির আবেদন।", hi: "बीमारी व आराम हेतु चिकित्सक सलाह सहित अवकाश आवेदन।" },
    [F.dates, F.reason],
    {
      defaultOffice: { en: "The Manager / Principal", bn: "ম্যানেজার / প্রধান শিক্ষক", hi: "प्रबंधक / प्रधानाचार्य" },
      subj: { en: "Application for Medical Leave ({{period}})", bn: "মেডিকেল ছুটির আবেদন ({{period}})", hi: "चिकित्सा अवकाश हेतु आवेदन ({{period}})" },
      body: {
        en: "I, {{name}}, have been advised rest during {{period}} due to: {{reason}}. Kindly grant medical leave; medical prescription/certificate is enclosed.",
        bn: "আমি {{name}}, নিম্নলিখিত কারণে চিকিৎসকের পরামর্শে {{period}} পর্যন্ত বিশ্রামে রয়েছি: {{reason}}। অনুগ্রহ করে মেডিকেল ছুটি মঞ্জুর করুন।",
        hi: "मैं {{name}}, निम्न स्वास्थ्य कारण से चिकित्सक की सलाह पर {{period}} तक विश्राम पर हूँ: {{reason}}। कृपया चिकित्सा अवकाश स्वीकृत करें।"
      },
      kw: "sick rest hospital doctor leave"
    }
  ),
  t("hlt_reimburse", "health",
    { en: "Medical Claim Reimbursement", bn: "চিকিৎসা খরচ দাবির আবেদন", hi: "चिकित्सा प्रतिपूर्ति दावा आवेदन" },
    { en: "Submit hospital bills for employer medical reimbursement.", bn: "হাসপাতালের বিলসহ চিকিৎসা খরচ ফেরত পাওয়ার আবেদন।", hi: "अस्पताल के बिल सहित चिकित्सा खर्च पुनर्भुगतान आवेदन।" },
    [F.amount, F.dates, F.ref],
    {
      defaultOffice: { en: "The HR / Accounts Department", bn: "এইচআর / অ্যাকাউন্টস বিভাগ", hi: "एचआर / लेखा विभाग" },
      subj: { en: "Claim for Medical Reimbursement of ₹{{amount}}", bn: "₹{{amount}} চিকিৎসা খরচ দাবির আবেদন", hi: "₹{{amount}} चिकित्सा प्रतिपूर्ति हेतु दावा" },
      body: {
        en: "I, {{name}} (Emp/ID: {{ref_no}}), underwent medical treatment during {{period}} incurring expenses of ₹{{amount}}. Original bills and discharge summary are enclosed for reimbursement.",
        bn: "আমি {{name}} (আইডি: {{ref_no}}), {{period}} সময়ে চিকিৎসায় মোট ₹{{amount}} খরচ হয়েছে। অনুগ্রহ করে মূল বিল ও ডিসচার্জ সামারি যাচাই করে টাকা পরিশোধ করুন।",
        hi: "मैं {{name}} (आईडी: {{ref_no}}), अवधि {{period}} के दौरान चिकित्सा में ₹{{amount}} व्यय हुए हैं। कृपया मूल बिल जांचकर प्रतिपूर्ति जारी करें।"
      },
      kw: "hospital bill medical reimbursement"
    }
  ),
  t("hlt_insurance", "health",
    { en: "Health Insurance Claim Letter", bn: "স্বাস্থ্যবিমা দাবির চিঠি", hi: "स्वास्थ्य बीमा दावा पत्र" },
    { en: "Submit claim documents to insurer or TPA.", bn: "বিমা কোম্পানি বা টিপিএ-তে স্বাস্থ্যবিমা দাবির আবেদন।", hi: "बीमा कंपनी या टीपीए को स्वास्थ्य बीमा दावा प्रस्तुत करें।" },
    [F.acct, F.amount, F.dates],
    {
      defaultOffice: { en: "The Claims Manager / TPA", bn: "ক্লেম ম্যানেজার / টিপিএ (TPA)", hi: "दावा प्रबंधक / टीपीए" },
      subj: { en: "Health Insurance Claim – Policy No. {{account_no}}", bn: "স্বাস্থ্যবিমা দাবি – পলিসি নং {{account_no}}", hi: "स्वास्थ्य बीमा दावा – पॉलिसी सं. {{account_no}}" },
      body: {
        en: "I, {{name}}, Policy No. {{account_no}}, submit a claim of ₹{{amount}} for treatment during {{period}}. Kindly process and approve settlement at the earliest.",
        bn: "আমি {{name}}, পলিসি নং {{account_no}}, {{period}} সময়ের চিকিৎসার জন্য ₹{{amount}} বিমা দাবি জমা দিচ্ছি। অনুগ্রহ করে দ্রুত নিষ্পত্তি করুন।",
        hi: "मैं {{name}}, पॉलिसी सं. {{account_no}}, अवधि {{period}} के उपचार हेतु ₹{{amount}} का दावा प्रस्तुत करता/करती हूँ। कृपया शीघ्र स्वीकृत करें।"
      },
      kw: "tpa mediclaim policy claim"
    }
  ),
  t("hlt_complaint", "health",
    { en: "Hospital Complaint Letter", bn: "হাসপাতাল সংক্রান্ত অভিযোগপত্র", hi: "अस्पताल शिकायत पत्र" },
    { en: "Report negligence, overcharging or poor ward service.", bn: "হাসপাতালে অবহেলা বা অতিরিক্ত বিলের বিরুদ্ধে অভিযোগ।", hi: "चिकित्सकीय लापरवाही या अधिक शुल्क की शिकायत।" },
    [F.txDate, F.ref, F.reason],
    {
      defaultOffice: { en: "The Medical Superintendent / CMO", bn: "মেডিকেল সুপারিনটেনডেন্ট / সিএমওএইচ", hi: "चिकित्सा अधीक्षक / मुख्य चिकित्सा अधिकारी" },
      subj: { en: "Complaint Regarding Hospital Service", bn: "হাসপাতালের পরিষেবা সংক্রান্ত অভিযোগ", hi: "अस्पताल सेवा से संबंधित शिकायत" },
      body: {
        en: "I, {{name}}, wish to report an issue regarding patient/OPD No. {{ref_no}} on {{tx_date}}: {{reason}}. Kindly investigate and take corrective action.",
        bn: "আমি {{name}}, রোগী/ওপিডি নং {{ref_no}} ({{tx_date}}) সংক্রান্ত এই অভিযোগ জানাচ্ছি: {{reason}}। অনুগ্রহ করে তদন্ত করে যথাযথ ব্যবস্থা নিন।",
        hi: "मैं {{name}}, रोगी/ओपीडी सं. {{ref_no}} (दिनांक {{tx_date}}) के संबंध में यह शिकायत दर्ज कर रहा/रही हूँ: {{reason}}। कृपया जांच कर सुधार करें।"
      },
      kw: "doctor neglect cmoh hospital"
    }
  ),
  t("hlt_fitness", "health",
    { en: "Medical Fitness Certificate Request", bn: "মেডিকেল ফিটনেস সার্টিফিকেটের আবেদন", hi: "चिकित्सा फिटनेस प्रमाण पत्र अनुरोध" },
    { en: "Request fitness certificate for joining job, exam or travel.", bn: "চাকরিতে যোগদান, পরীক্ষা বা ভ্রমণের জন্য ফিটনেস সার্টিফিকেট।", hi: "नौकरी, परीक्षा या यात्रा हेतु फिटनेस प्रमाण पत्र के लिए।" },
    [F.reason],
    {
      defaultOffice: { en: "The Medical Officer / Hospital", bn: "মেডিকেল অফিসার / হাসপাতাল", hi: "चिकित्सा अधिकारी / अस्पताल" },
      subj: { en: "Request for Medical Fitness Certificate", bn: "মেডিকেল ফিটনেস সার্টিফিকেটের আবেদন", hi: "चिकित्सा फिटनेस प्रमाण पत्र हेतु अनुरोध" },
      body: {
        en: "I, {{name}}, am in good health and require a Medical Fitness Certificate after examination for: {{reason}}.",
        bn: "আমি {{name}}, শারীরিকভাবে সুস্থ আছি এবং নিম্নলিখিত কাজের জন্য পরীক্ষা-নিরীক্ষার পর একটি মেডিকেল ফিটনেস সার্টিফিকেট প্রয়োজন: {{reason}}।",
        hi: "मैं {{name}}, पूर्णतः स्वस्थ हूँ और निम्न कार्य हेतु परीक्षण के उपरांत चिकित्सा फिटनेस प्रमाण पत्र चाहता/चाहती हूँ: {{reason}}।"
      },
      kw: "fitness joining health cert"
    }
  ),
  t("hlt_aid", "health",
    { en: "Medical Financial Aid Request", bn: "চিকিৎসার জন্য আর্থিক সহায়তার আবেদন", hi: "चिकित्सा आर्थिक सहायता आवेदन" },
    { en: "Appeal for urgent treatment fund from authority or trust.", bn: "জরুরি চিকিৎসার জন্য সরকারি বা ট্রাস্টের আর্থিক সহায়তার আবেদন।", hi: "गंभीर उपचार हेतु सरकारी या ट्रस्ट आर्थिक सहायता अनुरोध।" },
    [F.amount, F.income, F.reason],
    {
      defaultOffice: { en: "The District Magistrate / Relief Fund / Trust", bn: "জেলাশাসক / ত্রাণ তহবিল / ট্রাস্ট", hi: "जिलाधिकारी / राहत कोष / ट्रस्ट" },
      subj: { en: "Appeal for Financial Assistance for Medical Treatment", bn: "চিকিৎসার জন্য আর্থিক অনুদানের আবেদন", hi: "चिकित्सा हेतु आर्थिक सहायता की प्रार्थना" },
      body: {
        en: "I, {{name}}, with annual family income ₹{{annual_income}}, urgently need ₹{{amount}} for treatment: {{reason}}. Hospital estimate and income proof are enclosed.",
        bn: "আমি {{name}}, বার্ষিক পারিবারিক আয় ₹{{annual_income}}, জরুরি চিকিৎসার জন্য ₹{{amount}} প্রয়োজন: {{reason}}। হাসপাতালের এস্টিমেট ও আয়ের প্রমাণ সংযুক্ত করা হলো।",
        hi: "मैं {{name}}, वार्षिक पारिवारिक आय ₹{{annual_income}}, उपचार हेतु तत्काल ₹{{amount}} की आवश्यकता है: {{reason}}। अस्पताल का अनुमान व आय प्रमाण संलग्न है।"
      },
      kw: "relief fund surgery help aid"
    }
  ),

  // =========================================================================
  // 10. FARMERS (10)
  // =========================================================================
  t("frm_crop_loss", "farmers",
    { en: "Crop Loss Compensation", bn: "ফসলের ক্ষয়ক্ষতির ক্ষতিপূরণের আবেদন", hi: "फसल नुकसान मुआवज़ा आवेदन" },
    { en: "Report flood, cyclone or drought crop damage for relief.", bn: "বন্যা, ঝড় বা খরায় ফসল নষ্ট হলে সরকারি ক্ষতিপূরণের আবেদন।", hi: "बाढ़, तूफ़ान या सूखे से फसल क्षति पर मुआवज़े हेतु आवेदन।" },
    [F.land, F.item, F.txDate],
    {
      defaultOffice: { en: "Block Agriculture Officer / Tehsildar", bn: "ব্লক কৃষি আধিকারিক / বিডিও", hi: "खंड कृषि अधिकारी / तहसीलदार" },
      subj: { en: "Application for Crop Loss Compensation", bn: "ফসল নষ্টের ক্ষতিপূরণের জন্য আবেদন", hi: "फसल क्षति मुआवज़ा हेतु आवेदन" },
      body: {
        en: "I, {{name}}, cultivated {{item_desc}} on land ({{land_info}}). On {{tx_date}}, natural calamity severely damaged the standing crop. Kindly inspect and release compensation/insurance relief.",
        bn: "আমি {{name}}, জমিতে ({{land_info}}) {{item_desc}} চাষ করেছিলাম। {{tx_date}} তারিখের প্রাকৃতিক দুর্যোগে ফসল ব্যাপক ক্ষতিগ্রস্ত হয়েছে। অনুগ্রহ করে পরিদর্শন করে ক্ষতিপূরণ মঞ্জুর করুন।",
        hi: "मैंने {{name}}, भूमि ({{land_info}}) पर {{item_desc}} बोई थी। दिनांक {{tx_date}} की प्राकृतिक आपदा से फसल नष्ट हो गई है। कृपया सर्वेक्षण कर मुआवज़ा जारी करें।"
      },
      kw: "flood drought crop insurance bima"
    }
  ),
  t("frm_kcc_renew", "farmers",
    { en: "KCC Renewal / Limit Increase", bn: "KCC নবায়ন / ঋণসীমা বৃদ্ধির আবেদন", hi: "KCC नवीनीकरण / सीमा वृद्धि आवेदन" },
    { en: "Renew active Kisan Credit Card or request higher limit.", bn: "কিষাণ ক্রেডিট কার্ড নবায়ন বা ঋণসীমা বাড়ানোর আবেদন।", hi: "किसान क्रेडिट कार्ड नवीनीकरण या सीमा बढ़ाने हेतु।" },
    [F.acct, F.amount, F.land],
    {
      defaultOffice: { en: "The Branch Manager", bn: "শাখা ব্যবস্থাপক", hi: "शाखा प्रबंधक" },
      subj: { en: "Request for KCC Renewal / Limit Enhancement", bn: "KCC নবায়ন / সীমা বৃদ্ধির আবেদন", hi: "KCC नवीनीकरण / सीमा वृद्धि अनुरोध" },
      body: {
        en: "I, {{name}}, KCC Account No. {{account_no}} (Land: {{land_info}}), request renewal / enhancement of my credit limit to ₹{{amount}} for the upcoming crop season.",
        bn: "আমি {{name}}, KCC অ্যাকাউন্ট নং {{account_no}} (জমি: {{land_info}}), আগামী মৌসুমের চাষের জন্য কার্ডটি নবায়ন ও সীমা ₹{{amount}} করার অনুরোধ করছি।",
        hi: "मैं {{name}}, KCC खाता सं. {{account_no}} (भूमि: {{land_info}}), आगामी फसल हेतु नवीनीकरण एवं सीमा ₹{{amount}} करने का अनुरोध करता/करती हूँ।"
      },
      kw: "kcc renew enhance limit"
    }
  ),
  t("frm_soil", "farmers",
    { en: "Soil Testing Request", bn: "মাটি পরীক্ষার জন্য আবেদন", hi: "मृदा परीक्षण (मिट्टी जांच) आवेदन" },
    { en: "Apply for government soil health card testing.", bn: "সরকারি কৃষি দপ্তরে মাটি পরীক্ষা ও সয়েল হেলথ কার্ডের আবেদন।", hi: "सरकारी प्रयोगशाला में मिट्टी जांच व मृदा स्वास्थ्य कार्ड हेतु।" },
    [F.land, F.item],
    {
      defaultOffice: { en: "Soil Testing Laboratory / Block Krishi Office", bn: "মাটি পরীক্ষা কেন্দ্র / ব্লক কৃষি দপ্তর", hi: "मृदा परीक्षण प्रयोगशाला / कृषि कार्यालय" },
      subj: { en: "Request for Soil Testing & Soil Health Card", bn: "মাটি পরীক্ষা ও সয়েল হেলথ কার্ডের আবেদন", hi: "मृदा परीक्षण एवं स्वास्थ्य कार्ड हेतु आवेदन" },
      body: {
        en: "I, {{name}}, request soil testing for my plot ({{land_info}}) planned for {{item_desc}} so I may use balanced fertilizers and improve yield.",
        bn: "আমি {{name}}, {{item_desc}} চাষের জন্য আমার জমির ({{land_info}}) মাটি পরীক্ষার অনুরোধ করছি যাতে সঠিক সার ব্যবহার করতে পারি।",
        hi: "मैं {{name}}, {{item_desc}} खेती हेतु अपनी भूमि ({{land_info}}) की मिट्टी जांच कराना चाहता/चाहती हूँ ताकि संतुलित उर्वरक का उपयोग कर सकूँ।"
      },
      kw: "soil health card mitti"
    }
  ),
  t("frm_fert", "farmers",
    { en: "Fertilizer Subsidy Request", bn: "সার ভর্তুকির জন্য আবেদন", hi: "उर्वरक (खाद) सब्सिडी आवेदन" },
    { en: "Request subsidized fertilizer quota or complaint on shortage.", bn: "ভর্তুকিযুক্ত সার প্রাপ্তি বা ঘাটতি নিয়ে কৃষি দপ্তরে আবেদন।", hi: "रियायती उर्वरक आवंटन या कमी संबंधी आवेदन।" },
    [F.land, F.item, F.place],
    {
      defaultOffice: { en: "Block Agriculture Officer", bn: "ব্লক কৃষি আধিকারিক", hi: "खंड कृषि अधिकारी" },
      subj: { en: "Request for Subsidized Fertilizer Allocation", bn: "ভর্তুকিযুক্ত সার সরবরাহের আবেদন", hi: "रियायती उर्वरक उपलब्ध कराने हेतु आवेदन" },
      body: {
        en: "I, {{name}}, cultivating {{land_info}} at {{location}}, urgently need {{item_desc}} at subsidized rates for the active sowing season.",
        bn: "আমি {{name}}, {{location}}-এ {{land_info}} জমিতে চাষ করছি। বর্তমান মৌসুমে ভর্তুকিযুক্ত দামে {{item_desc}} প্রয়োজন।",
        hi: "मैं {{name}}, {{location}} स्थित भूमि ({{land_info}}) पर खेती करता/करती हूँ। चालू बुवाई मौसम में रियायती दर पर {{item_desc}} आवश्यक है।"
      },
      kw: "urea dap fertilizer khad"
    }
  ),
  t("frm_seed", "farmers",
    { en: "Seed Subsidy Request", bn: "বীজ ভর্তুকি / মিনি-কিট আবেদন", hi: "बीज सब्सिडी / वितरण आवेदन" },
    { en: "Apply for high-yield certified seeds under state scheme.", bn: "সরকারি প্রকল্পে উচ্চফলনশীল প্রত্যয়িত বীজের আবেদন।", hi: "सरकारी योजना अंतर्गत प्रमाणित बीज सब्सिडी आवेदन।" },
    [F.land, F.item],
    {
      defaultOffice: { en: "Block Agriculture Officer / Krishi Bhawan", bn: "ব্লক কৃষি আধিকারিক / কৃষি ভবন", hi: "खंड कृषि अधिकारी / कृषि भवन" },
      subj: { en: "Application for Subsidized Certified Seeds", bn: "ভর্তুকিযুক্ত প্রত্যয়িত বীজের আবেদন", hi: "रियायती प्रमाणित बीज हेतु आवेदन" },
      body: {
        en: "I, {{name}}, cultivate {{land_info}}. Kindly sanction subsidized certified seeds for {{item_desc}} for the upcoming crop season.",
        bn: "আমি {{name}}, {{land_info}} জমিতে চাষ করি। আগামী মৌসুমে {{item_desc}}-এর জন্য ভর্তুকিযুক্ত প্রত্যয়িত বীজ বরাদ্দের অনুরোধ করছি।",
        hi: "मैं {{name}}, {{land_info}} भूमि पर खेती करता/करती हूँ। आगामी मौसम हेतु {{item_desc}} के रियायती प्रमाणित बीज प्रदान करें।"
      },
      kw: "beeja seed minikit subsidy"
    }
  ),
  t("frm_irrig", "farmers",
    { en: "Irrigation / Canal Water Request", bn: "সেচ / খালের জলের আবেদন", hi: "सिंचाई / नहर जल आपूर्ति आवेदन" },
    { en: "Request canal water release or borewell/pump repair.", bn: "চাষের জন্য খালের জল বা সেচ পাম্প মেরামতের আবেদন।", hi: "खेतों हेतु नहर जल छोड़ने या सिंचाई सुविधा का अनुरोध।" },
    [F.land, F.place, F.reason],
    {
      defaultOffice: { en: "Irrigation Department / Panchayat Officer", bn: "সেচ দপ্তর / পঞ্চায়েত আধিকারিক", hi: "सिंचाई विभाग / पंचायत अधिकारी" },
      subj: { en: "Request for Irrigation Water Supply", bn: "চাষের জন্য সেচের জল সরবরাহের আবেদন", hi: "कृषि सिंचाई जल आपूर्ति हेतु अनुरोध" },
      body: {
        en: "Standing crops on {{land_info}} at {{location}} require urgent irrigation ({{reason}}). Kindly arrange timely canal/pump water release.",
        bn: "{{location}}-এর {{land_info}} জমিতে ফসলের জন্য অবিলম্বে সেচের জল প্রয়োজন ({{reason}})। অনুগ্রহ করে দ্রুত খালের জল বা সেচ ব্যবস্থা সচল করুন।",
        hi: "{{location}} स्थित भूमि ({{land_info}}) की फसल को तुरंत सिंचाई की आवश्यकता है ({{reason}})। कृपया समय पर नहर जल या सिंचाई सुविधा उपलब्ध कराएं।"
      },
      kw: "canal pump borewell sinchai"
    }
  ),
  t("frm_equip", "farmers",
    { en: "Tractor / Equipment Subsidy", bn: "ট্রাক্টর / কৃষি যন্ত্রপাতি ভর্তুকি", hi: "ट्रैक्टर / कृषि यंत्र सब्सिडी आवेदन" },
    { en: "Apply for subsidy on tractor, power tiller or sprayer.", bn: "ট্রাক্টর, পাওয়ার টিলার বা স্প্রেয়ার কেনার সরকারি ভর্তুকির আবেদন।", hi: "ट्रैक्टर, पावर टिलर या स्प्रेयर खरीद पर सब्सिडी आवेदन।" },
    [F.item, F.amount, F.land],
    {
      defaultOffice: { en: "District Agriculture Officer", bn: "জেলা কৃষি আধিকারিক", hi: "जिला कृषि अधिकारी" },
      subj: { en: "Application for Farm Equipment Subsidy", bn: "কৃষি যন্ত্রপাতি ক্রয়ে ভর্তুকির আবেদন", hi: "कृषि यंत्र सब्सिडी हेतु आवेदन" },
      body: {
        en: "I, {{name}}, cultivating {{land_info}}, wish to purchase {{item_desc}} (est. ₹{{amount}}). Kindly consider my application under the applicable mechanization subsidy scheme.",
        bn: "আমি {{name}}, {{land_info}} জমিতে চাষ করি এবং {{item_desc}} (আনুমানিক মূল্য ₹{{amount}}) কিনতে চাই। অনুগ্রহ করে কৃষি যান্ত্রিকীকরণ ভর্তুকি প্রকল্পে আবেদনটি মঞ্জুর করুন।",
        hi: "मैं {{name}}, {{land_info}} भूमि पर खेती करता/करती हूँ और {{item_desc}} (अनुमानित ₹{{amount}}) खरीदना चाहता/चाहती हूँ। कृपया कृषि यंत्र सब्सिडी योजना में विचार करें।"
      },
      kw: "tractor tiller harvester machine"
    }
  ),
  t("frm_survey", "farmers",
    { en: "Land Boundary Survey Request", bn: "জমির সীমানা মাপের আবেদন", hi: "खेत सीमांकन (पैमाइश) आवेदन" },
    { en: "Request official amin/patwari boundary demarcation.", bn: "সরকারি আমিন বা পাটোয়ারী দিয়ে জমির সীমানা নির্ধারণের আবেদন।", hi: "पटवारी/अमीन द्वारा खेत की पैमाइश व सीमांकन हेतु आवेदन।" },
    [F.land, F.reason],
    {
      defaultOffice: { en: "BL&LRO / Tehsildar / Revenue Inspector", bn: "বিএলআরও / তহশিলদার / রাজস্ব পরিদর্শক", hi: "तहसीलदार / राजस्व निरीक्षक" },
      subj: { en: "Request for Official Land Boundary Measurement", bn: "জমির সীমানা নির্ধারণ (মাপ)-এর আবেদন", hi: "भूमि सीमांकन / पैमाइश हेतु आवेदन" },
      body: {
        en: "I, {{name}}, request official measurement and boundary demarcation of my plot ({{land_info}}) to resolve: {{reason}}.",
        bn: "আমি {{name}}, আমার জমির ({{land_info}}) সঠিক সীমানা নির্ধারণ ও মাপের আবেদন করছি: {{reason}}।",
        hi: "मैं {{name}}, अपनी भूमि ({{land_info}}) के आधिकारिक सीमांकन/पैमाइश हेतु निवेदन करता/करती हूँ: {{reason}}।"
      },
      kw: "amin patwari demarcation boundary"
    }
  ),
  t("frm_storage", "farmers",
    { en: "Cold Storage Space Request", bn: "হিমঘরে ফসল রাখার আবেদন", hi: "कोल्ड स्टोरेज भंडारण अनुरोध" },
    { en: "Book storage space for potato, onion or perishable harvest.", bn: "আলু, পেঁয়াজ বা পচনশীল ফসল হিমঘরে সংরক্ষণের আবেদন।", hi: "आलू, प्याज या फसल को कोल्ड स्टोरेज में रखने हेतु।" },
    [F.item, F.dates, F.ref],
    {
      defaultOffice: { en: "The Manager, Cold Storage / Warehouse", bn: "ব্যবস্থাপক, হিমঘর / গুদাম", hi: "प्रबंधक, कोल्ड स्टोरेज / गोदाम" },
      subj: { en: "Request for Storage Allocation ({{item_desc}})", bn: "হিমঘরে {{item_desc}} রাখার জায়গার আবেদন", hi: "कोल्ड स्टोरेज में {{item_desc}} भंडारण हेतु अनुरोध" },
      body: {
        en: "I, {{name}} (Farmer/Reg ID: {{ref_no}}), request storage space for {{item_desc}} during {{period}}. Kindly confirm the applicable tariff and booking slot.",
        bn: "আমি {{name}} (কৃষক/রেজি. আইডি: {{ref_no}}), {{period}} সময়ের জন্য {{item_desc}} সংরক্ষণের জায়গা চাইছি। অনুগ্রহ করে ভাড়া ও বুকিং নিশ্চিত করুন।",
        hi: "मैं {{name}} (किसान आईडी: {{ref_no}}), अवधि {{period}} के दौरान {{item_desc}} भंडारण हेतु स्थान चाहता/चाहती हूँ। कृपया शुल्क व बुकिंग सुनिश्चित करें।"
      },
      kw: "potato cold storage bond warehouse"
    }
  ),
  t("frm_dairy", "farmers",
    { en: "Dairy / Livestock Loan Request", bn: "দুগ্ধ / পশুপালন ঋণের আবেদন", hi: "डेयरी / पशुपालन ऋण आवेदन" },
    { en: "Apply for cattle, goat or poultry livelihood support/loan.", bn: "গরু, ছাগল বা পোল্ট্রি খামারের জন্য সরকারি ঋণ/সহায়তা।", hi: "गाय, भैंस, बकरी या मुर्गी पालन हेतु ऋण आवेदन।" },
    [F.item, F.amount, F.place],
    {
      defaultOffice: { en: "Branch Manager / Animal Husbandry Office", bn: "শাখা ব্যবস্থাপক / প্রাণিসম্পদ দপ্তর", hi: "शाखा प्रबंधक / पशुपालन विभाग" },
      subj: { en: "Application for Dairy / Livestock Loan", bn: "পশুপালন / ডেয়ারি ঋণের আবেদন", hi: "डेयरी / पशुपालन ऋण हेतु आवेदन" },
      body: {
        en: "I, {{name}}, residing at {{location}}, plan to start/expand {{item_desc}} and request a loan / scheme support of ₹{{amount}}. Experience and ID documents are enclosed.",
        bn: "আমি {{name}}, {{location}}-এর বাসিন্দা, {{item_desc}} শুরু/বিস্তার করতে চাই এবং ₹{{amount}} ঋণ বা সরকারি সহায়তার আবেদন করছি।",
        hi: "मैं {{name}}, निवासी {{location}}, {{item_desc}} प्रारंभ/विस्तार हेतु ₹{{amount}} का ऋण / सरकारी सहायता आवेदन करता/करती हूँ।"
      },
      kw: "cow buffalo poultry goat dairy"
    }
  )
];

// Validate uniqueness & count >= 100
const ids = new Set();
for (const item of TEMPLATES) {
  if (ids.has(item.id)) throw new Error(`Duplicate id: ${item.id}`);
  ids.add(item.id);
  for (const lang of ["en", "bn", "hi"]) {
    if (!item.title[lang] || !item.desc[lang] || !item.body[lang]) {
      throw new Error(`Missing ${lang} content in ${item.id}`);
    }
  }
}

if (TEMPLATES.length < 100) {
  throw new Error(`Expected at least 100 templates, got ${TEMPLATES.length}`);
}

const payload = {
  version: 1,
  count: TEMPLATES.length,
  disclaimer: {
    en: "Draft only. Check the latest rules and forms with the issuing office.",
    bn: "এটি শুধুমাত্র একটি খসড়া। জমা দেওয়ার আগে সংশ্লিষ্ট দপ্তর থেকে সর্বশেষ নিয়ম ও ফর্ম যাচাই করে নিন।",
    hi: "यह केवल एक प्रारूप (ड्राफ्ट) है। जमा करने से पहले संबंधित कार्यालय से नवीनतम नियम व फ़ॉर्म जांच लें।"
  },
  categories: CATEGORIES,
  templates: TEMPLATES
};

fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, JSON.stringify(payload), "utf8");
const kb = (fs.statSync(OUT_FILE).size / 1024).toFixed(1);
console.log(`[letters] Wrote ${TEMPLATES.length} templates across ${CATEGORIES.length} categories (${kb} KB) -> ${OUT_FILE}`);
