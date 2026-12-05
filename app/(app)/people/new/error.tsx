"use client";

import { PageError } from "@/components/ui/states";

export default function FormPageError({ retry }: { error: unknown; retry: () => void }) {
  return <PageError retry={retry} />;
}
