import {
  DestroyRef,
  Directive,
  ElementRef,
  LOCALE_ID,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  untracked,
  viewChild,
  type Signal,
} from "@angular/core";
import {
  CHART_CLASS,
  CHART_HEIGHT,
  CHART_TEXT,
  chartKeyClass,
  chartRootClass,
  chartKeyboardHint,
  chartScaleClass,
  focusChartSurface,
  mountChart,
  type ChartFileFormat,
  zoomEnabled,
  type ChartFrameKind,
  type ChartLegendItem,
  type ChartModel,
  type ChartRenderer,
  type ChartTextSize,
  type ChartPalette,
  type ChartValueFormat,
  type ChartView,
  type ChartZoomLoader,
  type ChartZoomRange,
  type MountedChart,
} from "@ui-organized/charts-core";
import { nextMachineId } from "@ui-organized/angular";

/** Marks the content shown in the plot's place when `data` is empty. */
@Directive({ selector: "[uioChartEmpty]", standalone: true })
export class UioChartEmpty {}

/**
 * The frame every chart shares: the same tree React's ChartFrame renders
 * (charts-core's frame.ts documents it), inside the caller's own `<figure>`.
 * The parity gate holds the two to it.
 */
export const CHART_FRAME_TEMPLATE = `
  <figcaption [class]="captionClass()">
    <span class="chart__label">{{ label() }}</span>
    @if (description(); as text) {
      <span class="chart__description">{{ text }}</span>
    }
  </figcaption>
  @if (legendItems() || scale() || zoomed() || tableToggle() || exportable()) {
    <div class="chart__controls">
      @if (legendItems(); as items) {
        <ul class="chart__legend" [attr.aria-label]="legendLabel()">
          @for (item of items; track item.key) {
            <li>
              <button
                type="button"
                class="chart__legend-item"
                [attr.aria-pressed]="!item.hidden"
                [attr.aria-disabled]="item.locked ? 'true' : null"
                [attr.data-series]="item.key"
                (click)="onLegend(item)"
              >
                <span [class]="keyClass(item.shape)" aria-hidden="true" [style.--chart-key-color]="item.colorVar"></span>
                <span class="chart__legend-label">{{ item.label }}</span>
              </button>
            </li>
          }
        </ul>
      }
      @if (scale(); as graded) {
        <div [class]="scaleClass(graded.kind)">
          <span class="chart__scale-label">{{ graded.label }}</span>
          <span class="chart__scale-ramp" aria-hidden="true">
            @for (color of graded.colors; track color) {
              <span class="chart__scale-step" [style.--chart-key-color]="color"></span>
            }
          </span>
          <span class="chart__scale-low">{{ graded.low }}</span>
          @if (graded.middle !== undefined) {
            <span class="chart__scale-middle">{{ graded.middle }}</span>
          }
          <span class="chart__scale-high">{{ graded.high }}</span>
        </div>
      }
      @if (zoomed()) {
        <button type="button" class="chart__zoom-reset" (click)="resetZoom($event)">{{ zoomResetText() }}</button>
      }
      @if (tableToggle()) {
        <button
          type="button"
          class="chart__view-toggle"
          [attr.aria-pressed]="shownView() === 'table'"
          (click)="toggleView()"
        >{{ tableToggleLabel() }}</button>
      }
      @if (exportable()) {
        <div class="chart__export" role="group" [attr.aria-label]="exportLabel()">
          <button type="button" class="chart__export-button" data-format="svg" (click)="save('svg', $event)">{{ exportSvgLabel() }}</button>
          <button type="button" class="chart__export-button" data-format="png" (click)="save('png', $event)">{{ exportPngLabel() }}</button>
        </div>
      }
    </div>
  }
  @if (loading() && isEmpty()) {
    <div class="chart__status">
      <span uioSkeleton variant="rounded" width="100%" height="100%"></span>
    </div>
  } @else if (isEmpty()) {
    <div class="chart__status">
      <ng-content select="[uioChartEmpty]"><div uioEmptyState size="sm" [title]="'No data'"></div></ng-content>
    </div>
  }
  <div class="chart__stage">
    <div #plot class="chart__plot" aria-hidden="true"></div>
    @if (focusable()) {
      <div
        class="chart__focus"
        tabindex="0"
        role="application"
        [attr.aria-label]="label()"
        [attr.aria-describedby]="hintId"
      ></div>
      <span [id]="hintId" hidden>{{ hintText() }}</span>
      <div class="chart__live chart__sr" aria-live="polite" aria-atomic="true"></div>
    }
  </div>
  <div class="chart__table-wrap">
    <table class="chart__table">
      <caption class="chart__sr">{{ label() }}</caption>
      <thead>
        <tr>
          <th scope="col">{{ table().indexLabel }}</th>
          @for (column of table().columns; track column.key) {
            <th scope="col">{{ column.label }}</th>
          }
        </tr>
      </thead>
      <tbody>
        @for (row of table().rows; track row.key) {
          <tr>
            <th scope="row">{{ row.header }}</th>
            @for (cell of row.cells; track $index) {
              <td>{{ cell }}</td>
            }
          </tr>
        }
      </tbody>
      @if (table().footnotes; as notes) {
        @if (notes.length) {
          <tfoot>
            @for (note of notes; track note.key) {
              <tr>
                <th scope="row">{{ note.header }}</th>
                <td [attr.colspan]="table().columns.length">{{ note.text }}</td>
              </tr>
            }
          </tfoot>
        }
      }
    </table>
  </div>
`;

