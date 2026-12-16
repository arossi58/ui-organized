import {
  Component,
  Directive,
  Injector,
  afterNextRender,
  computed,
  contentChild,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioAccordion,
  UioButton,
  UioCheckbox,
  UioRadioGroup,
  UioRange,
  UioSheet,
  UioSheetClose,
  UioSheetFooter,
  UioSheetTitle,
  UioSheetTrigger,
  UioTag,
  nextMachineId,
  type AccordionItem,
} from "@ui-organized/angular";
import {
  activeFilterCountLabel,
  activeFilterFocusIndex,
  activeFilterKey,
  activeFilters,
  blockCategoryFiltersStyles,
  clearFilters,
  filterGroupValues,
  filterOptionLabel,
  filterRange,
  filterValueLabel,
  removeActiveFilter,
  removeFilterLabel,
  setFilterRangeEnd,
  toggleFilterValue,
  type BlockActiveFilterData,
  type BlockCategoryFiltersVariant,
  type BlockFilterRangeGroupData,
} from "@ui-organized/blocks-core";
import { BlockItemView, itemViews } from "./block-item-view";
import type { BlockHeadingLevel, CategoryFiltersGroup, CategoryFiltersValue } from "./types";

/** The panel in place, and the Sheet: each holds the filters, and focus stays in the one it was in. */
const SCOPE = ".block-category-filters__panel, .block-category-filters__sheet";
const TITLE = ".block-category-filters__title";
const CHIP_REMOVE = ".block-category-filters__chip .tag__remove";

/** What the filters narrow, beside the panel: a ProductGrid, usually. */
@Directive({ selector: "[uioCategoryFiltersContent]", standalone: true })
export class UioCategoryFiltersContent {}

/**
 * The filters beside a list of products: groups of checkboxes, radios and
 * ranges that open and close, with what is chosen shown as removable chips.
 *
 * `responsive` keeps the panel in place where the block is wide enough and
 * puts it in a Sheet behind a button where it isn't. Both are rendered, and
 * the block's own width shows one; the Sheet's content exists only while it
 * is open. The block filters nothing itself: it reports the value, and the
 * caller narrows the list and passes back how many are left.
 *
 * ```html
 * <div
 *   uioCategoryFilters
 *   title="Filters"
 *   triggerLabel="Filters"
 *   applyLabel="Show results"
 *   [groups]="groups"
 *   (filtersChange)="filter($event)"
 * >
 *   <section uioCategoryFiltersContent uioProductGrid [products]="shown()"></section>
 * </div>
 * ```
 */
