/**
 * A chart saved as a file, as a reader sees it: its label as a title, its
 * legend (or scale legend) and its plot, as SVG or PNG.
 *
 * The plot comes from `serializeChartSvg`, which writes down everything the
 * page's stylesheets and fonts did for it. The title and legend are HTML on
 * the page, so they are drawn again here, as SVG: each legend entry's key in
 * its series' colour and its name, each scale step and its end values. Only
 * the series shown are listed; a hidden series is out of the plot and out of
 * the legend. In table view the plot is still what is saved.
 *
 * Reached by the adapters' Download buttons through a dynamic `import()` of
 * `@ui-organized/charts-core/download`, so a page whose charts don't set
 * `exportable` never loads it.
 *
 * Fonts: text keeps the font stack the page computed (`Inter, system-ui, …`).
 * An SVG file opened on a machine with the font draws in it; a PNG is drawn
 * from the SVG through an `<img>`, which can't load webfonts, so its text is
 * in the first font of the stack installed on the machine, usually the
 * system's sans serif. Nothing is embedded: a font file would weigh more than
 * the chart.
 */
import { CHART_CLASS } from "../frame.js";
import { colorReader, serializeChartSvg, type ColorReader } from "./export.js";

const SVG_NS = "http://www.w3.org/2000/svg";
/** Space round the chart, and between its title, legend and plot. */
const PAD = 16;
const GAP = 12;
/** Between a key and its name, and between one entry and the next (legend.css). */
const KEY_GAP = 8;
const ENTRY_GAP = 16;
/** A scale legend's ramp: legend.css' minimum width, its height and the gap between steps. */
const RAMP_WIDTH = 128;
const RAMP_HEIGHT = 10;
const RAMP_GAP = 2;

export type ChartFileFormat = "svg" | "png";

export interface ChartToPngOptions {
  /** Pixels per CSS pixel. Default the screen's `devicePixelRatio`, and never under 2. */
  scale?: number;
}

/** How a run of text is set: read from the element on the page that shows it. */
interface Type {
  family: string;
  size: number;
  weight: string;
  lineHeight: number;
  fill: string;
}

/**
 * A file name from a chart's label: `Revenue by month` → `revenue-by-month`.
 * Accents are dropped, anything but letters and digits becomes one hyphen,
 * and a label with neither is `chart`.
 */
export function chartFileName(label: string): string {
  const slug = label
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
  return slug || "chart";
}

/**
 * The chart in `figure` (a framed chart's `<figure class="chart">`) as a
 * standalone SVG document: title, legend and plot, on the chart's surface.
 * The figure must be on the page: paint, type and the plot's text positions
 * are read from its layout.
 */
