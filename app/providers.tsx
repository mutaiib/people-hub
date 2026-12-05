"use client";

import { LayerProvider } from "@astryxdesign/core/Layer";
import { LinkProvider } from "@astryxdesign/core/Link";
import { Theme } from "@astryxdesign/core/theme";
import { themes, defaultThemeSlug } from "../src/astryx-themes";
import { AppLink } from "@/components/ui/app-link";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Theme theme={themes[defaultThemeSlug]} mode="light">
      {/* The one layer root: toasts (Notice) use its viewport, not a fallback one. */}
      <LayerProvider>
        <LinkProvider component={AppLink}>{children}</LinkProvider>
      </LayerProvider>
    </Theme>
  );
}
