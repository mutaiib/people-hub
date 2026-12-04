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
/** The one maker of an employee, leave request or task target, and the file where the Target type is written. */
const SKIPPED_FILES = ["lib/auth/guard.ts", "lib/types.ts"];
/** A hand-made employee target, in any quote style. */
const HAND_MADE_TARGET = /kind\s*:\s*["'`]employee["'`]/;
/** A hand-made leave request target, in any quote style (003: only leaveRequestTarget() makes one). */
const HAND_MADE_REQUEST_TARGET = /kind\s*:\s*["'`]leave_request["'`]/;
/** A hand-made task target, in any quote style (004: only onboardingTaskTarget() and the filters make one). */
const HAND_MADE_TASK_TARGET = /kind\s*:\s*["'`]onboarding_task["'`]/;

/**
 * The data functions about one person. Each file is always checked, so a missing one fails
 * instead of being skipped (amendment B2: T028 for people.ts, T033 for people-changes.ts).
 */
const PER_PERSON_FILES = [
  "lib/data/people.ts",
  "lib/data/people-changes.ts",
  "lib/data/leave.ts",
  "lib/data/leave-changes.ts",
  "lib/data/onboarding.ts",
  "lib/data/onboarding-changes.ts",
  "lib/data/home.ts",
  "lib/data/activity.ts",
  "lib/data/assistant.ts",
];
/**
 * 003 adds requestId: a data function about one request gets its id from grantedLeaveRequestId().
 * 004 adds taskId: a data function about one task gets its id from grantedTaskId().
 * 005 adds userId and email: no function under lib/assistant/ or in lib/data/assistant.ts takes a
 * person (contracts/permissions.md). No per-person file above has a parameter with either name.
 */
const ID_PARAMETERS = new Set(["employeeId", "managerId", "requestId", "taskId", "userId", "email"]);

/** 005: every non-test .ts file under this folder is checked, if the folder exists. */
const ASSISTANT_DIR = "lib/assistant";
/**
 * The assistant's files, from T018 on. Each must exist, so a deleted or renamed one fails instead
 * of dropping out of the folder check below (contracts/permissions.md).
 */
const ASSISTANT_FILES = [
  "lib/assistant/client.ts",
  "lib/assistant/limit.ts",
  "lib/assistant/prompt.ts",
  "lib/assistant/run.ts",
  "lib/assistant/tool-core.ts",
  "lib/assistant/tools.ts",
];
/**
 * The one exception, by name: tryTake(userId, nowMs) in lib/assistant/limit.ts counts questions and
 * reads no data (contracts/permissions.md).
 */
const ASSISTANT_EXCEPTION = { file: "lib/assistant/limit.ts", functionName: "tryTake" };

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

/**
 * The names a parameter binds or reads. A plain parameter gives its own name. A destructured one
 * gives the local name of each element, at any depth, and also the property name it reads:
 * ({ employeeId }) and ({ id: employeeId }) give employeeId (amendment B2), and so does
 * ({ employeeId: id }), because the caller still passes an employee id (amendment B5).
 */
function boundNames(name: ts.BindingName): string[] {
  if (ts.isIdentifier(name)) return [name.text];
  return name.elements.flatMap((element) => {
    if (ts.isOmittedExpression(element)) return [];
    const property = element.propertyName;
    const propertyNames =
      property && (ts.isIdentifier(property) || ts.isStringLiteral(property)) ? [property.text] : [];
    return [...propertyNames, ...boundNames(element.name)];
  });
}

/** "name(param)" for each exported function in the file with a parameter that binds or reads an id name above. */
function idParameters(repoPath: string): string[] {
  return idParametersIn(repoPath, read(repoPath));
}

/** The same, for source text. The scanner's own tests call this directly. */
function idParametersIn(fileName: string, text: string): string[] {
  const source = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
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
        .filter((parameter) => boundNames(parameter.name).some((name) => ID_PARAMETERS.has(name)))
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

  it('no file under app/ or lib/ writes kind: "leave_request" by hand (003)', () => {
    const offenders = files.filter((file) => HAND_MADE_REQUEST_TARGET.test(read(file)));
    expect(offenders, `These files make a leave request target by hand: ${offenders.join(", ")}`).toEqual([]);
  });

  it('no file under app/ or lib/ writes kind: "onboarding_task" by hand (004)', () => {
    const offenders = files.filter((file) => HAND_MADE_TASK_TARGET.test(read(file)));
    expect(offenders, `These files make a task target by hand: ${offenders.join(", ")}`).toEqual([]);
  });
});

describe("the id-parameter scanner", () => {
  const scan = (text: string) => idParametersIn("scanner-check.ts", text);

  it("catches a plain parameter named employeeId or managerId", () => {
    expect(scan("export function a(grant: Grant, employeeId: string) {}")).toEqual(["a(employeeId)"]);
    expect(scan("export const b = async (grant: Grant, managerId: string) => {};")).toEqual(["b(managerId)"]);
  });

  it("catches ({ employeeId }) and ({ managerId }), destructured by name (amendment B2)", () => {
    expect(scan("export function a(grant: Grant, { employeeId }: { employeeId: string }) {}")).toEqual([
      "a({ employeeId })",
    ]);
    expect(scan("export const b = async (grant: Grant, { managerId }: Input) => {};")).toEqual([
      "b({ managerId })",
    ]);
  });

  it("catches ({ id: employeeId }) and ({ id: managerId }), destructured under another name (amendment B2)", () => {
    expect(scan("export function a(grant: Grant, { id: employeeId }: Input) {}")).toEqual([
      "a({ id: employeeId })",
    ]);
    expect(scan("export async function b(grant: Grant, { id: managerId = null }: Input) {}")).toEqual([
      "b({ id: managerId = null })",
    ]);
  });

  it("catches ({ employeeId: id }), destructured by the property name (amendment B5)", () => {
    expect(scan("export function a(grant: Grant, { employeeId: id }: Input) {}")).toEqual([
      "a({ employeeId: id })",
    ]);
  });

  it("catches ({ managerId: m }), destructured by the property name (amendment B5)", () => {
    expect(scan("export const b = async (grant: Grant, { managerId: m }: Input) => {};")).toEqual([
      "b({ managerId: m })",
    ]);
  });

  it("catches the names inside nested and array patterns (amendment B2)", () => {
    expect(scan("export function a(grant: Grant, { person: { id: employeeId } }: Input) {}")).toEqual([
      "a({ person: { id: employeeId } })",
    ]);
    expect(scan("export function b(grant: Grant, [, managerId]: string[]) {}")).toEqual(["b([, managerId])"]);
    expect(scan("export function c(grant: Grant, { rows: [{ employeeId }] }: Input) {}")).toEqual([
      "c({ rows: [{ employeeId }] })",
    ]);
  });

  // 003: a data function about one request takes no request id either (contracts/permissions.md).
  it("catches a plain parameter named requestId (003)", () => {
    expect(scan("export function a(grant: Grant, requestId: string) {}")).toEqual(["a(requestId)"]);
    expect(scan("export const b = async (grant: Grant, requestId: string) => {};")).toEqual(["b(requestId)"]);
  });

  it("catches ({ requestId }) and ({ id: requestId }), destructured (003)", () => {
    expect(scan("export function a(grant: Grant, { requestId }: { requestId: string }) {}")).toEqual([
      "a({ requestId })",
    ]);
    expect(scan("export async function b(grant: Grant, { id: requestId }: Input) {}")).toEqual([
      "b({ id: requestId })",
    ]);
  });

  it("catches ({ requestId: id }), destructured by the property name (003)", () => {
    expect(scan("export const a = async (grant: Grant, { requestId: id }: Input) => {};")).toEqual([
      "a({ requestId: id })",
    ]);
    expect(scan("export function b(grant: Grant, { request: { requestId: r } }: Input) {}")).toEqual([
      "b({ request: { requestId: r } })",
    ]);
  });

  // 004: a data function about one task takes no task id either (contracts/permissions.md).
  it("catches a plain parameter named taskId (004)", () => {
    expect(scan("export function a(grant: Grant, taskId: string) {}")).toEqual(["a(taskId)"]);
    expect(scan("export const b = async (grant: Grant, taskId: string) => {};")).toEqual(["b(taskId)"]);
  });

  it("catches ({ taskId }) and ({ id: taskId }), destructured (004)", () => {
    expect(scan("export function a(grant: Grant, { taskId }: { taskId: string }) {}")).toEqual(["a({ taskId })"]);
    expect(scan("export async function b(grant: Grant, { id: taskId }: Input) {}")).toEqual([
      "b({ id: taskId })",
    ]);
  });

  it("catches ({ taskId: id }), destructured by the property name (004)", () => {
    expect(scan("export const a = async (grant: Grant, { taskId: id }: Input) => {};")).toEqual([
      "a({ taskId: id })",
    ]);
  });

  // 005: no function under lib/assistant/ or in lib/data/assistant.ts takes a person, so a user id
  // or an email is an id parameter too (contracts/permissions.md).
  it("catches a plain parameter named userId (005)", () => {
    expect(scan("export function a(grant: Grant, userId: string) {}")).toEqual(["a(userId)"]);
    expect(scan("export const b = async (grant: Grant, userId: string) => {};")).toEqual(["b(userId)"]);
  });

  it("catches ({ userId }), ({ id: userId }) and ({ userId: id }), destructured (005)", () => {
    expect(scan("export function a(grant: Grant, { userId }: { userId: string }) {}")).toEqual(["a({ userId })"]);
    expect(scan("export async function b(grant: Grant, { id: userId }: Input) {}")).toEqual([
      "b({ id: userId })",
    ]);
    expect(scan("export const c = async (grant: Grant, { userId: id }: Input) => {};")).toEqual([
      "c({ userId: id })",
    ]);
  });

  it("catches a plain parameter named email (005)", () => {
    expect(scan("export function a(grant: Grant, email: string) {}")).toEqual(["a(email)"]);
    expect(scan("export const b = async (grant: Grant, email: string) => {};")).toEqual(["b(email)"]);
  });

  it("catches ({ email }), ({ address: email }) and ({ email: e }), destructured (005)", () => {
    expect(scan("export function a(grant: Grant, { email }: { email: string }) {}")).toEqual(["a({ email })"]);
    expect(scan("export async function b(grant: Grant, { address: email }: Input) {}")).toEqual([
      "b({ address: email })",
    ]);
    expect(scan("export const c = async (grant: Grant, { email: e }: Input) => {};")).toEqual([
      "c({ email: e })",
    ]);
  });

  it("lets through other names and functions that are not exported", () => {
    expect(scan("export function a(grant: Grant, { id }: Input, [first]: string[]) {}")).toEqual([]);
    expect(scan("function b({ employeeId }: Input) {}")).toEqual([]);
  });
});

describe("a data function about one person takes no id", () => {
  for (const file of PER_PERSON_FILES) {
    it(`${file}: no exported function has a parameter named employeeId or managerId`, () => {
      expect(existsSync(join(ROOT, file)), `${file} is missing`).toBe(true);
      const offenders = idParameters(file);
      expect(offenders, `${file} has id parameters: ${offenders.join(", ")}`).toEqual([]);
    });
  }
});

describe("no function under lib/assistant/ takes a person (005)", () => {
  for (const file of ASSISTANT_FILES) {
    it(`${file} exists`, () => {
      expect(existsSync(join(ROOT, file)), `${file} is missing`).toBe(true);
    });
  }

  it("no exported function has a parameter named employeeId, managerId, taskId, requestId, userId or email", () => {
    const dir = join(ROOT, ASSISTANT_DIR);
    const files = existsSync(dir)
      ? codeFiles(dir).filter((file) => file.endsWith(".ts") && !TEST_FILE.test(file))
      : [];
    const offenders = files.flatMap((file) =>
      idParameters(file)
        .filter(
          (found) =>
            !(file === ASSISTANT_EXCEPTION.file && found.startsWith(`${ASSISTANT_EXCEPTION.functionName}(`)),
        )
        .map((found) => `${file}: ${found}`),
    );
    expect(offenders, `These functions take a person: ${offenders.join(", ")}`).toEqual([]);
  });
});
