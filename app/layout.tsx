import type { Metadata } from "next";
import { Caveat } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { MOTION_EARLY_SCRIPT, PET_EARLY_SCRIPT } from "@/components/shell/device-settings";
import { DateFavicon } from "@/components/shell/date-favicon";
import { PHONE_EARLY_SCRIPT } from "@/components/shell/phone-first";

export const metadata: Metadata = {
  title: { template: "%s · PeopleHub", default: "PeopleHub" },
};

// The one handwritten touch: the role note beside Home's greeting (owner, 5 Dec, check 39).
const hand = Caveat({ subsets: ["latin"], weight: ["500"], variable: "--font-hand", display: "swap" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={hand.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MOTION_EARLY_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: PET_EARLY_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: PHONE_EARLY_SCRIPT }} />
      </head>
      <body>
        <DateFavicon />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
