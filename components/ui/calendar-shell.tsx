"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { monthHref, shiftMonthKey } from "@/components/ui/calendar-nav";
import { CALENDAR_TEXT } from "@/components/ui/text";
import type { CalendarNav } from "@/components/ui/leave-calendar";
import { PendingRegion, useViewChange } from "@/components/ui/view-change";

/** Quick clicks add up: the address changes once, this long after the last click. */
const SETTLE_MS = 200;

/**
 * The calendar's month line: ‹ Month year ›, the month's count, and Today. A click moves the month
 * name at once; quick clicks add up and one address change follows (replace in place: the page keeps
 * its scroll place, nothing else redraws, and only the grid dims until the month arrives, then slides
 * in from the side the click came from). The title has a fixed width, so the arrows never move.
 * Story 11 checks 15 and 39.
 */
export function CalendarShell({ aside, nav, month, children }: { title?: string; aside?: string; nav: CalendarNav; month: string; children: React.ReactNode }) {
  const router = useRouter();
  // Each calendar dims only its own grid while a month loads (check 35).
  const region = `calendar-${useId()}`;
  const { go } = useViewChange(region);
  const [target, setTarget] = useState(month);
  const [slide, setSlide] = useState<{ month: string; dir: 1 | -1 } | null>(null);
  const wanted = useRef<string | null>(null);
  // The month last asked of the server (or shown). Compared in the timer instead of `month`, which a
  // click's closure may hold from before the last answer arrived.
  const lastAsked = useRef(month);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const base = nav.base;
  const todayKey = base?.today.slice(0, 7);

  // The month arrived (or Back changed it): show it. A month still being asked for is left alone.
  useEffect(() => {
    if (wanted.current === null || wanted.current === month) {
      wanted.current = null;
      lastAsked.current = month;
      setTarget(month);
    }
  }, [month]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  // The months either side of the one shown are fetched ahead.
  useEffect(() => {
    if (!base) return;
    for (const n of [-1, 1]) {
      const href = monthHref(base, shiftMonthKey(target, n));
      if (href) router.prefetch(href);
    }
  }, [base, target, router]);

  const goTo = useCallback(
    (key: string) => {
      if (!base || key === target) return;
      wanted.current = key;
      setSlide({ month: key, dir: key > target ? 1 : -1 });
      setTarget(key);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        timer.current = null;
        const href = monthHref(base, key);
        if (!href) return;
        // Already asked for (or shown): its answer, when it comes, settles the title.
        if (key === lastAsked.current) return;
        lastAsked.current = key;
        go(href, { replace: true, scroll: false });
      }, SETTLE_MS);
    },
    [base, target, go],
  );

  const canPrevious = base ? monthHref(base, shiftMonthKey(target, -1)) !== undefined : false;
  const canNext = base ? monthHref(base, shiftMonthKey(target, 1)) !== undefined : false;
  const animate = slide && slide.month === month;

  return (
    <div className="@container flex flex-col gap-3">
      {/* One line always, so a longer count never pushes Today onto another line; the count shortens first. */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1 max-md:-ml-3.5">
          <IconButton
            label={CALENDAR_TEXT.previousMonth}
            tooltip={CALENDAR_TEXT.previousMonth}
            variant="ghost"
            size="sm"
            icon={<Icon icon="chevronLeft" />}
            isDisabled={!canPrevious}
            onClick={() => goTo(shiftMonthKey(target, -1))}
          />
          {/* Narrow calendars (Home, a phone) say "Dec 2026" so the count fits; wider ones say it in full. */}
          <p className="w-[5.5rem] shrink-0 text-center @[30rem]:w-[8.5rem]" aria-live="polite">
            <Text as="span" weight="semibold">
              <span className="@[30rem]:hidden" aria-hidden="true">{CALENDAR_TEXT.shortTitle(target)}</span>
              <span className="sr-only @[30rem]:not-sr-only">{CALENDAR_TEXT.title(target)}</span>
            </Text>
          </p>
          <IconButton
            label={CALENDAR_TEXT.nextMonth}
            tooltip={CALENDAR_TEXT.nextMonth}
            variant="ghost"
            size="sm"
            icon={<Icon icon="chevronRight" />}
            isDisabled={!canNext}
            onClick={() => goTo(shiftMonthKey(target, 1))}
          />
          {aside && target === month ? (
            <span className="hidden min-w-0 truncate @[30rem]:block">
              <Text type="supporting">{aside}</Text>
            </span>
          ) : null}
        </div>
        <div className="shrink-0">
          <Button label={CALENDAR_TEXT.today} onClick={() => todayKey && goTo(todayKey)} isDisabled={!base || target === todayKey} variant="secondary" size="sm" />
        </div>
      </div>
      {/* A narrow calendar (Home, a phone) puts the count on its own line, so it is never cut off;
          the line keeps its room while a month loads (v1.2.1). */}
      <p className="-mt-2 @[30rem]:hidden">
        <Text type="supporting">{aside && target === month ? aside : "\u00a0"}</Text>
      </p>
      <PendingRegion region={region}>
        <div key={month} className={animate ? (slide.dir === 1 ? "ph-month-in [--ph-dir:1]" : "ph-month-in [--ph-dir:-1]") : undefined}>
          {children}
        </div>
      </PendingRegion>
    </div>
  );
}
