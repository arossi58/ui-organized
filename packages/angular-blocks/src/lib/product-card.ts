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
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { UioButton, UioCard, UioTag, nextMachineId } from "@ui-organized/angular";
import {
  PRODUCT_LABELS,
  blockProductCardStyles,
  type BlockGalleryAspectRatio,
  type BlockProductCardLayout,
} from "@ui-organized/blocks-core";
import { UioBlockLink, UioBlockLinkButton, blockLinkEntries } from "./block-link";
import { BlockProductPrice, BlockProductRating } from "./block-product";
import type { BlockHeadingLevel, BlockLinkContext, Product } from "./types";

/** ProductCard's actions: more buttons beside the add button, such as "Save". */
@Directive({ selector: "[uioProductCardActions]", standalone: true })
export class UioProductCardActions {}

/**
 * One product: its image, badges, title, rating, price and stock line, with
 * an add button and a slot for more actions.
 *
 * The card is an `<article>` whose title is a heading. A product with an
 * `href` is one link, its title, stretched over the whole card; the buttons
 * sit above it and still work. Give the card an `ng-template[uioBlockLink]`
 * to render that link as a router link. Every amount is the caller's text:
 * the card formats nothing, and holds no cart. The add button reports the
 * product's id and is described by the product's title, so a row of them
 * reads apart.
 *
 * ```html
 * <article uioProductCard [product]="product" addLabel="Add to cart" (productAdd)="add($event)"></article>
 * ```
 */
