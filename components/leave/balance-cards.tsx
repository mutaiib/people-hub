import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { BALANCE_TEXT, LABELS } from "@/components/leave/text";
import { formatNumber } from "@/components/ui/format";
import type { Card as Balance } from "@/lib/domain/leave-balance";

/** One card per leave type with its four numbers. */
export function BalanceCards({ cards }: { cards: Balance[] }) {
  if (cards.length === 0) return <Text as="p">{BALANCE_TEXT.noTypes}</Text>;

  return (
    <Grid columns={{ minWidth: 220 }} gap={4}>
      {cards.map((card) => (
        <Card key={card.leaveTypeId}>
          <VStack gap={3}>
            <Heading level={3}>{card.name}</Heading>
            <MetadataList>
              <MetadataListItem label={BALANCE_TEXT.allocated}>{numberOrNoLimit(card.allocated)}</MetadataListItem>
              <MetadataListItem label={BALANCE_TEXT.used}>{formatNumber(card.used)}</MetadataListItem>
              <MetadataListItem label={BALANCE_TEXT.pending}>{formatNumber(card.pending)}</MetadataListItem>
              <MetadataListItem label={BALANCE_TEXT.available}>{numberOrNoLimit(card.available)}</MetadataListItem>
            </MetadataList>
          </VStack>
        </Card>
      ))}
    </Grid>
  );
}

function numberOrNoLimit(n: number | null): string {
  return n === null ? LABELS.noLimit : formatNumber(n);
}
