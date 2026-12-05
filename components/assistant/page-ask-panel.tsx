"use client";

import { useSyncExternalStore } from "react";
import { AskPanel } from "@/components/assistant/ask-panel";
import { DEFAULT_LOOK, type PetLook, petNameFor, readLook, subscribeLook } from "@/components/shell/pet-look";
import type { ChatResult } from "@/lib/domain/chat-result";
import type { QuestionsLeft } from "@/lib/domain/assistant";

// The HR assistant page's chat (006 Story 12 check 37): it reads this device's look the way the pet
// does, so its answers carry the look's name and its small talk the look's voice. The name shows
// only once a question is asked, after the look has been read, so the server's default never shows.

export function PageAskPanel({
  ask,
  loadQuestionsLeft,
}: {
  ask: (question: string, look: PetLook) => Promise<ChatResult>;
  loadQuestionsLeft: () => Promise<QuestionsLeft | null>;
}) {
  const look = useSyncExternalStore(subscribeLook, readLook, (): PetLook => DEFAULT_LOOK);
  return <AskPanel ask={ask} loadQuestionsLeft={loadQuestionsLeft} look={look} name={petNameFor(look)} />;
}
