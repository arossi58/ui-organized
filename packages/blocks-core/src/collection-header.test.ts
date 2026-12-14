import { describe, expect, it } from "vitest";
import { blockCollectionHeaderStyles } from "./collection-header.js";

describe("blockCollectionHeaderStyles", () => {
  it("starts at the edge unless told to centre", () => {
    expect(blockCollectionHeaderStyles()).toBe(
      "block-collection-header block-collection-header--align-start",
    );
    expect(blockCollectionHeaderStyles({ align: "center" })).toBe(
      "block-collection-header block-collection-header--align-center",
    );
  });
});
