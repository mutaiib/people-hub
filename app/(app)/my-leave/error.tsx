"use client";

import { MY_LEAVE_TEXT } from "@/components/leave/text";
import { PageError } from "@/components/ui/states";

export default function MyLeaveError({ retry }: { error: unknown; retry: () => void }) {
  return <PageError retry={retry} title={MY_LEAVE_TEXT.loadError} />;
}
