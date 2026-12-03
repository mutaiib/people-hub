"use client";

import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { VStack } from "@astryxdesign/core/VStack";

export default function SectionError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <VStack padding={6}>
      <EmptyState
        title="Something went wrong"
        headingLevel={1}
        actions={<Button label="Try again" variant="primary" onClick={() => retry()} />}
      />
    </VStack>
  );
}
