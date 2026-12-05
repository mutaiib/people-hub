import { describe, expect, it } from "vitest";
import { formProblems } from "@/components/people/employee-form";
import { FIELD_TEXT, messageText } from "@/components/people/text";

// Story 11 check 15: Add and Edit employee show their problems under the buttons, each field named.
describe("formProblems", () => {
  it("names each field the server refused, then the form's own message", () => {
    const problems = formProblems({
      values: {},
      fieldErrors: { managerId: "manager_required", role: "role_required" },
      formError: "already_exited",
    });
    expect(problems).toEqual([
      { message: messageText("manager_required"), fieldId: "managerId", label: FIELD_TEXT.manager },
      { message: messageText("role_required"), fieldId: "role", label: FIELD_TEXT.role },
      messageText("already_exited"),
    ]);
  });

  it("shows the browser's own check instead of the server's answer when it found a gap", () => {
    const problems = formProblems(
      { values: {}, fieldErrors: { role: "role_required" }, formError: "already_exited" },
      { departmentId: "Choose a department" },
    );
    expect(problems).toEqual([{ message: "Choose a department", fieldId: "departmentId", label: FIELD_TEXT.department }]);
  });
});
