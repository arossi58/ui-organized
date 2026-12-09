import type { ChartModelBuilder, ChartView } from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../types.js";

/**
 * The internal Chart's props. Declared here, not in the component, because a
 * generic component's props must be an exported type for its declaration file
 * to name them.
 */
export interface ChartProps<I, S> extends Omit<
  ChartFrameProps,
  | "height"
  | "legend"
  | "valueFormat"
  | "locale"
  | "tooltip"
  | "view"
  | "defaultView"
  | "onViewChange"
> {
  kind: "line" | "area" | "bar" | "donut";
  /** charts-core's model for this kind. */
  build: ChartModelBuilder<I, S>;
  /** The props the model reads, named as the component names them. */
  input: I;
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  view?: ChartView;
  defaultView?: ChartView;
  onViewChange?: (view: ChartView) => void;
}
