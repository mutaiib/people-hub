import type { Metadata } from "next";
import { StopPage } from "@/components/ui/stop-page";

export const metadata: Metadata = { title: "Page not found" };

// Shown inside the shell, which already has the page's one "main" area.
export default function NotFound() {
  return <StopPage title="Page not found" sentence="That page doesn't exist." />;
}
