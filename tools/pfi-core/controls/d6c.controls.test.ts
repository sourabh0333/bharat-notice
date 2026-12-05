// D6-C1 checks: integrity of the D6-C fixtures and their scenario conditions.
//
// Scope (D6-C1 authorisation): fixture integrity and scenario-condition checks
// only. Nothing here imports the inspector (src/), node:sqlite or the test
// builders, and no fixture is compared with the inspector; that is D6-C2.
//
// Checked:
//   - the existing D6-A fixtures and D6-B oracle are unchanged;
//   - the D6-C manifest was written by the current generate-d6c.ts, under the
//     authorised Node and SQLite versions, and records the existing files as
//     unchanged;
//   - the 11 fixtures exist with the recorded lengths and hashes, carry the
//     SQLite signature, page size and WAL header their manifest entry states,
//     and every recorded scenario condition passed;
//   - each scenario's key properties, read from SQLite's recorded answers
//     (sqliteEvidence), never from generatorFacts.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const CONTROLS_DIR = dirname(fileURLToPath(import.meta.url));
const D6C_DIR = join(CONTROLS_DIR, "fixtures-d6c");
const D6A_DIR = join(CONTROLS_DIR, "fixtures");
const D6B_ORACLE = join(CONTROLS_DIR, "oracles", "oracle-btree.json");
const GENERATOR = join(CONTROLS_DIR, "generate-d6c.ts");
/** SHA-256 of the accepted D6-B oracle output. */
const D6B_ORACLE_SHA256 = "dcf80354e2c57eaf3107982ff0a6e3b5bf4516c542b2eb98aeb2af8bb72acca3";

const EXPECTED_FIXTURES = [
  "d6c-overflow-1024-wal",
  "d6c-overflow-4096-nowal",
  "d6c-overflow-512-freelist-nowal",
  "d6c-overflow-65536-nowal",
  "d6c-overflow-wal-uncommitted",
  "d6c-rowid-extremes-wal",
  "d6c-deep-tree-512-nowal",
  "d6c-deep-tree-1024-wal",
  "d6c-without-rowid-nowal",
  "d6c-schema-interior-wal",
  "d6c-schema-interior-nowal",
];

/** The 28 rowids F6 must hold, in signed order, written out independently of the generator. */
const EXTREME_ROWIDS_TEXT = [
  "-9223372036854775808", "-9223372036854775807", "-72057594037927936", "-2147483648", "-129", "-128", "-2", "-1",
  "0", "1", "127", "128", "16383", "16384", "2097151", "2097152", "268435455", "268435456", "34359738367",
  "34359738368", "4398046511103", "4398046511104", "562949953421311", "562949953421312", "9007199254740993",
  "72057594037927935", "72057594037927936", "9223372036854775807",
];

const SQLITE_MAGIC = [0x53, 0x51, 0x4c, 0x69, 0x74, 0x65, 0x20, 0x66, 0x6f, 0x72, 0x6d, 0x61, 0x74, 0x20, 0x33, 0x00];

type Json = string | number | boolean | null | readonly Json[] | { readonly [key: string]: Json };

interface FileRecord {
  readonly file: string;
  readonly bytes: number;
  readonly sha256: string;
}

interface Fixture {
  readonly name: string;
  readonly provenance: string;
  readonly pageSize: number;
  readonly journalMode: "wal" | "delete";
  readonly files: { readonly main: FileRecord; readonly wal: FileRecord | null };
  readonly sqliteEvidence: { readonly [key: string]: Json };
  readonly conditions: readonly { readonly id: string; readonly passed: boolean; readonly evidence: Json }[];
  readonly generatorFacts: { readonly note: string };
}

interface Manifest {
  readonly generator: { readonly file: string; readonly sha256: string };
  readonly environment: { readonly node: string; readonly sqliteFromSql: string };
  readonly existingEvidence: {
    readonly before: Readonly<Record<string, string>>;
    readonly after: Readonly<Record<string, string>>;
    readonly unchanged: boolean;
  };
  readonly fixtures: readonly Fixture[];
}

