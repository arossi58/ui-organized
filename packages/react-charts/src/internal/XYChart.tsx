import {
  CHART_HEIGHT,
  xyChartModel,
  xyRenderer,
  type ChartAreaLayout,
  type ChartBarLayout,
  type ChartCurve,
  type ChartOrientation,
  type ChartSeriesBand,
  type XYChartSpec,
} from "@ui-organized/charts-core";
import type { ChartZoomProps, XYChartProps } from "../types.js";
import { Chart } from "./Chart.js";

export interface XYChartInternalProps extends XYChartProps, ChartZoomProps {
  kind: XYChartSpec["kind"];
  curve?: ChartCurve;
  layout?: ChartBarLayout | ChartAreaLayout;
  orientation?: ChartOrientation;
  valueLabels?: boolean;
  points?: boolean;
  endLabels?: boolean;
  yReverse?: boolean;
  window?: number;
  bands?: readonly ChartSeriesBand[];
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
  points,
  endLabels,
  yReverse,
  window,
  bands,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  syncId,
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
        points,
        endLabels,
        yReverse,
        window,
        bands,
        legend,
        valueFormat,
        locale,
        tooltip,
        syncId,
        height,
      }}
    />
  );
}
