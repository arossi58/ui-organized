import { describe, expect, it } from "vitest";

import { hierarchyOf } from "./hierarchy.js";

/** A budget: two departments with teams, and one with none. */
const BUDGET = [
  { team: "Engineering" },
  { team: "Platform", parent: "Engineering", spend: 40 },
  { team: "Product", parent: "Engineering", spend: 30 },
  { team: "Sales" },
  { team: "Field", parent: "Sales", spend: 25 },
  { team: "Inside", parent: "Sales", spend: 15 },
  { team: "Marketing", spend: 20 },
];

const names = (nodes: readonly { name: string }[]) => nodes.map((n) => n.name);

describe("hierarchyOf", () => {
  it("links flat rows into trees, depth first in the data's order", () => {
    const h = hierarchyOf(BUDGET, { index: "team", value: "spend" });
    expect(names(h.roots)).toEqual(["Engineering", "Sales", "Marketing"]);
    expect(names(h.nodes)).toEqual([
      "Engineering",
      "Platform",
      "Product",
      "Sales",
      "Field",
      "Inside",
      "Marketing",
    ]);
    const platform = h.byName.get("Platform")!;
    expect(platform.parent?.name).toBe("Engineering");
    expect(platform.depth).toBe(1);
    expect(platform.path).toEqual(["Engineering", "Platform"]);
    expect(platform.position).toBe(1);
    expect(h.height).toBe(2);
    expect(h.problems).toEqual([]);
  });

  it("sums a parent without a value from its children", () => {
    const h = hierarchyOf(BUDGET, { index: "team", value: "spend" });
    expect(h.byName.get("Engineering")!.value).toBe(70);
    expect(h.byName.get("Sales")!.value).toBe(40);
    expect(h.byName.get("Marketing")!.value).toBe(20);
    expect(h.total).toBe(130);
  });

  it("keeps a parent's own value when it holds more than its children", () => {
    const data = [
      { team: "Engineering", spend: 100 },
      { team: "Platform", parent: "Engineering", spend: 40 },
    ];
    expect(
      hierarchyOf(data, { index: "team", value: "spend" }).byName.get("Engineering")!.value,
    ).toBe(100);
    // Less than its children could fit in: the sum.
    const short = [{ ...data[0]!, spend: 10 }, data[1]!];
    expect(
      hierarchyOf(short, { index: "team", value: "spend" }).byName.get("Engineering")!.value,
    ).toBe(40);
  });

  it("counts a missing or negative leaf as 0, and each leaf as 1 with no value field", () => {
    const data = [
      { team: "All" },
      { team: "A", parent: "All", spend: null },
      { team: "B", parent: "All", spend: -5 },
      { team: "C", parent: "All", spend: "7" },
    ];
    const h = hierarchyOf(data, { index: "team", value: "spend" });
    expect(["A", "B", "C"].map((n) => h.byName.get(n)!.value)).toEqual([0, 0, 7]);
    expect(hierarchyOf(data, { index: "team" }).byName.get("All")!.value).toBe(3);
  });

  it("reads the parent from another field, and takes null or an empty name as a root", () => {
    const data = [
      { id: "a", up: null },
      { id: "b", up: "" },
      { id: "c", up: "a" },
    ];
    const h = hierarchyOf(data, { index: "id", parent: "up" });
    expect(names(h.roots)).toEqual(["a", "b"]);
    expect(h.byName.get("c")!.parent?.name).toBe("a");
  });

  it("leaves out unnamed rows, repeated names, unknown parents and cycles, and says why", () => {
    const data = [
      { id: "root" },
      { id: null, parent: "root" },
      { id: "x", parent: "root", v: 1 },
      { id: "x", parent: "root", v: 2 },
      { id: "lost", parent: "nowhere", v: 1 },
      { id: "under-lost", parent: "lost", v: 1 },
      { id: "p", parent: "q", v: 1 },
      { id: "q", parent: "p", v: 1 },
    ];
    const h = hierarchyOf(data, { index: "id", value: "v" });
    expect(names(h.nodes)).toEqual(["root", "x"]);
    expect(h.byName.get("x")!.value).toBe(1);
    expect(h.problems.map((p) => [p.position, p.kind, p.name, p.parent])).toEqual([
      [1, "unnamed", undefined, undefined],
      [3, "duplicate", "x", undefined],
      [4, "unknown-parent", "lost", "nowhere"],
      [5, "unknown-parent", "under-lost", "lost"],
      [6, "cycle", "p", undefined],
      [7, "cycle", "q", undefined],
    ]);
  });

  it("is empty for no rows", () => {
    const h = hierarchyOf([], { index: "id" });
    expect(h.nodes).toEqual([]);
    expect(h.height).toBe(0);
    expect(h.total).toBe(0);
  });
});
