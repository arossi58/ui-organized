import { describe, expect, it } from "vitest";
import {
  BLOCK_SECTION_INNER_CLASS,
  blockContainerStyles,
  blockFeatureGridStyles,
  blockFooterStyles,
  blockGridStyles,
  blockHeaderNavStyles,
  blockHeroStyles,
  blockCallToActionStyles,
  blockFaqStyles,
  blockLogoCloudStyles,
  logoCloudColumns,
  blockMetricsStyles,
  blockTestimonialsStyles,
  testimonialRating,
  testimonialsColumns,
  testimonialStars,
  blockComparisonStyles,
  comparisonValue,
  blockProseStyles,
  blockPricingStyles,
  blockSectionStyles,
  blockSplitStyles,
  blockToneAttributes,
  featureSpanClass,
  metricsColumns,
  pricingColumns,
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
    expect(blockSectionStyles({ tone: "none" })).toBe(
      "block-section block-section--none block-section--padding-md",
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

  it("defaults a feature grid to plain items aligned to the start", () => {
    expect(blockFeatureGridStyles()).toBe(
      "block-feature-grid block-feature-grid--plain block-feature-grid--align-start",
    );
  });

  it("clamps a bento span to the grid's columns and drops a one-cell span", () => {
    expect(featureSpanClass(undefined, 3)).toBeUndefined();
    expect(featureSpanClass({}, 3)).toBeUndefined();
    expect(featureSpanClass({ columns: 2 }, 3)).toBe("block-feature--span-2");
    expect(featureSpanClass({ columns: 4 }, 3)).toBe("block-feature--span-3");
    expect(featureSpanClass({ columns: 4 }, 2)).toBe("block-feature--span-2");
    expect(featureSpanClass({ columns: 2 }, 1)).toBeUndefined();
    expect(featureSpanClass({ rows: 2 }, 3)).toBe("block-feature--rows-2");
    expect(featureSpanClass({ columns: 2, rows: 2 }, 4)).toBe(
      "block-feature--span-2 block-feature--rows-2",
    );
  });

  it("defaults pricing to a centred heading", () => {
    expect(blockPricingStyles()).toBe("block-pricing block-pricing--align-center");
    expect(blockPricingStyles({ align: "start" })).toBe("block-pricing block-pricing--align-start");
  });

  it("gives pricing a column per tier, from one to four", () => {
    expect([0, 1, 2, 3, 4, 5, 2.5].map(pricingColumns)).toEqual([1, 1, 2, 3, 4, 4, 2]);
  });

  it("defaults metrics to plain numbers aligned to the start", () => {
    expect(blockMetricsStyles()).toBe(
      "block-metrics block-metrics--plain block-metrics--align-start",
    );
    expect(blockMetricsStyles({ variant: "cards", align: "center" })).toBe(
      "block-metrics block-metrics--cards block-metrics--align-center",
    );
  });

  it("defaults a call to action to plain and centred", () => {
    expect(blockCallToActionStyles()).toBe("block-cta block-cta--plain block-cta--align-center");
    expect(blockCallToActionStyles({ variant: "card", align: "start" })).toBe(
      "block-cta block-cta--card block-cta--align-start",
    );
  });

  it("defaults a LogoCloud to a centred grid", () => {
    expect(blockLogoCloudStyles()).toBe(
      "block-logo-cloud block-logo-cloud--grid block-logo-cloud--align-center",
    );
    expect(blockLogoCloudStyles({ variant: "marquee", align: "start" })).toBe(
      "block-logo-cloud block-logo-cloud--marquee block-logo-cloud--align-start",
    );
  });

  it("gives a logo grid a column per logo up to six, then the fewest gaps", () => {
    expect([1, 2, 3, 4, 5, 6].map(logoCloudColumns)).toEqual([2, 2, 3, 4, 5, 6]);
    // 7 → 4 + 3, 8 → 4 + 4, 9 → 5 + 4, 10 → 5 + 5, 11 → 6 + 5, 12 → 6 + 6.
    expect([7, 8, 9, 10, 11, 12].map(logoCloudColumns)).toEqual([4, 4, 5, 5, 6, 6]);
  });

  it("defaults testimonials to a centred grid", () => {
    expect(blockTestimonialsStyles()).toBe(
      "block-testimonials block-testimonials--grid block-testimonials--align-center",
    );
    expect(blockTestimonialsStyles({ variant: "marquee", align: "start" })).toBe(
      "block-testimonials block-testimonials--marquee block-testimonials--align-start",
    );
  });

  it("gives testimonials two columns for up to two quotes or for four, else three", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 9].map(testimonialsColumns)).toEqual([
      2, 2, 2, 3, 2, 3, 3, 3, 3,
    ]);
  });

  it("draws a rating as whole stars, held between none and the most", () => {
    expect(testimonialStars(4)).toEqual([true, true, true, true, false]);
    expect(testimonialStars(4.5, 5).filter(Boolean)).toHaveLength(5);
    expect(testimonialStars(4.4, 5).filter(Boolean)).toHaveLength(4);
    expect(testimonialStars(9, 3)).toEqual([true, true, true]);
    expect(testimonialStars(-1, 3)).toEqual([false, false, false]);
    expect(testimonialStars(Number.NaN)).toHaveLength(5);
    // The words agree with the stars.
    expect([4.5, 4.4, 9, -1].map((r) => testimonialRating(r, 5))).toEqual([5, 4, 5, 0]);
  });

  it("defaults a comparison table to a centred heading", () => {
    expect(blockComparisonStyles()).toBe("block-comparison block-comparison--align-center");
    expect(blockComparisonStyles({ align: "start" })).toBe(
      "block-comparison block-comparison--align-start",
    );
  });

  it("draws true as a check, false or nothing as a dash, and anything else as it is", () => {
    expect([true, false, null, undefined].map(comparisonValue)).toEqual([
      "included",
      "excluded",
      "excluded",
      "excluded",
    ]);
    expect(["10 GB", 0, "", { type: "span" }].map(comparisonValue)).toEqual([
      "content",
      "content",
      "content",
      "content",
    ]);
  });

  it("sets prose in body-medium unless asked for body-large", () => {
    expect(blockProseStyles()).toBe("block-prose block-prose--md");
    expect(blockProseStyles({ size: "lg" })).toBe("block-prose block-prose--lg");
  });

  it("defaults an FAQ to the stacked layout", () => {
    expect(blockFaqStyles()).toBe("block-faq block-faq--stacked");
    expect(blockFaqStyles({ layout: "split" })).toBe("block-faq block-faq--split");
  });

  it("gives metrics a column per number, from two to four", () => {
    expect([0, 1, 2, 3, 4, 5, 3.5, Number.NaN].map(metricsColumns)).toEqual([
      2, 2, 2, 3, 4, 4, 3, 2,
    ]);
  });

  it("defaults a footer to columns", () => {
    expect(blockFooterStyles()).toBe("block-footer block-footer--columns");
    expect(blockFooterStyles({ variant: "simple" })).toBe("block-footer block-footer--simple");
    expect(blockFooterStyles({ variant: "inline" })).toBe("block-footer block-footer--inline");
  });

  it("defaults a header nav to collapsing below md, not sticky", () => {
    expect(blockHeaderNavStyles()).toBe("block-header-nav block-header-nav--collapse-md");
    expect(blockHeaderNavStyles({ collapseBelow: "lg", sticky: true })).toBe(
      "block-header-nav block-header-nav--collapse-lg block-header-nav--sticky",
    );
  });

  it("names the inner column", () => {
    expect(BLOCK_SECTION_INNER_CLASS).toBe("block-section__inner");
  });

  it("sets the tokens' inverse attribute for inverse only", () => {
    expect(blockToneAttributes("inverse")).toEqual({ "data-tone": "inverse" });
    expect(blockToneAttributes("subtle")).toEqual({});
    expect(blockToneAttributes("default")).toEqual({});
    expect(blockToneAttributes("none")).toEqual({});
    expect(blockToneAttributes(undefined)).toEqual({});
  });
});
