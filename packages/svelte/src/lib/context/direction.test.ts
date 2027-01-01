import { describe, expect, it, afterEach } from "vitest";
import { cleanup, render } from "@testing-library/svelte";
import Fixture from "./Locale.fixture.svelte";
import { useLocale } from "./direction.js";

/**
 * `useLocale`, which the charts format in: the nearest Ark `LocaleProvider`'s
 * locale, en-US without one.
 */
afterEach(cleanup);

const localeIn = (provider?: "locale" | "direction") =>
  render(Fixture, { props: { provider } }).getByTestId("locale").textContent;

describe("useLocale", () => {
  it("is en-US with no provider", () => {
    expect(localeIn()).toBe("en-US");
  });

  it("is the nearest LocaleProvider's", () => {
    expect(localeIn("locale")).toBe("de-DE");
  });

  it("is what a DirectionProvider passes on, with no locale of its own", () => {
    expect(localeIn("direction")).toBe("en-Arab-US");
  });

  it("is en-US outside a component", () => {
    expect(useLocale()()).toBe("en-US");
  });
});
