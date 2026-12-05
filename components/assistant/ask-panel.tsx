"use client";

import type { ChatResult } from "@/lib/domain/chat-result";

import { InlineBanner } from "@/components/ui/banner";
import type { PetLook } from "@/components/shell/pet-look";
import { formatClockTime } from "@/components/ui/format";
import { Button } from "@astryxdesign/core/Button";
import {
  ChatComposer,
  ChatComposerInput,
  type ChatComposerInputHandle,
  ChatLayout,
  ChatMessage,
  ChatMessageBubble,
  ChatMessageList,
  ChatSendButton,
} from "@astryxdesign/core/Chat";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect, useRef, useState } from "react";
import {
  ASSISTANT_TEXT,
  petPlaceholder,
  EXAMPLES,
  EXAMPLES_LABEL,
  NEXT_STEP_LINKS,
  NEXT_STEPS_LABEL,
  noAccessText,
  questionErrorText,
  questionsLeftText,
  tryAgain,
  unavailableText,
} from "@/components/assistant/text";
import {
  checkQuestion,
  type NextStep,
  QUESTION_MAX,
  type QuestionsLeft,
} from "@/lib/domain/assistant";

// The HR assistant's box, examples and this visit's questions (contracts/routes.md, "HR
// assistant"). Everything lives in this component's memory: leaving or reloading clears it.
// Questions and replies show as plain text only.

/** How long the page waits for a reply before it says the assistant isn't available. */
const GIVE_UP_MS = 30_000;

type Entry = {
  /** When the question was sent, shown on hover in Biscuit's bubble. */
  at: number;
  question: string;
  reply: string;
  sourceLine?: string;
  next?: NextStep[];
  /** Questions to tap under the reply (006 Story 12 checks 1, 2). */
  examples?: readonly string[];
};
type Problem = "unavailable" | "no_access";

/** Line breaks are kept, and a very long word wraps instead of widening the page. */
const AS_TYPED = { whiteSpace: "pre-wrap", overflowWrap: "anywhere" } as const;

