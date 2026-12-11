/**
 * What a framed chart shows, worked out once, in charts-core.
 *
 * Every adapter turns its props into a model with the same function, renders
 * the frame from it and hands `spec` to the plot. What React, Svelte, Vue and
 * Angular add is only how each holds state and when it calls the function
 * again, so a chart's table, legend and plot cannot drift between them.
 *
 * A model's input is named as the components name their props, so an adapter
 * passes its props straight through. `hidden` is separate: it is state the
 * adapter holds, controlled or not.
 */
import type { ChartLegendItem } from "../legend.js";
import type { ChartScaleLegend } from "../scales.js";
import type { ChartTableModel } from "../table.js";

export interface ChartModel<S> {
  /** What the plot draws, for `mountChart`. */
  spec: S;
  /** Plot height in px. The frame's box takes it before anything is drawn. */
  height: number;
  /** The table view, which holds every value the plot shows. */
  table: ChartTableModel;
  /** Legend entries, or null for no legend. */
  legendItems: ChartLegendItem[] | null;
  /**
   * The graded-colour legend, for a chart whose colour is a value on a scale
   * rather than a series. Absent or null for none.
   */
  scale?: ChartScaleLegend | null;
  /** No rows: the frame shows its empty state, or a skeleton while loading. */
  isEmpty: boolean;
  /**
   * The plot shows readouts, so the keyboard can step through them: hover
   * readouts are on and there is something drawn. The frame puts its focus
   * surface over the plot when this and its `keyboard` prop are both true.
   */
  readouts: boolean;
  /**
   * The hidden keys after a click on `key`'s legend entry, or null when the
   * click changes nothing: the last entry still shown stays shown.
   */
  nextHidden(key: string): string[] | null;
}

/** How a framed chart's model is built: one function per kind. */
export type ChartModelBuilder<I, S> = (input: I, hidden: readonly string[]) => ChartModel<S>;
