// Database header (P-FI Revision 6 sections 1.3, 1.5.2, 1.6b and 1.10).
// Synthetic in-memory headers only; no database file is read or created.
//
// The builder below writes fields at the offsets and widths listed in
// src/db-header.ts (Revision 6, and the SQLite file format section 1.3 header
// table that it cites). The signature is written from its hex text, not from
// the module's constant.
import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
  MAXIMUM_PAGE_COUNT,
  databaseSizeWithoutCommittedWal,
  normalizeDatabasePageSize,
  parseBootstrapHeader,
  parseDatabaseHeader,
  validatePage1Header,
  type DatabaseHeader,
} from "../src/db-header.ts";
import { concat, expectReason, expectValue, hex } from "./helpers.ts";

const MAGIC = hex("53 51 4c 69 74 65 20 66 6f 72 6d 61 74 20 33 00");

interface HeaderFields {
  readonly pageSizeField?: number;
  readonly reservedBytes?: number;
  readonly textEncoding?: number;
  readonly fileChangeCounter?: number;
  readonly inHeaderDatabaseSize?: number;
  readonly versionValidFor?: number;
}

/** A synthetic header of `length` bytes (at least 100), with the given fields. */
function makeHeader(fields: HeaderFields = {}, length = 100): Uint8Array {
  const bytes = new Uint8Array(Math.max(length, 100));
  bytes.set(MAGIC, 0);
  const view = new DataView(bytes.buffer);
  view.setUint16(16, fields.pageSizeField ?? 4096, false);
  view.setUint8(20, fields.reservedBytes ?? 0);
  view.setUint32(24, fields.fileChangeCounter ?? 7, false);
  view.setUint32(28, fields.inHeaderDatabaseSize ?? 3, false);
  view.setUint32(56, fields.textEncoding ?? 1, false);
  view.setUint32(92, fields.versionValidFor ?? 7, false);
  return bytes.subarray(0, length);
}

function parse(fields: HeaderFields = {}): DatabaseHeader {
  return expectValue(parseDatabaseHeader(makeHeader(fields)));
}

describe("signature and header length (section 1.6b)", () => {
  test("a valid header parses, with every recorded field", () => {
    const header = parse({
      pageSizeField: 4096,
      reservedBytes: 12,
      fileChangeCounter: 0x01020304,
      inHeaderDatabaseSize: 0x0a0b0c0d,
      versionValidFor: 0x11121314,
    });
    assert.deepEqual(header, {
      pageSize: 4096,
      reservedBytes: 12,
      usableSize: 4084,
      textEncoding: 1,
      fileChangeCounter: 0x01020304,
      inHeaderDatabaseSize: 0x0a0b0c0d,
      versionValidFor: 0x11121314,
    });
  });

  test("changing any one of the 16 signature bytes is Not established", () => {
    for (let index = 0; index < 16; index += 1) {
      const bytes = makeHeader();
      bytes[index] = (bytes[index] ?? 0) ^ 0xff;
      assert.equal(
        expectReason(parseDatabaseHeader(bytes)),
        "invalid_database_magic",
        `byte ${String(index)}`,
      );
    }
  });

  test("the signature without its NUL terminator, and an all-zero header, are refused", () => {
    const noNul = makeHeader();
    noNul[15] = 0x20;
    assert.equal(expectReason(parseDatabaseHeader(noNul)), "invalid_database_magic");
    assert.equal(
      expectReason(parseDatabaseHeader(new Uint8Array(100))),
      "invalid_database_magic",
    );
  });

  test("the detail names the position, never the byte", () => {
    const bytes = makeHeader();
    bytes[3] = 0x41;
    const outcome = parseDatabaseHeader(bytes);
    assert.equal(outcome.ok, false);
    if (!outcome.ok) {
      assert.equal(outcome.detail, "database signature differs at byte 3");
    }
  });

  test("fewer than 100 bytes is Not established", () => {
    for (const length of [0, 1, 16, 99]) {
      assert.equal(
        expectReason(parseDatabaseHeader(makeHeader({}, 100).subarray(0, length))),
        "database_header_too_short",
        `length ${String(length)}`,
      );
    }
  });

  test("exactly 100 bytes, or a whole page, parses", () => {
    assert.equal(expectValue(parseDatabaseHeader(makeHeader({}, 100))).pageSize, 4096);
    assert.equal(expectValue(parseDatabaseHeader(makeHeader({}, 4096))).pageSize, 4096);
  });

  test("a view shorter than 100 bytes is refused even if its buffer continues", () => {
    const whole = makeHeader({}, 200);
    assert.equal(
      expectReason(parseDatabaseHeader(whole.subarray(0, 99))),
      "database_header_too_short",
    );
  });

  test("a header inside a larger buffer is read relative to its view", () => {
    const shifted = concat(hex("AA BB CC"), makeHeader({ pageSizeField: 1024 }));
    assert.equal(expectValue(parseDatabaseHeader(shifted.subarray(3))).pageSize, 1024);
  });
});

