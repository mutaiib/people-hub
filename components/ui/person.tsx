import { Avatar } from "@astryxdesign/core/Avatar";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

/** A grey initials avatar. The name sits beside it, so the avatar adds no tooltip of its own. */
export function PersonAvatar({ name, size = "sm" }: { name: string; size?: "xsm" | "sm" | "md" | "lg" }) {
  return <Avatar name={name} size={size} tooltip={false} alt="" />;
}

/** The avatar and the name in one cell, as a link to the profile when `href` is given. */
export function PersonCell({ name, href, detail, size = "sm" }: { name: string; href?: string; detail?: string; size?: "xsm" | "sm" | "md" | "lg" }) {
  const label = href ? (
    <Link href={href} isStandalone>
      {name}
    </Link>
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
