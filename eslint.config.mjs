import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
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

// no-restricted-imports reads the import text as written, and never sees import() or require().
// This rule works out which file an import names, so odd spellings ("../lib/./data/db") and
// dynamic imports are caught too (T050). An address built at run time cannot be judged here, and
// neither can a require function reached another way (module.require, createRequire()).
const root = dirname(fileURLToPath(import.meta.url));
const databaseClientFile = join(root, "lib", "data", "db");
const driverFolder = join(root, "node_modules", "postgres");
const codeExtension = /\.[cm]?[jt]sx?$/;
const driverPackage = new RegExp(postgresDriver.regex);

/** Is this path inside the folder (given from the repo root)? */
function isInside(path, folder) {
  const rest = relative(join(root, folder), path);
  return rest !== "" && !rest.startsWith("..") && !isAbsolute(rest);
}

/** The file an import names, with no extension; null for a package name. */
function importedFile(specifier, fromFile) {
  let target;
  if (specifier.startsWith("@/")) target = join(root, specifier.slice(2));
  else if (specifier.startsWith(".")) target = resolve(dirname(fromFile), specifier);
  else if (isAbsolute(specifier)) target = resolve(specifier);
  else return null;
  return target.replace(codeExtension, "");
}

/** The import address, if it is fixed text. */
function fixedText(node) {
  if (node?.type === "Literal" && typeof node.value === "string") return node.value;
  if (node?.type === "TemplateLiteral" && node.expressions.length === 0) return node.quasis[0].value.cooked;
  return null;
}

const databaseBoundary = {
  meta: {
    type: "problem",
    schema: [],
    messages: { client: clientMessage, driver: postgresDriver.message },
  },
  create(context) {
    const file = context.filename;
    if (isInside(file, "scripts")) return {};
    const mayUseClient = isInside(file, join("lib", "data"));
    const mayUseDriver = file.replace(codeExtension, "") === databaseClientFile;

    function check(node, source) {
      const specifier = fixedText(source);
      if (specifier === null) return;
      const target = importedFile(specifier, file);
      // The driver by package name, or by a path into its folder.
      const isDriver =
        target === null
          ? driverPackage.test(specifier)
          : target === driverFolder || isInside(target, join("node_modules", "postgres"));
      if (isDriver && !mayUseDriver) context.report({ node, messageId: "driver" });
      else if (target === databaseClientFile && !mayUseClient) context.report({ node, messageId: "client" });
    }

    return {
      ImportDeclaration: (node) => check(node, node.source),
      ExportNamedDeclaration: (node) => node.source && check(node, node.source),
      ExportAllDeclaration: (node) => check(node, node.source),
      ImportExpression: (node) => check(node, node.source),
      CallExpression: (node) => {
        if (node.callee.type === "Identifier" && node.callee.name === "require") check(node, node.arguments[0]);
      },
    };
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    plugins: { peoplehub: { rules: { "database-boundary": databaseBoundary } } },
    rules: { "peoplehub/database-boundary": "error" },
  },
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
    // Written by the Astryx theme editor; rebuilt on every change.
    "themes/**",
    "src/themes/**",
    // Agent skills and their helper scripts; not app code.
    ".claude/**",
  ]),
]);

export default eslintConfig;
