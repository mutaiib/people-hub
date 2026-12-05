import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";

type Props = {
  /** The message. Without it only the empty status region is drawn. */
  text?: string;
  /** `success` after a save. `neutral` for a sensitive change such as an exit or a rejection. */
  tone: "success" | "neutral";
  /** One "Undo" button. It posts `fields` to `action`. */
  undo?: { label: string; action: (formData: FormData) => void | Promise<void>; fields: Record<string, string> };
};

/** The message after an action. The status region is always there, so a screen reader hears a new notice. */
export function Notice({ text, tone, undo }: Props) {
  return (
    <>
      <VisuallyHidden as="div" role="status">
        {text}
      </VisuallyHidden>
      {text ? (
        <Banner
          status={tone === "success" ? "success" : "info"}
          title={text}
          endContent={
            undo ? (
              <form action={undo.action}>
                {Object.entries(undo.fields).map(([name, value]) => (
                  <input key={name} type="hidden" name={name} value={value} />
                ))}
                <Button type="submit" label={undo.label} variant="secondary" size="sm" />
              </form>
            ) : undefined
          }
        />
      ) : null}
    </>
  );
}
