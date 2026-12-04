import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { loadOverview } from "@/app/(app)/_home/overview";
import { HOME_LEAVE_TEXT } from "@/components/home/text";
import { BalanceCards } from "@/components/leave/balance-cards";
import type { Grant } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { todayInZone } from "@/lib/domain/dates";
import { yearOf } from "@/lib/domain/leave-days";

/** Home, "My leave balances": this year's cards. */
export async function BalancesPart({ grant }: { grant: Grant }) {
  const thisYear = yearOf(todayInZone(getConfig().COMPANY_TIME_ZONE, new Date()));
  const { cards } = await loadOverview(grant, thisYear);

  return (
    <VStack gap={3}>
      <Text as="p">{HOME_LEAVE_TEXT.forYear(thisYear)}</Text>
      <BalanceCards cards={cards} />
    </VStack>
  );
}
