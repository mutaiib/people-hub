import type { Section } from "@/lib/domain/sections";
import type { Role, SectionId } from "@/lib/types";

/** The first section in `ids` the person can open. */
function first(sections: Section[], ids: SectionId[]): Section | undefined {
  for (const id of ids) {
    const found = sections.find((section) => section.id === id);
    if (found) return found;
  }
  return undefined;
}

/** The sections in the phone's tab bar, in order. The phone menu (More) leaves these out. */
export function barSections(sections: Section[], role: Role): Section[] {
  return [
    first(sections, ["home"]),
    first(sections, ["my_leave"]),
    first(sections, ["approvals", "people"]),
    first(sections, role === "manager" ? ["my_team", "onboarding"] : ["onboarding", "my_team"]),
  ].filter((tab): tab is Section => tab !== undefined);
}
