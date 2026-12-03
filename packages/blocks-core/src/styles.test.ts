import { describe, expect, it } from "vitest";
import {
  BLOCK_SECTION_INNER_CLASS,
  blockContainerStyles,
  blockGridStyles,
  blockHeroStyles,
  blockSectionStyles,
  blockSplitStyles,
  blockToneAttributes,
} from "./styles.js";

describe("block class contract", () => {
  it("defaults a section to the default tone and md padding", () => {
    expect(blockSectionStyles()).toBe(
      "block-section block-section--default block-section--padding-md",
    );
  });

  it("names every tone and padding", () => {
    expect(blockSectionStyles({ tone: "inverse", padding: "lg" })).toBe(
      "block-section block-section--inverse block-section--padding-lg",
    );
    expect(blockSectionStyles({ tone: "subtle", padding: "none" })).toContain(
      "block-section--subtle",
    );
  });

  it("defaults a container to lg", () => {
    expect(blockContainerStyles()).toBe("block-container block-container--lg");
    expect(blockContainerStyles({ width: "full" })).toBe("block-container block-container--full");
  });

  it("defaults a grid to three columns and the md gap", () => {
    expect(blockGridStyles()).toBe("block-grid block-grid--cols-3 block-grid--gap-md");
    expect(blockGridStyles({ columns: 2, gap: "lg" })).toBe(
      "block-grid block-grid--cols-2 block-grid--gap-lg",
    );
  });

  it("defaults a split to the media at the end, centred", () => {
    expect(blockSplitStyles()).toBe("block-split block-split--media-end block-split--align-center");
    expect(blockSplitStyles({ mediaPosition: "top", align: "start" })).toBe(
      "block-split block-split--media-top block-split--align-start",
    );
  });

  it("defaults a hero to centred", () => {
    expect(blockHeroStyles()).toBe("block-hero block-hero--center");
    expect(blockHeroStyles({ align: "start" })).toBe("block-hero block-hero--start");
  });

  it("names the inner column", () => {
    expect(BLOCK_SECTION_INNER_CLASS).toBe("block-section__inner");
  });

  it("sets the tokens' inverse attribute for inverse only", () => {
    expect(blockToneAttributes("inverse")).toEqual({ "data-tone": "inverse" });
    expect(blockToneAttributes("subtle")).toEqual({});
    expect(blockToneAttributes("default")).toEqual({});
    expect(blockToneAttributes(undefined)).toEqual({});
  });
});
