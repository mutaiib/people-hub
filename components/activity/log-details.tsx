"use client";

import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ChevronRight } from "lucide-react";
import { Popover } from "@astryxdesign/core/Popover";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import type { Described } from "@/components/activity/describe";
import { ACTIVITY_TEXT } from "@/components/activity/text";

/**
 * The detail of one change, one click away. It opens over the page, so nothing on screen moves.
 * Each line reads "Label: before → after", or the one value there is. It lists only what the
 * sentence doesn't say (`entry.details`); with nothing more to say there is no button at all.
 */
export function LogDetails({ entry, isCompact = false }: { entry: Described; /** On a phone row: a small icon button at the row's right. */ isCompact?: boolean }) {
  const lines = entry.details;
  if (lines.length === 0) return null;
  return (
    <Popover
      label={ACTIVITY_TEXT.detailsFor(entry.sentence)}
      presentation="adaptive"
      width={360}
      content={
        <VStack gap={2}>
          {lines.map((line, index) => (
            <Line key={index} {...line} />
          ))}
        </VStack>
      }
    >
      {isCompact ? (
        <Button label={ACTIVITY_TEXT.details} variant="ghost" isIconOnly icon={<Icon icon={ChevronRight} />} aria-label={ACTIVITY_TEXT.detailsFor(entry.sentence)} />
      ) : (
        <Button label={ACTIVITY_TEXT.details} variant="ghost" aria-label={ACTIVITY_TEXT.detailsFor(entry.sentence)} />
      )}
    </Popover>
  );
}

function Line({ label, before, after }: { label: string; before: string | null; after: string | null }) {
  if (before === null || after === null) {
    return (
      <Text as="p">
        <Text as="span" type="supporting">{`${label}: `}</Text>
        {before ?? after ?? ""}
      </Text>
    );
  }
  return (
    <Text as="p">
      <Text as="span" type="supporting">{`${label}: `}</Text>
      {`${before} `}
      <Text as="span" aria-hidden="true">{"→"}</Text>
      <VisuallyHidden>{ACTIVITY_TEXT.changedTo}</VisuallyHidden>
      {` ${after}`}
    </Text>
  );
}
