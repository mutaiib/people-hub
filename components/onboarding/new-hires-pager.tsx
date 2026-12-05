"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { ONBOARDING_TEXT } from "@/components/onboarding/text";
import { withoutOneTime } from "@/components/ui/one-time";

type Props = { page: number; pageSize: number; totalItems: number };

/**
 * Newer / Older under the new-hires list. Both buttons always show; the one that cannot be used is
 * disabled, so nothing moves. The page lives in the address as `?page=`; the scroll place is kept.
 */
export function NewHiresPager({ page, pageSize, totalItems }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const current = useSearchParams();
  const last = Math.max(1, Math.ceil(totalItems / pageSize));
  const from = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalItems);

  const go = (next: number) => {
    const params = withoutOneTime(current);
    if (next > 1) params.set("page", String(next));
    else params.delete("page");
    const text = params.toString();
    router.push(text ? `${pathname}?${text}` : pathname, { scroll: false });
  };

  return (
    <HStack gap={2} vAlign="center" role="group" aria-label={ONBOARDING_TEXT.pagesLabel}>
      <span className="inline-block min-w-[96px] text-start md:text-end">
        <Text type="supporting" hasTabularNumbers>{`${from}–${to} of ${totalItems}`}</Text>
      </span>
      <Button label={ONBOARDING_TEXT.newer} variant="secondary" size="sm" isDisabled={page <= 1} onClick={() => go(page - 1)} />
      <Button label={ONBOARDING_TEXT.older} variant="secondary" size="sm" isDisabled={page >= last} onClick={() => go(page + 1)} />
    </HStack>
  );
}
