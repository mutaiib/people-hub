import { describe, expect, it } from "vitest";
import { initialsOf, tintOf } from "@/components/ui/person-colour";

describe("person colour helpers", () => {
  it("makes initials from the first and last name", () => {
    expect(initialsOf("Priya Nair")).toBe("PN");
    expect(initialsOf("Cher")).toBe("C");
  });
  it("gives the same colour for the same name", () => {
    expect(tintOf("Priya Nair")).toBe(tintOf("Priya Nair"));
  });
});
