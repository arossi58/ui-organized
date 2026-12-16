// @vitest-environment jsdom
/**
 * A chart saved as a file.
 *
 * jsdom lays out no text and draws no canvas, so this checks the file's
 * composition: the title, the legend entries shown (and only those), the
 * scale legend, the plot nested under them on the chart's surface, the table
 * view put back, and the PNG and download plumbing against a stand-in canvas.
 * What the files look like is checked in a browser (Storybook's interaction
 * spec downloads both).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { chartFileName, chartToPng, chartToSvg, downloadChart } from "./download.js";

const SVG_NS = "http://www.w3.org/2000/svg";

afterEach(() => {
  document.body.replaceChildren();
  document.head.querySelectorAll("style[data-test]").forEach((s) => s.remove());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function style(css: string) {
  const el = document.head.appendChild(document.createElement("style"));
  el.dataset.test = "";
  el.textContent = css;
}

/** A framed chart: caption, legend (or scale), toggle, and a plot of one path. */
function chart({ legend = "", scale = "", view = "chart" } = {}) {
  style(`
    .chart { color: rgb(17, 17, 17); }
    .chart__label { font-size: 14px; line-height: 20px; font-weight: 700; font-family: Inter, sans-serif; }
    .chart__legend-item { font-size: 12px; line-height: 16px; color: rgb(85, 85, 85); }
    .chart[data-view="table"] .chart__stage { display: none; }
    .mark { fill: rgb(40, 130, 221); }
  `);
  const fig = document.body.appendChild(document.createElement("figure"));
  fig.className = "chart chart--line";
  fig.dataset.view = view;
  fig.innerHTML = `
    <figcaption class="chart__caption"><span class="chart__label">Revenue by month</span></figcaption>
    <div class="chart__controls">${legend}${scale}
      <button class="chart__view-toggle" aria-pressed="false">Table</button>
      <div class="chart__export" role="group" aria-label="Download"><button type="button">SVG</button></div>
    </div>
    <div class="chart__stage"><div class="chart__plot" aria-hidden="true"><svg xmlns="${SVG_NS}" width="200" height="100"><path class="mark" d="M0,0L10,10"/></svg></div></div>
    <div class="chart__table-wrap"><table class="chart__table"></table></div>`;
  return fig;
}

const entry = (key: string, name: string, color: string, shape = "line", shown = true) =>
  `<li><button class="chart__legend-item" aria-pressed="${shown}" data-series="${key}">
     <span class="chart__key chart__key--${shape}" style="--chart-key-color: ${color}"></span>
     <span class="chart__legend-label">${name}</span></button></li>`;

const parse = (markup: string) =>
  new DOMParser().parseFromString(markup, "image/svg+xml").documentElement;

/** Catches the file a download link saves. */
function catchDownload() {
  const saved: { name: string; url: string }[] = [];
  const blobs: Blob[] = [];
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: (blob: Blob) => {
        blobs.push(blob);
        return "blob:chart";
      },
      revokeObjectURL: () => {},
    }),
  );
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push({ name: this.download, url: this.href });
  });
  return { saved, blobs };
}

describe("chartFileName", () => {
  it("slugifies the label", () => {
    expect(chartFileName("Revenue by month")).toBe("revenue-by-month");
    expect(chartFileName("  Café visits, 2026 (Q1)!  ")).toBe("cafe-visits-2026-q1");
    expect(chartFileName("—")).toBe("chart");
    expect(chartFileName("a".repeat(120))).toHaveLength(80);
  });
});

