import "server-only";
import { cache } from "react";
import type { Grant } from "@/lib/auth/guard";
import { getLeaveOverview } from "@/lib/data/leave";

/** The signed-in person's leave, read once for one page load: both leave parts of Home use it. */
export const loadOverview = cache((grant: Grant, year: number) => getLeaveOverview(grant, year));
