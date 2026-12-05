import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { TextLink } from "@/components/ui/link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { AppIcon } from "@/components/ui/app-icon";

type Props = {
  title: string;
  back?: { label: string; href: string };
  /** A small line above the title, such as today's date on Home. */
  eyebrow?: string;
  /** One line under the title that says what the page is for. Pass "" to keep its space when there is nothing to say. */
  help?: string;
  /** The message after an action: a `Notice`. */
  notice?: React.ReactNode;
  /** Shown left of the title, such as a person's avatar. */
  media?: React.ReactNode;
  /** Shown beside the title, such as a status badge. */
  titleAside?: React.ReactNode;
  /** The one main action of the page. */
  action?: React.ReactNode;
  /** `form` limits the width for a form, `wide` for a list. */
  width?: "form" | "wide";
  children: React.ReactNode;
};

const WIDTHS = { form: "max-w-[560px]", wide: "max-w-[1200px]" } as const;

/** The frame of every page: back link, notice, title, help, the main action, padding and width. */
export function Page({
  title,
  back,
  eyebrow,
  help,
  notice,
  media,
  titleAside,
  action,
  width = "wide",
  children,
}: Props) {
  return (
    <div className={`ph-fade-in w-full p-4 md:p-8 ${WIDTHS[width]}`}>
      <VStack gap={6}>
        {back ? <BackLink label={back.label} href={back.href} /> : null}
        {notice}
        <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
          <HStack gap={3} vAlign="center">
            {media}
            <VStack gap={1}>
              {eyebrow ? <Text type="supporting">{eyebrow}</Text> : null}
              <HStack gap={2} vAlign="center" wrap="wrap">
                <Heading level={1}>{title}</Heading>
                {titleAside}
              </HStack>
              {/* A page that passes `help` (even "") always draws the line and keeps its height, so a list that fills or empties moves nothing. */}
              {help !== undefined ? (
                <Text as="p" type="supporting" className="min-h-[1.5em]">
                  {help}
                </Text>
              ) : null}
            </VStack>
          </HStack>
          {action}
        </HStack>
        {width === "form" ? <Card padding={5}>{children}</Card> : children}
      </VStack>
    </div>
  );
}

/** The way back above a drill-down page's title: an arrow and where it goes. */
export function BackLink({ label, href }: { label: string; href: string }) {
  return (
    <TextLink href={href}>
      <HStack gap={1} vAlign="center">
        <AppIcon name="arrowLeft" />
        {label}
      </HStack>
    </TextLink>
  );
}
