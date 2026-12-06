import { Card } from "@astryxdesign/core/Card";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/HStack";
import { InfoTip } from "@astryxdesign/core/InfoTip";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { BALANCE_TEXT, LABELS } from "@/components/leave/text";
import { companyToday } from "@/components/ui/today";
import { LeaveMeter } from "@/components/ui/leave-meter";
import {
  formatDays,
  formatNumber,
  formatRequestDates,
} from "@/components/ui/format";
import type { Card as Balance, DaysGiven } from "@/lib/domain/leave-balance";

/**
 * One compact card per leave type: the days left, a meter of the days left, waiting and used, and one
 * grey line. Each card keeps its own height: opening one card's Details grows only that card (the
 * grid aligns its cards to the top; owner audit, 6 Dec 2026).
 */
export function BalanceCards({ cards }: { cards: Balance[] }) {
  const today = companyToday();
  if (cards.length === 0) return <Text as="p">{BALANCE_TEXT.noTypes}</Text>;

  return (
    <Grid columns={{ minWidth: 260 }} gap={4} className="ph-balance-grid">
      {cards.map((card) => {
        return (
          <Card key={card.leaveTypeId} padding={5}>
            <VStack gap={2}>
              <HStack gap={1} vAlign="center">
                <Text as="div" weight="semibold">
                  {card.name}
                </Text>
                {/* How the number is worked out (006 Story 9 check 6, LV-1). */}
                <span className="ph-tap-24">
                  <InfoTip label={BALANCE_TEXT.whyLabel} content={givenText(card.given)} />
                </span>
              </HStack>
              <HStack gap={1} vAlign="end">
                <Text as="span" size="2xl" weight="semibold" hasTabularNumbers>
                  {numberOrNoLimit(card.available)}
                </Text>
                {card.available === null ? null : (
                  <Text type="supporting">{BALANCE_TEXT.daysLeft}</Text>
                )}
              </HStack>
              {/* Unpaid says "No limit" once (owner audit, 6 Dec 2026): its line and the meter's room
                  stay empty, so its Details sits level with the other cards'. */}
              <Text as="p" type="supporting" className="min-h-[1lh]">
                {BALANCE_TEXT.ofLine(card.allocated, card.pending)}
              </Text>
              {card.allocated !== null && card.allocated > 0 ? (
                <LeaveMeter name={card.name} allocated={card.allocated} used={card.used} pending={card.pending} />
              ) : (
                <span aria-hidden="true" className="block h-2" />
              )}
              <div className="ph-tap-btn">
              <Collapsible
                defaultIsOpen={false}
                trigger={<Text type="supporting">{BALANCE_TEXT.bookedHeading}</Text>}
              >
                {card.requests.length === 0 ? (
                  <Text type="supporting">{BALANCE_TEXT.nothingBooked}</Text>
                ) : (
                  <VStack as="ul" gap={1}>
                    {card.requests.map((request) => (
                      <li key={`${request.startDate} ${request.endDate} ${request.status}`}>
                        <Text type="supporting" hasTabularNumbers>
                          {formatRequestDates(request.startDate, request.endDate, request.halfDay)} · {formatDays(request.days)} ·{" "}
                          {BALANCE_TEXT.bookingStatus(request.status, request.endDate, today)}
                        </Text>
                      </li>
                    ))}
                  </VStack>
                )}
              </Collapsible>
              </div>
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
