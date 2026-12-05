import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { TextLink } from "@/components/ui/link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Breadcrumbs, BreadcrumbItem } from "@astryxdesign/core/Breadcrumbs";
import { AppIcon } from "@/components/ui/app-icon";
import { PageTabs, type PageTab } from "@/components/ui/page-tabs";
import type { Crumb } from "@/components/ui/crumbs";
import { Arrival } from "@/components/ui/arrival";
import { PendingRegion } from "@/components/ui/view-change";
import { TABS_REGION } from "@/components/ui/view-pending";

type Props = {
  title: string;
  back?: { label: string; href: string };
  /** Where the page sits, above the title: `People › Sara Khan › Leave`. The last crumb has no link. A phone shows only the step back. */
  breadcrumbs?: Crumb[];
  /** The main sections of the thing this page is about, as tabs under the title (for example Profile | Leave). */
  tabs?: { label: string; value: string; items: PageTab[] };
  /** A small line above the title, such as today's date on Home. */
  eyebrow?: string;
  /** One line under the title that says what the page is for. Pass "" to keep its space when there is nothing to say. */
  help?: React.ReactNode;
  /** The message after an action: a `Notice`. */
  notice?: React.ReactNode;
  /** Shown left of the title, such as a person's avatar. */
  media?: React.ReactNode;
  /** Shown beside the title, such as a status badge. */
  titleAside?: React.ReactNode;
  /** The one main action of the page. */
  action?: React.ReactNode;
  /** `form` limits the width for a form, `wide` for a list. */
  width?: "form" | "split" | "wide";
  children: React.ReactNode;
};

const WIDTHS = { form: "max-w-[560px]", split: "max-w-[1000px]", wide: "max-w-[1200px]" } as const;

/** The frame of every page: back link, notice, title, help, the main action, padding and width. */
export function Page({
  title,
  back,
  breadcrumbs,
  tabs,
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
      {/* The cards rise in once when the page arrives (Story 12 check 36). */}
      <Arrival />
      <VStack gap={6}>
        {breadcrumbs ? <Crumbs crumbs={breadcrumbs} /> : null}
        {back ? <BackLink label={back.label} href={back.href} /> : null}
        {notice}
        {/* The eyebrow sits above the whole row, so the main action lines up with the title itself (check 34). */}
        <VStack gap={1}>
        {eyebrow ? <Text type="supporting">{eyebrow}</Text> : null}
        <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
          <HStack gap={3} vAlign="center">
            {media}
            <VStack gap={1}>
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
        </VStack>
        {tabs ? <PageTabs label={tabs.label} value={tabs.value} tabs={tabs.items} /> : null}
        {/* Under tabs, the panel dims while another tab loads (Story 12 check 35). */}
        {tabs ? <PendingRegion region={TABS_REGION}>{body(width, children)}</PendingRegion> : body(width, children)}
      </VStack>
    </div>
  );
}

function body(width: Props["width"], children: React.ReactNode) {
  return width === "form" ? <Card padding={5}>{children}</Card> : children;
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

/**
 * The trail above a page title. Always drawn on a page below a menu page, so the title sits at the
 * same height on all of them. A phone shows only "‹ parent" (the last crumb with a link).
 */
function Crumbs({ crumbs }: { crumbs: Crumb[] }) {
  const parent = [...crumbs].reverse().find((crumb) => crumb.href);
  return (
    <div className="min-h-6">
      <div className="hidden md:block">
        <Breadcrumbs separator="/" label="You are here">
          {crumbs.map((crumb, i) => (
            <BreadcrumbItem key={`${i}-${crumb.label}`} href={crumb.href} isCurrent={!crumb.href}>
              {crumb.label}
            </BreadcrumbItem>
          ))}
        </Breadcrumbs>
      </div>
      {parent?.href ? (
        <div className="md:hidden">
          <BackLink label={parent.label} href={parent.href} />
        </div>
      ) : null}
    </div>
  );
}
