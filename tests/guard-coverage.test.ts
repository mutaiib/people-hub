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

const GUARDED_NAMES = new Set(["page.tsx", "route.ts", "actions.ts"]);

/** Every page.tsx, route.ts and actions.ts under app/, as repo paths with forward slashes. */
function guardedFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return guardedFiles(path);
    if (!GUARDED_NAMES.has(entry.name)) return [];
    return [relative(ROOT, path).split(sep).join("/")];
  });
}

function read(repoPath: string): string {
  return readFileSync(join(ROOT, repoPath), "utf8");
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const FILES = guardedFiles(APP);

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
