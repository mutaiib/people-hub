import type { Metadata } from "next";
import { askAction, questionsLeftAction } from "@/app/(app)/assistant/actions";
import { NameByLook } from "@/components/assistant/name-by-look";
import { PageAskPanel } from "@/components/assistant/page-ask-panel";
import { ASSISTANT_TEXT, assistantIntro } from "@/components/assistant/text";
import { Page } from "@/components/ui/page";
import { NoAccess } from "@/components/no-access";
import { authorize } from "@/lib/auth/guard";
import { listPolicyDocuments } from "@/lib/data/assistant";
import { SectionCard } from "@/components/ui/section-card";
import { TextLink } from "@/components/ui/link";
import { POLICY_TASK_TEXT } from "@/components/onboarding/text";
import { SECTIONS } from "@/lib/domain/sections";

// HR assistant: /assistant (contracts/routes.md). The page reads no data.

const section = SECTIONS.find(({ id }) => id === "assistant")!;

export const metadata: Metadata = { title: section.label };

export default async function AssistantPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const gate = await authorize("section.view", { kind: "section", section: "assistant" });
  if (!gate.ok) return <NoAccess />;

  // The new hire's "Read the leave policy" task lands here with ?topic=leave_policy: the policy
  // itself shows above the chat, read with the assistant's own policy grant (check 39 QA).
  const { topic } = await searchParams;
  const policyGate = topic === "leave_policy" ? await authorize("assistant.read_policy", { kind: "none" }) : null;
  const policies = policyGate?.ok ? await listPolicyDocuments(policyGate.grant) : [];

  // The page names the assistant by this device's look: Orange, or Biscuit (Story 12 check 37).
  return (
    <Page title={ASSISTANT_TEXT.heading} help={<NameByLook text={assistantIntro} />}>
      <div className="flex w-full flex-col gap-6">
        {policies.length > 0 ? (
          <SectionCard title={POLICY_TASK_TEXT.heading}>
            <div className="flex max-w-[70ch] flex-col gap-4">
              {policies.map((doc) => (
                <section key={doc.title} className="flex flex-col gap-2">
                  <h3 className="m-0 text-base font-semibold">{doc.title}</h3>
                  <p className="m-0 whitespace-pre-line">{doc.text}</p>
                </section>
              ))}
              <p className="m-0">
                <NameByLook text={POLICY_TASK_TEXT.doneLead} /> <TextLink href="/onboarding">{POLICY_TASK_TEXT.doneLink}</TextLink>
              </p>
            </div>
          </SectionCard>
        ) : null}
        <PageAskPanel ask={askAction} loadQuestionsLeft={questionsLeftAction} />
      </div>
    </Page>
  );
}
