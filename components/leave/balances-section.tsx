import { HStack } from "@astryxdesign/core/HStack";
import { Heading } from "@astryxdesign/core/Heading";
import { VStack } from "@astryxdesign/core/VStack";
import { BalanceCards } from "@/components/leave/balance-cards";
import { BALANCE_TEXT, YEAR_TEXT } from "@/components/leave/text";
import { Switch } from "@/components/ui/switch";
import type { Card } from "@/lib/domain/leave-balance";
import { PendingRegion } from "@/components/ui/view-change";

/** "Balances for 2026" with the year choice beside it, then the cards (006 Story 11 check 37). The same on My leave and a person's leave. */
export function BalancesSection({ cards, year, thisYear, nextYear }: { cards: Card[]; year: number; thisYear: number; nextYear: number }) {
  return (
    <VStack gap={4}>
      <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
        <Heading level={2}>{BALANCE_TEXT.heading(year)}</Heading>
        <Switch
          label={YEAR_TEXT.switchLabel}
          param="year"
          defaultValue={String(thisYear)}
          value={String(year)}
          size="sm"
          region="balances"
          choices={[
            { value: String(thisYear), label: String(thisYear) },
            { value: String(nextYear), label: String(nextYear) },
          ]}
        />
      </HStack>
      {/* The year drives the cards: they dim while the other year loads (check 35). */}
      <PendingRegion region="balances">
        <BalanceCards cards={cards} />
      </PendingRegion>
    </VStack>
  );
}
