import { Component, TemplateRef, computed, effect, inject, input, viewChild } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { HostPresence, UioRatingGroup } from "@ui-organized/angular";
import {
  PRODUCT_LABELS,
  blockProductPriceStyles,
  blockProductRatingStyles,
  productPriceLabelParts,
  productPriceReduced,
  productRatingLabel,
  productRatingMax,
  productRatingStars,
  productReviewsLabel,
  type BlockProductPriceData,
  type BlockProductPriceVariants,
  type BlockProductRatingData,
  type BlockProductRatingVariants,
} from "@ui-organized/blocks-core";

/**
 * A price, as ProductCard, ProductHeader, Cart and Checkout draw it: the
 * amount, the price it was (struck through) and a note. Beside a `compareAt`,
 * each amount carries hidden words ("Now", "Was") around it, so the two are
 * told apart by more than a line through one of them, and each amount is
 * written once. Internal: not exported.
 *
 * The block's own class goes on the `<p>` as any class does.
 */
@Component({
  selector: "p[uioBlockProductPrice]",
  standalone: true,
  template: `<span class="block-product__amount">
      @if (reduced() && now().before !== "") {
        <span class="block-product__sr">{{ now().before }}</span>
      }
      {{ price().amount }}
      @if (reduced() && now().after !== "") {
        <span class="block-product__sr">{{ now().after }}</span>
      }
    </span>
    @if (reduced()) {
      <s class="block-product__compare">
        @if (was().before !== "") {
          <span class="block-product__sr">{{ was().before }}</span>
        }
        {{ price().compareAt }}
        @if (was().after !== "") {
          <span class="block-product__sr">{{ was().after }}</span>
        }
      </s>
    }
    @if (price().note != null) {
      <span class="block-product__note">{{ price().note }}</span>
    }`,
  host: { "[class]": "hostClass()" },
})
export class BlockProductPrice {
  readonly price = input.required<BlockProductPriceData>();
  /** The size of its type: a cart line's (`sm`), a card's (`md`) or a product page's (`lg`). */
  readonly size = input.required<NonNullable<BlockProductPriceVariants["size"]>>();
  /** Read with the price beside a struck-through one. `{price}` is the price. */
  readonly priceLabel = input<string>(PRODUCT_LABELS.price);
  /** Read with a struck-through price. `{price}` is the old price. */
  readonly compareAtLabel = input<string>(PRODUCT_LABELS.compareAt);

  protected readonly reduced = computed(() => productPriceReduced(this.price()));
  protected readonly now = computed(() => productPriceLabelParts(this.priceLabel()));
  protected readonly was = computed(() => productPriceLabelParts(this.compareAtLabel()));
  protected readonly hostClass = computed(() => blockProductPriceStyles({ size: this.size() }));
}

/**
 * A rating, as ProductCard and ProductHeader draw it: RatingGroup's stars, to
 * the nearest half, and the count. Both are a picture (`aria-hidden`, and the
 * stars `inert`, since a read-only RatingGroup still takes focus); the words
 * beside them say each once. Internal: not exported.
 *
 * Where the rating is a link, the block draws its link Button with `parts` as
 * the Button's content, and sets `linked`: this element then leaves the page
 * (`HostPresence`, as the library's own components use), since a component
 * can't swap its host for the link.
 */
@Component({
  selector: "div[uioBlockProductRating]",
  standalone: true,
  exportAs: "uioBlockProductRating",
  providers: [HostPresence],
  imports: [NgTemplateOutlet, UioRatingGroup],
  template: `
    <ng-template #parts>
      <span class="block-product__stars" aria-hidden="true" [attr.inert]="''">
        <div
          uioRatingGroup
          [readOnly]="true"
          [allowHalf]="true"
          [count]="max()"
          [value]="stars()"
          [size]="'sm'"
        ></div>
      </span>
      @if (ratingWords() !== "") {
        <span class="block-product__sr">{{ ratingWords() }}</span>
      }
      @if (rating().count != null) {
        <span class="block-product__reviews" aria-hidden="true">{{ rating().count }}</span>
        @if (reviewsWords() !== "") {
          <span class="block-product__sr">{{ reviewsWords() }}</span>
        }
      }
    </ng-template>
    @if (!linked()) {
      <ng-container [ngTemplateOutlet]="parts" />
    }
  `,
  host: { "[class]": "hostClass()" },
})
export class BlockProductRating {
  readonly rating = input.required<BlockProductRatingData>();
  /** The size of its count: a card's (`sm`) or a product page's (`md`). */
  readonly size = input.required<NonNullable<BlockProductRatingVariants["size"]>>();
  /** The rating in words. `{value}` is the rating and `{max}` its scale. */
  readonly ratingLabel = input<string>(PRODUCT_LABELS.rating);
  /** The count in words. `{count}` is the number. */
  readonly reviewsLabel = input<string>(PRODUCT_LABELS.reviews);
  /** Whether the block draws the rating as a link, around `parts`. */
  readonly linked = input(false);

  /** The stars and the words, for the link a block draws around them. */
  readonly parts = viewChild.required<TemplateRef<unknown>>("parts");

  private readonly presence = inject(HostPresence);

  protected readonly max = computed(() => productRatingMax(this.rating()));
  protected readonly stars = computed(() => productRatingStars(this.rating()));
  protected readonly ratingWords = computed(() =>
    productRatingLabel(this.ratingLabel(), this.rating()),
  );
  protected readonly reviewsWords = computed(() =>
    productReviewsLabel(this.reviewsLabel(), this.rating().count ?? 0),
  );
  protected readonly hostClass = computed(() => blockProductRatingStyles({ size: this.size() }));

  constructor() {
    effect(() => this.presence.set(!this.linked()));
  }
}
