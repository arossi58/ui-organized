import { describe, expect, it, vi } from "vitest";
import { clipboardTriggerLabel, closeTriggerLabel } from "./aria.js";
import { nameFromContent, watchContentName, type ContentNode } from "./contentName.js";

/** Just enough of a DOM node: core compiles and tests without the DOM. */
const text = (value: string): ContentNode => ({ nodeType: 3, nodeValue: value, childNodes: [] });
const el = (attrs: Record<string, string>, ...children: ContentNode[]): ContentNode => ({
  nodeType: 1,
  nodeValue: null,
  childNodes: children,
  getAttribute: (name) => attrs[name] ?? null,
});

describe("nameFromContent", () => {
  it("reads the text, nested or not", () => {
    expect(nameFromContent(el({}, text("Got "), el({}, text("it"))))).toBe("Got it");
  });

  it("skips what is hidden from assistive technology", () => {
    expect(nameFromContent(el({}, el({ "aria-hidden": "true" }, text("×"))))).toBe("");
  });

  it("takes a labelled descendant's label in place of its content", () => {
    expect(nameFromContent(el({}, el({ role: "img", "aria-label": "Dismiss" })))).toContain(
      "Dismiss",
    );
  });

  it("is empty for an icon alone", () => {
    expect(nameFromContent(el({}, el({ "aria-hidden": "true" }, el({}))))).toBe("");
  });
});

describe("watchContentName", () => {
  it("reports now, again on every change, and stops on cleanup", () => {
    const children: ContentNode[] = [];
    const node: ContentNode = { nodeType: 1, nodeValue: null, childNodes: children };
    let changed: (() => void) | null = null;
    const disconnect = vi.fn();
    class FakeObserver {
      constructor(callback: () => void) {
        changed = callback;
      }
      observe() {}
      disconnect = disconnect;
    }
    const seen: string[] = [];
    const stop = watchContentName(node, (name) => seen.push(name), {
      MutationObserver: FakeObserver,
    });
    children.push(text("Done"));
    changed!();
    stop();
    expect(seen).toEqual(["", "Done"]);
    expect(disconnect).toHaveBeenCalledOnce();
  });
});

describe("closeTriggerLabel", () => {
  it("drops the label once the content names the control, and says 'Close' otherwise", () => {
    expect(closeTriggerLabel("Done")).toEqual({ "aria-label": null });
    expect(closeTriggerLabel("  ")).toEqual({ "aria-label": "Close" });
    // Not read yet: keep a name rather than risk an unnamed button.
    expect(closeTriggerLabel(null)).toEqual({ "aria-label": "Close" });
  });
});

describe("clipboardTriggerLabel", () => {
  it("is the visible label, idle and copied", () => {
    expect(clipboardTriggerLabel(false, "Copy URL", "Done")).toBe("Copy URL");
    expect(clipboardTriggerLabel(true, "Copy URL", "Done")).toBe("Done");
  });

  it("keeps Ark's wording for a trigger whose label is empty", () => {
    expect(clipboardTriggerLabel(false, "", "")).toBe("Copy to clipboard");
    expect(clipboardTriggerLabel(true, "", "")).toBe("Copied to clipboard");
  });
});
