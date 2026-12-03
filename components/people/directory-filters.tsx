"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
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

const STATUSES: EmployeeStatus[] = ["onboarding", "active", "exited"];

/**
 * The search form: a plain GET form to /people, so the search lives in the address. It runs in the
 * browser only because Astryx fields hold their value in React state. The caller gives it a new
 * key for each search, so the fields start from the current address.
 */
export function DirectoryFilters({ departments, q, departmentId, status, isFiltered }: Props) {
  const [search, setSearch] = useState(q ?? "");
  const [department, setDepartment] = useState(departmentId ?? "");
  const [chosenStatus, setChosenStatus] = useState<string>(status ?? "");

  return (
    <form method="get" action="/people">
      <HStack gap={3} wrap="wrap" vAlign="end">
        <TextInput
          label={DIRECTORY_TEXT.searchLabel}
          htmlName="q"
          type="search"
          value={search}
          onChange={setSearch}
          width={280}
        />
        <Selector
          label={DIRECTORY_TEXT.departmentLabel}
          htmlName="department"
          options={[
            { value: "", label: DIRECTORY_TEXT.allDepartments },
            ...departments.map(({ id, name }) => ({ value: id, label: name })),
          ]}
          value={department}
          onChange={(value: string) => setDepartment(value)}
          width={220}
        />
        <Selector
          label={DIRECTORY_TEXT.statusLabel}
          htmlName="status"
          options={[
            { value: "", label: DIRECTORY_TEXT.defaultStatus },
            ...STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] })),
          ]}
          value={chosenStatus}
          onChange={(value: string) => setChosenStatus(value)}
          width={220}
        />
        <Button label={DIRECTORY_TEXT.searchButton} type="submit" variant="primary" />
        {isFiltered ? (
          <Link href="/people" isStandalone hasUnderline>
            {DIRECTORY_TEXT.clearSearch}
          </Link>
        ) : null}
      </HStack>
    </form>
  );
}