/** The host bindings every framed chart puts on its `<figure>`. */
export const CHART_FRAME_HOST = {
  "[class]": "rootClass()",
  "[attr.data-view]": "shownView()",
  "[attr.aria-busy]": "loading() ? 'true' : null",
  "[style.--chart-height]": "model().height + 'px'",
};

/**
 * Brush and zoom live in a chunk of their own, fetched the first time a chart
 * turns `zoom` on; a page whose charts never zoom never loads it.
 */
const LOAD_ZOOM: ChartZoomLoader = () => import("@ui-organized/charts-core/zoom");

/** What a chart with nothing to hide reads as its hidden series. */
const NOTHING_HIDDEN: readonly string[] = [];

/**
 * What every framed chart takes, with the same names as React's. `view` is a
 * model, `[(view)]`, and left unbound starts from `defaultView`. A chart whose
 * legend hides series extends `UioSeriesChartBase`, which adds
 * `[(hiddenSeries)]`; one with nothing to hide, such as a funnel, takes neither.
 */
@Directive()
export abstract class UioChartBase {
  /** What the chart shows ("Revenue by month"). It names the figure and its table. */
  readonly label = input.required<string>();
  readonly description = input<string | undefined>(undefined);
  readonly captionVisible = input(true, { transform: booleanAttribute });
  readonly height = input(CHART_HEIGHT, { transform: numberAttribute });
  /**
   * How large the chart's text is: `"sm"` for a dense dashboard (10px plot
   * labels, 12px legend), `"md"` (12px and 14px) or `"lg"` for a chart read
   * from further away (14px and 16px). The axis ticks, the data, reference,
   * node and cell labels, the legend and the Table toggle follow it; the
   * caption, readout and table keep their sizes. Default "md".
   */
  readonly textSize = input<ChartTextSize>("md");
  /**
   * Which colours the series take. `"categorical"`, the default, is the
   * fourteen-colour palette, led by the brand. `"brand"` is four shades of the
   * brand, for a chart that should read as the brand: a fifth series and on
   * take the categorical palette from slot 2, a donut folds past its fourth
   * slice, and a chart coloured by value uses the brand's hue. Keep to
   * `"categorical"` when the reader compares more than four series.
   */
  readonly palette = input<ChartPalette>("categorical");
  readonly legend = input<boolean | "auto">("auto");
  readonly legendLabel = input<string>(CHART_TEXT.legendLabel);
  readonly view = model<ChartView | undefined>(undefined);
  readonly defaultView = input<ChartView>("chart");
  readonly tableToggle = input(true, { transform: booleanAttribute });
  readonly tableToggleLabel = input<string>(CHART_TEXT.tableToggleLabel);
  /**
   * Offer a Download group after the table toggle: an SVG and a PNG button
   * that save the chart as a reader sees it, its label as a title, its legend
   * and its plot (the plot even in table view). Its code loads on the first
   * click. Default false.
   */
  readonly exportable = input(false, { transform: booleanAttribute });
  /** The saved file's name, without its extension. Default: the label, slugified (`revenue-by-month`). */
  readonly exportFilename = input<string | undefined>(undefined);
  /** The Download group's accessible name. Default "Download". */
  readonly exportLabel = input<string>(CHART_TEXT.exportLabel);
  /** The SVG button's text. Default "SVG". */
  readonly exportSvgLabel = input<string>(CHART_TEXT.exportSvgLabel);
  /** The PNG button's text. Default "PNG". */
  readonly exportPngLabel = input<string>(CHART_TEXT.exportPngLabel);
  /**
   * Make the plot a tab stop whose readouts the keyboard steps through: arrows,
   * Home and End move, Enter pins, Escape clears, and each step is announced.
   * Off, or with `tooltip` off, the plot takes no focus. Default true.
   */
  readonly keyboard = input(true, { transform: booleanAttribute });
  /** What a screen reader says the keys do when the plot takes focus. Default: an English sentence. */
  readonly keyboardHint = input<string>(CHART_TEXT.keyboardHint);
  readonly loading = input(false, { transform: booleanAttribute });
  readonly valueFormat = input<ChartValueFormat | undefined>(undefined);
  /** Locale for every number and date. Default: the app's `LOCALE_ID`, which is en-US unless the app provides one. */
  readonly locale = input<string | undefined>(undefined);
  readonly tooltip = input<boolean | undefined>(undefined);

