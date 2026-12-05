"use client";

import { PageError } from "@/components/ui/states";

export default function PersonLeaveError({ retry }: { error: unknown; retry: () => void }) {
  return <PageError retry={retry} />;
}
