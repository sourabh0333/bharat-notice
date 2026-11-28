// THROWAWAY Phase 0 check (V1.0 §5.16 step 1). Not application code. Do not reuse.
// Runs PostgreSQL text search (via PGlite, PostgreSQL compiled to WebAssembly)
// and SQLite FTS5 (via Node's built-in node:sqlite) over representative Bengali phrases.
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { DatabaseSync } from "node:sqlite";
import { writeFileSync } from "node:fs";
import { phrases, similarityPairs } from "./phrases.mjs";

const BENGALI = /[ঀ-৿]/;
const isBengaliWord = (w) => BENGALI.test(w) && !/[০-৯]/.test(w); // exclude digit-only tokens
const words = (t) => t.split(/\s+/).filter(Boolean);
const cp = (s) => [...s].map((c) => "U+" + c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")).join(" ");

const out = { environment: {}, postgres: { perPhrase: [], similarity: [], normalisation: [] }, sqlite: {} };

// ---------- PostgreSQL (PGlite) ----------
const pg = await PGlite.create({ extensions: { pg_trgm } });
await pg.exec("create extension if not exists pg_trgm");
const env = (await pg.query(
  "select version() v, current_setting('server_encoding') enc, d.datctype ctype, d.datcollate coll, d.datlocprovider prov from pg_database d where d.datname = current_database()"
)).rows[0];
out.environment.postgres = env;

let pgIntactPhrases = 0, pgPhrasesWithBengali = 0, pgTrgmPhrases = 0;
for (const p of phrases) {
  const lex = (await pg.query("select array(select lexeme from unnest(to_tsvector('simple', $1)) order by lexeme) l", [p.text])).rows[0].l;
  const dbg = (await pg.query("select alias, token from ts_debug('simple', $1)", [p.text])).rows;
  const trg = (await pg.query("select show_trgm($1) t", [p.text])).rows[0].t;
  const bnWords = words(p.text).filter(isBengaliWord);
  const missing = bnWords.filter((w) => !lex.includes(w.toLowerCase()));
  // pg_trgm shows trigrams containing non-ASCII characters as hashed codes ("0x..."), so count those,
  // and check that every Bengali word on its own produces at least one trigram.
  const bnTrigrams = trg.filter((t) => /^0x[0-9a-f]+$/i.test(t));
  const wordsWithoutTrigrams = [];
  for (const w of words(p.text).filter(isBengaliWord)) {
    const wt = (await pg.query("select cardinality(show_trgm($1)) n", [w])).rows[0].n;
    if (!wt) wordsWithoutTrigrams.push(w);
  }
  const droppedBengali = dbg.filter((d) => d.alias === "blank" && BENGALI.test(d.token)).map((d) => d.token);
  if (bnWords.length) pgPhrasesWithBengali++;
  if (bnWords.length && missing.length === 0) pgIntactPhrases++;
  if (bnTrigrams.length > 0 && wordsWithoutTrigrams.length === 0) pgTrgmPhrases++;
  out.postgres.perPhrase.push({
    id: p.id, text: p.text, note: p.note, lexemes: lex,
    tokenTypes: dbg.map((d) => `${d.alias}:${d.token}`),
    bengaliWords: bnWords, wordsNotKeptIntact: missing,
    bengaliCharsTreatedAsBlank: droppedBengali,
    trigramCount: trg.length, bengaliTrigramCount: bnTrigrams.length, bengaliWordsWithoutTrigrams: wordsWithoutTrigrams, sampleTrigrams: trg.slice(0, 6)
  });
}
out.postgres.summary = { phrases: phrases.length, phrasesWithBengaliWords: pgPhrasesWithBengali, phrasesAllBengaliWordsIntact: pgIntactPhrases, phrasesWithBengaliTrigrams: pgTrgmPhrases };

for (const [a, b] of similarityPairs) {
  const r = (await pg.query("select similarity($1,$2) s, word_similarity($1,$2) ws, to_tsvector('simple',$1) = to_tsvector('simple',$2) same_lexeme", [a, b])).rows[0];
  out.postgres.similarity.push({ a, b, similarity: Number(r.s.toFixed(3)), wordSimilarity: Number(r.ws.toFixed(3)), sameFullTextLexeme: r.same_lexeme });
}
// Explicit code points: precomposed U+09DF (য়) / U+09DC (ড়) versus their decomposed sequences.
for (const [a, b] of [["নিয়োগ", "নিয়োগ"], ["অঙ্গনওয়াড়ি", "অঙ্গনওয়াড়ি"]]) {
  const r = (await pg.query("select $1 = $2 raw_equal, to_tsvector('simple',$1) = to_tsvector('simple',$2) same_lexeme, normalize($1, NFC) = normalize($2, NFC) nfc_equal, normalize($1, NFC) n, similarity($1,$2) s", [a, b])).rows[0];
  out.postgres.normalisation.push({ a: `${a} (${cp(a)})`, b: `${b} (${cp(b)})`, rawEqual: r.raw_equal, sameLexemeWithoutNormalisation: r.same_lexeme, nfcEqual: r.nfc_equal, nfcForm: cp(r.n), trigramSimilarityWithoutNormalisation: Number(r.s.toFixed(3)) });
}
await pg.close();

// ---------- SQLite FTS5 (node:sqlite) ----------
const db = new DatabaseSync(":memory:");
out.environment.sqlite = db.prepare("select sqlite_version() v").get().v;
const configs = {
  unicode61_default: "unicode61",
  unicode61_with_marks: "unicode61 categories 'L* N* Co M*'",
  unicode61_with_marks_and_cf: "unicode61 categories 'L* N* Co M* Cf'",
  trigram: "trigram"
};
for (const [name, tok] of Object.entries(configs)) {
  db.exec(`create virtual table t_${name} using fts5(x, tokenize="${tok}")`);
  db.exec(`create virtual table v_${name} using fts5vocab(t_${name}, 'instance')`);
  const ins = db.prepare(`insert into t_${name}(rowid, x) values (?, ?)`);
  for (const p of phrases) ins.run(p.id, p.text);
  let intact = 0, withBn = 0;
  const per = [];
  for (const p of phrases) {
    const terms = db.prepare(`select term from v_${name} where doc = ? order by offset`).all(p.id).map((r) => r.term);
    const bnWords = words(p.text).filter(isBengaliWord);
    const missing = name === "trigram" ? [] : bnWords.filter((w) => !terms.includes(w.toLowerCase()));
    if (bnWords.length) withBn++;
    if (bnWords.length && missing.length === 0) intact++;
    per.push({ id: p.id, terms: name === "trigram" ? terms.length + " trigrams" : terms, wordsNotKeptIntact: missing });
  }
  // Prefix-query smoke test: does the inflected form match a prefix query for the stem?
  let prefix = null;
  if (name !== "trigram") {
    try {
      prefix = db.prepare(`select rowid from t_${name} where t_${name} match ? order by rowid`).all('"শিক্ষক"*').map((r) => r.rowid);
    } catch (e) { prefix = "error: " + e.message; }
  } else {
    prefix = db.prepare(`select rowid from t_${name} where x like ? order by rowid`).all("%শিক্ষক%").map((r) => r.rowid);
  }
  out.sqlite[name] = { tokenizer: tok, phrasesWithBengaliWords: withBn, phrasesAllBengaliWordsIntact: name === "trigram" ? "n/a (trigram tokenizer)" : intact, prefixMatchRowsFor_শিক্ষক: prefix, perPhrase: per };
}

writeFileSync(new URL("./results.json", import.meta.url), JSON.stringify(out, null, 2), "utf8");

// ---------- Console summary ----------
console.log("PostgreSQL:", env.v.split(",")[0], "| encoding", env.enc, "| lc_ctype", env.ctype, "| lc_collate", env.coll);
console.log("PG summary:", JSON.stringify(out.postgres.summary));
for (const r of out.postgres.perPhrase) {
  if (r.wordsNotKeptIntact.length || r.bengaliCharsTreatedAsBlank.length || r.bengaliTrigramCount === 0 || r.bengaliWordsWithoutTrigrams.length)
    console.log(`  PG issue #${r.id} [${r.note}] missing=${JSON.stringify(r.wordsNotKeptIntact)} blank=${JSON.stringify(r.bengaliCharsTreatedAsBlank)} bnTrigrams=${r.bengaliTrigramCount} wordsWithoutTrigrams=${JSON.stringify(r.bengaliWordsWithoutTrigrams)}`);
}
console.log("PG similarity:", JSON.stringify(out.postgres.similarity));
console.log("PG normalisation:", JSON.stringify(out.postgres.normalisation));
console.log("SQLite:", out.environment.sqlite);
for (const [name, r] of Object.entries(out.sqlite)) {
  console.log(`SQLite ${name}: intact=${r.phrasesAllBengaliWordsIntact}/${r.phrasesWithBengaliWords} prefix(শিক্ষক*)=${JSON.stringify(r.prefixMatchRowsFor_শিক্ষক)}`);
  if (name !== "trigram") for (const p of r.perPhrase.filter((x) => x.wordsNotKeptIntact.length).slice(0, 8))
    console.log(`  ${name} issue #${p.id} missing=${JSON.stringify(p.wordsNotKeptIntact)} terms=${JSON.stringify(p.terms)}`);
}
