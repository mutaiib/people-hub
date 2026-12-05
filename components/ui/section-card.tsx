import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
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
  children: React.ReactNode;
};

/** A white card with a title, its count and a "See all" link. The one frame of a part of a screen. */
export function SectionCard({ title, count, seeAll, aside, children }: Props) {
  return (
    <Card padding={4}>
      <VStack gap={3}>
        <HStack hAlign="between" vAlign="center" gap={3}>
          <Heading level={2}>
            {title}
            {count !== undefined ? (
              <Text as="span" type="supporting" hasTabularNumbers>
                {" · "}
                {count}
              </Text>
            ) : null}
          </Heading>
          {seeAll ? (
            <Link href={seeAll.href} isStandalone>
              {seeAll.label}
            </Link>
          ) : aside ? (
            <Text type="supporting">{aside}</Text>
          ) : null}
        </HStack>
        {children}
      </VStack>
    </Card>
  );
}
