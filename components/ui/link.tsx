import { Link } from "@astryxdesign/core/Link";

type Props = {
  href: string;
  children: React.ReactNode;
  /** A link inside a sentence: always underlined. Left off, a link that stands alone ("See all", "Open", a name in a row) shows its underline on hover and focus. */
  inSentence?: boolean;
  weight?: "normal" | "medium" | "semibold" | "bold";
  /** A longer name for a screen reader when the text alone is not enough. */
  label?: string;
};

/**
 * The one text link. Inside a sentence it is underlined; on its own it shows the underline on hover
 * and focus. Its target is 24 px or more each way, also on a phone (`.ph-link` in `app/globals.css`).
 */
export function TextLink({ href, children, inSentence = false, weight, label }: Props) {
  return (
    <span className="ph-link">
      <Link href={href} isStandalone={!inSentence} type={inSentence ? "inherit" : undefined} hasUnderline={inSentence} weight={weight} label={label}>
        {children}
      </Link>
    </span>
  );
}
