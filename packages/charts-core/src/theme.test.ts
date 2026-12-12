// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { chartThemeSignature, readChartTheme, watchChartTheme } from "./theme.js";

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
