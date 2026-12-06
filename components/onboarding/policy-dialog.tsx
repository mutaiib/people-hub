"use client";

import { useActionState, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { CompleteState } from "@/app/(app)/onboarding/actions";
import { policyBlocks } from "@/components/onboarding/policy-text";
import { messageText, POLICY_TASK_TEXT } from "@/components/onboarding/text";
import { DEFAULT_LOOK, openPetChat, type PetLook, petNameFor, readLook, subscribeLook } from "@/components/shell/pet-look";
import { ActionDialog, useActionDialogClose } from "@/components/ui/action-dialog";
import { useTaskNotice } from "@/components/onboarding/task-notice";
import { InlineBanner } from "@/components/ui/banner";
import { TextLink } from "@/components/ui/link";

// The leave policy in a dialog over the page the person is on (006 Story 12 check 40): the new
// hire's "Read the leave policy" task, and My leave's "Leave policy" button. The text is HR's, read
// from policy_documents; policyBlocks only shapes it. "I've read it" posts the task's own tick
// (completeTaskAction), so the guard, the log row and the notice with Undo are the tick's.

export type PolicyDocument = { title: string; text: string };

type Props = {
  documents: PolicyDocument[];
  /** The task's tick, bound to its id. Left out (My leave, or a task the viewer can't mark): no "I've read it". */
  complete?: (previous: CompleteState, formData: FormData) => Promise<CompleteState>;
  /** The task's title, for the button's spoken name. */
  taskTitle?: string;
  trigger: { label: string; variant: "primary" | "secondary" | "link"; size?: "sm" | "md" };
};

export function PolicyDialog({ documents, complete, taskTitle = "", trigger }: Props) {
  const title = documents.length === 1 ? documents[0].title : POLICY_TASK_TEXT.heading;
  return (
    <ActionDialog title={title} trigger={trigger}>
      <VStack gap={6}>
        <PolicyText documents={documents} />
        <Footer complete={complete} taskTitle={taskTitle} />
      </VStack>
    </ActionDialog>
  );
}

/** The policy, at full strength in the body colour, about 65 characters a line. */
function PolicyText({ documents }: { documents: PolicyDocument[] }) {
  if (documents.length === 0) return <Text as="p">{POLICY_TASK_TEXT.empty}</Text>;
  return (
    <VStack gap={5}>
      {documents.map((doc) => (
        <section key={doc.title} className="flex max-w-[65ch] flex-col gap-3">
          {/* With one policy its title is the dialog's: each fact once. */}
          {documents.length > 1 ? (
            <Text as="h3" size="lg" weight="semibold">
              {doc.title}
            </Text>
          ) : null}
          {policyBlocks(doc.text).map((block, index) =>
            block.kind === "paragraph" ? (
              <Text key={index} as="p" className="whitespace-pre-line">
                {block.text}
              </Text>
            ) : (
              <ul key={index} className="m-0 flex list-disc flex-col gap-1 ps-5">
                {block.items.map((item, at) => (
                  <li key={at}>
                    <Text>{item}</Text>
                  </li>
                ))}
              </ul>
            ),
          )}
        </section>
      ))}
    </VStack>
  );
}

/**
 * The way on: "Questions? Ask Orange" on the left and "I've read it" on the right, where the eye
 * ends. On a phone the button comes first, full width in thumb reach, and the link under it.
 */
function Footer({ complete, taskTitle }: { complete: Props["complete"]; taskTitle: string }) {
  const show = useTaskNotice({ title: taskTitle });
  const close = useActionDialogClose();
  // "I've read it" finishes where the person is (006 Story 12 check 41, T205): the dialog closes and
  // the notice with Undo shows; a refusal stays in the dialog.
  const [state, formAction] = useActionState(async (previous: CompleteState, formData: FormData) => {
    const next = await (complete ?? noTask)(previous, formData);
    if (next?.notice) {
      show(next);
      close?.();
    }
    return next;
  }, {});
  return (
    <VStack gap={3}>
      {/* A refusal (the task was done meanwhile, the person left) shows here; the dialog stays. */}
      {state.formError ? <InlineBanner status="error" role="alert" title={messageText(state.formError, state.details)} /> : null}
      <div className="flex flex-col-reverse items-start gap-4 md:flex-row md:items-center md:justify-between">
        <AskLink />
        {complete ? (
          <form action={formAction} className="ph-button-row flex w-full md:w-auto">
            <ReadItButton taskTitle={taskTitle} />
          </form>
        ) : null}
      </div>
    </VStack>
  );
}

/** Never posted: the form is drawn only with a task. */
async function noTask(): Promise<CompleteState> {
  return {};
}

function ReadItButton({ taskTitle }: { taskTitle: string }) {
  const { pending } = useFormStatus();
  return <Button label={POLICY_TASK_TEXT.readItLabel(taskTitle)} type="submit" variant="primary" isLoading={pending}>{POLICY_TASK_TEXT.readIt}</Button>;
}

/**
 * Opens the pet's chat in the look's name (check 37). The dialog closes first, so the chat is not
 * under it. With the pet off there is no chat bubble: it goes to the HR assistant page.
 */
function AskLink() {
  const look = useSyncExternalStore(subscribeLook, readLook, (): PetLook => DEFAULT_LOOK);
  const close = useActionDialogClose();
  const label = POLICY_TASK_TEXT.ask(petNameFor(look));
  if (look === "off") return <TextLink href="/assistant">{label}</TextLink>;
  return (
    <span className="ph-link">
      <Link
        isStandalone
        onClick={() => {
          close?.();
          // After the dialog has let go of focus and the page, so the chat's own dialog opens on top.
          window.setTimeout(openPetChat, 0);
        }}
      >
        {label}
      </Link>
    </span>
  );
}
