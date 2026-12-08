import { describe, expect, it } from "vitest";
import { docsComponents } from "../../../docs/registry";
import { STATS } from "./parts";

describe("hero showcase stat cards", () => {
  it("counts the documented components, rounded down to ten", () => {
    const floor = Math.floor(docsComponents.length / 10) * 10;
    expect(STATS[0]).toEqual({ value: `${floor}+`, label: "Components" });
  });
});
