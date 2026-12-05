import "server-only";
import { cache } from "react";
import type { Grant } from "@/lib/auth/guard";
import { getHeadcount, listOffThisWeek } from "@/lib/data/home";
import { listPendingForApprover } from "@/lib/data/leave";
import { listNewHires } from "@/lib/data/onboarding";

// Home's reads, each made once per page load: the figure cards at the top and the parts below
// share the same answer, so the page reads nothing new.

export const loadPending = cache((grant: Grant) => listPendingForApprover(grant));
export const loadNewHires = cache((grant: Grant, today: string) => listNewHires(grant, today));
export const loadOffWeek = cache((grant: Grant, today: string) => listOffThisWeek(grant, today));
export const loadHeadcount = cache((grant: Grant) => getHeadcount(grant));
