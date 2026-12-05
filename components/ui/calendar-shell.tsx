"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { CALENDAR_TEXT } from "@/components/ui/text";
import type { CalendarNav } from "@/components/ui/leave-calendar";

/**
 * The calendar's title line and its Previous, This month and Next. A month change replaces the
 * address in place: the page keeps its scroll place, nothing else redraws, and only the grid dims
 * until the new month arrives (Story 11 check 15).
 */
export function CalendarShell({ title, aside, nav, children }: { title: string; aside?: string; nav: CalendarNav; children: React.ReactNode }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const go = (href: string | undefined) => () => {
    if (!href) return;
    startTransition(() => router.replace(href, { scroll: false }));
  };
  const button = (label: string, href: string | undefined) => (
    <Button label={label} onClick={go(href)} isDisabled={!href} variant="secondary" size="sm" />
  );

  return (
    <VStack gap={3}>
      <HStack hAlign="between" vAlign="center" gap={2} wrap="wrap">
        <Text as="p" weight="semibold">
          {title}
          <Text as="span" type="supporting">
            {aside ? ` · ${aside}` : ""}
          </Text>
        </Text>
        <HStack gap={2} vAlign="center">
          {button(CALENDAR_TEXT.previous, nav.previous)}
          {button(CALENDAR_TEXT.thisMonth, nav.current)}
          {button(CALENDAR_TEXT.next, nav.next)}
        </HStack>
      </HStack>
      <div aria-busy={isPending || undefined} className={`transition-opacity ${isPending ? "opacity-50" : ""}`}>
        {children}
      </div>
    </VStack>
  );
}
