/**
 * A value axis on the plot's right, for a second set of units.
 *
 * Unovis' XYContainer lays out one x axis and one y axis: it reserves their
 * margins and puts each at its edge. A second y axis has to ride with the
 * marks in `components`, where the container sets it at the plot's top-left
 * corner and clips it to the plot. `RightAxis` undoes both: it is never
 * clipped, and it draws at the plot's right edge. The margin its labels take
 * is the renderer's to reserve (`rightAxisWidth`), because the container's
 * margin pass reads only its own two axes.
 *
 * It labels the first axis' ticks. The renderer gives it the first axis' tick
 * values and a format that writes each one in the second axis' units
 * (`stats/aligned.ts`), so both sets of labels share one set of gridlines and
 * the plot has only one.
 */
import { Axis } from "@unovis/ts/components/axis";
import type { AxisConfigInterface } from "@unovis/ts/components/axis/config";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";

/** What a right axis always is, whatever else it is given. */
const RIGHT = {
  type: "y",
  position: "right",
  // The first axis draws the gridlines; this one only labels them.
  gridLine: false,
  // Its ticks are the first axis', in that axis' units: nothing to add to the domain.
  excludeFromDomainCalculation: true,
} as const;

/** On the axis' group beside Unovis' own classes, which it shares with the left axis. */
export const RIGHT_AXIS_CLASS = "chart__axis-right";

export class RightAxis<Datum> extends Axis<Datum> {
  constructor(config?: AxisConfigInterface<Datum>) {
    super({ ...config, ...RIGHT });
    this.g.classed(RIGHT_AXIS_CLASS, true);
    // Its labels lie outside the plot, in the margin.
    this.clippable = false;
  }

  override setConfig(config: AxisConfigInterface<Datum>): void {
    super.setConfig({ ...config, ...RIGHT });
  }

  override _render(...args: Parameters<Axis<Datum>["_render"]>): void {
    // The container put this component at the plot's top-left corner, as it
    // puts the marks. Placed instead as the container places its own axes:
    // by the axis' offset from the margin it was given.
    const { left, top } = this.getOffset(this._containerMargin);
    this.g.attr("transform", `translate(${left},${top})`);
    super._render(...args);
  }
}

/**
 * The margin a right axis needs: Unovis sets a y axis' labels a tick and its
 * padding (6px and 8px, `AxisDefaultConfig`) past the axis, so the widest
 * label ends that far, plus its own width, beyond the plot.
 */
export function rightAxisWidth(labels: readonly string[], font: string): number {
  const widest = Math.max(0, ...labels.map((label) => measureTextWidth(label, font)));
  return widest ? Math.ceil(widest) + TICK_OFFSET : 0;
}

const TICK_OFFSET = 6 + 8;
