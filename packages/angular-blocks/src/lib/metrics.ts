import { Component, Directive, computed, contentChild, input } from "@angular/core";
import { UioSectionHeaderActions, UioStat } from "@ui-organized/angular";
import {
  blockGridStyles,
  blockMetricsStyles,
  cx,
  metricsColumns,
  type BlockAlign,
  type BlockMetricsVariant,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, MetricItem } from "./types";

/** Metrics' actions: buttons or links beside the heading. */
@Directive({ selector: "[uioMetricsActions]", standalone: true })
export class UioMetricsActions {}

/** Content under Metrics' numbers, such as a SectionFooter with a source or a link. */
@Directive({ selector: "[uioMetricsFooter]", standalone: true })
export class UioMetricsFooter {}

/**
 * A heading over a row of numbers, each a Stat: a label, the number, and how
 * it has moved.
 *
 * The numbers are a list, so a screen reader announces how many there are. A
 * delta's arrow is decoration: Stat writes the direction out for a screen
 * reader too. The title names the section, unless `aria-label` or
 * `aria-labelledby` on the host does; without a title there is no heading.
 *
 * ```html
 * <section uioMetrics title="Built to keep up" [items]="numbers">
 *   <div uioMetricsFooter><div uioSectionFooter>…</div></div>
 * </section>
 * ```
 */
@Component({
  selector: "[uioMetrics]",
  standalone: true,
  imports: [BlockHeading, UioSectionHeaderActions, UioStat],
  template: `
    <div [class]="innerClass()">
      <div class="block-metrics__layout">
        @if (title() != null) {
          <div
            uioBlockHeading
            [size]="'lg'"
            [align]="align()"
            [eyebrow]="eyebrow()"
            [title]="title()!"
            [description]="description()"
            [headingLevel]="headingLevel()"
            [titleId]="titleId"
          >
            @if (actions()) {
              <div uioSectionHeaderActions><ng-content select="[uioMetricsActions]" /></div>
            }
          </div>
        }
        <ul [class]="listClass()">
          @for (item of items(); track item.id ?? $index) {
            <li class="block-metrics__item">
              <div
                uioStat
                [label]="item.label"
                [value]="item.value"
                [delta]="item.delta"
                [trend]="item.trend"
                [sentiment]="item.sentiment"
                [trendLabel]="item.trendLabel"
                [description]="item.description"
                [size]="'lg'"
                [variant]="statVariant()"
              ></div>
            </li>
          }
        </ul>
        @if (footer()) {
          <div class="block-metrics__footer"><ng-content select="[uioMetricsFooter]" /></div>
        }
      </div>
    </div>
  `,
})
export class UioMetrics extends TitledBlockSection {
  /** A word or two above the title naming the section's topic, such as "By the numbers". */
  readonly eyebrow = input<string | undefined>(undefined);
  /** The section's title, an `<h2>` unless `headingLevel` says otherwise. Without one there's no heading. */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The numbers, in reading order. */
  readonly items = input<readonly MetricItem[]>([]);
  /**
   * The columns at the section's widest: two side by side from sm, all of them
   * from md. Defaults to one per item, from two to four.
   */
  readonly columns = input<2 | 3 | 4 | undefined>(undefined);
  /** `plain` sets each number on the section, `cards` puts each in a Card. Defaults to `plain`. */
  readonly variant = input<BlockMetricsVariant>("plain");
  /** Whether the heading and the numbers centre or start at the edge. Defaults to `start`. */
  readonly align = input<BlockAlign>("start");

  protected readonly actions = contentChild(UioMetricsActions);
  protected readonly footer = contentChild(UioMetricsFooter);

  /** Stat's own default is `card`, so `plain` is passed rather than left out. */
  protected readonly statVariant = computed(() => (this.variant() === "cards" ? "card" : "plain"));
  protected readonly listClass = computed(() =>
    cx(
      blockGridStyles({
        columns: this.columns() ?? metricsColumns(this.items().length),
        gap: this.variant() === "cards" ? "md" : "lg",
      }),
      "block-metrics__list",
    ),
  );

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockMetricsStyles({ variant: this.variant(), align: this.align() });
  }
}
