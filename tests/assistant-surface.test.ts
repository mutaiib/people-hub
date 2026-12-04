import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

// What the HR assistant can reach (contracts/assistant.md §8; task T018).
// It reads files from disk, as tests/guard-coverage.test.ts does, and each check names the file
// that breaks it. The checks read whole files, comments included. Test files are not read for
// checks 3, 4 and 6, so a test may name the address or stub fetch. No .env file is ever read.

const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** Folders that hold no app code: packages, build output, git, and the planning documents. */
const SKIPPED_FOLDERS = new Set(["node_modules", ".next", ".git", "specs", ".specify", ".claude", ".delivery"]);
const CODE_FILE = /\.[cm]?[jt]sx?$/;
const TEST_FILE = /\.(test|type-test)\.[cm]?[jt]sx?$/;
/** The local settings files hold the key. This test never opens them. */
const ENV_FILE = /^\.env/;

const ASSISTANT_DIR = "lib/assistant";
const CLIENT_FILE = "lib/assistant/client.ts";
const TOOLS_FILE = "lib/assistant/tools.ts";
const CONFIG_FILE = "lib/config.ts";
const DOMAIN_FILE = "lib/domain/assistant.ts";

/** Every file under dir (a repo path), as repo paths with forward slashes. */
function filesUnder(dir: string): string[] {
  const full = join(ROOT, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full, { withFileTypes: true }).flatMap((entry) => {
    const path = posix.join(dir, entry.name);
    if (entry.isDirectory()) return SKIPPED_FOLDERS.has(entry.name) ? [] : filesUnder(path);
    if (ENV_FILE.test(entry.name)) return [];
    return [path];
  });
}

/** Every code file in the repo, outside the skipped folders. */
function repoCodeFiles(): string[] {
  return readdirSync(ROOT, { withFileTypes: true })
    .flatMap((entry) => {
      if (entry.isDirectory()) return SKIPPED_FOLDERS.has(entry.name) ? [] : filesUnder(entry.name);
      return ENV_FILE.test(entry.name) ? [] : [entry.name];
    })
    .filter((file) => CODE_FILE.test(file));
}

function read(repoPath: string): string {
  return readFileSync(join(ROOT, repoPath), "utf8");
}

const isTest = (file: string) => TEST_FILE.test(file);

/** Every module name the file imports: import, export … from, import() and require(). */
function importsOf(repoPath: string): string[] {
  return ts.preProcessFile(read(repoPath), true, true).importedFiles.map((imported) => imported.fileName);
}

/** The repo path an import points to, with no file extension; null for a package. */
function resolveImport(specifier: string, fromFile: string): string | null {
  let target: string;
  if (specifier.startsWith("@/")) target = specifier.slice(2);
  else if (specifier.startsWith("./") || specifier.startsWith("../")) {
    target = posix.join(posix.dirname(fromFile), specifier);
  } else return null;
  return posix.normalize(target).replace(CODE_FILE, "").replace(/\/$/, "");
}

/** The repo paths a file imports (packages left out). */
function localImportsOf(repoPath: string): string[] {
  return importsOf(repoPath).flatMap((specifier) => {
    const target = resolveImport(specifier, repoPath);
    return target === null ? [] : [target];
  });
}

// --- Check 1: the three tools ---------------------------------------------------------------

const TOOL_NAMES = ["get_leave_policy", "get_holidays", "get_my_leave_balances"];

/** A property of an object literal, by name. */
function propertyOf(object: ts.ObjectLiteralExpression, name: string): ts.Expression | undefined {
  for (const property of object.properties) {
    if (
      ts.isPropertyAssignment(property) &&
      (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) &&
      property.name.text === name
    ) {
      return property.initializer;
    }
  }
  return undefined;
}

function unwrap(expression: ts.Expression): ts.Expression {
  if (ts.isParenthesizedExpression(expression) || ts.isAsExpression(expression) || ts.isSatisfiesExpression(expression)) {
    return unwrap(expression.expression);
  }
  return expression;
}

/**
 * Reads TOOL_DEFS as written in the file. It must be a list written out in full, so a spread or a
 * name built at run time is reported, not trusted.
 */
