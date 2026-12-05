"use client";

import { useSyncExternalStore } from "react";
import { Text } from "@astryxdesign/core/Text";
import { ASSISTANT_TEXT } from "@/components/assistant/text";
import { type PetLook, readLook, saveLook, subscribeLook, toLook } from "@/components/shell/pet-look";
import { SectionCard } from "@/components/ui/section-card";
import { Switch } from "@/components/ui/switch";

// My profile's "Biscuit" card (006 check 39): pick how Biscuit looks, Pup or Orb. Saved on this
// device; the pet on the page swaps at once. No props.

export function PetLookSetting() {
  const look = useSyncExternalStore(subscribeLook, readLook, (): PetLook => "pup");
  return (
    <SectionCard title={ASSISTANT_TEXT.petName}>
      <Text type="supporting">{ASSISTANT_TEXT.petLookHelp}</Text>
      <Switch
        label={ASSISTANT_TEXT.petLookLabel}
        param="pet"
        defaultValue="pup"
        value={look}
        choices={[
          { value: "pup", label: ASSISTANT_TEXT.petLookPup },
          { value: "orb", label: ASSISTANT_TEXT.petLookOrb },
        ]}
        onPick={(value) => {
          const next = toLook(value);
          if (next) saveLook(next);
        }}
      />
    </SectionCard>
  );
}