describe("page size (section 1.3)", () => {
  test("every power of two from 512 to 32,768 is accepted as stored", () => {
    for (const size of [512, 1024, 2048, 4096, 8192, 16384, 32768]) {
      assert.equal(expectValue(normalizeDatabasePageSize(size)), size);
      assert.equal(parse({ pageSizeField: size }).pageSize, size, String(size));
    }
  });

  test("the field value 1 means 65,536", () => {
    assert.equal(expectValue(normalizeDatabasePageSize(1)), 65536);
    assert.equal(parse({ pageSizeField: 1 }).pageSize, 65536);
  });

  test("other values are Not established", () => {
    for (const field of [0, 2, 256, 384, 511, 513, 1000, 3072, 32769, 49152, 65535]) {
      assert.equal(
        expectReason(normalizeDatabasePageSize(field)),
        "invalid_page_size",
        String(field),
      );
      assert.equal(
        expectReason(parseDatabaseHeader(makeHeader({ pageSizeField: field }))),
        "invalid_page_size",
        String(field),
      );
    }
  });

  test("65,536 stored directly is not a valid database field value (unlike the WAL header)", () => {
    assert.equal(expectReason(normalizeDatabasePageSize(65536)), "invalid_page_size");
  });

  test("the field is the 2 bytes at offsets 16-17; byte 18 is not part of it", () => {
    const bytes = makeHeader({ pageSizeField: 512 });
    bytes[18] = 0xff;
    assert.equal(expectValue(parseDatabaseHeader(bytes)).pageSize, 512);
  });
});

describe("reserved bytes and usable size (section 1.3)", () => {
  test("U is the page size minus the reserved bytes", () => {
    assert.equal(parse({ pageSizeField: 4096, reservedBytes: 0 }).usableSize, 4096);
    assert.equal(parse({ pageSizeField: 1024, reservedBytes: 255 }).usableSize, 769);
    assert.equal(parse({ pageSizeField: 1, reservedBytes: 255 }).usableSize, 65281);
  });

  test("U = 480 is the minimum accepted", () => {
    const header = parse({ pageSizeField: 512, reservedBytes: 32 });
    assert.equal(header.reservedBytes, 32);
    assert.equal(header.usableSize, 480);
  });

  test("U below 480 is Not established", () => {
    for (const reserved of [33, 100, 255]) {
      assert.equal(
        expectReason(
          parseDatabaseHeader(makeHeader({ pageSizeField: 512, reservedBytes: reserved })),
        ),
        "invalid_usable_size",
        String(reserved),
      );
    }
  });
});

describe("text encoding at offset 56 (section 1.6b; D10)", () => {
  test("1 (UTF-8) is accepted", () => {
    assert.equal(parse({ textEncoding: 1 }).textEncoding, 1);
  });

  test("2 and 3 (UTF-16) are unsupported", () => {
    for (const encoding of [2, 3]) {
      assert.equal(
        expectReason(parseDatabaseHeader(makeHeader({ textEncoding: encoding }))),
        "unsupported_text_encoding",
        String(encoding),
      );
    }
  });

  test("any other value is invalid, with no default substituted", () => {
    // 0x00000101 and 0x01000000 also check the field is 4 bytes, big-endian.
    for (const encoding of [0, 4, 0xffffffff, 0x00000101, 0x01000000]) {
      assert.equal(
        expectReason(parseDatabaseHeader(makeHeader({ textEncoding: encoding }))),
        "invalid_text_encoding",
        encoding.toString(16),
      );
    }
  });
});

