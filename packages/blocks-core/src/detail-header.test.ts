import { describe, expect, it } from "vitest";
import {
  DETAIL_HEADER_COVER_THEME,
  blockDetailHeaderStyles,
  detailHeaderCrumbKey,
  detailHeaderCrumbKind,
  detailHeaderIsCover,
} from "./detail-header.js";

describe("blockDetailHeaderStyles", () => {
  it("is stacked, at the start, with no media, by default", () => {
    expect(blockDetailHeaderStyles()).toBe(
      "block-detail-header block-detail-header--stacked block-detail-header--align-start block-detail-header--media-end",
    );
  });

  it("names the layout, the alignment, the media's side and its presence", () => {
    expect(
      blockDetailHeaderStyles({
        layout: "split",
        align: "center",
        mediaPosition: "start",
        media: true,
      }),
    ).toBe(
      "block-detail-header block-detail-header--split block-detail-header--align-center block-detail-header--media-start block-detail-header--has-media",
    );
    expect(blockDetailHeaderStyles({ layout: "cover", media: true })).toContain(
      "block-detail-header--cover",
    );
  });
});

describe("detailHeaderIsCover", () => {
  it("is a cover only with media to lay the text over", () => {
    expect(detailHeaderIsCover("cover", true)).toBe(true);
    expect(detailHeaderIsCover("cover", false)).toBe(false);
    expect(detailHeaderIsCover("stacked", true)).toBe(false);
    expect(detailHeaderIsCover("split", true)).toBe(false);
    expect(detailHeaderIsCover(undefined, true)).toBe(false);
  });

  it("puts a cover's text in the dark mode", () => {
    expect(DETAIL_HEADER_COVER_THEME).toBe("dark");
  });
});

describe("detailHeaderCrumbKind", () => {
  it("draws the last crumb as the current page, linked or not", () => {
    expect(detailHeaderCrumbKind(2, 3, true)).toBe("current");
    expect(detailHeaderCrumbKind(2, 3, false)).toBe("current");
    expect(detailHeaderCrumbKind(0, 1, true)).toBe("current");
  });

  it("draws an earlier crumb as a link when it has somewhere to go, else as text", () => {
    expect(detailHeaderCrumbKind(0, 3, true)).toBe("link");
    expect(detailHeaderCrumbKind(1, 3, false)).toBe("text");
  });
});

describe("detailHeaderCrumbKey", () => {
  it("is the crumb's id, else its position", () => {
    expect(detailHeaderCrumbKey({ id: "blog" }, 1)).toBe("blog");
    expect(detailHeaderCrumbKey({}, 1)).toBe("1");
  });
});
