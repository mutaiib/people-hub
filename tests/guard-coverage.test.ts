import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { SECTIONS } from "@/lib/domain/sections";

// Every page, server action and route handler under app/ calls the guard (research.md section 3,
// FR-009, FR-014). Only the public list may skip it.

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const APP = join(ROOT, "app");

/** The only files that may run without a signed-in person (contracts/routes.md). */
const PUBLIC_FILES = ["app/sign-in/page.tsx", "app/sign-in/actions.ts", "app/api/status/route.ts"];

// Pages and route handlers in any file type Next.js serves, and the server action files.
const GUARDED_NAME = /^((page|route)\.[jt]sx?|actions\.ts)$/;
const CODE_FILE = /\.[cm]?[jt]sx?$/;
// A "use server" directive, at the top of a file or inside a function, on its own line or not.
// Each one makes a server action: an address anyone can post to, whatever page it sits in.
// It is found at the start of a line or just after "{" or ";". A false match only fails the test.
const USE_SERVER = /(^|[{;])\s*["']use server["']/m;

/** Every file under dir whose name matches, as repo paths with forward slashes. */
function filesNamed(dir: string, name: RegExp): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return filesNamed(path, name);
    if (!name.test(entry.name)) return [];
    return [relative(ROOT, path).split(sep).join("/")];
  });
}

function read(repoPath: string): string {
  return readFileSync(join(ROOT, repoPath), "utf8");
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const FILES = filesNamed(APP, GUARDED_NAME);

describe("guard coverage", () => {
  it("finds the pages to check", () => {
    expect(FILES.length).toBeGreaterThan(0);
  });

  it("every page, action and route outside the public list calls authorize( or requireUser(", () => {
    const unguarded = FILES.filter(
      (file) =>
        !PUBLIC_FILES.includes(file) &&
        !read(file).includes("authorize(") &&
        !read(file).includes("requireUser("),
    );
    expect(unguarded, `These files call neither authorize( nor requireUser(: ${unguarded.join(", ")}`).toEqual(
      [],
    );
  });

  // The check above reads whole files. A server action written inside a page or a component would
  // pass it on the page's own authorize( call, so server actions may live only in actions.ts (T050).
  it('"use server" appears only in app/**/actions.ts, so the check above sees every server action', () => {
    const misplaced = ["app", "components", "lib"]
      .flatMap((dir) => filesNamed(join(ROOT, dir), CODE_FILE))
      .filter((file) => USE_SERVER.test(read(file)))
      .filter((file) => !(file.startsWith("app/") && file.endsWith("/actions.ts")));
    expect(misplaced, `Server actions outside app/**/actions.ts: ${misplaced.join(", ")}`).toEqual([]);
  });

  // The search above is only as good as this pattern, so it must find every way Next.js accepts.
  it.each([
    ["at the top of a file", `"use server";\nexport async function a() {}`],
    ["without a semicolon, single quotes", `'use server'\nexport async function a() {}`],
    ["on its own line inside a function", `async function a() {\n  "use server";\n}`],
    ["inside a one-line function", `export async function a() { "use server"; return 1; }`],
    ["followed by a comment", `"use server" // the actions\nexport async function a() {}`],
  ])('finds a "use server" directive %s', (_where, code) => {
    expect(USE_SERVER.test(code)).toBe(true);
  });
});

describe("every menu section has a guarded page", () => {
  it.each(SECTIONS.map((section) => [section.id, section.href] as const))(
    "%s has a page at %s that calls authorize('section.view' with its id",
    (id, href) => {
      const file = `app/(app)${href === "/" ? "" : href}/page.tsx`;
      expect(existsSync(join(ROOT, file)), `${file} is missing`).toBe(true);

      // authorize("section.view", { kind: "section", section: "<id>" }), either quote style.
      const call = new RegExp(
        `authorize\\(\\s*["']section\\.view["']\\s*,[^)]*section:\\s*["']${escapeRegExp(id)}["']`,
      );
      expect(call.test(read(file)), `${file} does not call authorize('section.view' for ${id}`).toBe(
        true,
      );
    },
  );
});
