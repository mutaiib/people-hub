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
  /** The same link as one prop (older screens): `label` is `linkLabel`. */
  seeAll?: { label: string; href: string };
  /** Text on the right when there is no link, such as the week. */
  aside?: string;
  /** Controls on the right, before "See all", such as a switch. */
  tools?: React.ReactNode;
  children: React.ReactNode;
};

/** A white card with a title, its count and a arrow link beside its title. The one frame of a part of a screen. */
export function SectionCard({ title, count, href, linkLabel, seeAll, aside, tools, children }: Props) {
  const link = href && linkLabel ? { href, label: linkLabel } : seeAll;
  return (
    <Card padding={4}>
      <VStack gap={3}>
        <HStack hAlign="between" vAlign="center" gap={3}>
          <HStack gap={1} vAlign="center">
          <Text as="h2" size="lg" weight="semibold">
            {title}
            {count !== undefined ? (
              <Text as="span" type="supporting" hasTabularNumbers>
                {" · "}
                {count}
              </Text>
            ) : null}
          </Text>
          {link ? <SeeAllLink href={link.href} label={link.label} /> : null}
          </HStack>
          <HStack gap={3} vAlign="center">
            {/* Controls sit in the header on wider screens and on their own line on a phone. */}
            {tools ? <div className="hidden md:block">{tools}</div> : null}
            {aside ? <Text type="supporting">{aside}</Text> : null}
          </HStack>
        </HStack>
        {tools ? <div className="md:hidden">{tools}</div> : null}
        {children}
      </VStack>
    </Card>
  );
}