@Component({
  selector: "[uioProductCard]",
  standalone: true,
  imports: [
    NgTemplateOutlet,
    UioBlockLinkButton,
    UioButton,
    UioCard,
    UioTag,
    BlockProductPrice,
    BlockProductRating,
  ],
  template: `
    <div uioCard [padding]="'none'" class="block-product-card__card">
      @if (product().image; as picture) {
        <div class="block-product-card__media">
          <img
            class="block-product-card__image"
            [attr.src]="picture.src"
            [attr.alt]="picture.alt"
            [attr.width]="picture.width ?? null"
            [attr.height]="picture.height ?? null"
            loading="lazy"
            decoding="async"
          />
        </div>
      }
      <div class="block-product-card__body">
        @if (product().badges?.length) {
          <ul class="block-product-card__badges">
            @for (badge of product().badges; track $index) {
              <li>
                <span uioTag [variant]="badge.variant ?? 'neutral'" [size]="'sm'">{{
                  badge.label
                }}</span>
              </li>
            }
          </ul>
        }
        @switch (headingLevel()) {
          @case (1) {
            <h1 [id]="titleId" [class]="titleClass">
              <ng-container [ngTemplateOutlet]="heading" />
            </h1>
          }
          @case (2) {
            <h2 [id]="titleId" [class]="titleClass">
              <ng-container [ngTemplateOutlet]="heading" />
            </h2>
          }
          @case (4) {
            <h4 [id]="titleId" [class]="titleClass">
              <ng-container [ngTemplateOutlet]="heading" />
            </h4>
          }
          @case (5) {
            <h5 [id]="titleId" [class]="titleClass">
              <ng-container [ngTemplateOutlet]="heading" />
            </h5>
          }
          @case (6) {
            <h6 [id]="titleId" [class]="titleClass">
              <ng-container [ngTemplateOutlet]="heading" />
            </h6>
          }
          @default {
            <h3 [id]="titleId" [class]="titleClass">
              <ng-container [ngTemplateOutlet]="heading" />
            </h3>
          }
        }
        @if (product().description != null) {
          <p class="block-product-card__description text-default-body-small">
            {{ product().description }}
          </p>
        }
        @if (product().rating; as rating) {
          <div
            uioBlockProductRating
            [rating]="rating"
            [size]="'sm'"
            [ratingLabel]="ratingLabel()"
            [reviewsLabel]="reviewsLabel()"
          ></div>
        }
        <p
          uioBlockProductPrice
          [price]="product().price"
          [size]="'md'"
          [priceLabel]="priceLabel()"
          [compareAtLabel]="compareAtLabel()"
        ></p>
        @if (product().stock != null) {
          <p class="block-product-card__stock text-default-body-small">{{ product().stock }}</p>
        }
        @if (addLabel() != null || actions()) {
          <div class="block-product-card__actions">
            @if (addLabel() != null) {
              @if (product().unavailable === true) {
                <button
                  uioButton
                  class="block-product-card__add"
                  [intent]="'secondary'"
                  [size]="'sm'"
                  [disabled]="true"
                  [attr.aria-describedby]="titleId"
                >
                  {{ unavailableLabel() ?? addLabel() }}
                </button>
              } @else {
                <button
                  uioButton
                  class="block-product-card__add"
                  [size]="'sm'"
                  [loading]="adding()"
                  [attr.aria-describedby]="titleId"
                  (click)="add()"
                >
                  {{ addLabel() }}
                </button>
              }
            }
            @if (actions()) {
              <div class="block-product-card__extra">
                <ng-content select="[uioProductCardActions]" />
              </div>
            }
          </div>
        }
      </div>
    </div>

    <!-- The title: the link to the product, or its text. -->
    <ng-template #heading>
      @if (link(); as entry) {
        <ng-container
          [ngTemplateOutlet]="shownLinkTemplate() ?? defaultLink"
          [ngTemplateOutletContext]="{ $implicit: entry.link }"
          [ngTemplateOutletInjector]="entry.injector"
        />
      } @else {
        {{ product().title }}
      }
    </ng-template>

    <ng-template #defaultLink let-link>
      <a uioBlockLinkButton [href]="link.href"></a>
    </ng-template>
  `,
  host: {
    "[class]": "hostClass()",
  },
})
export class UioProductCard {
  /** The product: its id, title, price, and whatever else it has. */
  readonly product = input.required<Product>();
  /** `stacked` sets the image over the text; `row` sets it beside. Defaults to `stacked`. */
  readonly layout = input<BlockProductCardLayout>("stacked");
  /** The image's shape: `square`, `landscape` or `portrait`. Defaults to `square`. */
  readonly aspectRatio = input<BlockGalleryAspectRatio>("square");
  /** The title's heading level. Defaults to 3. */
  readonly headingLevel = input<BlockHeadingLevel>(3);
  /** The add button's text, such as "Add to cart". Without it there is no button. */
  readonly addLabel = input<string | undefined>(undefined);
  /** The button's text for an `unavailable` product, such as "Sold out". Defaults to `addLabel`. */
  readonly unavailableLabel = input<string | undefined>(undefined);
  /** Whether this product is being added: the button is busy and swallows a press. */
  readonly adding = input(false);
  /** The rating in words. `{value}` is the rating and `{max}` its scale. */
  readonly ratingLabel = input<string>(PRODUCT_LABELS.rating);
  /** The review count in words. `{count}` is the number. */
  readonly reviewsLabel = input<string>(PRODUCT_LABELS.reviews);
  /** Read with a struck-through price. `{price}` is the old price. */
  readonly compareAtLabel = input<string>(PRODUCT_LABELS.compareAt);
  /** Read with the price beside a struck-through one. `{price}` is the price. */
  readonly priceLabel = input<string>(PRODUCT_LABELS.price);
  /**
   * The link template of the block the card is in, as ProductGrid passes its
   * own. The card's own `ng-template[uioBlockLink]` comes first.
   */
  readonly linkTemplate = input<TemplateRef<BlockLinkContext> | null>(null);

  /** The add button was pressed: the product's id. */
  readonly productAdd = output<string>();

  protected readonly actions = contentChild(UioProductCardActions);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly shownLinkTemplate = computed(
    () => this.linkOverride()?.template ?? this.linkTemplate(),
  );

  private readonly injector = inject(Injector);

  /** The title's id, which the add button is described by. */
  protected readonly titleId = `block:${nextMachineId()}:title`;
  protected readonly titleClass = "block-product-card__title text-strong-body-large";

  /** The product's link, when it has an `href`. */
  protected readonly link = computed(() => {
    const product = this.product();
    return product.href != null
      ? blockLinkEntries(
          [
            {
              id: product.id,
              label: product.title,
              href: product.href,
              onClick: product.onClick,
            },
          ],
          this.injector,
          { className: "block-product-card__link" },
        )[0]
      : undefined;
  });

  /**
   * The Button swallows a press while busy, but its listener and this one
   * share the element, where Angular runs both whatever the first stops.
   */
  protected add(): void {
    if (!this.adding()) this.productAdd.emit(this.product().id);
  }

  protected readonly hostClass = computed(() =>
    blockProductCardStyles({
      layout: this.layout(),
      aspectRatio: this.aspectRatio(),
      linked: this.product().href != null,
      media: this.product().image != null,
    }),
  );
}
