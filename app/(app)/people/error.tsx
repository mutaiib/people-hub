"use client";

import { DIRECTORY_TEXT } from "@/components/people/text";
import { PageError } from "@/components/ui/states";

export default function DirectoryError({ retry }: { error: unknown; retry: () => void }) {
  return <PageError retry={retry} title={DIRECTORY_TEXT.loadError} />;
}
