"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { HStack } from "@astryxdesign/core/HStack";
import { Pagination } from "@astryxdesign/core/Pagination";
import { PAGE_SIZES } from "@/components/people/text";


/** Pages under the directory table. The page and size live in the address, next to the filters. */
export function DirectoryPager({ page, pageSize, totalItems }: { page: number; pageSize: number; totalItems: number }) {
  const router = useRouter();
  const current = useSearchParams();

  const go = (nextPage: number, nextSize: number) => {
    const params = new URLSearchParams(current.toString());
    if (nextPage > 1) params.set("page", String(nextPage));
    else params.delete("page");
    if (nextSize !== PAGE_SIZES[0]) params.set("size", String(nextSize));
    else params.delete("size");
    router.push(params.size > 0 ? `/people?${params}` : "/people");
  };

  return (
    <HStack hAlign="end">
      <Pagination
        page={page}
        pageSize={pageSize}
        totalItems={totalItems}
        pageSizeOptions={PAGE_SIZES}
        onChange={(next) => go(next, pageSize)}
        onPageSizeChange={(size) => go(1, size)}
        size="sm"
        label="Pages of people"
      />
    </HStack>
  );
}
