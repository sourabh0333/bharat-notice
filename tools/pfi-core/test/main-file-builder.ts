// SYNTHETIC TEST-ONLY MAIN-FILE BUILDER. Builds database-file bytes in
// memory; never writes a file and never uses SQLite. Only the 100-byte header
// fields that P-FI reads are set (Revision 6 sections 1.3, 1.5.2 and 1.6b),
// and page 1 carries an empty table-leaf B-tree header at offset 100; the rest
// of each page is a recognisable filler pattern, not B-tree content.

const MAGIC = [
  0x53, 0x51, 0x4c, 0x69, 0x74, 0x65, 0x20, 0x66,
  0x6f, 0x72, 0x6d, 0x61, 0x74, 0x20, 0x33, 0x00,
];

export interface MainFileSpec {
  /** S in bytes (65,536 is written as the field value 1). Default 512. */
  readonly pageSize?: number;
  readonly reservedBytes?: number;
  /** Number of whole pages written. Default 10. */
  readonly pages?: number;
  /** Offset 28. Default: the number of pages. */
  readonly inHeaderDatabaseSize?: number;
  /** Offset 24. Default 7. */
  readonly fileChangeCounter?: number;
  /** Offset 92. Default 7 (equal to offset 24, so offset 28 is used). */
  readonly versionValidFor?: number;
  /** Extra bytes after the last whole page. Default 0. */
  readonly extraBytes?: number;
}

/** The filler byte at position j of page p (pages other than page 1's header). */
export function fillerByte(page: number, j: number): number {
  return (page * 13 + j * 5 + 3) & 0xff;
}

/**
 * A synthetic page-1 image of S bytes: the 100-byte database header, then an
 * empty table-leaf B-tree header at offset 100 (type 13, no cells, content
 * area at S, written as 0 for 65,536), then filler.
 */
export function buildPage1(spec: MainFileSpec = {}): Uint8Array {
  const pageSize = spec.pageSize ?? 512;
  const page = new Uint8Array(pageSize);
  for (let j = 0; j < pageSize; j += 1) page[j] = fillerByte(1, j);
  page.fill(0, 0, 108);
  page.set(MAGIC, 0);
  const view = new DataView(page.buffer);
  view.setUint8(100, 13);
  view.setUint16(105, pageSize === 65536 ? 0 : pageSize, false);
  view.setUint16(16, pageSize === 65536 ? 1 : pageSize, false);
  view.setUint8(20, spec.reservedBytes ?? 0);
  view.setUint32(24, spec.fileChangeCounter ?? 7, false);
  view.setUint32(28, spec.inHeaderDatabaseSize ?? spec.pages ?? 10, false);
  view.setUint32(56, 1, false);
  view.setUint32(92, spec.versionValidFor ?? 7, false);
  return page;
}

/** A synthetic main file: page 1 from buildPage1, then filler pages. */
export function buildMainFile(spec: MainFileSpec = {}): Uint8Array {
  const pageSize = spec.pageSize ?? 512;
  const pages = spec.pages ?? 10;
  const extra = spec.extraBytes ?? 0;
  const bytes = new Uint8Array(pages * pageSize + extra);
  bytes.set(buildPage1(spec), 0);
  for (let p = 2; p <= pages; p += 1) {
    const start = (p - 1) * pageSize;
    for (let j = 0; j < pageSize; j += 1) bytes[start + j] = fillerByte(p, j);
  }
  bytes.fill(0xcd, pages * pageSize);
  return bytes;
}
