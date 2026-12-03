import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));

const skippedFolders = new Set(["node_modules", ".next", "specs", ".specify", ".claude", ".git"]);
const codeFile = /\.[cm]?[jt]sx?$/;
// Code and settings. Documents are not source, and the local .env files are not in the repo.
const sourceFile = /(\.([cm]?[jt]sx?|jsonc?|css|sql|sh|ya?ml|toml)|^\.env\.example)$/;
// Written in two parts, so this file does not find itself.
const publicPrefix = "NEXT_" + "PUBLIC_";
const serverOnlyImport = /^@\/lib\/(data|auth)(\/|$)/;
const clientDirective = /["']use client["']/;

function sourceFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return skippedFolders.has(entry.name) ? [] : sourceFiles(path);
    return sourceFile.test(entry.name) ? [path] : [];
  });
}

const files = sourceFiles(root).map((path) => ({
  name: relative(root, path).split(sep).join("/"),
  text: readFileSync(path, "utf8"),
}));

describe("nothing secret can reach the browser", () => {
  it(`no source file mentions ${publicPrefix}`, () => {
    expect(files.map((file) => file.name)).toContain("lib/config.ts");

    const offenders = files.filter((file) => file.text.includes(publicPrefix));

    expect(offenders.map((file) => file.name)).toEqual([]);
  });

  it("no component or client file imports from lib/data or lib/auth", () => {
    const browserFiles = files.filter(
      (file) =>
        codeFile.test(file.name) &&
        (file.name.startsWith("components/") || clientDirective.test(file.text)),
    );
    expect(browserFiles.map((file) => file.name)).toContain("components/shell/menu.tsx");

    const offenders = browserFiles.flatMap((file) =>
      ts
        .preProcessFile(file.text, true, true)
        .importedFiles.filter((imported) => serverOnlyImport.test(imported.fileName))
        .map((imported) => `${file.name} imports ${imported.fileName}`),
    );

    expect(offenders).toEqual([]);
  });
});
