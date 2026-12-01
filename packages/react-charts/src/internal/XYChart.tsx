import * as React from "react";
import {
  CHART_HEIGHT,
  chartTable,
  legendItems as toLegendItems,
  resolveSeries,
  showLegend,
  toggleHidden,
  type ChartBarLayout,
  type ChartCurve,
  type ChartOrientation,
  type ChartView,
  type XYChartSpec,
} from "@ui-organized/charts-core";
import type { XYChartProps } from "../types.js";
import { ChartFrame } from "./ChartFrame.js";
import { useControlled } from "./useControlled.js";
import { usePlot } from "./usePlot.js";

const NO_KEYS: readonly string[] = [];

export interface XYChartInternalProps extends XYChartProps {
  kind: "line" | "area" | "bar";
  curve?: ChartCurve;
  layout?: ChartBarLayout;
  orientation?: ChartOrientation;
}

/** Line, area and bar share everything but the marks; this is that everything. */
export function XYChart({
  kind,
  data,
  index,
  indexLabel,
  series,
  hiddenSeries,
  defaultHiddenSeries = NO_KEYS,
  onHiddenSeriesChange,
  indexFormat,
  yDomain,
  grid,
  curve,
  layout,
  orientation,
  legend = "auto",
  view: viewProp,
  defaultView = "chart",
  onViewChange,
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...frame
}: XYChartInternalProps) {
  const [hidden, setHidden] = useControlled<readonly string[]>(
    hiddenSeries,
    defaultHiddenSeries,
    onHiddenSeriesChange as ((value: readonly string[]) => void) | undefined,
  );
  const [view, setView] = useControlled<ChartView>(viewProp, defaultView, onViewChange);

  const resolved = React.useMemo(() => resolveSeries(series, hidden), [series, hidden]);
  const spec = React.useMemo<XYChartSpec>(
    () => ({
      kind,
      data,
      index,
      series,
      hidden,
      height,
      indexFormat,
      valueFormat,
      locale,
      tooltip,
      curve,
      layout,
      orientation,
      yDomain,
      grid,
    }),
    [
      kind,
      data,
      index,
      series,
      hidden,
      height,
      indexFormat,
      valueFormat,
      locale,
      tooltip,
      curve,
      layout,
      orientation,
      yDomain,
      grid,
    ],
  );
  const plotRef = usePlot(spec);
  const table = React.useMemo(
    () =>
      chartTable(data, index, resolved, {
        indexLabel: indexLabel ?? index,
        valueFormat,
        indexFormat,
        locale,
      }),
    [data, index, resolved, indexLabel, valueFormat, indexFormat, locale],
  );

  return (
    <ChartFrame
      {...frame}
      kind={kind}
      height={height}
      view={view}
      onViewChange={setView}
      legendItems={showLegend(legend, series.length) ? toLegendItems(resolved, kind) : null}
      onLegendToggle={(key) => setHidden(toggleHidden(series, hidden, key))}
      table={table}
      isEmpty={data.length === 0}
      plotRef={plotRef}
    />
  );
}