  private readonly appLocale = inject(LOCALE_ID);
  /** The locale the chart writes in: `locale`, else the app's `LOCALE_ID`. */
  protected readonly resolvedLocale = computed(() => this.locale() || this.appLocale);

  protected abstract readonly kind: ChartFrameKind;
  /** charts-core's model for this kind, built from the inputs and `hidden()`. */
  protected abstract readonly model: Signal<ChartModel<unknown>>;
  /** charts-core's renderer for this kind, which draws the model's spec. */
  protected abstract readonly renderer: ChartRenderer<unknown>;

  /** The series the legend hides: none, unless the chart can hide them. */
  protected readonly hidden: Signal<readonly string[]> = computed(() => NOTHING_HIDDEN);
  protected readonly spec = computed(() => this.model().spec);
  protected readonly legendItems = computed(() => this.model().legendItems);
  protected readonly scale = computed(() => this.model().scale ?? null);
  protected readonly table = computed(() => this.model().table);
  protected readonly isEmpty = computed(() => this.model().isEmpty);
  protected readonly focusable = computed(() => this.keyboard() && this.model().readouts);
  // React uses useId() here; this is Angular's equivalent.
  protected readonly hintId = `chart:${nextMachineId()}:hint`;
  protected readonly shownView = computed(() => this.view() ?? this.defaultView());
  protected readonly rootClass = computed(() =>
    chartRootClass(this.kind, this.textSize(), this.palette()),
  );
  protected readonly captionClass = computed(() =>
    this.captionVisible() ? CHART_CLASS.caption : `${CHART_CLASS.caption} ${CHART_CLASS.srOnly}`,
  );
  protected readonly keyClass = chartKeyClass;
  protected readonly scaleClass = chartScaleClass;
  /** A zoomable chart is zoomed: the controls offer Reset zoom. Never, on others. */
  protected readonly zoomed: Signal<boolean> = computed(() => false);
  protected readonly zoomResetText: Signal<string> = computed(() => CHART_TEXT.zoomResetLabel);
  /** The focus surface's hint, which on a zoomable chart names the zoom keys. */
  protected readonly hintText: Signal<string> = computed(() => this.keyboardHint());

  private readonly plot = viewChild.required<ElementRef<HTMLElement>>("plot");

  constructor() {
    // A subclass's fields are set after this constructor returns, so the
    // renderer is read when the plot mounts, not here.
    mountPlot(
      this.plot,
      () => this.spec(),
      () => this.renderer,
    );
  }

  protected onLegend(item: ChartLegendItem): void {
    if (item.locked) return;
    const next = this.model().nextHidden(item.key);
    if (next) this.setHidden(next);
  }

  /** Take the series the legend leaves hidden. A chart with nothing to hide has none to take. */
  protected setHidden(next: readonly string[]): void {
    void next;
  }

  /**
   * Save the chart as a file. The download code loads on the first click, so
   * a page whose charts aren't exportable never ships it.
   */
  protected save(format: ChartFileFormat, event: MouseEvent): void {
    const figure = (event.currentTarget as HTMLElement).closest("figure");
    if (!figure) return;
    const filename = this.exportFilename();
    void import("@ui-organized/charts-core/download").then(({ downloadChart }) =>
      downloadChart(figure, format, filename),
    );
  }

