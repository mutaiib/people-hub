import { DEFAULT_LOOK, petNameFor } from "@/components/shell/pet-look";
import { ASSISTANT_TEXT } from "@/components/assistant/text";

// Words that name the assistant in text the server draws (006 Story 12 check 37). The server can't
// read this device's look, so it sends the words in both names and app/globals.css shows one:
// Orange's (the default) until <html data-pet-look> names a look called Biscuit. The root layout's
// early script sets that mark before the first paint and saveLook keeps it current, so neither
// name flashes and a new pick on My profile shows at once. The hidden one is display: none, so it
// is not read out. No "use client": the server renders it, and `text` never leaves the server.

/** The two names a look can give: Orange's words show by default, Biscuit's by CSS. */
export const NAMES_BY_LOOK = { orange: petNameFor(DEFAULT_LOOK), biscuit: ASSISTANT_TEXT.petName } as const;

export function NameByLook({ text }: { text: (name: string) => string }) {
  return (
    <>
      <span className="ph-name-orange">{text(NAMES_BY_LOOK.orange)}</span>
      <span className="ph-name-biscuit">{text(NAMES_BY_LOOK.biscuit)}</span>
    </>
  );
}