@Component({
  selector: "[uioCategoryFilters]",
  standalone: true,
  imports: [
    NgTemplateOutlet,
    BlockItemView,
    UioAccordion,
    UioButton,
    UioCheckbox,
    UioRadioGroup,
    UioRange,
    UioSheet,
    UioSheetClose,
    UioSheetFooter,
    UioSheetTitle,
    UioSheetTrigger,
    UioTag,
  ],
  template: `
    <!-- One template a group, which each Accordion renders: the group's control. -->
    @for (view of groupViews(); track view.group.id) {
      <ng-template [uioBlockItemView]="view.group.id">
        @switch (view.group.type) {
          @case ("range") {
            <div class="block-category-filters__range">
              <div
                uioRange
                #low
                [aria-label]="rangeMinLabel()"
                [size]="'sm'"
                [min]="view.range!.min"
                [max]="view.range!.max"
                [step]="view.range!.step ?? 1"
                [value]="rangeOf(view.range!)[0]"
                [formatValue]="view.format"
                (valueChange)="setRangeEnd(view.range!, 'low', $event, low)"
              ></div>
              <div
                uioRange
                #high
                [aria-label]="rangeMaxLabel()"
                [size]="'sm'"
                [min]="view.range!.min"
                [max]="view.range!.max"
                [step]="view.range!.step ?? 1"
                [value]="rangeOf(view.range!)[1]"
                [formatValue]="view.format"
                (valueChange)="setRangeEnd(view.range!, 'high', $event, high)"
              ></div>
            </div>
          }
          @case ("radio") {
            <!-- An empty value is no option's, so nothing is chosen. -->
            <div
              uioRadioGroup
              #radio
              class="block-category-filters__options"
              [aria-label]="view.group.label"
              [options]="view.options"
              [value]="chosenIn(view.group)[0] ?? ''"
              (valueChange)="$event !== undefined && choose(view.group, $event, radio)"
            ></div>
          }
          @default {
            <ul class="block-category-filters__options">
              @for (option of view.options; track option.value) {
                <li class="block-category-filters__option">
                  <label
                    uioCheckbox
                    #box
                    [label]="option.label"
                    [checked]="chosenIn(view.group).includes(option.value)"
                    [disabled]="option.disabled ?? false"
                    (checkedChange)="toggle(view.group, option.value, $event, box)"
                  ></label>
                </li>
              }
            </ul>
          }
        }
      </ng-template>
    }

    <div class="block-category-filters__layout">
      @if (variant() === "responsive") {
        <div class="block-category-filters__bar">
          <button
            uioSheetTrigger
            [sheet]="sheet()"
            class="btn btn--secondary btn--md block-category-filters__trigger"
          >
            {{ triggerLabel() }}
            @if (count() > 0) {
              <span
                uioTag
                class="block-category-filters__count"
                [variant]="'brand'"
                [size]="'sm'"
                [shape]="'pill'"
              >
                <span aria-hidden="true">{{ count() }}</span>
                <span class="block-category-filters__sr">{{ countWords() }}</span>
              </span>
            }
          </button>
        </div>
      }
      <div class="block-category-filters__panel" role="group" [attr.aria-labelledby]="titleId">
        <div class="block-category-filters__header">
          @switch (headingLevel()) {
            @case (1) {
              <h1 [id]="titleId" [class]="titleClass" tabindex="-1">{{ title() }}</h1>
            }
            @case (3) {
              <h3 [id]="titleId" [class]="titleClass" tabindex="-1">{{ title() }}</h3>
            }
            @case (4) {
              <h4 [id]="titleId" [class]="titleClass" tabindex="-1">{{ title() }}</h4>
            }
            @case (5) {
              <h5 [id]="titleId" [class]="titleClass" tabindex="-1">{{ title() }}</h5>
            }
            @case (6) {
              <h6 [id]="titleId" [class]="titleClass" tabindex="-1">{{ title() }}</h6>
            }
            @default {
              <h2 [id]="titleId" [class]="titleClass" tabindex="-1">{{ title() }}</h2>
            }
          }
          <ng-container [ngTemplateOutlet]="clearButton" />
        </div>
        <ng-container [ngTemplateOutlet]="body" />
      </div>
      @if (resultsLabel() !== undefined) {
        <!-- Empty at first, and said after each change to the result. -->
        <p class="block-category-filters__status" role="status">{{ announcement() }}</p>
      }
      @if (content()) {
        <div class="block-category-filters__content">
          <ng-content select="[uioCategoryFiltersContent]" />
        </div>
      }
      @if (variant() === "responsive") {
        <uio-sheet
          side="start"
          size="sm"
          panelClass="block-category-filters__sheet"
          [open]="isOpen()"
          (openChange)="isOpen.set($event)"
        >
          @if (isOpen()) {
            <h2 uioSheetTitle class="block-category-filters__title" tabindex="-1">{{ title() }}</h2>
            <ng-container [ngTemplateOutlet]="body" />
            <div uioSheetFooter class="block-category-filters__footer">
              @if (resultsLabel() !== undefined) {
                <p class="block-category-filters__results text-default-body-medium" role="status">
                  {{ resultsLabel() }}
                </p>
              }
              <ng-container [ngTemplateOutlet]="clearButton" />
              <button uioSheetClose class="btn btn--primary btn--md block-category-filters__apply">
                {{ applyLabel() }}
              </button>
            </div>
          }
        </uio-sheet>
      }
    </div>

    <ng-template #clearButton>
      @if (clearLabel() != null && count() > 0) {
        <button
          uioButton
          [intent]="'ghost'"
          [size]="'sm'"
          class="block-category-filters__clear"
          (click)="clear($event)"
        >
          {{ clearLabel() }}
        </button>
      }
    </ng-template>

    <!-- Drawn in the panel and, while it is open, in the Sheet. -->
    <ng-template #body>
      <div class="block-category-filters__body">
        @if (showActive() && count() > 0) {
          <ul class="block-category-filters__active">
            @for (chip of chips(); track chip.key; let at = $index) {
              <li class="block-category-filters__chip">
                <span
                  uioTag
                  [variant]="'neutral'"
                  [appearance]="'subtle'"
                  [removable]="true"
                  [removeLabel]="chip.removeLabel"
                  (remove)="remove($event, chip.filter, at)"
                  >{{ chip.filter.label }}</span
                >
              </li>
            }
          </ul>
        }
        <div
          uioAccordion
          class="block-category-filters__groups"
          [size]="'sm'"
          [headingLevel]="groupLevel()"
          [value]="everyGroup()"
          [items]="items()"
        ></div>
      </div>
    </ng-template>
  `,
  host: {
    "[class]": "hostClass()",
    "[attr.title]": "null",
  },
})
export class UioCategoryFilters {
  /** The groups of filters, in order: checkboxes, radios or a range each. */
  readonly groups = input<readonly CategoryFiltersGroup[]>([]);
  /**
   * What is chosen, by group id. Bound, the block shows it until it changes:
   * answer `(filtersChange)` to follow the reader. Unbound, the block keeps
   * the choice itself.
   */
  readonly value = input<CategoryFiltersValue | undefined>(undefined);
  /** What is chosen at first, while `value` is unbound. */
  readonly defaultValue = input<CategoryFiltersValue | undefined>(undefined);
  /**
   * `responsive` puts the panel in a Sheet behind a button where the block is
   * narrow; `inline` keeps it in place at every width. Defaults to `responsive`.
   */
  readonly variant = input<BlockCategoryFiltersVariant>("responsive");
  /** The panel's title, and the Sheet's, such as "Filters". */
  readonly title = input.required<string>();
  /** The title's heading level; each group's is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The button that opens the Sheet, such as "Filters". Needed while `responsive`. */
  readonly triggerLabel = input<string | undefined>(undefined);
  /** The Sheet's closing button, such as "Show results". Needed while `responsive`. */
  readonly applyLabel = input<string | undefined>(undefined);
  /** The button that clears every filter, such as "Clear all". Without it there is none. */
  readonly clearLabel = input<string | undefined>(undefined);
  /** Whether what is chosen is shown as chips over the groups. Defaults to `true`. */
  readonly showActive = input(true);
  /** A chip's remove button. `{label}` is the chip's text. */
  readonly removeLabel = input("Remove filter: {label}");
  /** The count on the Sheet's button, in words. `{count}` is the number. */
  readonly activeCountLabel = input("Active filters: {count}");
  /** The name of a range's lower slider. Defaults to "Minimum". */
  readonly rangeMinLabel = input("Minimum");
  /** The name of a range's upper slider. Defaults to "Maximum". */
  readonly rangeMaxLabel = input("Maximum");
  /**
   * How many the filters leave, in your words, such as "12 products". It is
   * said when it changes, and shown in the Sheet's footer.
   */
  readonly resultsLabel = input<string | undefined>(undefined);

