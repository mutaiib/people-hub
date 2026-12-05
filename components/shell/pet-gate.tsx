"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Pet } from "@/components/shell/pet";
import { readLook, subscribeLook } from "@/components/shell/pet-look";

/**
 * Biscuit on every page, unless this device has it turned off (My profile, "This device"). The HR
 * assistant page is the assistant itself, so no floating pet sits over its box (Story 12 check 10).
 */
export function PetGate({ firstName }: { firstName: string }) {
  const isOff = useSyncExternalStore(subscribeLook, () => readLook() === "off", () => false);
  const isAssistantPage = usePathname() === "/assistant";
  if (isAssistantPage) return null;
  // Off keeps the page's room under its last row (globals.css, .ph-pet-room), so turning the pet
  // off on My profile moves nothing; the next page keeps it too, the same at every pick.
  return isOff ? <span className="ph-pet-room" hidden /> : <Pet firstName={firstName} />;
}
