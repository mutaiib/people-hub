import { describe, expect, it } from "vitest";
import { buildOrgTree } from "@/lib/domain/org-tree";

const p = (id: string, fullName: string, managerId: string | null) => ({ id, fullName, managerId });

describe("buildOrgTree", () => {
  it("makes roots of people with no manager or a manager not in the list", () => {
    const tree = buildOrgTree([p("1", "Zed", null), p("2", "Amy", "gone"), p("3", "Bo", "1")]);
    expect(tree.map((n) => n.person.id)).toEqual(["2", "1"]);
  });

  it("sorts children by name and counts everyone under each node", () => {
    const tree = buildOrgTree([p("1", "Boss", null), p("2", "Zoe", "1"), p("3", "Al", "1"), p("4", "Kim", "3"), p("5", "Lee", "4")]);
    expect(tree[0].children.map((n) => n.person.fullName)).toEqual(["Al", "Zoe"]);
    expect(tree[0].teamCount).toBe(4);
    expect(tree[0].children[0].teamCount).toBe(2);
    expect(tree[0].children[1].teamCount).toBe(0);
  });

  it("does not hang on a loop", () => {
    const tree = buildOrgTree([p("1", "A", "2"), p("2", "B", "1"), p("3", "C", "3"), p("4", "D", null), p("5", "E", "4")]);
    expect(tree.map((n) => n.person.id)).toEqual(["3", "4"]);
    expect(tree[1].teamCount).toBe(1);
  });

  it("gives an empty list for no rows", () => {
    expect(buildOrgTree([])).toEqual([]);
  });
});
