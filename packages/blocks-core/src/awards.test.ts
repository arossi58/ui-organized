import { describe, expect, it } from "vitest";
import { awardKey, awardsColumns, blockAwardsStyles } from "./awards.js";
import { logoCloudColumns } from "./styles.js";

describe("Awards", () => {
  it("defaults to a centred grid", () => {
    expect(blockAwardsStyles()).toBe("block-awards block-awards--grid block-awards--align-center");
    expect(blockAwardsStyles({ variant: "list", align: "start" })).toBe(
      "block-awards block-awards--list block-awards--align-start",
    );
  });

  it("lays awards out in a LogoCloud's columns: one each up to six, then the fewest gaps", () => {
    const counts = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
    expect(counts.map(awardsColumns)).toEqual(counts.map(logoCloudColumns));
    expect([2, 3, 4, 5, 6].map(awardsColumns)).toEqual([2, 3, 4, 5, 6]);
    expect([7, 8, 9, 10].map(awardsColumns)).toEqual([4, 4, 5, 5]);
  });

  it("keys an award by its id, or its title", () => {
    expect(awardKey({ title: "Best developer tool" })).toBe("Best developer tool");
    expect(awardKey({ id: "dev-tool-2025", title: "Best developer tool" })).toBe("dev-tool-2025");
  });
});
