/**
 * Fixed phrases built into the app (founder decision FD-10 / MVP-D3, 2 Dec
 * 2026: "Build them into the app"), and the formatting of dates and amounts.
 *
 * Rules followed:
 * - Facts are rendered, never typed: a date, amount, age, fee or link is a
 *   structured value inserted into a phrase through a {placeholder}
 *   (TECHNICAL_ARCHITECTURE.md §14.4 rule 1; MVP spec §7).
 * - Phrases are verified once per language by the founder (D36 / MVP-D7), as
 *   a whole phrase-set version. PHRASES_VERIFIED records that; until a language
 *   is verified, its phrases are a DRAFT written by Claude.
 * - Digits: international digits (0–9) in all three languages (founder
 *   decision, 2 Dec 2026: "International digits everywhere"). Amounts use
 *   Indian grouping (1,00,000).
 * - Dates and amounts are formatted here, not by the device's Intl support,
 *   so every phone shows the same verified month names.
 *
 * Changing any phrase means a new PHRASES_VERSION and a new verification.
 */
import type { Language } from "./languages.ts";

export const PHRASES_VERSION = "phrases-v1";

type PhraseSet = Readonly<Record<Language, string>>;

export const PHRASES = {
  // ------------------------------------------------ labels for the facts ----
  "label.issuing_authority": { en: "Issued by", bn: "জারি করেছে", hi: "जारीकर्ता" },
  "label.reference_number": { en: "Reference number", bn: "স্মারক নম্বর", hi: "संदर्भ संख्या" },
  "label.publication_date": { en: "Date of notice", bn: "বিজ্ঞপ্তির তারিখ", hi: "सूचना की तिथि" },
  "label.application_start_date": { en: "Applications open", bn: "আবেদন শুরু", hi: "आवेदन शुरू" },
  "label.application_end_date": { en: "Last date to apply", bn: "আবেদনের শেষ তারিখ", hi: "आवेदन की अंतिम तिथि" },
  "label.eligibility": { en: "Who can apply", bn: "কারা আবেদন করতে পারবেন", hi: "कौन आवेदन कर सकता है" },
  "label.age_criteria": { en: "Age limit", bn: "বয়সসীমা", hi: "आयु सीमा" },
  "label.qualification": { en: "Qualification required", bn: "প্রয়োজনীয় যোগ্যতা", hi: "आवश्यक योग्यता" },
  "label.fees": { en: "Fees", bn: "ফি", hi: "शुल्क" },
  "label.benefits": { en: "Benefits", bn: "সুবিধা", hi: "लाभ" },
  "label.vacancies": { en: "Vacancies", bn: "শূন্যপদ", hi: "रिक्तियाँ" },
  "label.how_to_apply": { en: "How to apply", bn: "কীভাবে আবেদন করবেন", hi: "आवेदन कैसे करें" },
  "label.later_key_dates": { en: "Other important dates", bn: "অন্যান্য গুরুত্বপূর্ণ তারিখ", hi: "अन्य महत्वपूर्ण तिथियाँ" },
  "label.where_applies": { en: "Where it applies", bn: "কোথায় প্রযোজ্য", hi: "कहाँ लागू" },
  "label.official_notice": { en: "Official notice", bn: "সরকারি বিজ্ঞপ্তি", hi: "आधिकारिक सूचना" },
  "label.apply_link": { en: "Apply on the official website", bn: "সরকারি ওয়েবসাইটে আবেদন করুন", hi: "आधिकारिक वेबसाइट पर आवेदन करें" },

  // ----------------------------------- field statuses and special values ----
  // Architecture §14.7: "not stated" and "not applicable" are shown so they
  // cannot be confused with a field simply left out.
  "status.not_stated": { en: "Not stated in the official notice", bn: "সরকারি বিজ্ঞপ্তিতে উল্লেখ নেই", hi: "आधिकारिक सूचना में उल्लेख नहीं है" },
  "status.not_applicable": { en: "Not applicable", bn: "প্রযোজ্য নয়", hi: "लागू नहीं" },
  "status.ongoing": { en: "No closing date stated; ongoing", bn: "শেষ তারিখ উল্লেখ নেই; চালু আছে", hi: "अंतिम तिथि नहीं बताई गई; जारी है" },
  "value.no_fee": { en: "No fee", bn: "কোনো ফি নেই", hi: "कोई शुल्क नहीं" },
  "value.state_wide": { en: "All of West Bengal", bn: "সমগ্র পশ্চিমবঙ্গ", hi: "पूरा पश्चिम बंगाल" },
  "value.all_india": { en: "All of India", bn: "সারা ভারত", hi: "पूरा भारत" },

  // ------------------------------------------- notice states and warnings ----
  // "Verified" alone is avoided in citizen text (MVP spec §7).
  "state.last_checked": {
    en: "Last checked against the official notice on {date}",
    bn: "{date} তারিখে সরকারি বিজ্ঞপ্তির সঙ্গে শেষবার মিলিয়ে দেখা হয়েছে",
    hi: "{date} को आधिकारिक सूचना से अंतिम बार मिलान किया गया",
  },
  "state.closed": { en: "Closed on {date}", bn: "{date} তারিখে বন্ধ হয়েছে", hi: "{date} को बंद हुआ" },
  "state.withdrawn": {
    en: "Withdrawn by {authority} on {date}",
    bn: "{date} তারিখে {authority} বিজ্ঞপ্তিটি প্রত্যাহার করেছে",
    hi: "{date} को {authority} द्वारा वापस लिया गया",
  },
  "state.under_correction": {
    en: "Under correction: please confirm on the official website",
    bn: "সংশোধন চলছে: অনুগ্রহ করে সরকারি ওয়েবসাইটে মিলিয়ে নিন",
    hi: "सुधार जारी है: कृपया आधिकारिक वेबसाइट पर पुष्टि करें",
  },
  "state.updates_paused": { en: "Updates paused", bn: "আপডেট সাময়িকভাবে বন্ধ", hi: "अपडेट रुके हुए हैं" },
  "warning.confirm_official": {
    en: "Please confirm on the official website before you act",
    bn: "কিছু করার আগে অনুগ্রহ করে সরকারি ওয়েবসাইটে মিলিয়ে নিন",
    hi: "कोई कदम उठाने से पहले कृपया आधिकारिक वेबसाइट पर पुष्टि करें",
  },
  "correction.by_bharat_notice": { en: "Corrected by Bharat Notice", bn: "ভারত নোটিস সংশোধন করেছে", hi: "भारत नोटिस द्वारा सुधारा गया" },
  "correction.changed": {
    en: "{field} changed from {old} to {new}",
    bn: "{field}: {old} থেকে বদলে {new} হয়েছে",
    hi: "{field}: {old} से बदलकर {new} हो गया है",
  },
  // Architecture §14.4 rule 2 / D8: prose shown in another verified language.
  "fallback.other_language": {
    en: "This text is shown in {language}",
    bn: "এই লেখাটি {language} ভাষায় দেখানো হচ্ছে",
    hi: "यह पाठ {language} में दिखाया जा रहा है",
  },
  "about.independence": {
    en: "Bharat Notice is an independent service. It is not a government website or app. Always check the official notice.",
    bn: "ভারত নোটিস একটি স্বাধীন পরিষেবা। এটি কোনো সরকারি ওয়েবসাইট বা অ্যাপ নয়। সবসময় সরকারি বিজ্ঞপ্তি মিলিয়ে দেখুন।",
    hi: "भारत नोटिस एक स्वतंत्र सेवा है। यह कोई सरकारी वेबसाइट या ऐप नहीं है। हमेशा आधिकारिक सूचना देखें।",
  },

  // ---------------------------------------------------- languages ----
  "language.bn": { en: "Bengali", bn: "বাংলা", hi: "बांग्ला" },
  "language.hi": { en: "Hindi", bn: "হিন্দি", hi: "हिंदी" },
  "language.en": { en: "English", bn: "ইংরেজি", hi: "अंग्रेज़ी" },

  // ------------------------------- launch categories (migration 0005) ----
  "category.jobs_recruitment": { en: "Jobs and recruitment", bn: "চাকরি ও নিয়োগ", hi: "नौकरी और भर्ती" },
  "category.schemes_benefits": { en: "Schemes and benefits", bn: "প্রকল্প ও সুবিধা", hi: "योजनाएँ और लाभ" },
  "category.scholarships_education": { en: "Scholarships and education", bn: "বৃত্তি ও শিক্ষা", hi: "छात्रवृत्ति और शिक्षा" },

  // ------------------------------------------ districts (migration 0006) ----
  // Proper names. Bengali writes "24" in words so that no digit is typed.
  // Checked 5 Dec 2026: Bengali against each district's own /bn/ website header;
  // Hindi against Government of India (PIB) Hindi releases.
  "district.alipurduar": { en: "Alipurduar", bn: "আলিপুরদুয়ার", hi: "अलीपुरद्वार" },
  "district.bankura": { en: "Bankura", bn: "বাঁকুড়া", hi: "बांकुड़ा" },
  "district.birbhum": { en: "Birbhum", bn: "বীরভূম", hi: "बीरभूम" },
  "district.cooch_behar": { en: "Cooch Behar", bn: "কোচবিহার", hi: "कूचबिहार" },
  "district.dakshin_dinajpur": { en: "Dakshin Dinajpur", bn: "দক্ষিণ দিনাজপুর", hi: "दक्षिण दिनाजपुर" },
  "district.darjeeling": { en: "Darjeeling", bn: "দার্জিলিং", hi: "दार्जिलिंग" },
  "district.hooghly": { en: "Hooghly", bn: "হুগলি", hi: "हुगली" },
  "district.howrah": { en: "Howrah", bn: "হাওড়া", hi: "हावड़ा" },
  "district.jalpaiguri": { en: "Jalpaiguri", bn: "জলপাইগুড়ি", hi: "जलपाईगुड़ी" },
  "district.jhargram": { en: "Jhargram", bn: "ঝাড়গ্রাম", hi: "झाड़ग्राम" },
  "district.kalimpong": { en: "Kalimpong", bn: "কালিম্পং", hi: "कालिम्पोंग" },
  "district.kolkata": { en: "Kolkata", bn: "কলকাতা", hi: "कोलकाता" },
  "district.malda": { en: "Malda", bn: "মালদা", hi: "मालदा" },
  "district.murshidabad": { en: "Murshidabad", bn: "মুর্শিদাবাদ", hi: "मुर्शिदाबाद" },
  "district.nadia": { en: "Nadia", bn: "নদীয়া", hi: "नादिया" },
  "district.north_twenty_four_parganas": { en: "North 24 Parganas", bn: "উত্তর চব্বিশ পরগনা", hi: "उत्तर 24 परगना" },
  "district.paschim_bardhaman": { en: "Paschim Bardhaman", bn: "পশ্চিম বর্ধমান", hi: "पश्चिम बर्धमान" },
  "district.paschim_medinipur": { en: "Paschim Medinipur", bn: "পশ্চিম মেদিনীপুর", hi: "पश्चिम मेदिनीपुर" },
  "district.purba_bardhaman": { en: "Purba Bardhaman", bn: "পূর্ব বর্ধমান", hi: "पूर्व बर्धमान" },
  "district.purba_medinipur": { en: "Purba Medinipur", bn: "পূর্ব মেদিনীপুর", hi: "पूर्व मेदिनीपुर" },
  "district.purulia": { en: "Purulia", bn: "পুরুলিয়া", hi: "पुरुलिया" },
  "district.south_twenty_four_parganas": { en: "South 24 Parganas", bn: "দক্ষিণ চব্বিশ পরগনা", hi: "दक्षिण 24 परगना" },
  "district.uttar_dinajpur": { en: "Uttar Dinajpur", bn: "উত্তর দিনাজপুর", hi: "उत्तर दिनाजपुर" },
} as const satisfies Record<string, PhraseSet>;

