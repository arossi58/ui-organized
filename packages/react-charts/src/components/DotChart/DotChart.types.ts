import type { ChartDotVariant, ChartOrientation } from "@ui-organized/charts-core";
import type { XYChartProps } from "../../types.js";

export interface DotChartProps extends XYChartProps {
  /**
   * How each value is marked: `dot` (the default) a dot alone, for values read
   * by position, where the axis need not start at zero; `lollipop` a dot on a
   * stem from zero, a lighter bar chart for many rows; `dumbbell` each row's
   * dots joined by a bar, for the gap between two values, such as before and
   * after.
   */
  variant?: ChartDotVariant;
  /**
   * `horizontal` (the default) lists rows down the plot with values across,
   * which keeps long category names readable; `vertical` puts rows across.
   */
  orientation?: ChartOrientation;
}
