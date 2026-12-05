// Page source: database size N and page images.
// Sources: P-FI Revision 6 sections 1.5.1-1.5.5, 1.6a and 1.6b, the section
// 1.5 worked example and the Part 2 Tier 1 rows ("Repeated page versions",
// "Checkpoint", "Page 1 from WAL", "No WAL, size too large", "No WAL, invalid
// in-header size"), with the founder decisions of 2026-11-28 (page-count
// maximum on every path; empty vs absent WAL; D5; page number 0).
// Synthetic in-memory bytes only (test/main-file-builder.ts, test/wal-builder.ts).
import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
  createPageSource,
  selectDatabaseSize,
  type PageImage,
  type PageSource,
} from "../src/page-source.ts";
import { parseDatabaseHeader } from "../src/db-header.ts";
import { parseWal, type WalWithHeader } from "../src/wal.ts";
import { buildMainFile, buildPage1 } from "./main-file-builder.ts";
import { DEFAULT_SALT1, DEFAULT_SALT2, buildWal, frameOffset, type FrameSpec } from "./wal-builder.ts";
import { concat, expectReason, expectValue } from "./helpers.ts";

const S = 512;

function build(main: Uint8Array, wal: Uint8Array | null): PageSource {
  return expectValue(createPageSource(main, wal));
}

function read(source: PageSource, page: number): PageImage {
  return expectValue(source.readPage(page));
}

function frameData(wal: Uint8Array, index: number): Uint8Array {
  const start = frameOffset(index, S) + 24;
  return wal.subarray(start, start + S);
}

function mainPage(main: Uint8Array, page: number): Uint8Array {
  return main.subarray((page - 1) * S, page * S);
}

function walWithFrames(frames: readonly FrameSpec[]): Uint8Array {
  return buildWal({ pageSize: S, frames });
}

/** Revision 6 section 1.5 worked example. */
const WORKED_FRAMES: readonly FrameSpec[] = [
  { pageNumber: 8, commitSize: 0 },
  { pageNumber: 3, commitSize: 10 },
  { pageNumber: 8, commitSize: 10 },
  { pageNumber: 8, commitSize: 0 },
  { pageNumber: 5, commitSize: 0 },
  { pageNumber: 8, commitSize: 0, salt1: DEFAULT_SALT1 ^ 0x01, salt2: DEFAULT_SALT2 ^ 0x01 },
];

function withHeader(wal: Uint8Array, pageSize = S): WalWithHeader {
  const parsed = expectValue(parseWal(wal, pageSize));
  if (parsed.kind !== "with-header") throw new Error("expected a WAL with a header");
  return parsed;
}

