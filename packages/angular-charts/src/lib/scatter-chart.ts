import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import {
  scatterChartModel,
  scatterRenderer,
  type ChartDatum,
  type ChartIndexFormat,
  type ChartScatterVariant,
  type ChartValueFormat,
} from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioSeriesChartBase } from "./chart-base.js";

/**
 * How two measures relate, a point per row: one across, one up. `size` makes
 * it a bubble chart, a third measure as each point's area, and `group`
 * colours points by a category. The pointer reads the nearest point.
 * `variant="hexbin"` counts many points into hexagons coloured by their count.
 * `<figure uioScatterChart …>`.
 */
@Component({
  selector: "figure[uioScatterChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioScatterChart extends UioSeriesChartBase {
  protected readonly kind = "scatter" as const;
  protected readonly renderer = scatterRenderer;
  readonly data = input.required<readonly ChartDatum[]>();
  /** The field placing each point across: a number, or a `Date`. */
  readonly x = input.required<string>();
  /** The field placing each point up: a number. `valueFormat` writes it. */
  readonly y = input.required<string>();
  /**
   * The field sizing each point, which makes it a bubble chart: a bubble's
   * area, not its width, is in proportion to its value. Say what size means
   * in the description; the readout and the table give each value.
   */
  readonly size = input<string | undefined>(undefined);
  /** The field sorting points into groups, each its own colour and legend entry, in the order they first appear. */
  readonly group = input<string | undefined>(undefined);
  /** The field naming each point, which titles its readout and heads its row in the table. */
  readonly index = input<string | undefined>(undefined);
  /** Names for the fields, on the axes, in the readout and in the table. Default: the field. */
  readonly xLabel = input<string | undefined>(undefined);
  readonly yLabel = input<string | undefined>(undefined);
  readonly sizeLabel = input<string | undefined>(undefined);
  readonly groupLabel = input<string | undefined>(undefined);
  /** The table's first column header, with an `index`. Default: `index`. */
  readonly indexLabel = input<string | undefined>(undefined);
  /** How `x` values are written: Intl number or date options, or a function. */
  readonly xFormat = input<ChartIndexFormat | undefined>(undefined);
  /** How `size` values are written. */
  readonly sizeFormat = input<ChartValueFormat | undefined>(undefined);
  /** Fix either end of an axis; leave an end `undefined` for the data to set it, rounded out to a tick. */
  readonly xDomain = input<[number | undefined, number | undefined] | undefined>(undefined);
  readonly yDomain = input<[number | undefined, number | undefined] | undefined>(undefined);
  /** Gridlines across both axes. Default true. */
  readonly grid = input<boolean | undefined>(undefined);
  /**
   * `"points"` (the default) draws a point per row. `"hexbin"` tiles the plot
   * with hexagons coloured by how many points each holds, for more points than
   * can be read one by one, with a scale legend in place of the groups'. A
   * hexbin needs a number `x`, and leaves out `size` and `group`.
   */
  readonly variant = input<ChartScatterVariant | undefined>(undefined);
  /** About how many hexagons fit across a hexbin: fewer for coarser cells. Default 20. */
  readonly hexbinColumns = input<number | undefined>(undefined);
  /** What a hexbin's cells count, in the readout, the table and the scale legend. Default "Count". */
  readonly countLabel = input<string | undefined>(undefined);

  protected readonly model = computed(() =>
    scatterChartModel(
      {
        data: this.data(),
        x: this.x(),
        y: this.y(),
        size: this.size(),
        group: this.group(),
        index: this.index(),
        xLabel: this.xLabel(),
        yLabel: this.yLabel(),
        sizeLabel: this.sizeLabel(),
        groupLabel: this.groupLabel(),
        indexLabel: this.indexLabel(),
        xFormat: this.xFormat(),
        sizeFormat: this.sizeFormat(),
        xDomain: this.xDomain(),
        yDomain: this.yDomain(),
        grid: this.grid(),
        variant: this.variant(),
        hexbinColumns: this.hexbinColumns(),
        countLabel: this.countLabel(),
        legend: this.legend(),
        valueFormat: this.valueFormat(),
        locale: this.resolvedLocale(),
        tooltip: this.tooltip(),
        height: this.height(),
      },
      this.hidden(),
    ),
  );
}