export function chartToSvg(figure: Element): string {
  const doc = figure.ownerDocument;
  const view = doc.defaultView!;
  const color = colorReader(doc);
  const measure = measurer(doc);

  // The plot, drawn even in table view: the stage is shown for as long as it
  // takes to read it, within this task, so the page never paints it.
  const shown = figure.getAttribute("data-view");
  if (shown === "table") figure.setAttribute("data-view", "chart");
  let plotMarkup: string;
  try {
    plotMarkup = serializeChartSvg(figure);
  } finally {
    if (shown === "table") figure.setAttribute("data-view", shown);
  }
  const plot = new view.DOMParser().parseFromString(plotMarkup, "image/svg+xml").documentElement;
  const plotWidth = Number(plot.getAttribute("width")) || 0;
  const plotHeight = Number(plot.getAttribute("height")) || 0;

  const el = (name: string, attrs: Record<string, string | number> = {}) => {
    const node = doc.createElementNS(SVG_NS, name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    return node;
  };
  const text = (content: string, type: Type, x: number, top: number, extra = {}) => {
    const node = el("text", {
      x: round(x),
      // On the line box's baseline: half the leading above, then the ascent.
      y: round(top + (type.lineHeight - type.size) / 2 + type.size * 0.8),
      "font-family": type.family,
      "font-size": type.size,
      "font-weight": type.weight,
      fill: type.fill,
      ...extra,
    });
    node.textContent = content;
    return node;
  };

  const label = (figure.querySelector(`.${CHART_CLASS.label}`)?.textContent ?? "").trim();
  const labelEl = figure.querySelector(`.${CHART_CLASS.label}`);
  const titleType = labelEl ? typeOf(labelEl, color) : null;
  const titleWidth = label && titleType ? measure(label, titleType) : 0;
  const contentWidth = Math.max(plotWidth, Math.ceil(titleWidth), 1);

  const parts: Element[] = [];
  let y = PAD;
  if (label && titleType) {
    parts.push(text(label, titleType, PAD, y));
    y += titleType.lineHeight + GAP;
  }

  // The series legend: the entries shown, wrapped at the plot's width.
  const entries = [...figure.querySelectorAll(`.${CHART_CLASS.legendItem}`)].filter(
    (item) => item.getAttribute("aria-pressed") !== "false",
  );
  if (entries.length) {
    let x = 0;
    let rowHeight = 0;
    const placed: { node: Element; at: number; width: number }[] = [];
    const flush = () => {
      for (const p of placed)
        p.node.setAttribute("transform", `translate(${round(PAD + p.at)} ${round(y)})`);
      placed.length = 0;
    };
    for (const item of entries) {
      const key = item.querySelector(".chart__key");
      const nameEl = item.querySelector(`.${CHART_CLASS.legendLabel}`);
      const name = (nameEl?.textContent ?? "").trim();
      const type = typeOf(nameEl ?? item, color);
      const width = keySize(key) + KEY_GAP + measure(name, type);
      if (x > 0 && x + width > contentWidth) {
        flush();
        y += rowHeight + ENTRY_GAP / 4;
        x = 0;
        rowHeight = 0;
      }
      const group = el("g");
      const keyNode = key ? drawKey(el, key, color, type.lineHeight) : null;
      if (keyNode) group.append(keyNode);
      group.append(text(name, type, keySize(key) + KEY_GAP, 0));
      parts.push(group);
      placed.push({ node: group, at: x, width });
      x += width + ENTRY_GAP;
      rowHeight = Math.max(rowHeight, type.lineHeight);
    }
    flush();
    y += rowHeight + GAP;
  }

  // A graded-colour chart's scale legend: its name, the ramp, the values under it.
  const scale = figure.querySelector(".chart__scale");
  if (scale) {
    const nameEl = scale.querySelector(".chart__scale-label");
    const nameType = typeOf(nameEl ?? scale, color);
    const name = (nameEl?.textContent ?? "").trim();
    const nameWidth = name ? measure(name, nameType) + KEY_GAP : 0;
    const steps = [...scale.querySelectorAll(".chart__scale-step")];
    const rampTop = y + (nameType.lineHeight - RAMP_HEIGHT) / 2;
    if (name) parts.push(text(name, nameType, PAD, y));
    const stepWidth = steps.length
      ? (RAMP_WIDTH - RAMP_GAP * (steps.length - 1)) / steps.length
      : 0;
    steps.forEach((step, i) => {
      const paint = color(keyColor(step));
      parts.push(
        el("rect", {
          x: round(PAD + nameWidth + i * (stepWidth + RAMP_GAP)),
          y: round(rampTop),
          width: round(stepWidth),
          height: RAMP_HEIGHT,
          rx: 2,
          fill: paint?.hex ?? "#808080",
        }),
      );
    });
    y += Math.max(nameType.lineHeight, RAMP_HEIGHT);
    const valueEl = scale.querySelector(".chart__scale-low");
    const valueType = typeOf(valueEl ?? scale, color);
    const values: [string, number, string][] = [
      [".chart__scale-low", PAD + nameWidth, "start"],
      [".chart__scale-middle", PAD + nameWidth + RAMP_WIDTH / 2, "middle"],
      [".chart__scale-high", PAD + nameWidth + RAMP_WIDTH, "end"],
    ];
    for (const [selector, at, anchor] of values) {
      const value = (scale.querySelector(selector)?.textContent ?? "").trim();
      if (value) parts.push(text(value, valueType, at, y + 2, { "text-anchor": anchor }));
    }
    y += valueType.lineHeight + GAP;
  }

  // The plot, as its own nested canvas so its viewBox (grown past the plot
  // box for the axis labels) still holds.
  plot.setAttribute("x", String(PAD));
  plot.setAttribute("y", String(round(y)));
  const plotNode = doc.importNode(plot, true);
  y += plotHeight + PAD;

  const width = Math.ceil(contentWidth + PAD * 2);
  const height = Math.ceil(y);
  // XMLSerializer writes the namespace from the element's own.
  const root = el("svg", {
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
  });
  if (label) {
    const title = el("title");
    title.textContent = label;
    root.append(title);
  }
  root.append(el("rect", { width, height, fill: surfaceOf(figure, color) }), ...parts, plotNode);
  return new view.XMLSerializer().serializeToString(root);
}

/**
 * The chart as a PNG, drawn from `chartToSvg` on the chart's surface at
 * `scale` pixels per CSS pixel (default the screen's, at least 2).
 */
export async function chartToPng(figure: Element, options: ChartToPngOptions = {}): Promise<Blob> {
  const doc = figure.ownerDocument;
  const view = doc.defaultView!;
  const svg = await drawnSvg(figure);
  const scale = options.scale ?? Math.max(2, view.devicePixelRatio || 1);
  const size = /<svg[^>]*\swidth="(\d+)"[^>]*\sheight="(\d+)"/.exec(svg);
  const width = Number(size?.[1]) || 1;
  const height = Number(size?.[2]) || 1;

  const image = new view.Image();
  image.width = width;
  image.height = height;
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("chartToPng: the chart's SVG did not load as an image"));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });

  const canvas = doc.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("chartToPng: no 2D canvas");
  context.fillStyle = surfaceOf(figure, colorReader(doc));
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("chartToPng: the canvas made no PNG"))),
      "image/png",
    );
  });
}

