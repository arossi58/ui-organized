import * as React from "react";
import type { ChartModelBuilder, ChartSpec, ChartView } from "@ui-organized/charts-core";
import type { ChartFrameProps } from "../types.js";
import { ChartFrame } from "./ChartFrame.js";
import { useControlled } from "./useControlled.js";
import { usePlot } from "./usePlot.js";
import { useStable } from "./useStable.js";

const NO_KEYS: readonly string[] = [];

/** What the frame takes as it is; the rest of a chart's props feed its model. */
type FramePassThrough = Omit<
  ChartFrameProps,
  | "height"
  | "legend"
  | "valueFormat"
  | "locale"
  | "tooltip"
  | "view"
  | "defaultView"
  | "onViewChange"
>;

export interface ChartProps<I, S> extends FramePassThrough {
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

/**
 * Every framed chart: the state it holds (hidden series, chart or table view),
 * its model, its plot and its frame. A component names its kind and model and
 * passes its props; charts-core works out what to show.
 */
export function Chart<I extends object, S extends ChartSpec>({
  kind,
  build,
  input,
  hiddenSeries,
  defaultHiddenSeries = NO_KEYS,
  onHiddenSeriesChange,
  view: viewProp,
  defaultView = "chart",
  onViewChange,
  ...frame
}: ChartProps<I, S>) {
  const [hidden, setHidden] = useControlled<readonly string[]>(
    hiddenSeries,
    defaultHiddenSeries,
    onHiddenSeriesChange as ((value: readonly string[]) => void) | undefined,
  );
  const [view, setView] = useControlled<ChartView>(viewProp, defaultView, onViewChange);
  const stableInput = useStable(input);
  const model = React.useMemo(() => build(stableInput, hidden), [build, stableInput, hidden]);
  const plotRef = usePlot(model.spec);

  return (
    <ChartFrame
      {...frame}
      kind={kind}
      height={model.height}
      view={view}
      onViewChange={setView}
      legendItems={model.legendItems}
      onLegendToggle={(key) => {
        const next = model.nextHidden(key);
        if (next) setHidden(next);
      }}
      table={model.table}
      isEmpty={model.isEmpty}
      plotRef={plotRef}
    />
  );
}
