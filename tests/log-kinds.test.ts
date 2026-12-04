import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { LOG_KINDS } from "@/lib/domain/activity";

// Every logged action is a kind the log knows (contracts/changes.md section 1, "Coverage test";
// spec FR-037; Principle V). The rules in lib/domain/ write each log entry as
// action: "<a>.<b>" (or with single quotes). If a new one is not in LOG_KINDS, the log screen
// could not filter by it, so this test fails and names the file and the action.
// The other half (every kind has a plain label) is in components/activity/text.test.ts (T031).

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DOMAIN = join(ROOT, "lib", "domain");

const CODE_FILE = /\.ts$/;
const TEST_FILE = /\.(test|type-test)\.ts$/;
/** action: '<a>.<b>' or action: "<a>.<b>". */
const LOGGED_ACTION = /\baction\s*:\s*(["'])(\w+\.\w+)\1/g;

/** Every non-test .ts file under dir, as repo paths with forward slashes. */
function domainFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return domainFiles(path);
    if (!CODE_FILE.test(entry.name) || TEST_FILE.test(entry.name)) return [];
    return [relative(ROOT, path).split(sep).join("/")];
  });
}

/** Every action written as action: '<a>.<b>' or action: "<a>.<b>" in the code. */
function loggedActions(code: string): string[] {
  return [...code.matchAll(LOGGED_ACTION)].map((match) => match[2]);
}

describe("every logged action is in LOG_KINDS", () => {
  const files = domainFiles(DOMAIN);
  const found = files.flatMap((file) =>
    loggedActions(readFileSync(join(ROOT, file), "utf8")).map((action) => ({ file, action })),
  );

  it("finds the files that write log entries", () => {
    expect(files).toContain("lib/domain/people-decisions.ts");
    expect(files).toContain("lib/domain/leave-decisions.ts");
    expect(files).toContain("lib/domain/leave-settings.ts");
    expect(files).toContain("lib/domain/onboarding.ts");
    expect(files.some((file) => TEST_FILE.test(file))).toBe(false);
  });

  it("finds a logged action in each of them", () => {
    const filesWithActions = new Set(found.map((hit) => hit.file));
    expect([...filesWithActions]).toEqual(
      expect.arrayContaining([
        "lib/domain/people-decisions.ts",
        "lib/domain/leave-decisions.ts",
        "lib/domain/leave-settings.ts",
        "lib/domain/onboarding.ts",
      ]),
    );
  });

  it("has no logged action missing from LOG_KINDS", () => {
    const missing = found
      .filter((hit) => !LOG_KINDS.includes(hit.action))
      .map((hit) => `${hit.file}: ${hit.action}`);
    expect(missing, `These logged actions are not in LOG_KINDS: ${missing.join(", ")}`).toEqual([]);
  });
});

// The scan is only as good as its reading of the code, so check it on samples.
describe("the action scan", () => {
  it.each([
    ["double quotes", 'log: { action: "leave.apply", entityType: "leave_request" }', ["leave.apply"]],
    ["single quotes", "log: { action: 'holiday.delete' }", ["holiday.delete"]],
    ["no space after the colon", 'log: { action:"employee.exit" }', ["employee.exit"]],
    ["an underscore in both halves", 'action: "leave_allocation.set"', ["leave_allocation.set"]],
    ["two in one file", 'action: "a.b",\n  action: \'c.d\'', ["a.b", "c.d"]],
  ])("finds an action in %s", (_what, code, expected) => {
    expect(loggedActions(code)).toEqual(expected);
  });

  it.each([
    ["a typed parameter", "export function can(user: PermissionUser, action: Action, target: Target) {}"],
    ["a type field", "type LogEntry = { action: string; entityType: string };"],
    ["a word with no dot", 'action: "approve"'],
    ["mismatched quotes", "action: \"leave.apply'"],
  ])("does not flag %s", (_what, code) => {
    expect(loggedActions(code)).toEqual([]);
  });
});
