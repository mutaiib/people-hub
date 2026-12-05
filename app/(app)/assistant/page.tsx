import type { Metadata } from "next";
import { askAction, questionsLeftAction } from "@/app/(app)/assistant/actions";
import { NameByLook } from "@/components/assistant/name-by-look";
import { PageAskPanel } from "@/components/assistant/page-ask-panel";
import { ASSISTANT_TEXT, assistantIntro } from "@/components/assistant/text";
import { Page } from "@/components/ui/page";
import { NoAccess } from "@/components/no-access";
import { authorize } from "@/lib/auth/guard";
import { SECTIONS } from "@/lib/domain/sections";

// HR assistant: /assistant (contracts/routes.md). The page reads no data and reads no query: the
// leave policy task opens its own dialog where it shows (006 Story 12 check 40), so an old
// `?topic=leave_policy` link opens this plain chat.

const section = SECTIONS.find(({ id }) => id === "assistant")!;

export const metadata: Metadata = { title: section.label };

export default async function AssistantPage() {
  const gate = await authorize("section.view", { kind: "section", section: "assistant" });
  if (!gate.ok) return <NoAccess />;

  // The page names the assistant by this device's look: Orange, or Biscuit (Story 12 check 37).
  return (
    <Page title={ASSISTANT_TEXT.heading} help={<NameByLook text={assistantIntro} />}>
      <div className="flex w-full flex-col gap-6">
        <PageAskPanel ask={askAction} loadQuestionsLeft={questionsLeftAction} />
      </div>
    </Page>
  );
}
