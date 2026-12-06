"use client";

import { useState } from "react";
import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Selector } from "@astryxdesign/core/Selector";
import { VStack } from "@astryxdesign/core/VStack";
import { ACTIVITY_TEXT, logKindLabel } from "@/components/activity/text";
import { DateField } from "@/components/ui/date-field";
import { PersonPicker } from "@/components/ui/person-picker";
import { useViewChange, ViewLinks } from "@/components/ui/view-change";
import { formAddress } from "@/components/ui/view-pending";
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
 * new key for each set of filters, so the fields start from the current address. From 1024 px the
 * fields sit in three columns: who, about and kind, then the two dates and the buttons, so no field
 * is ever alone on a row. The kind column is a little wider, so the longest kind of change shows in
 * full. On a tablet the kind takes a row of its own, with the two dates paired under it (owner
 * audit, 6 Dec 2026). On a phone they sit behind one Filters button that says how many are on.
 */
export function LogFilters({ actors, people, filters }: Props) {
  // The database writes ids in lower case; an address may not.
  const [actor, setActor] = useState(filters.actorId?.toLowerCase() ?? "");
  const [about, setAbout] = useState(filters.aboutId?.toLowerCase() ?? "");
  const [kind, setKind] = useState(filters.kind ?? "");
  const [from, setFrom] = useState(filters.from ?? "");
  const [to, setTo] = useState(filters.to ?? "");
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  // The form opens the filtered log in place: the list dims while it loads and the page keeps its
  // scroll (Story 12 checks 7 and 35). Without script it is still a plain GET form.
  const { go, isPending } = useViewChange();
  const apply = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSheetOpen(false);
    go(formAddress("/activity-log", new FormData(event.currentTarget).entries()), { scroll: false });
  };
  const on = [filters.actorId, filters.aboutId, filters.kind, filters.from, filters.to].filter((value) => value !== null).length;

  const fields = (width: number | string) => (
    <>
      <PersonPicker
        label={ACTIVITY_TEXT.actorLabel}
        htmlName="actor"
        leading={[{ value: "", label: ACTIVITY_TEXT.anyone }]}
        placeholder={ACTIVITY_TEXT.anyone}
        people={actors.map(({ id, fullName }) => ({ id, label: fullName }))}
        value={actor}
        onChange={setActor}
        width={width}
      />
      <PersonPicker
        label={ACTIVITY_TEXT.aboutLabel}
        htmlName="about"
        leading={[{ value: "", label: ACTIVITY_TEXT.anybody }]}
        placeholder={ACTIVITY_TEXT.anybody}
        people={people.map(({ id, fullName }) => ({ id, label: fullName }))}
        value={about}
        onChange={setAbout}
        width={width}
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
        width={width}
      />
      <DateField label={ACTIVITY_TEXT.from} name="from" value={from} onChange={setFrom} max={to || undefined} width={width} />
      <DateField label={ACTIVITY_TEXT.to} name="to" value={to} onChange={setTo} min={from || undefined} width={width} />
    </>
  );

  return (
    // Clear opens the whole log in place too.
    <ViewLinks>
      <div className="hidden md:block">
        <form method="get" action="/activity-log" aria-label={ACTIVITY_TEXT.filterLegend} onSubmit={apply}>
          <Card padding={3}>
            <div className="grid grid-cols-2 items-end gap-3 [&>*:nth-child(3)]:col-span-2 lg:grid-cols-[1fr_1fr_1.4fr] lg:[&>*:nth-child(3)]:col-span-1">
              {fields("100%")}
              <HStack gap={2} vAlign="center">
                <ApplyButton label={ACTIVITY_TEXT.apply} isPending={isPending} />
                {/* Keeps its place when there is nothing to clear, so the row never shifts. */}
                <div className={on > 0 ? "" : "invisible"}>
                  <Button label={ACTIVITY_TEXT.clear} href="/activity-log" variant="ghost" />
                </div>
              </HStack>
            </div>
          </Card>
        </form>
      </div>

      <div className="md:hidden tabular-nums">
        <Button
          label={`${ACTIVITY_TEXT.filtersButton} · ${on}`}
          variant="secondary"
          onClick={() => setIsSheetOpen(true)}
        />
        {/* As tall as its fields, with its title and Clear filters at the top (phone review, 5 Dec). */}
        <BottomSheet isOpen={isSheetOpen} onOpenChange={setIsSheetOpen} label={ACTIVITY_TEXT.filtersSheet} padding={4} height="hug">
          <form method="get" action="/activity-log" aria-label={ACTIVITY_TEXT.filterLegend} onSubmit={apply}>
            <VStack gap={4}>
              <HStack hAlign="between" vAlign="center" gap={2}>
                <Heading level={2}>{ACTIVITY_TEXT.filtersSheet}</Heading>
                <span className={on > 0 ? "" : "invisible"}>
                  <Button label={ACTIVITY_TEXT.clear} href="/activity-log" variant="ghost" size="sm" />
                </span>
              </HStack>
              {fields("100%")}
              <ApplyButton label={ACTIVITY_TEXT.filtersDone} isPending={isPending} />
            </VStack>
          </form>
        </BottomSheet>
      </div>
    </ViewLinks>
  );
}

/** The filter button: it keeps its label and width while the page loads. */
function ApplyButton({ label, isPending }: { label: string; isPending: boolean }) {
  return <Button label={label} type="submit" variant="primary" isLoading={isPending} />;
}
