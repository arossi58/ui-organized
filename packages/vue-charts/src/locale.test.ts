/**
 * The locale the charts write in (#396): the `locale` prop, else the nearest
 * LocaleProvider's through `useLocale`, else en-US. Never the environment's,
 * which differs between a server and its readers: a page rendered on an
 * English server and opened in a German browser failed to hydrate in Nuxt.
 *
 * The environment's locale is stubbed: an Intl formatter given no locale
 * writes in `environment`, as the engine would fill in its own. Every locale
 * a formatter is asked for is kept in `asked`.
 *
 * `useLocale` reading an Ark LocaleProvider is @ui-organized/vue's to test.
 * Here a DirectionProvider stands in for one, end to end, since it passes a
 * locale of its own on (`en-Arab-US`); and `useLocale` is stubbed to say
 * `de-DE` where German text is checked.
 */
import { computed, createSSRApp, h, nextTick, type App } from "vue";
import { renderToString } from "vue/server-renderer";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { installChartTestDom } from "@ui-organized/charts-core/testing";
import { DirectionProvider } from "@ui-organized/vue";
import { LineChart, Sparkline } from "./index.js";

const provided = vi.hoisted(() => ({ locale: undefined as string | undefined }));
vi.mock("@ui-organized/vue", async (actual) => {
  const vue = await actual<typeof import("@ui-organized/vue")>();
  return {
    ...vue,
    useLocale: () => {
      const locale = vue.useLocale();
      return computed(() => provided.locale ?? locale.value);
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

let host: HTMLElement | undefined;
let app: App | undefined;
afterEach(() => {
  app?.unmount();
  app = undefined;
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

const charts = (locale?: string) => [
  h(LineChart, { label: "Revenue", data: DAYS, index: "day", series: SERIES, locale }),
  h(Sparkline, { label: "Revenue", data: DAYS, value: "revenue", locale }),
];
const inDirection = () => h(DirectionProvider, { dir: "rtl" }, { default: () => charts() });

/** The server's HTML, parsed: each table row's text, and the sparkline's name. */
async function serverText(render: () => unknown) {
  const html = await renderToString(createSSRApp({ render }));
  const doc = new DOMParser().parseFromString(html, "text/html");
  return {
    rows: [...doc.querySelectorAll(".chart__table tbody tr")].map((tr) =>
      [...tr.children].map((c) => c.textContent),
    ),
    name: doc.querySelector(".sparkline")!.getAttribute("aria-label"),
  };
}

describe("the locale vue charts write in", () => {
  it("is en-US with no provider, whatever the environment's", async () => {
    environment = "de-DE";
    const { rows, name } = await serverText(() => charts());
    expect(rows).toEqual(EN);
    expect(name).toContain("1,209");
    expect(new Set(asked)).toEqual(new Set(["en-US"]));
  });

  it("is the provider's", async () => {
    const { rows } = await serverText(inDirection);
    // en-Arab-US, which writes as en-US does.
    expect(new Set(asked)).toEqual(new Set(["en-Arab-US"]));
    expect(rows).toEqual(EN);
    provided.locale = "de-DE";
    const german = await serverText(() => charts());
    expect(german.rows).toEqual(DE);
    expect(german.name).toContain("1.209");
  });

  it("is the locale prop's over the provider's", async () => {
    provided.locale = "de-DE";
    const { rows, name } = await serverText(() => charts("en-US"));
    expect(rows).toEqual(EN);
    expect(name).toContain("1,209");
  });

  it("hydrates a page rendered on an English server in a German browser", async () => {
    const html = await renderToString(createSSRApp({ render: () => charts() }));
    environment = "de-DE";
    host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = html;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    app = createSSRApp({ render: () => charts() });
    app.mount(host);
    await nextTick();
    await new Promise((r) => setTimeout(r, 50));
    const said = [...warn.mock.calls, ...error.mock.calls].map((c) => String(c[0]));
    warn.mockRestore();
    error.mockRestore();
    expect(said.filter((s) => /hydration/i.test(s))).toEqual([]);
    expect(host.querySelector(".chart__table tbody th")!.textContent).toBe("Mar 9, 2026");
  });
});
