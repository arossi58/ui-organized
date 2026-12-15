/**
 * The brush strip under a zoomable chart's plot: every row's first series as
 * a faint overview, and Unovis' Brush over it, whose handles and selection
 * set the range.
 *
 * Its x is a row's position, 0 to the last row, so a selection snaps to whole
 * rows (`fitSpan`). It lines up with the plot above by taking the plot's own
 * left and right margins (`align`).
 *
 * It lives in the plot box, which is `aria-hidden`, so its handles cannot take
 * focus: nothing focusable may sit in a hidden subtree, and Unovis' Brush has
 * no keyboard handling of its own. The keyboard's way to the same ranges is
 * the focus surface's `+`, `-`, `0` and arrows, and the Reset zoom button.
 */
import { XYContainer } from "@unovis/ts/containers/xy-container";
import { Area } from "@unovis/ts/components/area";
import { Line } from "@unovis/ts/components/line";
import { Brush } from "@unovis/ts/components/brush";

import type { ChartDatum } from "../types.js";
import { fitSpan, sameSpan, type ZoomSpan } from "./range.js";

/** The strip's own height, under an 8px gap: `ZOOM_STRIP_HEIGHT` in all. */
export const STRIP_PLOT_HEIGHT = 40;
export const STRIP_GAP = 8;

export interface ZoomStripConfig {
  /** Every row the range is chosen from. */
  rows: readonly ChartDatum[];
  /** The overview's value at each row; absent draws no overview. */
  value?: (row: ChartDatum) => number | undefined;
  /** The overview's colour, a `var(--color-chart-*)`. */
  colorVar: string;
  /** The rows shown above. */
  span: ZoomSpan;
  /** The plot's margins, so the strip's ends sit under the plot's. */
  margin: { left: number; right: number };
  /** The brush asks for a span: while it moves (`done` false), and once let go. */
  onSpan(span: ZoomSpan, done: boolean): void;
}

export interface ZoomStrip {
  update(config: ZoomStripConfig): void;
  destroy(): void;
}

interface Container {
  updateContainer(config: unknown, preventRender?: boolean): void;
  setData(data: unknown, preventRender?: boolean): void;
  render(duration?: number): void;
  destroy(): void;
}
interface Part {
  setConfig(config: unknown): void;
}

export function createZoomStrip(element: HTMLElement, first: ZoomStripConfig): ZoomStrip {
  let config = first;
  /** A gesture is under way: the strip is left alone until it ends. */
  let dragging = false;
  /** What the gesture last asked for, so a move within one row asks nothing. */
  let asked: ZoomSpan = first.span;
  /** The config that arrived during a gesture, applied once it ends. */
  let waiting: ZoomStripConfig | null = null;

  const x = (_: ChartDatum, i: number) => i;
  const count = () => config.rows.length;
  const spanOf = (selection: [number, number] | undefined) =>
    selection ? fitSpan(selection, count()) : config.span;

  const overviewConfig = () => ({
    x,
    y: config.value ?? (() => undefined),
    color: config.colorVar,
    curveType: "linear",
  });
  const area = new Area<ChartDatum>({ ...overviewConfig(), opacity: 0.16 } as never);
  const line = new Line<ChartDatum>({ ...overviewConfig(), lineWidth: 1 } as never);
  const brushConfig = () => ({
    selection: [config.span[0], config.span[1]] as [number, number],
    draggable: true,
    handleWidth: 6,
    // Two rows at least: one step between the ends.
    selectionMinLength: 1,
    onBrushStart(selection: [number, number] | undefined, _: unknown, user: boolean) {
      if (user) dragging = true;
      void selection;
    },
    onBrush(selection: [number, number] | undefined, _: unknown, user: boolean) {
      if (!user) return;
      const next = spanOf(selection);
      if (sameSpan(next, asked)) return;
      asked = next;
      config.onSpan(next, false);
    },
    onBrushEnd(selection: [number, number] | undefined, _: unknown, user: boolean) {
      if (!user) return;
      dragging = false;
      const next = spanOf(selection);
      asked = next;
      config.onSpan(next, true);
      // Snap the brush to the whole rows asked for, or to what arrived meanwhile.
      const latest = waiting ?? { ...config, span: next };
      waiting = null;
      apply(latest);
    },
  });
  const brush = new Brush<ChartDatum>(brushConfig() as never);

  element.style.boxSizing = "border-box";
  element.style.height = `${STRIP_PLOT_HEIGHT + STRIP_GAP}px`;
  element.style.paddingTop = `${STRIP_GAP}px`;

  const containerConfig = () => ({
    height: STRIP_PLOT_HEIGHT,
    duration: 0,
    margin: { top: 0, bottom: 0, left: config.margin.left, right: config.margin.right },
    padding: { top: 2, bottom: 0 },
    xDomain: [0, Math.max(count() - 1, 1)],
    components: [area, line, brush],
  });
  const container = new XYContainer<ChartDatum>(
    element,
    containerConfig() as never,
    config.rows as ChartDatum[],
  ) as unknown as Container;

  function apply(next: ZoomStripConfig) {
    config = next;
    asked = next.span;
    (area as unknown as Part).setConfig({ ...overviewConfig(), opacity: 0.16 });
    (line as unknown as Part).setConfig({ ...overviewConfig(), lineWidth: 1 });
    (brush as unknown as Part).setConfig(brushConfig());
    container.updateContainer(containerConfig(), true);
    container.setData(config.rows, false);
  }

  return {
    update(next) {
      if (dragging) waiting = next;
      else apply(next);
    },
    destroy() {
      container.destroy();
    },
  };
}
