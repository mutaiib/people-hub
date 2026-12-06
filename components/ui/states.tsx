"use client";

import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { type AppIconName } from "@/components/ui/app-icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { Text } from "@astryxdesign/core/Text";
import { EmptyArt, type EmptyArtName } from "@/components/ui/empty-art";
import { UI_TEXT } from "@/components/ui/text";
import { usePageLook } from "@/components/ui/page-look";
import type { PageLook } from "@/components/ui/page-look-for";

type Shape =
  | "home"
  | "my-leave"
  | "switch-list"
  | "people"
  | "onboarding"
  | "tabs-list"
  | "activity"
  | "table"
  | "profile"
  | "person"
  | "person-leave"
  | "person-history"
  | "checklist"
  | "assistant";

/** One grey shape. Its box (size, place) comes from `className`; the shape fills it. */
function Bone({ className, index = 0, radius }: { className: string; index?: number; radius?: 3 | 4 | "rounded" }) {
  return (
    <div className={className}>
      <Skeleton className="ph-skeleton" index={index} radius={radius} />
    </div>
  );
}

/** A card-sized block, with the cards' rounder corners. `height` in px, for sizes from a table. */
function CardShape({ className, index, height }: { className: string; index?: number; height?: number }) {
  if (height !== undefined) {
    return (
      <div className={className} style={{ height }}>
        <Skeleton className="ph-skeleton" index={index} radius={4} />
      </div>
    );
  }
  return <Bone className={className} index={index} radius={4} />;
}

/**
 * The page head, laid out as components/ui/page.tsx lays it out: the trail above a drill-down page,
 * the date line on Home, an avatar, the title line and the help line under it, and the main
 * buttons, beside the title from 768 px and on their own 44 px row under it on a phone. Home's
 * handwritten note takes its own line on a phone (`note`).
 */
function Head({ crumbs, eyebrow, avatar, help, longHelp, note, buttons = 0 }: { crumbs?: boolean; eyebrow?: boolean; avatar?: boolean; help?: boolean; longHelp?: boolean; note?: boolean; buttons?: number }) {
  const actions = Array.from({ length: buttons }, (_, i) => <Bone key={i} className="h-11 w-[130px] md:h-8" index={2} />);
  return (
    <>
      {crumbs ? (
        <div className="flex h-[27px] items-center md:h-8">
          <Bone className="h-4 w-[180px]" />
        </div>
      ) : null}
      <VStack gap={1}>
        {eyebrow ? (
          <div className="flex h-[22px] items-center">
            <Bone className="h-4 w-[140px]" />
          </div>
        ) : null}
        <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            {avatar ? <Bone className="size-16 shrink-0" radius="rounded" index={1} /> : null}
            <VStack gap={1}>
              <div className="flex h-9 items-center md:h-10">
                <Bone className="h-8 w-[200px] max-w-full" index={1} />
              </div>
              {help ? (
                // A person's line ("job · team · Joined …") takes two lines on a phone.
                <div className={`flex items-center ${longHelp ? "h-[48px]" : "h-[21px]"} md:h-[22px]`}>
                  <Bone className="h-4 w-[150px]" index={2} />
                </div>
              ) : null}
              {note ? (
                <div className="flex h-[27px] items-center md:hidden">
                  <Bone className="h-4 w-[150px]" index={2} />
                </div>
              ) : null}
            </VStack>
          </div>
          {buttons > 0 ? <div className="flex gap-2">{actions}</div> : null}
        </div>
      </VStack>
    </>
  );
}

/** Balances for the year with its switch, the leave cards, then the request tabs and their list. */
function LeaveBody() {
  return (
    <VStack gap={8}>
      <VStack gap={4}>
        <div className="flex h-[52px] items-center justify-between md:h-10">
          <Bone className="h-6 w-[190px] max-md:invisible" index={2} />
          <Bone className="h-[52px] w-[114px] md:h-10" index={2} />
        </div>
        {/* As the cards' grid: two to a row on a phone, else as many 260 px cards as fit; a last
            card alone on its row is shorter (Unpaid has no bar). */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fill,minmax(260px,1fr))] md:gap-4">
          {[0, 1, 2, 3].map((i) => (
            <CardShape key={i} className={i < 3 ? "h-[191px] md:h-[192px]" : "h-[191px] md:h-auto md:min-h-[176px]"} index={i + 3} />
          ))}
        </div>
      </VStack>
      <VStack gap={4}>
        <div className="flex h-[49px] items-center gap-6 md:h-[37px]">
          {[0, 1, 2].map((i) => (
            <Bone key={i} className="h-5 w-[72px]" index={i + 3} />
          ))}
        </div>
        <CardShape className="h-[180px] md:h-[131px]" index={5} />
      </VStack>
    </VStack>
  );
}

/** A person's tabs under the header: Profile, Leave, History. */
function PersonTabs({ count }: { count: number }) {
  return (
    <div className="flex h-[38px] items-center gap-6">
      {Array.from({ length: count }, (_, i) => (
        <Bone key={i} className="h-5 w-[56px]" index={i + 2} />
      ))}
    </div>
  );
}

