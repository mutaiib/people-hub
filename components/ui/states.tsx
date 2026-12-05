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

type Shape = "list" | "form" | "detail" | "switch-list" | "cards-list" | "home";

const ROWS: Record<Exclude<Shape, "home">, number[]> = {
  list: [48, 48, 48, 48, 48],
  form: [40, 40, 40, 40],
  detail: [24, 24, 120, 24],
  "switch-list": [56, 56, 56, 56],
  "cards-list": [48, 48, 48],
};

/** What a page shows while it loads: grey shapes the size of the page, and a hidden "Loading". */
export function PageLoading({ shape }: { shape: Shape }) {
  return (
    <div className={`w-full p-4 md:p-6 ${shape === "form" ? "max-w-[560px]" : "max-w-[1200px]"}`}>
      <VStack gap={3}>
        <VisuallyHidden as="div" role="status">
          {UI_TEXT.loading}
        </VisuallyHidden>
        <Skeleton className="ph-skeleton" width={120} height={16} />
        <Skeleton className="ph-skeleton" width={240} height={32} index={1} />
        {shape === "switch-list" ? <Skeleton className="ph-skeleton" width={200} height={32} index={2} /> : null}
        {shape === "cards-list" ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton className="ph-skeleton" key={i} height={120} index={i + 2} />
            ))}
          </div>
        ) : null}
        {shape === "home" ? (
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[2fr_1fr]">
            <VStack gap={4}>
              <Skeleton className="ph-skeleton" height={174} index={2} />
              <Skeleton className="ph-skeleton" height={153} index={3} />
            </VStack>
            <VStack gap={4}>
              <Skeleton className="ph-skeleton" height={246} index={4} />
              <Skeleton className="ph-skeleton" height={207} index={5} />
            </VStack>
          </div>
        ) : (
          ROWS[shape].map((height, i) => <Skeleton className="ph-skeleton" key={i} height={height} index={i + 3} />)
        )}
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
