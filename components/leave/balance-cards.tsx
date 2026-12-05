import { Card } from "@astryxdesign/core/Card";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { List, ListItem } from "@astryxdesign/core/List";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { BALANCE_TEXT, LABELS, REQUEST_STATUS_LABELS } from "@/components/leave/text";
import { formatDays, formatNumber, formatRequestDates } from "@/components/ui/format";
import type { Card as Balance, DaysGiven } from "@/lib/domain/leave-balance";

/**
 * One card per leave type with its four numbers, and how they are worked out: the days given and
 * why, and each request that used or holds days (006 Story 9 check 6, LV-1).
 */
export function BalanceCards({ cards }: { cards: Balance[] }) {
  if (cards.length === 0) return <Text as="p">{BALANCE_TEXT.noTypes}</Text>;

  return (
    <Grid columns={{ minWidth: 220 }} gap={4}>
      {cards.map((card) => (
        <Card key={card.leaveTypeId}>
          <VStack gap={3}>
            <Heading level={3}>{card.name}</Heading>
            <VStack gap={0}>
              <Text as="div" size="3xl" weight="bold" hasTabularNumbers>
                {numberOrNoLimit(card.available)}
              </Text>
              <Text type="supporting">{BALANCE_TEXT.available}</Text>
            </VStack>
            <MetadataList>
              <MetadataListItem label={BALANCE_TEXT.allocated}>{numberOrNoLimit(card.allocated)}</MetadataListItem>
              <MetadataListItem label={BALANCE_TEXT.used}>{formatNumber(card.used)}</MetadataListItem>
              <MetadataListItem label={BALANCE_TEXT.pending}>{formatNumber(card.pending)}</MetadataListItem>
            </MetadataList>
            <Text as="p" type="supporting">
              {givenText(card.given)}
            </Text>
            {card.requests.length === 0 ? (
              <Text as="p" type="supporting">
                {BALANCE_TEXT.noRequestsUsing}
              </Text>
            ) : (
              <Collapsible defaultIsOpen={false} trigger={BALANCE_TEXT.requestsUsing(card.requests.length)}>
                <List density="compact" hasDividers edge="flush">
                  {card.requests.map((request) => (
                    <ListItem
                      key={request.id ?? `${request.startDate}-${request.endDate}`}
                      label={formatRequestDates(request.startDate, request.endDate, request.halfDay)}
                      description={REQUEST_STATUS_LABELS[request.status]}
                      endContent={<Text type="supporting">{formatDays(request.days)}</Text>}
                    />
                  ))}
                </List>
              </Collapsible>
            )}
          </VStack>
        </Card>
      ))}
    </Grid>
  );
}

/** Why the card has its days, in words. */
function givenText(given: DaysGiven): string {
  if (given.why === "joined_this_year" && given.yearlyDays !== null && given.monthsLeft !== null) {
    return BALANCE_TEXT.givenJoined(formatDays(given.yearlyDays), given.monthsLeft, formatDays(given.days ?? 0));
  }
  return given.days === null ? BALANCE_TEXT.givenNoLimit : BALANCE_TEXT.givenDefault;
}

function numberOrNoLimit(n: number | null): string {
  return n === null ? LABELS.noLimit : formatNumber(n);
}
