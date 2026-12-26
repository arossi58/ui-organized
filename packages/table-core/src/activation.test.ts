import { describe, expect, it } from "vitest";
import { isRowActivationClick, ROW_CONTROL_SELECTOR } from "./activation.js";

/**
 * Decided on a tree of stand-ins: this package has no DOM, and the decision is
 * about containment, not about what the selector matches. Each adapter's tests
 * click real checkboxes and buttons through it in jsdom.
 */
interface Fake {
  nodeType: number;
  parent: Fake | null;
  control: boolean;
  contains(other: Fake): boolean;
  closest(selector: string): Fake | null;
}

function node(parent: Fake | null, control = false): Fake {
  const self: Fake = {
    nodeType: 1,
    parent,
    control,
    contains(other) {
      for (let at: Fake | null = other; at; at = at.parent) if (at === self) return true;
      return false;
    },
    closest(selector) {
      expect(selector).toBe(ROW_CONTROL_SELECTOR);
      for (let at: Fake | null = self; at; at = at.parent) if (at.control) return at;
      return null;
    },
  };
  return self;
}

const click = (target: Fake | null, row: Fake) =>
  isRowActivationClick({
    target: target as unknown as EventTarget,
    currentTarget: row as unknown as EventTarget,
  });

describe("isRowActivationClick", () => {
  it("opens the row for a click on its text", () => {
    const row = node(null);
    const cell = node(row);
    const text = node(cell);
    expect(click(text, row)).toBe(true);
    expect(click(cell, row)).toBe(true);
  });

  it("leaves a click on a control in the row to the control", () => {
    const row = node(null);
    const cell = node(row);
    const checkbox = node(cell, true);
    const button = node(cell, true);
    const icon = node(button);
    expect(click(checkbox, row)).toBe(false);
    expect(click(button, row)).toBe(false);
    // Inside the control counts as the control: the icon in the actions button.
    expect(click(icon, row)).toBe(false);
  });

  it("ignores a control around the row", () => {
    const wrapper = node(null, true);
    const row = node(wrapper);
    const text = node(node(row));
    expect(click(text, row)).toBe(true);
  });

  it("ignores a click from outside the row, as React's portals deliver", () => {
    const row = node(null);
    const menuItem = node(node(null));
    expect(click(menuItem, row)).toBe(false);
  });

  it("ignores a target that is not an element", () => {
    const row = node(null);
    expect(click(null, row)).toBe(false);
    const text = { ...node(row), nodeType: 3 };
    expect(click(text, row)).toBe(false);
  });
});
