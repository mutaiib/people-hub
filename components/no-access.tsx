"use client";

import { usePathname } from "next/navigation";
import { StopPage } from "@/components/ui/stop-page";

type Stop = { sentence: string; back?: { label: string; href: string } };

/** Who each page is for, by the first part of its address. A page not listed says nothing more. */
const AUDIENCE: Record<string, string> = {
  "leave-settings": "Only HR Admins can change leave settings.",
  "activity-log": "Only HR Admins can see the Activity log.",
  onboarding: "Onboarding is for HR Admins, managers and new hires.",
  approvals: "Only managers and HR Admins can approve leave.",
  "my-team": "My team is for managers with a team.",
};

/** The words and the way back for an address, where they are known. */
export function stopFor(path: string): Stop | undefined {
  const parts = path.split("/").filter(Boolean);
  if (parts[0] === "people" && parts[1] === "new") {
    return { sentence: "Only HR Admins can add employees.", back: { label: "Back to People", href: "/people" } };
  }
  if (parts[0] === "people" && parts[1] && parts[2] === "leave") {
    return {
      sentence: "Only the person, their manager and HR Admins can see this leave.",
      back: { label: "Back to People", href: "/people" },
    };
  }
  if (parts[0] === "people" && parts[1] && parts[2] === "edit") {
    return { sentence: "Only HR Admins can edit employees.", back: { label: "Back to People", href: "/people" } };
  }
  if (parts[0] === "people" && parts[1] && parts[2] === "exit") {
    return { sentence: "Only HR Admins can record an exit.", back: { label: "Back to People", href: "/people" } };
  }
  const sentence = AUDIENCE[parts[0] ?? ""];
  return sentence ? { sentence } : undefined;
}

export function NoAccess() {
  const stop = stopFor(usePathname() ?? "");
  return <StopPage title="You don't have access to this" sentence={stop?.sentence} back={stop?.back} />;
}
