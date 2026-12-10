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
import type { ChartCurve, ChartDatum, ChartIndexType, ChartValueFormat } from "../types.js";

export interface ChartSpecBase {
  data: readonly ChartDatum[];
  /** Plot height in px. The frame's box already has it before this runs. */
  height: number;
  valueFormat?: ChartValueFormat;
  locale?: string;
  /** Hover readouts. They only ever repeat what the table view holds. */
  tooltip?: boolean;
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
export const holder = (instance: unknown) => instance as UnovisContainer;

/** Unovis' constructor and `setConfig` take the same object; this only narrows the type. */
export const build_ = (config: Record<string, unknown>) => config as never;

export const CURVES: Record<ChartCurve, `${CurveType}`> = {
  linear: "linear",
  monotone: "monotoneX",
  step: "step",
};

export const duration = () => (prefersReducedMotion() ? 0 : CHART_MARKS.duration);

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
