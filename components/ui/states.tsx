"use client";

import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { UI_TEXT } from "@/components/ui/text";

type Shape = "list" | "form" | "detail";

const ROWS: Record<Shape, number[]> = { list: [48, 48, 48, 48, 48], form: [40, 40, 40, 40], detail: [24, 24, 120, 24] };

/** What a page shows while it loads: grey shapes the size of the page, and a hidden "Loading". */
export function PageLoading({ shape }: { shape: Shape }) {
  return (
    <div className={`w-full p-4 md:p-6 ${shape === "form" ? "max-w-[560px]" : "max-w-[1200px]"}`}>
      <VStack gap={3}>
        <VisuallyHidden as="div" role="status">
          {UI_TEXT.loading}
        </VisuallyHidden>
        <Skeleton width={200} height={32} />
        <Skeleton width={360} height={20} index={1} />
        {ROWS[shape].map((height, i) => (
          <Skeleton key={i} height={height} index={i + 2} />
        ))}
      </VStack>
    </div>
  );
}

/** What a page shows when it fails to load. `retry` is the function the error page is given. */
export function PageError({ retry, title = UI_TEXT.somethingWentWrong }: { retry: () => void; title?: string }) {
  return (
    <div className="w-full p-4 md:p-6">
      <EmptyState
        title={title}
        headingLevel={1}
        actions={<Button label={UI_TEXT.tryAgain} variant="primary" onClick={() => retry()} />}
      />
    </div>
  );
}

type EmptyProps = { title: string; why: string; action?: React.ReactNode };

/** A list with nothing in it yet: says why, and what to do next. */
export function EmptyList({ title, why, action }: EmptyProps) {
  return <EmptyState title={title} description={why} actions={action} headingLevel={2} />;
}

/** A search or filter that finds nothing: says why, and offers a way out. */
export function NoResults({ title, why, action }: EmptyProps) {
  return <EmptyState title={title} description={why} actions={action} headingLevel={2} isCompact />;
}
