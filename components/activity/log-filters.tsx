"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import type { ISODateString } from "@astryxdesign/core/Calendar";
import { DateInput } from "@astryxdesign/core/DateInput";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Selector } from "@astryxdesign/core/Selector";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { ACTIVITY_TEXT, logKindLabel } from "@/components/activity/text";
import { formatDate } from "@/components/people/text";
import { LOG_KINDS, type LogFilters as Filters } from "@/lib/domain/activity";

// DateInput passes `name` on to its input, but its props type leaves form attributes out.
const FROM_NAME = { name: "from" };
const TO_NAME = { name: "to" };

type Props = { actors: { id: string; fullName: string }[]; filters: Filters };

/**
 * The filter form: a plain GET form to /activity-log, so the filters live in the address. It runs
 * in the browser only because Astryx fields hold their value in React state. The caller gives it a
 * new key for each set of filters, so the fields start from the current address.
 */
export function LogFilters({ actors, filters }: Props) {
  // The database writes ids in lower case; an address may not.
  const [actor, setActor] = useState(filters.actorId?.toLowerCase() ?? "");
  const [kind, setKind] = useState(filters.kind ?? "");
  const [from, setFrom] = useState(filters.from ?? "");
  const [to, setTo] = useState(filters.to ?? "");
  const isFiltered = [filters.actorId, filters.kind, filters.from, filters.to].some((value) => value !== null);

  const date = (value: string, set: (next: string) => void) => ({
    presentation: "native" as const,
    format: formatDate,
    placeholder: "",
    value: (value || undefined) as ISODateString | undefined,
    onChange: (next: ISODateString | undefined) => set(next ?? ""),
    width: 180,
  });

  return (
    <form method="get" action="/activity-log">
      <fieldset>
        <VisuallyHidden as="legend">{ACTIVITY_TEXT.filterLegend}</VisuallyHidden>
        <HStack gap={3} wrap="wrap" vAlign="end">
          <Selector
            label={ACTIVITY_TEXT.actor}
            htmlName="actor"
            options={[
              { value: "", label: ACTIVITY_TEXT.anyone },
              ...actors.map(({ id, fullName }) => ({ value: id, label: fullName })),
            ]}
            value={actor}
            onChange={setActor}
            width={220}
          />
          <Selector
            label={ACTIVITY_TEXT.kind}
            htmlName="kind"
            options={[
              { value: "", label: ACTIVITY_TEXT.anyChange },
              ...LOG_KINDS.map((value) => ({ value, label: logKindLabel(value) })),
            ]}
            value={kind}
            onChange={setKind}
            width={260}
          />
          <DateInput label={ACTIVITY_TEXT.from} {...FROM_NAME} {...date(from, setFrom)} />
          <DateInput label={ACTIVITY_TEXT.to} {...TO_NAME} {...date(to, setTo)} />
          <Button label={ACTIVITY_TEXT.apply} type="submit" variant="primary" />
          {isFiltered ? (
            <Link href="/activity-log" isStandalone hasUnderline>
              {ACTIVITY_TEXT.clear}
            </Link>
          ) : null}
        </HStack>
      </fieldset>
    </form>
  );
}
