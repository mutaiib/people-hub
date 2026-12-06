"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { signIn } from "@/app/sign-in/actions";
import { ROLE_LABELS } from "@/components/shell/person-badge";
import { SIGN_IN_TEXT as TEXT, TRY_AS, TRY_AS_ROLE } from "@/components/sign-in/text";
import { initialsOf, tintOf } from "@/components/ui/person-colour";
import type { Role } from "@/lib/types";

export type SignInPerson = { id: string; fullName: string; role: Role; demoLoginNote: string | null; addedInApp: boolean };

const CIRCLE = 48;
const RING = 56;

/**
 * A row of initials circles to choose from, one persona card, and one button. The form posts the
 * chosen `employeeId` to the same `signIn` action; the server check is unchanged.
 */
export function SignInForm({ people }: { people: SignInPerson[] }) {
  // Sample people first, then the ones added in the app.
  const ordered = [...people.filter((p) => !p.addedInApp), ...people.filter((p) => p.addedInApp)];
  const firstAdded = ordered.findIndex((p) => p.addedInApp);
  const [index, setIndex] = useState(0);
  const [ringAt, setRingAt] = useState<{ x: number; y: number } | null>(null);
  const [glide, setGlide] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  const radios = useRef<(HTMLButtonElement | null)[]>([]);
  const formRef = useRef<HTMLFormElement>(null);

  const chosen = ordered[Math.min(index, ordered.length - 1)];

  function place() {
    const el = radios.current[index];
    if (!el) return;
    const x = el.offsetLeft - (RING - CIRCLE) / 2;
    const y = el.offsetTop - (RING - CIRCLE) / 2;
    setRingAt((old) => (old && old.x === x && old.y === y ? old : { x, y }));
  }
  useLayoutEffect(place);
  useEffect(() => {
    // Switch the glide on only after the first placement, so the ring does not fly in on load.
    const frame = requestAnimationFrame(() => setGlide(true));
    const row = rowRef.current;
    const observer = typeof ResizeObserver === "undefined" || !row ? null : new ResizeObserver(place);
    if (row) observer?.observe(row);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  function move(to: number) {
    const next = (to + ordered.length) % ordered.length;
    setIndex(next);
    radios.current[next]?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent, at: number) {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      move(at + 1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      move(at - 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      formRef.current?.requestSubmit();
    }
  }

  if (!chosen) return null;
  const line = chosen.addedInApp ? TRY_AS_ROLE[chosen.role] : (TRY_AS[chosen.fullName] ?? TRY_AS_ROLE[chosen.role]);

  return (
    <form ref={formRef} action={signIn}>
      <input type="hidden" name="employeeId" value={chosen.id} />
      <VStack gap={5}>
        <div
          ref={rowRef}
          role="radiogroup"
          aria-label={TEXT.chooser}
          className="relative -ml-1 flex flex-wrap gap-x-1 gap-y-2 sm:gap-x-2"
        >
          {ringAt ? (
            <span
              aria-hidden
              className={`pointer-events-none absolute left-0 top-0 rounded-full ${glide ? "ph-ring" : ""}`}
              style={{
                width: RING,
                height: RING,
                transform: `translate(${ringAt.x}px, ${ringAt.y}px)`,
                boxShadow: "0 0 0 2px var(--color-accent)",
              }}
            />
          ) : null}
          {ordered.map((person, i) => (
            <FragmentWithLabel key={person.id} label={i === firstAdded ? TEXT.addedHeading : undefined}>
              <Button
                ref={(el: HTMLButtonElement | null) => {
                  radios.current[i] = el;
                }}
                type="button"
                variant="ghost"
                role="radio"
                aria-checked={i === index}
                aria-label={`${person.fullName}, ${ROLE_LABELS[person.role]}`}
                label={`${person.fullName}, ${ROLE_LABELS[person.role]}`}
                tabIndex={i === index ? 0 : -1}
                onClick={() => setIndex(i)}
                onKeyDown={(event: React.KeyboardEvent) => onKeyDown(event, i)}
                style={{ position: "relative", margin: 4, flexShrink: 0, width: CIRCLE, minWidth: CIRCLE, height: CIRCLE, padding: 0, borderRadius: "50%", background: tintOf(person.fullName), color: "var(--color-text-primary)", fontWeight: 600 }}
              >
                <span aria-hidden>{initialsOf(person.fullName)}</span>
              </Button>
            </FragmentWithLabel>
          ))}
        </div>

        <div className="flex h-[96px] flex-col justify-center gap-1 overflow-hidden rounded-lg border border-solid px-4 py-3" style={{ borderColor: "var(--color-border)", background: "var(--color-background-card)" }}>
          <div key={chosen.id} className="ph-persona-in flex flex-col gap-1" aria-live="polite">
            <Text weight="semibold">
              {chosen.fullName} · {ROLE_LABELS[chosen.role]}
            </Text>
            <Text type="supporting" textWrap="pretty">{line}</Text>
          </div>
        </div>

        <ContinueButton firstName={chosen.fullName.split(" ")[0]} />
      </VStack>
    </form>
  );
}

/** Puts a small label on its own line before the circle it is given with. */
function FragmentWithLabel({ label, children }: { label?: string; children: React.ReactNode }) {
  return (
    <>
      {label ? (
        // The row starts 4 px left of the page (-ml-1, for the ring); the words start where the people do.
        <div className="basis-full pl-1 pt-2">
          <Text type="supporting">{label}</Text>
        </div>
      ) : null}
      {children}
    </>
  );
}

// Inside the form, so it can tell when the form is being sent.
function ContinueButton({ firstName }: { firstName: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" size="lg" width="100%" isDisabled={pending} label={pending ? TEXT.signingIn : TEXT.continueAs(firstName)} />
  );
}
