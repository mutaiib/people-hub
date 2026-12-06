import { AnimatedCount } from "@/components/ui/animated-count";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import NextLink from "next/link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

type Props = {
  title: string;
  /** The number beside the title: "Waiting for your approval · 6". */
  count?: number;
  /** A different number on a phone, where the card lists something else (Home's My tasks has no tabs there). */
  phoneCount?: number;
  /** The page the card opens: the title becomes its link. */
  href?: string;
  /** Names where `href` goes, spoken and shown as a tooltip: "Open My leave". Required with `href`. */
  linkLabel?: string;
  /** Text on the right when there is no link, such as the week. */
  aside?: string;
  /** Controls on the right of the title, before the link, such as a switch. */
  tools?: React.ReactNode;
  children: React.ReactNode;
};

/** A white card with a title (a link when `href` is given) and its count. The one frame of a part of a screen. */
export function SectionCard({ title, count, phoneCount, href, linkLabel, aside, tools, children }: Props) {
  const link = href && linkLabel ? { href, label: linkLabel } : undefined;
  return (
    <Card padding={4}>
      <VStack gap={3}>
        {/* Controls sit in the header on wider screens and wrap to their own line on a phone. */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <HStack gap={1} vAlign="center">
            <Text as="h2" size="lg" weight="semibold">
              {link ? (
                // The title itself opens the page (check 39: no arrow icons). It reads as a heading and
                // shows it is a link on hover and focus.
                <NextLink
                  href={link.href}
                  title={link.label}
                  className="ph-card-title-link rounded-sm text-inherit no-underline decoration-2 underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {title}
                </NextLink>
              ) : (
                title
              )}
              {count !== undefined ? (
                <Text as="span" type="supporting" hasTabularNumbers>
                  {" · "}
                  {phoneCount !== undefined && phoneCount !== count ? (
                    <>
                      <span className="md:hidden"><AnimatedCount value={phoneCount} /></span>
                      <span className="max-md:hidden"><AnimatedCount value={count} /></span>
                    </>
                  ) : (
                    <AnimatedCount value={count} />
                  )}
                </Text>
              ) : null}
            </Text>
          </HStack>
          {aside && !tools ? <Text type="supporting">{aside}</Text> : null}
          {tools ? (
            <div className="flex w-full min-w-0 items-center gap-3 md:w-auto">
              {tools}
              {aside ? <Text type="supporting">{aside}</Text> : null}
            </div>
          ) : null}
        </div>
        {children}
      </VStack>
    </Card>
  );
}
