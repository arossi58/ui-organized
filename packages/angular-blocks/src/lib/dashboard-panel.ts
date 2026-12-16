import {
  Component,
  Directive,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  contentChild,
  inject,
  input,
  output,
  signal,
  viewChild,
} from "@angular/core";
import {
  UioCard,
  UioSegmentedControl,
  UioSelect,
  UioSkeleton,
  UioStat,
  nextMachineId,
} from "@ui-organized/angular";
import {
  DASHBOARD_PANEL_SKELETON_HEIGHT,
  blockDashboardPanelStyles,
  dashboardPanelBody,
  dashboardPanelChangeLabel,
  dashboardPanelRange,
  dashboardPanelStatKey,
  type BlockDashboardPanelPadding,
  type BlockDashboardPanelState,
  type BlockDashboardRangeControl,
  type BlockDashboardRangeData,
  type BlockPanelStatData,
} from "@ui-organized/blocks-core";
import { holdFilterValue } from "./block-filter";
import { blockLabelledBy } from "./block-section";
import type { BlockHeadingLevel, DashboardPanelChangeLabels } from "./types";

/** DashboardPanel's actions: a menu or a link beside the range control. */
@Directive({ selector: "[uioDashboardPanelActions]", standalone: true })
export class UioDashboardPanelActions {}

/** DashboardPanel's body while `state` is `ready`: a chart, a table, a list. */
@Directive({ selector: "[uioDashboardPanelContent]", standalone: true })
export class UioDashboardPanelContent {}

/** The body while `state` is `loading`, in place of the default Skeleton. */
@Directive({ selector: "[uioDashboardPanelLoading]", standalone: true })
export class UioDashboardPanelLoading {}

/** The body while `state` is `empty`, such as an EmptyState. */
@Directive({ selector: "[uioDashboardPanelEmpty]", standalone: true })
export class UioDashboardPanelEmpty {}

/** The body while `state` is `error`, such as an Alert with a retry. */
@Directive({ selector: "[uioDashboardPanelError]", standalone: true })
export class UioDashboardPanelError {}

/** Under the body: a link to the full report, or when the figures were last updated. */
@Directive({ selector: "[uioDashboardPanelFooter]", standalone: true })
export class UioDashboardPanelFooter {}

/** A stat, with what the template needs worked out once. */
interface StatEntry {
  key: string;
  stat: BlockPanelStatData;
  trendLabel: string | undefined;
}

/**
 * One card of a dashboard: a title, headline figures, a range control, and a
 * body that is the page's own chart or table.
 *
 * The block fetches nothing: the page says what the body shows with `state`
 * (`ready`, `loading`, `empty` or `error`), and only that state's content is
 * drawn. While loading, the body is `aria-busy` and holds a Skeleton unless
 * the loading slot is filled. The title names the section, unless `aria-label`
 * or `aria-labelledby` on the host does.
 *
 * `rangeValue` is yours when you bind it, and stays where you hold it until
 * you answer `(rangeChange)`; unbound, the block keeps it, starting from
 * `defaultRangeValue` or the first option.
 *
 * ```html
 * <section
 *   uioDashboardPanel
 *   title="Revenue"
 *   [stats]="[{ label: 'This month', value: '£48,200', change: '+12%', trend: 'up' }]"
 *   [range]="{ label: 'Period', options: periods }"
 *   [state]="state()"
 *   (rangeChange)="load($event)"
 * >
 *   <div uioDashboardPanelContent>…</div>
 * </section>
 * ```
 */
