"use client";

import { PageError } from "@/components/ui/states";

export default function ApprovalsError({ retry }: { error: unknown; retry: () => void }) {
  return <PageError retry={retry} />;
}
