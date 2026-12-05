"use client";

import { DIRECTORY_TEXT, PAGE_SIZES } from "@/components/people/text";
import { ListPager } from "@/components/ui/list-pager";

/** Pages under the directory table: the one pager of every list, with the size picker (Story 12 check 31). */
export function DirectoryPager({ page, pageSize, totalItems }: { page: number; pageSize: number; totalItems: number }) {
  return <ListPager page={page} pageSize={pageSize} totalItems={totalItems} label={DIRECTORY_TEXT.pagesLabel} pageSizes={PAGE_SIZES} />;
}
