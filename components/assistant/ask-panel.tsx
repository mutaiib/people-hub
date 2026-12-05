"use client";

import { InlineBanner } from "@/components/ui/banner";
import { Button } from "@astryxdesign/core/Button";
import {
  ChatComposer,
  ChatComposerInput,
  type ChatComposerInputHandle,
  ChatLayout,
  ChatMessage,
  ChatMessageBubble,
  ChatMessageList,
} from "@astryxdesign/core/Chat";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { ArrowUpRight } from "lucide-react";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useRef, useState } from "react";
import {
  ASSISTANT_TEXT,
  EXAMPLES,
  NEXT_STEP_LINKS,
  NEXT_STEPS_LABEL,
  noAccessText,
  questionErrorText,
  tryAgain,
  unavailableText,
} from "@/components/assistant/text";
import {
  type AskResult,
  checkQuestion,
  type NextStep,
  QUESTION_MAX,
} from "@/lib/domain/assistant";

// The HR assistant's box, examples and this visit's questions (contracts/routes.md, "HR
// assistant"). Everything lives in this component's memory: leaving or reloading clears it.
// Questions and replies show as plain text only.

/** How long the page waits for a reply before it says the assistant isn't available. */
const GIVE_UP_MS = 30_000;

type Entry = {
  question: string;
  reply: string;
  sourceLine?: string;
  next?: NextStep[];
};
type Problem = "unavailable" | "no_access";

/** Line breaks are kept, and a very long word wraps instead of widening the page. */
const AS_TYPED = { whiteSpace: "pre-wrap", overflowWrap: "anywhere" } as const;
/** A long example wraps on a narrow screen instead of being cut off. */
const WRAPPING_BUTTON = { height: "auto", whiteSpace: "normal" } as const;

