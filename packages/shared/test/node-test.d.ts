// Minimal type declarations for the parts of Node's built-in test runner and
// strict assert module that these tests use.
//
// Why: @types/node is not installed, and no npm dependency is authorised
// (FD-3). Node 22 itself provides `node:test` and `node:assert/strict` at run
// time; these declarations only let `tsc` type-check the test files.
// Replace this file with @types/node if the founder approves that package.

declare module "node:test" {
  export function test(name: string, fn: () => void | Promise<void>): Promise<void>;
  export function describe(name: string, fn: () => void): Promise<void>;
}

declare module "node:assert/strict" {
  interface StrictAssert {
    equal(actual: unknown, expected: unknown, message?: string): void;
    deepEqual(actual: unknown, expected: unknown, message?: string): void;
  }
  const assert: StrictAssert;
  export default assert;
}
