import { describe, expect, it } from "vitest";
import { blockEntryStyles, entryKey } from "./entry.js";
import * as core from "./index.js";

describe("blockEntryStyles", () => {
  it("defaults to a stacked card that is no link", () => {
    expect(blockEntryStyles()).toBe("block-entry block-entry--stacked");
    expect(blockEntryStyles({ layout: "row", linked: true })).toBe(
      "block-entry block-entry--row block-entry--linked",
    );
    expect(blockEntryStyles({ layout: "feature" })).toBe("block-entry block-entry--feature");
  });

  it("keys an entry by its id, its href, its title, then its place", () => {
    expect(entryKey({ id: "a", href: "/a", title: "A" })).toBe("a");
    expect(entryKey({ href: "/a", title: "A" })).toBe("/a");
    expect(entryKey({ title: "A" })).toBe("A");
    // A title that is markup, in React, is no key.
    expect(entryKey({ title: { type: "b" } }, 4)).toBe("4");
    expect(entryKey({})).toBe("0");
  });

  it("is exported from the package", () => {
    expect(core.blockEntryStyles).toBe(blockEntryStyles);
    expect(core.entryKey).toBe(entryKey);
  });
});
