"use client";

import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { VStack } from "@astryxdesign/core/VStack";
import "./globals.css";
import { Providers } from "./providers";

// Replaces the root layout when it shows, so it brings its own document, styles and theme.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <title>PeopleHub</title>
        <Providers>
          <VStack as="main" padding={6}>
            <EmptyState
              title="Something went wrong"
              headingLevel={1}
              actions={<Button label="Try again" variant="primary" onClick={() => retry()} />}
            />
          </VStack>
        </Providers>
      </body>
    </html>
  );
}
