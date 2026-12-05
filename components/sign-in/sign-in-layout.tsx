import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

/**
 * The sign-in page: a short picture band across the top, then the cards. A dark wash under the words keeps
 * the white text above 4.5:1 on the lightest part of the picture, and the grain sits behind it at
 * low strength. The name shows once, in the band, on every width.
 */
export function SignInLayout({ name, tagline, children }: { name: string; tagline: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh w-full grid-cols-1 grid-rows-[auto_1fr]">
      <div
        className="relative flex min-h-28 flex-col justify-center px-6 py-5 md:min-h-32 md:px-10"
        style={{
          backgroundImage: "linear-gradient(rgba(8,18,56,0.62), rgba(8,18,56,0.62)), url('/sign-in-grain.svg')",
          backgroundSize: "cover, cover",
          backgroundPosition: "center",
          backgroundColor: "#18307A",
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
            <Text color="inherit">
              <span className="text-white">{tagline}</span>
            </Text>
          </VStack>
        </div>
      </div>
      <div className="flex w-full items-start justify-center px-4 py-8 md:px-10 md:py-10">
        <div className="w-full max-w-[460px]">{children}</div>
      </div>
    </div>
  );
}