export type PhraseKey = keyof typeof PHRASES;

/**
 * Who verified each language of this phrase-set version, and when. null means
 * the language is still a draft. Set only from the founder's own words.
 */
// Founder, 5 Dec 2026, asked whether the phrases are accepted as verified in
// Bengali, Hindi and English: "Yes, accept both" (docs/FOUNDER_DECISIONS.md).
export const PHRASES_VERIFIED: Readonly<Record<Language, { readonly by: string; readonly on: string } | null>> = {
  bn: { by: "founder", on: "2026-12-05" },
  hi: { by: "founder", on: "2026-12-05" },
  en: { by: "founder", on: "2026-12-05" },
};

export const MONTHS: Readonly<Record<Language, readonly string[]>> = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  bn: ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"],
  hi: ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"],
};

const PLACEHOLDER = /\{([a-z]+)\}/g;

/** The placeholder names used in a phrase text, sorted. */
export function placeholdersOf(text: string): string[] {
  return [...text.matchAll(PLACEHOLDER)].map((m) => m[1] ?? "").sort();
}

/**
 * The phrase in the given language with every {placeholder} filled. Throws if
 * a placeholder has no value or a value is given for a placeholder that does
 * not exist, so a fact can never silently go missing.
 */
export function phrase(key: PhraseKey, language: Language, values: Readonly<Record<string, string>> = {}): string {
  const text: string = PHRASES[key][language];
  const needed = new Set(placeholdersOf(text));
  for (const name of Object.keys(values)) {
    if (!needed.has(name)) throw new Error(`phrase ${key}: no placeholder {${name}}`);
  }
  return text.replace(PLACEHOLDER, (_, name: string) => {
    const value = values[name];
    if (value === undefined) throw new Error(`phrase ${key}: missing value for {${name}}`);
    return value;
  });
}

/** A calendar date 'YYYY-MM-DD' as "31 December 2026" in the given language. */
export function formatDate(isoDate: string, language: Language): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (match === null) throw new Error(`not a date: ${isoDate}`);
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    throw new Error(`not a calendar date: ${isoDate}`);
  }
  return `${day} ${MONTHS[language][month - 1]} ${year}`;
}

/**
 * An amount in rupees as "₹1,00,000" (Indian grouping, international digits;
 * the same in every language). Paise are shown only when present.
 */
export function formatRupees(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) throw new Error(`not an amount: ${amount}`);
  const paise = Math.round(amount * 100);
  if (Math.abs(paise - amount * 100) > 1e-6) throw new Error(`more than two decimal places: ${amount}`);
  const whole = Math.floor(paise / 100).toString();
  const fraction = paise % 100;
  const lastThree = whole.slice(-3);
  const rest = whole.slice(0, -3);
  const grouped = rest === "" ? lastThree : `${rest.replace(/\B(?=(\d{2})+$)/g, ",")},${lastThree}`;
  return fraction === 0 ? `₹${grouped}` : `₹${grouped}.${fraction.toString().padStart(2, "0")}`;
}
