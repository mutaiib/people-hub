import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "@/lib/domain/csv";

describe("csvCell", () => {
  it("leaves plain text alone", () => {
    expect(csvCell("Priya Nair")).toBe("Priya Nair");
  });
  it("quotes commas, quotes and new lines, doubling quotes", () => {
    expect(csvCell("Nair, Priya")).toBe('"Nair, Priya"');
    expect(csvCell('The "boss"')).toBe('"The ""boss"""');
    expect(csvCell("a\nb")).toBe('"a\nb"');
  });
  it.each(["=1+1", "+1", "-1", "@SUM(A1)", "\tx"])("stops %j running as a formula", (value) => {
    expect(csvCell(value).startsWith("'")).toBe(true);
  });
  it("joins rows with CRLF", () => {
    expect(toCsv([["a", "b,c"], ["d", "e"]])).toBe('a,"b,c"\r\nd,e\r\n');
  });
});
