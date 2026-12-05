"use client";

import { ASSISTANT_TEXT } from "@/components/assistant/text";
import { PageError } from "@/components/ui/states";

export default function AssistantError({ retry }: { error: unknown; retry: () => void }) {
  return <PageError retry={retry} title={ASSISTANT_TEXT.loadError} />;
}
