/**
 * A chart's plot as an SVG file of its own: for a reader to download, and for
 * Figma, whose chart components are built from it.
 *
 * The plot on the page leans on the page: its paint comes from stylesheets
 * (Unovis' hashed classes, `vis.css`, the theme's tokens) and its text from
 * webfonts, baselines and anchors the browser works out. None of that travels
 * with a copy of its markup. `serializeChartSvg` writes everything down
 * instead: each element's paint as the browser computed it, in plain sRGB, and
 * each line of text at the point the browser drew it, with no `dy`, baseline
 * shift or `tspan` left to work out again. Hidden elements are left out, and
 * the canvas grows to hold whatever the plot draws past its edges (an axis'
 * labels).
 *
 * With `tokens`, each element is also named, in its `id`, by the design tokens
 * its paint and type come from: `fill:--color-chart-1 stroke:--color-surface-primary`,
 * `fill:--color-content-secondary font-size:--type-size-caption font-weight:--type-weight-body-emphasis`.
 * Text always names its weight, as a number where no token has it, because
 * Figma's import misreads weights.
 * Figma names an imported SVG's layers by their ids, so the names are how the
 * paint is bound back to Figma's variables, and a chart drawn in one theme
 * follows every theme there. The ids repeat, so that SVG is for import, not
 * for a page.
 *
 * Which token a paint came from isn't something a browser says: the computed
 * value is a colour, and two tokens can share one. So it is found out. A copy
 * of the plot is laid out beside it, offscreen, under the same stylesheets;
 * each colour token is changed on the copy in turn, and every paint that
 * changes with it came from it. A paint that isn't the token's own colour (a
 * mix of two, or of one and the surface) keeps its colour and gets no name.
 * Type is named by value (`attribute`). The chart on the page is never
 * touched.
 */
import { CHART_BRAND_PALETTE_CLASS } from "../frame.js";
import { BRAND_SLOTS, CHART_SLOTS } from "../series.js";

const SVG_NS = "http://www.w3.org/2000/svg";

export interface SerializeChartSvgOptions {
  /**
   * Name each element, in its `id`, by the tokens its paint and type come
   * from, for a design tool to bind them (Figma names layers by id).
   */
  tokens?: boolean;
}

/**
 * The colour tokens a chart paints with: its palette and scales, the surface
 * and the text colours. Made when asked for: built at the top of the module,
 * a bundler would keep it in every page that imports charts-core.
 *
 * A chart in the brand palette re-points its slots and sequential steps at the
 * brand tokens on its root, so a mark painted with a slot changes with both.
 * Its list names the brand tokens in the first four slots' place and the
 * categorical slots after them, so each mark has one.
 */
const colorTokens = (brand: boolean) => [
  ...(brand
    ? Array.from({ length: CHART_SLOTS }, (_, i) =>
        i < BRAND_SLOTS ? `--color-chart-brand-${i + 1}` : `--color-chart-${i + 1}`,
      )
    : Array.from({ length: CHART_SLOTS }, (_, i) => `--color-chart-${i + 1}`)),
  "--color-chart-other",
  "--color-chart-brand",
  "--color-chart-grid",
  "--color-chart-axis",
  ...Array.from({ length: 7 }, (_, i) => `--color-chart-${brand ? "brand-seq" : "seq"}-${i + 1}`),
  ...Array.from({ length: 9 }, (_, i) => `--color-chart-div-${i + 1}`),
  "--color-surface-primary",
  "--color-content-primary",
  "--color-content-secondary",
  "--color-content-tertiary",
];
/** The type tokens its text is set in. */
const SIZE_TOKENS = ["--type-size-caption", "--type-size-body-small", "--type-size-body-medium"];
const WEIGHT_TOKENS = [
  "--type-weight-body-default",
  "--type-weight-body-emphasis",
  "--type-weight-body-strong",
];

const SHAPES = new Set(["path", "rect", "line", "circle", "ellipse", "polygon", "polyline"]);
/** Elements that define rather than draw. They are kept, with their ids, which other elements reference. */
const DEFINITIONS = new Set([
  "defs",
  "clipPath",
  "mask",
  "pattern",
  "linearGradient",
  "radialGradient",
]);
/**
 * Whether an element is, or is inside, a definition. By name, walking up: a
 * selector for `clipPath` depends on how an engine cases SVG's names.
 */