@Component({
  selector: "[uioDashboardPanel]",
  standalone: true,
  imports: [UioCard, UioSegmentedControl, UioSelect, UioSkeleton, UioStat],
  template: `
    <div uioCard [padding]="'none'" class="block-dashboard-panel__card">
      <div class="block-dashboard-panel__header">
        <div class="block-dashboard-panel__heading">
          @switch (headingLevel()) {
            @case (1) {
              <h1 [id]="titleId" [class]="titleClass">{{ title() }}</h1>
            }
            @case (2) {
              <h2 [id]="titleId" [class]="titleClass">{{ title() }}</h2>
            }
            @case (4) {
              <h4 [id]="titleId" [class]="titleClass">{{ title() }}</h4>
            }
            @case (5) {
              <h5 [id]="titleId" [class]="titleClass">{{ title() }}</h5>
            }
            @case (6) {
              <h6 [id]="titleId" [class]="titleClass">{{ title() }}</h6>
            }
            @default {
              <h3 [id]="titleId" [class]="titleClass">{{ title() }}</h3>
            }
          }
          @if (description() != null) {
            <p class="block-dashboard-panel__description text-default-body-small">
              {{ description() }}
            </p>
          }
        </div>
        @if (hasRange() || actions()) {
          <div class="block-dashboard-panel__controls">
            @if (hasRange()) {
              <div class="block-dashboard-panel__range">
                @if (rangeControl() === "select") {
                  <div
                    uioSelect
                    [variant]="'ghost'"
                    [size]="'sm'"
                    [label]="range()!.label"
                    [options]="range()!.options"
                    [value]="chosen()"
                    (valueChange)="$event !== undefined && chooseRange($event)"
                  ></div>
                } @else {
                  <div
                    uioSegmentedControl
                    [size]="'sm'"
                    [aria-label]="range()!.label"
                    [items]="range()!.options"
                    [value]="chosen()"
                    (valueChange)="$event !== undefined && chooseRange($event)"
                  ></div>
                }
              </div>
            }
            @if (actions()) {
              <div class="block-dashboard-panel__actions">
                <ng-content select="[uioDashboardPanelActions]" />
              </div>
            }
          </div>
        }
      </div>
      @if (statEntries().length > 0) {
        <ul class="block-dashboard-panel__stats">
          @for (entry of statEntries(); track entry.key) {
            <li class="block-dashboard-panel__stat">
              <div
                uioStat
                [variant]="'plain'"
                [size]="'sm'"
                [label]="entry.stat.label"
                [value]="entry.stat.value"
                [delta]="entry.stat.change"
                [trend]="entry.stat.trend"
                [sentiment]="entry.stat.sentiment"
                [trendLabel]="entry.trendLabel"
              ></div>
            </li>
          }
        </ul>
      }
      <div
        class="block-dashboard-panel__body"
        [attr.aria-busy]="state() === 'loading' ? 'true' : null"
      >
        @switch (body()) {
          @case ("children") {
            <ng-content select="[uioDashboardPanelContent]" />
          }
          @case ("loading") {
            @if (loading()) {
              <ng-content select="[uioDashboardPanelLoading]" />
            } @else {
              <span uioSkeleton [variant]="'rounded'" [height]="skeletonHeight()"></span>
            }
          }
          @case ("empty") {
            <ng-content select="[uioDashboardPanelEmpty]" />
          }
          @case ("error") {
            <ng-content select="[uioDashboardPanelError]" />
          }
        }
      </div>
      @if (footer()) {
        <div class="block-dashboard-panel__footer">
          <ng-content select="[uioDashboardPanelFooter]" />
        </div>
      }
    </div>
  `,
  host: {
    "[class]": "hostClass()",
    "[attr.aria-labelledby]": "labelledBy()",
    "[attr.title]": "null",
  },
})
export class UioDashboardPanel {
  /** The panel's title, an `<h3>` unless `headingLevel` says otherwise. */
  readonly title = input.required<string>();
  /** A line under the title, such as what the figures count. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level. Defaults to 3. */
  readonly headingLevel = input<BlockHeadingLevel>(3);
  /** Headline figures under the header. None draws nothing. */
  readonly stats = input<readonly BlockPanelStatData[] | undefined>(undefined);
  /**
   * The hidden word read with a stat's change, by the direction it moved.
   * Defaults to "Up", "Down" and "No change"; a key left out keeps its default.
   */
  readonly changeLabels = input<DashboardPanelChangeLabels | undefined>(undefined);
  /** The range control: its choices, and its accessible name. No options draws no control. */
  readonly range = input<BlockDashboardRangeData | undefined>(undefined);
  /**
   * The chosen range's value. Bound, it is yours, and moves when you move it;
   * unbound, the block keeps it. A value the options don't list counts as the
   * first option.
   */
  readonly rangeValue = input<string | undefined>(undefined);
  /** The range chosen at first while `rangeValue` is unset. Defaults to the first option. */
  readonly defaultRangeValue = input<string | undefined>(undefined);
  /** The range as a SegmentedControl, or as a Select for many choices. Defaults to `segmented`. */
  readonly rangeControl = input<BlockDashboardRangeControl>("segmented");
  /** What the body shows: `ready`, `loading`, `empty` or `error`. Defaults to `ready`. */
  readonly state = input<BlockDashboardPanelState>("ready");
  /** The default Skeleton's height, in pixels or as a CSS length. Defaults to `15rem`. */
  readonly skeletonHeight = input<number | string>(DASHBOARD_PANEL_SKELETON_HEIGHT);
  /**
   * The body's padding. `none` drops it, for a table that runs to the card's
   * edges. Defaults to `md`.
   */
  readonly padding = input<BlockDashboardPanelPadding>("md");

