import {
  CHART_HEIGHT,
  OTHER_LABEL,
  waffleChartModel,
  waffleRenderer,
} from "@ui-organized/charts-core";
import { Chart } from "../../internal/Chart.js";
import type { WaffleChartProps } from "./WaffleChart.types.js";

/**
 * Parts of one whole as a 10 × 10 grid of squares, each a hundredth of it:
 * shares people can count. Shares are rounded to whole squares so they always
 * add up to 100. `total` makes the grid a fixed whole, for one share against
 * the rest. Past eight parts the smallest fold into "Other".
 */
export function WaffleChart({
  data,
  index,
  value,
  total,
  indexLabel,
  valueLabel,
  shareLabel,
  otherLabel = OTHER_LABEL,
  legend = "auto",
  valueFormat,
  locale,
  tooltip,
  height = CHART_HEIGHT,
  ...rest
}: WaffleChartProps) {
  return (
    <Chart
      {...rest}
      kind="waffle"
      build={waffleChartModel}
      renderer={waffleRenderer}
      input={{
        data,
        index,
        value,
        total,
        indexLabel,
        valueLabel,
        shareLabel,
        otherLabel,
        legend,
        valueFormat,
        locale,
        tooltip,
        height,
      }}
    />
  );
}