describe("chartToSvg", () => {
  it("titles the file with the label, above the plot, on the chart's surface", () => {
    const svg = parse(chartToSvg(chart()));
    expect(svg.localName).toBe("svg");
    expect(svg.querySelector("title")?.textContent).toBe("Revenue by month");
    const title = [...svg.querySelectorAll(":scope > text")].map((t) => t.textContent);
    expect(title).toEqual(["Revenue by month"]);
    const heading = svg.querySelector(":scope > text")!;
    expect(heading.getAttribute("font-weight")).toBe("700");
    expect(heading.getAttribute("font-size")).toBe("14");
    expect(heading.getAttribute("fill")).toBe("#111111");
    // The surface first, then the plot nested whole, below the title.
    expect(svg.querySelector(":scope > rect")?.getAttribute("fill")).toMatch(/^#[0-9a-f]{6}$/);
    const plot = svg.querySelector(":scope > svg")!;
    expect(plot.querySelector("path")?.getAttribute("fill")).toBe("#2882dd");
    expect(Number(plot.getAttribute("y"))).toBeGreaterThan(20);
    expect(Number(svg.getAttribute("width"))).toBe(200 + 32);
    // The controls are not drawn: no toggle, no Download buttons.
    expect(svg.textContent).not.toContain("Table");
    expect(svg.textContent).not.toContain("SVG");
  });

  it("draws the legend entries shown, each key in its series' colour, and leaves hidden ones out", () => {
    const fig = chart({
      legend: `<ul class="chart__legend">${entry("a", "Revenue", "rgb(1, 2, 3)")}${entry(
        "b",
        "Costs",
        "rgb(4, 5, 6)",
        "rect",
      )}${entry("c", "Hidden", "rgb(7, 8, 9)", "point", false)}</ul>`,
    });
    const svg = parse(chartToSvg(fig));
    const names = [...svg.querySelectorAll(":scope > g > text")].map((t) => t.textContent);
    expect(names).toEqual(["Revenue", "Costs"]);
    const keys = [...svg.querySelectorAll(":scope > g > :first-child")];
    expect(keys.map((k) => [k.localName, k.getAttribute("fill")])).toEqual([
      ["rect", "#010203"],
      ["rect", "#040506"],
    ]);
    // A line's key is a short bar; a square's is 10 by 10.
    expect(keys[0]!.getAttribute("height")).toBe("2");
    expect(keys[1]!.getAttribute("height")).toBe("10");
    // The legend sits between the title and the plot.
    const legendY = Number(
      /translate\([\d.]+ ([\d.]+)\)/.exec(
        svg.querySelector(":scope > g")!.getAttribute("transform")!,
      )![1],
    );
    expect(legendY).toBeGreaterThan(16);
    expect(Number(svg.querySelector(":scope > svg")!.getAttribute("y"))).toBeGreaterThan(legendY);
  });

  it("wraps a legend wider than the plot onto more rows", () => {
    const many = Array.from({ length: 8 }, (_, i) =>
      entry(`s${i}`, `Series number ${i}`, "rgb(0, 0, 0)"),
    ).join("");
    const svg = parse(chartToSvg(chart({ legend: `<ul class="chart__legend">${many}</ul>` })));
    const rows = new Set(
      [...svg.querySelectorAll(":scope > g")].map(
        (g) => /translate\([\d.]+ ([\d.]+)\)/.exec(g.getAttribute("transform")!)![1],
      ),
    );
    expect(rows.size).toBeGreaterThan(1);
  });

  it("draws a scale legend's name, ramp and values", () => {
    const fig = chart({
      scale: `<div class="chart__scale chart__scale--sequential"><span class="chart__scale-label">Sessions</span>
        <span class="chart__scale-ramp" aria-hidden="true">
          <span class="chart__scale-step" style="--chart-key-color: rgb(10, 10, 10)"></span>
          <span class="chart__scale-step" style="--chart-key-color: rgb(20, 20, 20)"></span>
        </span><span class="chart__scale-low">0</span><span class="chart__scale-high">1,200</span></div>`,
    });
    const svg = parse(chartToSvg(fig));
    const texts = [...svg.querySelectorAll(":scope > text")].map((t) => t.textContent);
    expect(texts).toEqual(["Revenue by month", "Sessions", "0", "1,200"]);
    const steps = [...svg.querySelectorAll(":scope > rect")].slice(1);
    expect(steps.map((s) => s.getAttribute("fill"))).toEqual(["#0a0a0a", "#141414"]);
    expect(svg.querySelector(':scope > text[text-anchor="end"]')?.textContent).toBe("1,200");
  });

  it("saves the chart in table view, and leaves the table showing", () => {
    const fig = chart({ view: "table" });
    const svg = parse(chartToSvg(fig));
    expect(svg.querySelector(":scope > svg path")).not.toBeNull();
    expect(fig.dataset.view).toBe("table");
  });

  it("draws a chart mounted in table view, offscreen, before saving it", async () => {
    const { saved, blobs } = catchDownload();
    const fig = chart({ view: "table" });
    const svg = fig.querySelector(".chart__plot svg")!;
    // Laid out in no width, as Unovis leaves a plot mounted hidden; it draws
    // once its box is shown.
    svg.setAttribute("width", "0");
    const stage = fig.querySelector<HTMLElement>(".chart__stage")!;
    const shown: string[] = [];
    new MutationObserver(() => {
      shown.push(stage.style.display);
      if (stage.style.display === "block") svg.setAttribute("width", "200");
    }).observe(stage, { attributes: true, attributeFilter: ["style"] });
    await downloadChart(fig, "svg");
    expect(saved).toHaveLength(1);
    const file = parse(await blobs[0]!.text());
    expect(Number(file.querySelector(":scope > svg")!.getAttribute("width"))).toBe(200);
    expect(shown).toContain("block");
    // The stage is put back, and the table never left.
    expect(stage.hasAttribute("style")).toBe(false);
    expect(fig.dataset.view).toBe("table");
  });

  it("leaves the page as it found it", () => {
    const fig = chart();
    const before = fig.outerHTML;
    chartToSvg(fig);
    expect(fig.outerHTML).toBe(before);
    expect(document.body.children).toHaveLength(1);
  });
});

/** A canvas that records what is drawn on it, and an image that loads at once. */
function standIns() {
  const drawn: {
    fill: string[];
    background?: string;
    images: unknown[];
    size: [number, number];
  } = {
    fill: [],
    images: [],
    size: [0, 0],
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (
    this: HTMLCanvasElement,
  ) {
    const canvas = this;
    return {
      set fillStyle(v: string) {
        drawn.fill.push(v);
      },
      fillRect() {
        if (canvas.width > 1) drawn.background = drawn.fill.at(-1);
      },
      drawImage(image: unknown) {
        drawn.size = [canvas.width, canvas.height];
        drawn.images.push(image);
      },
      clearRect() {},
      getImageData: () => ({ data: [255, 255, 255, 255] }),
      measureText: (s: string) => ({ width: s.length * 6 }),
      font: "",
    } as unknown as CanvasRenderingContext2D;
  } as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(function (callback) {
    callback(new Blob(["png"], { type: "image/png" }));
  });
  class LoadingImage {
    width = 0;
    height = 0;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    #src = "";
    get src() {
      return this.#src;
    }
    set src(value: string) {
      this.#src = value;
      queueMicrotask(() => this.onload?.());
    }
  }
  vi.stubGlobal("Image", LoadingImage);
  return drawn;
}

describe("chartToPng", () => {
  it("draws the SVG at twice the size or more, on the surface", async () => {
    const drawn = standIns();
    const fig = chart();
    const blob = await chartToPng(fig);
    expect(blob.type).toBe("image/png");
    const svg = parse(chartToSvg(fig));
    const [w, h] = [Number(svg.getAttribute("width")), Number(svg.getAttribute("height"))];
    expect(drawn.size).toEqual([w * 2, h * 2]);
    expect(drawn.background).toBe("#ffffff");
    const image = drawn.images[0] as { src: string };
    expect(image.src.startsWith("data:image/svg+xml")).toBe(true);
    expect(decodeURIComponent(image.src)).toContain("Revenue by month");
  });

  it("takes a scale", async () => {
    const drawn = standIns();
    const fig = chart();
    await chartToPng(fig, { scale: 3 });
    const svg = parse(chartToSvg(fig));
    expect(drawn.size[0]).toBe(Number(svg.getAttribute("width")) * 3);
  });
});

describe("downloadChart", () => {
  it("saves an SVG named after the label, and leaves no link behind", async () => {
    const { saved, blobs } = catchDownload();
    const fig = chart();
    await downloadChart(fig, "svg");
    expect(saved).toEqual([{ name: "revenue-by-month.svg", url: "blob:chart" }]);
    expect(blobs[0]!.type).toBe("image/svg+xml");
    expect(await blobs[0]!.text()).toContain("<title>Revenue by month</title>");
    expect(document.querySelector("a")).toBeNull();
  });

  it("waits for the plot's marks to stop moving: a series hidden just before is still fading", async () => {
    const { blobs } = catchDownload();
    const fig = chart();
    // d3 keeps a transition running on its element until it ends.
    const fading = fig
      .querySelector(".chart__plot svg")!
      .appendChild(document.createElementNS(SVG_NS, "path")) as SVGPathElement & {
      __transition?: object;
    };
    fading.setAttribute("class", "mark");
    fading.setAttribute("d", "M0,50L10,60");
    fading.__transition = { 1: {} };
    setTimeout(() => {
      fading.remove();
      delete fading.__transition;
    }, 100);
    await downloadChart(fig, "svg");
    const saved = parse(await blobs[0]!.text());
    expect(saved.querySelectorAll("path")).toHaveLength(1);
  });

  it("saves a PNG under the name given", async () => {
    standIns();
    const { saved, blobs } = catchDownload();
    await downloadChart(chart(), "png", "q1-revenue");
    expect(saved[0]!.name).toBe("q1-revenue.png");
    expect(blobs[0]!.type).toBe("image/png");
  });
});