export function AskPanel({
  ask,
}: {
  ask: (question: string) => Promise<AskResult>;
}) {
  const [question, setQuestion] = useState("");
  const [visit, setVisit] = useState<Entry[]>([]);
  const [boxError, setBoxError] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [isWaiting, setIsWaiting] = useState(false);
  // The question being answered: shown as the asker's bubble straight away.
  const [asked, setAsked] = useState<string | null>(null);
  const box = useRef<ChatComposerInputHandle>(null);
  const lastSent = useRef("");

  async function send(text: string = question) {
    if (isWaiting) return;
    setProblem(null);
    const checked = checkQuestion(text);
    if (!checked.ok) {
      setBoxError(questionErrorText(checked.error));
      box.current?.focus();
      return;
    }
    setBoxError(null);
    setIsWaiting(true);
    setAsked(checked.question);
    // The question moves into the list; the box starts empty. "Try again" and a refused question put it back.
    lastSent.current = checked.question;
    setQuestion("");
    const result = await replyInTime(ask, checked.question);
    setIsWaiting(false);
    setAsked(null);

    const add = (entry: Omit<Entry, "question">) =>
      setVisit((entries) => [
        ...entries,
        { question: checked.question, ...entry },
      ]);
    const startAgain = () => box.current?.focus();

    switch (result.status) {
      case "answer":
        add({
          reply: result.text,
          sourceLine: result.sourceLine,
          next: result.next,
        });
        startAgain();
        break;
      case "fixed":
        add({ reply: result.text, next: result.next });
        startAgain();
        break;
      case "limited":
        add({ reply: result.text });
        startAgain();
        break;
      case "invalid":
        setQuestion(checked.question);
        setBoxError(result.text);
        box.current?.focus();
        break;
      case "unavailable":
      case "no_access":
        setProblem(result.status);
        break;
    }
  }

  /** "Try again" leaves the page with the alert, so focus goes to the box first. */
  function sendAgain() {
    box.current?.focus();
    void send(lastSent.current);
  }

  /** A tapped suggestion is sent at once. */
  function pickExample(example: string) {
    void send(example);
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-220px)] min-h-[420px] w-full max-w-[760px] flex-col">
      <ChatLayout
        density="compact"
        emptyState={
          <VStack gap={3} hAlign="center" padding={4}>
            <Text type="supporting">{ASSISTANT_TEXT.examplesHeading}</Text>
            <HStack gap={2} wrap="wrap" hAlign="center">
              {EXAMPLES.map((example) => (
                <Button
                  key={example}
                  label={example}
                  size="sm"
                  style={WRAPPING_BUTTON}
                  onClick={() => pickExample(example)}
                />
              ))}
            </HStack>
          </VStack>
        }
        composer={
          <VStack gap={2}>
            {problem ? (
              <InlineBanner
                status="error"
                role="alert"
                title={
                  problem === "unavailable" ? unavailableText : noAccessText
                }
                endContent={
                  problem === "unavailable" ? (
                    <Button label={tryAgain} onClick={sendAgain} />
                  ) : undefined
                }
              />
            ) : null}
            <ChatComposer
              density="compact"
              onSubmit={() => void send()}
              value={question}
              onChange={(value) => setQuestion(value.slice(0, QUESTION_MAX))}
              isDisabled={isWaiting}
              status={
                boxError ? { type: "error", message: boxError } : undefined
              }
              input={
                <ChatComposerInput
                  handleRef={box}
                  label={ASSISTANT_TEXT.boxLabel}
                  placeholder={ASSISTANT_TEXT.boxLabel}
                  value={question}
                  onChange={(value) =>
                    setQuestion(value.slice(0, QUESTION_MAX))
                  }
                  onSubmit={() => void send()}
                  isDisabled={isWaiting}
                  pasteAsToken={false}
                  maxRows={4}
                />
              }
            />
          </VStack>
        }
      >
        {visit.length === 0 && asked === null ? null : (
          <ChatMessageList density="compact" isStreaming={isWaiting}>
            {visit.flatMap((entry, index) => [
              <ChatMessage key={`q${index}`} sender="user">
                <ChatMessageBubble>
                  <span style={AS_TYPED}>{entry.question}</span>
                </ChatMessageBubble>
              </ChatMessage>,
              <ChatMessage
                key={`a${index}`}
                sender="assistant"
                name={ASSISTANT_TEXT.heading}
                metadata={
                  <VStack gap={2} className="min-h-16">
                    {entry.sourceLine ? <Text type="supporting">{entry.sourceLine}</Text> : null}
                    {/* Links the server chose from the kind of reply, never part of its text. */}
                    {entry.next && entry.next.length > 0 ? (
                      <nav aria-label={NEXT_STEPS_LABEL}>
                        <HStack gap={2} wrap="wrap">
                          {entry.next.map((step) => (
                            <Button
                              key={step}
                              variant="secondary"
                              href={NEXT_STEP_LINKS[step].href}
                              label={NEXT_STEP_LINKS[step].open}
                              endContent={<Icon icon={ArrowUpRight} size="md" />}
                            >
                              {NEXT_STEP_LINKS[step].label}
                            </Button>
                          ))}
                        </HStack>
                      </nav>
                    ) : null}
                  </VStack>
                }
              >
                <ChatMessageBubble>
                  <span style={AS_TYPED}>{entry.reply}</span>
                </ChatMessageBubble>
              </ChatMessage>,
            ])}
            {asked !== null ? (
              <ChatMessage key="asked" sender="user">
                <ChatMessageBubble>
                  <span style={AS_TYPED}>{asked}</span>
                </ChatMessageBubble>
              </ChatMessage>
            ) : null}
            {isWaiting ? (
              <ChatMessage key="waiting" sender="assistant" name={ASSISTANT_TEXT.heading} metadata={<div className="min-h-16" aria-hidden="true" />}>
                <ChatMessageBubble>
                  <span role="status" className="inline-flex items-center gap-2">
                    <span aria-hidden className="inline-flex gap-1">
                      <span className="size-1.5 animate-pulse rounded-full bg-current" />
                      <span className="size-1.5 animate-pulse rounded-full bg-current [animation-delay:150ms]" />
                      <span className="size-1.5 animate-pulse rounded-full bg-current [animation-delay:300ms]" />
                    </span>
                    {ASSISTANT_TEXT.lookingUp}
                  </span>
                </ChatMessageBubble>
              </ChatMessage>
            ) : null}
          </ChatMessageList>
        )}
      </ChatLayout>
    </div>
  );
}

/** The action's reply. A thrown error, or no reply in time, counts as "unavailable". */
function replyInTime(
  ask: (question: string) => Promise<AskResult>,
  question: string,
): Promise<AskResult> {
  return new Promise((resolve) => {
    const unavailable = () => resolve({ status: "unavailable" });
    const timer = setTimeout(unavailable, GIVE_UP_MS);
    ask(question)
      .then(resolve, unavailable)
      .finally(() => clearTimeout(timer));
  });
}
