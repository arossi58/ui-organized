import {
  CHART_HEIGHT,
  xyChartModel,
  xyRenderer,
  type ChartAreaLayout,
  type ChartBarLayout,
  type ChartCurve,
  type ChartOrientation,
  type XYChartSpec,
} from "@ui-organized/charts-core";
import type { XYChartProps } from "../types.js";
import { Chart } from "./Chart.js";

export interface XYChartInternalProps extends XYChartProps {
  kind: XYChartSpec["kind"];
  curve?: ChartCurve;
  layout?: ChartBarLayout | ChartAreaLayout;
  orientation?: ChartOrientation;
  valueLabels?: boolean;
}

/** Line, area and bar share everything but the marks; this is that everything. */
export function XYChart({
  kind,
  data,
  index,
  indexLabel,
  series,
  indexFormat,
  yDomain,
  grid,
  references,
  curve,
  layout,
  orientation,
  valueLabels,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: XYChartInternalProps) {
  return (
    <Chart
      {...rest}
      kind={kind}
      build={xyChartModel}
      renderer={xyRenderer}
      input={{
        kind,
        data,
        index,
        indexLabel,
        series,
        indexFormat,
        yDomain,
        grid,
        references,
        curve,
        layout,
        orientation,
        valueLabels,
        legend,
        valueFormat,
        locale,
        tooltip,
        height,
      }}
    />
  );
}
