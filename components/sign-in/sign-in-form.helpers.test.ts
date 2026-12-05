import { describe, expect, it } from "vitest";
import { TRY_AS } from "@/components/sign-in/text";

describe("sign-in chooser helpers", () => {
  it("keeps every persona line to 12 words or fewer", () => {
    for (const line of Object.values(TRY_AS)) expect(line.split(/\s+/).length).toBeLessThanOrEqual(12);
  });
});
