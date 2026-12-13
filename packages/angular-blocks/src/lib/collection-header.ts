import {
  Component,
  Directive,
  computed,
  contentChild,
  input,
  output,
  signal,
  viewChild,
} from "@angular/core";
import {
  UioSearchInput,
  UioSectionHeaderActions,
  UioTabs,
  type TabItem,
} from "@ui-organized/angular";
import {
  blockCollectionHeaderStyles,
  type BlockCategoryData,
  type BlockCollectionHeaderAlign,
} from "@ui-organized/blocks-core";
import { blockFilter, holdFilterValue } from "./block-filter";
import { BlockHeading } from "./block-heading";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, CollectionHeaderSearch } from "./types";

/** CollectionHeader's actions: buttons or links beside the heading. */
@Directive({ selector: "[uioCollectionHeaderActions]", standalone: true })
export class UioCollectionHeaderActions {}

/**
 * One highlighted entry, under the heading and above the controls: a BlogPosts
 * with one post, or a card of the page's own.
 */
@Directive({ selector: "[uioCollectionHeaderFeatured]", standalone: true })
export class UioCollectionHeaderFeatured {}

/**
 * The top of a listing page: its heading, one featured entry, and the
 * controls that narrow the list, a tab per category and a search box.
 *
 * It owns no list. The page puts its own under it and shares the state:
 * `category` and `query` in, `(categoryChange)` and `(queryChange)` out, or
 * `[(category)]` and `[(query)]`. So it does no matching and draws no live
 * region; the list block under it says how many entries a change left. The
 * title names the section, unless `aria-label` or `aria-labelledby` on the
 * host does.
 *
 * Unbound, the block keeps `category` and `query` itself, starting from
 * `defaultCategory` and `defaultQuery`. Bound one way, they stay where you
 * hold them until you answer the change.
 *
 * ```html
 * <section
 *   uioCollectionHeader
 *   title="Notes from the team"
 *   [categories]="categories"
 *   allLabel="All posts"
 *   [search]="{ placeholder: 'Search posts' }"
 *   [(category)]="category"
 *   [(query)]="query"
 * ></section>
 * ```
 */
@Component({
  selector: "[uioCollectionHeader]",
  standalone: true,
  imports: [BlockHeading, UioSearchInput, UioSectionHeaderActions, UioTabs],
  template: `
    <div [class]="innerClass()">
      <div class="block-collection-header__layout">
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
              <div uioSectionHeaderActions>
                <ng-content select="[uioCollectionHeaderActions]" />
              </div>
            }
          </div>
        }
        @if (featured()) {
          <div class="block-collection-header__featured">
            <ng-content select="[uioCollectionHeaderFeatured]" />
          </div>
        }
        @if (categories() != null || search() != null) {
          <div class="block-collection-header__controls">
            @if (categories() != null) {
              <div
                class="block-collection-header__filter"
                role="group"
                [attr.aria-label]="filterLabel()"
              >
                <div
                  uioTabs
                  [tabs]="tabs()"
                  [value]="filter.selected()"
                  (valueChange)="filter.choose($event)"
                ></div>
              </div>
            }
            @if (search(); as box) {
              <div class="block-collection-header__search">
                <div
                  uioSearchInput
                  [aria-label]="box.label ?? 'Search'"
                  [placeholder]="box.placeholder"
                  [value]="searched()"
                  (valueChange)="changeQuery($event)"
                ></div>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class UioCollectionHeader extends TitledBlockSection {
  /** A word or two above the title naming the collection, such as "Blog". */
  readonly eyebrow = input<string | undefined>(undefined);
  /**
   * The page's title, an `<h1>` unless `headingLevel` says otherwise. Without
   * one there's no heading: name the section with `aria-label` on the host.
   */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level. Defaults to 1: this block is usually the page's heading. */
  readonly headingLevel = input<BlockHeadingLevel>(1);
  /** Whether the heading and the controls start at the edge or centre. Defaults to `start`. */
  readonly align = input<BlockCollectionHeaderAlign>("start");
  /**
   * The categories the page's list can be narrowed to, in the order to show
   * them: a tab for each, after one that shows them all. Without them there's
   * no filter.
   */
  readonly categories = input<readonly BlockCategoryData[] | undefined>(undefined);
  /** The first tab's text, which shows every entry, such as "All". Give one with `categories`. */
  readonly allLabel = input<string | undefined>(undefined);
  /**
   * The chosen category's id, or `null` for all of them. Unbound, the block
   * keeps it, starting from `defaultCategory`; bound, it is yours, and
   * `[(category)]` keeps the two together. An id no category has counts as
   * `null`.
   */
  readonly category = input<string | null | undefined>(undefined);
  /** The category chosen at first while `category` is unset. Defaults to `null`, all of them. */
  readonly defaultCategory = input<string | null>(null);
  /** Shows a search box beside the filter. The page narrows its own list by the text. */
  readonly search = input<CollectionHeaderSearch | undefined>(undefined);
  /**
   * The search text. Unbound, the block keeps it, starting from
   * `defaultQuery`; bound, it is yours, and `[(query)]` keeps the two together.
   */
  readonly query = input<string | undefined>(undefined);
  /** The search text at first while `query` is unset. Defaults to empty. */
  readonly defaultQuery = input("");
  /** The filter's accessible name. Defaults to "Category". */
  readonly filterLabel = input("Category");

  /** The filter changed: a category's id, or `null` for all. */
  readonly categoryChange = output<string | null>();
  /** The search text changed, the clear button's press included. */
  readonly queryChange = output<string>();

  protected readonly actions = contentChild(UioCollectionHeaderActions);
  protected readonly featured = contentChild(UioCollectionHeaderFeatured);
  private readonly tabsControl = viewChild(UioTabs);

  protected readonly filter = blockFilter({
    entries: () => this.categories() ?? [],
    shown: () => this.categories() != null,
    value: this.category,
    defaultValue: this.defaultCategory,
    allLabel: this.allLabel,
    change: (id) => this.categoryChange.emit(id),
  });
  /** Every tab's panel is empty: the block owns no list, and the stylesheet hides the panels. */
  protected readonly tabs = computed<TabItem[]>(() => this.filter.options());

  private readonly ownQuery = signal<string | undefined>(undefined);
  protected readonly searched = computed(
    () => this.query() ?? this.ownQuery() ?? this.defaultQuery(),
  );

  constructor() {
    super();
    holdFilterValue(this.tabsControl, this.filter.selected);
  }

  protected changeQuery(next: string): void {
    if (next === this.searched()) return;
    if (this.query() === undefined) this.ownQuery.set(next);
    this.queryChange.emit(next);
  }

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockCollectionHeaderStyles({ align: this.align() });
  }
}
