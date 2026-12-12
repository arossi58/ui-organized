import { describe, expect, it, vi } from "vitest";
import { SIDE_BY_SIDE_THINNING, stackedLabelThinning } from "./category-labels.js";

// A label 7px a character, so a test can say which names wrap.
vi.mock("@unovis/ts/utils/text-measure", () => ({
  measureTextWidth: (text: string) => text.length * 7,
}));

const SHOWN = { tickTextHideOverlapping: false, tickTextAdaptiveSets: false };
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

describe("stackedLabelThinning", () => {
  it("shows every row's name while a line of text fits its row", () => {
    // 14px text is 17.5px a line, and 2px between rows: 19.5px.
    expect(stackedLabelThinning(DAYS, 30, 14, 196, "")).toEqual(SHOWN);
    expect(stackedLabelThinning(DAYS, 19.5, 14, 196, "")).toEqual(SHOWN);
  });

  it("thins rows too short for their names, to an even set", () => {
    expect(stackedLabelThinning(DAYS, 19, 14, 196, "")).toEqual(SIDE_BY_SIDE_THINNING);
  });

  it("counts a name that wraps by its lines", () => {
    // 15 characters at 7px is 105px: two lines at a 60px wrap, 35px with the gap.
    const tasks = ["Discovery", "Launch campaign"];
    expect(stackedLabelThinning(tasks, 30, 14, 60, "")).toEqual(SIDE_BY_SIDE_THINNING);
    expect(stackedLabelThinning(tasks, 37, 14, 60, "")).toEqual(SHOWN);
    expect(stackedLabelThinning(tasks, 30, 14, 120, "")).toEqual(SHOWN);
  });

  it("takes no names as one line", () => {
    expect(stackedLabelThinning([], 20, 14, 196, "")).toEqual(SHOWN);
  });
});
