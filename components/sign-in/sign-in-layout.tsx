import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

/**
 * The sign-in page. From 768 px up, a picture panel fills the left 45% and the chooser sits on the
 * right, centred. On a phone the picture is a short band on top. A dark wash under the words keeps the
 * white text above 4.5:1 on the lightest part of the picture; the grain sits behind it at low strength.
 */
export function SignInLayout({ name, tagline, children }: { name: string; tagline: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh w-full grid-cols-1 grid-rows-[auto_1fr] md:grid-cols-[45%_1fr] md:grid-rows-1">
      <div
        className="relative flex min-h-28 flex-col justify-center px-4 py-5 md:min-h-dvh md:justify-end md:px-12 md:py-12"
        style={{
          backgroundImage: "linear-gradient(rgba(8,18,56,0.62), rgba(8,18,56,0.62)), url('/sign-in-grain.svg')",
          backgroundSize: "cover, cover",
          backgroundPosition: "center",
          backgroundColor: "var(--ph-navy)",
        }}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{ backgroundImage: "url('/grain-tile.svg')", backgroundSize: "180px 180px" }}
        />
        <div className="relative">
          <VStack gap={1}>
            <Text size="2xl" weight="bold" color="inherit">
              <span className="text-white">{name}</span>
            </Text>
            <Text color="inherit" textWrap="balance">
              <span className="text-white">{tagline}</span>
            </Text>
          </VStack>
        </div>
      </div>
      <div className="flex w-full items-start justify-center px-4 py-8 md:items-center md:px-10 md:py-10">
        <div className="w-full max-w-[420px]">{children}</div>
      </div>
    </div>
  );
}
