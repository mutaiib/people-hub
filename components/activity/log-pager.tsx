"use client";

import { useRouter } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { AnimatedCount } from "@/components/ui/animated-count";
import { ACTIVITY_TEXT } from "@/components/activity/text";

type Props = { page: number; hasOlder: boolean; newerHref: string; olderHref: string };

/**
 * Newer, the page number and Older. Both buttons are always there and the one that can't be used
 * is off, so nothing moves when a page opens. A click keeps the scroll position. Each button is a
 * link, so it opens in a new tab too.
 */
export function LogPager({ page, hasOlder, newerHref, olderHref }: Props) {
  const router = useRouter();
  const go = (href: string) => (event: { preventDefault?: () => void }) => {
    event.preventDefault?.();
    router.push(href, { scroll: false });
  };
  return (
    <HStack gap={3} vAlign="center">
      <Button label={ACTIVITY_TEXT.newer} variant="secondary" href={newerHref} isDisabled={page <= 1} onClick={go(newerHref)} />
      <Text hasTabularNumbers>
        Page <AnimatedCount value={page} />
      </Text>
      <Button label={ACTIVITY_TEXT.older} variant="secondary" href={olderHref} isDisabled={!hasOlder} onClick={go(olderHref)} />
    </HStack>
  );
}
