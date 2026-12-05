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

/** A card-sized block, with the cards' rounder corners. */
function CardShape({ className, index }: { className: string; index?: number }) {
  return <Bone className={className} index={index} radius={4} />;
}

/**
 * The page head, laid out as components/ui/page.tsx lays it out: the trail above a drill-down page,
 * the date line on Home, an avatar, the 40 px title line and the help line under it, and the main
 * buttons, beside the title from 768 px and wrapped under it on a phone.
 */
function Head({ crumbs, eyebrow, avatar, help, buttons = 0 }: { crumbs?: boolean; eyebrow?: boolean; avatar?: boolean; help?: boolean; buttons?: number }) {
  const actions = Array.from({ length: buttons }, (_, i) => <Bone key={i} className="h-10 w-[130px] md:h-8" index={2} />);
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {avatar ? <Bone className="size-16 shrink-0" radius="rounded" index={1} /> : null}
            <VStack gap={1}>
              <div className="flex h-10 items-center">
                <Bone className="h-8 w-[200px] max-w-full" index={1} />
              </div>
              {help ? (
                <div className="flex h-[22px] items-center">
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
        <div className="flex h-10 items-center justify-between">
          <Bone className="h-6 w-[190px]" index={2} />
          <Bone className="h-8 w-[110px]" index={2} />
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {[0, 1, 2, 3].map((i) => (
            <CardShape key={i} className="h-[196px] md:h-[192px]" index={i + 3} />
          ))}
        </div>
      </VStack>
      <VStack gap={4}>
        <div className="flex h-[37px] items-center gap-6">
          {[0, 1, 2].map((i) => (
            <Bone key={i} className="h-5 w-[72px]" index={i + 3} />
          ))}
        </div>
        <CardShape className="h-[180px] md:h-[132px]" index={5} />
      </VStack>
    </VStack>
  );
}

/**
 * What a page shows while it loads: grey shapes where the page's own parts will be, at the same
 * places and about the same sizes at every width (Story 12 check 35), and a hidden "Loading".
 */
export function PageLoading({ shape }: { shape: Shape }) {
  return (
    <div className="w-full max-w-[1200px] p-4 md:p-8">
      <VisuallyHidden as="div" role="status">
        {UI_TEXT.loading}
      </VisuallyHidden>
      <VStack gap={6}>
        {shape === "home" ? (
          <>
            <Head eyebrow buttons={2} />
            <div className="grid grid-cols-1 items-start gap-4 md:gap-6 lg:grid-cols-[2fr_1fr]">
              <div className="flex flex-col gap-4 md:gap-6">
                <CardShape className="h-[340px]" index={3} />
                <CardShape className="h-[320px]" index={4} />
              </div>
              <div className="flex flex-col gap-4 md:gap-6">
                <CardShape className="h-[250px]" index={4} />
                <CardShape className="h-[420px]" index={5} />
              </div>
            </div>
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
            <Head crumbs avatar help buttons={1} />
            <LeaveBody />
          </>
        ) : null}
        {shape === "switch-list" ? (
          <>
            <Head help />
            <div className="flex flex-wrap items-center gap-3">
              <Bone className="h-8 w-[200px]" index={2} />
              <Bone className="h-8 w-[130px]" index={2} />
            </div>
            <CardShape className="h-[360px]" index={3} />
          </>
        ) : null}
        {shape === "people" ? (
          <>
            <Head help buttons={2} />
            <VStack gap={3}>
              <Bone className="h-8 w-[160px] md:hidden" index={2} />
              <div className="flex h-10 items-center gap-2">
                <Bone className="h-10 min-w-0 flex-1 md:max-w-[320px]" index={2} />
                <Bone className="hidden h-10 w-[180px] md:block" index={2} />
                <Bone className="h-10 w-[100px] md:hidden" index={2} />
                <Bone className="ml-auto hidden h-8 w-[150px] md:block" index={2} />
              </div>
              <Bone className="hidden h-[26px] w-[560px] md:block" index={3} />
              <CardShape className="h-[640px]" index={4} />
            </VStack>
          </>
        ) : null}
        {shape === "onboarding" ? (
          <>
            <Head help />
            <VStack gap={3}>
              <Bone className="h-8 w-[180px]" index={2} />
              <CardShape className="h-[360px]" index={3} />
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
            <Head crumbs avatar help buttons={1} />
            <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[3fr_2fr]">
              <CardShape className="h-[228px] md:h-[194px]" index={3} />
              <CardShape className="h-[228px] md:h-[240px]" index={4} />
            </div>
          </>
        ) : null}
        {shape === "checklist" ? (
          <>
            <Head crumbs avatar help />
            <VStack gap={6}>
              <div className="flex items-center gap-4">
                <Bone className="size-[76px] shrink-0" radius="rounded" index={2} />
                <Bone className="h-6 w-[140px]" index={2} />
              </div>
              <CardShape className="h-[340px] md:h-[220px]" index={3} />
              <CardShape className="h-16" index={4} />
            </VStack>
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
