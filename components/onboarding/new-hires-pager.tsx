"use client";

import { ONBOARDING_TEXT } from "@/components/onboarding/text";
import { ListPager } from "@/components/ui/list-pager";

type Props = { page: number; pageSize: number; totalItems: number };

/** Pages under the new-hires list: the one pager of every list (Story 12 check 31). */
export function NewHiresPager({ page, pageSize, totalItems }: Props) {
  return <ListPager page={page} pageSize={pageSize} totalItems={totalItems} label={ONBOARDING_TEXT.pagesLabel} />;
}