function readToolDefs(repoPath: string): { names: string[]; problems: string[] } {
  const source = ts.createSourceFile(repoPath, read(repoPath), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const names: string[] = [];
  const problems: string[] = [];
  let found = false;

  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || declaration.name.text !== "TOOL_DEFS") continue;
      found = true;
      const list = declaration.initializer && unwrap(declaration.initializer);
      if (!list || !ts.isArrayLiteralExpression(list)) {
        problems.push("TOOL_DEFS is not a list written out in full");
        continue;
      }
      list.elements.forEach((element, index) => {
        const tool = unwrap(element as ts.Expression);
        if (!ts.isObjectLiteralExpression(tool)) {
          problems.push(`tool ${index + 1} is not written out in full`);
          return;
        }
        const type = propertyOf(tool, "type");
        if (!type || !ts.isStringLiteral(type) || type.text !== "function") {
          problems.push(`tool ${index + 1} has a type other than "function"`);
        }
        const fn = propertyOf(tool, "function");
        if (!fn || !ts.isObjectLiteralExpression(fn)) {
          problems.push(`tool ${index + 1} has no function written out in full`);
          return;
        }
        const name = propertyOf(fn, "name");
        if (name && ts.isStringLiteral(name)) names.push(name.text);
        else problems.push(`tool ${index + 1} has no name written as text`);

        const parameters = propertyOf(fn, "parameters");
        if (!parameters || !ts.isObjectLiteralExpression(parameters)) {
          problems.push(`tool ${index + 1} has no schema written out in full`);
          return;
        }
        const properties = propertyOf(parameters, "properties");
        if (!properties || !ts.isObjectLiteralExpression(properties)) {
          problems.push(`tool ${index + 1} has no schema properties written out in full`);
          return;
        }
        for (const property of properties.properties) {
          const key =
            ts.isPropertyAssignment(property) && (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name))
              ? property.name.text
              : null;
          if (key !== "year") problems.push(`tool ${index + 1} has the schema property ${key ?? property.getText(source)}`);
        }
      });
    }
  }
  if (!found) problems.push("TOOL_DEFS is not declared");
  return { names, problems };
}

describe("check 1: exactly three tools, each a function, with year as the only input", () => {
  it(`${TOOLS_FILE}: TOOL_DEFS has the three names, type "function" and only year`, () => {
    const { names, problems } = readToolDefs(TOOLS_FILE);
    expect(problems, `${TOOLS_FILE}: ${problems.join("; ")}`).toEqual([]);
    expect([...names].sort(), `${TOOLS_FILE}: TOOL_DEFS has the names ${names.join(", ")}`).toEqual(
      [...TOOL_NAMES].sort(),
    );
  });
});

// --- Check 2: who may import the assistant --------------------------------------------------

const ALLOWED_IMPORTERS = ["lib/assistant/", "app/(app)/assistant/", "tests/"];
/**
 * The read functions' own test sits beside them in lib/data/ (task T011). It is a test file and
 * never ships; it is left out by name only.
 */
const ALLOWED_IMPORTER_FILES = ["lib/data/assistant.test.ts"];

function isAssistantModule(target: string): boolean {
  return target === "lib/assistant" || target.startsWith("lib/assistant/") || target === "lib/data/assistant";
}

describe("check 2: only the assistant's own files import it", () => {
  const files = repoCodeFiles();

  it("finds the files to check", () => {
    expect(files).toContain("components/shell/menu.tsx");
    expect(files).toContain("lib/data/leave.ts");
    // The import reader sees the assistant's own imports, so it would see anyone else's.
    expect(localImportsOf("lib/assistant/run.ts")).toContain("lib/assistant/tools");
  });

  it("no file outside lib/assistant/, app/(app)/assistant/ and tests/ imports @/lib/assistant/ or @/lib/data/assistant", () => {
    const offenders = files
      .filter((file) => !ALLOWED_IMPORTERS.some((folder) => file.startsWith(folder)))
      .filter((file) => !ALLOWED_IMPORTER_FILES.includes(file))
      .flatMap((file) =>
        localImportsOf(file)
          .filter(isAssistantModule)
          .map((target) => `${file} imports ${target}`),
      );
    expect(offenders, `These files import the assistant: ${offenders.join(", ")}`).toEqual([]);
  });
});

// --- Check 3: no AI package, and the AI's address in one file -------------------------------

const BANNED_PACKAGES = ["openai", "@anthropic-ai/sdk", "ai"];
const BANNED_SCOPES = ["@ai-sdk/", "@langchain/"];
const AI_ADDRESS = "api.openai.com";

