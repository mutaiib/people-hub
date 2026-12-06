"use client";

import { createContext, useContext } from "react";
import type { PageLook } from "@/components/ui/page-look-for";

// Which Home and lists this person gets, for the loading outlines only (page-look-for.ts).

const PageLookContext = createContext<PageLook>("employee");

export function PageLookProvider({ look, children }: { look: PageLook; children: React.ReactNode }) {
  return <PageLookContext.Provider value={look}>{children}</PageLookContext.Provider>;
}

export function usePageLook(): PageLook {
  return useContext(PageLookContext);
}
