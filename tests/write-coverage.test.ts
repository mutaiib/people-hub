import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

// Every write goes through saveChange (contracts/changes.md section 1, "Coverage test"; FR-034).
// So only lib/data/write.ts opens a transaction, and no sql`...` template inserts, updates or
// deletes: those queries run with the tx handle saveChange gives. scripts/ is not scanned: the
// seed is not an app write path.

const ROOT = fileURLToPath(new URL("..", import.meta.url));

const CODE_FILE = /\.tsx?$/;
const TEST_FILE = /\.(test|type-test)\.tsx?$/;
/** The one file that may open a transaction. */
const WRITE_FILE = "lib/data/write.ts";
const BEGIN = ".begin(";

/** A write statement, in any letter case, across any spaces and line breaks. */
const WRITE_STATEMENT = [
  /\binsert\s+into\b/i,
  // "update <table> set", also "update only <table> set" and "update <table> [as] <alias> set".
  /\bupdate\s+(?:only\s+)?[^\s;]+(?:\s+(?:as\s+)?\w+)?\s+set\b/i,
  /\bdelete\s+from\b/i,
];

// What stands in for each ${...} when a template is read, so "update ${table} set" still matches.
const PLACEHOLDER = " value ";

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

/** Is the template's tag the shared client: sql`...`, sql<Row[]>`...` or something.sql`...`? */
function isSqlTag(tag: ts.Expression): boolean {
  if (ts.isIdentifier(tag)) return tag.text === "sql";
  if (ts.isPropertyAccessExpression(tag)) return tag.name.text === "sql";
  if (ts.isParenthesizedExpression(tag) || ts.isNonNullExpression(tag)) return isSqlTag(tag.expression);
  return false;
}

/** The text of a template, with a placeholder for each ${...}. */
function templateText(template: ts.TemplateLiteral): string {
  if (ts.isNoSubstitutionTemplateLiteral(template)) return template.text;
  return [template.head.text, ...template.templateSpans.map((span) => span.literal.text)].join(PLACEHOLDER);
}

/** The text of every sql`...` template in the code that inserts, updates or deletes. */
function writesInSqlTemplates(fileName: string, code: string): string[] {
  const kind = fileName.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const source = ts.createSourceFile(fileName, code, ts.ScriptTarget.Latest, true, kind);
  const found: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isTaggedTemplateExpression(node) && isSqlTag(node.tag)) {
      const text = templateText(node.template);
      if (WRITE_STATEMENT.some((pattern) => pattern.test(text))) found.push(text.trim());
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

describe("only saveChange writes", () => {
  const files = ["app", "lib"].flatMap((dir) => codeFiles(join(ROOT, dir))).filter((file) => !TEST_FILE.test(file));

  it("finds the files to check", () => {
    expect(files).toContain(WRITE_FILE);
    expect(files).toContain("lib/data/employees.ts");
    expect(files).toContain("app/(app)/people/page.tsx");
  });

  it(`no file but ${WRITE_FILE} opens a transaction with .begin(`, () => {
    const offenders = files.filter((file) => file !== WRITE_FILE && read(file).includes(BEGIN));
    expect(offenders, `These files open a transaction outside saveChange: ${offenders.join(", ")}`).toEqual([]);
  });

  it("no sql`...` template inserts, updates or deletes (writes use the tx handle)", () => {
    const offenders = files.filter((file) => writesInSqlTemplates(file, read(file)).length > 0);
    expect(offenders, `These files write with sql\`...\` instead of tx: ${offenders.join(", ")}`).toEqual([]);
  });
});

// The scan is only as good as its reading of a template, so it must see past the usual spellings.
describe("the sql`...` scan", () => {
  it.each([
    ["an update", "sql`update employees set phone = null`"],
    ["an insert", "sql`insert into employees (id) values (${id})`"],
    ["a delete", "sql`delete from employees where id = ${id}`"],
    ["upper case", "sql`UPDATE employees SET phone = NULL`"],
    ["mixed case", "sql`Delete From employees`"],
    ["a typed template", "sql<Row[]>`update employees set phone = null returning id`"],
    ["a template over several lines", "sql`\n  update employees\n  set phone = null\n  where id = ${id}\n`"],
    ["a table name given as a value", "sql`update ${sql(table)} set phone = null`"],
    ["a quoted table name and an alias", 'sql`update "employees" as e set phone = null`'],
    ["a template inside another", "sql`select 1 from (${sql`delete from employees`}) x`"],
    ["the client reached through an object", "db.sql`insert into employees (id) values (1)`"],
    ["a template inside a function", "export async function f() { await sql`delete from employees`; }"],
  ])("finds %s", (_what, code) => {
    expect(writesInSqlTemplates("sample.ts", code)).toHaveLength(1);
  });

  it.each([
    ["a write with the tx handle", "tx`insert into activity_log (action) values (${action})`"],
    ["a typed write with the tx handle", "tx<Row[]>`update employees set phone = null`"],
    ["a read", "sql<Row[]>`select id, updated_at from employees where deleted_from = ${d}`"],
    ["a row lock", "sql`select id from employees for update`"],
    ["the words outside a template", "// update employees set phone = null\nconst a = 'delete from x';"],
    ["a plain template with no tag", "const a = `insert into employees`;"],
  ])("does not flag %s", (_what, code) => {
    expect(writesInSqlTemplates("sample.ts", code)).toEqual([]);
  });

  it("reads .tsx files", () => {
    const code = "export function A() { void sql`delete from employees`; return <div />; }";
    expect(writesInSqlTemplates("sample.tsx", code)).toHaveLength(1);
  });
});
