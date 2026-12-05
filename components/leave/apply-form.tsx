"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import type { ApplyFormState } from "@/app/(app)/my-leave/actions";
import { InlineBanner } from "@/components/ui/banner";
import { FormActions } from "@/components/ui/form";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VStack } from "@astryxdesign/core/VStack";
import {
  APPLY_TEXT,
  PENDING_TEXT,
  messageText,
  workingDaysLine,
  type MessageDetails,
} from "@/components/leave/text";
import type { AvailableByYear } from "@/components/leave/available-by-year";
import { DateField } from "@/components/ui/date-field";
import { FORM_TEXT } from "@/components/people/text";
import { addDays, isCalendarDate } from "@/lib/domain/dates";
import type { DateMarks } from "@/components/ui/date-field";
import { countWorkingDays, yearOf } from "@/lib/domain/leave-days";
import type { LeaveField, LeaveMessageKey } from "@/lib/domain/leave-input";
import { findOverlap } from "@/lib/domain/leave-overlap";


type Props = {
  action: (
    previous: ApplyFormState,
    formData: FormData,
  ) => Promise<ApplyFormState>;
  /** The active leave types. */
  leaveTypes: { id: string; name: string }[];
  /** Days available per leave type, this year and next: the form shows the year the dates fall in. */
  available: AvailableByYear;
  /** The waiting and approved requests, to warn of an overlap before Send. */
  taken: { startDate: string; endDate: string }[];
  /** Holidays of this year and next, with their names. */
  holidays: { date: string; name: string }[];
  /** This year: leave can start this year or next, and ends in the year it starts. */
  thisYear: number;
  cancelHref: string;
  /** HR's "Record leave" (006 Story 10 check 6): the reason is required, and words change. */
  record?: { first: string; submit: string; reason: string; reasonHelp: string };
};

/** The apply form. The server checks every value; the count and the warnings here are only a preview. */
export function ApplyForm({
  action,
  leaveTypes,
  available,
  taken,
  holidays,
  thisYear,
  cancelHref,
  record,
}: Props) {
  const [state, formAction] = useActionState(action, {
    values: {},
    fieldErrors: {},
  });
  const attempt = useAttempt(state);

  return (
    <form action={formAction} noValidate>
      <VStack gap={4} maxWidth={560}>
        <LeaveErrorSummary state={state} />
        <Fields
          key={attempt}
          state={state}
          leaveTypes={leaveTypes}
          available={available}
          taken={taken}
          holidays={holidays}
          thisYear={thisYear}
          record={record}
          cancelHref={cancelHref}
        />
      </VStack>
    </form>
  );
}

/** Counts the action's answers. Used as a key, so the fields start again from the returned values. */
export function useAttempt(state: object): number {
  const [seen, setSeen] = useState(state);
  const [attempt, setAttempt] = useState(0);
  if (seen !== state) {
    setSeen(state);
    setAttempt(attempt + 1);
  }
  return attempt;
}

type ErrorState = {
  fieldErrors?: Partial<Record<string, LeaveMessageKey>>;
  formError?: LeaveMessageKey;
  details?: MessageDetails;
};

/** The messages above a leave form. Focus moves here each time the action answers with errors. */
export function LeaveErrorSummary({ state }: { state: ErrorState }) {
  const hasFieldErrors = Object.keys(state.fieldErrors ?? {}).length > 0;
  const hasErrors = hasFieldErrors || state.formError !== undefined;

  const summary = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (hasErrors) summary.current?.focus();
  }, [state, hasErrors]);

  if (!hasErrors) return null;
  return (
    <div ref={summary} tabIndex={-1}>
      <VStack gap={2}>
        {hasFieldErrors ? (
          <InlineBanner status="error" role="alert" title={FORM_TEXT.checkFields} />
        ) : null}
        {state.formError ? (
          <InlineBanner
            status="error"
            role="alert"
            title={messageText(state.formError, state.details)}
          />
        ) : null}
      </VStack>
    </div>
  );
}

type FieldsProps = Pick<Props, "leaveTypes" | "available" | "taken" | "holidays" | "thisYear" | "record" | "cancelHref"> & {
  state: ApplyFormState;
};