describe("database size N for every WAL state (section 1.5.2)", () => {
  test("absent WAL: the in-header size", () => {
    const source = build(buildMainFile({ pages: 10 }), null);
    assert.equal(source.wal.kind, "absent");
    assert.equal(source.commitBoundary, 0);
    assert.deepEqual(source.databaseSize, { pageCount: 10, source: "in-header" });
  });

  test("absent WAL with an unusable in-header size: the file length", () => {
    const source = build(buildMainFile({ pages: 6, inHeaderDatabaseSize: 0 }), null);
    assert.deepEqual(source.databaseSize, { pageCount: 6, source: "file-length" });
  });

  test("zero-byte WAL: C = 0 and the in-header size", () => {
    const source = build(buildMainFile({ pages: 10 }), new Uint8Array(0));
    assert.equal(source.wal.kind, "empty");
    assert.equal(source.commitBoundary, 0);
    assert.deepEqual(source.databaseSize, { pageCount: 10, source: "in-header" });
  });

  test("WAL with frames but no commit: C = 0, the in-header size, nothing selected", () => {
    const source = build(
      buildMainFile({ pages: 10 }),
      walWithFrames([{ pageNumber: 2 }, { pageNumber: 3 }]),
    );
    assert.equal(source.wal.kind, "with-header");
    assert.equal(source.commitBoundary, 0);
    assert.deepEqual(source.databaseSize, { pageCount: 10, source: "in-header" });
    assert.equal(source.selection.length, 0);
    assert.equal(read(source, 2).origin.kind, "main-file");
  });

  test("C > 0: N is frame C's commit size, not the in-header size", () => {
    const source = build(
      buildMainFile({ pages: 10, inHeaderDatabaseSize: 3 }),
      walWithFrames([{ pageNumber: 2, commitSize: 10 }]),
    );
    assert.deepEqual(source.databaseSize, { pageCount: 10, source: "wal-commit" });
    assert.equal(read(source, 8).origin.kind, "main-file");
  });

  test("C > 0: the file-length multiple rule does not apply", () => {
    const main = buildMainFile({ pages: 10, inHeaderDatabaseSize: 0, extraBytes: 7 });
    assert.equal(
      build(main, walWithFrames([{ pageNumber: 2, commitSize: 10 }])).databaseSize.pageCount,
      10,
    );
    assert.equal(expectReason(createPageSource(main, null)), "file_length_not_page_multiple");
  });

  test("maximum page count: a commit size of 4,294,967,294 is accepted, 4,294,967,295 is refused", () => {
    const main = buildMainFile({ pages: 10 });
    const atLimit = build(main, walWithFrames([{ pageNumber: 2, commitSize: 4294967294 }]));
    assert.deepEqual(atLimit.databaseSize, { pageCount: 4294967294, source: "wal-commit" });
    assert.equal(
      expectReason(createPageSource(main, walWithFrames([{ pageNumber: 2, commitSize: 4294967295 }]))),
      "page_count_exceeds_maximum",
    );
  });

  test("selectDatabaseSize refuses a WAL state from a different page size", () => {
    const header = expectValue(parseDatabaseHeader(buildMainFile()));
    const otherWal = withHeader(buildWal({ pageSize: 1024, frames: [{ pageNumber: 2, commitSize: 2 }] }), 1024);
    assert.equal(expectReason(selectDatabaseSize(header, 10 * S, otherWal)), "invalid_argument");
  });

  test("selectDatabaseSize refuses an inconsistent commit boundary or main file length", () => {
    const header = expectValue(parseDatabaseHeader(buildMainFile()));
    const wal = withHeader(walWithFrames([{ pageNumber: 2, commitSize: 10 }]));
    assert.equal(
      expectReason(selectDatabaseSize(header, 10 * S, { ...wal, commitBoundary: 5 })),
      "invalid_argument",
    );
    assert.equal(expectReason(selectDatabaseSize(header, 50, wal)), "invalid_argument");
  });
});

describe("Revision 6 worked example (section 1.5)", () => {
  const main = buildMainFile({ pages: 10 });
  const wal = walWithFrames(WORKED_FRAMES);

  test("C = 3, N = 10, sel(8) = 3 and sel(3) = 2", () => {
    const source = build(main, wal);
    assert.equal(source.commitBoundary, 3);
    assert.deepEqual(source.databaseSize, { pageCount: 10, source: "wal-commit" });
    assert.deepEqual([...source.selection].sort((a, b) => a[0] - b[0]), [
      [3, 2],
      [8, 3],
    ]);
  });

  test("page 8 is frame 3's data, not frame 1 or frame 4", () => {
    const image = read(build(main, wal), 8);
    assert.deepEqual(image.origin, {
      kind: "wal-frame",
      frameIndex: 3,
      dataOffset: frameOffset(3, S) + 24,
    });
    assert.deepEqual(image.bytes(), frameData(wal, 3));
  });

  test("page 3 is frame 2's data", () => {
    const image = read(build(main, wal), 3);
    assert.equal(image.origin.kind === "wal-frame" ? image.origin.frameIndex : 0, 2);
    assert.deepEqual(image.bytes(), frameData(wal, 2));
  });

  test("page 5 comes from the main file (frame 5 is after C)", () => {
    const image = read(build(main, wal), 5);
    assert.deepEqual(image.origin, { kind: "main-file", offset: 4 * S });
    assert.deepEqual(image.bytes(), mainPage(main, 5));
  });

  test("page 1 comes from the main file; page 11 is above N", () => {
    const source = build(main, wal);
    assert.deepEqual(read(source, 1).origin, { kind: "main-file", offset: 0 });
    assert.equal(expectReason(source.readPage(11)), "page_beyond_database_size");
  });
});

describe("repeated versions, uncommitted frames and frames beyond V", () => {
  test("repeated page versions: transaction 2's frame is selected (Part 2)", () => {
    const wal = walWithFrames([
      { pageNumber: 8, commitSize: 10 },
      { pageNumber: 8, commitSize: 10 },
      { pageNumber: 8, commitSize: 0 },
    ]);
    const image = read(build(buildMainFile({ pages: 10 }), wal), 8);
    assert.equal(image.origin.kind === "wal-frame" ? image.origin.frameIndex : 0, 2);
    assert.deepEqual(image.bytes(), frameData(wal, 2));
  });

  test("frames after C are never selected", () => {
    const main = buildMainFile({ pages: 10 });
    const source = build(
      main,
      walWithFrames([{ pageNumber: 2, commitSize: 10 }, { pageNumber: 4 }, { pageNumber: 6 }]),
    );
    assert.deepEqual([...source.selection], [[2, 1]]);
    assert.deepEqual(read(source, 4).bytes(), mainPage(main, 4));
    assert.deepEqual(read(source, 6).bytes(), mainPage(main, 6));
  });

  test("a commit frame after V (salt mismatch) is never selected", () => {
    const main = buildMainFile({ pages: 10 });
    const source = build(
      main,
      walWithFrames([
        { pageNumber: 2, commitSize: 10 },
        { pageNumber: 4, commitSize: 10, salt1: DEFAULT_SALT1 + 1 },
      ]),
    );
    assert.equal(source.commitBoundary, 1);
    assert.equal(read(source, 4).origin.kind, "main-file");
  });
});

