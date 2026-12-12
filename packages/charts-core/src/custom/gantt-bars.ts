/**
 * A Gantt chart's bars: Unovis' Timeline, a row per task, made to sit in a
 * chart like the others' marks.
 *
 * Timeline is built to be a chart of its own: it sizes its rows itself and
 * scrolls them, draws its own row labels and striped row backgrounds, and
 * keeps room on the right for its scrollbar. Here the rows fill the plot (the
 * renderer gives `rowHeight: 0`, so each is the plot's height over the
 * tasks), so there is nothing to scroll; the task names are the y axis the
 * other charts use; and the plot's own surface shows behind the bars. So this
 * hides the row backgrounds and the scrollbar, clips nothing, takes no room
 * past the plot, makes a bar as thick as its row allows up to the bars' cap,
 * rounds its corners by the theme's bar radius, not into a pill, and marks
 * each bar with its group, which the legend sets the others back by.
 *
 * Unovis 1.8.1 keeps how long and how thick a bar is, and how its corners
 * are drawn, in private methods; they are replaced on the instance, which is
 * what calls them. The visual gate catches a change in a later version.
 */
import { Timeline } from "@unovis/ts/components/timeline";
import type { TimelineConfigInterface } from "@unovis/ts/components/timeline/config";
import type { Spacing } from "@unovis/ts/types/spacing";

import { SERIES_KEY_ATTR } from "../renderers/mark-state.js";

/** One task's bar, keyed by its row. */
export interface GanttBar {
  /** Unovis' join key and the task's row: `t:<place in the data>`. */
  key: string;
  /** When it starts, in ms. */
  start: number;
  /** How long it lasts, in ms; 0 for a milestone. */
  length: number;
  colorVar: string;
  /** Its group's key, for the legend. */
  series: string;
  /** It has a bar: both ends, and its group shown. Otherwise its row stays, empty. */
  drawn: boolean;
}

export interface GanttBarsConfigInterface extends TimelineConfigInterface<GanttBar> {
  /** A bar's corners, in px; never more than half its thickness. */
  radius?: number;
  /** The thickest a bar grows, in px. */
  maxWidth?: number;
}

/** The class each bar's group takes, for the chart's own rules (`styles/custom.css`). */
export const GANTT_BAR_CLASS = "chart__gantt-bar";

/** A bar's thickness in a row: most of it, so neighbouring rows' bars stay apart. */
export function barThickness(rowHeight: number, maxWidth: number): number {
  return Math.max(2, Math.min(maxWidth, Math.round(rowHeight * 0.6)));
}

/** What Unovis binds each bar's group to: the bar, and where it drew it. */
interface DrawnBar extends GanttBar {
  _height: number;
  _lengthCorrected: number;
}

/** As much of a d3 selection (or transition) of bars as drawing their size takes. */
interface BarSelection {
  attr(name: string, value: (d: DrawnBar) => number): BarSelection;
}

/** The private methods replaced, as the instance sees them. */
interface TimelinePrivates {
  _getLineLength: (d: GanttBar, i: number) => number;
  _getLineWidth: (d: GanttBar, i: number, rowHeight: number) => number;
  _renderLines: (selection: BarSelection) => void;
}

// `Timeline.selectors` is read only inside methods: a read at the module's top
// level is a property access bundlers must keep, and it kept all of Timeline
// in apps that never draw a Gantt chart (Angular's core smoke, +2 KB gzip).
export class GanttBars extends Timeline<GanttBar> {
  declare config: GanttBarsConfigInterface;

  constructor(config?: GanttBarsConfigInterface) {
    super(config);
    const own = this as unknown as TimelinePrivates;
    // A plot with no width yet (a hidden tab, a collapsed panel) has its time
    // scale running backwards, so every bar measures negative and Timeline
    // warns once a bar. A bar's length is never below 0 here.
    const length = own._getLineLength.bind(this);
    own._getLineLength = (d, i) => Math.max(0, length(d, i));
    own._getLineWidth = (_d, _i, rowHeight) =>
      barThickness(rowHeight, this.config.maxWidth ?? Number.POSITIVE_INFINITY);
    own._renderLines = (selection) => {
      selection
        .attr("width", (d) => d._lengthCorrected)
        .attr("height", (d) => d._height)
        .attr("rx", (d) => Math.min(this.config.radius ?? 0, d._height / 2));
    };
    // The plot's own surface shows behind the bars, and nothing scrolls, so
    // nothing needs clipping: a milestone on the plot's first or last day is
    // a whole square, half past the edge, not half of one.
    this.g.select(`.${Timeline.selectors.rows}`).style("display", "none");
    this.g.select(`.${Timeline.selectors.scrollbar}`).style("display", "none");
    this.g.select(`.${Timeline.selectors.lines}`).style("clip-path", null);
  }

  /** No room past the plot: no row labels, and no scrollbar. */
  override get bleed(): Spacing {
    return { top: 0, bottom: 0, left: 0, right: 0 };
  }

  override _render(customDuration?: number): void {
    super._render(customDuration);
    this.g
      .selectAll<SVGGElement, GanttBar>(`.${Timeline.selectors.lineGroup}`)
      .classed(GANTT_BAR_CLASS, true)
      .attr(SERIES_KEY_ATTR, (d) => `key:${d.series}`)
      .style("display", (d) => (d.drawn ? null : "none"));
  }

  /** The row under a point on screen, by its place in the data, or none outside the plot. */
  rowAt(clientX: number, clientY: number): number | undefined {
    const ctm = this.g.node()?.getScreenCTM();
    const rows = (this.datamodel.data ?? []).length;
    if (!ctm || !rows) return undefined;
    const at = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    const [x0, x1] = this.xScale.range();
    const [y0, y1] = this.yScale.range();
    const top = Math.min(y0!, y1!);
    const height = Math.abs(y1! - y0!);
    if (!(height > 0) || at.x < Math.min(x0!, x1!) || at.x > Math.max(x0!, x1!)) return undefined;
    const row = Math.floor(((at.y - top) / height) * rows);
    return row >= 0 && row < rows ? row : undefined;
  }

  /** A task's drawn bar, by its row's key. */
  barElement(key: string): SVGGElement | undefined {
    return (
      this.g
        .selectAll<SVGGElement, GanttBar>(`.${Timeline.selectors.lineGroup}`)
        .filter((d) => d.key === key && d.drawn)
        .node() ?? undefined
    );
  }
}
