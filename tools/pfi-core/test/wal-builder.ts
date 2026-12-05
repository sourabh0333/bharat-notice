// SYNTHETIC TEST-ONLY WAL BUILDER. Builds WAL bytes in memory; never writes a
// file and never uses SQLite.
//
// Layout follows P-FI Revision 6 section 1.4. Checksums are computed with
// src/wal-checksum.ts, which is verified independently against Revision 6
// vectors C1-C5 (test/wal-checksum.test.ts). Tests that need a wrong
// checksum change bytes after building.
import {
  INITIAL_WAL_CHECKSUM,
  WAL_MAGIC_BIG_ENDIAN,
  WAL_MAGIC_LITTLE_ENDIAN,
  extendWalChecksum,
  type WalByteOrder,
  type WalChecksum,
} from "../src/wal-checksum.ts";
import { expectValue } from "./helpers.ts";

export interface FrameSpec {
  readonly pageNumber: number;
  /** Non-zero makes a commit frame. Default 0. */
  readonly commitSize?: number;
  /** Override the frame's salts (default: the header's). */
  readonly salt1?: number;
  readonly salt2?: number;
  /** Page data to use instead of the default pattern; must be pageSize bytes. */
  readonly data?: Uint8Array;
}

export interface WalSpec {
  readonly byteOrder?: WalByteOrder;
  /** Overrides the magic written at offset 0 (default: from byteOrder). */
  readonly magic?: number;
  readonly version?: number;
  /** Value written at offset 8; also the page-data size of each frame. */
  readonly pageSize?: number;
  readonly checkpointSequence?: number;
  readonly salt1?: number;
  readonly salt2?: number;
  readonly frames?: readonly FrameSpec[];
  /** Extra bytes after the last frame (a partial frame). */
  readonly tailBytes?: number;
}

export const DEFAULT_SALT1 = 0x11223344;
export const DEFAULT_SALT2 = 0x55667788;

/** Byte offset of frame i (1-based), per Revision 6 section 1.4 geometry. */
export function frameOffset(index: number, pageSize: number): number {
  return 32 + (index - 1) * (24 + pageSize);
}

function writeChecksum(view: DataView, offset: number, checksum: WalChecksum): void {
  view.setUint32(offset, Number(checksum.s0), false);
  view.setUint32(offset + 4, Number(checksum.s1), false);
}

export function buildWal(spec: WalSpec = {}): Uint8Array {
  const byteOrder = spec.byteOrder ?? "big-endian";
  const pageSize = spec.pageSize ?? 512;
  const frames = spec.frames ?? [];
  const tailBytes = spec.tailBytes ?? 0;
  const salt1 = spec.salt1 ?? DEFAULT_SALT1;
  const salt2 = spec.salt2 ?? DEFAULT_SALT2;

  const bytes = new Uint8Array(32 + frames.length * (24 + pageSize) + tailBytes);
  const view = new DataView(bytes.buffer);

  const magic =
    spec.magic ?? (byteOrder === "big-endian" ? WAL_MAGIC_BIG_ENDIAN : WAL_MAGIC_LITTLE_ENDIAN);
  view.setUint32(0, magic, false);
  view.setUint32(4, spec.version ?? 3007000, false);
  view.setUint32(8, pageSize, false);
  view.setUint32(12, spec.checkpointSequence ?? 5, false);
  view.setUint32(16, salt1, false);
  view.setUint32(20, salt2, false);
  let running = expectValue(
    extendWalChecksum(INITIAL_WAL_CHECKSUM, bytes.subarray(0, 24), byteOrder),
  );
  writeChecksum(view, 24, running);

  frames.forEach((frame, position) => {
    const offset = frameOffset(position + 1, pageSize);
    view.setUint32(offset, frame.pageNumber, false);
    view.setUint32(offset + 4, frame.commitSize ?? 0, false);
    view.setUint32(offset + 8, frame.salt1 ?? salt1, false);
    view.setUint32(offset + 12, frame.salt2 ?? salt2, false);
    const data = bytes.subarray(offset + 24, offset + 24 + pageSize);
    if (frame.data !== undefined) {
      if (frame.data.length !== pageSize) {
        throw new Error(`frame data must be ${String(pageSize)} bytes`);
      }
      data.set(frame.data);
    } else {
      for (let j = 0; j < data.length; j += 1) {
        data[j] = (position * 31 + j * 7 + 1) & 0xff;
      }
    }
    running = expectValue(
      extendWalChecksum(running, bytes.subarray(offset, offset + 8), byteOrder),
    );
    running = expectValue(extendWalChecksum(running, data, byteOrder));
    writeChecksum(view, offset + 16, running);
  });

  bytes.fill(0xab, bytes.length - tailBytes);
  return bytes;
}
