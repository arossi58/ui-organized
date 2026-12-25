import { describe, expect, it } from "vitest";
import { pinInputBackspace } from "./PinInput.styles.js";

describe("pinInputBackspace", () => {
  it("blanks a cell with a character and stays on it", () => {
    expect(pinInputBackspace(["4", "1", "8", "0", "2", "3"], 5)).toEqual({ clear: 5, focus: 5 });
    expect(pinInputBackspace(["1", "2", "3", "4"], 1)).toEqual({ clear: 1, focus: 1 });
  });

  it("from an empty cell moves back and blanks that one", () => {
    expect(pinInputBackspace(["4", "1", "8", "0", "", ""], 4)).toEqual({ clear: 3, focus: 3 });
    expect(pinInputBackspace(["1", "", "3", "4"], 1)).toEqual({ clear: 0, focus: 0 });
  });

  it("does nothing in an empty first cell", () => {
    expect(pinInputBackspace(["", "", ""], 0)).toBeNull();
  });

  it("treats a missing cell as empty and ignores an index outside the cells", () => {
    expect(pinInputBackspace(["1"], 0)).toEqual({ clear: 0, focus: 0 });
    expect(pinInputBackspace(["1", "2"], 2)).toBeNull();
    expect(pinInputBackspace(["1", "2"], -1)).toBeNull();
    expect(pinInputBackspace(["1", "2"], Number.NaN)).toBeNull();
  });
});
