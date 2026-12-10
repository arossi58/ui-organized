// @vitest-environment jsdom
/**
 * The plot as a file of its own.
 *
 * jsdom resolves the cascade but never `var()`, and lays out no text, so what
 * it can check is the file's shape: paint written in from what was computed,
 * hidden and unpainted shapes left out, definitions given ids of their own,
 * text one element per line, and the chart on the page untouched. Which token
 * each paint came from, and where text lands, need a browser: the spike
 * checked both in Chromium, Firefox and WebKit, and in Figma (CHARTS.md).
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { installChartTestDom } from "../testing.js";
import { mountChart } from "../mount.js";
import { serializeChartSvg } from "./export.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => {
  document.body.replaceChildren();
  document.head.querySelectorAll("style[data-test]").forEach((s) => s.remove());
});

const SVG_NS = "http://www.w3.org/2000/svg";

/** A chart's frame around a plot holding `markup`, styled by `css`. */
function figure(markup: string, css = "") {
  const style = document.head.appendChild(document.createElement("style"));
  style.dataset.test = "";
  style.textContent = css;
  const fig = document.body.appendChild(document.createElement("figure"));
  fig.className = "chart";
  fig.innerHTML = `<div class="chart__stage"><div class="chart__plot"><svg xmlns="${SVG_NS}" width="200" height="100" class="unovis-xyz" aria-hidden="true">${markup}</svg></div></div>`;
  return fig;
}

/** The serialized SVG, parsed back. */
function parse(markup: string) {
  return new DOMParser().parseFromString(markup, "image/svg+xml").documentElement;
}