  protected toggleView(): void {
    this.view.set(this.shownView() === "table" ? "chart" : "table");
  }

  /** Show every row again. Only a zoomable chart has the button. */
  protected resetZoom(event: Event): void {
    void event;
  }
}

/**
 * A chart whose legend hides series. `hiddenSeries` is a model,
 * `[(hiddenSeries)]`, and left unbound starts from `defaultHiddenSeries`.
 */
@Directive()
export abstract class UioSeriesChartBase extends UioChartBase {
  readonly hiddenSeries = model<readonly string[] | undefined>(undefined);
  readonly defaultHiddenSeries = input<readonly string[]>([]);

  protected override readonly hidden = computed(
    () => this.hiddenSeries() ?? this.defaultHiddenSeries(),
  );

  protected override setHidden(next: readonly string[]): void {
    this.hiddenSeries.set(next);
  }
}

/**
 * A chart the reader can zoom: line, area, bar (not horizontal), composed and
 * candlestick. `zoomRange` is a model, `[(zoomRange)]`, and left unbound
 * starts from `defaultZoomRange`. A subclass spreads `zoomInput()` into its
 * model's input.
 */
@Directive()
export abstract class UioZoomChartBase extends UioSeriesChartBase {
  /**
   * Let the reader zoom into a stretch of the index: a brush strip under the
   * plot, Ctrl or Cmd with the wheel over it, and `+`, `-` and `0` on the
   * focused plot. The axes, readouts and keyboard steps follow the range; the
   * table keeps every row. Not on horizontal bars. Default false.
   */
  readonly zoom = input(false, { transform: booleanAttribute });
  /**
   * The range shown, both ends included, in index values as the rows hold
   * them (`{ from: "Mar", to: "Aug" }`, or two dates), or null for every row.
   * With a line chart's `window`, null shows the window.
   */
  readonly zoomRange = model<ChartZoomRange | null | undefined>(undefined);
  /** The range to start from when `zoomRange` is not bound. Default null. */
  readonly defaultZoomRange = input<ChartZoomRange | null>(null);
  /** The button shown while zoomed, which shows every row again. Default "Reset zoom". */
  readonly zoomResetLabel = input<string>(CHART_TEXT.zoomResetLabel);

  /** null is a range ("every row"), so only undefined means "not bound". */
  private readonly range = computed(() => {
    const bound = this.zoomRange();
    return bound === undefined ? this.defaultZoomRange() : bound;
  });
  /** One function for the chart's life: the spec holds it. */
  private readonly askRange = (next: ChartZoomRange | null) => this.zoomRange.set(next);
  private readonly zoomable = computed(() =>
    zoomEnabled(this.model().spec as { zoom?: boolean; orientation?: unknown }),
  );

  protected override readonly zoomed = computed(() => this.zoomable() && this.range() !== null);
  protected override readonly zoomResetText = computed(() => this.zoomResetLabel());
  protected override readonly hintText = computed(() =>
    chartKeyboardHint(this.keyboardHint(), this.zoomable()),
  );

  /** The zoom fields of the model's input: none while `zoom` is off. */
  protected zoomInput() {
    return this.zoom()
      ? {
          zoom: true,
          zoomRange: this.range(),
          onZoomRangeChange: this.askRange,
          loadZoom: LOAD_ZOOM,
        }
      : {};
  }

  protected override resetZoom(event: Event): void {
    // The button goes once the chart is whole again; focus stays on the chart.
    focusChartSurface(event.currentTarget as Element);
    this.zoomRange.set(null);
  }
}

/**
 * Hand the plot box to charts-core after the first render, and every new spec
 * after that. `afterNextRender` never runs on the server, so a server render
 * leaves the box empty at its height, as the other three libraries do. The
 * renderer is read once, at mount: a component draws one kind all its life.
 */
export function mountPlot<S>(
  plot: Signal<ElementRef<HTMLElement>>,
  spec: () => S,
  renderer: () => ChartRenderer<S>,
): void {
  let chart: MountedChart<S> | null = null;
  afterNextRender(() => {
    chart = mountChart(plot().nativeElement, untracked(spec), renderer());
  });
  effect(() => {
    const next = spec();
    untracked(() => chart?.update(next));
  });
  inject(DestroyRef).onDestroy(() => {
    chart?.destroy();
    chart = null;
  });
}