/**
 * Save the chart in `figure` as `<filename>.svg` or `<filename>.png`. The
 * file name defaults to the chart's label, slugified (`chartFileName`).
 */
export async function downloadChart(
  figure: Element,
  format: ChartFileFormat,
  filename?: string,
): Promise<void> {
  const doc = figure.ownerDocument;
  const view = doc.defaultView!;
  const blob =
    format === "png"
      ? await chartToPng(figure)
      : new view.Blob([await drawnSvg(figure)], { type: "image/svg+xml" });
  const label = figure.querySelector(`.${CHART_CLASS.label}`)?.textContent ?? "";
  const name = `${filename || chartFileName(label)}.${format}`;
  const url = view.URL.createObjectURL(blob);
  const link = doc.createElement("a");
  link.href = url;
  link.download = name;
  link.style.display = "none";
  doc.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    // Revoked once the browser has taken the file.
    view.setTimeout(() => view.URL.revokeObjectURL(url), 1000);
  }
}

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * `chartToSvg`, for a chart that may never have been drawn. A chart mounted in
 * table view has a plot Unovis laid out in no width, and it redraws only when
 * its box is shown. So its stage is shown offscreen, at the figure's width,
 * until Unovis has drawn it and its axis labels have faded in (half a second
 * or so; two seconds at most), and put back. The table stays where it is
 * throughout, and the plot is drawn for when the reader shows it.
 */
async function drawnSvg(figure: Element): Promise<string> {
  const plotWidth = () =>
    Number(figure.querySelector(`.${CHART_CLASS.plot} svg`)?.getAttribute("width")) || 0;
  const stage = figure.querySelector<HTMLElement>(`.${CHART_CLASS.stage}`);
  const view = figure.ownerDocument.defaultView!;
  const frame = () =>
    new Promise<void>((resolve) =>
      view.requestAnimationFrame
        ? view.requestAnimationFrame(() => resolve())
        : view.setTimeout(resolve, 16),
    );
  if (figure.getAttribute("data-view") !== "table" || plotWidth() > 0 || !stage) {
    await settled(figure, frame);
    return chartToSvg(figure);
  }
  const previous = stage.getAttribute("style");
  const width = figure.getBoundingClientRect().width;
  for (const [name, value] of [
    ["display", "block"],
    ["position", "fixed"],
    ["left", "-100000px"],
    ["top", "0"],
    ["width", `${width}px`],
  ] as const) {
    stage.style.setProperty(name, value);
  }
  // Settled: sized, and no label still fading in. Unovis fades in the axis
  // labels it keeps after a resize, and a copy taken mid-fade leaves them out.
  const fading = () =>
    [...figure.querySelectorAll(`.${CHART_CLASS.plot} svg text`)].some((text) => {
      const opacity = Number(view.getComputedStyle(text).opacity);
      return opacity > 0 && opacity < 1;
    });
  try {
    // A fade starts a frame or two after the draw, so a few frames pass
    // before a still plot counts as settled.
    let sized = 0;
    let settled = 0;
    for (let i = 0; i < 120 && settled < 2; i++) {
      await frame();
      if (plotWidth() > 0) sized++;
      settled = sized > 4 && !fading() ? settled + 1 : 0;
    }
    return chartToSvg(figure);
  } finally {
    if (previous === null) stage.removeAttribute("style");
    else stage.setAttribute("style", previous);
  }
}

