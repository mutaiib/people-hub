import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

// Where a person's id comes from (contracts/changes.md section 5, "Coverage test").
// can() trusts the managerId in an employee target, so only employeeTarget() in lib/auth/guard.ts
// makes one. And a data function about one person takes no id: it gets the id from the grant with
// grantedEmployeeId(), so a grant for one person can't be used on another.

const ROOT = fileURLToPath(new URL("..", import.meta.url));

const CODE_FILE = /\.tsx?$/;
const TEST_FILE = /\.(test|type-test)\.tsx?$/;
/** The one maker of an employee target, and the file where the Target type is written. */
const SKIPPED_FILES = ["lib/auth/guard.ts", "lib/types.ts"];
/** A hand-made employee target, in any quote style. */
const HAND_MADE_TARGET = /kind\s*:\s*["'`]employee["'`]/;

/**
 * The data functions about one person. A file marked `mustExist` is always checked, so a missing
 * one fails instead of being skipped. One not yet written is checked once it exists: T033 marks
 * people-changes.ts (amendment B2).
 */
const PER_PERSON_FILES = [
  { file: "lib/data/people.ts", mustExist: true },
  { file: "lib/data/people-changes.ts", mustExist: false },
];
const ID_PARAMETERS = new Set(["employeeId", "managerId"]);

/** Every code file under dir, as repo paths with forward slashes. */
function codeFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return codeFiles(path);
    if (!CODE_FILE.test(entry.name)) return [];
    return [relative(ROOT, path).split(sep).join("/")];
  });
}

function read(repoPath: string): string {
  return readFileSync(join(ROOT, repoPath), "utf8");
}

function hasModifier(node: ts.Node, kind: ts.SyntaxKind): boolean {
  return ts.canHaveModifiers(node) && (ts.getModifiers(node) ?? []).some((m) => m.kind === kind);
}

/** The function an expression holds, also when it is wrapped, as in cache(async (...) => ...). */
function functionIn(expression: ts.Expression): ts.SignatureDeclaration | null {
  if (ts.isArrowFunction(expression) || ts.isFunctionExpression(expression)) return expression;
  if (ts.isParenthesizedExpression(expression) || ts.isAsExpression(expression) || ts.isSatisfiesExpression(expression)) {
    return functionIn(expression.expression);
  }
  if (ts.isCallExpression(expression)) {
    for (const argument of expression.arguments) {
      const found = functionIn(argument);
      if (found) return found;
    }
  }
  return null;
}

/** "name(param)" for each exported function in the file with a parameter named employeeId or managerId. */
function idParameters(repoPath: string): string[] {
  const source = ts.createSourceFile(repoPath, read(repoPath), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const functions: { name: string; node: ts.SignatureDeclaration; exported: boolean }[] = [];
  const exportedNames = new Set<string>();

  for (const statement of source.statements) {
    const exported = hasModifier(statement, ts.SyntaxKind.ExportKeyword);
    if (ts.isFunctionDeclaration(statement)) {
      functions.push({ name: statement.name?.text ?? "default", node: statement, exported });
    } else if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        const node = declaration.initializer && functionIn(declaration.initializer);
        if (node && ts.isIdentifier(declaration.name)) {
          functions.push({ name: declaration.name.text, node, exported });
        }
      }
    } else if (ts.isExportAssignment(statement)) {
      // export default <function>, or export default <name>
      const node = functionIn(statement.expression);
      if (node) functions.push({ name: "default", node, exported: true });
      if (ts.isIdentifier(statement.expression)) exportedNames.add(statement.expression.text);
    } else if (ts.isExportDeclaration(statement) && !statement.moduleSpecifier && statement.exportClause) {
      // export { a, b as c }
      if (ts.isNamedExports(statement.exportClause)) {
        for (const element of statement.exportClause.elements) {
          exportedNames.add((element.propertyName ?? element.name).text);
        }
      }
    }
  }

  return functions
    .filter((fn) => fn.exported || exportedNames.has(fn.name))
    .flatMap((fn) =>
      fn.node.parameters
        .filter((parameter) => ts.isIdentifier(parameter.name) && ID_PARAMETERS.has(parameter.name.text))
        .map((parameter) => `${fn.name}(${parameter.name.getText(source)})`),
    );
}

describe("an employee target is made only by employeeTarget()", () => {
  const files = ["app", "lib"]
    .flatMap((dir) => codeFiles(join(ROOT, dir)))
    .filter((file) => !SKIPPED_FILES.includes(file) && !TEST_FILE.test(file));

  it("finds the files to check", () => {
    expect(files).toContain("lib/data/employees.ts");
    expect(files).toContain("app/(app)/people/page.tsx");
  });

  it('no file under app/ or lib/ writes kind: "employee" by hand', () => {
    const offenders = files.filter((file) => HAND_MADE_TARGET.test(read(file)));
    expect(offenders, `These files make an employee target by hand: ${offenders.join(", ")}`).toEqual([]);
  });
});

describe("a data function about one person takes no id", () => {
  for (const { file, mustExist } of PER_PERSON_FILES) {
    it.skipIf(!mustExist && !existsSync(join(ROOT, file)))(
      `${file}: no exported function has a parameter named employeeId or managerId`,
      () => {
        expect(existsSync(join(ROOT, file)), `${file} is missing`).toBe(true);
        const offenders = idParameters(file);
        expect(offenders, `${file} has id parameters: ${offenders.join(", ")}`).toEqual([]);
      },
    );
  }
});
