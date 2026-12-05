"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { DIRECTORY_TEXT, STATUS_LABELS } from "@/components/people/text";
import type { EmployeeStatus } from "@/lib/types";

type Props = {
  departments: { id: string; name: string }[];
  q: string | null;
  departmentId: string | null;
  status: EmployeeStatus | null;
  isFiltered: boolean;
};

// "All" is the directory's opening choice: no status in the address (Active and Onboarding).
const STATUSES: EmployeeStatus[] = ["active", "onboarding", "exited"];

/**
 * The filter row: search, department and status in one line. The search lives in the address
 * (/people?q=&department=&status=). It runs in the browser only because Astryx fields hold their
 * value in React state. The caller gives it a new key for each search, so the fields start from
 * the current address.
 */
export function DirectoryFilters({ departments, q, departmentId, status, isFiltered }: Props) {
  const router = useRouter();
  const [search, setSearch] = useState(q ?? "");
  const [department, setDepartment] = useState(departmentId ?? "");
  const [chosenStatus, setChosenStatus] = useState<string>(status ?? "");

  const go = (next: { search?: string; department?: string; status?: string }) => {
    const params = new URLSearchParams();
    const s = (next.search ?? search).trim();
    const d = next.department ?? department;
    const st = next.status ?? chosenStatus;
    if (s) params.set("q", s);
    if (d) params.set("department", d);
    if (st) params.set("status", st);
    router.push(params.size > 0 ? `/people?${params}` : "/people");
  };

  return (
    <form
      method="get"
      action="/people"
      onSubmit={(event) => {
        event.preventDefault();
        go({});
      }}
    >
      <HStack gap={2} wrap="wrap" vAlign="center">
        <TextInput
          label={DIRECTORY_TEXT.searchLabel}
          isLabelHidden
          placeholder={DIRECTORY_TEXT.searchLabel}
          htmlName="q"
          type="search"
          startIcon="search"
          value={search}
          onChange={setSearch}
          width={260}
          size="sm"
        />
        <Selector
          label={DIRECTORY_TEXT.departmentLabel}
          isLabelHidden
          htmlName="department"
          options={[
            { value: "", label: DIRECTORY_TEXT.allDepartments },
            ...departments.map(({ id, name }) => ({ value: id, label: name })),
          ]}
          value={department}
          onChange={(value) => {
            setDepartment(value);
            go({ department: value });
          }}
          width={200}
          size="sm"
        />
        <SegmentedControl
          size="sm"
          label={DIRECTORY_TEXT.statusLabel}
          value={chosenStatus}
          onChange={(value) => {
            setChosenStatus(value);
            go({ status: value });
          }}
        >
          <SegmentedControlItem value="" label={DIRECTORY_TEXT.statusAll} />
          {STATUSES.map((value) => (
            <SegmentedControlItem key={value} value={value} label={STATUS_LABELS[value]} />
          ))}
        </SegmentedControl>
        {isFiltered ? (
          <Button label={DIRECTORY_TEXT.clearSearch} href="/people" variant="ghost" size="sm" />
        ) : null}
      </HStack>
    </form>
  );
}
