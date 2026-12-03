import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Only lib/data/ reaches the database (research.md section 3).
const postgresDriver = {
  name: "postgres",
  message: "Only lib/data/db.ts and scripts/ may import the database driver.",
};
const databaseClient = {
  name: "@/lib/data/db",
  message: "Only lib/data/ and scripts/ may import the database client.",
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // A later block replaces this rule's options for its files, so each one lists what stays banned.
  {
    rules: {
      "no-restricted-imports": ["error", { paths: [postgresDriver, databaseClient] }],
    },
  },
  {
    files: ["lib/data/**"],
    rules: {
      "no-restricted-imports": ["error", { paths: [postgresDriver] }],
    },
  },
  {
    files: ["lib/data/db.ts", "scripts/**"],
    rules: {
      "no-restricted-imports": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
