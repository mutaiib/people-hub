"use client";

import { useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { HStack } from "@astryxdesign/core/HStack";
import { Pagination } from "@astryxdesign/core/Pagination";
import { DIRECTORY_TEXT, PAGE_SIZES } from "@/components/people/text";
import { playCountIn } from "@/components/ui/animated-count";
import { withoutOneTime } from "@/components/ui/one-time";

/**
 * Pages under the directory table. The page and size live in the address, next to the filters. Each
 * page is a link, so it opens in a new tab and Back returns to it.
 */
export function DirectoryPager({ page, pageSize, totalItems }: { page: number; pageSize: number; totalItems: number }) {
  const router = useRouter();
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
    if (nextSize !== PAGE_SIZES[0]) params.set("size", String(nextSize));
    else params.delete("size");
    return params.size > 0 ? `/people?${params}` : "/people";
  };

  return (
    // The "1–10 of N" text has a fixed-width slot, so the page-size select never moves when it changes.
    <HStack ref={box} hAlign="end" className="[&_.astryx-pagination-list_.astryx-text]:inline-block [&_.astryx-pagination-list_.astryx-text]:min-w-[112px] [&_.astryx-pagination-list_.astryx-text]:text-end">
      <Pagination
        page={page}
        pageSize={pageSize}
        totalItems={totalItems}
        pageSizeOptions={PAGE_SIZES}
        variant="count"
        getPageHref={(next, size) => href(next, size ?? pageSize)}
        onChange={() => {}}
        onPageSizeChange={(size) => router.push(href(1, size), { scroll: false })}
        label={DIRECTORY_TEXT.pagesLabel}
      />
    </HStack>
  );
}
