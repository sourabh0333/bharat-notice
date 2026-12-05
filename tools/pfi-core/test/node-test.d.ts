// Minimal type declarations for the parts of Node's built-in test runner and
// strict assert module that these tests use.
//
// Why: @types/node is not installed, and no npm dependency is authorised.
// Node 22 provides `node:test` and `node:assert/strict` at run time; these
// declarations only let `tsc` type-check the test files. This follows
// packages/shared/test/node-test.d.ts.

declare module "node:test" {
  export function test(name: string, fn: () => void | Promise<void>): Promise<void>;
  export function describe(name: string, fn: () => void): Promise<void>;
}

declare module "node:assert/strict" {
  interface StrictAssert {
    equal(actual: unknown, expected: unknown, message?: string): void;
    deepEqual(actual: unknown, expected: unknown, message?: string): void;
    throws(fn: () => unknown, error?: unknown, message?: string): void;
  }
  const assert: StrictAssert;
  export default assert;
}