const defined = (el: Element) => {
  for (let at: Element | null = el; at && at.localName !== "svg"; at = at.parentElement) {
    if (DEFINITIONS.has(at.localName)) return true;
  }
  return false;
};
/** What a copied element keeps of its own attributes; its paint is written fresh. */
const GEOMETRY = new Set([
  "d",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "fx",
  "fy",
  "width",
  "height",
  "points",
  "transform",
  "offset",
  "clip-path",
  "mask",
  "clipPathUnits",
  "maskUnits",
  "maskContentUnits",
  "gradientUnits",
  "gradientTransform",
  "spreadMethod",
  "patternUnits",
  "patternContentUnits",
  "patternTransform",
  "preserveAspectRatio",
  "href",
]);

type Named = "fill" | "stroke" | "font-size" | "font-weight";

/** What the browser computed for an element, read before anything is changed. */
interface Computed {
  hidden: boolean;
  opacity: number;
  clipPath: string;
  fill: string;
  fillOpacity: number;
  stroke: string;
  strokeOpacity: number;
  strokeWidth: number;
  dash: string;
  cap: string;
  join: string;
  paintOrder: string;
  stopColor: string;
  stopOpacity: number;
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  fontStyle: string;
}

/** One line of text, at the point the browser drew it. */
interface TextRun {
  text: string;
  x: number;
  y: number;
  anchor: string;
  /** The centre of the box the browser drew it in. */
  centre: [number, number] | null;
  computed: Computed;
  names: Map<Named, string>;
}

const round = (n: number) => Math.round(n * 100) / 100;
/** Geometry to a hundredth of a pixel: what a screen shows, at a fraction of the size. */
const short = (value: string) =>
  value.replace(/-?\d*\.\d{3,}(?:e-?\d+)?/gi, (n) => String(round(Number(n))));

/**
 * The chart's plot as a standalone SVG document. `root` is the chart's figure,
 * its plot box, or the plot's `<svg>`. It must be on the page: the paint and
 * the text positions are read from its layout.
 */
export function serializeChartSvg(root: Element, options: SerializeChartSvgOptions = {}): string {
  const svg =
    root.localName === "svg"
      ? (root as SVGSVGElement)
      : (root.querySelector<SVGSVGElement>(".chart__plot svg, .sparkline__plot svg") ??
        root.querySelector<SVGSVGElement>("svg"));
  const parent = svg?.parentElement;
  if (!svg || !parent?.parentNode) throw new Error("serializeChartSvg: no plot on the page");

  // The copy, laid out beside the chart under every rule the chart is under:
  // its root (where `.chart` sets the `--vis-*` variables from the tokens) and
  // each box down to the plot are copied bare, so descendant selectors still
  // match, and the plot is copied whole.
  const host = parent.closest(".chart, .sparkline") ?? parent;
  const shell = host.cloneNode(false) as HTMLElement;
  let inner: Element = shell;
  const chain: Element[] = [];
  for (let box: Element | null = parent; box && box !== host; box = box.parentElement) {
    chain.unshift(box);
  }
  for (const box of chain) inner = inner.appendChild(box.cloneNode(false) as Element);
  const copy = inner.appendChild(svg.cloneNode(true)) as SVGSVGElement;
  for (const [name, value] of [
    ["position", "fixed"],
    ["left", "-100000px"],
    ["top", "0"],
    ["pointer-events", "none"],
  ]) {
    shell.style.setProperty(name!, value!);
  }
  host.parentNode!.insertBefore(shell, host.nextSibling);
  try {
    return write(copy, shell, options);
  } finally {
    shell.remove();
  }
}

