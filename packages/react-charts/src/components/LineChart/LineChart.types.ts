import type { ChartCurve, ChartSeriesBand } from "@ui-organized/charts-core";
import type { ChartZoomProps, XYChartProps } from "../../types.js";

export interface LineChartProps extends XYChartProps, ChartZoomProps {
  /** How points join: `monotone` (the default) curves without overshooting, `linear` is straight, `step` holds each value. */
  curve?: ChartCurve;
  /** Mark every value with a dot, for few rows whose values matter one by one: a slope or a rank. */
  points?: boolean;
  /**
   * Name each series, with its last value, beside its line's last point. Labels
   * that would overlap move apart. Use it instead of colour-matching when the
   * lines cross or end close together; the legend stays.
   */
  endLabels?: boolean;
  /**
   * Run the value axis downwards, so the least value is at the top: a rank,
   * first place highest. Pair it with `yDomain` set to the ranks' ends.
   */
  yReverse?: boolean;
  /**
   * Draw only the last `window` rows, so a live chart keeps a fixed span as rows
   * arrive; the table holds the same rows. A chart that updates on its own needs
   * a control to pause it. With `zoom`, the window is where the chart starts:
   * the brush reaches every row, and so does the table.
   */
  window?: number;
  /**
   * A range around a series' line, such as a forecast's interval, read from two
   * fields of each row and drawn as a tint of the series' colour. Each is a
   * column in the table and a row in the readout. A row missing a bound has none.
   */
  bands?: readonly ChartSeriesBand[];
}
