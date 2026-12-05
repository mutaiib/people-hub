import { Avatar } from "@astryxdesign/core/Avatar";
import { HStack } from "@astryxdesign/core/HStack";
import { TextLink } from "@/components/ui/link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { tintOf } from "@/components/ui/person-colour";

// Astryx sizes in pixels: large for a profile header, medium for a list row, small for dense strips.
const PIXELS = { xsm: "xsm", sm: "sm", md: 40, lg: 64, stack: 32 } as const;

/** A soft-colour initials avatar (the same colour as on sign-in), hidden from a screen reader: the name beside it is the text. */
export function PersonAvatar({ name, size = "sm" }: { name: string; size?: "xsm" | "sm" | "md" | "lg" | "stack" }) {
  return (
    <span aria-hidden="true" className="ph-avatar inline-flex shrink-0" style={{ "--ph-tint": tintOf(name) } as React.CSSProperties}>
      <Avatar name={name} size={PIXELS[size]} tooltip={false} alt="" />
    </span>
  );
}

/** The avatar and the name in one cell, as a link to the profile when `href` is given. */
export function PersonCell({ name, href, detail, size = "md" }: { name: string; href?: string; detail?: string; size?: "xsm" | "sm" | "md" | "lg" }) {
  const label = href ? (
    <TextLink href={href}>{name}</TextLink>
  ) : (
    <Text weight="medium">{name}</Text>
  );
  return (
    <HStack gap={2} vAlign="center">
      <PersonAvatar name={name} size={size} />
      {detail ? (
        <VStack gap={0}>
          {label}
          <Text as="div" type="supporting">
            {detail}
          </Text>
        </VStack>
      ) : (
        label
      )}
    </HStack>
  );
}
