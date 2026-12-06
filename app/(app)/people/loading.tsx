"use client";

import { usePathname } from "next/navigation";
import { PageLoading } from "@/components/ui/states";

// This outline also shows when a person's page opens from elsewhere in People (the address is
// already the person's), so it draws the page being opened (Story 12 check 41).
export default function Loading() {
  const path = usePathname() ?? "";
  if (/^\/people\/[^/]+\/history$/.test(path)) return <PageLoading shape="person-history" />;
  if (/^\/people\/[^/]+\/leave$/.test(path)) return <PageLoading shape="person-leave" />;
  if (/^\/people\/[^/]+$/.test(path) && path !== "/people/new") return <PageLoading shape="person" />;
  return <PageLoading shape="people" />;
}
