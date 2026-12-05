"use client";

import { useSyncExternalStore } from "react";
import { Pet } from "@/components/shell/pet";
import { readLook, subscribeLook } from "@/components/shell/pet-look";

/** Biscuit on every page, unless this device has it turned off (My profile, "This device"). */
export function PetGate({ firstName }: { firstName: string }) {
  const isOff = useSyncExternalStore(subscribeLook, () => readLook() === "off", () => false);
  return isOff ? null : <Pet firstName={firstName} />;
}
