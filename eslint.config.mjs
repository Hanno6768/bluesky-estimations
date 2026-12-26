import { defineConfig, globalIgnores } from "eslint/config";
import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";
export default defineConfig([
  ...next,
  ...ts,
  { rules: { "@typescript-eslint/no-explicit-any": "error" } },
  globalIgnores([
    ".next/**",
    ".local/**",
    ".qa/**",
    "migrations/**",
    "node_modules/**",
    "public/**",
    "tests/.auth/**",
    "test-results/**",
    "playwright-report/**",
    "next-env.d.ts",
  ]),
]);
