import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { loadOverview } from "@/app/(app)/_home/overview";
import { BALANCE_TEXT, LABELS } from "@/components/leave/text";
import { formatNumber } from "@/components/ui/format";
import { EmptyList } from "@/components/ui/states";
import { LeaveMeter, LeaveMeterKey } from "@/components/ui/leave-meter";
import type { Grant } from "@/lib/auth/guard";
import { getConfig } from "@/lib/config";
import { todayInZone } from "@/lib/domain/dates";
import { yearOf } from "@/lib/domain/leave-days";

/**
 * Home, "My leave": one line per leave type: the name, a bar split into used, pending and left, and
 * "12 left". The used line shows only once days are used or waiting. The bar is decoration; the words beside it carry the numbers.
 */
export async function BalancesPart({ grant }: { grant: Grant }) {
  const thisYear = yearOf(
    todayInZone(getConfig().COMPANY_TIME_ZONE, new Date()),
  );
  const { cards } = await loadOverview(grant, thisYear);
  if (cards.length === 0)
    return <EmptyList title={BALANCE_TEXT.noTypes} icon="calendar" />;

  return (
    <VStack gap={3}>
      <VStack as="ul" gap={2}>
        {cards.map((card) => {
          const hasBar = card.allocated !== null && card.allocated > 0;
          const busy = card.used > 0 || card.pending > 0;
          return (
            <VStack as="li" key={card.leaveTypeId} gap={0}>
              <HStack gap={3} vAlign="center">
                <HStack width={64}>
                  <Text weight="medium">{card.name}</Text>
                </HStack>
                <span className="min-w-0 flex-1">
                  {hasBar ? (
                    <LeaveMeter
                      name={card.name}
                      allocated={card.allocated ?? 0}
                      used={card.used}
                      pending={card.pending}
                    />
                  ) : null}
                </span>
                <HStack width={72} justify="end">
                  <Text hasTabularNumbers>
                    {card.available === null
                      ? LABELS.noLimit
                      : `${formatNumber(card.available)} of ${formatNumber(card.allocated ?? 0)}`}
                  </Text>
                </HStack>
              </HStack>
              {hasBar && busy ? (
                <Text type="supporting" hasTabularNumbers>
                  {BALANCE_TEXT.usedLine(card.used, card.pending)}
                </Text>
              ) : null}
            </VStack>
          );
        })}
      </VStack>
      <LeaveMeterKey />
    </VStack>
  );
}
