import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

type Props = {
  title: string;
  /** The number beside the title: "Waiting for your approval · 6". */
  count?: number;
  /** The link on the right: "See all". */
  seeAll?: { label: string; href: string };
  /** Text on the right when there is no link, such as the week. */
  aside?: string;
  /** Controls on the right, before "See all", such as a switch. */
  tools?: React.ReactNode;
  children: React.ReactNode;
};

/** A white card with a title, its count and a "See all" link. The one frame of a part of a screen. */
export function SectionCard({ title, count, seeAll, aside, tools, children }: Props) {
  return (
    <Card padding={3}>
      <VStack gap={2}>
        <HStack hAlign="between" vAlign="center" gap={3}>
          <Text as="h2" size="lg" weight="semibold">
            {title}
            {count !== undefined ? (
              <Text as="span" type="supporting" hasTabularNumbers>
                {" · "}
                {count}
              </Text>
            ) : null}
          </Text>
          <HStack gap={3} vAlign="center">
            {/* Controls sit in the header on wider screens and on their own line on a phone. */}
            {tools ? <div className="hidden md:block">{tools}</div> : null}
            {seeAll ? (
              <Link href={seeAll.href} isStandalone>
                {seeAll.label}
              </Link>
            ) : aside ? (
              <Text type="supporting">{aside}</Text>
            ) : null}
          </HStack>
        </HStack>
        {tools ? <div className="md:hidden">{tools}</div> : null}
        {children}
      </VStack>
    </Card>
  );
}
