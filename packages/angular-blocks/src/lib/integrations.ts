import {
  Component,
  Directive,
  Injector,
  TemplateRef,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioCard,
  UioFeaturedIcon,
  UioSearchInput,
  UioSectionHeaderActions,
  UioSegmentedControl,
  type SegmentedControlItem,
} from "@ui-organized/angular";
import {
  blockGridStyles,
  blockIntegrationsStyles,
  cx,
  integrationMatches,
  integrationsColumns,
  integrationsResultsLabel,
  resolveIntegrationsCategory,
  type BlockAlign,
  type BlockIntegrationsColumns,
  type BlockIntegrationsVariant,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import {
  UioBlockLink,
  UioBlockLinkButton,
  blockLinkEntries,
  type BlockLinkEntry,
} from "./block-link";
import { TitledBlockSection } from "./block-section";
import type {
  BlockHeadingLevel,
  IntegrationItem,
  IntegrationItemContext,
  IntegrationsFilter,
  IntegrationsSearch,
} from "./types";

/** Integrations' actions: buttons or links beside the heading. */
@Directive({ selector: "[uioIntegrationsActions]", standalone: true })
export class UioIntegrationsActions {}

/**
 * What shows in place of the list when the filter and the search leave
 * nothing, such as "No integrations match". Give one whenever the block has a
 * filter or a search.
 */
@Directive({ selector: "[uioIntegrationsNoResults]", standalone: true })
export class UioIntegrationsNoResults {}

/**
 * An integration's logo, drawn from the item's `logo`: an `ng-template` given
 * the integration as `let-item` and its place as `let-index="index"`. Only
 * items with `logo` render it; the rest show their `icon`. It is decoration,
 * hidden from a screen reader beside the name, so give an image an empty `alt`.
 *
 * ```html
 * <ng-template uioIntegrationsItemLogo let-item>
 *   <img [src]="item.logo" alt="" />
 * </ng-template>
 * ```
 */
@Directive({ selector: "ng-template[uioIntegrationsItemLogo]", standalone: true })
export class UioIntegrationsItemLogo {
  readonly template = inject<TemplateRef<IntegrationItemContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: UioIntegrationsItemLogo,
    context: unknown,
  ): context is IntegrationItemContext {
    return true;
  }
}

/** The filter's first option, which shows every category. Categories go by position. */
const ALL = "all";

/** An integration, with what its template needs worked out once. */
interface IntegrationEntry {
  key: string;
  item: IntegrationItem;
  index: number;
  /** The logo template's context. */
  logo: IntegrationItemContext;
  /** A grid tile's link: the action, holding the logo and the name. */
  tile: BlockLinkEntry | undefined;
  /** A card's link: the action, reading its label. */
  action: BlockLinkEntry | undefined;
}

/**
 * The products something connects to, in tiles or cards, with a category
 * filter and a search box to narrow them.
 *
 * The integrations are a list. In `grid`, a tile with an action is one link
 * named by the integration's name; in `cards`, each name is a heading one level
 * below the section's, and the action is the card's link. Give the block an
 * `ng-template[uioBlockLink]` to render them as router links. After the filter
 * or the search changes, a polite live region says how many are left. The
 * title names the section, unless `aria-label` or `aria-labelledby` on the
 * host does.
 *
 * `category` and `query` are two-way: unbound, the block keeps them itself,
 * starting from `defaultCategory` and `defaultQuery`; `[(category)]` and
 * `[(query)]` keep them in yours.
 *
 * ```html
 * <section uioIntegrations title="Works with your tools" [items]="integrations" [search]="{}">
 *   <p uioIntegrationsNoResults>No integrations match.</p>
 * </section>
 * ```
 */
