"use client";

import { useActionState, useId, useMemo, useState } from "react";
import type { ApplyFormState } from "@/app/(app)/my-leave/actions";
import { FormActions, FormGroup, useAnswerCount, type Problem } from "@/components/ui/form";
import { ApplySummary } from "@/components/leave/apply-summary";
import { lastDateThatFits } from "@/components/leave/last-fit";
import { Text } from "@astryxdesign/core/Text";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Selector } from "@astryxdesign/core/Selector";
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
import { addDays, isCalendarDate } from "@/lib/domain/dates";
import type { DateMarks } from "@/components/ui/date-field";
import { countWorkingDays, isWorkingDay, yearOf } from "@/lib/domain/leave-days";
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
  const attempt = useAnswerCount(state);

  return (
    <form action={formAction} noValidate>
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
    </form>
  );
}

type ErrorState = {
  fieldErrors?: Partial<Record<string, LeaveMessageKey>>;
  formError?: LeaveMessageKey;
  details?: MessageDetails;
};

/** A leave form's problems for the line under its buttons, each field named by `labels`. */
export function leaveProblems(state: ErrorState, labels: Record<string, string>): Problem[] {
  const fields: Problem[] = Object.entries(state.fieldErrors ?? {}).flatMap(([field, key]) =>
    key ? [{ message: messageText(key, state.details), fieldId: field, label: labels[field] ?? field }] : [],
  );
  return state.formError ? [...fields, messageText(state.formError, state.details)] : fields;
}

type FieldsProps = Pick<Props, "leaveTypes" | "available" | "taken" | "holidays" | "thisYear" | "record" | "cancelHref"> & {
  state: ApplyFormState;
};

