"use client";

import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { APPLY_TEXT } from "@/components/leave/text";
import { AppIcon } from "@/components/ui/app-icon";
import { formatDays, formatRequestDates } from "@/components/ui/format";

type Props = {
  typeName: string | null;
  start: string;
  end: string;
  halfDay: boolean;
  /** The working days the form counted, or null until both dates are real. */
  count: number | null;
  /** The form's full preview words, read once by a screen reader when they change. */
  previewFull: string;
  /** Days of this type left before the request: null for no limit, undefined when not shown. */
  left: number | null | undefined;
  year: number;
  crosses: boolean;
  parts: { year: number; count: number }[];
  skipped: { date: string; name: string }[];
  first?: string;
};

/**
 * The live summary of the leave being asked for (check 39): beside the form on a wide screen, under
 * it on a phone. It shows only what the form already worked out; the server checks again on Send.
 * Each value fades in when it changes (keyed by its words), and stays still under reduced motion.
 */
export function ApplySummary({ typeName, start, end, halfDay, count, previewFull, left, year, crosses, parts, skipped }: Props) {
  const hasDates = count !== null;
  const empty = !typeName && !hasDates;
  const after = left !== undefined && left !== null && count !== null ? left - count : null;
  // Over the balance (006 Story 12 check 9): the row shows the days they have, never a number below
  // zero. The days asked for are on the row above; why Send is off sits beside Send.
  const over = after !== null && after < 0;

  return (
    <Card padding={5}>
      <VStack gap={3}>
        <Heading level={3} accessibilityLevel={2}>
          {APPLY_TEXT.summaryTitle}
        </Heading>
        {empty ? (
          <div className="flex items-center gap-2">
            <AppIcon name="calendar" size="sm" color="secondary" />
            <Text as="p" type="supporting">
              {APPLY_TEXT.summaryEmpty}
            </Text>
          </div>
        ) : (
          <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2" aria-live="polite">
            <Row label={APPLY_TEXT.summaryType} value={typeName ?? "–"} />
            <Row label={APPLY_TEXT.summaryDates} value={hasDates ? formatRequestDates(start, end, halfDay) : "–"} />
            <Row
              label={APPLY_TEXT.summaryDays}
              value={count === null ? "–" : crosses ? parts.map((part) => `${formatDays(part.count)} in ${part.year}`).join(", ") : formatDays(count)}
              spoken={previewFull}
            />
            {left !== undefined && count !== null && count > 0 ? (
              <>
                <dt>
                  <Text as="span" type="supporting">
                    {over ? APPLY_TEXT.summaryHave(year) : APPLY_TEXT.summaryLeft(year)}
                  </Text>
                </dt>
                <dd className="m-0 flex items-center gap-2">
                  {over ? (
                    <span className="inline-flex shrink-0">
                      <AppIcon name="warning" size="sm" color="warning" />
                    </span>
                  ) : left !== null && after !== null ? (
                    <TinyRing left={after} of={left} />
                  ) : null}
                  <Text as="span" hasTabularNumbers>
                    <span key={`${over}-${after}`} className="ph-summary-value">
                      {left === null || after === null ? APPLY_TEXT.summaryNoLimit : formatDays(over ? Math.max(0, left) : after)}
                    </span>
                  </Text>
                </dd>
              </>
            ) : null}
            {skipped.length > 0 ? <Row label={APPLY_TEXT.summaryNotCounted} value={skipped.map(({ name }) => name).join(", ")} /> : null}
          </dl>
        )}
        {crosses ? (
          <Text as="p" type="supporting">
            {APPLY_TEXT.splitNote(parts)}
          </Text>
        ) : null}
      </VStack>
    </Card>
  );
}

/** One label and value. The value fades in when its words change. */
function Row({ label, value, spoken }: { label: string; value: string; spoken?: string }) {
  return (
    <>
      <dt>
        <Text as="span" type="supporting">
          {label}
        </Text>
      </dt>
      <dd className="m-0 min-w-0">
        <Text as="span" hasTabularNumbers>
          <span key={value} className="ph-summary-value" aria-hidden={spoken ? true : undefined}>
            {value}
          </span>
          {spoken ? <span className="sr-only">{spoken}</span> : null}
        </Text>
      </dd>
    </>
  );
}

/** A 16 px ring: the share of the days that stays after this request. A picture; the words say the number. */
function TinyRing({ left, of }: { left: number; of: number }) {
  const r = 6;
  const c = 2 * Math.PI * r;
  const share = of > 0 ? Math.min(1, left / of) : 0;
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0 -rotate-90">
      <circle cx="8" cy="8" r={r} fill="none" stroke="var(--color-border)" strokeWidth="3" />
      <circle cx="8" cy="8" r={r} fill="none" stroke="var(--ph-navy)" strokeWidth="3" strokeDasharray={`${c * share} ${c}`} />
    </svg>
  );
}
