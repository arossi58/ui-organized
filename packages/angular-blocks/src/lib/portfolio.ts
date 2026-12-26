import {
  Component,
  Directive,
  Injector,
  TemplateRef,
  computed,
  contentChild,
  inject,
  input,
  output,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { UioSectionHeaderActions, UioTabs, type TabItem } from "@ui-organized/angular";
import {
  blockPortfolioListStyles,
  blockPortfolioStyles,
  filterPortfolio,
  portfolioKey,
  type BlockAlign,
  type BlockGalleryAspectRatio,
  type BlockPortfolioColumns,
  type BlockPortfolioVariant,
} from "@ui-organized/blocks-core";
import { BlockEntry } from "./block-entry";
import { blockFilter, filterAnnouncement, holdFilterValue } from "./block-filter";
import { BlockHeading } from "./block-heading";
import { UioBlockLink, blockLinkList } from "./block-link";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, PortfolioFilter, PortfolioItem } from "./types";

/** Portfolio's actions: buttons or links beside the heading. */
@Directive({ selector: "[uioPortfolioActions]", standalone: true })
export class UioPortfolioActions {}

/**
 * What shows in place of the list when the filter leaves nothing, such as "No
 * projects here yet". Give one whenever the block has a filter.
 */
@Directive({ selector: "[uioPortfolioNoResults]", standalone: true })
export class UioPortfolioNoResults {}

/**
 * A heading over projects, in equal cells or a masonry, with a category
 * filter to narrow them.
 *
 * The projects are a list, and each is an article whose title is a heading
 * one level below the section's. A project with an `href` is one link, its
 * title, stretched over the whole card: give the block an
 * `ng-template[uioBlockLink]` to render those as router links. The filter is a
 * row of tabs, and the chosen tab's panel holds the list; after it changes, a
 * polite live region says how many projects are left. The title names the
 * section, unless `aria-label` or `aria-labelledby` on the host does.
 *
 * Unbound, the block keeps `category` itself, starting from
 * `defaultCategory`; `[(category)]` keeps it in yours.
 *
 * ```html
 * <section uioPortfolio title="Selected work" [items]="projects" [filter]="filter">
 *   <p uioPortfolioNoResults>No projects here yet.</p>
 * </section>
 * ```
 */
@Component({
  selector: "[uioPortfolio]",
  host: {
    // `align` is an input; left as an attribute it right-aligns a div's text (#293).
    "[attr.align]": "null",
  },
  standalone: true,
  imports: [BlockEntry, BlockHeading, NgTemplateOutlet, UioSectionHeaderActions, UioTabs],
  template: `
    <div [class]="innerClass()">
      <div class="block-portfolio__layout">
        @if (title() != null) {
          <div
            uioBlockHeading
            [size]="'lg'"
            [align]="align()"
            [title]="title()!"
            [description]="description()"
            [headingLevel]="headingLevel()"
            [titleId]="titleId"
          >
            @if (actions()) {
              <div uioSectionHeaderActions><ng-content select="[uioPortfolioActions]" /></div>
            }
          </div>
        }
        <div class="block-portfolio__body">
          @if (filter() != null) {
            <div class="block-portfolio__filter" role="group" [attr.aria-label]="filterLabel()">
              <!-- Only the chosen tab's panel holds the list: the others are hidden, and stay empty. -->
              <div
                uioTabs
                class="block-portfolio__tabs"
                [tabs]="tabs()"
                [value]="choice.selected()"
                (valueChange)="$event !== undefined && choice.choose($event)"
              ></div>
            </div>
            <!-- Empty at first, and said after each change to the filter. -->
            <p class="block-portfolio__status" role="status">{{ announcement() }}</p>
          } @else {
            <ng-container [ngTemplateOutlet]="list" />
          }
        </div>
      </div>
    </div>

    <!-- The projects the filter leaves, or what stands in for them. -->
    <ng-template #list>
      @if (shown().length > 0) {
        <ul [class]="listClass()">
          @for (entry of shown(); track entry.key) {
            <li class="block-portfolio__item">
              <article
                uioBlockEntry
                [layout]="'stacked'"
                [level]="itemLevel()"
                [image]="entry.item.image"
                [tags]="entry.item.tags"
                [tagsFirst]="false"
                [title]="entry.item.title"
                [text]="entry.item.description"
                [link]="entry.link"
                [linkTemplate]="linkTemplate()"
              ></article>
            </li>
          }
        </ul>
      } @else if (noResults()) {
        <div class="block-portfolio__empty"><ng-content select="[uioPortfolioNoResults]" /></div>
      }
    </ng-template>
  `,
})
export class UioPortfolio extends TitledBlockSection {
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise.
   * Without one there's no heading, and a project's title takes its level.
   */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; each project's title is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The projects, in the order to show them. */
  readonly items = input<readonly PortfolioItem[]>([]);
  /**
   * `grid` sets the projects in equal cells, their images cropped to
   * `aspectRatio`. `masonry` flows them down columns, each image at its own
   * height. Defaults to `grid`.
   */
  readonly variant = input<BlockPortfolioVariant>("grid");
  /** The columns at the widest: one at first, two from 30rem. Defaults to 3. */
  readonly columns = input<BlockPortfolioColumns>(3);
  /** `grid` only: the shape each image is cropped to. Defaults to `landscape`. */
  readonly aspectRatio = input<BlockGalleryAspectRatio>("landscape");
  /** Whether the heading and the filter centre or start at the edge. Defaults to `start`. */
  readonly align = input<BlockAlign>("start");
  /** A category filter over the list: the categories, and the label of the tab that shows all. */
  readonly filter = input<PortfolioFilter | undefined>(undefined);
  /**
   * The chosen category's id, or `null` for all. Unbound, the block keeps it,
   * starting from `defaultCategory`; bound, it is yours, and `[(category)]`
   * keeps the two together. An id no category has counts as `null`.
   */
  readonly category = input<string | null | undefined>(undefined);
  /** The category chosen at first while `category` is unset. Defaults to `null`, all of them. */
  readonly defaultCategory = input<string | null>(null);
  /** The filter's accessible name. Defaults to "Category". */
  readonly filterLabel = input("Category");
  /**
   * What the live region says after the filter changes, with `{count}`
   * standing for how many projects are left. The default is "Results: {count}".
   */
  readonly resultsLabel = input("Results: {count}");

