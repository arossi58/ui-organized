import * as React from "react";
import {
  CHART_HEIGHT,
  OTHER_LABEL,
  donutCategories,
  donutTable,
  legendItems as toLegendItems,
  showLegend,
  type ChartView,
  type DonutChartSpec,
} from "@ui-organized/charts-core";
import { ChartFrame } from "../../internal/ChartFrame.js";
import { useControlled } from "../../internal/useControlled.js";
import { usePlot } from "../../internal/usePlot.js";
import type { DonutChartProps } from "./DonutChart.types.js";

const NO_KEYS: readonly string[] = [];

/**
 * Parts of one whole, as slices of a ring. Keep it to a few slices that differ
 * clearly; to compare close values, or the same parts over time, use a
 * BarChart. Past eight slices the smallest fold into "Other".
 */
export function DonutChart({
  data,
  index,
  value,
  indexLabel,
  valueLabel,
  centerLabel,
  centerValue,
  otherLabel = OTHER_LABEL,
  hiddenSeries,
  defaultHiddenSeries = NO_KEYS,
  onHiddenSeriesChange,
  legend = "auto",
  view: viewProp,
  defaultView = "chart",
  onViewChange,
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...frame
}: DonutChartProps) {
  const [hidden, setHidden] = useControlled<readonly string[]>(
    hiddenSeries,
    defaultHiddenSeries,
    onHiddenSeriesChange as ((value: readonly string[]) => void) | undefined,
  );
  const [view, setView] = useControlled<ChartView>(viewProp, defaultView, onViewChange);
  const categories = React.useMemo(
    () => donutCategories(data, index, value, hidden, otherLabel),
    [data, index, value, hidden, otherLabel],
  );
  const spec = React.useMemo<DonutChartSpec>(
    () => ({
      kind: "donut",
      data,
      index,
      value,
      hidden,
      height,
      centerLabel,
      centerValue,
      otherLabel,
      valueFormat,
      locale,
      tooltip,
    }),
    [
      data,
      index,
      value,
      hidden,
      height,
      centerLabel,
      centerValue,
      otherLabel,
      valueFormat,
      locale,
      tooltip,
    ],
  );
  const plotRef = usePlot(spec);
  const table = React.useMemo(
    () =>
      donutTable(categories, {
        indexLabel: indexLabel ?? index,
        valueLabel: valueLabel ?? value,
        valueFormat,
        locale,
      }),
    [categories, indexLabel, index, valueLabel, value, valueFormat, locale],
  );
  const toggle = (key: string) => {
    if (hidden.includes(key)) return setHidden(hidden.filter((k) => k !== key));
    if (categories.filter((c) => !c.hidden).length > 1) setHidden([...hidden, key]);
  };

  return (
    <ChartFrame
      {...frame}
      kind="donut"
      height={height}
      view={view}
      onViewChange={setView}
      legendItems={
        showLegend(legend, categories.length) ? toLegendItems(categories, "donut") : null
      }
      onLegendToggle={toggle}
      table={table}
      isEmpty={data.length === 0}
      plotRef={plotRef}
    />
  );
}
