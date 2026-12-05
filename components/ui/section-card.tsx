import { AnimatedCount } from "@/components/ui/animated-count";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { SeeAllLink } from "@/components/ui/see-all-link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

type Props = {
  title: string;
  /** The number beside the title: "Waiting for your approval · 6". */
  count?: number;
  /** The page the card opens: a small up-right arrow beside the title. */
  href?: string;
  /** Names where `href` goes, spoken and shown as a tooltip: "Open My leave". Required with `href`. */
  linkLabel?: string;
  /** Text on the right when there is no link, such as the week. */
  aside?: string;
  /** Controls on the right, before "See all", such as a switch. */
  tools?: React.ReactNode;
  children: React.ReactNode;
};

/** A white card with a title, its count and a arrow link beside its title. The one frame of a part of a screen. */
export function SectionCard({ title, count, href, linkLabel, aside, tools, children }: Props) {
  const link = href && linkLabel ? { href, label: linkLabel } : undefined;
  return (
    <Card padding={4}>
      <VStack gap={3}>
        {/* Controls sit in the header on wider screens and wrap to their own line on a phone. */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <HStack gap={1} vAlign="center">
            <Text as="h2" size="lg" weight="semibold">
              {title}
              {count !== undefined ? (
                <Text as="span" type="supporting" hasTabularNumbers>
                  {" · "}
                  <AnimatedCount value={count} />
                </Text>
              ) : null}
            </Text>
            {link ? <SeeAllLink href={link.href} label={link.label} /> : null}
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
