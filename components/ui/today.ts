import "server-only";
import { getConfig } from "@/lib/config";
import { todayInZone } from "@/lib/domain/dates";

/** Today in the company's time zone as YYYY-MM-DD: what dates are shown against. Server side only. */
export function companyToday(): string {
  return todayInZone(getConfig().COMPANY_TIME_ZONE, new Date());
}