function Fields({ state, leaveTypes, available, taken, holidays, thisYear, record, cancelHref }: FieldsProps) {
  const [values, setValues] = useState(state.values);

  const value = (field: LeaveField) => values[field] ?? "";
  const set = (field: LeaveField) => (next: string) =>
    setValues((current) => ({ ...current, [field]: next }));
  const status = (field: LeaveField) => {
    const key = state.fieldErrors[field];
    return key
      ? { type: "error" as const, message: messageText(key, state.details) }
      : undefined;
  };
  // Start and end move together: an end before the start (or in another year) is set to the start,
  // and a half day stays only while both are the same day. The server refuses the same cases.
  const setDates = (next: { startDate: string; endDate: string }) =>
    setValues((current) => ({
      ...current,
      ...next,
      halfDay:
        next.startDate !== "" && next.startDate === next.endDate
          ? (current.halfDay ?? "")
          : "",
    }));
  const changeStart = (start: string) => {
    const end = value("endDate");
    // The end may be in the next year (006 Story 10 check 18): it is sent as one request per year.
    const endFits = end !== "" && end >= start;
    setDates({
      startDate: start,
      endDate: start !== "" && !endFits ? start : end,
    });
  };
  const changeEnd = (end: string) =>
    setDates({ startDate: value("startDate"), endDate: end });

  const sameDay =
    value("startDate") !== "" && value("startDate") === value("endDate");
  const halfDay = sameDay && value("halfDay") === "on";
  const holidayDates = holidays.map(({ date }) => date);
  const count = previewCount(
    value("startDate"),
    value("endDate"),
    halfDay,
    holidayDates,
  );

  // The year the dates fall in: its balance is the one that counts (006 Story 10 check 3).
  const start = value("startDate");
  const year = isCalendarDate(start) && yearOf(start) === thisYear + 1 ? thisYear + 1 : thisYear;
  const daysLeft = year === thisYear ? available.thisYear : available.nextYear;
  const chosen = leaveTypes.find(({ id }) => id === value("leaveTypeId"));
  const left = chosen ? daysLeft[chosen.id] ?? null : null;
  // Warnings before Send. The server makes the final check, and refuses the same cases.
  const overlap =
    count !== null && count > 0
      ? findOverlap(
          start,
          value("endDate"),
          taken.map((t, i) => ({ id: String(i), ...t, status: "approved" as const })),
        )
      : null;
  // Across New Year (006 Story 10 check 18): one part per year, each against its own year's days.
  const end = value("endDate");
  const crosses = count !== null && count > 0 && yearOf(end) === yearOf(start) + 1;
  const parts = crosses
    ? [
        { year: yearOf(start), count: countWorkingDays(start, `${yearOf(start)}-12-31`, false, new Set(holidayDates)) },
        { year: yearOf(end), count: countWorkingDays(`${yearOf(end)}-01-01`, end, false, new Set(holidayDates)) },
      ]
    : count !== null
      ? [{ year, count }]
      : [];
  const leftIn = (partYear: number) =>
    chosen ? ((partYear === thisYear ? available.thisYear : available.nextYear)[chosen.id] ?? null) : null;
  const shortPart = chosen
    ? parts.find((part) => {
        const partLeft = leftIn(part.year);
        return partLeft !== null && part.count > partLeft;
      })
    : undefined;
  const short = shortPart !== undefined;
  // Send is off for the same two cases the server refuses (006 Story 11 checks 9 and 17).
  const blockedReason = overlap ? APPLY_TEXT.blockedOverlap : short ? APPLY_TEXT.blockedShort : null;
  // The calendar marks weekends, holidays and days the person already has leave on.
  const marks = useMemo<DateMarks>(
    () => ({
      weekends: true,
      holidays: Object.fromEntries(holidays.map(({ date, name }) => [date, name])),
      booked: bookedDays(taken),
    }),
    [holidays, taken],
  );
  const skipped =
    count === null ? [] : holidays.filter(({ date }) => date >= start && date <= value("endDate") && isWeekday(date));

  return (
    <VStack gap={4}>
      <FormLayout defaultOptionality="required">
        <Selector
          label={APPLY_TEXT.leaveType}
          htmlName={"leaveTypeId" satisfies LeaveField}
          options={[
            { value: "", label: APPLY_TEXT.chooseType },
            ...leaveTypes.map(({ id, name }) => ({
              value: id,
              label: APPLY_TEXT.typeOption(name, daysLeft[id] ?? null),
            })),
          ]}
          value={value("leaveTypeId")}
          onChange={set("leaveTypeId")}
          status={status("leaveTypeId")}
          width="100%"
        />
        <DateField
          label={APPLY_TEXT.startDate}
          name={"startDate" satisfies LeaveField}
          value={value("startDate")}
          onChange={changeStart}
          min={`${thisYear}-01-01`}
          max={`${thisYear + 1}-12-31`}
          marks={marks}
          status={status("startDate")}
        />
        <DateField
          label={APPLY_TEXT.endDate}
          description={APPLY_TEXT.endDateHelp}
          name={"endDate" satisfies LeaveField}
          value={value("endDate")}
          onChange={changeEnd}
          min={value("startDate") || `${thisYear}-01-01`}
          max={`${thisYear + 1}-12-31`}
          marks={marks}
          status={status("endDate")}
        />
      </FormLayout>
      {/* The preview and the warnings share one region that keeps its height, so picking dates moves
          nothing (006 Story 11 check 15). It is always on the page, so a screen reader hears them. */}
      <div aria-live="polite" className="flex min-h-[7rem] flex-col gap-3">
      <div className="contents">
        {count === null ? null : (
          <VStack gap={1}>
            <Text as="p">{workingDaysLine(count)}</Text>
            {crosses ? <Text as="p">{APPLY_TEXT.splitNote(parts)}</Text> : null}
            {chosen && left !== null && count > 0 && !short && !crosses && !overlap ? (
              <Text as="p">{APPLY_TEXT.leftAfter(chosen.name, left - count, year, record?.first)}</Text>
            ) : null}
            {skipped.length > 0 ? (
              <Text as="p" type="supporting">
                {APPLY_TEXT.skippedHolidays(skipped)}
              </Text>
            ) : null}
          </VStack>
        )}
      </div>
      {/* Warnings before Send. */}
      <div className="contents">
        {short || overlap ? (
          <VStack gap={2}>
            {shortPart && chosen ? (
              <InlineBanner
                status="warning"
                title={APPLY_TEXT.shortWarning(chosen.name, leftIn(shortPart.year) ?? 0, shortPart.year, shortPart.count, record?.first)}
              />
            ) : null}
            {overlap ? <InlineBanner status="warning" title={APPLY_TEXT.overlapWarning(overlap.startDate, overlap.endDate, record?.first)} /> : null}
          </VStack>
        ) : null}
      </div>
      </div>
      <FormLayout>
        {sameDay ? (
          <CheckboxInput
            label={APPLY_TEXT.halfDay}
            description={APPLY_TEXT.halfDayHelp}
            htmlName={"halfDay" satisfies LeaveField}
            value={halfDay}
            onChange={(checked) => set("halfDay")(checked ? "on" : "")}
            status={status("halfDay")}
          />
        ) : null}
        <TextArea
          label={record?.reason ?? APPLY_TEXT.reason}
          description={record?.reasonHelp}
          isRequired={record !== undefined}
          htmlName={"reason" satisfies LeaveField}
          value={value("reason")}
          onChange={set("reason")}
          status={status("reason")}
        />
      </FormLayout>
      {blockedReason ? (
        <BlockedActions
          submitLabel={record?.submit ?? APPLY_TEXT.submit}
          cancelLabel={APPLY_TEXT.cancel}
          cancelHref={cancelHref}
          reason={blockedReason}
        />
      ) : (
        <FormActions
          submitLabel={record?.submit ?? APPLY_TEXT.submit}
          pendingLabel={record ? PENDING_TEXT.record : PENDING_TEXT.send}
          cancelLabel={APPLY_TEXT.cancel}
          cancelHref={cancelHref}
        />
      )}
    </VStack>
  );
}