describe("main-file bootstrap header (section 1.6b; correction F5)", () => {
  test("the bootstrap does not check the text encoding: 0, 1, 2, 3 and others all parse", () => {
    for (const encoding of [0, 1, 2, 3, 4, 0xffffffff]) {
      assert.deepEqual(
        expectValue(parseBootstrapHeader(makeHeader({ textEncoding: encoding, reservedBytes: 8 }))),
        {
          pageSize: 4096,
          reservedBytes: 8,
          usableSize: 4088,
          fileChangeCounter: 7,
          inHeaderDatabaseSize: 3,
          versionValidFor: 7,
        },
        String(encoding),
      );
    }
  });

  test("the bootstrap keeps every other check: length, signature, page size and U", () => {
    assert.equal(
      expectReason(parseBootstrapHeader(makeHeader({}, 100).subarray(0, 99))),
      "database_header_too_short",
    );
    const badMagic = makeHeader();
    badMagic[3] = 0x00;
    assert.equal(expectReason(parseBootstrapHeader(badMagic)), "invalid_database_magic");
    assert.equal(expectReason(parseBootstrapHeader(makeHeader({ pageSizeField: 1000 }))), "invalid_page_size");
    assert.equal(
      expectReason(parseBootstrapHeader(makeHeader({ pageSizeField: 512, reservedBytes: 33 }))),
      "invalid_usable_size",
    );
    assert.equal(
      expectValue(parseBootstrapHeader(makeHeader({ pageSizeField: 1, textEncoding: 0 }))).pageSize,
      65536,
    );
  });

  test("the full parse still refuses encodings other than UTF-8 (D10 unchanged)", () => {
    assert.equal(expectReason(parseDatabaseHeader(makeHeader({ textEncoding: 0 }))), "invalid_text_encoding");
    assert.equal(expectReason(parseDatabaseHeader(makeHeader({ textEncoding: 2 }))), "unsupported_text_encoding");
  });

  test("page-1 validation checks the selected page's encoding against a bootstrap with encoding 0", () => {
    const bootstrap = expectValue(parseBootstrapHeader(makeHeader({ textEncoding: 0 })));
    assert.equal(expectValue(validatePage1Header(makeHeader({ textEncoding: 1 }), bootstrap)).textEncoding, 1);
    assert.equal(
      expectReason(validatePage1Header(makeHeader({ textEncoding: 0 }), bootstrap)),
      "invalid_text_encoding",
    );
    assert.equal(
      expectReason(validatePage1Header(makeHeader({ textEncoding: 3 }), bootstrap)),
      "unsupported_text_encoding",
    );
  });
});

describe("offsets 24, 28 and 92 (sections 1.5.2 and 1.6b)", () => {
  test("each is a separate 4-byte big-endian unsigned value", () => {
    const header = parse({
      fileChangeCounter: 0xffffffff,
      inHeaderDatabaseSize: 0x00000100,
      versionValidFor: 0x80000000,
    });
    assert.equal(header.fileChangeCounter, 4294967295);
    assert.equal(header.inHeaderDatabaseSize, 256);
    assert.equal(header.versionValidFor, 2147483648);
  });
});

