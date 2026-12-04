"use client";

import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { VStack } from "@astryxdesign/core/VStack";
import { ASSISTANT_TEXT, tryAgain } from "@/components/assistant/text";

export default function AssistantError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <VStack padding={6}>
      <EmptyState
        title={ASSISTANT_TEXT.loadError}
        headingLevel={1}
        actions={<Button label={tryAgain} variant="primary" onClick={() => retry()} />}
      />
    </VStack>
  );
}
