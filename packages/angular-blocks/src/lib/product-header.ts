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
  viewChildren,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioButton,
  UioCarousel,
  UioNumberField,
  UioSegmentedControl,
  UioSelect,
  UioTag,
  nextMachineId,
  type CarouselSlide,
} from "@ui-organized/angular";
import {
  PRODUCT_LABELS,
  PRODUCT_MAX_QUANTITY,
  blockProductHeaderStyles,
  blockProductRatingStyles,
  clampQuantity,
  defaultProductSelection,
  productHeaderFocusFallback,
  productImageKey,
  productImageLabel,
  productOptionType,
  productOptionValueLabel,
  productRatingLabel,
  type BlockProductBadgeData,
  type BlockProductHeaderMediaPosition,
  type BlockProductRatingData,
} from "@ui-organized/blocks-core";
import { blockFocusFallbackOnHost } from "./block-focus";
import { BlockHeading } from "./block-heading";
import { BlockItemView, itemViews } from "./block-item-view";
import { UioBlockLink, UioBlockLinkButton, blockLinkList } from "./block-link";
import { BlockProductPrice, BlockProductRating } from "./block-product";
import { TitledBlockSection } from "./block-section";
import type {
  BlockHeadingLevel,
  ProductHeaderAddToCart,
  ProductHeaderImage,
  ProductHeaderOption,
  ProductHeaderPrice,
  ProductHeaderSelection,
} from "./types";

/** ProductHeader's actions: more buttons beside the add button, such as "Save". */
@Directive({ selector: "[uioProductHeaderActions]", standalone: true })
export class UioProductHeaderActions {}

/** Under the buy box: delivery and returns, or an Accordion of the product's details. */
@Directive({ selector: "[uioProductHeaderDetails]", standalone: true })
export class UioProductHeaderDetails {}

/** Under both columns, the section's full width: a longer description, or a size chart. */
@Directive({ selector: "[uioProductHeaderContent]", standalone: true })
export class UioProductHeaderContent {}

/**
 * The top of a product's page: its pictures, and beside them its name, price,
 * options, quantity and the button that adds it to a cart.
 *
 * The buy box is a form, so Enter in the quantity field adds to the cart; the
 * submit is prevented and reported through `(addToCart)`. The block holds no
 * cart and formats no money: the price is the text it is given, and a price
 * or stock line that changes with the selection is the caller's to pass. The
 * title names the section, unless `aria-label` or `aria-labelledby` on the
 * host does.
 *
 * ```html
 * <section
 *   uioProductHeader
 *   title="Ridge planter"
 *   [price]="{ amount: '$32.00' }"
 *   [images]="images"
 *   [options]="options"
 *   quantityLabel="Quantity"
 *   addLabel="Add to cart"
 *   (addToCart)="add($event)"
 * ></section>
 * ```
 */
