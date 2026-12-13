import {
  Component,
  Directive,
  ElementRef,
  Injector,
  afterRenderEffect,
  computed,
  contentChild,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  output,
  untracked,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  HostPresence,
  UioButton,
  UioNumberField,
  UioSectionHeaderActions,
  UioSheet,
  UioSheetDescription,
  UioSheetTitle,
  UioSheetTrigger,
  internalGlyph as glyph,
} from "@ui-organized/angular";
import {
  CART_LABELS,
  blockCartStyles,
  cartLineMax,
  cartQuantity,
  cx,
  formatCartLabel,
  nextCartFocus,
  type BlockCartVariant,
  type BlockOrderSummaryData,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import { UioBlockLink, UioBlockLinkButton, blockLinkEntries } from "./block-link";
import { BlockOrderSummary } from "./block-order-summary";
import { BlockProductPrice } from "./block-product";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, CartLine, CartLineQuantityChange } from "./types";

/** What the empty state's first tab stop may be. */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Cart's actions: buttons or links beside a `page` cart's heading. */
@Directive({ selector: "[uioCartActions]", standalone: true })
export class UioCartActions {}

/** Shown in place of the lines, the sums and the buttons when `lines` is empty. */
@Directive({ selector: "[uioCartEmpty]", standalone: true })
export class UioCartEmpty {}

/** Over the sums, such as a line about free delivery. */
@Directive({ selector: "[uioCartNote]", standalone: true })
export class UioCartNote {}

/** Under the buttons, such as the ways to pay. */
@Directive({ selector: "[uioCartFooter]", standalone: true })
export class UioCartFooter {}

/**
 * A line's quantity. The field holds what is being typed, which may be empty
 * or out of range for a moment, and reports only a quantity the line may take.
 * It returns to the line's own quantity when that changes, and when focus
 * leaves it holding something that isn't one. Internal: not exported.
 */
@Component({
  selector: "div[uioBlockCartQuantity]",
  standalone: true,
  imports: [UioNumberField],
  template: `
    <div
      uioNumberField
      [label]="label()"
      [size]="'sm'"
      [min]="1"
      [max]="max()"
      [value]="draft()"
      (valueChange)="change($event)"
    ></div>
  `,
  host: {
    class: "block-cart__quantity",
    // Not a control: it hears the field inside it lose focus.
    "(focusout)": "settle()",
  },
})
export class BlockCartQuantity {
  /** The line's quantity. */
  readonly quantity = input.required<number>();
  /** The most the line may take. */
  readonly max = input.required<number>();
  /** The field's label, which names it without being shown. */
  readonly label = input.required<string>();
  /** A quantity the line may take, other than the one it has. */
  readonly quantityChange = output<number>();

  protected readonly draft = linkedSignal<number | null>(() => this.quantity());

  protected change(value: number | null): void {
    this.draft.set(value);
    const quantity = cartQuantity(value, this.max());
    if (quantity != null && quantity !== this.quantity()) this.quantityChange.emit(quantity);
  }

  protected settle(): void {
    if (cartQuantity(this.draft(), this.max()) == null) this.draft.set(this.quantity());
  }
}

/**
 * A cart: its lines, each with a quantity field and a remove button, over the
 * order's sums and the button that goes to pay. In a Sheet from the edge, or
 * as a section of a page.
 *
 * The block holds no cart and does no sums. Every amount arrives as the text
 * to show, and a change is reported by the line's id for the caller to make:
 * `(lineQuantityChange)`, `(lineRemove)`. Once a removed line is gone, focus
 * moves to the next line's remove button, or to the empty state.
 *
 * A `drawer` is the library's Sheet, so its trigger is too: a button with
 * `uioCartTrigger` pointing at this element's template reference. The element
 * itself leaves the page, as `uio-sheet` does, and the lines are only
 * rendered while it is open. `open` is two-way: unbound, the block keeps it,
 * starting from `defaultOpen`.
 *
 * ```html
 * <button uioButton intent="secondary" [uioCartTrigger]="cart">Cart</button>
 * <div
 *   uioCart
 *   #cart="uioCart"
 *   title="Your cart"
 *   [lines]="lines()"
 *   [summary]="summary()"
 *   checkoutLabel="Checkout"
 *   checkoutHref="/checkout"
 *   (lineQuantityChange)="setQuantity($event)"
 *   (lineRemove)="remove($event)"
 * >
 *   <p uioCartEmpty>Your cart is empty.</p>
 * </div>
 * ```
 */
