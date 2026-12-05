"use client";

import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { type PetLook, saveLook } from "@/components/shell/pet-look";

// Biscuit lab's buttons (development only). Each sets the same flag the pet sets for itself, on
// the pet at the bottom right, for a few seconds.

type Play = { label: string; flags: Record<string, string>; ms: number };

const PLAYS: Play[] = [
  { label: "Blink", flags: { blink: "true" }, ms: 160 },
  { label: "Near", flags: { near: "true" }, ms: 2_500 },
  { label: "Hover", flags: { hover: "true", woof: "true" }, ms: 2_500 },
  { label: "Long hover (wave or wobble)", flags: { hover: "true", long: "true" }, ms: 3_500 },
  { label: "Pat", flags: { pat: "true" }, ms: 1_500 },
  { label: "Thinking", flags: { mood: "listen" }, ms: 3_000 },
  { label: "Answer", flags: { mood: "wag" }, ms: 1_600 },
  { label: "Success hop", flags: { mood: "happy" }, ms: 1_200 },
  { label: "Message perk", flags: { perk: "true" }, ms: 1_400 },
  { label: "Problem", flags: { sorry: "true", worry: "true" }, ms: 2_000 },
  { label: "Nap", flags: { mood: "nap" }, ms: 4_000 },
  { label: "Wake stretch", flags: { stretch: "true" }, ms: 800 },
  { label: "Yawn", flags: { idle: "yawn" }, ms: 1_600 },
  { label: "Sneeze", flags: { idle: "sneeze" }, ms: 1_000 },
  { label: "Look around", flags: { idle: "look" }, ms: 1_300 },
  { label: "Tail swish or wobble", flags: { idle: "swish" }, ms: 1_200 },
  { label: "Greeting pop", flags: { hello: "true" }, ms: 1_500 },
  { label: "Landing", flags: { land: "true" }, ms: 800 },
  { label: "Tap bounce", flags: { tap: "true" }, ms: 600 },
  { label: "Unread dot and wiggle", flags: { news: "true", wiggle: "true" }, ms: 3_000 },
  { label: "Look swap", flags: { swap: "true" }, ms: 800 },
  { label: "Tired (lies down, leaf droops)", flags: { tired: "true" }, ms: 4_000 },
  { label: "Sad (out of credits)", flags: { sad: "true" }, ms: 4_000 },
  { label: "Happy wag with crumbs", flags: { mood: "wag" }, ms: 1_800 },
  { label: "Wave (nub hands)", flags: { hover: "true", long: "true" }, ms: 2_500 },
  { label: "Evening blinks", flags: { evening: "true", sleepy: "true" }, ms: 3_000 },
];

function play({ flags, ms }: Play) {
  const pet = document.querySelector<HTMLElement>(".ph-pet");
  if (!pet) return;
  const before: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(flags)) {
    before[key] = pet.dataset[key];
    pet.dataset[key] = value;
  }
  window.setTimeout(() => {
    for (const key of Object.keys(flags)) {
      if (before[key] === undefined) delete pet.dataset[key];
      else pet.dataset[key] = before[key];
    }
  }, ms);
}

function carry() {
  const spot = document.querySelector<HTMLElement>(".ph-pet-spot");
  if (!spot) return;
  spot.dataset.drag = "true";
  spot.style.setProperty("--pet-tilt", "-10deg");
  spot.style.setProperty("--pet-stretch", "1.18");
  spot.style.setProperty("--pet-trail-x", "12px");
  window.setTimeout(() => {
    delete spot.dataset.drag;
    for (const name of ["--pet-tilt", "--pet-stretch", "--pet-trail-x"]) spot.style.removeProperty(name);
  }, 2_500);
}

export function PetLab() {
  const looks: PetLook[] = ["pup", "orb"];
  return (
    <VStack gap={4}>
      <HStack gap={2} wrap="wrap">
        {looks.map((look) => (
          <Button key={look} label={look === "pup" ? "Pup" : "Orb"} variant="secondary" onClick={() => saveLook(look)} />
        ))}
      </HStack>
      <Text type="supporting">Drag Biscuit, throw it, double-click it, or use the arrow keys and Home while it has focus.</Text>
      <HStack gap={2} wrap="wrap">
        {PLAYS.map((item) => (
          <Button key={item.label} label={item.label} onClick={() => play(item)} />
        ))}
        <Button label="Carry" onClick={carry} />
      </HStack>
    </VStack>
  );
}
