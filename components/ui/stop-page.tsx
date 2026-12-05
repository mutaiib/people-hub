import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { BackLink } from "@/components/ui/page";

type Props = {
  title: string;
  /** One sentence: who the page is for, or what was not found. */
  sentence?: string;
  /** The secondary way back, where one is known. */
  back?: { label: string; href: string };
};

/**
 * The one layout of a page that stops the person: no access and not found. An h1 in the app's
 * heading style, one sentence, "Go to Home" as the main button and a back link beside it.
 */
export function StopPage({ title, sentence, back }: Props) {
  return (
    <div className="ph-fade-in w-full max-w-[1200px] p-4 md:p-8">
      <VStack gap={4} hAlign="start">
        <Heading level={1}>{title}</Heading>
        {sentence ? <Text as="p">{sentence}</Text> : null}
        <div className="flex flex-wrap items-center gap-4">
          <Button label="Go to Home" href="/" variant="primary" />
          {back ? <BackLink label={back.label} href={back.href} /> : null}
        </div>
      </VStack>
    </div>
  );
}
