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
 * Files not moved onto the shared parts yet. They skip the Badge, Banner and page checks. Each
 * screen group removes its own files here as it moves them. It ends empty.
 */
const NOT_YET: string[] = [
  "app/(app)/activity-log/error.tsx",
  "app/(app)/activity-log/loading.tsx",
  "app/(app)/activity-log/page.tsx",
  "app/(app)/approvals/[id]/reject/error.tsx",
  "app/(app)/approvals/[id]/reject/page.tsx",
  "app/(app)/assistant/error.tsx",
  "app/(app)/assistant/loading.tsx",
  "app/(app)/assistant/page.tsx",
  "app/(app)/error.tsx",
  "app/(app)/leave-settings/allocations/error.tsx",
  "app/(app)/leave-settings/allocations/page.tsx",
  "app/(app)/leave-settings/error.tsx",
  "app/(app)/leave-settings/holidays/[id]/edit/error.tsx",
  "app/(app)/leave-settings/holidays/[id]/edit/page.tsx",
  "app/(app)/leave-settings/holidays/[id]/remove/error.tsx",
  "app/(app)/leave-settings/holidays/[id]/remove/page.tsx",
  "app/(app)/leave-settings/holidays/new/error.tsx",
  "app/(app)/leave-settings/holidays/new/page.tsx",
  "app/(app)/leave-settings/loading.tsx",
  "app/(app)/leave-settings/page.tsx",
  "app/(app)/leave-settings/types/[id]/edit/error.tsx",
  "app/(app)/leave-settings/types/[id]/edit/page.tsx",
  "app/(app)/leave-settings/types/new/error.tsx",
  "app/(app)/leave-settings/types/new/page.tsx",
  "app/(app)/loading.tsx",
  "app/(app)/my-leave/apply/error.tsx",
  "app/(app)/my-leave/apply/page.tsx",
  "app/(app)/my-leave/error.tsx",
  "app/(app)/my-leave/loading.tsx",
  "app/(app)/my-leave/page.tsx",
  "app/(app)/my-leave/requests/[id]/cancel/error.tsx",
  "app/(app)/my-leave/requests/[id]/cancel/page.tsx",
  "app/(app)/onboarding/error.tsx",
  "app/(app)/onboarding/[id]/error.tsx",
  "app/(app)/onboarding/[id]/loading.tsx",
  "app/(app)/onboarding/[id]/page.tsx",
  "app/(app)/onboarding/loading.tsx",
  "app/(app)/onboarding/page.tsx",
  "app/(app)/people/error.tsx",
  "app/(app)/people/[id]/contact/error.tsx",
  "app/(app)/people/[id]/contact/page.tsx",
  "app/(app)/people/[id]/edit/error.tsx",
  "app/(app)/people/[id]/edit/page.tsx",
  "app/(app)/people/[id]/error.tsx",
  "app/(app)/people/[id]/exit/error.tsx",
  "app/(app)/people/[id]/exit/page.tsx",
  "app/(app)/people/[id]/leave/error.tsx",
  "app/(app)/people/[id]/leave/loading.tsx",
  "app/(app)/people/[id]/loading.tsx",
  "app/(app)/people/[id]/page.tsx",
  "app/(app)/people/loading.tsx",
  "app/(app)/people/new/error.tsx",
  "app/(app)/people/new/page.tsx",
  "app/(app)/people/page.tsx",
  "app/(app)/[...rest]/page.tsx",
  "app/sign-in/error.tsx",
  "app/sign-in/loading.tsx",
  "components/assistant/ask-panel.tsx",
  "components/leave/apply-form.tsx",
  "components/leave/request-table.tsx",
  "components/onboarding/checklist.tsx",
  "components/onboarding/complete-button.tsx",
  "components/people/employee-form.tsx",
  "components/people/profile.tsx",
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

describe("screens use the shared parts", () => {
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
      (file) => !file.imports.includes(needs[basename(file.name)]),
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

  it("NOT_YET names only files that exist", () => {
    expect(NOT_YET.filter((name) => !existsSync(join(root, name)))).toEqual([]);
  });
});
