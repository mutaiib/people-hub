"use client";

import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { ArrowUpRight } from "lucide-react";

type Props = {
  href: string;
  /** Names where the link goes: "See all waiting requests". Spoken, and shown as a tooltip. */
  label: string;
};

/** The "See all" link of a card: an up-right arrow, 24 px or more each way, with a spoken label and a tooltip. */
export function SeeAllLink({ href, label }: Props) {
  return (
    <span className="ph-link ph-see-all">
      <Link href={href} label={label} tooltip={label}>
        <Icon icon={ArrowUpRight} size="md" />
      </Link>
    </span>
  );
}
