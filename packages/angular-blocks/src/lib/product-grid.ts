import {
  Component,
  Directive,
  TemplateRef,
  computed,
  contentChild,
  inject,
  input,
  output,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { UioSectionHeaderActions, UioSelect } from "@ui-organized/angular";
import {
  PRODUCT_LABELS,
  blockGridStyles,
  blockProductGridStyles,
  cx,
  productGridCardLayout,
  productGridCardLevel,
  productGridColumns,
  type BlockGalleryAspectRatio,
  type BlockProductGridColumns,
  type BlockProductGridVariant,
} from "@ui-organized/blocks-core";
import { holdFilterValue } from "./block-filter";
import { BlockHeading } from "./block-heading";
import { UioBlockLink } from "./block-link";
import { TitledBlockSection } from "./block-section";
import { UioProductCard, UioProductCardActions } from "./product-card";
import type {
  BlockHeadingLevel,
  ProductGridProduct,
  ProductGridProductContext,
  ProductGridSort,
} from "./types";

/** ProductGrid's actions: buttons or links beside the heading. */
@Directive({ selector: "[uioProductGridActions]", standalone: true })
export class UioProductGridActions {}

/** In the toolbar, before the sort Select: a view switch, or a filter button. */
@Directive({ selector: "[uioProductGridToolbar]", standalone: true })
export class UioProductGridToolbar {}

/** Shown in place of the list when `products` is empty, such as a line and a link. */
@Directive({ selector: "[uioProductGridNoProducts]", standalone: true })
export class UioProductGridNoProducts {}

/** Under the list, such as a Pagination or a "Load more" button. */
@Directive({ selector: "[uioProductGridFooter]", standalone: true })
export class UioProductGridFooter {}

/**
 * More actions beside a product's add button, drawn from the product's
 * `actions`: the template gets the product as `let-product` and its place in
 * the list as `let-index="index"`. Only products with `actions` render it.
 *
 * ```html
 * <ng-template uioProductGridProductActions let-product>
 *   <button uioButton intent="ghost" size="sm" (click)="save(product.id)">Save</button>
 * </ng-template>
 * ```
 */
@Directive({ selector: "ng-template[uioProductGridProductActions]", standalone: true })
export class UioProductGridProductActions {
  readonly template = inject<TemplateRef<ProductGridProductContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: UioProductGridProductActions,
    context: unknown,
  ): context is ProductGridProductContext {
    return true;
  }
}

/**
 * A heading and a toolbar over a list of products: equal cards, or a row each.
 *
 * The products are a list, so a screen reader hears how many there are, and
 * each is a ProductCard whose title is a heading one level below the
 * section's. The toolbar holds the caller's count, a slot and a sort Select.
 * The count is plain text unless `announceCount` makes it a live region, for a
 * page where nothing else (a CategoryFilters, say) announces the result.
 * The block shows the products it is given: it doesn't fetch, sort, page or
 * filter them, and it reports the chosen order rather than applying it.
 *
 * ```html
 * <section uioProductGrid title="Planters" [products]="products" addLabel="Add to cart"></section>
 * ```
 */