  /** The filter changed: a category's id, or `null` for all. */
  readonly categoryChange = output<string | null>();

  protected readonly actions = contentChild(UioPortfolioActions);
  protected readonly noResults = contentChild(UioPortfolioNoResults);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);
  private readonly listTemplate = viewChild<TemplateRef<unknown>>("list");
  private readonly tabsControl = viewChild(UioTabs);

  private readonly injector = inject(Injector);

  /** One level under the section's title, or the section's own level without one. */
  protected readonly itemLevel = computed(
    () =>
      (this.title() != null
        ? Math.min(this.headingLevel() + 1, 6)
        : this.headingLevel()) as BlockHeadingLevel,
  );

  /** A category narrows the list only while the filter is shown. */
  protected readonly choice = blockFilter({
    entries: () => this.filter()?.categories ?? [],
    shown: () => this.filter() != null,
    value: this.category,
    defaultValue: this.defaultCategory,
    allLabel: () => this.filter()?.allLabel,
    change: (id) => this.categoryChange.emit(id),
  });
  protected readonly tabs = computed<TabItem[]>(() => {
    const selected = this.choice.selected();
    const list = this.listTemplate();
    return this.choice
      .options()
      .map((tab) => ({ ...tab, content: tab.value === selected ? list : undefined }));
  });

  /** Every project with its key, and its link, kept by that key, when it has an `href`. */
  private readonly entries = blockLinkList(this.injector, (entry) =>
    this.items().map((item, index) => ({
      key: portfolioKey(item, index),
      item,
      link:
        item.href != null
          ? entry(
              portfolioKey(item, index),
              { id: item.id, label: item.title, href: item.href, onClick: item.onClick },
              { className: "block-entry__link" },
            )
          : undefined,
    })),
  );
  /** The projects the filter leaves. */
  protected readonly shown = computed(() => {
    const left = new Set(filterPortfolio(this.items(), this.choice.chosen()));
    return this.entries().filter((entry) => left.has(entry.item));
  });

  protected readonly listClass = computed(() =>
    blockPortfolioListStyles({ variant: this.variant(), columns: this.columns() }),
  );

  /** What the live region says: nothing until the filter has changed. */
  protected readonly announcement = filterAnnouncement(
    this.choice.chosen,
    this.resultsLabel,
    computed(() => this.shown().length),
  );

  constructor() {
    super();
    holdFilterValue(this.tabsControl, this.choice.selected);
  }

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockPortfolioStyles({
      variant: this.variant(),
      align: this.align(),
      aspectRatio: this.aspectRatio(),
    });
  }
}
