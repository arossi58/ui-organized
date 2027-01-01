/**
 * The locale the charts write in (#396): the `locale` prop, else the nearest
 * LocaleProvider's through `useLocale`, else en-US. Never the environment's,
 * which differs between a server and its readers.
 *
 * The environment's locale is stubbed: an Intl formatter given no locale
 * writes in `environment`, as the engine would fill in its own. Every locale
 * a formatter is asked for is kept in `asked`.
 *
 * `useLocale` reading an Ark LocaleProvider is @ui-organized/svelte's to test.
 * Here a DirectionProvider stands in for one, end to end, since it passes a
 * locale of its own on (`en-Arab-US`); and `useLocale` is stubbed to say
 * `de-DE` where German text is checked.
 */
import { flushSync, mount, unmount } from "svelte";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { installChartTestDom } from "@ui-organized/charts-core/testing";
import Fixture from "./Locale.fixture.svelte";

const provided = vi.hoisted(() => ({ locale: undefined as string | undefined }));
vi.mock("@ui-organized/svelte", async (actual) => {
  const svelte = await actual<typeof import("@ui-organized/svelte")>();
  return {
    ...svelte,
    useLocale: () => {
      const locale = svelte.useLocale();
      return () => provided.locale ?? locale();
    },
  };
});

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

let target: HTMLElement | undefined;
let app: Record<string, unknown> | undefined;
afterEach(() => {
  if (app) unmount(app);
  app = undefined;
  target?.remove();
  target = undefined;
  environment = "en-US";
  provided.locale = undefined;
  asked = [];
});

const DAYS = [9, 10].map((d) => ({ day: new Date(2026, 2, d), revenue: 1200 + d }));
const EN = [
  ["Mar 9, 2026", "1,209"],
  ["Mar 10, 2026", "1,210"],
];
const DE = [
  ["09.03.2026", "1.209"],
  ["10.03.2026", "1.210"],
];

/** Each table row's text, and the sparkline's name, as first rendered. */
function rendered(props: { locale?: string; dir?: "rtl" } = {}) {
  if (app) unmount(app);
  target?.remove();
  target = document.body.appendChild(document.createElement("div"));
  app = mount(Fixture, { target, props: { data: DAYS, ...props } });
  flushSync();
  return {
    rows: [...target.querySelectorAll(".chart__table tbody tr")].map((tr) =>
      [...tr.children].map((c) => c.textContent),
    ),
    name: target.querySelector(".sparkline")!.getAttribute("aria-label"),
  };
}

describe("the locale svelte charts write in", () => {
  it("is en-US with no provider, whatever the environment's", () => {
    environment = "de-DE";
    const { rows, name } = rendered();
    expect(rows).toEqual(EN);
    expect(name).toContain("1,209");
    expect(new Set(asked)).toEqual(new Set(["en-US"]));
  });

  it("is the provider's", () => {
    const { rows } = rendered({ dir: "rtl" });
    // en-Arab-US, which writes as en-US does.
    expect(new Set(asked)).toEqual(new Set(["en-Arab-US"]));
    expect(rows).toEqual(EN);
    provided.locale = "de-DE";
    const german = rendered();
    expect(german.rows).toEqual(DE);
    expect(german.name).toContain("1.209");
  });

  it("is the locale prop's over the provider's", () => {
    provided.locale = "de-DE";
    const { rows, name } = rendered({ locale: "en-US" });
    expect(rows).toEqual(EN);
    expect(name).toContain("1,209");
  });
});