/**
 * Wait until the plot's marks stop moving. A series hidden just before an
 * export is still fading out for half a second, and a copy taken then draws
 * it. d3 keeps a transition running or due on its element (`__transition`)
 * and takes it off at the end. Unovis draws a change in the next frame, so
 * that frame passes first. Two seconds at most: a live chart may never rest.
 */
async function settled(figure: Element, frame: () => Promise<void>): Promise<void> {
  const moving = () =>
    [...figure.querySelectorAll(`.${CHART_CLASS.plot} svg *`)].some(
      (el) => (el as { __transition?: object }).__transition !== undefined,
    );
  for (let i = 0; i < 120; i++) {
    await frame();
    if (!moving()) return;
  }
}

function typeOf(el: Element, color: ColorReader): Type {
  const s = el.ownerDocument.defaultView!.getComputedStyle(el);
  const size = parseFloat(s.fontSize) || 14;
  const lineHeight = parseFloat(s.lineHeight);
  return {
    family: s.fontFamily || "sans-serif",
    size,
    weight: s.fontWeight || "400",
    lineHeight: Number.isFinite(lineHeight) && lineHeight > 0 ? lineHeight : Math.round(size * 1.4),
    fill: color(s.color)?.hex ?? "#000000",
  };
}

/** The colour a legend key or scale step is painted: its `--chart-key-color`, resolved. */
function keyColor(el: Element): string {
  const s = el.ownerDocument.defaultView!.getComputedStyle(el);
  return s.getPropertyValue("--chart-key-color").trim() || s.backgroundColor;
}

/** A key's width on the page (legend.css). */
function keySize(key: Element | null): number {
  if (!key) return 0;
  if (key.classList.contains("chart__key--line")) return 12;
  if (key.classList.contains("chart__key--point")) return 8;
  return 10;
}

/** A legend key as the page draws it: a short line, a square, a dot, or a square's outline. */
function drawKey(
  el: (name: string, attrs?: Record<string, string | number>) => Element,
  key: Element,
  color: ColorReader,
  lineHeight: number,
): Element {
  const paint = color(keyColor(key))?.hex ?? "#808080";
  const middle = lineHeight / 2;
  if (key.classList.contains("chart__key--line")) {
    return el("rect", { x: 0, y: round(middle - 1), width: 12, height: 2, rx: 1, fill: paint });
  }
  if (key.classList.contains("chart__key--point")) {
    return el("circle", { cx: 4, cy: round(middle), r: 4, fill: paint });
  }
  if (key.classList.contains("chart__key--hollow")) {
    return el("rect", {
      x: 0.75,
      y: round(middle - 4.25),
      width: 8.5,
      height: 8.5,
      rx: 1.5,
      fill: "none",
      stroke: paint,
      "stroke-width": 1.5,
    });
  }
  return el("rect", { x: 0, y: round(middle - 5), width: 10, height: 10, rx: 2, fill: paint });
}

/** The colour the chart sits on: its `--chart-surface`, read off a sample inside it. */
function surfaceOf(figure: Element, color: ColorReader): string {
  const doc = figure.ownerDocument;
  const sample = figure.appendChild(doc.createElement("span"));
  sample.style.setProperty("position", "absolute");
  sample.style.setProperty("background-color", "var(--chart-surface)");
  try {
    const value = doc.defaultView!.getComputedStyle(sample).backgroundColor;
    const paint = color(value);
    return paint && paint.alpha > 0 ? paint.hex : "#ffffff";
  } finally {
    sample.remove();
  }
}

/** Measures a run of text in its font, on a canvas; estimated where there is none (a test's DOM). */
function measurer(doc: Document) {
  let context: CanvasRenderingContext2D | null | undefined;
  return (content: string, type: Type) => {
    if (context === undefined) {
      try {
        context = doc.createElement("canvas").getContext("2d");
      } catch {
        context = null;
      }
    }
    if (!context) return content.length * type.size * 0.55;
    context.font = `${type.weight} ${type.size}px ${type.family}`;
    return context.measureText(content).width;
  };
}
