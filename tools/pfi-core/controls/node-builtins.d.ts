// Minimal type declarations for the Node built-ins used by the D6-A controls.
//
// Why: @types/node is not installed, and no npm dependency is authorised.
// Node v22.23.5 provides these modules at run time; these declarations only let
// `tsc` type-check controls/. Only the parts used are declared. `node:sqlite`
// is used by controls/generate.ts alone; src/ never imports it (D7).

declare module "node:sqlite" {
  export interface StatementSync {
    run(...parameters: unknown[]): { changes: number | bigint; lastInsertRowid: number | bigint };
    get(...parameters: unknown[]): Record<string, unknown> | undefined;
  }
  export class DatabaseSync {
    constructor(path: string);
    exec(sql: string): void;
    prepare(sql: string): StatementSync;
    close(): void;
  }
}

declare module "node:fs" {
  export function readFileSync(path: string): Uint8Array;
  export function readFileSync(path: string, encoding: "utf8"): string;
  export function writeFileSync(path: string, data: Uint8Array | string, options: { flag: "wx" }): void;
  export function existsSync(path: string): boolean;
  export function mkdirSync(path: string): void;
  export function rmSync(path: string, options: { recursive: true; force: true }): void;
  export function readdirSync(path: string): string[];
  export function chmodSync(path: string, mode: number): void;
  export function statSync(path: string): { readonly size: number };
}

declare module "node:path" {
  export function join(...parts: string[]): string;
  export function resolve(...parts: string[]): string;
  export function relative(from: string, to: string): string;
  export function dirname(path: string): string;
  export function isAbsolute(path: string): boolean;
}

declare module "node:url" {
  export function fileURLToPath(url: string): string;
}

declare module "node:crypto" {
  interface Hash {
    update(data: Uint8Array | string): Hash;
    digest(encoding: "hex"): string;
  }
  export function createHash(algorithm: "sha256"): Hash;
}

declare module "node:os" {
  export function endianness(): "BE" | "LE";
}

declare const process: {
  readonly version: string;
  readonly versions: Readonly<Record<string, string | undefined>>;
  readonly platform: string;
  readonly arch: string;
};
