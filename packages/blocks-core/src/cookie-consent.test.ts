import { describe, expect, it } from "vitest";
import {
  blockCookieConsentStyles,
  consentAll,
  consentDefaults,
  consentEquals,
  consentToggle,
  hasOptionalConsent,
} from "./cookie-consent.js";
import type { BlockConsentCategoryData } from "./forms.js";

const categories: BlockConsentCategoryData[] = [
  { id: "necessary", label: "Necessary", required: true },
  { id: "analytics", label: "Analytics" },
  { id: "marketing", label: "Marketing", description: "Ads that follow what you read." },
];

describe("blockCookieConsentStyles", () => {
  it("defaults to the banner", () => {
    expect(blockCookieConsentStyles()).toBe("block-cookie-consent block-cookie-consent--banner");
  });

  it("names the dialog", () => {
    expect(blockCookieConsentStyles({ variant: "dialog" })).toBe(
      "block-cookie-consent block-cookie-consent--dialog",
    );
  });
});

describe("consentDefaults", () => {
  it("starts with the required categories on and the rest off", () => {
    expect(consentDefaults(categories)).toEqual({
      necessary: true,
      analytics: false,
      marketing: false,
    });
    expect(consentDefaults(categories, null)).toEqual(consentDefaults(categories));
  });

  it("keeps the choices given, fills in the ones left out, and drops unknown ids", () => {
    expect(consentDefaults(categories, { analytics: true, legacy: true })).toEqual({
      necessary: true,
      analytics: true,
      marketing: false,
    });
  });

  it("never lets a required category be refused", () => {
    expect(consentDefaults(categories, { necessary: false }).necessary).toBe(true);
  });

  it("returns a new record, and nothing for no categories", () => {
    const given = { necessary: true, analytics: true, marketing: true };
    expect(consentDefaults(categories, given)).not.toBe(given);
    expect(consentDefaults([])).toEqual({});
  });
});

describe("consentAll", () => {
  it("allows every category", () => {
    expect(consentAll(categories, true)).toEqual({
      necessary: true,
      analytics: true,
      marketing: true,
    });
  });

  it("refuses every optional category, and keeps the required ones", () => {
    expect(consentAll(categories, false)).toEqual({
      necessary: true,
      analytics: false,
      marketing: false,
    });
  });
});

describe("consentToggle", () => {
  it("sets one category, leaving the record it was given alone", () => {
    const before = consentDefaults(categories);
    const after = consentToggle(categories, before, "analytics", true);
    expect(after).toEqual({ necessary: true, analytics: true, marketing: false });
    expect(before.analytics).toBe(false);
    expect(consentToggle(categories, after, "analytics", false)).toEqual(before);
  });

  it("ignores a required category and an id no category has", () => {
    const before = consentDefaults(categories, { marketing: true });
    expect(consentToggle(categories, before, "necessary", false)).toEqual(before);
    expect(consentToggle(categories, before, "legacy", true)).toEqual(before);
  });

  it("fills in every category from a partial record, or none", () => {
    expect(consentToggle(categories, undefined, "marketing", true)).toEqual({
      necessary: true,
      analytics: false,
      marketing: true,
    });
  });
});

describe("hasOptionalConsent", () => {
  it("is true once one category can be refused", () => {
    expect(hasOptionalConsent(categories)).toBe(true);
    expect(hasOptionalConsent([categories[0]!])).toBe(false);
    expect(hasOptionalConsent([])).toBe(false);
  });
});

describe("consentEquals", () => {
  it("compares each category's choice, however the records were written", () => {
    expect(
      consentEquals(categories, { analytics: true }, { necessary: true, analytics: true }),
    ).toBe(true);
    expect(consentEquals(categories, { analytics: true }, { marketing: true })).toBe(false);
    expect(consentEquals(categories, undefined, { necessary: false })).toBe(true);
  });
});