describe("D5 checksum failure and page-number-0 boundaries", () => {
  test("a checksum failure on frame 3 moves C to 2, so sel(8) = 1", () => {
    const wal = Uint8Array.from(walWithFrames(WORKED_FRAMES));
    wal[frameOffset(3, S) + 24 + 100] = (wal[frameOffset(3, S) + 24 + 100] ?? 0) ^ 0x01;
    const source = build(buildMainFile({ pages: 10 }), wal);
    assert.equal(source.commitBoundary, 2);
    assert.deepEqual(source.databaseSize, { pageCount: 10, source: "wal-commit" });
    const image = read(source, 8);
    assert.equal(image.origin.kind === "wal-frame" ? image.origin.frameIndex : 0, 1);
    assert.deepEqual(image.bytes(), frameData(wal, 1));
  });

  test("a page-0 frame ends the prefix: later commits and frames are not selected", () => {
    const wal = walWithFrames([
      { pageNumber: 8 },
      { pageNumber: 3, commitSize: 10 },
      { pageNumber: 0, commitSize: 10 },
      { pageNumber: 8, commitSize: 10 },
    ]);
    const source = build(buildMainFile({ pages: 10 }), wal);
    assert.equal(source.commitBoundary, 2);
    const image = read(source, 8);
    assert.equal(image.origin.kind === "wal-frame" ? image.origin.frameIndex : 0, 1);
  });
});

describe("database shrink and pages above N (section 1.5.5)", () => {
  test("a frame in 1..C for a page above N is never selected", () => {
    const main = buildMainFile({ pages: 12 });
    const source = build(
      main,
      walWithFrames([
        { pageNumber: 12, commitSize: 12 },
        { pageNumber: 4, commitSize: 10 },
      ]),
    );
    assert.equal(source.databaseSize.pageCount, 10);
    assert.deepEqual([...source.selection], [[4, 2]]);
    assert.equal(expectReason(source.readPage(12)), "page_beyond_database_size");
    assert.deepEqual(read(source, 10).bytes(), mainPage(main, 10));
  });
});

describe("pages that can't be obtained (section 1.5.4)", () => {
  test("no WAL, N above the main file: pages past the file are Not established (Part 2)", () => {
    const main = buildMainFile({ pages: 4, inHeaderDatabaseSize: 10 });
    const source = build(main, null);
    assert.equal(source.databaseSize.pageCount, 10);
    assert.deepEqual(read(source, 4).bytes(), mainPage(main, 4));
    assert.equal(expectReason(source.readPage(5)), "page_not_obtainable");
    assert.equal(expectReason(source.readPage(10)), "page_not_obtainable");
    assert.equal(expectReason(source.readPage(11)), "page_beyond_database_size");
  });

  test("a partial last page in the main file cannot be obtained", () => {
    const source = build(buildMainFile({ pages: 4, inHeaderDatabaseSize: 10, extraBytes: 100 }), null);
    assert.equal(expectReason(source.readPage(5)), "page_not_obtainable");
  });

  test("C > 0 with N above the main file: WAL pages are available, others are not", () => {
    const wal = walWithFrames([{ pageNumber: 15, commitSize: 20 }]);
    const source = build(buildMainFile({ pages: 10 }), wal);
    assert.equal(source.databaseSize.pageCount, 20);
    assert.deepEqual(read(source, 15).bytes(), frameData(wal, 1));
    assert.equal(expectReason(source.readPage(16)), "page_not_obtainable");
    assert.equal(expectReason(source.readPage(20)), "page_not_obtainable");
    assert.equal(expectReason(source.readPage(21)), "page_beyond_database_size");
  });

  test("a page 1 that can't be obtained makes the whole source Not established", () => {
    const main = buildMainFile({ pages: 1, inHeaderDatabaseSize: 1 }).subarray(0, 300);
    assert.equal(expectReason(createPageSource(main, null)), "page_not_obtainable");
  });
});

