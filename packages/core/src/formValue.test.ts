// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  VISUALLY_HIDDEN_CSS,
  dateFormValues,
  numberFormValue,
  passFocus,
  ratingFormValue,
  visuallyHiddenStyle,
} from "./formValue.js";

describe("numberFormValue", () => {
  it("sends the number as a number input would", () => {
    expect(numberFormValue(1299.5)).toBe("1299.5");
    expect(numberFormValue(0)).toBe("0");
    expect(numberFormValue(-3)).toBe("-3");
  });

  it("sends nothing for no number", () => {
    expect(numberFormValue(Number.NaN)).toBe("");
    expect(numberFormValue(null)).toBe("");
    expect(numberFormValue(undefined)).toBe("");
    expect(numberFormValue(Number.POSITIVE_INFINITY)).toBe("");
  });
});

describe("ratingFormValue", () => {
  it("sends the rating", () => {
    expect(ratingFormValue(4)).toBe("4");
    expect(ratingFormValue(2.5)).toBe("2.5");
  });

  it("sends nothing while unrated: Ark's -1 and Angular's 0", () => {
    expect(ratingFormValue(-1)).toBe("");
    expect(ratingFormValue(0)).toBe("");
    expect(ratingFormValue(null)).toBe("");
  });
});

describe("dateFormValues", () => {
  it("sends one entry for a single date, empty for none", () => {
    expect(dateFormValues(["2026-03-14"])).toEqual(["2026-03-14"]);
    expect(dateFormValues([])).toEqual([""]);
  });

  it("sends a range as start and end, like DateRangeInput", () => {
    expect(dateFormValues(["2026-03-14", "2026-03-20"], "range")).toEqual([
      "2026-03-14",
      "2026-03-20",
    ]);
    expect(dateFormValues(["2026-03-14"], "range")).toEqual(["2026-03-14", ""]);
    expect(dateFormValues([], "range")).toEqual(["", ""]);
  });

  it("sends one entry per date in multiple mode, and none while empty", () => {
    expect(dateFormValues(["2026-03-14", "2026-03-20"], "multiple")).toEqual([
      "2026-03-14",
      "2026-03-20",
    ]);
    expect(dateFormValues([], "multiple")).toEqual([]);
  });
});

describe("visually hidden", () => {
  it("writes the same style as an attribute and as an object", () => {
    const fromObject = Object.entries(visuallyHiddenStyle)
      .map(([key, value]) => `${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}:${value}`)
      .join(";");
    expect(VISUALLY_HIDDEN_CSS).toBe(fromObject);
  });
});

/**
 * jsdom's document, typed as narrowly as these tests use it: core compiles
 * without the DOM lib, so that nothing in it can reach for the DOM by accident.
 */
interface TestElement {
  id: string;
  focus(): void;
  closest(selector: string): { querySelector(selector: string): unknown } | null;
}
const document = (
  globalThis as unknown as {
    document: {
      body: { innerHTML: string };
      activeElement: { id: string } | null;
      getElementById(id: string): TestElement | null;
    };
  }
).document;

describe("passFocus", () => {
  it("focuses the part inside the control's own root", () => {
    document.body.innerHTML = `
      <div data-scope="tags-input" data-part="root">
        <input data-part="input" id="outer" />
        <div data-scope="tags-input" data-part="root">
          <input data-part="input" id="inner" />
          <input id="proxy" />
        </div>
      </div>`;
    passFocus(document.getElementById("proxy")!, "tags-input", '[data-part="input"]');
    expect(document.activeElement?.id).toBe("inner");
  });

  it("does nothing outside a root", () => {
    document.body.innerHTML = `<input id="proxy" /><input data-part="input" />`;
    const proxy = document.getElementById("proxy")!;
    proxy.focus();
    passFocus(proxy, "tags-input", '[data-part="input"]');
    expect(document.activeElement).toBe(proxy);
  });
});
