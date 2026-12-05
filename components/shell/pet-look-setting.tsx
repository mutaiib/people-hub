"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";
import { ASSISTANT_TEXT } from "@/components/assistant/text";
import { putPetHome, readPetPlace, readPlay, savePlay, subscribePetPlace, subscribeMotion } from "@/components/shell/device-settings";
import { type PetLook, readLook, saveLook, subscribeLook, toLook } from "@/components/shell/pet-look";
import { SectionCard } from "@/components/ui/section-card";
import { Switch } from "@/components/ui/switch";

// My profile's "This device" card (006 Story 12 check 4): Biscuit's look (Pup, Orb or Off), Play
// animations, and putting Biscuit back in the corner. All kept in this browser only; the page
// changes at once. No props.

export function PetLookSetting() {
  const look = useSyncExternalStore(subscribeLook, readLook, (): PetLook => "pup");
  const isPlaying = useSyncExternalStore(subscribeMotion, readPlay, () => true);
  const place = useSyncExternalStore(subscribePetPlace, readPetPlace, () => null);
  const reason = look === "off" ? ASSISTANT_TEXT.petHomeOff : place === null ? ASSISTANT_TEXT.petHomeAlready : "";
  return (
    <SectionCard title={ASSISTANT_TEXT.deviceTitle}>
      <Text type="supporting">{ASSISTANT_TEXT.deviceHelp}</Text>
      <div className="flex flex-col items-start gap-2">
      <Text weight="semibold">{ASSISTANT_TEXT.petLookLabel}</Text>
      <Switch
        label={ASSISTANT_TEXT.petLookLabel}
        param="pet"
        defaultValue="pup"
        value={look}
        choices={[
          { value: "pup", label: ASSISTANT_TEXT.petLookPup },
          { value: "orb", label: ASSISTANT_TEXT.petLookOrb },
          { value: "off", label: ASSISTANT_TEXT.petLookOff },
        ]}
        onPick={(value) => {
          const next = toLook(value);
          if (next) saveLook(next);
        }}
      />
      </div>
      <div className="flex flex-col items-start gap-2">
      <Text weight="semibold">{ASSISTANT_TEXT.playLabel}</Text>
      <Switch
        label={ASSISTANT_TEXT.playLabel}
        param="play"
        defaultValue="on"
        value={isPlaying ? "on" : "off"}
        choices={[
          { value: "on", label: ASSISTANT_TEXT.playOn },
          { value: "off", label: ASSISTANT_TEXT.playOff },
        ]}
        onPick={(value) => savePlay(value === "on")}
      />
      <Text type="supporting">{ASSISTANT_TEXT.playHelp}</Text>
      </div>
      <div className="flex flex-col items-start gap-2">
        <Button label={ASSISTANT_TEXT.petHome} variant="secondary" isDisabled={reason !== ""} onClick={putPetHome} />
        {/* The reason takes its line always, so nothing moves when it comes or goes. */}
        <Text type="supporting" className="min-h-[1.5em]">{reason}</Text>
      </div>
    </SectionCard>
  );
}
