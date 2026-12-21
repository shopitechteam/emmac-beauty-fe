import { defineConfig, globalIgnores } from "eslint/config";
import { __unstable__loadDesignSystem } from "@tailwindcss/node";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { tailwindCanonicalRule } from "./eslint-rules/tailwind-canonical.mjs";

const designSystem = await __unstable__loadDesignSystem('@import "./src/app/tailwind.css";', {
  base: import.meta.dirname,
});

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["**/*.{js,jsx,mjs,ts,tsx}"],
    plugins: { "local-tailwind": { rules: { canonical: tailwindCanonicalRule(designSystem) } } },
    rules: { "local-tailwind/canonical": "error" },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
