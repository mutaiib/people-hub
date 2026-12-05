"use client";

import { PetCorgiArt } from "@/components/shell/pet-art-corgi";
import { PetDogArt } from "@/components/shell/pet-art-dog";
import { PetMochiArt } from "@/components/shell/pet-art-mochi";
import { PetOrangeArt } from "@/components/shell/pet-art-orange";
import { PetOrbArt } from "@/components/shell/pet-art-orb";
import type { PetLook } from "@/components/shell/pet-look";

/** Each look Biscuit can wear, and its drawing (006 Story 12 check 37). */
const ART: Record<Exclude<PetLook, "off">, (props: { className?: string }) => React.ReactNode> = {
  pup: PetDogArt,
  corgi: PetCorgiArt,
  orb: PetOrbArt,
  mochi: PetMochiArt,
  orange: PetOrangeArt,
};

export function PetArt({ look, className }: { look: Exclude<PetLook, "off">; className?: string }) {
  const Art = ART[look];
  return <Art className={className} />;
}
