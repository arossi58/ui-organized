// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  chartThemeSignature,
  readChartTheme,
  resetChartColourWarning,
  warnIfNoChartColours,
  watchChartTheme,
} from "./theme.js";

const nextFrame = () => new Promise((resolve) => setTimeout(resolve, 40));

afterEach(() => {
  document.body.innerHTML = "";
  document.documentElement.removeAttribute("style");
});

describe("readChartTheme", () => {
  it("keeps the plot's original numbers when no theme sets them", () => {
    const el = document.body.appendChild(document.createElement("div"));
    expect(readChartTheme(el)).toEqual({
      barRadius: 4,
      donutRadius: 2,
      space1: 4,
      space2: 8,
      space4: 16,
      textSize: 12,
    });
  });

  it("reads radius, spacing and the chart's text size from its tokens, in px or rem", () => {
    document.documentElement.style.fontSize = "16px";
    const el = document.body.appendChild(document.createElement("div"));
    el.style.setProperty("--border-radius-02", "0px");
    el.style.setProperty("--spacing-space-04", "1.5rem");
    el.style.setProperty("--chart-text-plot", "0.875rem");
    expect(readChartTheme(el)).toMatchObject({ barRadius: 0, space4: 24, textSize: 14 });
  });

  it("changes its signature with the type family, which moves no number", () => {
    const el = document.body.appendChild(document.createElement("div"));
    const before = chartThemeSignature(el);
    el.style.setProperty("--type-font-body", "Georgia");
    expect(chartThemeSignature(el)).not.toBe(before);
  });
});

describe("watchChartTheme", () => {
  it("calls back once when an ancestor's theme changes, and not for unrelated changes", async () => {
    const theme = document.body.appendChild(document.createElement("div"));
    const chart = theme.appendChild(document.createElement("div"));
    const onChange = vi.fn();
    const stop = watchChartTheme(chart, onChange, () => theme.dataset.radius ?? "");

    theme.setAttribute("style", "color: red"); // a style change the signature ignores
    await nextFrame();
    expect(onChange).not.toHaveBeenCalled();

    theme.dataset.radius = "0";
    theme.setAttribute("style", "--border-radius-02: 0px");
    await nextFrame();
    expect(onChange).toHaveBeenCalledTimes(1);

    stop();
    theme.dataset.radius = "8";
    theme.setAttribute("style", "--border-radius-02: 8px");
    await nextFrame();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("notices a stylesheet added to the head", async () => {
    const chart = document.body.appendChild(document.createElement("div"));
    let version = "a";
    const onChange = vi.fn();
    const stop = watchChartTheme(chart, onChange, () => version);
    version = "b";
    document.head.appendChild(document.createElement("style")).textContent =
      ":root { --border-radius-02: 0px; }";
    await nextFrame();
    expect(onChange).toHaveBeenCalledTimes(1);
    stop();
  });
});

// #222: a theme exported before the charts existed has no chart colours, and
// the marks read them with no fallback, so every series drew black in silence.
describe("warnIfNoChartColours", () => {
  afterEach(() => {
    resetChartColourWarning();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  /** A chart's element inside a scope with the given tokens. */
  const chartIn = (tokens: Record<string, string>) => {
    const scope = document.body.appendChild(document.createElement("div"));
    for (const [name, value] of Object.entries(tokens)) scope.style.setProperty(name, value);
    return scope.appendChild(document.createElement("div"));
  };

  it("warns, once a page, when the theme has no chart colours", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    warnIfNoChartColours(chartIn({ "--color-border-primary": "#d4d4d4" }));
    warnIfNoChartColours(chartIn({ "--color-border-primary": "#d4d4d4" }));
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]![0])).toContain("--color-chart-1 is unset");
    expect(String(warn.mock.calls[0]![0])).toContain("token-contract.json");
  });

  it("stays quiet under a theme with chart colours, or with no theme at all", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    warnIfNoChartColours(
      chartIn({ "--color-border-primary": "#d4d4d4", "--color-chart-1": "#2563eb" }),
    );
    warnIfNoChartColours(chartIn({}));
    expect(warn).not.toHaveBeenCalled();
  });

  it("reads the theme at the chart, so a scoped theme counts", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    document.documentElement.style.setProperty("--color-border-primary", "#d4d4d4");
    warnIfNoChartColours(chartIn({ "--color-chart-1": "#2563eb" }));
    expect(warn).not.toHaveBeenCalled();
    warnIfNoChartColours(chartIn({}));
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("is quiet in production, as the charts' other warnings are", () => {
    vi.stubEnv("NODE_ENV", "production");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    warnIfNoChartColours(chartIn({ "--color-border-primary": "#d4d4d4" }));
    expect(warn).not.toHaveBeenCalled();
  });
});
