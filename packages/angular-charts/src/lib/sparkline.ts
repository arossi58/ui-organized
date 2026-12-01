import { Component, ElementRef, computed, input, numberAttribute, viewChild } from "@angular/core";
import {
  SPARKLINE_HEIGHT,
  describeTrend,
  type ChartDatum,
  type ChartSparklineVariant,
  type ChartValueFormat,
  type SparklineColor,
  type SparklineSpec,
} from "@ui-organized/charts-core";
import { mountPlot } from "./chart-base.js";

/**
 * A trend at a glance, for a Stat's chart slot: `<div uioSparkline …>`, inside
 * `[uioStatChart]`. It is an image named with its trend, since the line itself
 * is not read. React's Sparkline renders the same markup.
 */
@Component({
  selector: "div[uioSparkline]",
  standalone: true,
  template: `<div #plot class="sparkline__plot" aria-hidden="true"></div>`,
  host: {
    class: "sparkline",
    role: "img",
    "[attr.aria-label]": "name()",
    "[style.--chart-height]": "height() + 'px'",
  },
})
export class UioSparkline {
  /** What the line shows ("Revenue"). With the trend, it is the whole of what a screen reader hears. */
  readonly label = input.required<string>();
  readonly data = input.required<readonly ChartDatum[]>();
  readonly value = input.required<string>();
  readonly index = input<string | undefined>(undefined);
  readonly variant = input<ChartSparklineVariant | undefined>(undefined);
  /** A palette slot, or `"brand"` for the theme's brand colour. Default 1. */
  readonly color = input<SparklineColor | undefined>(undefined);
  readonly height = input(SPARKLINE_HEIGHT, { transform: numberAttribute });
  readonly trendLabel = input<string | undefined>(undefined);
  readonly valueFormat = input<ChartValueFormat | undefined>(undefined);
  readonly locale = input<string | undefined>(undefined);

  protected readonly name = computed(() => {
    const trend = this.trendLabel();
    return trend
      ? `${this.label()}, ${trend}`
      : describeTrend(this.label(), this.data(), this.value(), {
          valueFormat: this.valueFormat(),
          locale: this.locale(),
        });
  });
  private readonly plot = viewChild.required<ElementRef<HTMLElement>>("plot");
  private readonly spec = computed<SparklineSpec>(() => ({
    kind: "sparkline",
    data: this.data(),
    value: this.value(),
    index: this.index(),
    variant: this.variant(),
    color: this.color(),
    height: this.height(),
    valueFormat: this.valueFormat(),
    locale: this.locale(),
  }));

  constructor() {
    mountPlot(this.plot, () => this.spec());
  }
}
