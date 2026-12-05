"use client";

import { useEffect, useRef, useState } from "react";
import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { DIRECTORY_TEXT, STATUS_LABELS } from "@/components/people/text";
import { useViewChange, ViewLinks } from "@/components/ui/view-change";
import type { EmployeeStatus } from "@/lib/types";

type Props = {
  departments: { id: string; name: string; count: number }[];
  q: string | null;
  departmentId: string | null;
  status: EmployeeStatus | null;
  isFiltered: boolean;
  /** The List | Org chart switch, shown at the right end of the search row. */
  viewSwitch?: React.ReactNode;
};

/** How long typing must pause before the list narrows. */
const PAUSE_MS = 250;

// "Current" is the opening choice: no status in the address (Onboarding and Active). Exited is its own choice.
const STATUS_OPTIONS = [
  { value: "", label: DIRECTORY_TEXT.statusCurrent },
  { value: "onboarding", label: STATUS_LABELS.onboarding },
  { value: "active", label: STATUS_LABELS.active },
  { value: "exited", label: STATUS_LABELS.exited },
];

/**
 * Search, status and the department chips. Everything lives in the page address
 * (/people?q=&department=&status=). Typing narrows the list after a short pause and replaces the
 * address, so the field keeps focus and Back does not step through each letter. A filter change
 * starts again at page 1. Nothing above the list changes size: the clear button keeps its place,
 * and on a phone the department and status sit behind one Filters button.
 */
export function DirectoryFilters({ departments, q, departmentId, status, isFiltered, viewSwitch }: Props) {
  const [search, setSearch] = useState(q ?? "");
  // Search and the filters change the list in place; the list dims while it loads (check 35).
  // The search field shows its own spinner only for a search.
  const { go: searchFor, isPending: isSearching } = useViewChange();
  const { go: filter } = useViewChange();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  // The search the address holds because of this field, so a late answer never resets what was typed.
  const sent = useRef(q ?? "");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Back or a link changed the search: show it.
  useEffect(() => {
    if ((q ?? "") !== sent.current) {
      sent.current = q ?? "";
      setSearch(q ?? "");
    }
  }, [q]);

  // "/" moves focus to search, unless the person is already typing somewhere.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      const field = document.querySelector<HTMLInputElement>('input[name="q"]');
      if (!field) return;
      event.preventDefault();
      field.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const go = (next: { q?: string; department?: string; status?: string }, replace: boolean) => {
    const params = new URLSearchParams();
    const text = (next.q ?? search).trim();
    const dept = next.department ?? departmentId ?? "";
    const st = next.status ?? status ?? "";
    if (text) params.set("q", text);
    if (dept) params.set("department", dept);
    if (st) params.set("status", st);
    const url = params.size > 0 ? `/people?${params}` : "/people";
    (replace ? searchFor : filter)(url, { replace, scroll: false });
  };

  const onSearch = (value: string) => {
    setSearch(value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      sent.current = value.trim();
      go({ q: value }, true);
    }, PAUSE_MS);
  };

  const filtersOn = (departmentId ? 1 : 0) + (status ? 1 : 0);
  const filtersLabel = `${DIRECTORY_TEXT.filtersButton} \u00b7 ${filtersOn}`;
  const total = departments.reduce((sum, { count }) => sum + count, 0);

  const departmentSelector = (
    <Selector
      label={DIRECTORY_TEXT.departmentLabel}
      htmlName="department"
      options={[
        { value: "", label: `${DIRECTORY_TEXT.allDepartments} · ${total}` },
        ...departments.map(({ id, name, count }) => ({ value: id, label: `${name} · ${count}` })),
      ]}
      value={departmentId ?? ""}
      onChange={(value) => go({ department: value }, false)}
      width="100%"
    />
  );
  const statusSelector = (width: number | string) => (
    <Selector
      label={DIRECTORY_TEXT.statusLabel}
      isLabelHidden={width !== "100%"}
      htmlName="status"
      options={STATUS_OPTIONS}
      value={status ?? ""}
      onChange={(value) => go({ status: value }, false)}
      width={width}
    />
  );

  return (
    // Clear filters opens the whole list in place too.
    <ViewLinks>
    <VStack gap={3}>
      <form
        method="get"
        action="/people"
        onSubmit={(event) => {
          event.preventDefault();
          if (timer.current) clearTimeout(timer.current);
          sent.current = search.trim();
          go({}, true);
        }}
      >
        <HStack gap={2} vAlign="center">
          <div className="min-w-0 flex-1 md:max-w-[320px]">
            <TextInput
              label={DIRECTORY_TEXT.searchLabel}
              isLabelHidden
              placeholder={DIRECTORY_TEXT.searchLabel}
              htmlName="q"
              type="search"
              startIcon="search"
              value={search}
              onChange={onSearch}
              isLoading={isSearching}
              width="100%"
            />
          </div>
          <div className="hidden md:block">{statusSelector(180)}</div>
          <div className="md:hidden tabular-nums">
            <Button label={filtersLabel} variant="secondary" onClick={() => setIsSheetOpen(true)} />
          </div>
          {/* Keeps its place when there is nothing to clear, so the row never shifts. */}
          <div className={isFiltered ? "hidden md:block" : "invisible hidden md:block"}>
            <Button label={DIRECTORY_TEXT.clearFilters} href="/people" variant="ghost" />
          </div>
          {/* List | Org chart at the right end of the search row (owner, 5 Dec). */}
          {viewSwitch ? <div className="ml-auto hidden shrink-0 self-start md:block">{viewSwitch}</div> : null}
        </HStack>
      </form>

      <div className="hidden md:block">
        <HStack gap={2} wrap="wrap" role="group" aria-label={DIRECTORY_TEXT.departmentsLabel}>
          <span className="inline-flex [&_button]:min-h-6 [&_button]:min-w-6">
            <Token
              label={`${DIRECTORY_TEXT.allPeople} \u00b7 ${total}`}
              color={departmentId === null ? "blue" : "default"}
              // The chosen chip is announced as pressed, not by colour alone (Story 12 check 29).
              aria-pressed={departmentId === null}
              onClick={() => go({ department: "" }, false)}
            />
          </span>
          {departments.map(({ id, name, count }) => (
            <span key={id} className="inline-flex [&_button]:min-h-6 [&_button]:min-w-6">
              <Token
                label={`${name} \u00b7 ${count}`}
                color={departmentId === id ? "blue" : "default"}
                aria-pressed={departmentId === id}
                onClick={() => go({ department: id }, false)}
              />
            </span>
          ))}
        </HStack>
      </div>

      {/* As tall as its fields, with its title and Clear filters at the top (phone review, 5 Dec). */}
      <BottomSheet isOpen={isSheetOpen} onOpenChange={setIsSheetOpen} label={DIRECTORY_TEXT.filtersSheet} padding={4} height="hug">
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center" gap={2}>
            <Heading level={2}>{DIRECTORY_TEXT.filtersSheet}</Heading>
            {/* Keeps its place when there is nothing to clear, so the title never moves. */}
            <span className={filtersOn > 0 ? "" : "invisible"}>
              <Button label={DIRECTORY_TEXT.clearFilters} href={search.trim() ? `/people?q=${encodeURIComponent(search.trim())}` : "/people"} variant="ghost" size="sm" />
            </span>
          </HStack>
          {departmentSelector}
          {statusSelector("100%")}
          <Button label={DIRECTORY_TEXT.filtersDone} variant="primary" onClick={() => setIsSheetOpen(false)} />
        </VStack>
      </BottomSheet>
    </VStack>
    </ViewLinks>
  );
}
