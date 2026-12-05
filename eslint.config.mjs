// Phase 0 lint configuration: TypeScript-aware baseline only.
// Framework-specific rules (React, React Native, Workers) are added in later phases.
import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.expo/**",
      "**/android/**",
      "**/ios/**",
      "checks/**",
      "docs/**",
      // tools/pfi-core is an independent tool with its own verification regime,
      // not an npm workspace; excluded from the app lint by founder decision (2 Dec 2026).
      "tools/**",
      "graphify-out/**"
    ]
  },
  js.configs.recommended,
  ...tseslint.configs.recommended
);
