"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Selector } from "@astryxdesign/core/Selector";
import { ACTIVITY_TEXT, logKindLabel } from "@/components/activity/text";
import { DateField } from "@/components/ui/date-field";
import { PersonPicker } from "@/components/ui/person-picker";
import { LOG_KINDS, type LogFilters as Filters } from "@/lib/domain/activity";

type Props = {
  actors: { id: string; fullName: string }[];
  /** Everyone a change can be about (006 Story 10 check 11). */
  people: { id: string; fullName: string }[];
  filters: Filters;
};

/**
 * The filter form: a plain GET form to /activity-log, so the filters live in the address. It runs
 * in the browser only because Astryx fields hold their value in React state. The caller gives it a
 * new key for each set of filters, so the fields start from the current address.
 */
export function LogFilters({ actors, people, filters }: Props) {
  // The database writes ids in lower case; an address may not.
  const [actor, setActor] = useState(filters.actorId?.toLowerCase() ?? "");
  const [about, setAbout] = useState(filters.aboutId?.toLowerCase() ?? "");
  const [kind, setKind] = useState(filters.kind ?? "");
  const [from, setFrom] = useState(filters.from ?? "");
  const [to, setTo] = useState(filters.to ?? "");
  const isFiltered = [
    filters.actorId,
    filters.aboutId,
    filters.kind,
    filters.from,
    filters.to,
  ].some((value) => value !== null);

  return (
    <form method="get" action="/activity-log" aria-label={ACTIVITY_TEXT.filterLegend}>
      <Card padding={2}>
        <HStack gap={3} wrap="wrap" vAlign="end">
          <PersonPicker
            label={ACTIVITY_TEXT.actor}
            htmlName="actor"
            leading={[{ value: "", label: ACTIVITY_TEXT.anyone }]}
            people={actors.map(({ id, fullName }) => ({ id, label: fullName }))}
            value={actor}
            onChange={setActor}
            width={190}
          />
          <PersonPicker
            label={ACTIVITY_TEXT.about}
            htmlName="about"
            leading={[{ value: "", label: ACTIVITY_TEXT.anybody }]}
            people={people.map(({ id, fullName }) => ({ id, label: fullName }))}
            value={about}
            onChange={setAbout}
            width={190}
          />
          <Selector
            size="sm"
            label={ACTIVITY_TEXT.kind}
            htmlName="kind"
            options={[
              { value: "", label: ACTIVITY_TEXT.anyChange },
              ...LOG_KINDS.map((value) => ({
                value,
                label: logKindLabel(value),
              })),
            ]}
            value={kind}
            onChange={setKind}
            width={190}
          />
          <DateField
            label={ACTIVITY_TEXT.from}
            name="from"
            value={from}
            onChange={setFrom}
            max={to || undefined}
            width={185}
          />
          <DateField
            label={ACTIVITY_TEXT.to}
            name="to"
            value={to}
            onChange={setTo}
            min={from || undefined}
            width={185}
          />
          <ApplyButton />
          {isFiltered ? (
            <Link href="/activity-log" isStandalone hasUnderline>
              {ACTIVITY_TEXT.clear}
            </Link>
          ) : null}
        </HStack>
      </Card>
    </form>
  );
}

/** The filter button: it shows a pending label while the page loads. */
function ApplyButton() {
  const { pending } = useFormStatus();
  return (
    <Button label={pending ? ACTIVITY_TEXT.applying : ACTIVITY_TEXT.apply} type="submit" variant="primary" size="sm" isLoading={pending} />
  );
}
