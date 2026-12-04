"use client";

import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { VStack } from "@astryxdesign/core/VStack";
import { ACTIVITY_TEXT } from "@/components/activity/text";
import { COMMON_TEXT } from "@/components/people/text";

export default function ActivityLogError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <VStack padding={6}>
      <EmptyState
        title={ACTIVITY_TEXT.loadError}
        headingLevel={1}
        actions={<Button label={COMMON_TEXT.tryAgain} variant="primary" onClick={() => retry()} />}
      />
    </VStack>
  );
}