@Component({
  selector: "[uioCart]",
  standalone: true,
  exportAs: "uioCart",
  providers: [HostPresence],
  imports: [
    NgTemplateOutlet,
    BlockCartQuantity,
    BlockHeading,
    BlockOrderSummary,
    BlockProductPrice,
    UioBlockLinkButton,
    UioButton,
    UioSectionHeaderActions,
    UioSheet,
    UioSheetDescription,
    UioSheetTitle,
  ],
  template: `
    <!--
      The drawer's Sheet. It is here in a page cart too, closed and with
      nothing in it, so a trigger finds it from the first render.
    -->
    <uio-sheet
      side="end"
      size="md"
      [panelClass]="popupClass()"
      [open]="drawerOpen()"
      (openChange)="changeOpen($event)"
    >
      <!-- Only while open. -->
      @if (drawerOpen()) {
        <div class="block-cart__header">
          <h2 uioSheetTitle>{{ title() }}</h2>
          @if (description() != null) {
            <div uioSheetDescription>{{ description() }}</div>
          }
        </div>
        <ng-container [ngTemplateOutlet]="body" />
      }
    </uio-sheet>
    @if (variant() !== "drawer") {
      <div [class]="innerClass()">
        <div class="block-cart__layout">
          <div
            uioBlockHeading
            [size]="'lg'"
            [eyebrow]="eyebrow()"
            [title]="title()"
            [description]="description()"
            [headingLevel]="headingLevel()"
            [titleId]="titleId"
          >
            @if (actions()) {
              <div uioSectionHeaderActions><ng-content select="[uioCartActions]" /></div>
            }
          </div>
          <div class="block-cart__body"><ng-container [ngTemplateOutlet]="body" /></div>
        </div>
      </div>
    }

    <ng-template #body>
      @if (lines().length > 0) {
        <div #main class="block-cart__main">
          <ul class="block-cart__lines">
            @for (entry of entries(); track entry.line.id) {
              <li class="block-cart__line" [attr.data-cart-line]="entry.line.id">
                @if (entry.line.image; as picture) {
                  <div class="block-cart__media">
                    <img
                      class="block-cart__image"
                      [attr.src]="picture.src"
                      [attr.alt]="picture.alt"
                      [attr.width]="picture.width ?? null"
                      [attr.height]="picture.height ?? null"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                }
                <div class="block-cart__text">
                  @switch (lineLevel()) {
                    @case (2) {
                      <h2 [class]="titleClass">
                        <ng-container
                          [ngTemplateOutlet]="lineTitle"
                          [ngTemplateOutletContext]="{ $implicit: entry }"
                        />
                      </h2>
                    }
                    @case (4) {
                      <h4 [class]="titleClass">
                        <ng-container
                          [ngTemplateOutlet]="lineTitle"
                          [ngTemplateOutletContext]="{ $implicit: entry }"
                        />
                      </h4>
                    }
                    @case (5) {
                      <h5 [class]="titleClass">
                        <ng-container
                          [ngTemplateOutlet]="lineTitle"
                          [ngTemplateOutletContext]="{ $implicit: entry }"
                        />
                      </h5>
                    }
                    @case (6) {
                      <h6 [class]="titleClass">
                        <ng-container
                          [ngTemplateOutlet]="lineTitle"
                          [ngTemplateOutletContext]="{ $implicit: entry }"
                        />
                      </h6>
                    }
                    @default {
                      <h3 [class]="titleClass">
                        <ng-container
                          [ngTemplateOutlet]="lineTitle"
                          [ngTemplateOutletContext]="{ $implicit: entry }"
                        />
                      </h3>
                    }
                  }
                  @if (entry.line.description != null) {
                    <p class="block-cart__description text-default-body-small">
                      {{ entry.line.description }}
                    </p>
                  }
                  @if (entry.line.note != null) {
                    <p class="block-cart__note text-default-body-small">{{ entry.line.note }}</p>
                  }
                </div>
                @if (entry.line.total != null) {
                  <p
                    uioBlockProductPrice
                    class="block-cart__unit text-default-body-medium"
                    [price]="entry.line.price"
                    [size]="'sm'"
                    [priceLabel]="priceLabel()"
                    [compareAtLabel]="compareAtLabel()"
                  ></p>
                }
                <div class="block-cart__controls">
                  <div
                    uioBlockCartQuantity
                    [quantity]="entry.line.quantity"
                    [max]="entry.max"
                    [label]="entry.quantityLabel"
                    (quantityChange)="
                      lineQuantityChange.emit({ id: entry.line.id, quantity: $event })
                    "
                  ></div>
                  <button
                    uioButton
                    [intent]="'ghost'"
                    [size]="'sm'"
                    [icon]="trash"
                    [attr.aria-label]="entry.removeLabel"
                    class="block-cart__remove"
                    (click)="remove(entry.line.id)"
                  ></button>
                </div>
                @if (entry.line.total != null) {
                  <p class="block-cart__money text-emphasis-body-medium">{{ entry.line.total }}</p>
                } @else {
                  <p
                    uioBlockProductPrice
                    class="block-cart__money text-emphasis-body-medium"
                    [price]="entry.line.price"
                    [size]="'sm'"
                    [priceLabel]="priceLabel()"
                    [compareAtLabel]="compareAtLabel()"
                  ></p>
                }
              </li>
            }
          </ul>
        </div>
        <div class="block-cart__aside">
          @if (note()) {
            <div class="block-cart__note-slot"><ng-content select="[uioCartNote]" /></div>
          }
          @if (summary(); as sums) {
            <dl uioBlockOrderSummary [summary]="sums"></dl>
          }
          <div class="block-cart__actions">
            @if (checkoutLink(); as entry) {
              <ng-container
                [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                [ngTemplateOutletContext]="{ $implicit: entry.link }"
                [ngTemplateOutletInjector]="entry.injector"
              />
            } @else {
              <button
                uioButton
                class="block-cart__checkout"
                [loading]="checkingOut()"
                (click)="pay()"
              >
                {{ checkoutLabel() }}
              </button>
            }
            @if (continueLabel() != null) {
              @if (continueLink(); as entry) {
                <ng-container
                  [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                  [ngTemplateOutletContext]="{ $implicit: entry.link }"
                  [ngTemplateOutletInjector]="entry.injector"
                />
              } @else {
                <button
                  uioButton
                  [intent]="'secondary'"
                  class="block-cart__continue"
                  (click)="keepShopping()"
                >
                  {{ continueLabel() }}
                </button>
              }
            }
          </div>
          @if (footer()) {
            <div class="block-cart__footer"><ng-content select="[uioCartFooter]" /></div>
          }
        </div>
      } @else {
        <div #emptyRegion class="block-cart__empty" tabindex="-1">
          <ng-content select="[uioCartEmpty]" />
        </div>
      }
      <p class="block-cart__status" role="status">{{ statusLabel() }}</p>
    </ng-template>

    <!-- A line's title: the link to its product, or its text. -->
    <ng-template #lineTitle let-entry>
      @if (entry.link; as link) {
        <ng-container
          [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
          [ngTemplateOutletContext]="{ $implicit: link.link }"
          [ngTemplateOutletInjector]="link.injector"
        />
      } @else {
        {{ entry.line.title }}
      }
    </ng-template>

    <ng-template #defaultLink let-link>
      <a uioBlockLinkButton [href]="link.href"></a>
    </ng-template>
  `,
})
export class UioCart extends TitledBlockSection {
  /**
   * `drawer` is a Sheet from the edge, opened by a `uioCartTrigger`; `page`
   * is a section of the page. Defaults to `drawer`.
   */
  readonly variant = input<BlockCartVariant>("drawer");
  /** The cart's lines, in order. The block changes none of them. */
  readonly lines = input<readonly CartLine[]>([]);
  /** The order's sums, as text: a row each, then the total. Without it there are none. */
  readonly summary = input<BlockOrderSummaryData | undefined>(undefined);
  /** The cart's title: the drawer's name, or the section's heading. */
  readonly title = input.required<string>();
  /** A word or two above a `page` cart's title. */
  readonly eyebrow = input<string | undefined>(undefined);
  /** A sentence under the title. */
  readonly description = input<string | undefined>(undefined);
  /**
   * A `page` cart's heading level; each line's title is one below it. A
   * drawer's title is the Sheet's `<h2>`. Defaults to 2.
   */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /**
   * Whether the drawer is open. Two-way: unbound, the block keeps it,
   * starting from `defaultOpen`; `[(open)]` keeps it in yours.
   */
  readonly open = model<boolean | undefined>(undefined);
  /** Whether the drawer starts open while `open` is unset. Defaults to false. */
  readonly defaultOpen = input(false);
  /** Added to the drawer's popup, after `block-cart`. */
  readonly panelClass = input<string | undefined>(undefined);
  /** The name of a line's quantity field. `{title}` is the line's title. */
  readonly quantityLabel = input<string>(CART_LABELS.quantity);
  /** The name of a line's remove button. `{title}` is the line's title. */
  readonly removeLabel = input<string>(CART_LABELS.remove);
  /** Read with a struck-through price. `{price}` is the old price. */
  readonly compareAtLabel = input<string>(CART_LABELS.compareAt);
  /** Read with the price beside a struck-through one. `{price}` is the price. */
  readonly priceLabel = input<string>(CART_LABELS.price);
  /** The button that goes to pay, such as "Checkout". */
  readonly checkoutLabel = input.required<string>();
  /** Where the checkout is. With it, the button is a link. */
  readonly checkoutHref = input<string | undefined>(undefined);
  /** Whether the checkout is starting: the button is busy and swallows a press. */
  readonly checkingOut = input(false);
  /** A second button, such as "Keep shopping". Without it there is none. */
  readonly continueLabel = input<string | undefined>(undefined);
  /** Where the second button leads. With it, the button is a link. */
  readonly continueHref = input<string | undefined>(undefined);
  /**
   * What just changed, in your words, such as "Meadow print removed". It is
   * said when it changes.
   */
  readonly statusLabel = input<string | undefined>(undefined);

