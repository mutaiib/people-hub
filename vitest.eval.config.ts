import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// The evals' runner only (specs/005-assistant/contracts/evals.md). `npm run eval` uses this file.
// It asks the real AI and costs money. `npm test` uses vitest.config.mts, which never runs it.
export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^server-only$/,
        replacement: fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
      },
      { find: /^@\//, replacement: fileURLToPath(new URL("./", import.meta.url)) },
    ],
  },
  test: {
    include: ["evals/assistant/run.eval.ts"],
    testTimeout: 30 * 60 * 1000,
  },
});