describe("database size N when C = 0 (section 1.5.2)", () => {
  test("the in-header size is used when it is non-zero and offset 24 equals offset 92", () => {
    const header = parse({ fileChangeCounter: 9, inHeaderDatabaseSize: 3, versionValidFor: 9 });
    assert.deepEqual(expectValue(databaseSizeWithoutCommittedWal(header, 3 * 4096)), {
      pageCount: 3,
      source: "in-header",
    });
  });

  test("when the in-header size is used, the file length is not compared with it", () => {
    // Pages beyond the file are the section 1.5.4 rule, applied elsewhere.
    const header = parse({ fileChangeCounter: 9, inHeaderDatabaseSize: 10, versionValidFor: 9 });
    assert.deepEqual(expectValue(databaseSizeWithoutCommittedWal(header, 4096 + 1)), {
      pageCount: 10,
      source: "in-header",
    });
  });

  test("offsets 24 and 92 both zero still match", () => {
    const header = parse({ fileChangeCounter: 0, inHeaderDatabaseSize: 5, versionValidFor: 0 });
    assert.equal(expectValue(databaseSizeWithoutCommittedWal(header, 4096)).source, "in-header");
  });

  test("offset 28 still records 0xFFFFFFFF as read; only the selected N is limited", () => {
    const header = parse({ inHeaderDatabaseSize: 0xffffffff });
    assert.equal(header.inHeaderDatabaseSize, 4294967295);
  });

  test("an in-header size of 0 falls back to the file length", () => {
    const header = parse({ fileChangeCounter: 9, inHeaderDatabaseSize: 0, versionValidFor: 9 });
    assert.deepEqual(expectValue(databaseSizeWithoutCommittedWal(header, 3 * 4096)), {
      pageCount: 3,
      source: "file-length",
    });
  });

  test("offset 24 differing from offset 92 falls back to the file length", () => {
    const header = parse({ fileChangeCounter: 9, inHeaderDatabaseSize: 10, versionValidFor: 8 });
    assert.deepEqual(expectValue(databaseSizeWithoutCommittedWal(header, 2 * 4096)), {
      pageCount: 2,
      source: "file-length",
    });
  });

  test("file-length boundaries: one page, and 65,536-byte pages", () => {
    const small = parse({ pageSizeField: 512, inHeaderDatabaseSize: 0 });
    assert.equal(expectValue(databaseSizeWithoutCommittedWal(small, 512)).pageCount, 1);
    const large = parse({ pageSizeField: 1, inHeaderDatabaseSize: 0 });
    assert.equal(expectValue(databaseSizeWithoutCommittedWal(large, 131072)).pageCount, 2);
  });

  test("a file length that isn't a multiple of S is Not established when it is used", () => {
    const header = parse({ inHeaderDatabaseSize: 0 });
    for (const length of [4096 + 1, 2 * 4096 - 1, 100]) {
      assert.equal(
        expectReason(databaseSizeWithoutCommittedWal(header, length)),
        "file_length_not_page_multiple",
        String(length),
      );
    }
  });

  test("a main file under 100 bytes, or an invalid length, is Not established", () => {
    const header = parse();
    assert.equal(
      expectReason(databaseSizeWithoutCommittedWal(header, 99)),
      "database_header_too_short",
    );
    assert.equal(
      expectReason(databaseSizeWithoutCommittedWal(header, -1)),
      "invalid_argument",
    );
    assert.equal(
      expectReason(databaseSizeWithoutCommittedWal(header, 4096.5)),
      "invalid_argument",
    );
  });
});