describe("byte sources and copies", () => {
  const main = buildMainFile({ pages: 10 });
  const wal = walWithFrames([{ pageNumber: 6, commitSize: 10 }]);

  test("WAL and main-file images are exactly S bytes from the right place", () => {
    const source = build(main, wal);
    const fromWal = read(source, 6);
    const fromMain = read(source, 7);
    assert.equal(fromWal.length, S);
    assert.equal(fromMain.length, S);
    assert.deepEqual(fromWal.bytes(), frameData(wal, 1));
    assert.deepEqual(fromMain.bytes(), mainPage(main, 7));
  });

  test("bytes() returns a copy: changing it alters neither the inputs nor later reads", () => {
    const mainCopy = Uint8Array.from(main);
    const source = build(mainCopy, wal);
    const first = read(source, 7).bytes();
    first.fill(0);
    assert.deepEqual(read(source, 7).bytes(), mainPage(main, 7));
    assert.deepEqual(mainCopy, main);
  });

  test("serialised page images and sources contain no page bytes", () => {
    const source = build(main, wal);
    const image = read(source, 6);
    assert.deepEqual(JSON.parse(JSON.stringify(image)), {
      pageNumber: 6,
      origin: { kind: "wal-frame", frameIndex: 1, dataOffset: frameOffset(1, S) + 24 },
      length: S,
    });
    const serialised = JSON.parse(JSON.stringify(source)) as Record<string, unknown>;
    assert.equal("readPage" in serialised, false);
    assert.deepEqual(serialised["selection"], [[6, 1]]);
  });
});

/** Casts away TypeScript's readonly so the run-time protection can be tested. */
function writable(value: object): Record<string, unknown> {
  return value as Record<string, unknown>;
}

