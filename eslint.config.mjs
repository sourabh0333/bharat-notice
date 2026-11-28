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
      "graphify-out/**"
    ]
  },
  js.configs.recommended,
  ...tseslint.configs.recommended
);