/**
 * The button row while Send is off, in the same order and place as `FormActions`, with the reason
 * beside it. Send is off only for what the server refuses (days short, or an overlap).
 */
function BlockedActions({ submitLabel, cancelLabel, cancelHref, reason }: { submitLabel: string; cancelLabel: string; cancelHref: string; reason: string }) {
  return (
    <VStack gap={2}>
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3 [&>*]:w-full md:[&>*]:w-auto">
        <Button type="submit" label={submitLabel} variant="primary" isDisabled aria-describedby="send-blocked" />
        <Button label={cancelLabel} href={cancelHref} variant="secondary" />
      </div>
      <Text as="p" type="supporting" id="send-blocked">
        {reason}
      </Text>
    </VStack>
  );
}

/** Every day the person already has leave on, by date, for the calendar's marks. */
function bookedDays(taken: { startDate: string; endDate: string }[]): Record<string, string> {
  const days: Record<string, string> = {};
  for (const { startDate, endDate } of taken) {
    // A span of more than a year is not marked: the form only offers two years.
    for (let day = startDate, n = 0; day <= endDate && n < 400; day = addDays(day, 1), n++) days[day] = APPLY_TEXT.bookedMark;
  }
  return days;
}

/** Saturday and Sunday are never counted, so a holiday on one is not named. */
function isWeekday(isoDate: string): boolean {
  const day = new Date(`${isoDate}T00:00:00Z`).getUTCDay();
  return day !== 0 && day !== 6;
}

/**
 * The working days to show under the dates, or null until both are real dates. A native date field
 * passes through years such as 0002 while one is typed, so a span of many years is not counted: it
 * would stall the page, and the server refuses it anyway.
 */
function previewCount(
  start: string,
  end: string,
  halfDay: boolean,
  holidays: string[],
): number | null {
  if (!isCalendarDate(start) || !isCalendarDate(end)) return null;
  if (Math.abs(yearOf(end) - yearOf(start)) > 1) return null;
  return countWorkingDays(start, end, halfDay, new Set(holidays));
}