  /** The reader changed a filter: the whole value, by group id. */
  readonly filtersChange = output<CategoryFiltersValue>();

  protected readonly content = contentChild(UioCategoryFiltersContent);
  protected readonly sheet = viewChild(UioSheet);
  private readonly views = viewChildren(BlockItemView);

  private readonly injector = inject(Injector);

  protected readonly titleId = `block:${nextMachineId()}:title`;
  protected readonly titleClass = "block-category-filters__title text-strong-heading-small";
  protected readonly groupLevel = computed(
    () => Math.min(this.headingLevel() + 1, 6) as 2 | 3 | 4 | 5 | 6,
  );

  protected readonly isOpen = signal(false);

  private readonly own = signal<CategoryFiltersValue | undefined>(undefined);
  private readonly current = computed(
    () => this.value() ?? this.own() ?? this.defaultValue() ?? {},
  );
  private readonly active = computed(() => activeFilters(this.groups(), this.current()));
  protected readonly count = computed(() => this.active().length);
  protected readonly countWords = computed(() =>
    activeFilterCountLabel(this.activeCountLabel(), this.count()),
  );
  protected readonly chips = computed(() => {
    const template = this.removeLabel();
    return this.active().map((filter) => ({
      key: activeFilterKey(filter),
      filter,
      removeLabel: removeFilterLabel(template, filter.label),
    }));
  });