/** A checklist: its progress ring and line, the tasks, then the "Next for you" card. */
function ChecklistBody({ tasks }: { tasks: string }) {
  return (
    <VStack gap={6}>
      <div className="flex items-center gap-4">
        <Bone className="size-[76px] shrink-0" radius="rounded" index={2} />
        <Bone className="h-6 w-[140px]" index={2} />
      </div>
      <CardShape className={tasks} index={3} />
      <CardShape className="h-[68px] md:h-16" index={4} />
    </VStack>
  );
}

/** Home's cards for each look, measured on the seeded data (check 41): two columns from 1024 px,
 * one column below in the phone's order. Heights in px; an xl: height is for 1280 px and up. */
const HOME_CARDS: Record<PageLook, { left: string[]; right: string[]; phone: number[] }> = {
  hr: { left: ["h-[343px]", "h-[329px]", "h-[189px] xl:h-[181px]"], right: ["h-[249px]", "h-[735px] xl:h-[589px]"], phone: [450, 316, 282, 242, 236] },
  manager: { left: ["h-[315px]", "h-[281px]", "h-[189px] xl:h-[181px]"], right: ["h-[735px] xl:h-[589px]"], phone: [422, 268, 130, 242] },
  employee: { left: ["h-[232px]", "h-[193px]"], right: ["h-[418px]", "h-[169px]"], phone: [254, 180, 156] },
  "new-hire": { left: ["h-[169px]", "h-[232px]", "h-[193px]"], right: ["h-[418px]", "h-[169px]"], phone: [248, 232, 180, 156] },
};

