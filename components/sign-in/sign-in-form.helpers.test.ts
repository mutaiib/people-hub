import { describe, expect, it } from "vitest";
import { initialsOf, tintOf } from "@/components/sign-in/sign-in-form.helpers";
import { TRY_AS } from "@/components/sign-in/text";

describe("sign-in chooser helpers", () => {
  it("makes initials from the first and last name", () => {
    expect(initialsOf("Priya Nair")).toBe("PN");
    expect(initialsOf("Cher")).toBe("C");
  });
  it("gives the same colour for the same name", () => {
    expect(tintOf("Priya Nair")).toBe(tintOf("Priya Nair"));
  });
  it("keeps every persona line to 12 words or fewer", () => {
    for (const line of Object.values(TRY_AS)) expect(line.split(/\s+/).length).toBeLessThanOrEqual(12);
  });
});
