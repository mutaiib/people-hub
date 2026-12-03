import type { Metadata } from "next";
import { NoAccess } from "@/components/no-access";
import { Placeholder } from "@/components/placeholder";
import { authorize } from "@/lib/auth/guard";
import { SECTIONS } from "@/lib/domain/sections";

const section = SECTIONS.find(({ id }) => id === "people")!;

export const metadata: Metadata = { title: section.label };

export default async function PeoplePage() {
  const gate = await authorize("section.view", { kind: "section", section: "people" });
  if (!gate.ok) return <NoAccess />;

  return <Placeholder title={section.label} text={section.phaseText} />;
}