describe("integrity: frozen, detached metadata and private copies (Stage 5 review)", () => {
  const main = buildMainFile({ pages: 10 });
  const wal = walWithFrames(WORKED_FRAMES);

  test("F1: exposed WAL frame metadata is frozen and changing it cannot redirect readPage()", () => {
    const source = build(main, wal);
    assert.equal(source.wal.kind, "with-header");
    const frames = source.wal.kind === "with-header" ? source.wal.validFrames : [];
    assert.equal(frames.length, 5);
    assert.equal(Object.isFrozen(source.wal), true);
    assert.equal(Object.isFrozen(frames), true);
    for (const frame of frames) assert.equal(Object.isFrozen(frame), true);

    const frame3 = frames[2];
    if (frame3 === undefined) throw new Error("expected frame 3");
    // Point frame 3 at frame 4 (after C), and falsify its index and page.
    assert.throws(() => {
      writable(frame3)["dataOffset"] = frameOffset(4, S) + 24;
    }, TypeError);
    assert.throws(() => {
      writable(frame3)["index"] = 4;
    }, TypeError);
    assert.throws(() => {
      writable(source.wal)["commitBoundary"] = 5;
    }, TypeError);
    assert.throws(() => {
      (frames as unknown as unknown[]).push({ index: 6 });
    }, TypeError);

    const image = read(source, 8);
    assert.deepEqual(image.origin, { kind: "wal-frame", frameIndex: 3, dataOffset: frameOffset(3, S) + 24 });
    assert.deepEqual(image.bytes(), frameData(wal, 3));
    assert.equal(source.commitBoundary, 3);
  });

  test("F1: separately built sources share no frame objects", () => {
    const first = build(main, wal);
    const second = build(main, wal);
    const a = first.wal.kind === "with-header" ? first.wal.validFrames : [];
    const b = second.wal.kind === "with-header" ? second.wal.validFrames : [];
    assert.deepEqual(a, b);
    assert.equal(a[0] === b[0], false);
  });

  test("F2: the selection snapshot is a frozen array of frozen pairs, separate from readPage()", () => {
    const source = build(main, wal);
    const selection = source.selection;
    assert.deepEqual(selection, [
      [3, 2],
      [8, 3],
    ]);
    assert.equal(Array.isArray(selection), true);
    assert.equal("set" in selection, false);
    assert.equal(Object.isFrozen(selection), true);
    for (const entry of selection) assert.equal(Object.isFrozen(entry), true);

    assert.throws(() => {
      (selection as unknown as unknown[]).push([5, 5]);
    }, TypeError);
    assert.throws(() => {
      (selection[1] as unknown as number[])[1] = 4;
    }, TypeError);
    assert.throws(() => {
      (selection as unknown as unknown[]).length = 0;
    }, TypeError);

    assert.deepEqual(selection, [
      [3, 2],
      [8, 3],
    ]);
    assert.equal(read(source, 5).origin.kind, "main-file");
    assert.deepEqual(read(source, 8).bytes(), frameData(wal, 3));
    assert.deepEqual(JSON.parse(JSON.stringify(source))["selection"], [
      [3, 2],
      [8, 3],
    ]);
  });

  test("F3: the source and its header, size and page-1 records are frozen", () => {
    const source = build(main, wal);
    for (const value of [source, source.header, source.databaseSize, source.page1Header]) {
      assert.equal(Object.isFrozen(value), true);
    }
    assert.throws(() => {
      writable(source)["readPage"] = () => ({ ok: true, value: null });
    }, TypeError);
    assert.throws(() => {
      writable(source)["selection"] = [];
    }, TypeError);
    assert.throws(() => {
      writable(source)["databaseSize"] = { pageCount: 99, source: "in-header" };
    }, TypeError);
    assert.throws(() => {
      writable(source.databaseSize)["pageCount"] = 99;
    }, TypeError);
    assert.throws(() => {
      writable(source.header)["pageSize"] = 1024;
    }, TypeError);
    assert.throws(() => {
      writable(source.page1Header)["reservedBytes"] = 8;
    }, TypeError);

    assert.deepEqual(source.databaseSize, { pageCount: 10, source: "wal-commit" });
    assert.equal(source.header.pageSize, S);
    assert.equal(expectReason(source.readPage(11)), "page_beyond_database_size");
  });

  test("F3: absent and empty WAL states are frozen too", () => {
    for (const walInput of [null, new Uint8Array(0)]) {
      const source = build(main, walInput);
      assert.equal(Object.isFrozen(source.wal), true);
      if (source.wal.kind === "empty") assert.equal(Object.isFrozen(source.wal.validFrames), true);
    }
  });

  test("F3: page images and their origins are frozen", () => {
    const source = build(main, wal);
    const image = read(source, 8);
    assert.equal(Object.isFrozen(image), true);
    assert.equal(Object.isFrozen(image.origin), true);
    assert.throws(() => {
      writable(image.origin)["dataOffset"] = 0;
    }, TypeError);
    assert.throws(() => {
      writable(image)["bytes"] = () => new Uint8Array(S);
    }, TypeError);
    assert.deepEqual(image.bytes(), frameData(wal, 3));
  });

  test("F4: changing the input buffers after creation changes no read, image or page 1", () => {
    const mainInput = Uint8Array.from(main);
    const walInput = Uint8Array.from(wal);
    const source = build(mainInput, walInput);
    const earlierImage = read(source, 8);

    mainInput.fill(0);
    walInput.fill(0);

    assert.deepEqual(read(source, 1).bytes(), mainPage(main, 1));
    assert.deepEqual(read(source, 7).bytes(), mainPage(main, 7));
    assert.deepEqual(read(source, 8).bytes(), frameData(wal, 3));
    assert.deepEqual(read(source, 3).bytes(), frameData(wal, 2));
    assert.deepEqual(earlierImage.bytes(), frameData(wal, 3));
    assert.deepEqual(source.page1Header, { ...source.header, textEncoding: 1 });
  });

  test("F4: building a source leaves both input buffers unchanged", () => {
    const mainInput = Uint8Array.from(main);
    const walInput = Uint8Array.from(wal);
    build(mainInput, walInput);
    assert.deepEqual(mainInput, main);
    assert.deepEqual(walInput, wal);
  });

  test("F4: inputs that are views of a larger buffer are copied as views only", () => {
    const backing = new Uint8Array(main.length + 64);
    backing.set(main, 32);
    const view = backing.subarray(32, 32 + main.length);
    const source = build(view, null);
    backing.fill(0);
    assert.deepEqual(read(source, 10).bytes(), mainPage(main, 10));
    assert.equal(expectReason(source.readPage(11)), "page_beyond_database_size");
  });

  test("a returned WAL-page copy can be changed without affecting later reads or the WAL input", () => {
    const walInput = Uint8Array.from(wal);
    const source = build(main, walInput);
    const copy = read(source, 8).bytes();
    copy.fill(0);
    assert.deepEqual(read(source, 8).bytes(), frameData(wal, 3));
    assert.deepEqual(walInput, wal);
  });
});