@Component({
  selector: "[uioIntegrations]",
  standalone: true,
  imports: [
    BlockHeading,
    NgTemplateOutlet,
    UioBlockLinkButton,
    UioCard,
    UioFeaturedIcon,
    UioSearchInput,
    UioSectionHeaderActions,
    UioSegmentedControl,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-integrations__layout">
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
              <div uioSectionHeaderActions><ng-content select="[uioIntegrationsActions]" /></div>
            }
          </div>
        }
        <div class="block-integrations__body">
          @if (filter() != null || search() != null) {
            <div class="block-integrations__controls">
              @if (filter() != null) {
                <div class="block-integrations__filter">
                  <div
                    uioSegmentedControl
                    [aria-label]="filterLabel()"
                    [items]="filterItems()"
                    [value]="filterValue()"
                    (valueChange)="onFilterChange($event)"
                  ></div>
                </div>
              }
              @if (search(); as box) {
                <div class="block-integrations__search">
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
            <!-- Empty at first, and said after each change to the filter or the search. -->
            <p class="block-integrations__status" role="status">{{ announcement() }}</p>
          }
          @if (shown().length > 0) {
            <ul [class]="listClass()">
              @for (entry of shown(); track entry.key) {
                <li class="block-integration">
                  @if (variant() === "cards") {
                    <div uioCard [padding]="'none'" class="block-integration__card">
                      <div class="block-integration__header">
                        <ng-container
                          [ngTemplateOutlet]="mark"
                          [ngTemplateOutletContext]="{ $implicit: entry }"
                        />
                        @switch (itemLevel()) {
                          @case (1) {
                            <h1 class="block-integration__name text-strong-heading-small">
                              {{ entry.item.name }}
                            </h1>
                          }
                          @case (2) {
                            <h2 class="block-integration__name text-strong-heading-small">
                              {{ entry.item.name }}
                            </h2>
                          }
                          @case (4) {
                            <h4 class="block-integration__name text-strong-heading-small">
                              {{ entry.item.name }}
                            </h4>
                          }
                          @case (5) {
                            <h5 class="block-integration__name text-strong-heading-small">
                              {{ entry.item.name }}
                            </h5>
                          }
                          @case (6) {
                            <h6 class="block-integration__name text-strong-heading-small">
                              {{ entry.item.name }}
                            </h6>
                          }
                          @default {
                            <h3 class="block-integration__name text-strong-heading-small">
                              {{ entry.item.name }}
                            </h3>
                          }
                        }
                      </div>
                      @if (entry.item.description != null) {
                        <p class="block-integration__description text-default-body-medium">
                          {{ entry.item.description }}
                        </p>
                      }
                      @if (entry.action; as link) {
                        <div class="block-integration__action">
                          <ng-container
                            [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                            [ngTemplateOutletContext]="{ $implicit: link.link }"
                            [ngTemplateOutletInjector]="link.injector"
                          />
                        </div>
                      }
                    </div>
                  } @else if (entry.tile; as link) {
                    <ng-container
                      [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                      [ngTemplateOutletContext]="{ $implicit: link.link }"
                      [ngTemplateOutletInjector]="link.injector"
                    />
                  } @else {
                    <div class="block-integration__tile">
                      <ng-container
                        [ngTemplateOutlet]="tile"
                        [ngTemplateOutletContext]="{ $implicit: entry }"
                      />
                    </div>
                  }
                </li>
              }
            </ul>
          } @else if (noResults()) {
            <div class="block-integrations__empty">
              <ng-content select="[uioIntegrationsNoResults]" />
            </div>
          }
        </div>
      </div>
    </div>

    <!-- A tile's content: the logo over the name. -->
    <ng-template #tile let-entry>
      <ng-container [ngTemplateOutlet]="mark" [ngTemplateOutletContext]="{ $implicit: entry }" />
      <span class="block-integration__name text-emphasis-body-medium">{{ entry.item.name }}</span>
    </ng-template>

    <!-- The logo, or the icon in a FeaturedIcon. Decorative: the name beside it names it. -->
    <ng-template #mark let-entry>
      @if (entry.item.logo != null && itemLogo(); as logo) {
        <span class="block-integration__logo" aria-hidden="true">
          <ng-container [ngTemplateOutlet]="logo.template" [ngTemplateOutletContext]="entry.logo" />
        </span>
      } @else if (entry.item.icon != null) {
        <span class="block-integration__logo" aria-hidden="true">
          <span uioFeaturedIcon [icon]="entry.item.icon" [size]="'lg'"></span>
        </span>
      }
    </ng-template>

    <ng-template #defaultLink let-link>
      @if (link.href !== undefined) {
        <a uioBlockLinkButton [href]="link.href"></a>
      } @else {
        <button uioBlockLinkButton></button>
      }
    </ng-template>
  `,
})
export class UioIntegrations extends TitledBlockSection {
  /** A word or two above the title naming the section's topic, such as "Integrations". */
  readonly eyebrow = input<string | undefined>(undefined);
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise.
   * Without one there's no heading, and a card's name takes its level.
   */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; each card's name is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The integrations, in the order to show them. */
  readonly items = input<readonly IntegrationItem[]>([]);
  /**
   * `grid` sets each logo over its name, in tiles. `cards` puts each in a
   * Card with its description and a link. Defaults to `grid`.
   */
  readonly variant = input<BlockIntegrationsVariant>("grid");
  /** The columns at the widest. Defaults to 4, or 3 for `cards`. */
  readonly columns = input<BlockIntegrationsColumns | undefined>(undefined);
  /** Whether the heading and the controls centre or start at the edge. Defaults to `start`. */
  readonly align = input<BlockAlign>("start");
  /** A category filter over the list: the categories, and the label of the option that shows all. */
  readonly filter = input<IntegrationsFilter | undefined>(undefined);
  /** A search box over the list. `{}` shows one with the default name and no placeholder. */
  readonly search = input<IntegrationsSearch | undefined>(undefined);
  /**
   * The chosen category's id, or `null` for all. Two-way: unbound, the block
   * keeps it, starting from `defaultCategory`; `[(category)]` keeps it in
   * yours. An id no category has counts as `null`.
   */
  readonly category = model<string | null | undefined>(undefined);
  /** The category chosen at first while `category` is unset. Defaults to `null`, all of them. */
  readonly defaultCategory = input<string | null>(null);
  /**
   * The search box's text. Two-way: unbound, the block keeps it, starting from
   * `defaultQuery`; `[(query)]` keeps it in yours.
   */
  readonly query = model<string | undefined>(undefined);
  /** The search box's text at first while `query` is unset. Defaults to "". */
  readonly defaultQuery = input("");
  /**
   * What the live region says after the filter or the search changes, with
   * `{count}` standing for how many integrations are left. Defaults to
   * "Results: {count}".
   */
  readonly resultsLabel = input("Results: {count}");
  /** The filter's accessible name. Defaults to "Category". */
  readonly filterLabel = input("Category");

  protected readonly actions = contentChild(UioIntegrationsActions);
  protected readonly noResults = contentChild(UioIntegrationsNoResults);
  protected readonly itemLogo = contentChild(UioIntegrationsItemLogo);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);
  private readonly tileTemplate = viewChild.required<TemplateRef<unknown>>("tile");

  private readonly injector = inject(Injector);

  /** One level under the section's title, or the section's own level without one. */
  protected readonly itemLevel = computed(() =>
    this.title() != null ? Math.min(this.headingLevel() + 1, 6) : this.headingLevel(),
  );

  private readonly categories = computed(() => this.filter()?.categories ?? []);
  /** Each narrows the list only while its control is shown. */
  private readonly chosen = computed(() => {
    if (!this.filter()) return null;
    const category = this.category();
    return resolveIntegrationsCategory(
      this.categories(),
      category !== undefined ? category : this.defaultCategory(),
    );
  });
  protected readonly searched = computed(() =>
    this.search() ? (this.query() ?? this.defaultQuery()) : "",
  );

  protected readonly filterItems = computed<SegmentedControlItem[]>(() => [
    { value: ALL, label: this.filter()?.allLabel ?? "" },
    ...this.categories().map((entry, index) => ({ value: String(index), label: entry.label })),
  ]);
  protected readonly filterValue = computed(() => {
    const chosen = this.chosen();
    return chosen == null
      ? ALL
      : String(this.categories().findIndex((entry) => entry.id === chosen));
  });

  /** Every integration with its key, its links and its logo's context. */
  private readonly entries = computed<IntegrationEntry[]>(() => {
    const cards = this.variant() === "cards";
    return this.items().map((item, index) => {
      const entry: IntegrationEntry = {
        key: item.id ?? item.name,
        item,
        index,
        logo: { $implicit: item, index },
        tile: undefined,
        action: undefined,
      };
      if (item.action && cards) {
        entry.action = blockLinkEntries([item.action], this.injector, { intent: "link" })[0];
      } else if (item.action) {
        const context = { $implicit: entry };
        entry.tile = blockLinkEntries([item.action], this.injector, {
          className: "block-integration__tile",
          content: () => ({ template: this.tileTemplate(), context }),
        })[0];
      }
      return entry;
    });
  });

  /** The integrations the filter and the search leave. */
  protected readonly shown = computed(() => {
    const state = { category: this.chosen(), query: this.searched() };
    const categories = this.categories();
    return this.entries().filter(({ item }) => integrationMatches(item, state, categories));
  });

  protected readonly listClass = computed(() => {
    const variant = this.variant();
    const columns = integrationsColumns(variant, this.columns());
    return variant === "cards"
      ? cx(blockGridStyles({ columns, gap: "md" }), "block-integrations__list")
      : cx("block-integrations__list", `block-integrations__list--cols-${columns}`);
  });

  /** What the live region says: nothing until the filter or the search has changed. */
  protected readonly announcement = signal("");
  private narrowedBy: string | undefined;

  constructor() {
    super();
    // Said after a change, never on the first render: the region starts
    // empty, so a server render and the first client render agree.
    effect(() => {
      const narrowedBy = `${this.chosen() ?? ""}\n${this.searched()}`;
      const label = this.resultsLabel();
      const count = this.shown().length;
      untracked(() => {
        const last = this.narrowedBy;
        this.narrowedBy = narrowedBy;
        if (last === undefined || last === narrowedBy) return;
        this.announcement.set(integrationsResultsLabel(label, count));
      });
    });
  }

  protected onFilterChange(next: string): void {
    const category = next === ALL ? null : (this.categories()[Number(next)]?.id ?? null);
    if (category === this.chosen()) return;
    this.category.set(category);
  }

  protected changeQuery(next: string): void {
    if (next === this.searched()) return;
    this.query.set(next);
  }

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockIntegrationsStyles({ variant: this.variant(), align: this.align() });
  }
}
