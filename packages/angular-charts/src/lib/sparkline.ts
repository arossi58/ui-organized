import {
  Component,
  ElementRef,
  LOCALE_ID,
  computed,
  inject,
  input,
  numberAttribute,
  viewChild,
} from "@angular/core";
import {
  SPARKLINE_HEIGHT,
  sparklineModel,
  sparklineRenderer,
  type ChartDatum,
  type ChartSparklineVariant,
  type ChartValueFormat,
  type SparklineColor,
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
  /**
   * `line` (the default); `area` for a wash under the line; `bar` for a
   * column per value from zero, for counts in separate periods, such as a
   * day's orders, where a line would suggest values between them.
   */
  readonly variant = input<ChartSparklineVariant | undefined>(undefined);
  /** A palette slot, or `"brand"` for the theme's brand colour. Default 1. */
  readonly color = input<SparklineColor | undefined>(undefined);
  readonly height = input(SPARKLINE_HEIGHT, { transform: numberAttribute });
  readonly trendLabel = input<string | undefined>(undefined);
  readonly valueFormat = input<ChartValueFormat | undefined>(undefined);
  /** Locale for every number and date. Default: the app's `LOCALE_ID`, which is en-US unless the app provides one. */
  readonly locale = input<string | undefined>(undefined);
  private readonly appLocale = inject(LOCALE_ID);

  private readonly model = computed(() =>
    sparklineModel({
      label: this.label(),
      data: this.data(),
      value: this.value(),
      index: this.index(),
      variant: this.variant(),
      color: this.color(),
      height: this.height(),
      trendLabel: this.trendLabel(),
      valueFormat: this.valueFormat(),
      locale: this.locale() || this.appLocale,
    }),
  );
  protected readonly name = computed(() => this.model().name);
  private readonly plot = viewChild.required<ElementRef<HTMLElement>>("plot");

  constructor() {
    mountPlot(
      this.plot,
      () => this.model().spec,
      () => sparklineRenderer,
    );
  }
}
