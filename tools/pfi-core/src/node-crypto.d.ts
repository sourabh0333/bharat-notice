// Minimal type declarations for the one part of Node's built-in `node:crypto`
// that the reference search uses: SHA-256 digests as bytes.
//
// Why: @types/node is not installed, and no npm dependency is authorised
// (D-TD, provisional; docs/REFERENCE_SEARCH_SPEC_REVISION_3.4.md section 10).
// Node 22 provides `node:crypto` at run time; these declarations only let
// `tsc` type-check. src/reference-search.ts refers to this file with a
// triple-slash directive, so any program that imports that module sees these
// declarations.

declare module "node:crypto" {
  interface Hash {
    update(data: Uint8Array): Hash;
    digest(): Uint8Array;
  }
  export function createHash(algorithm: "sha256"): Hash;
}