describe("checkpoint redundancy (section 1.6a; Part 2 Checkpoint)", () => {
  test("a selected frame stays the source even when the main-file page is identical", () => {
    const wal = walWithFrames([{ pageNumber: 8, commitSize: 10 }]);
    const main = buildMainFile({ pages: 10 });
    main.set(frameData(wal, 1), 7 * S);
    const image = read(build(main, wal), 8);
    assert.equal(image.origin.kind, "wal-frame");
    assert.deepEqual(image.bytes(), mainPage(main, 8));
  });
});

describe("page 1 (section 1.6b)", () => {
  test("page 1 from the main file validates against itself", () => {
    const source = build(buildMainFile({ pages: 10 }), null);
    assert.deepEqual(source.page1Header, { ...source.header, textEncoding: 1 });
  });

  test("page 1 from a WAL frame is validated; offsets 24, 28 and 92 are recorded, not compared", () => {
    const page1 = buildPage1({ pages: 10, fileChangeCounter: 99, inHeaderDatabaseSize: 77, versionValidFor: 98 });
    const wal = walWithFrames([{ pageNumber: 1, commitSize: 10, data: page1 }]);
    const source = build(buildMainFile({ pages: 10 }), wal);
    assert.equal(read(source, 1).origin.kind, "wal-frame");
    assert.equal(source.page1Header.fileChangeCounter, 99);
    assert.equal(source.page1Header.inHeaderDatabaseSize, 77);
    assert.equal(source.page1Header.versionValidFor, 98);
  });

  test("a page-1 frame with different reserved bytes is Not established", () => {
    const wal = walWithFrames([
      { pageNumber: 1, commitSize: 10, data: buildPage1({ pages: 10, reservedBytes: 8 }) },
    ]);
    assert.equal(expectReason(createPageSource(buildMainFile({ pages: 10 }), wal)), "page1_header_mismatch");
  });

  test("a page-1 frame declaring a different page size is Not established", () => {
    const page1 = buildPage1({ pages: 10 });
    new DataView(page1.buffer).setUint16(16, 1024, false);
    const wal = walWithFrames([{ pageNumber: 1, commitSize: 10, data: page1 }]);
    assert.equal(expectReason(createPageSource(buildMainFile({ pages: 10 }), wal)), "page1_header_mismatch");
  });

  test("a page-1 frame without the SQLite signature is Not established", () => {
    const page1 = buildPage1({ pages: 10 });
    page1[0] = 0x00;
    const wal = walWithFrames([{ pageNumber: 1, commitSize: 10, data: page1 }]);
    assert.equal(expectReason(createPageSource(buildMainFile({ pages: 10 }), wal)), "invalid_database_magic");
  });

  test("an invalid page-1 frame after C is ignored", () => {
    const badPage1 = new Uint8Array(S);
    const wal = walWithFrames([
      { pageNumber: 2, commitSize: 10 },
      { pageNumber: 1, data: badPage1 },
    ]);
    const source = build(buildMainFile({ pages: 10 }), wal);
    assert.equal(read(source, 1).origin.kind, "main-file");
  });
});

describe("invalid page numbers and inconsistent inputs", () => {
  test("page numbers must be whole numbers from 1 to N", () => {
    const source = build(buildMainFile({ pages: 10 }), null);
    for (const page of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1]) {
      assert.equal(expectReason(source.readPage(page)), "invalid_argument", String(page));
    }
    assert.equal(expectReason(source.readPage(11)), "page_beyond_database_size");
  });

  test("a WAL whose page size differs from the database is Not established", () => {
    const wal = buildWal({ pageSize: 1024, frames: [{ pageNumber: 2, commitSize: 2 }] });
    assert.equal(expectReason(createPageSource(buildMainFile(), wal)), "wal_page_size_mismatch");
  });

  test("a WAL of 1 to 31 bytes is Not established", () => {
    assert.equal(
      expectReason(createPageSource(buildMainFile(), new Uint8Array(20))),
      "wal_header_too_short",
    );
  });

  test("an invalid or short main file is Not established", () => {
    const badMagic = buildMainFile();
    badMagic[0] = 0x00;
    assert.equal(expectReason(createPageSource(badMagic, null)), "invalid_database_magic");
    assert.equal(
      expectReason(createPageSource(buildMainFile().subarray(0, 50), null)),
      "database_header_too_short",
    );
  });
});

