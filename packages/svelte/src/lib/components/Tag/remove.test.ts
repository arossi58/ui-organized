import { afterEach, describe, it, expect, vi } from "vitest";
import { cleanup, render } from "@testing-library/svelte";
import Tag from "./Tag.svelte";
import Chip from "../Chip/Chip.svelte";

/**
 * What makes a Tag or a Chip removable. `onRemove` is React's spelling and
 * every other Svelte callback's casing; `onremove` was these two components'
 * own, and still works (#210).
 */
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

type Remove = (event: MouseEvent) => void;
type RemoveProps = { onRemove?: Remove; onremove?: Remove };

// A Tag's text is its children, a Chip's its `label`; neither matters here.
const mounts = {
  Tag: (props: RemoveProps) => render(Tag, { props: { removeLabel: "Remove Design", ...props } }),
  Chip: (props: RemoveProps) =>
    render(Chip, { props: { label: "Design", removeLabel: "Remove Design", ...props } }),
};

describe.each([
  ["Tag", ".tag__remove"],
  ["Chip", ".chip__remove"],
] as const)("%s remove", (name, selector) => {
  // No icon set is registered here, so the close glyph warns.
  const mount = (props: RemoveProps) => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    return mounts[name](props).container;
  };

  it("shows the button for `onRemove`, and calls it with the click", () => {
    const onRemove = vi.fn();
    const button = mount({ onRemove }).querySelector<HTMLButtonElement>(selector)!;
    expect(button).not.toBeNull();
    expect(button.getAttribute("aria-label")).toBe("Remove Design");
    button.click();
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onRemove.mock.calls[0]![0]).toBeInstanceOf(MouseEvent);
  });

  it("still takes `onremove`", () => {
    const onremove = vi.fn();
    mount({ onremove }).querySelector<HTMLButtonElement>(selector)!.click();
    expect(onremove).toHaveBeenCalledTimes(1);
  });

  it("calls only `onRemove` when given both", () => {
    const onRemove = vi.fn();
    const onremove = vi.fn();
    mount({ onRemove, onremove }).querySelector<HTMLButtonElement>(selector)!.click();
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onremove).not.toHaveBeenCalled();
  });

  it("shows none without either, and puts neither on the element", () => {
    const container = mount({});
    expect(container.querySelector(selector)).toBeNull();
    expect(container.innerHTML).not.toMatch(/onremove/i);
  });
});