function Fields({ state, leaveTypes, available, taken, holidays, thisYear, record, cancelHref }: FieldsProps) {
  const [values, setValues] = useState(state.values);
  // A field the person has changed since Send no longer shows its error (the server checks again on the next Send).
  const [changed, setChanged] = useState<ReadonlySet<string>>(new Set());
  const touch = (...fields: LeaveField[]) => setChanged((current) => new Set([...current, ...fields]));

  const value = (field: LeaveField) => values[field] ?? "";
  const set = (field: LeaveField) => (next: string) => {
    touch(field);
    setValues((current) => ({ ...current, [field]: next }));
  };
  const status = (field: LeaveField) => {
    const key = changed.has(field) ? undefined : state.fieldErrors[field];
    return key
      ? { type: "error" as const, message: messageText(key, state.details) }
      : undefined;
  };
  // Start and end move together: an end before the start (or in another year) is set to the start,
  // and a half day stays only while both are the same day. The server refuses the same cases.
  const setDates = (next: { startDate: string; endDate: string }) => {
    touch("startDate", "endDate", "halfDay");
    setValues((current) => ({
      ...current,
      ...next,
      halfDay:
        next.startDate !== "" && next.startDate === next.endDate
          ? (current.halfDay ?? "")
          : "",
    }));
  };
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
  // Send is off for the same two cases the server refuses (006 Story 11 checks 9 and 17). The
  // reason sits right beside Send, with the numbers (006 Story 12 check 9); the summary shows no
  // second warning (check 15).
  const blockedReason = overlap
    ? APPLY_TEXT.blockedOverlap(overlap.startDate, overlap.endDate, record?.first)
    : shortPart && chosen
      ? APPLY_TEXT.blockedShort(
          leftIn(shortPart.year) ?? 0,
          shortPart.count,
          record?.first,
          crosses || shortPart.year !== thisYear ? shortPart.year : undefined,
        )
      : null;

  // The end-date cap (006 Story 12 check 9): end dates past the days left can't be picked. Only a
  // preview, counted as the server counts; the server's check on Send is unchanged. Types with no
  // yearly limit have no cap.
  const latest = `${thisYear + 1}-12-31`;
  const holidaySet = useMemo(() => new Set(holidays.map(({ date }) => date)), [holidays]);
  const lastFit = chosen && isCalendarDate(start) ? lastDateThatFits(start, leftIn, holidaySet, latest) : null;
  const hintId = useId();
  const hint = !chosen
    ? APPLY_TEXT.hint.noType
    : left === null
      ? APPLY_TEXT.hint.noLimit(chosen.name)
      : lastFit === null || left <= 0
        ? APPLY_TEXT.hint.left(left, chosen.name, year, record?.first)
        : left < 1 && isWorkingDay(start, holidaySet)
          ? APPLY_TEXT.hint.halfOnly(left)
          : yearOf(lastFit) > yearOf(start)
            ? APPLY_TEXT.hint.upToNextYear(left, year, lastWorkingDay(start, lastFit, holidaySet), record?.first)
            : APPLY_TEXT.hint.upTo(left, lastWorkingDay(start, lastFit, holidaySet), record?.first);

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

  const previewFull =
    count === null
      ? ""
      : [
          workingDaysLine(count),
          crosses ? APPLY_TEXT.splitNote(parts) : null,
          chosen && left !== null && count > 0 && !short && !crosses && !overlap ? APPLY_TEXT.leftAfter(chosen.name, left - count, year, record?.first) : null,
          skipped.length > 0 ? APPLY_TEXT.skippedHolidays(skipped) : null,
        ]
          .filter(Boolean)
          .join(" ");

  const summary = (
    <ApplySummary
      typeName={chosen?.name ?? null}
      start={start}
      end={end}
      halfDay={halfDay}
      count={count}
      previewFull={previewFull}
      left={!crosses && chosen ? left : undefined}
      year={year}
      crosses={crosses}
      parts={parts}
      skipped={skipped}
      first={record?.first}
    />
  );
  const actions = (
    <FormActions
      submitLabel={record?.submit ?? APPLY_TEXT.submit}
      pendingLabel={record ? PENDING_TEXT.record : PENDING_TEXT.send}
      cancelLabel={APPLY_TEXT.cancel}
      cancelHref={cancelHref}
      isDisabled={!!blockedReason}
      reason={blockedReason ?? undefined}
      problems={leaveProblems({ ...state, fieldErrors: Object.fromEntries(Object.entries(state.fieldErrors).filter(([field]) => !changed.has(field))) }, {
        leaveTypeId: APPLY_TEXT.leaveType,
        startDate: APPLY_TEXT.startDate,
        endDate: APPLY_TEXT.endDate,
        halfDay: APPLY_TEXT.halfDay,
        reason: record?.reason ?? APPLY_TEXT.reasonName,
      })}
      answer={state}
    />
  );

  // Two columns on a wide screen: the form (about 480 px) and the summary beside it, which stays in
  // view. On a phone the summary sits under the fields, above the pinned action bar. Only one of the
  // two summaries is drawn at a time (the other is display: none), so each fact is read once.
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,480px)_minmax(0,1fr)]">
      <Card padding={5}>
        <VStack gap={0}>
          <FormLayout defaultOptionality="required">
            <FormGroup title={APPLY_TEXT.groupDates}>
              <div className="ph-type-field">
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
              </div>
              {/* The days left and the last date that fits, over the dates so an open calendar never
                  covers it. Two lines of room at every width (the longest hint wraps even on a
                  computer), so a new hint never moves the dates (v1.2.1). The hint and the leave
                  type's problem share one slot between the type and the dates, the words centred in
                  it, so the space above and below is even (owner audit, 6 Dec 2026; globals.css). */}
              <div className="ph-type-hint flex items-center gap-1.5">
                <Text as="p" type="supporting" id={hintId} hasTabularNumbers>
                  <span key={hint} className="ph-summary-value">
                    {hint}
                  </span>
                </Text>
              </div>
              {/* Side by side from md up; stacked on a phone, where half the width cuts "Choose a date" off. */}
              <div className="ph-date-pair grid grid-cols-1 gap-x-3 md:grid-cols-2">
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
                  name={"endDate" satisfies LeaveField}
                  value={value("endDate")}
                  onChange={changeEnd}
                  min={value("startDate") || `${thisYear}-01-01`}
                  max={lastFit ?? latest}
                  marks={marks}
                  limit={lastFit ? { after: lastFit, label: APPLY_TEXT.pastLimit } : undefined}
                  describedBy={hintId}
                  status={status("endDate")}
                />
              </div>
              <div className="ph-half-day mb-6">
                <CheckboxInput
                  label={APPLY_TEXT.halfDay}
                  description={sameDay ? APPLY_TEXT.halfDayHelp : APPLY_TEXT.halfDayOff}
                  htmlName={"halfDay" satisfies LeaveField}
                  value={halfDay}
                  onChange={(checked) => set("halfDay")(checked ? "on" : "")}
                  isDisabled={!sameDay}
                  status={status("halfDay")}
                />
              </div>
            </FormGroup>
            <FormGroup title={APPLY_TEXT.groupAbout}>
              <TextArea
                label={record?.reason ?? APPLY_TEXT.reasonName}
                description={record?.reasonHelp}
                // Optional when asking, so a screen reader doesn't hear "required" (Story 12 check 29).
                {...(record !== undefined ? { isRequired: true } : { isOptional: true })}
                htmlName={"reason" satisfies LeaveField}
                value={value("reason")}
                onChange={set("reason")}
                status={status("reason")}
                rows={3}
              />
            </FormGroup>
          </FormLayout>
          <div className="mb-5 lg:hidden">{summary}</div>
          {actions}
        </VStack>
      </Card>
      <div className="hidden lg:sticky lg:top-6 lg:block">{summary}</div>
    </div>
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

/** The last working day from `start` to `end`, for the hint: "up to Fri 11 Dec", not the Sunday after. */
function lastWorkingDay(start: string, end: string, holidays: ReadonlySet<string>): string {
  for (let day = end; day > start; day = addDays(day, -1)) if (isWorkingDay(day, holidays)) return day;
  return start;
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