  /** A line's quantity field holds a quantity the line may take, other than its own. */
  readonly lineQuantityChange = output<CartLineQuantityChange>();
  /** A line's remove button was pressed: the line's id. */
  readonly lineRemove = output<string>();
  /** The checkout button was pressed, or its link followed. */
  readonly checkout = output<void>();
  /** The second button was pressed, or its link followed. A drawer's button closes it first. */
  readonly continue = output<void>();

  protected readonly actions = contentChild(UioCartActions);
  protected readonly note = contentChild(UioCartNote);
  protected readonly footer = contentChild(UioCartFooter);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  /** The library Sheet a drawer is, for `uioCartTrigger`. */
  readonly sheet = viewChild.required(UioSheet);
  private readonly main = viewChild<unknown, ElementRef<HTMLElement>>("main", {
    read: ElementRef,
  });
  private readonly emptyRegion = viewChild<unknown, ElementRef<HTMLElement>>("emptyRegion", {
    read: ElementRef,
  });

  private readonly injector = inject(Injector);

  protected readonly trash = glyph("trash");
  protected readonly titleClass = "block-cart__title text-emphasis-body-medium";

  private readonly isOpen = computed(() => this.open() ?? this.defaultOpen());
  protected readonly drawerOpen = computed(() => this.variant() === "drawer" && this.isOpen());
  protected readonly popupClass = computed(() =>
    cx(blockCartStyles({ variant: "drawer" }), this.panelClass()),
  );

