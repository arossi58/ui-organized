// @vitest-environment jsdom
/**
 * The locale the charts write in (#396): the `locale` prop, else the nearest
 * LocaleProvider's through `useLocale`, else en-US. Never the environment's,
 * which differs between a server and its readers: a page rendered on an
 * English server and opened in a German browser failed to hydrate (React
 * error #418).
 *
 * The environment's locale is stubbed: an Intl formatter given no locale
 * writes in `environment`, as the engine would fill in its own. Every locale
 * a formatter is asked for is kept in `asked`.
 *
 * `useLocale` reading an Ark LocaleProvider is @ui-organized/react's to test.
 * Here a DirectionProvider stands in for one, end to end, since it passes a
 * locale of its own on (`en-Arab-US`); and `useLocale` is stubbed to say
 * `de-DE` where German text is checked.
 */
import * as React from "react";
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { installChartTestDom } from "@ui-organized/charts-core/testing";
import { DirectionProvider } from "@ui-organized/react";
import { LineChart, Sparkline } from "./index.js";

const provided = vi.hoisted(() => ({ locale: undefined as string | undefined }));
vi.mock("@ui-organized/react", async (actual) => {
  const react = await actual<typeof import("@ui-organized/react")>();
  return {
    ...react,
    useLocale: () => {
      const locale = react.useLocale();
      return provided.locale ?? locale;
    },
  };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let environment = "en-US";
let asked: unknown[] = [];
const real = { NumberFormat: Intl.NumberFormat, DateTimeFormat: Intl.DateTimeFormat };
const inEnvironment = <T extends object>(target: T): T =>
  new Proxy(target, {
    construct(t, args, newTarget) {
      asked.push(args[0]);
      return Reflect.construct(t as never, [args[0] ?? environment, ...args.slice(1)], newTarget);
    },
  });

beforeAll(() => {
  installChartTestDom(window);
  Intl.NumberFormat = inEnvironment(real.NumberFormat);
  Intl.DateTimeFormat = inEnvironment(real.DateTimeFormat);
});
afterAll(() => {
  Intl.NumberFormat = real.NumberFormat;
  Intl.DateTimeFormat = real.DateTimeFormat;
});

let host: HTMLElement | undefined;
afterEach(() => {
  host?.remove();
  host = undefined;
  environment = "en-US";
  provided.locale = undefined;
  asked = [];
});

const DAYS = [9, 10].map((d) => ({ day: new Date(2026, 2, d), revenue: 1200 + d }));
const SERIES = [{ key: "revenue", label: "Revenue" }];
const EN = [
  ["Mar 9, 2026", "1,209"],
  ["Mar 10, 2026", "1,210"],
];
const DE = [
  ["09.03.2026", "1.209"],
  ["10.03.2026", "1.210"],
];

function Charts({ locale }: { locale?: string }) {
  return (
    <>
      <LineChart label="Revenue" data={DAYS} index="day" series={SERIES} locale={locale} />
      <Sparkline label="Revenue" data={DAYS} value="revenue" locale={locale} />
    </>
  );
}

/** The server's HTML, parsed: each table row's text, and the sparkline's name. */
function serverText(ui: React.ReactElement) {
  const doc = new DOMParser().parseFromString(renderToString(ui), "text/html");
  return {
    rows: [...doc.querySelectorAll(".chart__table tbody tr")].map((tr) =>
      [...tr.children].map((c) => c.textContent),
    ),
    name: doc.querySelector(".sparkline")!.getAttribute("aria-label"),
  };
}

describe("the locale react charts write in", () => {
  it("is en-US with no provider, whatever the environment's", () => {
    environment = "de-DE";
    const { rows, name } = serverText(<Charts />);
    expect(rows).toEqual(EN);
    expect(name).toContain("1,209");
    expect(new Set(asked)).toEqual(new Set(["en-US"]));
  });

  it("is the provider's", () => {
    const { rows } = serverText(
      <DirectionProvider dir="rtl">
        <Charts />
      </DirectionProvider>,
    );
    // en-Arab-US, which writes as en-US does.
    expect(new Set(asked)).toEqual(new Set(["en-Arab-US"]));
    expect(rows).toEqual(EN);
    provided.locale = "de-DE";
    const german = serverText(<Charts />);
    expect(german.rows).toEqual(DE);
    expect(german.name).toContain("1.209");
  });

  it("is the locale prop's over the provider's", () => {
    provided.locale = "de-DE";
    const { rows, name } = serverText(<Charts locale="en-US" />);
    expect(rows).toEqual(EN);
    expect(name).toContain("1,209");
  });

  it("hydrates a page rendered on an English server in a German browser", async () => {
    const html = renderToString(<Charts />);
    environment = "de-DE";
    host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = html;
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    await act(async () => {
      hydrateRoot(host!, <Charts />, { onRecoverableError: (error) => console.error(error) });
    });
    await act(() => new Promise((r) => setTimeout(r, 50)));
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
    expect(host.querySelector(".chart__table tbody th")!.textContent).toBe("Mar 9, 2026");
  });
});