// SQLite file format section 1.2: "The maximum page number is 4294967294
// (2^32 - 2)". Applied to the selected N on both paths by founder decision.
describe("maximum page count 4,294,967,294 (SQLite file format section 1.2)", () => {
  test("the limit is 2^32 - 2", () => {
    assert.equal(MAXIMUM_PAGE_COUNT, 4294967294);
    assert.equal(MAXIMUM_PAGE_COUNT, 2 ** 32 - 2);
  });

  test("in-header path: 4,294,967,294 is accepted", () => {
    const header = parse({
      fileChangeCounter: 1,
      inHeaderDatabaseSize: 4294967294,
      versionValidFor: 1,
    });
    assert.deepEqual(expectValue(databaseSizeWithoutCommittedWal(header, 4096)), {
      pageCount: 4294967294,
      source: "in-header",
    });
  });

  test("in-header path: 4,294,967,295 (0xFFFFFFFF) is Not established", () => {
    const header = parse({
      fileChangeCounter: 1,
      inHeaderDatabaseSize: 0xffffffff,
      versionValidFor: 1,
    });
    assert.equal(
      expectReason(databaseSizeWithoutCommittedWal(header, 4096)),
      "page_count_exceeds_maximum",
    );
  });

  test("file-length path: 4,294,967,294 pages is accepted", () => {
    // Only the length value is passed; no file of this size exists.
    const header = parse({ pageSizeField: 512, inHeaderDatabaseSize: 0 });
    assert.deepEqual(expectValue(databaseSizeWithoutCommittedWal(header, 512 * 4294967294)), {
      pageCount: 4294967294,
      source: "file-length",
    });
  });

  test("file-length path: 4,294,967,295 pages is Not established", () => {
    const header = parse({ pageSizeField: 512, inHeaderDatabaseSize: 0 });
    assert.equal(
      expectReason(databaseSizeWithoutCommittedWal(header, 512 * 4294967295)),
      "page_count_exceeds_maximum",
    );
  });

  test("file-length path above the limit with 65,536-byte pages is Not established", () => {
    const header = parse({ pageSizeField: 1, inHeaderDatabaseSize: 0 });
    assert.equal(
      expectReason(databaseSizeWithoutCommittedWal(header, 65536 * 4294967295)),
      "page_count_exceeds_maximum",
    );
  });

  test("an unused 0xFFFFFFFF at offset 28 doesn't block the file-length path", () => {
    // Offset 24 differs from offset 92, so offset 28 is not selected.
    const header = parse({
      fileChangeCounter: 1,
      inHeaderDatabaseSize: 0xffffffff,
      versionValidFor: 2,
    });
    assert.deepEqual(expectValue(databaseSizeWithoutCommittedWal(header, 2 * 4096)), {
      pageCount: 2,
      source: "file-length",
    });
  });
});

describe("page-1 validation against the main file (section 1.6b)", () => {
  const mainFile = parse({ pageSizeField: 4096, reservedBytes: 8 });

  test("a page-1 image with the same page size and reserved bytes is accepted", () => {
    const page1 = makeHeader({ pageSizeField: 4096, reservedBytes: 8 }, 4096);
    assert.equal(expectValue(validatePage1Header(page1, mainFile)).pageSize, 4096);
  });

  test("offsets 24, 28 and 92 are recorded, not compared", () => {
    const page1 = makeHeader({
      pageSizeField: 4096,
      reservedBytes: 8,
      fileChangeCounter: 100,
      inHeaderDatabaseSize: 200,
      versionValidFor: 300,
    });
    const result = expectValue(validatePage1Header(page1, mainFile));
    assert.equal(result.fileChangeCounter, 100);
    assert.equal(result.inHeaderDatabaseSize, 200);
    assert.equal(result.versionValidFor, 300);
  });

  test("a different page size is Not established", () => {
    const page1 = makeHeader({ pageSizeField: 8192, reservedBytes: 8 });
    assert.equal(expectReason(validatePage1Header(page1, mainFile)), "page1_header_mismatch");
  });

  test("different reserved bytes are Not established", () => {
    const page1 = makeHeader({ pageSizeField: 4096, reservedBytes: 0 });
    assert.equal(expectReason(validatePage1Header(page1, mainFile)), "page1_header_mismatch");
  });

  test("a page-1 image that fails its own checks keeps that reason", () => {
    const badMagic = makeHeader({ pageSizeField: 4096, reservedBytes: 8 });
    badMagic[0] = 0x00;
    assert.equal(expectReason(validatePage1Header(badMagic, mainFile)), "invalid_database_magic");
    assert.equal(
      expectReason(validatePage1Header(new Uint8Array(50), mainFile)),
      "database_header_too_short",
    );
    assert.equal(
      expectReason(
        validatePage1Header(
          makeHeader({ pageSizeField: 4096, reservedBytes: 8, textEncoding: 2 }),
          mainFile,
        ),
      ),
      "unsupported_text_encoding",
    );
  });
});
