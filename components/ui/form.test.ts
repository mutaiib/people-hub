import { describe, expect, it } from "vitest";
import { missingFields } from "@/components/ui/form";

describe("missingFields", () => {
  const required = { name: "Enter a name", managerId: "Choose a manager" };

  it("names each empty required field with its message", () => {
    const values = new FormData();
    values.set("name", "   ");
    expect(missingFields(values, required)).toEqual({ name: "Enter a name", managerId: "Choose a manager" });
  });

  it("returns nothing when every required field has a value", () => {
    const values = new FormData();
    values.set("name", "Isha");
    values.set("managerId", "p1");
    expect(missingFields(values, required)).toEqual({});
  });
});
