import type { Metadata } from "next";
import { Text } from "@astryxdesign/core/Text";
import { askAction } from "@/app/(app)/assistant/actions";
import { AskPanel } from "@/components/assistant/ask-panel";
import { ASSISTANT_TEXT } from "@/components/assistant/text";
import { Page } from "@/components/ui/page";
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
    <Page title={ASSISTANT_TEXT.heading} help={ASSISTANT_TEXT.intro} width="form">
      <Text as="p" type="supporting">
        {ASSISTANT_TEXT.secondLine}
      </Text>
      <AskPanel ask={askAction} />
    </Page>
  );
}
