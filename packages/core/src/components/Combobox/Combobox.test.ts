import { describe, expect, it } from "vitest";
import { comboboxTextOnLeave } from "./Combobox.styles.js";

const FRUIT = [
  { value: "a", label: "Apple" },
  { value: "b", label: "Banana" },
];

describe("comboboxTextOnLeave", () => {
  it("puts back the chosen option's label over text that isn't one", () => {
    expect(comboboxTextOnLeave({ text: "nowhere", values: ["a"], options: FRUIT })).toBe("Apple");
  });

  it("empties the box when nothing is chosen", () => {
    expect(comboboxTextOnLeave({ text: "nowhere", values: [], options: FRUIT })).toBe("");
  });

  it("leaves the box alone when it already holds the right text", () => {
    expect(comboboxTextOnLeave({ text: "Banana", values: ["b"], options: FRUIT })).toBeNull();
    expect(comboboxTextOnLeave({ text: "", values: [], options: FRUIT })).toBeNull();
  });

  it("empties the query of a multiple one, whatever is chosen", () => {
    expect(
      comboboxTextOnLeave({ text: "ban", values: ["a"], options: FRUIT, multiple: true }),
    ).toBe("");
    expect(
      comboboxTextOnLeave({ text: "", values: ["a"], options: FRUIT, multiple: true }),
    ).toBeNull();
  });

  it("empties the box for a value with no option", () => {
    expect(comboboxTextOnLeave({ text: "x", values: ["zz"], options: FRUIT })).toBe("");
  });

  it("falls back to the label the library holds when the options no longer have it", () => {
    // Options fetched per query: the chosen Apple is not among the latest results.
    const results = [{ value: "b", label: "Banana" }];
    expect(
      comboboxTextOnLeave({ text: "ban", values: ["a"], options: results, chosenLabel: "Apple" }),
    ).toBe("Apple");
    // An option that is there wins over a stale label.
    expect(
      comboboxTextOnLeave({ text: "x", values: ["b"], options: results, chosenLabel: "Old" }),
    ).toBe("Banana");
  });
});
