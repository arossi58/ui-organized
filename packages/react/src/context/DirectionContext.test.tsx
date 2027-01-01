/**
 * `useLocale`, which the charts format in: the nearest Ark `LocaleProvider`'s
 * locale, en-US without one.
 */
import { LocaleProvider } from "@ark-ui/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DirectionProvider, useLocale } from "./DirectionContext.js";

function Locale() {
  return <>{useLocale()}</>;
}

describe("useLocale", () => {
  it("is en-US with no provider", () => {
    expect(renderToString(<Locale />)).toBe("en-US");
  });

  it("is the nearest LocaleProvider's", () => {
    expect(
      renderToString(
        <LocaleProvider locale="de-DE">
          <Locale />
        </LocaleProvider>,
      ),
    ).toBe("de-DE");
  });

  it("is what a DirectionProvider passes on, with no locale of its own", () => {
    expect(
      renderToString(
        <DirectionProvider dir="rtl">
          <Locale />
        </DirectionProvider>,
      ),
    ).toBe("en-Arab-US");
  });
});
