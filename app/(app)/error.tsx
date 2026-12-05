"use client";

import { PageError } from "@/components/ui/states";

export default function SectionError({ retry }: { error: unknown; retry: () => void }) {
  return <PageError retry={retry} title="Something went wrong" />;
}
