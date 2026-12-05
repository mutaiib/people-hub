"use client";

import { PageError } from "@/components/ui/states";

export default function MyProfileError({ retry }: { error: unknown; retry: () => void }) {
  return <PageError retry={retry} />;
}