describe("serializeChartSvg", () => {
  it("writes each shape's paint as computed, and nothing of the page's", () => {
    const fig = figure(
      `<path class="mark" data-x="1" unovis-series-key="a" style="opacity: 1" d="M0,0L10,10"/>`,
      `.mark { fill: rgb(40, 130, 221); stroke: rgba(255, 255, 255, 0.5); stroke-width: 2px; stroke-dasharray: 4px, 4px; stroke-linecap: round }`,
    );
    const svg = parse(serializeChartSvg(fig));
    const path = svg.querySelector("path")!;
    expect(path.getAttribute("fill")).toBe("#2882dd");
    expect(path.getAttribute("stroke")).toBe("#ffffff");
    expect(path.getAttribute("stroke-opacity")).toBe("0.5");
    expect(path.getAttribute("stroke-width")).toBe("2");
    expect(path.getAttribute("stroke-dasharray")).toBe("4 4");
    expect(path.getAttribute("stroke-linecap")).toBe("round");
    expect(path.getAttribute("d")).toBe("M0,0L10,10");
    for (const name of ["class", "style", "data-x", "unovis-series-key"]) {
      expect(path.hasAttribute(name)).toBe(false);
    }
    expect(svg.hasAttribute("class")).toBe(false);
    expect(svg.hasAttribute("aria-hidden")).toBe(false);
  });

  it("leaves out what isn't drawn: hidden, see-through, unpainted and descriptive elements", () => {
    const fig = figure(
      `<title>Revenue</title><desc>Monthly revenue</desc>
       <g style="display: none"><path class="mark" d="M1,1"/></g>
       <path class="mark" style="visibility: hidden" d="M2,2"/>
       <path class="mark" style="opacity: 0" d="M3,3"/>
       <path style="fill: none; stroke: none" d="M4,4"/>
       <path class="mark" d="M5,5"/>`,
      `.mark { fill: rgb(1, 2, 3) }`,
    );
    const svg = parse(serializeChartSvg(fig));
    expect([...svg.querySelectorAll("path")].map((p) => p.getAttribute("d"))).toEqual(["M5,5"]);
    expect(svg.querySelector("title, desc")).toBeNull();
  });

  it("gives a line no fill, and rounds geometry to a hundredth of a pixel", () => {
    const fig = figure(
      `<g transform="translate(10.123456,20)"><line x2="99.987654" style="stroke: rgb(0, 0, 0); stroke-width: 1px"/></g>`,
      // A browser computes every shape's fill black unless told otherwise; Figma would fill the line.
      `line { fill: rgb(0, 0, 0) }`,
    );
    const svg = parse(serializeChartSvg(fig));
    const line = svg.querySelector("line")!;
    expect(line.getAttribute("fill")).toBe("none");
    expect(line.getAttribute("x2")).toBe("99.99");
    expect(svg.querySelector("g")!.getAttribute("transform")).toBe("translate(10.12,20)");
  });

  it("gives its definitions ids of its own, and points their references at them", () => {
    const fig = figure(
      `<clipPath id="a1b2c3-hash"><rect width="50" height="50"/></clipPath>
       <defs><filter id="saturate"><feColorMatrix/></filter></defs>
       <g style="clip-path: url(&quot;#a1b2c3-hash&quot;)"><path class="mark" d="M0,0"/></g>
       <g clip-path="url(#a1b2c3-hash)"><path class="mark" d="M1,1"/></g>`,
      `.mark { fill: rgb(1, 2, 3) }`,
    );
    const out = serializeChartSvg(fig);
    expect(out).not.toContain("a1b2c3-hash");
    const svg = parse(out);
    expect(svg.querySelector("clipPath")!.id).toBe("chart-clippath-1");
    expect(
      [...svg.querySelectorAll("g[clip-path]")].map((g) => g.getAttribute("clip-path")),
    ).toEqual(["url(#chart-clippath-1)", "url(#chart-clippath-1)"]);
    expect(svg.querySelector("filter")).toBeNull();
    expect(svg.querySelector("rect")!.getAttribute("width")).toBe("50");
  });

  it("writes text one element per line, set in the type it was drawn in", () => {
    const fig = figure(
      `<g transform="translate(20,0)"><text class="label" transform="rotate(-45)">
         <tspan x="0" y="10">First</tspan><tspan x="0" y="22">  second
           line </tspan></text></g>
       <text class="label" x="5" y="90" style="text-anchor: end">Alone</text>`,
      `.label { fill: rgb(53, 53, 53); font-family: Inter; font-size: 10px; font-weight: 600 }`,
    );
    const svg = parse(serializeChartSvg(fig));
    const texts = [...svg.querySelectorAll("text")];
    expect(texts.map((t) => t.textContent)).toEqual(["First", "second line", "Alone"]);
    expect(texts.every((t) => t.children.length === 0)).toBe(true);
    // Two lines share their text's turn, in a group of their own.
    expect(texts[0]!.parentElement!.getAttribute("transform")).toBe("rotate(-45)");
    expect(texts[0]!.parentElement).toBe(texts[1]!.parentElement);
    expect([texts[1]!.getAttribute("x"), texts[1]!.getAttribute("y")]).toEqual(["0", "22"]);
    const alone = texts[2]!;
    expect(alone.getAttribute("text-anchor")).toBe("end");
    expect(alone.getAttribute("fill")).toBe("#353535");
    expect(alone.getAttribute("font-family")).toBe("Inter");
    expect(alone.getAttribute("font-size")).toBe("10");
    expect(alone.getAttribute("font-weight")).toBe("600");
  });

  it("names text's weight by number with `tokens` when no token has it, and names nothing without", () => {
    const fig = figure(
      `<text class="label" x="0" y="10">Total</text>`,
      `.label { font-weight: 600 }`,
    );
    expect(parse(serializeChartSvg(fig, { tokens: true })).querySelector("text")!.id).toBe(
      "font-weight:600",
    );
    expect(parse(serializeChartSvg(fig)).querySelector("text")!.hasAttribute("id")).toBe(false);
  });

  it("is a standalone document the size of the plot, and leaves the chart on the page as it was", () => {
    const fig = figure(`<path class="mark" d="M0,0"/>`, `.mark { fill: rgb(1, 2, 3) }`);
    const before = document.body.innerHTML;
    const svg = parse(serializeChartSvg(fig));
    expect(document.body.innerHTML).toBe(before);
    expect(svg.namespaceURI).toBe(SVG_NS);
    expect(svg.getAttribute("width")).toBe("200");
    expect(svg.getAttribute("height")).toBe("100");
    expect(svg.getAttribute("viewBox")).toBe("0 0 200 100");
  });

  it("takes the figure, its plot box or the plot itself, and says when there is no plot", () => {
    const fig = figure(`<path class="mark" d="M0,0"/>`, `.mark { fill: rgb(1, 2, 3) }`);
    const plot = fig.querySelector(".chart__plot")!;
    const out = serializeChartSvg(fig);
    expect(serializeChartSvg(plot)).toBe(out);
    expect(serializeChartSvg(plot.querySelector("svg")!)).toBe(out);
    expect(() => serializeChartSvg(document.createElement("figure"))).toThrow(/no plot/);
  });

  it("serializes a chart mountChart drew, with none of Unovis' classes left", async () => {
    const fig = figure("");
    const plot = fig.querySelector<HTMLElement>(".chart__plot")!;
    plot.replaceChildren();
    Object.defineProperty(plot, "clientWidth", { configurable: true, value: 480 });
    const chart = mountChart(plot, {
      kind: "line",
      data: [
        { month: "Jan", a: 1 },
        { month: "Feb", a: 3 },
      ],
      index: "month",
      series: [{ key: "a", label: "A" }],
      height: 200,
    });
    await new Promise((resolve) => setTimeout(resolve, 50));
    const out = serializeChartSvg(fig);
    expect(out).not.toMatch(/class=|style=|unovis/);
    expect(parse(out).querySelectorAll("path, line, text").length).toBeGreaterThan(0);
    chart.destroy();
  });
});