  /** A drawer's lines sit under the Sheet's h2; a page's, a level below its heading. */
  protected readonly lineLevel = computed(
    () =>
      (this.variant() === "drawer" ? 3 : Math.min(this.headingLevel() + 1, 6)) as BlockHeadingLevel,
  );

  /** Each line with its most, the names of its two controls, and its link when it has an `href`. */
  protected readonly entries = computed(() => {
    const quantityLabel = this.quantityLabel();
    const removeLabel = this.removeLabel();
    return this.lines().map((line) => ({
      line,
      max: cartLineMax(line),
      quantityLabel: formatCartLabel(quantityLabel, { title: line.title }),
      removeLabel: formatCartLabel(removeLabel, { title: line.title }),
      link:
        line.href != null
          ? blockLinkEntries([{ label: line.title, href: line.href }], this.injector, {
              className: "block-cart__link",
            })[0]
          : undefined,
    }));
  });

  protected readonly checkoutLink = computed(() => {
    const href = this.checkoutHref();
    return href != null
      ? blockLinkEntries(
          [{ label: this.checkoutLabel(), href, onClick: () => this.checkout.emit() }],
          this.injector,
          {
            intent: "primary",
            className: "block-cart__checkout",
            loading: () => this.checkingOut(),
          },
        )[0]
      : undefined;
  });
  protected readonly continueLink = computed(() => {
    const href = this.continueHref();
    const label = this.continueLabel();
    return href != null && label != null
      ? blockLinkEntries([{ label, href, onClick: () => this.continue.emit() }], this.injector, {
          intent: "secondary",
          className: "block-cart__continue",
        })[0]
      : undefined;
  });