  /** Each group with what its control is given, which only the groups change. */
  protected readonly groupViews = computed(() =>
    this.groups().map((group) => ({
      group,
      range: group.type === "range" ? group : undefined,
      format: (amount: number) =>
        filterValueLabel(group.type === "range" ? group.valueLabel : undefined, amount),
      options:
        group.type === "range"
          ? []
          : group.options.map((option) => ({
              value: option.value,
              label: filterOptionLabel(option),
              disabled: option.disabled,
            })),
    })),
  );
  /** Every group open, as each Accordion starts. */
  protected readonly everyGroup = computed(() => this.groups().map((group) => group.id));
  protected readonly items = computed<AccordionItem[]>(() => {
    const templates = itemViews(this.views);
    return this.groups().map((group) => ({
      value: group.id,
      title: group.label,
      content: templates.get(group.id),
    }));
  });

  /** Said after a change, never at first: the region starts empty. */
  protected readonly announcement = signal("");

  protected readonly hostClass = computed(() =>
    blockCategoryFiltersStyles({ variant: this.variant(), content: this.content() != null }),
  );

  constructor() {
    let last: string | undefined;
    let seen = false;
    effect(() => {
      const label = this.resultsLabel();
      untracked(() => {
        const first = !seen;
        seen = true;
        if (first || last === label) {
          last = label;
          return;
        }
        last = label;
        this.announcement.set(label ?? "");
      });
    });
  }

  protected chosenIn(group: CategoryFiltersGroup): string[] {
    return filterGroupValues(group, this.current());
  }

  protected rangeOf(group: BlockFilterRangeGroupData): [number, number] {
    return filterRange(group, this.current());
  }

  private change(next: CategoryFiltersValue): void {
    if (next === this.current()) return;
    if (this.value() === undefined) this.own.set(next);
    this.filtersChange.emit(next);
  }

  // The library's controls keep what was picked from them. Each handler puts
  // its control back on what the block holds, where that is something else: a
  // range's end stopped by the other, or a value the caller didn't follow.

  protected toggle(
    group: CategoryFiltersGroup,
    option: string,
    on: boolean,
    control: UioCheckbox,
  ): void {
    this.change(toggleFilterValue(this.current(), group, option, on));
    // After the press has drawn, or a box the browser checked would stay so.
    afterNextRender(
      () => {
        const held = this.chosenIn(group).includes(option);
        if (control.checked() !== held) control.checked.set(held);
      },
      { injector: this.injector },
    );
  }

  protected choose(group: CategoryFiltersGroup, option: string, control: UioRadioGroup): void {
    this.change(toggleFilterValue(this.current(), group, option, true));
    afterNextRender(
      () => {
        const held = this.chosenIn(group)[0] ?? "";
        if ((control.value() ?? "") !== held) control.value.set(held);
      },
      { injector: this.injector },
    );
  }

  protected setRangeEnd(
    group: BlockFilterRangeGroupData,
    end: "low" | "high",
    amount: number | undefined,
    control: UioRange,
  ): void {
    if (amount === undefined) return;
    this.change(setFilterRangeEnd(this.current(), group, end, amount));
    const held = this.rangeOf(group)[end === "low" ? 0 : 1];
    if (control.value() !== held) control.value.set(held);
  }

  /**
   * A removed chip and a pressed "clear" both take the focused button away
   * with them. Focus moves to the chip that took its place, or to the title,
   * in the panel or the Sheet the press was in.
   */
  private moveFocus(event: Event, index: number): void {
    const scope = (event.target as Element | null)?.closest(SCOPE);
    if (!scope) return;
    afterNextRender(
      () => {
        const chips = scope.querySelectorAll<HTMLElement>(CHIP_REMOVE);
        const target =
          (index >= 0 ? chips[index] : undefined) ?? scope.querySelector<HTMLElement>(TITLE);
        target?.focus();
      },
      { injector: this.injector },
    );
  }

  protected remove(event: Event, chip: BlockActiveFilterData, at: number): void {
    this.moveFocus(event, activeFilterFocusIndex(this.count() - 1, at));
    this.change(removeActiveFilter(this.current(), [...this.groups()], chip));
  }

  protected clear(event: Event): void {
    this.moveFocus(event, -1);
    this.change(clearFilters());
  }
}
