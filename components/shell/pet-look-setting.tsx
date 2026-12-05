"use client";

import { useRef, useSyncExternalStore } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { EyeOff } from "lucide-react";
import { ASSISTANT_TEXT, petHomeAlreadyReason, petHomeLabel, petHomeOffReason } from "@/components/assistant/text";
import { putPetHome, readPetPlace, readPlay, savePlay, subscribePetPlace, subscribeMotion } from "@/components/shell/device-settings";
import { PetArt } from "@/components/shell/pet-art";
import { readAway, saveAway, subscribeAway } from "@/components/shell/pet-away";
import { DEFAULT_LOOK, PET_LOOKS, type PetLook, petNameFor, readLook, saveLook, subscribeLook } from "@/components/shell/pet-look";
import { SectionCard } from "@/components/ui/section-card";
import { Switch } from "@/components/ui/switch";

// My profile's "This device" card (006 Story 12 checks 4, 37, 38): Biscuit's look (Orange, the
// default, then Pup, Corgi, Orb, Mochi or Off, as small face tiles: six names do not fit a switch on a phone), Play animations, letting the pet nap off-screen or waking it, and
// putting it back in the corner. All kept in this browser only; the page changes at once. As
// Orange, the words name Orange. No props.

export function PetLookSetting() {
  const look = useSyncExternalStore(subscribeLook, readLook, (): PetLook => DEFAULT_LOOK);
  const isPlaying = useSyncExternalStore(subscribeMotion, readPlay, () => true);
  const place = useSyncExternalStore(subscribePetPlace, readPetPlace, () => null);
  const isAway = useSyncExternalStore(subscribeAway, readAway, () => false);
  const name = petNameFor(look);
  const reason = look === "off" ? petHomeOffReason(name) : place === null ? petHomeAlreadyReason(name) : "";
  return (
    <SectionCard title={ASSISTANT_TEXT.deviceTitle}>
      <Text type="supporting">{ASSISTANT_TEXT.deviceHelp}</Text>
      <div className="flex flex-col items-start gap-2">
      <Text weight="semibold">{ASSISTANT_TEXT.petLookLabel}</Text>
      <LookPicker look={look} />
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
        <div className="flex flex-wrap gap-2">
          {/* The same move as a double click on the pet, for the keyboard (check 38). */}
          <Button
            label={isAway ? ASSISTANT_TEXT.petWake : ASSISTANT_TEXT.petNap}
            variant="secondary"
            className="min-w-[8.5rem]"
            isDisabled={look === "off"}
            onClick={() => saveAway(!isAway)}
          />
          <Button label={petHomeLabel(name)} variant="secondary" isDisabled={reason !== ""} onClick={putPetHome} />
        </div>
        {/* The reason takes its line always, so nothing moves when it comes or goes. */}
        <Text type="supporting" className="min-h-[1.5em]">{reason}</Text>
      </div>
    </SectionCard>
  );
}

/**
 * The look as a row of small tiles, each with the look's face and name: one choice of many, like a
 * radio group (arrow keys move and pick, Home and End jump). The ring marks the pick without
 * changing any tile's size, so nothing moves on a click.
 */
function LookPicker({ look }: { look: PetLook }) {
  const tiles = useRef<(HTMLButtonElement | null)[]>([]);
  const index = Math.max(0, PET_LOOKS.findIndex((choice) => choice.value === look));
  const pick = (next: number) => {
    const wrapped = (next + PET_LOOKS.length) % PET_LOOKS.length;
    saveLook(PET_LOOKS[wrapped].value);
    tiles.current[wrapped]?.focus();
  };
  const onKeyDown = (event: React.KeyboardEvent, at: number) => {
    const moves: Record<string, number> = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: PET_LOOKS.length - 1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    pick(moves[event.key]);
  };
  return (
    <div role="radiogroup" aria-label={ASSISTANT_TEXT.petLookLabel} className="ph-look-picker">
      {PET_LOOKS.map((choice, at) => (
        <Button
          key={choice.value}
          ref={(element: HTMLButtonElement | null) => {
            tiles.current[at] = element;
          }}
          type="button"
          variant="ghost"
          role="radio"
          aria-checked={at === index}
          aria-label={choice.label}
          label={choice.label}
          tabIndex={at === index ? 0 : -1}
          className="ph-look-choice"
          onClick={() => saveLook(choice.value)}
          onKeyDown={(event: React.KeyboardEvent) => onKeyDown(event, at)}
        >
          {choice.value === "off" ? (
            <span className="ph-look-face ph-look-off" aria-hidden="true">
              <Icon icon={EyeOff} />
            </span>
          ) : (
            <span className="ph-look-face ph-pet-avatar" data-variant={choice.value === "orb" ? "orb" : "dog"} data-look={choice.value} aria-hidden="true">
              <PetArt look={choice.value} className="ph-pet-avatar-art" />
            </span>
          )}
          <span className="ph-look-name">{choice.label}</span>
        </Button>
      ))}
    </div>
  );
}
