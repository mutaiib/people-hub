import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";

type Props = {
  title: string;
  back?: { label: string; href: string };
  /** A small line above the title, such as today's date on Home. */
  eyebrow?: string;
  /** One line under the title that says what the page is for. */
  help?: string;
  /** The message after an action: a `Notice`. */
  notice?: React.ReactNode;
  /** The one main action of the page. */
  action?: React.ReactNode;
  /** `form` limits the width for a form, `wide` for a list. */
  width?: "form" | "wide";
  children: React.ReactNode;
};

const WIDTHS = { form: "max-w-[560px]", wide: "max-w-[1200px]" } as const;

/** The frame of every page: back link, notice, title, help, the main action, padding and width. */
export function Page({ title, back, eyebrow, help, notice, action, width = "wide", children }: Props) {
  return (
    <div className={`w-full p-4 md:p-6 ${WIDTHS[width]}`}>
      <VStack gap={4}>
        {back ? (
          <Link href={back.href} isStandalone hasUnderline>
            {back.label}
          </Link>
        ) : null}
        {notice}
        <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
          <VStack gap={1}>
            {eyebrow ? <Text type="supporting">{eyebrow}</Text> : null}
            <Heading level={1}>{title}</Heading>
            {help ? <Text as="p">{help}</Text> : null}
          </VStack>
          {action}
        </HStack>
        {width === "form" ? <Card padding={4}>{children}</Card> : children}
      </VStack>
    </div>
  );
}