function isBannedPackage(name: string): boolean {
  return (
    BANNED_PACKAGES.some((banned) => name === banned || name.startsWith(`${banned}/`)) ||
    BANNED_SCOPES.some((scope) => name.startsWith(scope))
  );
}

describe("check 3: no AI package, and the AI's address only in the client", () => {
  it("package.json lists no AI package", () => {
    const manifest = JSON.parse(read("package.json")) as Record<string, Record<string, string> | undefined>;
    const names = ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"].flatMap((field) =>
      Object.keys(manifest[field] ?? {}),
    );
    expect(names).toContain("next");
    const offenders = names.filter(isBannedPackage);
    expect(offenders, `package.json lists: ${offenders.join(", ")}`).toEqual([]);
  });

  it("no file imports an AI package", () => {
    const files = repoCodeFiles().filter((file) => !isTest(file));
    expect(files).toContain(CLIENT_FILE);
    const offenders = files.flatMap((file) =>
      importsOf(file)
        .filter(isBannedPackage)
        .map((name) => `${file} imports ${name}`),
    );
    expect(offenders, `These files import an AI package: ${offenders.join(", ")}`).toEqual([]);
  });

  it(`the text ${AI_ADDRESS} appears under app/, components/, lib/ and scripts/ only in ${CLIENT_FILE}`, () => {
    const files = ["app", "components", "lib", "scripts"].flatMap(filesUnder).filter((file) => !isTest(file));
    expect(files).toContain(CLIENT_FILE);
    expect(files).toContain(CONFIG_FILE);
    // The search text is right: the client holds it.
    expect(read(CLIENT_FILE)).toContain(AI_ADDRESS);
    const offenders = files.filter((file) => file !== CLIENT_FILE && read(file).includes(AI_ADDRESS));
    expect(offenders, `These files hold ${AI_ADDRESS}: ${offenders.join(", ")}`).toEqual([]);
  });
});

// --- Check 4: the assistant reads, and never changes anything --------------------------------

const ALLOWED_DATA_MODULES = ["lib/data/assistant", "lib/data/leave"];

/** What the file imports that check 4 forbids. */
function forbiddenImports(file: string): string[] {
  return localImportsOf(file).filter(
    (target) =>
      target === "lib/data/write" ||
      posix.basename(target).endsWith("-changes") ||
      ((target === "lib/data" || target.startsWith("lib/data/")) && !ALLOWED_DATA_MODULES.includes(target)),
  );
}

const FORBIDDEN_TEXT = ["authorize(", "saveChange", ".begin("];

describe("check 4: the assistant imports no change function, makes no grant and calls only the AI", () => {
  const files = [...filesUnder(ASSISTANT_DIR).filter((file) => !isTest(file)), DOMAIN_FILE];

  it("finds the files to check", () => {
    expect(files).toEqual(
      expect.arrayContaining([CLIENT_FILE, TOOLS_FILE, "lib/assistant/run.ts", "lib/assistant/prompt.ts", DOMAIN_FILE]),
    );
    // The import reader sees the data reads tools.ts uses, so it would see a change function.
    expect(localImportsOf(TOOLS_FILE)).toEqual(expect.arrayContaining(ALLOWED_DATA_MODULES));
  });

  it("no file imports @/lib/data/write, a -changes file, or a data file other than assistant and leave", () => {
    const offenders = files.flatMap((file) => forbiddenImports(file).map((target) => `${file} imports ${target}`));
    expect(offenders, `These files import what they may not: ${offenders.join(", ")}`).toEqual([]);
  });

  it("no file contains authorize(, saveChange or .begin(", () => {
    const offenders = files.flatMap((file) =>
      FORBIDDEN_TEXT.filter((text) => read(file).includes(text)).map((text) => `${file} contains ${text}`),
    );
    expect(offenders, `These files hold what they may not: ${offenders.join(", ")}`).toEqual([]);
  });

  it(`no file other than ${CLIENT_FILE} contains fetch(`, () => {
    const offenders = files.filter((file) => file !== CLIENT_FILE && read(file).includes("fetch("));
    expect(offenders, `These files contain fetch(: ${offenders.join(", ")}`).toEqual([]);
  });

  it(`${CLIENT_FILE} contains fetch( exactly once`, () => {
    const count = read(CLIENT_FILE).split("fetch(").length - 1;
    expect(count, `${CLIENT_FILE} contains fetch( ${count} times`).toBe(1);
  });
});

