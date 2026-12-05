import { TextLink } from "@/components/ui/link";

/**
 * The quiet last row of a capped Home card: "+ 4 more", a link to the full list. It sits one row
 * gap under the list. A list whose rows carry their own bottom padding (Approvals) passes
 * `isAfterPaddedRows` so the gap looks the same.
 */
export function MoreRow({ href, count, isAfterPaddedRows = false }: { href: string; count: number; isAfterPaddedRows?: boolean }) {
  return (
    <p className={isAfterPaddedRows ? "-mt-2" : "pt-3"}>
      <TextLink href={href}>{`+ ${count} more`}</TextLink>
    </p>
  );
}
