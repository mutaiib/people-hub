import { describe, expect, it } from "vitest";
import { cubics, ellipse, furPath } from "@/components/shell/pet-fur";

describe("fur outlines", () => {
  it("draws a plain closed curve with no tufts", () => {
    const path = furPath(ellipse(50, 50, 10, 10), []);
    expect(path.startsWith("M60 50")).toBe(true);
    expect(path.endsWith("Z")).toBe(true);
    expect(path).not.toContain("Q");
  });
  it("adds two curves per tuft, reaching out about the depth asked", () => {
    const path = furPath(ellipse(0, 0, 10, 10), [{ from: 0.2, to: 0.3, count: 3, depth: 2 }]);
    expect(path.match(/Q/g)).toHaveLength(6);
    const numbers = (path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    const farthest = Math.max(...numbers.map(Math.abs));
    expect(farthest).toBeGreaterThan(10.5);
    expect(farthest).toBeLessThan(12.5);
  });
  it("follows a run of cubic curves end to end", () => {
    const square = cubics([0, 0], [
      [0, 0, 10, 0, 10, 0],
      [10, 0, 10, 10, 10, 10],
      [10, 10, 0, 10, 0, 10],
      [0, 10, 0, 0, 0, 0],
    ]);
    expect(square(0)).toEqual([0, 0]);
    expect(square(0.25)).toEqual([10, 0]);
    expect(square(0.5)).toEqual([10, 10]);
  });
  it("is the same every time, so the server and the browser agree", () => {
    const tufts = [{ from: 0.4, to: 0.55, count: 3, depth: 3 }];
    expect(furPath(ellipse(50, 49, 36, 31), tufts)).toBe(furPath(ellipse(50, 49, 36, 31), tufts));
  });
});
