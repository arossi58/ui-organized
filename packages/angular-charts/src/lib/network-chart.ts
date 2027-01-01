import { Component, computed, input } from "@angular/core";
import { UioEmptyState, UioSkeleton } from "@ui-organized/angular";
import { networkChartModel, networkRenderer, type ChartDatum } from "@ui-organized/charts-core";
import { CHART_FRAME_HOST, CHART_FRAME_TEMPLATE, UioSeriesChartBase } from "./chart-base.js";

/**
 * Who or what links to whom: a dot per node, coloured by its group, and a
 * line per link. The table lists each node with its group, how many links it
 * has and the nodes at their other ends. `<figure uioNetworkChart …>`.
 */
@Component({
  selector: "figure[uioNetworkChart]",
  standalone: true,
  imports: [UioSkeleton, UioEmptyState],
  template: CHART_FRAME_TEMPLATE,
  host: CHART_FRAME_HOST,
})
export class UioNetworkChart extends UioSeriesChartBase {
  protected readonly kind = "network" as const;
  protected readonly renderer = networkRenderer;
  /**
   * One row per node. A row with no id, or an id already taken, is left out,
   * and so are its links.
   */
  readonly data = input.required<readonly ChartDatum[]>();
  /**
   * One row per link, naming the nodes at its two ends by id. A link whose end
   * no node has, with the same node at both ends, or between two nodes already
   * linked, either way round, is left out.
   */
  readonly links = input.required<readonly ChartDatum[]>();
  /** The node field holding each node's id, which is also its name. */
  readonly index = input.required<string>();
  /** The node field sorting nodes into groups, each its own colour and legend entry, in the order they first appear. */
  readonly group = input<string | undefined>(undefined);
  /** The link field naming one end. */
  readonly source = input.required<string>();
  /** The link field naming the other end. */
  readonly target = input.required<string>();
  /** A numeric link field: a bigger value draws a wider line, and the table gives it. */
  readonly value = input<string | undefined>(undefined);
  /** The table's first column header. Default: `index`. */
  readonly indexLabel = input<string | undefined>(undefined);
  /** What the readout and the table call a node's group. Default: `group`. */
  readonly groupLabel = input<string | undefined>(undefined);
  /** What the table calls a link's value. Default: `value`. */
  readonly valueLabel = input<string | undefined>(undefined);
  /** What the readout and the table call a node's link count. Default "Links". */
  readonly linksLabel = input<string | undefined>(undefined);
  /** What the table calls the nodes at the other end of a node's links. Default "Linked to". */
  readonly linkedToLabel = input<string | undefined>(undefined);

  protected readonly model = computed(() =>
    networkChartModel(
      {
        data: this.data(),
        links: this.links(),
        index: this.index(),
        group: this.group(),
        source: this.source(),
        target: this.target(),
        value: this.value(),
        indexLabel: this.indexLabel(),
        groupLabel: this.groupLabel(),
        valueLabel: this.valueLabel(),
        linksLabel: this.linksLabel(),
        linkedToLabel: this.linkedToLabel(),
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
