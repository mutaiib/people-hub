"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { HStack } from "@astryxdesign/core/HStack";
import { Pagination } from "@astryxdesign/core/Pagination";
import { playCountIn } from "@/components/ui/animated-count";
import { withoutOneTime } from "@/components/ui/one-time";
import { useViewChange, ViewLinks } from "@/components/ui/view-change";

type Props = {
  page: number;
  pageSize: number;
  /** Everything in the list, not the page: "1–10 of 147". */
  totalItems: number;
  /** The navigation's spoken name: "People pages". */
  label: string;
  /** Sizes to pick from, the first the default (People). Without it there is no size picker. */
  pageSizes?: readonly number[];
  /** The PendingRegion of the list, which dims while the next page loads (check 35). */
  region?: string;
};

/**
 * The one pager of every list (006 Story 12 check 31): under the list at the right, "1–10 of 147"
 * with Previous and Next, and on People a size picker. The page (`?page=`) and size (`?size=`) live
 * in the address next to the list's filters; each page is a link, so it opens in a new tab and Back
 * returns to it. The count has a fixed-width slot, so nothing beside it moves when it changes.
 */
export function ListPager({ page, pageSize, totalItems, label, pageSizes, region }: Props) {
  const { go } = useViewChange(region);
  const pathname = usePathname();
  const current = useSearchParams();
  const box = useRef<HTMLElement>(null);
  const first = useRef(true);

  // "1–10 of N" is drawn by the pager: when it changes its text eases in like every count.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    playCountIn(box.current?.querySelector(".astryx-pagination-list .astryx-text") ?? null);
  }, [page, pageSize, totalItems]);

  const href = (nextPage: number, nextSize: number) => {
    const params = withoutOneTime(current);
    if (nextPage > 1) params.set("page", String(nextPage));
    else params.delete("page");
    if (pageSizes && nextSize !== pageSizes[0]) params.set("size", String(nextSize));
    else params.delete("size");
    const text = params.toString();
    return text ? `${pathname}?${text}` : pathname;
  };

  return (
    <HStack ref={box} hAlign="end" className="[&_.astryx-pagination-list_.astryx-text]:inline-block [&_.astryx-pagination-list_.astryx-text]:min-w-[112px] [&_.astryx-pagination-list_.astryx-text]:text-end">
      <ViewLinks region={region}>
      <Pagination
        page={page}
        pageSize={pageSize}
        totalItems={totalItems}
        {...(pageSizes ? { pageSizeOptions: [...pageSizes], onPageSizeChange: (size: number) => go(href(1, size), { scroll: false }) } : {})}
        variant="count"
        getPageHref={(next, size) => href(next, size ?? pageSize)}
        onChange={() => {}}
        label={label}
      />
      </ViewLinks>
    </HStack>
  );
}