@Component({
  selector: "[uioProductGrid]",
  standalone: true,
  imports: [
    NgTemplateOutlet,
    BlockHeading,
    UioProductCard,
    UioProductCardActions,
    UioSectionHeaderActions,
    UioSelect,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-product-grid__layout">
        @if (title() != null) {
          <div
            uioBlockHeading
            [size]="'lg'"
            [eyebrow]="eyebrow()"
            [title]="title()!"
            [description]="description()"
            [headingLevel]="headingLevel()"
            [titleId]="titleId"
          >
            @if (actions()) {
              <div uioSectionHeaderActions><ng-content select="[uioProductGridActions]" /></div>
            }
          </div>
        }
        <div class="block-product-grid__body">
          @if (countLabel() != null || toolbar() || sort() != null) {
            <div class="block-product-grid__toolbar">
              @if (countLabel() != null) {
                <p
                  class="block-product-grid__count text-default-body-medium"
                  [attr.role]="announceCount() ? 'status' : null"
                >
                  {{ countLabel() }}
                </p>
              }
              @if (toolbar() || sort() != null) {
                <div class="block-product-grid__tools">
                  @if (toolbar()) {
                    <div class="block-product-grid__toolbar-slot">
                      <ng-content select="[uioProductGridToolbar]" />
                    </div>
                  }
                  @if (sort(); as order) {
                    <div class="block-product-grid__sort">
                      <div
                        uioSelect
                        [size]="'sm'"
                        [label]="order.label"
                        [options]="order.options"
                        [value]="sortValue() ?? defaultSortValue()"
                        (valueChange)="sortChange.emit($event)"
                      ></div>
                    </div>
                  }
                </div>
              }
            </div>
          }
          @if (products().length > 0) {
            <ul [class]="listClass()">
              @for (product of products(); track product.id; let index = $index) {
                <li class="block-product-grid__item">
                  <article
                    uioProductCard
                    [product]="product"
                    [layout]="cardLayout()"
                    [aspectRatio]="aspectRatio()"
                    [headingLevel]="cardLevel()"
                    [addLabel]="addLabel()"
                    [unavailableLabel]="unavailableLabel()"
                    [adding]="addingId() != null && addingId() === product.id"
                    [ratingLabel]="ratingLabel()"
                    [reviewsLabel]="reviewsLabel()"
                    [compareAtLabel]="compareAtLabel()"
                    [priceLabel]="priceLabel()"
                    [linkTemplate]="linkTemplate()"
                    (productAdd)="productAdd.emit($event)"
                  >
                    @if (product.actions != null && productActions(); as own) {
                      <ng-container uioProductCardActions>
                        <ng-container
                          [ngTemplateOutlet]="own.template"
                          [ngTemplateOutletContext]="{ $implicit: product, index: index }"
                        />
                      </ng-container>
                    }
                  </article>
                </li>
              }
            </ul>
          } @else if (noProducts()) {
            <div class="block-product-grid__empty">
              <ng-content select="[uioProductGridNoProducts]" />
            </div>
          }
        </div>
        @if (footer()) {
          <div class="block-product-grid__footer">
            <ng-content select="[uioProductGridFooter]" />
          </div>
        }
      </div>
    </div>
  `,
})
export class UioProductGrid extends TitledBlockSection {
  /** A word or two above the title naming the section's topic, such as "Shop". */
  readonly eyebrow = input<string | undefined>(undefined);
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise.
   * Without one there's no heading, and a product's title takes its level.
   */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; each product's title is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The products, in the order to show them. The block doesn't sort, page or filter them. */
  readonly products = input<readonly ProductGridProduct[]>([]);
  /** `grid` sets the products in equal cards; `list` gives each a row. Defaults to `grid`. */
  readonly variant = input<BlockProductGridVariant>("grid");
  /** The columns of a `grid` at the widest: one at first, then as Grid steps them. Defaults to 3. */
  readonly columns = input<BlockProductGridColumns | undefined>(undefined);
  /** Each image's shape: `square`, `landscape` or `portrait`. Defaults to `square`. */
  readonly aspectRatio = input<BlockGalleryAspectRatio>("square");
  /** Each add button's text, such as "Add to cart". Without it no card has a button. */
  readonly addLabel = input<string | undefined>(undefined);
  /** The button's text for an `unavailable` product, such as "Sold out". Defaults to `addLabel`. */
  readonly unavailableLabel = input<string | undefined>(undefined);
  /** The id of the product being added: its button is busy and swallows a press. */
  readonly addingId = input<string | undefined>(undefined);
  /** The sort Select: its orders and its label, which names it without being shown. */
  readonly sort = input<ProductGridSort | undefined>(undefined);
  /**
   * The chosen order. Bound, the Select stays on it until it changes: answer
   * `(sortChange)` to follow the reader's choice. Unbound, the Select keeps
   * the choice itself.
   */
  readonly sortValue = input<string | undefined>(undefined);
  /** The order chosen at first, while `sortValue` is unbound. */
  readonly defaultSortValue = input<string | undefined>(undefined);
  /** How many products there are, in your words, such as "24 products". */
  readonly countLabel = input<string | undefined>(undefined);
  /**
   * Whether the count is a live region (`role="status"`), said when it
   * changes. Leave it off where something else announces the result, as a
   * CategoryFilters does. Defaults to `false`.
   */
  readonly announceCount = input(false);
  /** The rating in words. `{value}` is the rating and `{max}` its scale. */
  readonly ratingLabel = input<string>(PRODUCT_LABELS.rating);
  /** The review count in words. `{count}` is the number. */
  readonly reviewsLabel = input<string>(PRODUCT_LABELS.reviews);
  /** Read with a struck-through price. `{price}` is the old price. */
  readonly compareAtLabel = input<string>(PRODUCT_LABELS.compareAt);
  /** Read with the price beside a struck-through one. `{price}` is the price. */
  readonly priceLabel = input<string>(PRODUCT_LABELS.price);

  /** An add button was pressed: the product's id. */
  readonly productAdd = output<string>();
  /** The reader chose an order: its value. The block doesn't sort the products. */
  readonly sortChange = output<string>();

  protected readonly actions = contentChild(UioProductGridActions);
  protected readonly toolbar = contentChild(UioProductGridToolbar);
  protected readonly noProducts = contentChild(UioProductGridNoProducts);
  protected readonly footer = contentChild(UioProductGridFooter);
  protected readonly productActions = contentChild(UioProductGridProductActions);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);
  private readonly selectControl = viewChild(UioSelect);

  protected readonly cardLevel = computed(() =>
    productGridCardLevel(this.headingLevel(), this.title() != null),
  );
  protected readonly cardLayout = computed(() => productGridCardLayout(this.variant()));
  protected readonly listClass = computed(() =>
    cx(
      this.variant() !== "list" &&
        blockGridStyles({ columns: productGridColumns(this.columns()), gap: "md" }),
      "block-product-grid__list",
    ),
  );

  constructor() {
    super();
    // A bound `sortValue` holds the Select, which otherwise keeps what was
    // picked from it; unbound, the Select's own value is the one to keep.
    holdFilterValue(
      this.selectControl,
      computed(() => this.sortValue() ?? String(this.selectControl()?.value() ?? "")),
    );
  }

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockProductGridStyles({ variant: this.variant() });
  }
}