  /**
   * Where focus goes once a removed line has left `lines`: decided when the
   * button is pressed, while the line's neighbours are still known.
   */
  private pending: { removed: string; next: string | null } | null = null;

  constructor() {
    super();
    // A drawer is all in the Sheet's own layer, so the element the caller
    // wrote would be an empty box in their layout: it leaves the page, as
    // `uio-sheet` itself does.
    const presence = inject(HostPresence);
    effect(() => presence.set(this.variant() !== "drawer"));

    afterRenderEffect(() => {
      const lines = this.lines();
      untracked(() => {
        const move = this.pending;
        if (move == null || lines.some((line) => line.id === move.removed)) return;
        this.pending = null;
        const buttons = [
          ...(this.main()?.nativeElement.querySelectorAll<HTMLElement>(
            "[data-cart-line] .block-cart__remove",
          ) ?? []),
        ];
        const target =
          buttons.find(
            (button) =>
              button.closest<HTMLElement>("[data-cart-line]")?.dataset["cartLine"] === move.next,
          ) ?? buttons[0];
        if (target != null) {
          target.focus();
          return;
        }
        const region = this.emptyRegion()?.nativeElement;
        (region?.querySelector<HTMLElement>(FOCUSABLE) ?? region)?.focus();
      });
    });
  }

  protected changeOpen(next: boolean): void {
    if (this.variant() !== "drawer" || next === this.isOpen()) return;
    this.open.set(next);
  }

  protected remove(id: string): void {
    this.pending = { removed: id, next: nextCartFocus(this.lines(), id) };
    this.lineRemove.emit(id);
  }

  /**
   * The Button swallows a press while busy, but its listener and this one
   * share the element, where Angular runs both whatever the first stops.
   */
  protected pay(): void {
    if (!this.checkingOut()) this.checkout.emit();
  }

  protected keepShopping(): void {
    if (this.variant() === "drawer") this.changeOpen(false);
    this.continue.emit();
  }

  protected override blockClass(): string {
    return blockCartStyles({ variant: this.variant() });
  }
}

/**
 * Makes a button the trigger of a `drawer` Cart: the library's
 * `uioSheetTrigger`, pointed at the Sheet the block renders. Put it on the
 * button, beside `uioButton`.
 *
 * ```html
 * <button uioButton intent="secondary" [uioCartTrigger]="cart">Cart</button>
 * <div uioCart #cart="uioCart" … ></div>
 * ```
 */
@Directive({
  selector: "button[uioCartTrigger]",
  standalone: true,
  hostDirectives: [UioSheetTrigger],
})
export class UioCartTrigger {
  /** The Cart this button opens. */
  readonly cart = input.required<UioCart>({ alias: "uioCartTrigger" });

  constructor() {
    const trigger = inject(UioSheetTrigger);
    effect(() => (trigger.sheet = this.cart().sheet()));
  }
}