function HomeBody({ look }: { look: PageLook }) {
  const cards = HOME_CARDS[look];
  return (
    <>
      <div className="flex flex-col gap-4 md:gap-6 lg:hidden">
        {cards.phone.map((height, i) => (
          <CardShape key={i} className="" index={i + 3} height={height} />
        ))}
      </div>
      <div className="hidden grid-cols-[2fr_1fr] items-start gap-6 lg:grid">
        {[cards.left, cards.right].map((column, c) => (
          <div key={c} className="flex flex-col gap-6">
            {column.map((height, i) => (
              <CardShape key={i} className={height} index={i + 3 + c} />
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

/**
 * What a page shows while it loads: grey shapes where the page's own parts will be, at the same
 * places and about the same sizes at every width (Story 12 check 35), and a hidden "Loading".
 */
export function PageLoading({ shape }: { shape: Shape }) {
  const look = usePageLook();
  // HR and managers see a person's tabs (Profile, Leave, and History for HR); others see none.
  const tabbed = look === "hr" || look === "manager";
  return (
    <div className="w-full max-w-[1200px] p-4 md:p-8">
      <VisuallyHidden as="div" role="status">
        {UI_TEXT.loading}
      </VisuallyHidden>
      <VStack gap={6}>
        {shape === "home" ? (
          <>
            <Head eyebrow note buttons={look === "hr" ? 2 : 1} />
            <HomeBody look={look} />
          </>
        ) : null}
        {shape === "my-leave" ? (
          <>
            <Head buttons={1} />
            <LeaveBody />
          </>
        ) : null}
        {shape === "person-leave" ? (
          <>
            <Head crumbs avatar help longHelp buttons={look === "hr" ? 1 : 0} />
            {tabbed ? <PersonTabs count={look === "hr" ? 3 : 2} /> : null}
            <LeaveBody />
          </>
        ) : null}
        {shape === "switch-list" ? (
          <>
            <Head help />
            <div className="flex flex-wrap items-center gap-3">
              <Bone className="h-[52px] w-[200px] md:h-10" index={2} />
              <Bone className="h-[52px] w-[126px] md:h-10" index={2} />
            </div>
            <CardShape className={look === "hr" ? "h-[659px] md:h-[362px]" : "h-[494px] md:h-[296px]"} index={3} />
          </>
        ) : null}
        {shape === "people" ? (
          <>
            <Head help buttons={look === "hr" ? 2 : 0} />
            <VStack gap={3}>
              <Bone className="h-[52px] w-[152px] md:hidden" index={2} />
              <div className="flex h-11 items-center gap-2 md:h-10">
                <Bone className="h-11 min-w-0 flex-1 md:h-10 md:max-w-[320px]" index={2} />
                <Bone className="hidden h-10 w-[180px] md:block" index={2} />
                <Bone className="h-11 w-[91px] md:hidden" index={2} />
                <Bone className="ml-auto hidden h-8 w-[150px] md:block" index={2} />
              </div>
              <Bone className="hidden h-[26px] w-[560px] md:block" index={3} />
              <CardShape className="h-[878px] md:h-[634px]" index={4} />
            </VStack>
          </>
        ) : null}
        {shape === "onboarding" && look === "new-hire" ? (
          // A new hire's Onboarding is their own checklist.
          <>
            <Head />
            <ChecklistBody tasks="h-[463px] md:h-[307px]" />
          </>
        ) : null}
        {shape === "onboarding" && look !== "new-hire" ? (
          <>
            <Head help />
            <VStack gap={3}>
              <Bone className="h-[52px] w-[144px] md:h-10" index={2} />
              <CardShape className="h-[488px] md:h-[381px] xl:h-[357px]" index={3} />
            </VStack>
          </>
        ) : null}
        {shape === "tabs-list" ? (
          <>
            <Head />
            <div className="flex h-[37px] items-center gap-6">
              {[0, 1, 2].map((i) => (
                <Bone key={i} className="h-5 w-[90px]" index={i + 2} />
              ))}
            </div>
            <VStack gap={4}>
              <div className="flex justify-end">
                <Bone className="h-10 w-[150px]" index={3} />
              </div>
              <CardShape className="h-[300px]" index={4} />
            </VStack>
          </>
        ) : null}
        {shape === "activity" ? (
          <>
            <Head help />
            <CardShape className="hidden h-[130px] md:block" index={2} />
            <Bone className="h-11 w-[110px] md:hidden" index={2} />
            <CardShape className="h-[640px]" index={3} />
          </>
        ) : null}
        {shape === "table" ? (
          <>
            <Head />
            <CardShape className="h-[400px] md:h-[400px]" index={2} />
          </>
        ) : null}
        {shape === "profile" ? (
          <>
            <Head avatar help />
            <CardShape className="h-[296px] md:h-[210px]" index={3} />
            <CardShape className="h-[390px] md:h-[365px]" index={4} />
          </>
        ) : null}
        {shape === "person" ? (
          <>
            <Head crumbs avatar help longHelp buttons={1} />
            {tabbed ? <PersonTabs count={look === "hr" ? 3 : 2} /> : null}
            <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[3fr_2fr]">
              <CardShape className={look === "hr" ? "h-[204px] md:h-[193px]" : "h-[116px] md:h-[129px]"} index={3} />
              <CardShape className="h-[224px] md:h-[240px]" index={4} />
            </div>
          </>
        ) : null}
        {shape === "person-history" ? (
          <>
            <Head crumbs avatar help longHelp />
            <PersonTabs count={3} />
            <CardShape className="h-[1150px] md:h-[796px] xl:h-[740px]" index={3} />
          </>
        ) : null}
        {shape === "checklist" ? (
          <>
            <Head crumbs avatar help />
            <ChecklistBody tasks="h-[487px] md:h-[307px]" />
          </>
        ) : null}
        {shape === "assistant" ? (
          <>
            <Head help />
            <CardShape className="h-[620px] md:h-[680px]" index={2} />
          </>
        ) : null}
      </VStack>
    </div>
  );
}

/** The sign-in form while it loads, drawn inside the split page it will fill. */
export function FormLoading() {
  return (
    <VStack gap={3}>
      <VisuallyHidden as="div" role="status">
        {UI_TEXT.loading}
      </VisuallyHidden>
      <Skeleton className="ph-skeleton" width={260} height={30} />
      <Skeleton className="ph-skeleton" width={300} height={16} index={1} />
      <Skeleton className="ph-skeleton" height={28} index={2} />
      <Skeleton className="ph-skeleton" height={28} index={3} />
    </VStack>
  );
}


/** What a page shows when it fails to load. `retry` is the function the error page is given. */
export function PageError({
  retry,
  title = UI_TEXT.somethingWentWrong,
}: {
  retry: () => void;
  title?: string;
}) {
  return (
    <div className="w-full p-4 md:p-6">
      <EmptyState
        title={title}
        headingLevel={1}
        actions={
          <Button
            label={UI_TEXT.tryAgain}
            variant="primary"
            onClick={() => retry()}
          />
        }
      />
    </div>
  );
}

type EmptyProps = {
  /** One short line, 8 words at most (GOAL G7). */
  title: string;
  /** Not shown: empty states say one line only (GOAL G7). Kept so older callers still build. */
  why?: string;
  /** At most one short link. */
  action?: React.ReactNode;
  /** A small icon; an inbox when left out. */
  icon?: AppIconName;
};

const ART: Partial<Record<AppIconName, EmptyArtName>> = {
  calendar: "calendar",
  checklist: "checklist",
  people: "people",
  team: "people",
  noResults: "people",
  clock: "activity",
  history: "activity",
  inbox: "inbox",
  calendarCheck: "sun",
};

/** A list with nothing in it: small grainy art above one short line, at most one link. The block keeps one height. */
export function EmptyList({ title, action, icon = "inbox" }: EmptyProps) {
  return (
    <VStack gap={2} hAlign="center" vAlign="center" padding={4} className="min-h-[180px] text-center">
      <EmptyArt name={ART[icon] ?? "inbox"} />
      <Text type="supporting">{title}</Text>
      {action}
    </VStack>
  );
}

/** A search or filter that finds nothing: one line and a way out. */
export function NoResults({ title, action, icon = "noResults" }: EmptyProps) {
  return <EmptyList title={title} action={action} icon={icon} />;
}