function write(copy: SVGSVGElement, shell: HTMLElement, options: SerializeChartSvgOptions): string {
  const doc = copy.ownerDocument;
  const view = doc.defaultView!;
  const color = colorReader(doc);
  const live = (el: Element) => view.getComputedStyle(el);

  // Everything as the browser computed it, before anything changes: taking a
  // class off a group changes what its children inherit.
  const computed = new Map<Element, Computed>();
  for (const el of copy.querySelectorAll("*")) computed.set(el, read(live(el), el));
  const hidden = (el: Element): boolean => {
    for (let at: Element | null = el; at && at !== copy; at = at.parentElement) {
      if (computed.get(at)?.hidden) return true;
    }
    return false;
  };
  const drawn = [...computed.keys()].filter((el) => !defined(el) && !hidden(el));
  const shapes = drawn.filter((el) => SHAPES.has(el.localName));
  const texts = drawn.filter((el): el is SVGTextElement => el.localName === "text");

  // Each line of text where it was drawn: the start of its first glyph, moved
  // along by its anchor, on its baseline.
  const runs = new Map<SVGTextElement, { part: SVGTextContentElement; run: TextRun }[]>();
  for (const text of texts) {
    const lines = [...text.querySelectorAll<SVGTSpanElement>("tspan")].filter(
      (t) => !t.querySelector("tspan"),
    );
    const list = [];
    for (const part of lines.length ? lines : [text]) {
      const content = (part.textContent ?? "").replace(/\s+/g, " ").trim();
      if (!content) continue;
      const c = computed.get(part) ?? read(live(part), part);
      const anchor = live(part).textAnchor || "start";
      const start = startOf(part);
      if (!start) continue;
      const shift = anchor === "middle" ? start.length / 2 : anchor === "end" ? start.length : 0;
      list.push({
        part,
        run: {
          text: content,
          x: round(start.x + shift),
          y: round(start.y),
          anchor,
          centre: centreOf(part),
          computed: c,
          names: new Map<Named, string>(),
        },
      });
    }
    runs.set(text, list);
  }

  // Which token each paint came from.
  const names = new Map<Element, Map<Named, string>>();
  if (options.tokens) {
    const targets: Target[] = shapes.map((el) => {
      const own = new Map<Named, string>();
      names.set(el, own);
      return { style: live(el), text: false, names: own };
    });
    for (const list of runs.values()) {
      for (const { part, run } of list)
        targets.push({ style: live(part), text: true, names: run.names });
    }
    attribute(shell, targets, color);
  }

  // Write it out: hidden elements gone, every element's own attributes down
  // to its geometry, its paint written in.
  for (const [el, c] of computed) if (c.hidden && el.isConnected && !defined(el)) el.remove();
  for (const attr of [...copy.attributes]) {
    if (attr.name !== "width" && attr.name !== "height") copy.removeAttribute(attr.name);
  }
  for (const [el, c] of computed) {
    if (!el.isConnected) continue;
    const definition = defined(el);
    const keep = [...el.attributes].filter(
      (a) => GEOMETRY.has(a.localName) || (a.localName === "id" && definition),
    );
    for (const attr of [...el.attributes]) el.removeAttribute(attr.name);
    for (const attr of keep)
      el.setAttribute(attr.name, attr.name === "href" ? attr.value : short(attr.value));
    if (c.opacity < 1) el.setAttribute("opacity", String(round(c.opacity)));
    if (!el.hasAttribute("clip-path") && c.clipPath.startsWith("url(")) {
      el.setAttribute("clip-path", c.clipPath.replace(/"/g, ""));
    }
    if (el.localName === "stop") {
      const stop = color(c.stopColor);
      el.setAttribute("stop-color", stop?.hex ?? "#000000");
      el.setAttribute("stop-opacity", String(round((stop?.alpha ?? 1) * c.stopOpacity)));
    }
    if (SHAPES.has(el.localName) && !definition) {
      writePaint(el, c, color, el.localName === "line");
      // A shape that paints nothing (a hover target, an empty track) is left out.
      if (el.getAttribute("fill") === "none" && !el.hasAttribute("stroke")) {
        el.remove();
        continue;
      }
    }
    const own = names.get(el);
    if (own?.size) el.setAttribute("id", label(own));
  }
  for (const [text, list] of runs) {
    if (!text.isConnected) continue;
    const transform = text.getAttribute("transform");
    const out = list.map(({ run }) => textElement(doc, run, color, options.tokens ?? false));
    if (out.length === 1 && !transform) text.replaceWith(out[0]!);
    else {
      const group = doc.createElementNS(SVG_NS, "g");
      if (transform) group.setAttribute("transform", transform);
      group.append(...out);
      text.replaceWith(group);
    }
    // A baseline shift (`dominant-baseline` on a tspan, as Unovis' axes set
    // it) moves the glyphs but not the start position the browser reports.
    // So each line is moved onto the box it was drawn in.
    list.forEach(({ run }, i) => {
      const now = run.centre && centreOf(out[i]!);
      if (!now) return;
      out[i]!.setAttribute("x", String(round(run.x + run.centre![0] - now[0])));
      out[i]!.setAttribute("y", String(round(run.y + run.centre![1] - now[1])));
    });
  }
  for (const el of copy.querySelectorAll("filter")) el.remove();
  // The definitions' ids are Unovis' hashes, and a page holding the chart
  // holds them too: an exported copy put on it would reach for the chart's.
  const ids = new Map<string, string>();
  for (const el of copy.querySelectorAll("[id]")) {
    if (!defined(el)) continue;
    const id = `chart-${el.localName.toLowerCase()}-${ids.size + 1}`;
    ids.set(el.id, id);
    el.id = id;
  }
  for (const el of copy.querySelectorAll("*")) {
    for (const attr of ["clip-path", "mask", "fill", "stroke", "href"]) {
      const value = el.getAttribute(attr);
      const ref = value && /^url\(#(.+)\)$|^#(.+)$/.exec(value);
      const to = ref && ids.get(ref[1] ?? ref[2]!);
      if (to) el.setAttribute(attr, value!.startsWith("#") ? `#${to}` : `url(#${to})`);
    }
  }
  for (const el of [...copy.querySelectorAll("g, defs")].reverse()) {
    if (!el.hasChildNodes()) el.remove();
  }

  // The canvas: the plot's box, grown to whatever is drawn past its edges.
  const width = Number(copy.getAttribute("width")) || 0;
  const height = Number(copy.getAttribute("height")) || 0;
  let [x0, y0, x1, y1] = [0, 0, width, height];
  try {
    const box = copy.getBBox();
    if (box.width && box.height) {
      x0 = Math.min(x0, Math.floor(box.x));
      y0 = Math.min(y0, Math.floor(box.y));
      x1 = Math.max(x1, Math.ceil(box.x + box.width));
      y1 = Math.max(y1, Math.ceil(box.y + box.height));
    }
  } catch {
    // Not laid out (a test's DOM): the plot's own box.
  }
  copy.setAttribute("width", String(x1 - x0));
  copy.setAttribute("height", String(y1 - y0));
  copy.setAttribute("viewBox", `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
  return new view.XMLSerializer().serializeToString(copy);
}

function read(s: CSSStyleDeclaration, el: Element): Computed {
  const name = el.localName;
  return {
    hidden:
      s.display === "none" ||
      s.visibility === "hidden" ||
      s.visibility === "collapse" ||
      (s.opacity !== "" && Number(s.opacity) === 0) ||
      name === "style" ||
      name === "title" ||
      name === "desc" ||
      name === "foreignObject",
    opacity: Number(s.opacity || 1),
    clipPath: s.getPropertyValue("clip-path"),
    fill: s.getPropertyValue("fill"),
    fillOpacity: Number(s.getPropertyValue("fill-opacity") || 1),
    stroke: s.getPropertyValue("stroke"),
    strokeOpacity: Number(s.getPropertyValue("stroke-opacity") || 1),
    strokeWidth: parseFloat(s.getPropertyValue("stroke-width")) || 0,
    dash: s.getPropertyValue("stroke-dasharray"),
    cap: s.getPropertyValue("stroke-linecap"),
    join: s.getPropertyValue("stroke-linejoin"),
    paintOrder: s.getPropertyValue("paint-order"),
    stopColor: s.getPropertyValue("stop-color"),
    stopOpacity: Number(s.getPropertyValue("stop-opacity") || 1),
    fontFamily: s.fontFamily,
    fontSize: parseFloat(s.fontSize) || 0,
    fontWeight: s.fontWeight,
    fontStyle: s.fontStyle,
  };
}

/** The centre of the box a piece of text was drawn in, in its text's own space; null where nothing is laid out. */
function centreOf(el: SVGGraphicsElement): [number, number] | null {
  try {
    const box = el.getBBox();
    return box.width || box.height ? [box.x + box.width / 2, box.y + box.height / 2] : null;
  } catch {
    return null;
  }
}

/**
 * Where a piece of text starts, and how long it runs: where the browser laid
 * its first glyph. Null when it laid out none. With no layout to ask (a test's
 * DOM), it is where the markup put it.
 */
function startOf(el: SVGTextContentElement): { x: number; y: number; length: number } | null {
  if (typeof el.getStartPositionOfChar !== "function") {
    const at = (name: string) => {
      for (
        let node: Element | null = el;
        node && node.localName !== "svg";
        node = node.parentElement
      ) {
        const value = node.getAttribute(name);
        if (value !== null) return parseFloat(value) || 0;
      }
      return 0;
    };
    return { x: at("x"), y: at("y"), length: 0 };
  }
  try {
    if (el.getNumberOfChars() === 0) return null;
    const start = el.getStartPositionOfChar(0);
    return { x: start.x, y: start.y, length: el.getComputedTextLength() };
  } catch {
    return null;
  }
}

/** A shape's fill and stroke as the browser drew them. */
function writePaint(el: Element, c: Computed, color: ColorReader, line: boolean) {
  const fill = line ? null : color(c.fill);
  if (fill && fill.alpha > 0) {
    el.setAttribute("fill", fill.hex);
    const alpha = round(fill.alpha * c.fillOpacity);
    if (alpha < 1) el.setAttribute("fill-opacity", String(alpha));
  } else
    el.setAttribute("fill", !line && c.fill.startsWith("url(") ? c.fill.replace(/"/g, "") : "none");
  const stroke = color(c.stroke);
  if (!stroke || stroke.alpha === 0 || c.strokeWidth === 0) return;
  el.setAttribute("stroke", stroke.hex);
  el.setAttribute("stroke-width", String(round(c.strokeWidth)));
  const alpha = round(stroke.alpha * c.strokeOpacity);
  if (alpha < 1) el.setAttribute("stroke-opacity", String(alpha));
  if (c.dash && c.dash !== "none") {
    el.setAttribute(
      "stroke-dasharray",
      c.dash
        .split(/[\s,]+/)
        .map((d) => String(round(parseFloat(d))))
        .join(" "),
    );
  }
  if (c.cap && c.cap !== "butt") el.setAttribute("stroke-linecap", c.cap);
  if (c.join && c.join !== "miter") el.setAttribute("stroke-linejoin", c.join);
  if (c.paintOrder && c.paintOrder !== "normal") el.setAttribute("paint-order", c.paintOrder);
}

/** One run of text as an element of its own. */
function textElement(doc: Document, run: TextRun, color: ColorReader, tokens: boolean) {
  const el = doc.createElementNS(SVG_NS, "text");
  if (tokens && run.names.size) el.setAttribute("id", label(run.names));
  el.setAttribute("x", String(run.x));
  el.setAttribute("y", String(run.y));
  if (run.anchor !== "start") el.setAttribute("text-anchor", run.anchor);
  const c = run.computed;
  el.setAttribute("font-family", c.fontFamily);
  el.setAttribute("font-size", String(round(c.fontSize)));
  el.setAttribute("font-weight", c.fontWeight);
  if (c.fontStyle && c.fontStyle !== "normal") el.setAttribute("font-style", c.fontStyle);
  writePaint(el, c, color, false);
  el.textContent = run.text;
  return el;
}

/** `fill:--color-chart-1 stroke:--color-surface-primary`, in a fixed order. */
function label(names: Map<Named, string>) {
  return (["fill", "stroke", "font-size", "font-weight"] as const)
    .filter((n) => names.has(n))
    .map((n) => `${n}:${names.get(n)}`)
    .join(" ");
}

interface Target {
  /** Live: read again after each token changes. */
  style: CSSStyleDeclaration;
  /** Text has type to name as well as paint. */
  text: boolean;
  names: Map<Named, string>;
}

/** A colour no theme sets, so a paint that takes it came from the token changed. */
const PROBE = "rgb(3, 7, 11)";

/**
 * Finds which token each target's paint and type came from.
 *
 * Paint: each colour token is set on the copy's root to a colour no theme
 * uses, and every paint that changes with it came from it. A paint is named
 * by a token only when that token alone changed it and it is the token's own
 * colour (an alpha aside), so a mix is never taken for one of its parts. Two
 * tokens can share a colour, so a colour alone could never say which.
 *
 * Type: Unovis sets an axis' font from numbers charts-core reads out of the
 * theme, so no stylesheet links its text to a token. The type tokens' values
 * differ from one another, though, so text is named by the token whose value
 * it has, when exactly one does.
 */
function attribute(shell: HTMLElement, targets: Target[], color: ColorReader) {
  const paints = ["fill", "stroke"] as const;
  const base = targets.map((t) => paints.map((p) => t.style.getPropertyValue(p)));
  const hits = targets.map(() => paints.map(() => [] as string[]));
  for (const token of colorTokens(shell.classList.contains(CHART_BRAND_PALETTE_CLASS))) {
    const previous = shell.style.getPropertyValue(token);
    const priority = shell.style.getPropertyPriority(token);
    shell.style.setProperty(token, PROBE, "important");
    targets.forEach((t, ti) => {
      paints.forEach((p, pi) => {
        if (t.style.getPropertyValue(p) !== base[ti]![pi]) hits[ti]![pi]!.push(token);
      });
    });
    if (previous) shell.style.setProperty(token, previous, priority);
    else shell.style.removeProperty(token);
  }

  // Each token's own value, read off a sample.
  const sample = shell.appendChild(shell.ownerDocument.createElement("span"));
  const sampled = shell.ownerDocument.defaultView!.getComputedStyle(sample);
  const own = (token: string, prop: "color" | "font-size" | "font-weight") => {
    sample.style.setProperty(prop, `var(${token})`);
    const value = sampled.getPropertyValue(prop);
    sample.style.removeProperty(prop);
    return value;
  };
  targets.forEach((t, ti) => {
    paints.forEach((p, pi) => {
      const found = hits[ti]![pi]!;
      if (found.length !== 1) return;
      const value = color(base[ti]![pi]!);
      if (value && value.hex === color(own(found[0]!, "color"))?.hex) t.names.set(p, found[0]!);
    });
  });
  for (const [prop, tokens] of [
    ["font-size", SIZE_TOKENS],
    ["font-weight", WEIGHT_TOKENS],
  ] as const) {
    const values = tokens.map((token) => [token, own(token, prop)] as const);
    for (const t of targets) {
      if (!t.text) continue;
      const matches = values.filter(([, v]) => v && v === t.style.getPropertyValue(prop));
      if (matches.length === 1) t.names.set(prop, matches[0]![0]);
      // A weight is the one thing Figma's import gets wrong (600 comes in
      // bold), so text always says its weight: by token, or failing one, by
      // number.
      else if (prop === "font-weight") t.names.set(prop, t.style.getPropertyValue(prop));
    }
  }
  sample.remove();
}

export type ColorReader = (value: string) => { hex: string; alpha: number } | null;

/**
 * Reads a computed colour as sRGB hex and an alpha. `rgb()` is read as is;
 * anything else a browser may compute (`color(srgb …)`, `oklab(…)` from a
 * `color-mix`) is painted on a pixel and read back.
 */
export function colorReader(doc: Document): ColorReader {
  let context: CanvasRenderingContext2D | null | undefined;
  const hex = (n: number) =>
    Math.round(Math.min(255, Math.max(0, n)))
      .toString(16)
      .padStart(2, "0");
  return (value) => {
    if (!value || value === "none" || value === "transparent" || value.startsWith("url(")) {
      return null;
    }
    const rgb =
      /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(value);
    if (rgb) {
      const a = rgb[4] ?? "1";
      const alpha = a.endsWith("%") ? parseFloat(a) / 100 : Number(a);
      return { hex: `#${hex(+rgb[1]!)}${hex(+rgb[2]!)}${hex(+rgb[3]!)}`, alpha };
    }
    if (context === undefined) {
      try {
        const canvas = doc.createElement("canvas");
        canvas.width = canvas.height = 1;
        context = canvas.getContext("2d", { willReadFrequently: true });
      } catch {
        context = null;
      }
    }
    if (!context) return null;
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = "#000";
    context.fillStyle = value;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
    return { hex: `#${hex(r!)}${hex(g!)}${hex(b!)}`, alpha: round(a! / 255) };
  };
}
