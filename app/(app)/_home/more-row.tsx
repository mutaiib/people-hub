import { TextLink } from "@/components/ui/link";

/** The quiet last row of a capped Home card: "+ 4 more", a link to the full list. */
export function MoreRow({ href, count }: { href: string; count: number }) {
  return (
    <p className="pt-4">
      <TextLink href={href}>{`+ ${count} more`}</TextLink>
    </p>
  );
}
