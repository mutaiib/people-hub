"use client";

import { InlineBanner } from "@/components/ui/banner";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VStack } from "@astryxdesign/core/VStack";
import { type FormEvent, useRef, useState } from "react";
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
import { type AskResult, checkQuestion, type NextStep, QUESTION_MAX } from "@/lib/domain/assistant";

// The HR assistant's box, examples and this visit's questions (contracts/routes.md, "HR
// assistant"). Everything lives in this component's memory: leaving or reloading clears it.
// Questions and replies show as plain text only.

/** How long the page waits for a reply before it says the assistant isn't available. */
const GIVE_UP_MS = 30_000;

type Entry = { question: string; reply: string; sourceLine?: string; next?: NextStep[] };
type Problem = "unavailable" | "no_access";

/** Line breaks are kept, and a very long word wraps instead of widening the page. */
const AS_TYPED = { whiteSpace: "pre-wrap", overflowWrap: "anywhere" } as const;
/** A long example wraps on a narrow screen instead of being cut off. */
const WRAPPING_BUTTON = { height: "auto", whiteSpace: "normal" } as const;

export function AskPanel({ ask }: { ask: (question: string) => Promise<AskResult> }) {
  const [question, setQuestion] = useState("");
  const [visit, setVisit] = useState<Entry[]>([]);
  const [boxError, setBoxError] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [isWaiting, setIsWaiting] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);

  async function send() {
    if (isWaiting) return;
    setProblem(null);
    const checked = checkQuestion(question);
    if (!checked.ok) {
      setBoxError(questionErrorText(checked.error));
      box.current?.focus();
      return;
    }
    setBoxError(null);
    setIsWaiting(true);
    const result = await replyInTime(ask, checked.question);
    setIsWaiting(false);

    const add = (entry: Omit<Entry, "question">) =>
      setVisit((entries) => [...entries, { question: checked.question, ...entry }]);
    const startAgain = () => {
      setQuestion("");
      box.current?.focus();
    };

    switch (result.status) {
      case "answer":
        add({ reply: result.text, sourceLine: result.sourceLine, next: result.next });
        startAgain();
        break;
      case "fixed":
        add({ reply: result.text, next: result.next });
        startAgain();
        break;
      case "limited":
        add({ reply: result.text });
        break;
      case "invalid":
        setBoxError(result.text);
        box.current?.focus();
        break;
      case "unavailable":
      case "no_access":
        setProblem(result.status);
        break;
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void send();
  }

  /** "Try again" leaves the page with the alert, so focus goes to the box first. */
  function sendAgain() {
    box.current?.focus();
    void send();
  }

  function pickExample(example: string) {
    setQuestion(example);
    setBoxError(null);
    box.current?.focus();
  }

  return (
    <VStack>
      {/* Always on the page, so a screen reader hears a reply when it is added. */}
      <div aria-live="polite">
        {visit.length === 0 ? null : (
          <VStack gap={4} paddingBlockEnd={6}>
            <Heading level={2}>{ASSISTANT_TEXT.visitHeading}</Heading>
            <VStack as="ol" gap={4}>
              {visit.map((entry, index) => (
                <VStack as="li" key={index} gap={2}>
                  <VStack gap={1}>
                    <Text type="label">{ASSISTANT_TEXT.youAsked}</Text>
                    <div style={AS_TYPED}>
                      <Text as="p">{entry.question}</Text>
                    </div>
                  </VStack>
                  <div style={AS_TYPED}>
                    <Text as="p">{entry.reply}</Text>
                  </div>
                  {entry.sourceLine ? (
                    <Text as="p" type="supporting">
                      {entry.sourceLine}
                    </Text>
                  ) : null}
                  {/* Links the server chose from the kind of reply, never part of its text. */}
                  {entry.next && entry.next.length > 0 ? (
                    <nav aria-label={NEXT_STEPS_LABEL}>
                      <HStack gap={4} wrap="wrap">
                        {entry.next.map((step) => (
                          <Link key={step} href={NEXT_STEP_LINKS[step].href} isStandalone hasUnderline>
                            {NEXT_STEP_LINKS[step].label}
                          </Link>
                        ))}
                      </HStack>
                    </nav>
                  ) : null}
                </VStack>
              ))}
            </VStack>
          </VStack>
        )}
      </div>

      <form onSubmit={submit} noValidate>
        <VStack gap={3} hAlign="start">
          <TextArea
            ref={box}
            label={ASSISTANT_TEXT.boxLabel}
            description={ASSISTANT_TEXT.hint}
            rows={3}
            maxLength={QUESTION_MAX}
            value={question}
            onChange={setQuestion}
            isReadOnly={isWaiting}
            status={boxError ? { type: "error", message: boxError } : undefined}
            width="100%"
          />
          <Button
            label={isWaiting ? ASSISTANT_TEXT.asking : ASSISTANT_TEXT.ask}
            type="submit"
            variant="primary"
            isDisabled={isWaiting}
          />
        </VStack>
      </form>

      {/* Always on the page, so "Looking that up…" is announced when it appears. */}
      <div role="status">
        {isWaiting ? (
          <VStack paddingBlockStart={3}>
            <Text as="p">{ASSISTANT_TEXT.lookingUp}</Text>
          </VStack>
        ) : null}
      </div>

      {problem ? (
        <VStack paddingBlockStart={3}>
          <InlineBanner
            status="error"
            role="alert"
            title={problem === "unavailable" ? unavailableText : noAccessText}
            endContent={problem === "unavailable" ? <Button label={tryAgain} onClick={sendAgain} /> : undefined}
          />
        </VStack>
      ) : null}

      <VStack gap={3} paddingBlockStart={6} hAlign="start">
        <Heading level={2}>{ASSISTANT_TEXT.examplesHeading}</Heading>
        {EXAMPLES.map((example) => (
          <Button key={example} label={example} style={WRAPPING_BUTTON} onClick={() => pickExample(example)} />
        ))}
      </VStack>
    </VStack>
  );
}

/** The action's reply. A thrown error, or no reply in time, counts as "unavailable". */
function replyInTime(ask: (question: string) => Promise<AskResult>, question: string): Promise<AskResult> {
  return new Promise((resolve) => {
    const unavailable = () => resolve({ status: "unavailable" });
    const timer = setTimeout(unavailable, GIVE_UP_MS);
    ask(question)
      .then(resolve, unavailable)
      .finally(() => clearTimeout(timer));
  });
}
