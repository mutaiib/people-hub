import { describe, expect, it } from "vitest";
import { missingFields, summarize } from "@/components/ui/form";
import { UI_TEXT } from "@/components/ui/text";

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

// Story 11 check 15: the problems sit in one line under the buttons, so nothing above them moves.
describe("summarize", () => {
  it("lists each field once, by its name, and keeps the messages that belong to no field", () => {
    expect(
      summarize([
        { message: "Choose a manager", fieldId: "managerId", label: "Manager" },
        { message: "Choose a role", fieldId: "role", label: "Role" },
        { message: "Choose a manager", fieldId: "managerId", label: "Manager" },
        "This person has already left.",
      ]),
    ).toEqual({
      fields: [
        { fieldId: "managerId", label: "Manager" },
        { fieldId: "role", label: "Role" },
      ],
      others: ["This person has already left."],
    });
  });

  it("names a field by its message when it has no label", () => {
    expect(summarize([{ message: "Enter a name", fieldId: "name" }]).fields).toEqual([{ fieldId: "name", label: "Enter a name" }]);
  });

  it("has nothing to show when there are no problems", () => {
    expect(summarize([])).toEqual({ fields: [], others: [] });
  });
});

describe("the line under the buttons", () => {
  it("counts the fields that need attention", () => {
    expect(UI_TEXT.fieldsNeedAttention(1)).toBe("1 field needs attention:");
    expect(UI_TEXT.fieldsNeedAttention(3)).toBe("3 fields need attention:");
  });
});