export function AskPanel({
  ask,
  loadQuestionsLeft,
  isShown = true,
  onBusyChange,
  onResult,
  greeting,
  isBubble = false,
  onNavigate,
  name = ASSISTANT_TEXT.petName,
  look,
  frameClassName = "mx-auto flex h-[calc(100dvh-220px)] min-h-[420px] w-full max-w-[760px] flex-col",
}: {
  ask: (question: string, look: PetLook) => Promise<ChatResult>;
  /** Reads how many questions are left this hour, for the line under the box (006 Story 12 check 3). */
  loadQuestionsLeft?: () => Promise<QuestionsLeft | null>;
  /** False while Biscuit's bubble is closed: the count is read again each time it opens. */
  isShown?: boolean;
  /** Told when an answer starts and stops loading (Biscuit listens, 006 check 39). */
  onBusyChange?: (isBusy: boolean) => void;
  /** Told what came back, so Biscuit can bob at an answer or look sorry at a problem. */
  onResult?: (status: ChatResult["status"]) => void;
  /** Biscuit's first line above the examples. */
  greeting?: string;
  /** In Biscuit's chat bubble: message styles, a word fade on answers and times on hover. */
  isBubble?: boolean;
  /** Told when a next-step link is followed: Biscuit then shrinks back to the corner and keeps the chat. */
  onNavigate?: () => void;
  /** The pet's name on its messages and in its box: Orange as Orange (006 Story 12 check 37). */
  name?: string;
  /** The look the pet shows, sent with each question so small talk uses its voice (check 37). */
  look: PetLook;
  /** The box around the chat: the page's height by default, the side panel's in the pet's panel. */
  frameClassName?: string;
}) {
  const [question, setQuestion] = useState("");
  const [visit, setVisit] = useState<Entry[]>([]);
  const [boxError, setBoxError] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [isWaiting, setIsWaiting] = useState(false);
  // The question being answered: shown as the asker's bubble straight away.
  const [asked, setAsked] = useState<string | null>(null);
  const box = useRef<ChatComposerInputHandle>(null);
  const botName = name;
  const lastSent = useRef("");
  // How many questions are left this hour: read when the chat opens, then from each reply.
  const [questionsLeft, setQuestionsLeft] = useState<QuestionsLeft | null>(null);
  const isOut = questionsLeft !== null && questionsLeft.left === 0;

  useEffect(() => {
    if (!isShown || !loadQuestionsLeft) return;
    let isCurrent = true;
    loadQuestionsLeft().then(
      (value) => {
        if (isCurrent) setQuestionsLeft(value);
      },
      () => {},
    );
    return () => {
      isCurrent = false;
    };
  }, [isShown, loadQuestionsLeft]);

  // At zero, read the count again when asking opens again, so Send comes back by itself.
  useEffect(() => {
    if (!loadQuestionsLeft || questionsLeft?.left !== 0 || questionsLeft.waitMs === null) return;
    const timer = setTimeout(() => {
      loadQuestionsLeft().then(setQuestionsLeft, () => {});
    }, questionsLeft.waitMs + 1000);
    return () => clearTimeout(timer);
  }, [questionsLeft, loadQuestionsLeft]);

  async function send(text: string = question) {
    if (isWaiting || isOut) return;
    setProblem(null);
    const checked = checkQuestion(text);
    if (!checked.ok) {
      setBoxError(questionErrorText(checked.error));
      box.current?.focus();
      return;
    }
    setBoxError(null);
    setIsWaiting(true);
    onBusyChange?.(true);
    setAsked(checked.question);
    // The question moves into the list; the box starts empty. "Try again" and a refused question put it back.
    lastSent.current = checked.question;
    setQuestion("");
    const at = sentAt();
    const result = await replyInTime(() => ask(checked.question, look));
    setIsWaiting(false);
    onBusyChange?.(false);
    onResult?.(result.status);
    setAsked(null);
    if ("questionsLeft" in result && result.questionsLeft) setQuestionsLeft(result.questionsLeft);
    // No reply in time: the server may still have taken the question, so the count is read again.
    else if (result.status === "unavailable" && loadQuestionsLeft) loadQuestionsLeft().then((value) => value && setQuestionsLeft(value), () => {});

    const add = (entry: Omit<Entry, "question" | "at">) =>
      setVisit((entries) => [
        ...entries,
        { at, question: checked.question, ...entry },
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
        add({ reply: result.text, next: result.next, examples: result.examples });
        // Biscuit is tired after its small talk: the pet lies down (components/shell/pet.tsx).
        if (result.isTired) window.dispatchEvent(new Event("ph-pet-tired"));
        startAgain();
        break;
      case "limited":
        add({ reply: result.text });
        startAgain();
        break;
      case "out_of_credits":
        // Biscuit has run out of credits (owner, 5 Dec 2026): its reply, and it looks sad (pet.tsx).
        add({ reply: result.text, next: result.next });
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
    <div className={`ph-ask ${frameClassName}`}>
      <ChatLayout
        density="compact"
        emptyState={
          <VStack gap={3} hAlign="center" padding={4}>
            {greeting ? <Text weight="semibold">{greeting}</Text> : null}
            <Text type="supporting">{ASSISTANT_TEXT.examplesHeading}</Text>
            <Suggestions examples={EXAMPLES} isDisabled={isOut} onPick={pickExample} />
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
              // No questions left: Send is off, and the line under the box says until when.
              sendButton={isOut ? <ChatSendButton isDisabled /> : undefined}
              status={
                boxError ? { type: "error", message: boxError } : undefined
              }
              input={
                <ChatComposerInput
                  handleRef={box}
                  label={ASSISTANT_TEXT.boxLabel}
                  placeholder={isBubble ? petPlaceholder(name) : ASSISTANT_TEXT.boxLabel}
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
            {/* The line's height is kept from the start, so the count arriving moves nothing. */}
            {loadQuestionsLeft ? (
              <div className="px-4" aria-live="polite">
                <Text type="supporting" display="block" hasTabularNumbers>
                  {questionsLeft ? questionsLeftText(questionsLeft) : "\u00a0"}
                </Text>
              </div>
            ) : null}
          </VStack>
        }
      >
        {visit.length === 0 && asked === null ? null : (
          // Messages start at the top: a reply arriving adds below and moves nothing above (check 39).
          <ChatMessageList density="compact" gap={3} align="top" isStreaming={isWaiting}>
            {visit.flatMap((entry, index) => [
              <ChatMessage key={`q${index}`} sender="user" className={isBubble ? "ph-msg ph-msg-user" : undefined}>
                <ChatMessageBubble>
                  <span style={AS_TYPED}>
                    {entry.question}
                    {isBubble ? <MessageTime at={entry.at} /> : null}
                  </span>
                </ChatMessageBubble>
              </ChatMessage>,
              <ChatMessage
                key={`a${index}`}
                sender="assistant"
                className={isBubble ? "ph-msg ph-msg-bot" : undefined}
                name={botName}
                metadata={
                  // The same gap under the bubble as between two messages (check 39).
                  <VStack gap={2} paddingBlockStart={3} className="ph-ask-meta min-h-16">
                    {entry.sourceLine ? <Text type="supporting">{entry.sourceLine}</Text> : null}
                    {/* Links the server chose from the kind of reply, never part of its text. */}
                    {/* Questions to tap, chosen by the server from the kind of reply (006 Story 12). */}
                    {entry.examples && entry.examples.length > 0 ? (
                      <div role="group" aria-label={EXAMPLES_LABEL}>
                        <Suggestions examples={entry.examples} isDisabled={isOut} onPick={pickExample} />
                      </div>
                    ) : null}
                    {entry.next && entry.next.length > 0 ? (
                      <nav aria-label={NEXT_STEPS_LABEL}>
                        <HStack gap={2} wrap="wrap">
                          {entry.next.map((step) => (
                            <Button
                              key={step}
                              variant="secondary"
                              href={NEXT_STEP_LINKS[step].href}
                              onClick={onNavigate}
                              label={NEXT_STEP_LINKS[step].open}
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
                  {isBubble ? (
                    <WordFade text={entry.reply} end={<MessageTime at={entry.at} />} />
                  ) : (
                    <span style={AS_TYPED}>{entry.reply}</span>
                  )}
                </ChatMessageBubble>
              </ChatMessage>,
            ])}
            {asked !== null ? (
              <ChatMessage key="asked" sender="user" className={isBubble ? "ph-msg ph-msg-user" : undefined}>
                <ChatMessageBubble>
                  <span style={AS_TYPED}>{asked}</span>
                </ChatMessageBubble>
              </ChatMessage>
            ) : null}
            {isWaiting ? (
              <ChatMessage key="waiting" sender="assistant" className={isBubble ? "ph-msg ph-msg-bot ph-msg-typing" : undefined} name={botName} metadata={<div className="min-h-16" aria-hidden="true" />}>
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

/**
 * Questions to tap, the same everywhere (check 39): one column of equal-width buttons with their
 * words at the left. A long question wraps inside its button; the styles are `.ph-ask-chip`.
 */
function Suggestions({
  examples,
  isDisabled,
  onPick,
}: {
  examples: readonly string[];
  isDisabled: boolean;
  onPick: (example: string) => void;
}) {
  return (
    <VStack gap={2} className="ph-ask-suggestions">
      {examples.map((example) => (
        <Button
          key={example}
          label={example}
          size="sm"
          width="100%"
          className="ph-ask-chip"
          isDisabled={isDisabled}
          onClick={() => onPick(example)}
        />
      ))}
    </VStack>
  );
}

/** The moment a question is sent (read in the send handler, never while rendering). */
function sentAt(): number {
  return Date.now();
}

/**
 * The time a message was sent, shown on hover in Biscuit's bubble. Seen only: the list reads the
 * message. It floats at the end of the last line, so a hidden time adds no empty line to the bubble.
 */
function MessageTime({ at }: { at: number }) {
  const text = formatClockTime(at);
  return (
    <span className="ph-msg-time" aria-hidden="true">
      {text}
    </span>
  );
}

/**
 * An answer fades in word by word in Biscuit's bubble. The words are all there at once, so the
 * live list reads the whole answer once; only their opacity moves, and not at all with reduced motion.
 */
function WordFade({ text, end }: { text: string; end?: React.ReactNode }) {
  const words = text.split(/(\s+)/);
  return (
    <span style={AS_TYPED}>
      {words.map((word, index) =>
        /^\s+$/.test(word) ? (
          word
        ) : (
          <span key={index} className="ph-word" style={{ "--i": Math.min(index / 2, 60) } as React.CSSProperties}>
            {word}
          </span>
        ),
      )}
      {end}
    </span>
  );
}

/** The action's reply. A thrown error, or no reply in time, counts as "unavailable". */
function replyInTime(ask: () => Promise<ChatResult>): Promise<ChatResult> {
  return new Promise((resolve) => {
    const unavailable = () => resolve({ status: "unavailable" });
    const timer = setTimeout(unavailable, GIVE_UP_MS);
    ask()
      .then(resolve, unavailable)
      .finally(() => clearTimeout(timer));
  });
}