// --- Check 5: the one leave read ------------------------------------------------------------

/** The names a file takes from a module, by any kind of import. "*" means the whole module. */
function namesImportedFrom(repoPath: string, module: string): string[] {
  const source = ts.createSourceFile(repoPath, read(repoPath), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const names: string[] = [];
  const pointsAt = (specifier: ts.Expression | undefined) =>
    !!specifier && ts.isStringLiteral(specifier) && resolveImport(specifier.text, repoPath) === module;

  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) && pointsAt(node.moduleSpecifier)) {
      const clause = node.importClause;
      if (!clause) names.push("*");
      else {
        if (clause.name) names.push("default");
        const bindings = clause.namedBindings;
        if (bindings && ts.isNamespaceImport(bindings)) names.push("*");
        if (bindings && ts.isNamedImports(bindings)) {
          for (const element of bindings.elements) names.push((element.propertyName ?? element.name).text);
        }
      }
    } else if (ts.isExportDeclaration(node) && pointsAt(node.moduleSpecifier)) {
      if (node.exportClause && ts.isNamedExports(node.exportClause)) {
        for (const element of node.exportClause.elements) names.push((element.propertyName ?? element.name).text);
      } else names.push("*");
    } else if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === "require")) &&
      pointsAt(node.arguments[0])
    ) {
      names.push("*");
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return names;
}

describe("check 5: the tools take only getLeaveOverview from the leave reads", () => {
  it(`${TOOLS_FILE} imports nothing from @/lib/data/leave but getLeaveOverview`, () => {
    const names = namesImportedFrom(TOOLS_FILE, "lib/data/leave");
    expect(names).toContain("getLeaveOverview");
    const offenders = names.filter((name) => name !== "getLeaveOverview");
    expect(offenders, `${TOOLS_FILE} imports from @/lib/data/leave: ${offenders.join(", ")}`).toEqual([]);
  });
});

// --- Check 6: the key's name in one file ----------------------------------------------------

const KEY_NAME = "OPENAI_API_KEY";

describe("check 6: the key's name appears only in the settings file", () => {
  it(`the text ${KEY_NAME} appears under app/, components/ and lib/ only in ${CONFIG_FILE}`, () => {
    const files = ["app", "components", "lib"].flatMap(filesUnder).filter((file) => !isTest(file));
    expect(files).toContain(CLIENT_FILE);
    // The search text is right: the settings file holds it.
    expect(read(CONFIG_FILE)).toContain(KEY_NAME);
    const offenders = files.filter((file) => file !== CONFIG_FILE && read(file).includes(KEY_NAME));
    expect(offenders, `These files hold ${KEY_NAME}: ${offenders.join(", ")}`).toEqual([]);
  });
});

// --- Check 7: the AI's text is never shown as HTML ------------------------------------------

describe("check 7: the assistant's screens show text, never HTML", () => {
  it("dangerouslySetInnerHTML appears in no file under components/assistant/ or app/(app)/assistant/", () => {
    const files = ["components/assistant", "app/(app)/assistant"].flatMap(filesUnder);
    expect(files).toEqual(expect.arrayContaining(["components/assistant/text.ts", "app/(app)/assistant/page.tsx"]));
    const offenders = files.filter((file) => read(file).includes("dangerouslySetInnerHTML"));
    expect(offenders, `These files use dangerouslySetInnerHTML: ${offenders.join(", ")}`).toEqual([]);
  });
});

// --- Check 8: server code only --------------------------------------------------------------

const SERVER_ONLY = 'import "server-only";';

describe("check 8: every file under lib/assistant/ is server code", () => {
  // The test files beside the code are not read: they run in the tests, not in the app.
  it(`every file under ${ASSISTANT_DIR}/ starts with ${SERVER_ONLY}`, () => {
    const files = filesUnder(ASSISTANT_DIR).filter((file) => !isTest(file));
    expect(files).toEqual(
      expect.arrayContaining([CLIENT_FILE, "lib/assistant/limit.ts", "lib/assistant/prompt.ts", "lib/assistant/run.ts", TOOLS_FILE]),
    );
    const offenders = files.filter((file) => !read(file).startsWith(SERVER_ONLY));
    expect(offenders, `These files do not start with ${SERVER_ONLY}: ${offenders.join(", ")}`).toEqual([]);
  });
});
