import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Only lib/data/ reaches the database (research.md section 3).
// The patterns match the import text, not the file it points to, so they list each way to
// write the path to lib/data/db.ts: with or without a file extension.
const extension = "(\\.[cm]?[jt]sx?)?";
const clientMessage = "Only lib/data/ and scripts/ may import the database client.";
// The package itself or any file inside it ("postgres/...").
const postgresDriver = {
  regex: "^postgres(/.*)?$",
  message: "Only lib/data/db.ts and scripts/ may import the database driver.",
};
// From anywhere: "@/lib/data/db", or a relative path through lib/ ("../lib/data/db").
const databaseClient = {
  regex: `^(@/|(\\.\\.?/)+)lib/data/db${extension}$`,
  message: clientMessage,
};
// From inside lib/, a relative path can skip "lib/": "./data/db", "../data/db".
// "./db" and "../db" reach lib/data/db.ts only from inside lib/data/, so they stay allowed.
const databaseClientFromLib = {
  regex: `^(\\.\\.?/)+data/db${extension}$`,
  message: clientMessage,
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // A later block replaces this rule's options for its files, so each one lists what stays banned.
  {
    rules: {
      "no-restricted-imports": ["error", { patterns: [postgresDriver, databaseClient] }],
    },
  },
  {
    files: ["lib/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [postgresDriver, databaseClient, databaseClientFromLib] },
      ],
    },
  },
  {
    files: ["lib/data/**"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [postgresDriver] }],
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
