import type { Metadata } from "next";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { askAction } from "@/app/(app)/assistant/actions";
import { AskPanel } from "@/components/assistant/ask-panel";
import { ASSISTANT_TEXT } from "@/components/assistant/text";
import { NoAccess } from "@/components/no-access";
import { authorize } from "@/lib/auth/guard";
import { SECTIONS } from "@/lib/domain/sections";

// HR assistant: /assistant (contracts/routes.md). The page reads no data.

const section = SECTIONS.find(({ id }) => id === "assistant")!;

export const metadata: Metadata = { title: section.label };

export default async function AssistantPage() {
  const gate = await authorize("section.view", { kind: "section", section: "assistant" });
  if (!gate.ok) return <NoAccess />;

  return (
    <VStack gap={6} padding={6} maxWidth={560}>
      <VStack gap={2}>
        <Heading level={1}>{ASSISTANT_TEXT.heading}</Heading>
        <Text as="p">{ASSISTANT_TEXT.intro}</Text>
        <Text as="p" type="supporting">
          {ASSISTANT_TEXT.secondLine}
        </Text>
      </VStack>
      <AskPanel ask={askAction} />
    </VStack>
  );
}
