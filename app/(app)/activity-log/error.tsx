"use client";

import { ACTIVITY_TEXT } from "@/components/activity/text";
import { PageError } from "@/components/ui/states";

export default function ActivityLogError({ retry }: { error: unknown; retry: () => void }) {
  return <PageError retry={retry} title={ACTIVITY_TEXT.loadError} />;
}
