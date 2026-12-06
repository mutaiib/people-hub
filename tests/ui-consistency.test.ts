import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

// Keeps the shared screen parts in use (specs/006-ui-polish). Dates and numbers are written in one
// file; Badge and Banner are drawn by the shared parts only; every page, loading and error file
// uses a shared part.

const root = fileURLToPath(new URL("..", import.meta.url));

/**
 * Files that skip the Badge, Banner and page checks, each with its reason. Every screen has moved
 * onto the shared parts, so only a file that draws no screen is left.
 */
const NOT_YET: string[] = [
  // Shows no screen: it only calls notFound().
  "app/(app)/[...rest]/page.tsx",
  // The sign-in page uses its own split layout (components/sign-in/sign-in-layout.tsx): a picture
  // panel (a short band on a phone) that the shared WelcomePage cannot give (006 Story 11 check 5, F14).
  "app/sign-in/page.tsx",
];

/**
 * Files that still use the Astryx segmented control outside `components/ui/` (check 12: the one
 * switch is `components/ui/switch.tsx`). Each screen group clears its own file.
 */
const SWITCH_NOT_YET: string[] = [
];

/**
 * Files that still set text below 14 px outside `components/ui/` (Story 11 check 13, F32: help, error and
 * count text is 14 px or more). Each screen group clears its own file.
 */
const SMALL_TEXT_NOT_YET: string[] = [
];

const formatFile = "components/ui/format.ts";
const codeFile = /\.tsx?$/;
const testFile = /\.test\.tsx?$/;
const bannedImport = /^@astryxdesign\/core\/(Badge|Banner)$/;

function sourceFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return codeFile.test(entry.name) && !testFile.test(entry.name)
      ? [path]
      : [];
  });
}

const files = ["app", "components"]
  .flatMap((folder) => sourceFiles(join(root, folder)))
  .map((path) => {
    const text = readFileSync(path, "utf8");
    return {
      name: relative(root, path).split(sep).join("/"),
      text,
      imports: ts
        .preProcessFile(text, true, true)
        .importedFiles.map((imported) => imported.fileName),
    };
  });

const checked = files.filter((file) => !NOT_YET.includes(file.name));

/**
 * Native elements that Astryx has a component for: Button, Link, TextInput, Selector, TextArea,
 * Table and Field labels. `<form>` stays plain (Astryx says its FormLayout is only a layout), and a
 * hidden `<input>` carries a value the form posts; both are allowed (components/ui/README.md, first paragraph).
 */
const NATIVE = new Set(["button", "input", "select", "textarea", "table", "a", "label", "thead", "tbody", "tr", "td", "th"]);