  /** A range was chosen: its value. Not emitted when the chosen range is picked again. */
  readonly rangeChange = output<string>();

  protected readonly actions = contentChild(UioDashboardPanelActions);
  protected readonly loading = contentChild(UioDashboardPanelLoading);
  protected readonly footer = contentChild(UioDashboardPanelFooter);
  private readonly segmented = viewChild(UioSegmentedControl);
  private readonly select = viewChild(UioSelect);

  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  /** The title's id, which names the panel. */
  protected readonly titleId = `block:${nextMachineId()}:title`;
  protected readonly titleClass = "block-dashboard-panel__title text-strong-body-large";

  /** The block's own range, once one is chosen: until then, `defaultRangeValue`. */
  private readonly ownRange = signal<string | undefined>(undefined);
  /** A range with nothing to choose from is no control. */
  protected readonly hasRange = computed(() => (this.range()?.options.length ?? 0) > 0);
  protected readonly chosen = computed(() => {
    const range = this.range();
    return range
      ? dashboardPanelRange(
          range.options,
          this.rangeValue() ?? this.ownRange() ?? this.defaultRangeValue(),
        )
      : undefined;
  });

  protected readonly statEntries = computed<StatEntry[]>(() =>
    (this.stats() ?? []).map((stat) => ({
      key: dashboardPanelStatKey(stat),
      stat,
      trendLabel: stat.trend
        ? dashboardPanelChangeLabel(stat.trend, this.changeLabels())
        : undefined,
    })),
  );
  protected readonly body = computed(() => dashboardPanelBody(this.state()));

  protected readonly hostClass = computed(() =>
    blockDashboardPanelStyles({ state: this.state(), padding: this.padding() }),
  );

  constructor() {
    // The Select keeps what was picked: where the range is the caller's and
    // didn't follow, it is written back.
    holdFilterValue(
      this.select,
      computed(() => this.chosen() ?? ""),
    );
  }

  protected labelledBy(): string | null {
    return blockLabelledBy(this.hostElement, this.titleId);
  }

  protected chooseRange(next: string): void {
    if (next !== this.chosen()) {
      if (this.rangeValue() === undefined) this.ownRange.set(next);
      this.rangeChange.emit(next);
    }
    // The SegmentedControl has moved itself. Where the range is the caller's
    // and didn't follow, put it back on the chosen one: after it has drawn the
    // press, or its radio, which the browser checked, would never be told to
    // uncheck.
    if (this.segmented() && this.segmented()?.value() !== this.chosen()) {
      afterNextRender(() => this.segmented()?.value.set(this.chosen() ?? ""), {
        injector: this.injector,
      });
    }
  }
}
