// THROWAWAY Phase 0 check data. Not application code.
// These are REPRESENTATIVE phrases constructed from common notice vocabulary.
// They are NOT real notice titles. V1.0 §5.16 step 1 asks for ~50 real titles;
// that run remains to be done with the golden test set.

const DECOMPOSED_YA = "য়"; // য + nukta (canonical decomposition of য় U+09DF)
const DECOMPOSED_RRA = "ড়"; // ড + nukta (canonical decomposition of ড় U+09DC)
const ZWJ = "‍";
const ZWNJ = "‌";

export const phrases = [
  { id: 1, text: "শিক্ষক নিয়োগ বিজ্ঞপ্তি", note: "basic title words" },
  { id: 2, text: "প্রাথমিক শিক্ষক নিয়োগ পরীক্ষা", note: "" },
  { id: 3, text: "পশ্চিমবঙ্গ সরকারি চাকরির বিজ্ঞপ্তি", note: "" },
  { id: 4, text: "ছাত্রছাত্রীদের জন্য বৃত্তি প্রকল্প", note: "compound + inflection" },
  { id: 5, text: "ঐক্যশ্রী বৃত্তি আবেদন", note: "scheme-name vocabulary" },
  { id: 6, text: "কন্যাশ্রী প্রকল্প", note: "" },
  { id: 7, text: "লক্ষ্মীর ভান্ডার আবেদন", note: "complex conjunct ক্ষ্ম" },
  { id: 8, text: "স্বাস্থ্যসাথী কার্ড", note: "" },
  { id: 9, text: "কৃষকবন্ধু প্রকল্পের সহায়তা", note: "inflection -এর" },
  { id: 10, text: "জেলা প্রশাসনের বিজ্ঞপ্তি", note: "" },
  { id: 11, text: "পৌরসভা কর্মী নিয়োগ", note: "" },
  { id: 12, text: "পুলিশ কনস্টেবল পদে নিয়োগ", note: "" },
  { id: 13, text: "আবেদনের শেষ তারিখ বৃদ্ধি", note: "" },
  { id: 14, text: "সংশোধনী বিজ্ঞপ্তি", note: "anusvara ং" },
  { id: 15, text: "মেধা তালিকা প্রকাশ", note: "" },
  { id: 16, text: "ভর্তি প্রক্রিয়া শুরু", note: "reph র্" },
  { id: 17, text: "উচ্চমাধ্যমিক পরীক্ষার সময়সূচি", note: "" },
  { id: 18, text: "মাধ্যমিক পরীক্ষার ফলাফল", note: "" },
  { id: 19, text: "স্নাতকোত্তর ভর্তি বিজ্ঞপ্তি", note: "" },
  { id: 20, text: "সরকারি ছাত্রাবাসে আসন", note: "" },
  { id: 21, text: "বার্ধক্য ভাতা প্রকল্প", note: "" },
  { id: 22, text: "বিধবা ভাতা আবেদন", note: "" },
  { id: 23, text: "প্রতিবন্ধী ভাতা", note: "" },
  { id: 24, text: "তফসিলি জাতি ও উপজাতি বৃত্তি", note: "single-letter word ও" },
  { id: 25, text: "সংখ্যালঘু বৃত্তি প্রকল্প", note: "" },
  { id: 26, text: "গ্রুপ ডি পদে নিয়োগ", note: "" },
  { id: 27, text: "করণিক পদের পরীক্ষা", note: "" },
  { id: 28, text: "স্বাস্থ্য দপ্তরে নার্স নিয়োগ", note: "" },
  { id: 29, text: "অঙ্গনওয়াড়ি কর্মী নিয়োগ", note: "precomposed ড়" },
  { id: 30, text: "পঞ্চায়েত সচিব পদ", note: "" },
  { id: 31, text: "কলকাতা পৌরনিগম বিজ্ঞপ্তি", note: "" },
  { id: 32, text: "শিক্ষকের শূন্য পদ", note: "inflection of শিক্ষক" },
  { id: 33, text: "শিক্ষকদের বদলি", note: "inflection of শিক্ষক" },
  { id: 34, text: "সরকারী চাকরি", note: "spelling variant of সরকারি" },
  { id: 35, text: "স্কলারশিপ আবেদন", note: "" },
  { id: 36, text: "স্কলারশীপ পোর্টাল", note: "spelling variant" },
  { id: 37, text: "কোলকাতা জেলা", note: "spelling variant of কলকাতা" },
  { id: 38, text: "ডব্লিউবিসিএস পরীক্ষা", note: "abbreviation in Bengali script" },
  { id: 39, text: "এসএসসি নিয়োগ", note: "abbreviation in Bengali script" },
  { id: 40, text: "বিদ্যুৎ দপ্তরে নিয়োগ", note: "khanda ta ৎ" },
  { id: 41, text: "উৎসশ্রী পোর্টাল", note: "khanda ta ৎ mid-word" },
  { id: 42, text: "বিজ্ঞপ্তি নং ১২/২০২৬", note: "Bengali digits" },
  { id: 43, text: "আবেদন ফি ৫০০ টাকা", note: "Bengali digits" },
  { id: 44, text: "বয়সসীমা ১৮ থেকে ৩৫ বছর", note: "Bengali digits" },
  { id: 45, text: "যোগ্যতা স্নাতক ডিগ্রি", note: "" },
  { id: 46, text: "ক্ষুদ্র ও মাঝারি শিল্প প্রকল্প", note: "" },
  { id: 47, text: "গ্রামীণ কর্মসংস্থান প্রকল্প", note: "" },
  { id: 48, text: "WBJEE ভর্তি পরীক্ষা", note: "mixed Latin and Bengali" },
  { id: 49, text: `নি${DECOMPOSED_YA}োগ বিজ্ঞপ্তি`, note: "SYNTHETIC: য় written as য + nukta (decomposed)" },
  { id: 50, text: `অঙ্গনওয়া${DECOMPOSED_RRA}ি কর্মী`, note: "SYNTHETIC: ড় written as ড + nukta (decomposed)" },
  { id: 51, text: `র${ZWJ}্যালি প্রতিযোগিতা`, note: "SYNTHETIC: zero-width joiner (ZWJ) inside a word" },
  { id: 52, text: `ব্${ZWNJ}যাংক অ্যাকাউন্ট`, note: "SYNTHETIC: zero-width non-joiner (ZWNJ) inside a word" }
];

// Pairs for trigram similarity (variants, inflections, code-point forms).
export const similarityPairs = [
  ["শিক্ষক", "শিক্ষকের"],
  ["শিক্ষক", "শিক্ষকদের"],
  ["সরকারি", "সরকারী"],
  ["স্কলারশিপ", "স্কলারশীপ"],
  ["কলকাতা", "কোলকাতা"],
  ["নিয়োগ", `নি${DECOMPOSED_YA}োগ`],
  ["প্রকল্প", "প্রকল্পের"],
  ["বিজ্ঞপ্তি", "বিজ্ঞপ্তির"]
];
