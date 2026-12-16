/**
 * What every renderer shares: the slice of Unovis' API they call, the spec
 * fields every chart takes, and the motion rules.
 *
 * Internal to charts-core. Renderers import it; `src/index.ts` does not export
 * it.
 */
import type { CurveType } from "@unovis/ts/types/curve";

import { CHART_MARKS } from "../marks.js";
import { prefersReducedMotion } from "../motion.js";
import type {
  ChartCurve,
  ChartDatum,
  ChartIndexType,
  ChartPalette,
  ChartValueFormat,
} from "../types.js";

export interface ChartSpecBase {
  data: readonly ChartDatum[];
  /**
   * The palette the chart's frame colours it in. The root's class does the
   * colouring, so only a chart that folds its categories to the palette's
   * size (a donut, a waffle) reads it. Default "categorical".
   */
  palette?: ChartPalette;
  /** Plot height in px. The frame's box already has it before this runs. */
  height: number;
  valueFormat?: ChartValueFormat;
  locale?: string;
  /** Hover readouts. They only ever repeat what the table view holds. */
  tooltip?: boolean;
  /**
   * Charts with an index axis and a readout (line, area, bar, composed,
   * candlestick) that share an id read out the same index value together:
   * see `interaction/sync.ts`. Other kinds ignore it.
   */
  syncId?: string;
}

/**
 * The slice of Unovis' API the renderers call, written out.
 *
 * Unovis 1.8.1's declaration files import their own siblings without file
 * extensions, which `moduleResolution: "nodenext"` (this repo's default, and
 * many consumers') cannot follow, so there its classes reach TypeScript
 * without the members they inherit: no `setConfig`, no `destroy`. charts-core
 * itself now compiles with bundler resolution, which follows them, because
 * its own components (src/custom/) subclass those classes. These narrow types
 * predate that and still hold. Nothing here is exported, so none of it reaches
 * a consumer's types.
 */
export interface UnovisPart {
  setConfig(config: never): void;
  /** Draw again with the scales the container last gave it. */
  render(duration?: number): void;
  destroy(): void;
}
export interface UnovisContainer {
  updateContainer(config: never, preventRender?: boolean): void;
  setData(data: never, preventRender?: boolean): void;
  render(duration?: number): void;
  destroy(): void;
}
export const part = (instance: unknown) => instance as UnovisPart;
/**
 * A Unovis container that never draws while its plot is out of the document.
 *
 * React removes a page's DOM before it runs the effects that destroy its
 * charts. A resize Unovis noticed as the plot left schedules a draw for the
 * next frame, and if that frame comes before the effects, it draws into the
 * detached plot, where nothing has a computed style: every tick label measures
 * 0px and is written `dy="NaNem"`, which the browser logs as an error. The
 * draw is skipped; the destroy follows. A plot put back into the document is
 * resized, so Unovis draws it again then.
 *
 * `_preRender` and `_render` are what the container's scheduled frame calls
 * (Unovis 1.8.1, pinned exactly).
 */
export function holder(instance: unknown): UnovisContainer {
  const container = instance as UnovisContainer & {
    svg: { node(): Element | null };
    _preRender(): void;
    _render(duration?: number): void;
  };
  const preRender = container._preRender.bind(container);
  const render = container._render.bind(container);
  const attached = () => container.svg.node()?.isConnected === true;
  container._preRender = () => {
    if (attached()) preRender();
  };
  container._render = (duration) => {
    if (attached()) render(duration);
  };
  return container;
}

/** Unovis' constructor and `setConfig` take the same object; this only narrows the type. */
export const build_ = (config: Record<string, unknown>) => config as never;

export const CURVES: Record<ChartCurve, `${CurveType}`> = {
  linear: "linear",
  monotone: "monotoneX",
  step: "step",
};

let still = false;

export const duration = () => (still || prefersReducedMotion() ? 0 : CHART_MARKS.duration);

/**
 * Run `draw` with `duration()` at 0: a zoomed chart's new range is drawn at
 * once, since sliding marks between two ranges of rows only smears them.
 */
export function withoutMotion(draw: () => void): void {
  still = true;
  try {
    draw();
  } finally {
    still = false;
  }
}

/**
 * The first frame is drawn at once; only updates animate.
 *
 * A chart mounts straight after hydration, where its box has sat empty at its
 * final height. Growing the bars in from zero there reads as the page still
 * loading, and it is also invisible to every "wait for animations" check (d3
 * transitions are not Web Animations), so a screenshot or an axe run could
 * catch it mid-way. Data changes after that still move, unless motion is
 * reduced.
 */
export const FIRST_FRAME = { duration: 0 };

/** How each row is placed along the index: by position for categories, by value otherwise. */
export function indexAccessor(type: ChartIndexType, index: string, data: readonly ChartDatum[]) {
  if (type === "category") {
    const positions = new Map(data.map((row, i) => [row, i]));
    return (d: ChartDatum) => positions.get(d) ?? 0;
  }
  if (type === "date") return (d: ChartDatum) => (d[index] as Date).getTime();
  return (d: ChartDatum) => d[index] as number;
}

/** What `crosshairRowAt` reads off a Unovis Crosshair once its container has drawn it. */
interface DrawnCrosshair {
  element?: SVGGraphicsElement;
  xScale?: { (value: number): number; range(): number[] };
  yScale?: { range(): number[] };
}

/**
 * The row a snapping crosshair picks at `point`: the one nearest along x, as
 * Unovis' own `snapToData` finds it. Read from the point, not from the
 * crosshair's last move, which Unovis takes in an animation frame: a tap
 * clicks before that frame has run. Undefined off the plot; null where it
 * can't tell (nothing drawn, or no layout, as in a test's DOM).
 */
export function crosshairRowAt(
  crosshair: unknown,
  data: readonly ChartDatum[],
  x: (d: ChartDatum) => number,
  point: { clientX: number; clientY: number },
): number | undefined | null {
  const { element, xScale, yScale } = (crosshair ?? {}) as DrawnCrosshair;
  const ctm = element?.getScreenCTM?.();
  if (!ctm || !xScale || !yScale || !data.length) return null;
  const at = new DOMPoint(point.clientX, point.clientY).matrixTransform(ctm.inverse());
  const within = (range: number[], v: number) => v >= Math.min(...range) && v <= Math.max(...range);
  if (!within(xScale.range(), at.x) || !within(yScale.range(), at.y)) return undefined;
  let nearest: number | undefined;
  let distance = Infinity;
  data.forEach((d, i) => {
    const gap = Math.abs(xScale(x(d)) - at.x);
    if (gap < distance) [nearest, distance] = [i, gap];
  });
  return nearest;
}
