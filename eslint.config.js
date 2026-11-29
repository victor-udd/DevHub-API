import js from "@eslint/js";
import globals from "globals";
import prettierRecommended from "eslint-plugin-prettier/recommended";

export default [
  { ignores: ["node_modules/**", "src/generated/**", "coverage/**"] },
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.node },
    },
    rules: {
      ...js.configs.recommended.rules,
      "no-console": "warn",
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  {
    // CLI setup scripts, the seed and the startup env check intentionally print.
    files: ["scripts/**/*.js", "prisma/seed.js", "src/config/env.js"],
    rules: { "no-console": "off" },
  },
  prettierRecommended,
];