describe("bounds and arithmetic edges", () => {
  test("N = 4,294,967,294: the last page is past the file, not an overflow; N + 1 is refused", () => {
    const source = build(
      buildMainFile({ pages: 10 }),
      walWithFrames([{ pageNumber: 2, commitSize: 4294967294 }]),
    );
    assert.equal(expectReason(source.readPage(4294967294)), "page_not_obtainable");
    assert.equal(expectReason(source.readPage(4294967295)), "page_beyond_database_size");
  });

  test("65,536-byte pages without a WAL, and with an empty WAL", () => {
    const main = buildMainFile({ pageSize: 65536, pages: 2 });
    for (const wal of [null, new Uint8Array(0)]) {
      const source = build(main, wal);
      assert.equal(source.pageSize, 65536);
      const page2 = read(source, 2);
      assert.deepEqual(page2.origin, { kind: "main-file", offset: 65536 });
      assert.deepEqual(page2.bytes(), main.subarray(65536, 131072));
    }
  });
});

// --- Correction F5: bootstrap header vs the selected page 1 ------------------

/** A synthetic main file whose page-1 header has the given text encoding. */
function mainWithEncoding(encoding: number, spec: Parameters<typeof buildMainFile>[0] = {}): Uint8Array {
  const main = buildMainFile(spec);
  new DataView(main.buffer).setUint32(56, encoding, false);
  return main;
}

describe("F5: the main-file bootstrap does not reject an older page 1 (section 1.6b)", () => {
  const goodPage1 = buildPage1({ pages: 10 });

  test("main page 1 with encoding 0 and a committed page-1 frame with encoding 1: established", () => {
    // The state SQLite leaves when a database is created in WAL mode (D6-A).
    const wal = walWithFrames([
      { pageNumber: 1, commitSize: 10, data: goodPage1 },
      { pageNumber: 2, commitSize: 10 },
    ]);
    const source = build(mainWithEncoding(0), wal);
    assert.equal(read(source, 1).origin.kind, "wal-frame");
    assert.equal(source.page1Header.textEncoding, 1);
    assert.equal("textEncoding" in source.header, false);
    assert.equal(source.header.pageSize, S);
  });

  test("encoding 0 on the selected page 1 is still Not established (no WAL, empty WAL, no page-1 frame)", () => {
    const main = mainWithEncoding(0);
    assert.equal(expectReason(createPageSource(main, null)), "invalid_text_encoding");
    assert.equal(expectReason(createPageSource(main, new Uint8Array(0))), "invalid_text_encoding");
    assert.equal(
      expectReason(createPageSource(main, walWithFrames([{ pageNumber: 2, commitSize: 10 }]))),
      "invalid_text_encoding",
    );
  });

  test("a valid page-1 frame after C is not selected, so the main file's encoding 0 is refused", () => {
    const wal = walWithFrames([
      { pageNumber: 2, commitSize: 10 },
      { pageNumber: 1, data: goodPage1 },
    ]);
    assert.equal(expectReason(createPageSource(mainWithEncoding(0), wal)), "invalid_text_encoding");
  });

  test("D10 unchanged: a selected page 1 in UTF-16 is Not established even when the main file says UTF-8", () => {
    const utf16Page1 = buildPage1({ pages: 10 });
    new DataView(utf16Page1.buffer).setUint32(56, 2, false);
    const wal = walWithFrames([{ pageNumber: 1, commitSize: 10, data: utf16Page1 }]);
    assert.equal(expectReason(createPageSource(mainWithEncoding(1), wal)), "unsupported_text_encoding");
  });

  test("the bootstrap still refuses a bad signature, page size or U, whatever page 1 the WAL holds", () => {
    const wal = walWithFrames([{ pageNumber: 1, commitSize: 10, data: goodPage1 }]);
    const badMagic = mainWithEncoding(0);
    badMagic[0] = 0x00;
    assert.equal(expectReason(createPageSource(badMagic, wal)), "invalid_database_magic");
    const badPageSize = mainWithEncoding(0);
    new DataView(badPageSize.buffer).setUint16(16, 1000, false);
    assert.equal(expectReason(createPageSource(badPageSize, wal)), "invalid_page_size");
    const badUsable = mainWithEncoding(0);
    badUsable[20] = 33;
    assert.equal(expectReason(createPageSource(badUsable, wal)), "invalid_usable_size");
  });

  test("D1 unchanged: 65,536-byte pages with a non-empty WAL are Not established; without a WAL they are accepted", () => {
    const page1 = buildPage1({ pageSize: 65536, pages: 2 });
    const wal = buildWal({ pageSize: 65536, frames: [{ pageNumber: 1, commitSize: 2, data: page1 }] });
    for (const encoding of [0, 1]) {
      const main = mainWithEncoding(encoding, { pageSize: 65536, pages: 2 });
      assert.equal(expectReason(createPageSource(main, wal)), "wal_page_size_65536_unsupported", String(encoding));
    }
    const accepted = build(mainWithEncoding(1, { pageSize: 65536, pages: 2 }), null);
    assert.equal(accepted.pageSize, 65536);
    assert.equal(accepted.databaseSize.pageCount, 2);
  });
});