function sha256(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

const manifest = JSON.parse(readFileSync(join(D6C_DIR, "manifest.json"), "utf8")) as Manifest;
const manifestSha256 = sha256(readFileSync(join(D6C_DIR, "manifest.json")));

function fixture(name: string): Fixture {
  const found = manifest.fixtures.find((f) => f.name === name);
  if (found === undefined) throw new Error(`no fixture ${name}`);
  return found;
}

function evidence(f: Fixture, ...path: string[]): Json {
  let value: Json = f.sqliteEvidence;
  for (const key of path) {
    if (value === null || typeof value !== "object" || Array.isArray(value)) throw new Error(`${f.name}: no ${path.join(".")}`);
    value = (value as { readonly [key: string]: Json })[key] ?? null;
  }
  return value;
}

function u16(data: Uint8Array, offset: number): number {
  return ((data[offset] ?? 0) << 8) | (data[offset + 1] ?? 0);
}

function u32(data: Uint8Array, offset: number): number {
  return (((data[offset] ?? 0) << 24) >>> 0) + ((data[offset + 1] ?? 0) << 16) + ((data[offset + 2] ?? 0) << 8) + (data[offset + 3] ?? 0);
}

const summary: string[] = [];

describe("existing D6-A and D6-B evidence is unchanged", () => {
  test("the D6-B oracle has its accepted hash and refers to the unchanged D6-A manifest", () => {
    const oracleBytes = readFileSync(D6B_ORACLE);
    assert.equal(sha256(oracleBytes), D6B_ORACLE_SHA256);
    const oracle = JSON.parse(readFileSync(D6B_ORACLE, "utf8")) as { readonly fixturesManifest: { readonly sha256: string } };
    assert.equal(oracle.fixturesManifest.sha256, sha256(readFileSync(join(D6A_DIR, "manifest.json"))));
  });

  test("every D6-A fixture matches the D6-A manifest", () => {
    const d6a = JSON.parse(readFileSync(join(D6A_DIR, "manifest.json"), "utf8")) as {
      readonly controls: readonly { readonly files: Readonly<Record<string, FileRecord | null>> }[];
    };
    let count = 0;
    for (const control of d6a.controls) {
      for (const record of Object.values(control.files)) {
        if (record === null) continue;
        const data = readFileSync(join(D6A_DIR, record.file));
        assert.equal(data.length, record.bytes, record.file);
        assert.equal(sha256(data), record.sha256, record.file);
        count += 1;
      }
    }
    summary.push(`D6-A: ${String(count)} fixture files unchanged; D6-B oracle unchanged`);
  });

  test("the hashes the generator recorded before and after its run equal the files now", () => {
    assert.equal(manifest.existingEvidence.unchanged, true);
    assert.deepEqual(manifest.existingEvidence.after, manifest.existingEvidence.before);
    for (const [path, hash] of Object.entries(manifest.existingEvidence.before)) {
      assert.equal(sha256(readFileSync(join(CONTROLS_DIR, path.replace(/^controls\//, "")))), hash, path);
    }
  });
});

describe("D6-C manifest", () => {
  test("written by the current generator under the authorised Node and SQLite versions", () => {
    assert.equal(manifest.generator.file, "controls/generate-d6c.ts");
    assert.equal(manifest.generator.sha256, sha256(readFileSync(GENERATOR)));
    assert.equal(manifest.environment.node, "v22.23.5");
    assert.equal(manifest.environment.sqliteFromSql, "3.54.1");
    summary.push(`manifest SHA-256 ${manifestSha256}; generator SHA-256 ${manifest.generator.sha256}`);
  });

  test("lists exactly the 11 planned fixtures", () => {
    assert.deepEqual(
      manifest.fixtures.map((f) => f.name),
      EXPECTED_FIXTURES,
    );
  });
});

for (const name of EXPECTED_FIXTURES) {
  describe(`fixture integrity: ${name}`, () => {
    const f = fixture(name);

    test("files match the manifest; SQLite signature, page size and WAL header agree with the entry", () => {
      assert.equal(f.provenance, "sqlite-generated");
      const main = new Uint8Array(readFileSync(join(D6C_DIR, f.files.main.file)));
      assert.equal(main.length, f.files.main.bytes);
      assert.equal(sha256(main), f.files.main.sha256);
      assert.deepEqual([...main.subarray(0, 16)], SQLITE_MAGIC);
      const field = u16(main, 16);
      assert.equal(field === 1 ? 65536 : field, f.pageSize);
      assert.equal(main.length % f.pageSize, 0);
      if (f.journalMode === "wal") {
        assert.equal(f.files.wal !== null, true);
        if (f.files.wal === null) return;
        const wal = new Uint8Array(readFileSync(join(D6C_DIR, f.files.wal.file)));
        assert.equal(wal.length, f.files.wal.bytes);
        assert.equal(sha256(wal), f.files.wal.sha256);
        assert.equal([0x377f0682, 0x377f0683].includes(u32(wal, 0)), true);
        assert.equal(u32(wal, 8), f.pageSize);
        assert.equal(wal.length > 32, true);
      } else {
        assert.equal(f.files.wal, null);
      }
      summary.push(
        `${name}: main ${String(f.files.main.bytes)} bytes ${f.files.main.sha256}` +
          (f.files.wal === null ? "; no WAL" : `; WAL ${String(f.files.wal.bytes)} bytes ${f.files.wal.sha256}`),
      );
    });

    test("every recorded scenario condition passed; SQLite's answers and generator facts are kept apart", () => {
      assert.equal(f.conditions.length > 0, true);
      for (const condition of f.conditions) assert.equal(condition.passed, true, condition.id);
      assert.equal(evidence(f, "pageSize"), f.pageSize);
      assert.equal(evidence(f, "journalMode"), f.journalMode);
      assert.deepEqual(evidence(f, "integrityCheck"), ["ok"]);
      assert.equal(f.generatorFacts.note.includes("NOT SQLite answers"), true);
    });
  });
}

describe("scenario properties (from SQLite's recorded answers)", () => {
  test("overflow fixtures: dbstat lists overflow pages", () => {
    for (const name of EXPECTED_FIXTURES.filter((n) => n.includes("overflow"))) {
      const pages = evidence(fixture(name), "tables", "control_rows", "overflowPages");
      assert.equal(typeof pages === "number" && pages > 0, true, name);
      summary.push(`${name}: ${String(pages)} overflow pages`);
    }
  });

  test("the 512-byte overflow fixture has free pages", () => {
    const free = evidence(fixture("d6c-overflow-512-freelist-nowal"), "freelistCount");
    assert.equal(typeof free === "number" && free > 0, true);
    summary.push(`d6c-overflow-512-freelist-nowal: freelist_count ${String(free)}`);
  });

  test("the uncommitted fixture spilled frames beyond the last commit and holds only the committed rows", () => {
    const f = fixture("d6c-overflow-wal-uncommitted");
    const captured = evidence(f, "walBytesAtCapture");
    const committed = evidence(f, "walBytesAfterLastCommit");
    assert.equal(typeof captured === "number" && typeof committed === "number" && captured > committed, true);
    assert.equal(evidence(f, "tables", "control_rows", "rowCount"), 5);
  });

  test("the 65,536-byte fixture has no WAL", () => {
    const f = fixture("d6c-overflow-65536-nowal");
    assert.equal(f.pageSize, 65536);
    assert.equal(f.files.wal, null);
  });

  test("the rowid-extremes fixture holds exactly the 28 extreme rowids, in signed order", () => {
    assert.deepEqual(evidence(fixture("d6c-rowid-extremes-wal"), "rowids"), EXTREME_ROWIDS_TEXT);
  });

  test("deep-tree fixtures: depth 3 or more, rowids from -2^63 to 2^63-1", () => {
    for (const name of ["d6c-deep-tree-512-nowal", "d6c-deep-tree-1024-wal"]) {
      const f = fixture(name);
      const depth = evidence(f, "tables", "control_rows", "depth");
      assert.equal(typeof depth === "number" && depth >= 3, true, name);
      assert.equal(evidence(f, "tables", "control_rows", "minRowid"), "-9223372036854775808");
      assert.equal(evidence(f, "tables", "control_rows", "maxRowid"), "9223372036854775807");
      summary.push(`${name}: depth ${String(depth)}, ${String(evidence(f, "tables", "control_rows", "rowCount"))} rows`);
    }
  });

  test("WITHOUT ROWID fixture: wr flags, a leaf root and an interior root, and an index", () => {
    const f = fixture("d6c-without-rowid-nowal");
    assert.equal(evidence(f, "tables", "wr_small", "rootPageType"), "leaf");
    assert.equal(evidence(f, "tables", "wr_large", "rootPageType"), "internal");
    const list = evidence(f, "tableList");
    assert.equal(Array.isArray(list), true);
    const wr = (table: string): Json =>
      (list as readonly { readonly name: string; readonly wr: number }[]).find((t) => t.name === table)?.wr ?? null;
    assert.deepEqual([wr("control_rows"), wr("wr_small"), wr("wr_large")], [0, 1, 1]);
    const indexRoot = evidence(f, "indexRootPage");
    assert.equal(typeof indexRoot === "number" && indexRoot >= 2, true);
  });

  test("schema fixtures: page 1 is interior, sqlite_schema has overflow pages, control_rows has 4 columns", () => {
    for (const name of ["d6c-schema-interior-wal", "d6c-schema-interior-nowal"]) {
      const f = fixture(name);
      assert.equal(evidence(f, "schema", "rootPageType"), "internal", name);
      const overflow = evidence(f, "schema", "overflowPages");
      assert.equal(typeof overflow === "number" && overflow > 0, true, name);
      assert.equal(evidence(f, "schema", "rowCount"), 104, name);
      assert.equal(evidence(f, "controlRowsColumns"), 4, name);
      summary.push(`${name}: page 1 interior, ${String(overflow)} sqlite_schema overflow pages, ${String(evidence(f, "schema", "rowCount"))} schema rows`);
    }
  });
});

describe("D6-C1 summary", () => {
  test("summary", () => {
    for (const line of summary) console.log(`  ${line}`);
  });
});