@Component({
  selector: "[uioProductHeader]",
  standalone: true,
  imports: [
    NgTemplateOutlet,
    BlockHeading,
    BlockItemView,
    BlockProductPrice,
    BlockProductRating,
    UioBlockLinkButton,
    UioButton,
    UioCarousel,
    UioNumberField,
    UioSegmentedControl,
    UioSelect,
    UioTag,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-product-header__layout">
        @if (images().length > 0) {
          <div class="block-product-header__media">
            @if (images().length > 1) {
              <!-- One template a slide, which the Carousel renders. -->
              @for (entry of pictures(); track entry.key) {
                <ng-template [uioBlockItemView]="entry.key">
                  <ng-container
                    [ngTemplateOutlet]="picture"
                    [ngTemplateOutletContext]="{ $implicit: entry.image }"
                  />
                </ng-template>
              }
              <div
                uioCarousel
                class="block-product-header__carousel"
                [label]="galleryLabel()"
                [page]="shown()"
                (pageChange)="page.set($event)"
                [showIndicators]="false"
                [slides]="slides()"
              ></div>
              <ul class="block-product-header__thumbs">
                @for (entry of pictures(); track entry.key; let index = $index) {
                  <li class="block-product-header__thumb">
                    <button
                      type="button"
                      class="block-product-header__thumb-button"
                      [attr.aria-label]="entry.label"
                      [attr.aria-current]="index === shown() ? 'true' : null"
                      (click)="page.set(index)"
                    >
                      <!-- The button is named by its position; the picture is the large one's. -->
                      <img
                        class="block-product-header__thumb-image"
                        [attr.src]="entry.image.src"
                        alt=""
                        loading="lazy"
                        decoding="async"
                      />
                    </button>
                  </li>
                }
              </ul>
            } @else {
              <ng-container
                [ngTemplateOutlet]="picture"
                [ngTemplateOutletContext]="{ $implicit: images()[0] }"
              />
            }
          </div>
        }
        <div class="block-product-header__info">
          @if (badges().length > 0) {
            <ul class="block-product-header__badges">
              @for (badge of badges(); track $index) {
                <li class="block-product-header__badge">
                  <span
                    uioTag
                    [variant]="badge.variant ?? 'neutral'"
                    [appearance]="'subtle'"
                    [size]="'sm'"
                    >{{ badge.label }}</span
                  >
                </li>
              }
            </ul>
          }
          <div
            uioBlockHeading
            [size]="'lg'"
            [align]="'start'"
            [title]="title()"
            [description]="description()"
            [headingLevel]="headingLevel()"
            [titleId]="titleId"
          ></div>
          @if (rating(); as stars) {
            <!-- As a link, the rating's own element leaves and the link holds its parts. -->
            <div
              uioBlockProductRating
              [rating]="stars"
              [size]="'md'"
              [ratingLabel]="ratingLabel()"
              [reviewsLabel]="reviewsLabel()"
              [linked]="ratingHref() != null"
            ></div>
            @if (ratingLink(); as entry) {
              <ng-container
                [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                [ngTemplateOutletContext]="{ $implicit: entry.link }"
                [ngTemplateOutletInjector]="entry.injector"
              />
            }
          }
          <p
            uioBlockProductPrice
            [price]="price()"
            [size]="'lg'"
            [priceLabel]="priceLabel()"
            [compareAtLabel]="compareAtLabel()"
          ></p>
          @if (stock() != null) {
            <p class="block-product-header__stock text-default-body-medium">{{ stock() }}</p>
          }
          <form #buy class="block-product-header__buy" (submit)="submit($event)">
            @if (options().length > 0) {
              <div class="block-product-header__options">
                @for (entry of choices(); track entry.option.name) {
                  @switch (entry.type) {
                    @case ("select") {
                      <div
                        class="block-product-header__option block-product-header__option--select"
                      >
                        <div
                          uioSelect
                          [label]="entry.option.label"
                          [options]="entry.option.values"
                          [value]="entry.value ?? ''"
                          (valueChange)="$event !== undefined && choose(entry.option.name, $event)"
                          [disabled]="unavailable()"
                        ></div>
                      </div>
                    }
                    @case ("swatch") {
                      <div
                        class="block-product-header__option block-product-header__option--swatch"
                      >
                        <p class="block-product-header__option-label text-emphasis-body-medium">
                          <span [id]="entry.labelId">{{ entry.option.label }}</span>
                          @if (entry.value !== undefined) {
                            <span class="block-product-header__option-value" aria-hidden="true">{{
                              entry.valueLabel
                            }}</span>
                          }
                        </p>
                        <div
                          class="block-product-header__swatches"
                          role="radiogroup"
                          [attr.aria-labelledby]="entry.labelId"
                        >
                          @for (value of entry.option.values; track value.value) {
                            <label class="block-product-header__swatch">
                              <input
                                class="block-product-header__swatch-input"
                                type="radio"
                                [attr.name]="entry.option.name"
                                [attr.value]="value.value"
                                [checked]="value.value === entry.value"
                                [disabled]="unavailable() || value.disabled === true"
                                (change)="choose(entry.option.name, value.value)"
                              />
                              <span
                                class="block-product-header__swatch-chip"
                                aria-hidden="true"
                                [style.--block-product-header-swatch]="value.color ?? null"
                              ></span>
                              <span class="block-product__sr">{{ value.label }}</span>
                            </label>
                          }
                        </div>
                      </div>
                    }
                    @default {
                      <div
                        class="block-product-header__option block-product-header__option--button"
                      >
                        <!-- The control carries the same words as its name, so these are for the eye. -->
                        <p
                          class="block-product-header__option-label text-emphasis-body-medium"
                          aria-hidden="true"
                        >
                          {{ entry.option.label }}
                        </p>
                        <div
                          uioSegmentedControl
                          [aria-label]="entry.option.label"
                          [items]="entry.option.values"
                          [value]="entry.value ?? ''"
                          (valueChange)="$event !== undefined && choose(entry.option.name, $event)"
                          [disabled]="unavailable()"
                        ></div>
                      </div>
                    }
                  }
                }
              </div>
            }
            <div class="block-product-header__purchase">
              @if (showQuantity()) {
                <div
                  uioNumberField
                  class="block-product-header__quantity"
                  [label]="quantityLabel()"
                  [size]="'lg'"
                  [value]="emptied() ? null : count()"
                  (valueChange)="$event !== undefined && changeQuantity($event)"
                  [min]="1"
                  [max]="most()"
                  [disabled]="unavailable()"
                ></div>
              }
              <div class="block-product-header__actions">
                <button
                  uioButton
                  [type]="'submit'"
                  [size]="'lg'"
                  class="block-product-header__add"
                  [disabled]="unavailable()"
                  [loading]="adding() && !unavailable()"
                >
                  {{ unavailable() ? unavailableLabel() : addLabel() }}
                </button>
                <ng-content select="[uioProductHeaderActions]" />
              </div>
            </div>
          </form>
          @if (details()) {
            <div class="block-product-header__details">
              <ng-content select="[uioProductHeaderDetails]" />
            </div>
          }
        </div>
      </div>
      @if (content()) {
        <div class="block-product-header__extra">
          <ng-content select="[uioProductHeaderContent]" />
        </div>
      }
    </div>

    <!-- A picture. Lazy, with its width and height holding its space until it loads. -->
    <ng-template #picture let-image>
      <img
        class="block-product-header__image"
        [attr.src]="image.src"
        [attr.alt]="image.alt"
        [attr.width]="image.width ?? null"
        [attr.height]="image.height ?? null"
        loading="lazy"
        decoding="async"
      />
    </ng-template>

    <ng-template #defaultLink let-link>
      <a uioBlockLinkButton [href]="link.href"></a>
    </ng-template>
  `,
})
export class UioProductHeader extends TitledBlockSection {
  /** The product's name: the page's `<h1>` unless `headingLevel` says otherwise. */
  readonly title = input.required<string>();
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level. Defaults to 1. */
  readonly headingLevel = input<BlockHeadingLevel>(1);
  /** The product's pictures. Two or more are a Carousel with thumbnails under it. */
  readonly images = input<readonly ProductHeaderImage[]>([]);
  /** The Carousel's accessible name. Defaults to "Product images". */
  readonly galleryLabel = input("Product images");
  /** A thumbnail's accessible name. `{index}` is its place and `{count}` how many there are. */
  readonly imageLabel = input("Show image {index} of {count}");
  /** Whether the pictures sit at the start or the end, once side by side. Defaults to `start`. */
  readonly mediaPosition = input<BlockProductHeaderMediaPosition>("start");
  /** The price, as text: the block formats nothing. */
  readonly price = input.required<ProductHeaderPrice>();
  /** The product's rating, drawn as stars and a count. */
  readonly rating = input<BlockProductRatingData | undefined>(undefined);
  /** Where the rating leads, such as the reviews. With it, the rating is a link. */
  readonly ratingHref = input<string | undefined>(undefined);
  /** Short labels over the title, such as "New". */
  readonly badges = input<readonly BlockProductBadgeData[]>([]);
  /** A line under the price, such as "In stock". */
  readonly stock = input<string | undefined>(undefined);
  /** Whether the product can't be bought: the buy box is disabled. */
  readonly unavailable = input(false);
  /** The button's text while `unavailable`, such as "Sold out". */
  readonly unavailableLabel = input<string | undefined>(undefined);
  /** What the buyer chooses between, such as a size and a colour. */
  readonly options = input<readonly ProductHeaderOption[]>([]);
  /**
   * What is chosen, by option name. Bound, the block shows it until it
   * changes: answer `(selectionChange)` to follow the buyer's choice.
   * Unbound, the block keeps the choice itself.
   */
  readonly selection = input<ProductHeaderSelection | undefined>(undefined);
  /** What is chosen at first, while `selection` is unbound. */
  readonly defaultSelection = input<ProductHeaderSelection | undefined>(undefined);
  /** How many, bound: answer `(quantityChange)` to follow the buyer. */
  readonly quantity = input<number | undefined>(undefined);
  /** How many at first, while `quantity` is unbound. Defaults to 1. */
  readonly defaultQuantity = input(1);
  /** The most that can be bought at once. Defaults to 99. */
  readonly maxQuantity = input(PRODUCT_MAX_QUANTITY);
  /** Whether there is a quantity field. Defaults to `true`. */
  readonly showQuantity = input(true);
  /** The quantity field's label, such as "Quantity". Needed with the field. */
  readonly quantityLabel = input<string | undefined>(undefined);
  /** The add button's text, such as "Add to cart". */
  readonly addLabel = input.required<string>();
  /** Whether the product is being added: the button is busy and a submit does nothing. */
  readonly adding = input(false);
  /** The rating in words. `{value}` is the rating and `{max}` its scale. */
  readonly ratingLabel = input<string>(PRODUCT_LABELS.rating);
  /** The review count in words. `{count}` is the number. */
  readonly reviewsLabel = input<string>(PRODUCT_LABELS.reviews);
  /** Read with a struck-through price. `{price}` is the old price. */
  readonly compareAtLabel = input<string>(PRODUCT_LABELS.compareAt);
  /** Read with the price beside a struck-through one. `{price}` is the price. */
  readonly priceLabel = input<string>(PRODUCT_LABELS.price);

  /** The buyer chose a value: the whole selection, by option name. */
  readonly selectionChange = output<ProductHeaderSelection>();
  /** The buyer changed the quantity: the new one, between 1 and `maxQuantity`. */
  readonly quantityChange = output<number>();
  /** The buy box was submitted: what is chosen, and how many. */
  readonly addToCart = output<ProductHeaderAddToCart>();

  protected readonly details = contentChild(UioProductHeaderDetails);
  protected readonly content = contentChild(UioProductHeaderContent);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  private readonly views = viewChildren(BlockItemView);
  private readonly ratingView = viewChild(BlockProductRating);
  private readonly buy = viewChild<unknown, ElementRef<HTMLFormElement>>("buy", {
    read: ElementRef,
  });
  private readonly selects = viewChildren(UioSelect);
  private readonly segments = viewChildren(UioSegmentedControl);
  private readonly quantityField = viewChild(UioNumberField);

  private readonly injector = inject(Injector);
  private readonly machine = nextMachineId();

  constructor() {
    super();
    // Next disables itself on the last picture and Previous on the first,
    // each with focus still on it: focus goes to the other one.
    blockFocusFallbackOnHost(productHeaderFocusFallback);
  }

  // ── The gallery ───────────────────────────────────────────────────────────

  /** The gallery's page: the carousel's, and the thumbnail marked as shown. */
  protected readonly page = signal(0);
  protected readonly shown = computed(() =>
    Math.min(this.page(), Math.max(this.images().length - 1, 0)),
  );
  protected readonly pictures = computed(() => {
    const images = this.images();
    const label = this.imageLabel();
    return images.map((image, index) => ({
      key: productImageKey(image, index),
      image,
      label: productImageLabel(label, index, images.length),
    }));
  });
  protected readonly slides = computed<CarouselSlide[]>(() => {
    const templates = itemViews(this.views);
    return this.pictures().map((entry) => ({ id: entry.key, content: templates.get(entry.key) }));
  });

  // ── The rating ────────────────────────────────────────────────────────────

  /** The rating's link, when it leads somewhere: the block's link Button around the rating's parts. */
  protected readonly ratingLink = blockLinkList(this.injector, (entry) => {
    const href = this.ratingHref();
    const rating = this.rating();
    if (href == null || rating == null) return undefined;
    return entry(
      "rating",
      { label: productRatingLabel(this.ratingLabel(), rating), href },
      {
        className: blockProductRatingStyles({ size: "md" }),
        content: () => {
          const view = this.ratingView();
          return view ? { template: view.parts(), context: {} } : undefined;
        },
      },
    );
  });

  // ── The selection ─────────────────────────────────────────────────────────

  private readonly ownSelection = signal<ProductHeaderSelection | undefined>(undefined);
  /** Whatever is held, an option always shows a value it lists. */
  private readonly chosen = computed(() =>
    defaultProductSelection(
      [...this.options()],
      this.selection() ?? this.ownSelection() ?? this.defaultSelection() ?? {},
    ),
  );
  /** Each option with its kind, its value, and the id its swatches are named by. */
  protected readonly choices = computed(() => {
    const chosen = this.chosen();
    return this.options().map((option, index) => {
      const value = chosen[option.name];
      return {
        option,
        type: productOptionType(option),
        value,
        valueLabel:
          value !== undefined ? productOptionValueLabel(option, { [option.name]: value }) : "",
        labelId: `block:${this.machine}:option:${index}`,
      };
    });
  });

  protected choose(name: string, value: string): void {
    const chosen = this.chosen();
    if (chosen[name] !== value) {
      const next = { ...chosen, [name]: value };
      if (this.selection() === undefined) this.ownSelection.set(next);
      this.selectionChange.emit(next);
    }
    this.holdControls();
  }

  // ── The quantity ──────────────────────────────────────────────────────────

  private readonly ownQuantity = signal<number | undefined>(undefined);
  /**
   * An emptied field stays empty while it is typed in; the quantity is the
   * last number it held.
   */
  protected readonly emptied = signal(false);
  protected readonly count = computed(() =>
    clampQuantity(
      this.quantity() ?? this.ownQuantity() ?? this.defaultQuantity(),
      this.maxQuantity(),
    ),
  );
  protected readonly most = computed(() => clampQuantity(this.maxQuantity(), this.maxQuantity()));

  protected changeQuantity(next: number | null): void {
    if (next == null || Number.isNaN(next)) {
      this.emptied.set(true);
      return;
    }
    this.emptied.set(false);
    const held = clampQuantity(next, this.maxQuantity());
    if (held !== this.count()) {
      if (this.quantity() === undefined) this.ownQuantity.set(held);
      this.quantityChange.emit(held);
    }
    this.holdControls();
  }

  /**
   * The library's controls, and a native radio, keep what was picked from
   * them. Where the selection or the quantity is the caller's and didn't
   * follow, put each back on what the block holds: after the press has drawn,
   * or a radio the browser checked would never be told to uncheck.
   */
  private holdControls(): void {
    afterNextRender(
      () => {
        const choices = this.choices();
        const byType = (type: string) => choices.filter((entry) => entry.type === type);
        this.selects().forEach((control, index) => {
          const want = byType("select")[index]?.value ?? "";
          if (control.value() !== want) control.value.set(want);
        });
        this.segments().forEach((control, index) => {
          const want = byType("button")[index]?.value ?? "";
          if (control.value() !== want) control.value.set(want);
        });
        const chosen = this.chosen();
        const radios = this.buy()?.nativeElement.querySelectorAll<HTMLInputElement>(
          ".block-product-header__swatch-input",
        );
        for (const radio of radios ?? []) {
          const want = chosen[radio.name] === radio.value;
          if (radio.checked !== want) radio.checked = want;
        }
        const field = this.quantityField();
        if (field && !this.emptied() && field.value() !== this.count()) {
          field.value.set(this.count());
        }
      },
      { injector: this.injector },
    );
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.unavailable() || this.adding()) return;
    this.addToCart.emit({ selection: this.chosen(), quantity: this.count() });
  }

  protected override blockClass(): string {
    return blockProductHeaderStyles({ mediaPosition: this.mediaPosition() });
  }
}
