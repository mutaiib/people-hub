import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

export function Placeholder({ title, text }: { title: string; text: string }) {
  return (
    <VStack gap={2} padding={6}>
      <Heading level={1}>{title}</Heading>
      <Text as="p">{text}</Text>
    </VStack>
  );
}