// --- Correction F6: genuine copies, including for Node Buffer inputs ---------

/** Node's Buffer, which test/node-test.d.ts does not declare (@types/node is not installed). */
const NodeBuffer = (globalThis as unknown as { Buffer: { from(data: Uint8Array): Uint8Array } }).Buffer;

interface InputKind {
  readonly label: string;
  readonly main: Uint8Array;
  readonly wal: Uint8Array;
  /** The arrays that own the input bytes (changed by the tests). */
  readonly mainBacking: Uint8Array;
  readonly walBacking: Uint8Array;
}

describe("F6: genuine copies for Node Buffers, plain arrays and views", () => {
  const main = buildMainFile({ pages: 10 });
  const wal = walWithFrames(WORKED_FRAMES);

  test("precondition: in this Node, Buffer.slice() is a view, not a copy", () => {
    const buffer = NodeBuffer.from(Uint8Array.of(1, 2, 3));
    const sliced = buffer.slice();
    sliced[0] = 9;
    assert.equal(buffer[0], 9);
  });

  /** Inputs of each kind, holding the same bytes as `main` and `wal`. */
  function inputs(): InputKind[] {
    const pad = new Uint8Array(32).fill(0x5a);
    const bufferMain = NodeBuffer.from(main);
    const bufferWal = NodeBuffer.from(wal);
    const bigBufferMain = NodeBuffer.from(concat(pad, main, pad));
    const bigBufferWal = NodeBuffer.from(concat(pad, wal, pad));
    const arrayMain = Uint8Array.from(main);
    const arrayWal = Uint8Array.from(wal);
    const bigArrayMain = Uint8Array.from(concat(pad, main, pad));
    const bigArrayWal = Uint8Array.from(concat(pad, wal, pad));
    return [
      { label: "Node Buffer", main: bufferMain, wal: bufferWal, mainBacking: bufferMain, walBacking: bufferWal },
      {
        label: "view into a larger Node Buffer",
        main: bigBufferMain.subarray(32, 32 + main.length),
        wal: bigBufferWal.subarray(32, 32 + wal.length),
        mainBacking: bigBufferMain,
        walBacking: bigBufferWal,
      },
      { label: "plain Uint8Array", main: arrayMain, wal: arrayWal, mainBacking: arrayMain, walBacking: arrayWal },
      {
        label: "view into a larger Uint8Array",
        main: bigArrayMain.subarray(32, 32 + main.length),
        wal: bigArrayWal.subarray(32, 32 + wal.length),
        mainBacking: bigArrayMain,
        walBacking: bigArrayWal,
      },
    ];
  }

  test("changing the main-file input after creation cannot change later reads or earlier images", () => {
    for (const input of inputs()) {
      const source = build(input.main, input.wal);
      const earlier = read(source, 7);
      input.mainBacking.fill(0);
      assert.deepEqual(read(source, 1).bytes(), mainPage(main, 1), input.label);
      assert.deepEqual(read(source, 7).bytes(), mainPage(main, 7), input.label);
      assert.deepEqual(earlier.bytes(), mainPage(main, 7), input.label);
    }
  });

  test("changing the WAL input after creation cannot change later reads or earlier images", () => {
    for (const input of inputs()) {
      const source = build(input.main, input.wal);
      const earlier = read(source, 8);
      input.walBacking.fill(0);
      assert.deepEqual(read(source, 8).bytes(), frameData(wal, 3), input.label);
      assert.deepEqual(read(source, 3).bytes(), frameData(wal, 2), input.label);
      assert.deepEqual(earlier.bytes(), frameData(wal, 3), input.label);
    }
  });

  test("returned bytes are plain, independent copies: changing them affects no later read or input", () => {
    for (const input of inputs()) {
      const source = build(input.main, input.wal);
      for (const [page, expected] of [
        [7, mainPage(main, 7)],
        [8, frameData(wal, 3)],
      ] as const) {
        const image = read(source, page);
        const copy = image.bytes();
        assert.equal(Object.getPrototypeOf(copy), Uint8Array.prototype, input.label);
        copy.fill(0);
        assert.deepEqual(image.bytes(), expected, input.label);
        assert.deepEqual(read(source, page).bytes(), expected, input.label);
      }
      assert.deepEqual(new Uint8Array(input.main), main, input.label);
      assert.deepEqual(new Uint8Array(input.wal), wal, input.label);
    }
  });
});
