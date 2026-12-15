import type {
  ChartFrameKind,
  ChartModelBuilder,
  ChartRenderer,
  ChartView,
} from "@ui-organized/charts-core";
import type { ChartFrameProps, ChartZoomProps } from "../types.js";

/**
 * The internal Chart's props. Declared here, not in the component, because a
 * generic component's props must be an exported type for its declaration file
 * to name them.
 */
export interface ChartProps<I, S>
  extends
    ChartZoomProps,
    Omit<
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
  kind: ChartFrameKind;
  /** charts-core's model for this kind. */
  build: ChartModelBuilder<I, S>;
  /** charts-core's renderer for this kind, which draws the model's spec. */
  renderer: ChartRenderer<S>;
  /** The props the model reads, named as the component names them. */
  input: I;
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  view?: ChartView;
  defaultView?: ChartView;
  onViewChange?: (view: ChartView) => void;
}
