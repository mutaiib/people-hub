"use client";

import { useEffect, useRef } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";

type ActionsProps = {
  submitLabel: string;
  isPending: boolean;
  cancelLabel: string;
  cancelHref: string;
};

/** The one primary button of a form, with its loading state, and the way back. */
export function FormActions({ submitLabel, isPending, cancelLabel, cancelHref }: ActionsProps) {
  return (
    <HStack gap={3} vAlign="center" wrap="wrap">
      <Button label={submitLabel} type="submit" variant="primary" isLoading={isPending} />
      <Link href={cancelHref} isStandalone hasUnderline>
        {cancelLabel}
      </Link>
    </HStack>
  );
}

type SummaryProps = {
  /** The problems, already in words. Nothing is drawn when there are none. */
  messages: string[];
  /** One line above the list when there is more than one problem. */
  title?: string;
  /** Changes each time the action answers, so focus moves here again. */
  answer?: unknown;
};

/** One banner above a form that lists the problems. Focus moves here when it appears. */
export function ErrorSummary({ messages, title, answer }: SummaryProps) {
  const summary = useRef<HTMLDivElement>(null);
  const hasErrors = messages.length > 0;
  useEffect(() => {
    if (hasErrors) summary.current?.focus();
  }, [answer, hasErrors]);

  if (!hasErrors) return null;
  const single = messages.length === 1 && !title;
  return (
    <div ref={summary} tabIndex={-1}>
      <Banner
        status="error"
        role="alert"
        title={single ? messages[0] : (title ?? messages[0])}
        description={
          single ? undefined : (
            <ul className="m-0 pl-4">
              {messages.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          )
        }
      />
    </div>
  );
}
