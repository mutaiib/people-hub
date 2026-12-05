"use client";

import { SETTINGS_TEXT } from "@/components/leave/text";
import { PageError } from "@/components/ui/states";

export default function LeaveSettingsError({ retry }: { error: unknown; retry: () => void }) {
  return <PageError retry={retry} title={SETTINGS_TEXT.loadError} />;
}
