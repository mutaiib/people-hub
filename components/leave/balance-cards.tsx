import { Card } from "@astryxdesign/core/Card";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { InfoTip } from "@astryxdesign/core/InfoTip";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { BALANCE_TEXT, LABELS } from "@/components/leave/text";
import {
  formatDays,
  formatNumber,
  formatRequestDates,
} from "@/components/ui/format";
import type { Card as Balance, DaysGiven } from "@/lib/domain/leave-balance";

/** One compact card per leave type: the days left, a bar of the days taken, and one grey line. */
export function BalanceCards({ cards }: { cards: Balance[] }) {
  if (cards.length === 0) return <Text as="p">{BALANCE_TEXT.noTypes}</Text>;

  return (
    <Grid columns={{ minWidth: 200 }} gap={3}>
      {cards.map((card) => {
        const taken = card.used + card.pending;
        return (
          <Card key={card.leaveTypeId} padding={3}>
            <VStack gap={1}>
              <HStack gap={1} vAlign="center">
                <Text as="div" weight="semibold">
                  {card.name}
                </Text>
                {/* How the number is worked out (006 Story 9 check 6, LV-1). */}
                <InfoTip label={BALANCE_TEXT.whyLabel} content={givenText(card.given)} />
              </HStack>
              <HStack gap={1} vAlign="end">
                <Text as="span" size="2xl" weight="semibold" hasTabularNumbers>
                  {numberOrNoLimit(card.available)}
                </Text>
                {card.available === null ? null : (
                  <Text type="supporting">{BALANCE_TEXT.daysLeft}</Text>
                )}
              </HStack>
              <Text as="p" type="supporting">
                {BALANCE_TEXT.ofLine(card.allocated, card.pending)}
              </Text>
              {card.allocated !== null && card.allocated > 0 ? (
                <ProgressBar
                  label={`${card.name}: ${formatNumber(taken)} of ${formatNumber(card.allocated)}`}
                  isLabelHidden
                  value={Math.min(taken, card.allocated)}
                  max={card.allocated}
                  variant="neutral"
                />
              ) : null}
              {card.requests.length > 0 ? (
                <Collapsible
                  defaultIsOpen={false}
                  trigger={
                    <Text type="supporting">
                      {BALANCE_TEXT.requestsUsing(card.requests.length)}
                    </Text>
                  }
                >
                  <VStack as="ul" gap={1}>
                    {card.requests.map((request) => (
                      <li
                        key={`${request.startDate} ${request.endDate} ${request.status}`}
                      >
                        <HStack gap={2} hAlign="between">
                          <Text type="supporting">
                            {formatRequestDates(
                              request.startDate,
                              request.endDate,
                              request.halfDay,
                            )}
                          </Text>
                          <Text type="supporting" hasTabularNumbers>
                            {formatDays(request.days)}
                            {request.status === "pending"
                              ? ` · ${BALANCE_TEXT.pending}`
                              : ""}
                          </Text>
                        </HStack>
                      </li>
                    ))}
                  </VStack>
                </Collapsible>
              ) : null}
            </VStack>
          </Card>
        );
      })}
    </Grid>
  );
}

/** Why the card has its days, in words. */
function givenText(given: DaysGiven): string {
  if (
    given.why === "joined_this_year" &&
    given.yearlyDays !== null &&
    given.monthsLeft !== null
  ) {
    return BALANCE_TEXT.givenJoined(
      formatDays(given.yearlyDays),
      given.monthsLeft,
      formatDays(given.days ?? 0),
    );
  }
  return given.days === null
    ? BALANCE_TEXT.givenNoLimit
    : BALANCE_TEXT.givenDefault;
}

function numberOrNoLimit(n: number | null): string {
  return n === null ? LABELS.noLimit : formatNumber(n);
}