function nativeTags(name: string, text: string): string[] {
  const source = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(source);
      const isHidden =
        tag === "input" &&
        node.attributes.properties.some(
          (attribute) =>
            ts.isJsxAttribute(attribute) &&
            attribute.name.getText(source) === "type" &&
            attribute.initializer !== undefined &&
            attribute.initializer.getText(source).replace(/["'{}]/g, "") === "hidden",
        );
      if (NATIVE.has(tag) && !isHidden) found.push(tag);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

/** Sizes of the Astryx `Text` and `Link` that give less than 14 px. */
const SMALL_SIZES = new Set(["4xs", "3xs", "2xs", "xs", "xsm", "sm"]);

/** True when a file sets text below 14 px: a `text-xs` class, or a Text or Link with a small `size`. */
function smallText(name: string, text: string): boolean {
  if (/\btext-(xs|\[1[0-3]px\])/.test(text)) return true;
  const source = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let found = false;
  const visit = (node: ts.Node) => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(source);
      if (tag === "Text" || tag === "Link") {
        for (const attribute of node.attributes.properties) {
          if (
            ts.isJsxAttribute(attribute) &&
            attribute.name.getText(source) === "size" &&
            attribute.initializer &&
            SMALL_SIZES.has(attribute.initializer.getText(source).replace(/["'{}]/g, ""))
          )
            found = true;
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

describe("screens use the shared parts", () => {
  it("no screen or part writes a native button, link, field or table", () => {
    const offenders = files.flatMap((file) => nativeTags(file.name, file.text).map((tag) => `${file.name}: <${tag}>`));

    expect(offenders).toEqual([]);
  });

  it("only components/ui/format.ts writes dates and numbers", () => {
    expect(files.map((file) => file.name)).toContain(formatFile);

    const offenders = files.filter(
      (file) =>
        file.name !== formatFile &&
        (file.text.includes("Intl.") || file.text.includes("toLocale")),
    );

    expect(offenders.map((file) => file.name)).toEqual([]);
  });

  it("only the shared parts import Badge or Banner", () => {
    const offenders = checked.filter(
      (file) =>
        !file.name.startsWith("components/ui/") &&
        file.imports.some((name) => bannedImport.test(name)),
    );

    expect(offenders.map((file) => file.name)).toEqual([]);
  });

  it("every page, loading and error file uses a shared part", () => {
    const needs: Record<string, string> = {
      "page.tsx": "@/components/ui/page",
      "loading.tsx": "@/components/ui/states",
      "error.tsx": "@/components/ui/states",
    };
    const isScreen = (file: { name: string }) =>
      file.name.startsWith("app/") && basename(file.name) in needs;
    expect(files.filter(isScreen).length).toBeGreaterThan(0);

    const screens = checked.filter(isScreen);

    const offenders = screens.filter(
      // A person's pages use PersonPage, which wraps Page (006 Story 11 check 37).
      (file) => !file.imports.includes(needs[basename(file.name)]) && !(basename(file.name) === "page.tsx" && file.imports.includes("@/components/people/person-page")),
    );

    expect(offenders.map((file) => file.name)).toEqual([]);
  });

  it("only the shared date field imports DateInput", () => {
    const offenders = files.filter(
      (file) =>
        file.name !== "components/ui/date-field.tsx" &&
        file.imports.some((name) => name === "@astryxdesign/core/DateInput"),
    );

    expect(offenders.map((file) => file.name)).toEqual([]);
  });

  it("the shared date field always uses the app's own calendar", () => {
    const field = files.find(
      (file) => file.name === "components/ui/date-field.tsx",
    );
    expect(field?.text).toContain('presentation="adaptive-bottom-sheet"');
    expect(field?.text).toContain('weekStartsOn="mon"');
  });

  it("every list of people can be searched", () => {
    const picker = files.find(
      (file) => file.name === "components/ui/person-picker.tsx",
    );
    expect(picker?.text).toContain("hasSearch");

    // A Selector outside components/ui whose options come from people must use PersonPicker.
    const people = /manager|actor|employee|person|people|owner|reports/i;
    const offenders = files.filter(
      (file) =>
        !file.name.startsWith("components/ui/") &&
        (file.text.match(/<Selector[\s\S]*?\/>/g) ?? []).some((element) =>
          people.test(element),
        ),
    );

    expect(offenders.map((file) => file.name)).toEqual([]);
  });

  it("only components/ui/switch.tsx imports the segmented control", () => {
    const offenders = files.filter(
      (file) =>
        !file.name.startsWith("components/ui/") &&
        !SWITCH_NOT_YET.includes(file.name) &&
        file.imports.some((name) => name === "@astryxdesign/core/SegmentedControl"),
    );

    expect(offenders.map((file) => file.name)).toEqual([]);
  });

  // 006 spec check 35 (owner, 5 Dec 2026): tabs for a page's main sections come from one part,
  // components/ui/page-tabs.tsx, which keeps the tab in the address; Switch is for views inside one.
  it("only components/ui/ imports the Astryx tab list", () => {
    const offenders = files.filter(
      (file) => !file.name.startsWith("components/ui/") && file.imports.some((name) => name === "@astryxdesign/core/TabList"),
    );

    expect(offenders.map((file) => file.name)).toEqual([]);
  });

  it("no text is set below 14 px", () => {
    const offenders = files
      .filter((file) => !SMALL_TEXT_NOT_YET.includes(file.name))
      .filter((file) => smallText(file.name, file.text));

    expect(offenders.map((file) => file.name)).toEqual([]);
  });

  // 006 critique, check 15: a field's error sits in a line kept under every field, so Send never moves. Each field keeps 34 px under it (owner audit, 6 Dec 2026).
  it("every form field keeps a line for its error, and the date and info buttons are 24 px", () => {
    const css = readFileSync(join(root, "app/globals.css"), "utf8");
    expect(css).toMatch(/form \.astryx-field \{[^}]*padding-bottom: 2\.125rem/);
    expect(css).toMatch(/form \.astryx-field:has\([^)]*\) \{ padding-bottom: 0; \}/);
    expect(css).toMatch(/\[data-variant="attached"\]\[data-type\][^{]*\{[^}]*min-height: 1\.125rem/);
    expect(css).toMatch(/button\[aria-label="Open calendar"\] \{[^}]*min-height: 1\.5rem/);
    const dateField = readFileSync(join(root, "components/ui/date-field.tsx"), "utf8");
    expect(dateField).toContain("button.title = hint");
  });

  it("NOT_YET names only files that exist", () => {
    for (const list of [NOT_YET, SWITCH_NOT_YET, SMALL_TEXT_NOT_YET]) {
      expect(list.filter((name) => !existsSync(join(root, name)))).toEqual([]);
    }
  });
});
