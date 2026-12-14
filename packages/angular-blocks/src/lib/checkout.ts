import {
  Component,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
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
  UioAlert,
  UioButton,
  UioRadioCardGroup,
  UioSectionHeaderActions,
} from "@ui-organized/angular";
import {
  CART_LABELS,
  CHECKOUT_LABELS,
  blockCheckoutStyles,
  checkoutChoiceLabel,
  checkoutInitialValues,
  checkoutSectionFields,
  checkoutSubmission,
  filterCountLabel,
  firstInvalidCheckoutField,
  validateCheckout,
  type BlockCheckoutLayout,
  type BlockCheckoutMessagesData,
  type BlockCheckoutStatus,
  type BlockOrderSummaryData,
} from "@ui-organized/blocks-core";
import { BlockField, fieldErrors } from "./block-field";
import { BlockHeading } from "./block-heading";
import { UioBlockLink, UioBlockLinkButton, blockLinkEntries } from "./block-link";
import { BlockOrderSummary } from "./block-order-summary";
import { BlockProductPrice } from "./block-product";
import { TitledBlockSection } from "./block-section";
import type {
  BlockHeadingLevel,
  CheckoutLine,
  CheckoutSection,
  CheckoutSectionContext,
} from "./types";

/** Checkout's actions: buttons or links beside the heading. */
@Directive({ selector: "[uioCheckoutActions]", standalone: true })
export class UioCheckoutActions {}

/** Between the order's lines and its sums, such as a discount code field. */
@Directive({ selector: "[uioCheckoutSummaryNote]", standalone: true })
export class UioCheckoutSummaryNote {}

/** Over the submit button, such as the terms the buyer agrees to by paying. */
@Directive({ selector: "[uioCheckoutTerms]", standalone: true })
export class UioCheckoutTerms {}

/** What the error Alert says while `status` is `error`. Without it there is no Alert. */
@Directive({ selector: "[uioCheckoutErrorMessage]", standalone: true })
export class UioCheckoutErrorMessage {}

/**
 * The content of a section that has neither `fields` nor `choices`, which is
 * where a payment provider's element goes: the template gets the section as
 * `let-section` and its place in the form as `let-index="index"`.
 *
 * ```html
 * <ng-template uioCheckoutSectionContent let-section>
 *   <div id="card-element"></div>
 * </ng-template>
 * ```
 */
@Directive({ selector: "ng-template[uioCheckoutSectionContent]", standalone: true })
export class UioCheckoutSectionContent {
  readonly template = inject<TemplateRef<CheckoutSectionContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: UioCheckoutSectionContent,
    context: unknown,
  ): context is CheckoutSectionContext {
    return true;
  }
}

/**
 * A checkout: a form in titled groups, and the order it pays for beside or
 * over it.
 *
 * Each group is a fieldset of Contact's fields, of radio cards, or of the
 * caller's own content, which is where a payment provider's element goes: the
 * block draws no card field and takes no payment. It holds the values and
 * validates them when the form submits: each error shows under its control,
 * and focus moves to the first. It hands the caller the values only when every
 * control is valid, and the caller sets `status` as its request goes.
 *
 * ```html
 * <section
 *   uioCheckout
 *   title="Checkout"
 *   [sections]="sections"
 *   [lines]="lines"
 *   [summary]="summary"
 *   summaryTitle="Your order"
 *   submitLabel="Pay $128.00"
 *   [status]="status()"
 *   (checkoutSubmit)="pay($event)"
 * >
 *   <ng-template uioCheckoutSectionContent let-section>
 *     <div id="card-element"></div>
 *   </ng-template>
 * </section>
 * ```
 */
@Component({
  selector: "[uioCheckout]",
  standalone: true,
  imports: [
    NgTemplateOutlet,
    BlockField,
    BlockHeading,
    BlockOrderSummary,
    BlockProductPrice,
    UioAlert,
    UioBlockLinkButton,
    UioButton,
    UioRadioCardGroup,
    UioSectionHeaderActions,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-checkout__layout">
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
              <div uioSectionHeaderActions><ng-content select="[uioCheckoutActions]" /></div>
            }
          </div>
        }
        <div class="block-checkout__body">
          <div class="block-checkout__summary" role="group" [attr.aria-labelledby]="summaryId">
            @switch (summaryLevel()) {
              @case (1) {
                <h1 [id]="summaryId" [class]="summaryClass">{{ summaryTitle() }}</h1>
              }
              @case (2) {
                <h2 [id]="summaryId" [class]="summaryClass">{{ summaryTitle() }}</h2>
              }
              @case (4) {
                <h4 [id]="summaryId" [class]="summaryClass">{{ summaryTitle() }}</h4>
              }
              @case (5) {
                <h5 [id]="summaryId" [class]="summaryClass">{{ summaryTitle() }}</h5>
              }
              @case (6) {
                <h6 [id]="summaryId" [class]="summaryClass">{{ summaryTitle() }}</h6>
              }
              @default {
                <h3 [id]="summaryId" [class]="summaryClass">{{ summaryTitle() }}</h3>
              }
            }
            @if (entries().length > 0) {
              <ul class="block-checkout__lines">
                @for (entry of entries(); track entry.line.id) {
                  <li class="block-checkout__line">
                    @if (entry.line.image; as picture) {
                      <div class="block-checkout__media">
                        <img
                          class="block-checkout__image"
                          [attr.src]="picture.src"
                          [attr.alt]="picture.alt"
                          [attr.width]="picture.width ?? null"
                          [attr.height]="picture.height ?? null"
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    }
                    <div class="block-checkout__text">
                      <p class="block-checkout__line-title text-emphasis-body-medium">
                        @if (entry.link; as link) {
                          <ng-container
                            [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                            [ngTemplateOutletContext]="{ $implicit: link.link }"
                            [ngTemplateOutletInjector]="link.injector"
                          />
                        } @else {
                          {{ entry.line.title }}
                        }
                      </p>
                      @if (entry.line.description != null) {
                        <p class="block-checkout__line-description text-default-body-small">
                          {{ entry.line.description }}
                        </p>
                      }
                      <p class="block-checkout__line-quantity text-default-body-small">
                        {{ entry.quantity }}
                      </p>
                      @if (entry.line.note != null) {
                        <p class="block-checkout__line-note text-default-body-small">
                          {{ entry.line.note }}
                        </p>
                      }
                    </div>
                    @if (entry.line.total != null) {
                      <p class="block-checkout__money text-emphasis-body-medium">
                        {{ entry.line.total }}
                      </p>
                    } @else {
                      <p
                        uioBlockProductPrice
                        class="block-checkout__money text-emphasis-body-medium"
                        [price]="entry.line.price"
                        [size]="'sm'"
                        [priceLabel]="priceLabel()"
                        [compareAtLabel]="compareAtLabel()"
                      ></p>
                    }
                  </li>
                }
              </ul>
            }
            @if (summaryNote()) {
              <div class="block-checkout__summary-note">
                <ng-content select="[uioCheckoutSummaryNote]" />
              </div>
            }
            <dl uioBlockOrderSummary [summary]="summary()"></dl>
          </div>
          <form #form class="block-checkout__form" novalidate (submit)="submit($event)">
            @for (group of groups(); track group.section.id; let index = $index) {
              <fieldset
                class="block-checkout__section"
                [attr.data-checkout-section]="group.section.id"
              >
                <legend class="block-checkout__legend text-strong-heading-small">
                  {{ group.section.title }}
                </legend>
                @if (group.section.description != null) {
                  <p class="block-checkout__section-description text-default-body-medium">
                    {{ group.section.description }}
                  </p>
                }
                @switch (group.kind) {
                  @case ("fields") {
                    <div class="block-checkout__fields">
                      @for (field of group.fields; track field.name) {
                        <div
                          uioBlockField
                          [class]="
                            field.width === 'half'
                              ? 'block-checkout__field block-checkout__field--half'
                              : 'block-checkout__field block-checkout__field--full'
                          "
                          [attr.data-checkout-field]="field.name"
                          [field]="field"
                          [value]="current()[field.name] ?? ''"
                          [error]="shown()[field.name]"
                          (valueChange)="change(field.name, $event)"
                        ></div>
                      }
                    </div>
                  }
                  @case ("choices") {
                    <div class="block-checkout__choices" [attr.data-checkout-field]="group.name">
                      <div
                        uioRadioCardGroup
                        [name]="group.name"
                        [options]="group.options"
                        [value]="current()[group.name] ?? ''"
                        (valueChange)="change(group.name, $event)"
                        [error]="shown()[group.name]"
                      ></div>
                    </div>
                  }
                  @default {
                    <div class="block-checkout__content">
                      @if (sectionContent(); as own) {
                        @if (group.section.content != null) {
                          <ng-container
                            [ngTemplateOutlet]="own.template"
                            [ngTemplateOutletContext]="{ $implicit: group.section, index: index }"
                          />
                        }
                      }
                    </div>
                  }
                }
              </fieldset>
            }
            @if (terms()) {
              <div class="block-checkout__terms"><ng-content select="[uioCheckoutTerms]" /></div>
            }
            @if (status() === "error" && errorMessage()) {
              <div class="block-checkout__alert">
                <div uioAlert [variant]="'error'">
                  <ng-content select="[uioCheckoutErrorMessage]" />
                </div>
              </div>
            }
            <div class="block-checkout__submit">
              <button uioButton [type]="'submit'" [size]="'lg'" [loading]="busy()">
                {{ submitLabel() }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <ng-template #defaultLink let-link>
      <a uioBlockLinkButton [href]="link.href"></a>
    </ng-template>
  `,
})
export class UioCheckout extends TitledBlockSection {
  /** A word or two above the title, such as "Step 2 of 2". */
  readonly eyebrow = input<string | undefined>(undefined);
  /**
   * The page's title, an `<h1>` unless `headingLevel` says otherwise. Without
   * one there's no heading, and the order's title takes its level.
   */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; the order's title is one below it. Defaults to 1. */
  readonly headingLevel = input<BlockHeadingLevel>(1);
  /**
   * `split` sets the order beside the form once there is room; `stacked`
   * keeps it over the form in one column. Defaults to `split`.
   */
  readonly layout = input<BlockCheckoutLayout>("split");
  /** The form's groups, in order: fields, radio cards, or your own content. */
  readonly sections = input<readonly CheckoutSection[]>([]);
  /**
   * Every control's value, by name. Bound, the block shows it until it
   * changes: answer `(valuesChange)`, or bind `[(values)]`. Unbound, the
   * block keeps the values itself.
   */
  readonly values = input<Record<string, string> | undefined>(undefined);
  /** The values at first, while `values` is unbound. */
  readonly defaultValues = input<Record<string, string> | undefined>(undefined);
  /** Errors from the caller, such as a server's, by control name. */
  readonly errors = input<Record<string, string> | undefined>(undefined);
  /** The block's own validation messages. */
  readonly messages = input<BlockCheckoutMessagesData | undefined>(undefined);
  /** The order's lines. Every amount is the text to show. */
  readonly lines = input<readonly CheckoutLine[] | undefined>(undefined);
  /** The order's sums, as text: a row each, then the total. */
  readonly summary = input.required<BlockOrderSummaryData>();
  /** The order's title, such as "Your order". */
  readonly summaryTitle = input.required<string>();
  /** The submit button's text, such as "Pay $128.00". */
  readonly submitLabel = input.required<string>();
  /** Where the caller's request is: `submitting` makes the button busy. Defaults to `idle`. */
  readonly status = input<BlockCheckoutStatus>("idle");
  /** A line's quantity, in words. `{count}` is the number. */
  readonly lineQuantityLabel = input<string>(CHECKOUT_LABELS.lineQuantity);
  /** A radio card's label when the choice has a price. `{label}` and `{price}` are its own. */
  readonly choiceLabel = input<string>(CHECKOUT_LABELS.choice);
  /** Read with a struck-through price. `{price}` is the old price. */
  readonly compareAtLabel = input<string>(CART_LABELS.compareAt);
  /** Read with the price beside a struck-through one. `{price}` is the price. */
  readonly priceLabel = input<string>(CART_LABELS.price);

  /** A control changed: every control's value, by name. */
  readonly valuesChange = output<Record<string, string>>();
  /** The form submitted with every control valid: the values, trimmed. */
  readonly checkoutSubmit = output<Record<string, string>>();

  protected readonly actions = contentChild(UioCheckoutActions);
  protected readonly summaryNote = contentChild(UioCheckoutSummaryNote);
  protected readonly terms = contentChild(UioCheckoutTerms);
  protected readonly errorMessage = contentChild(UioCheckoutErrorMessage);
  protected readonly sectionContent = contentChild(UioCheckoutSectionContent);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  private readonly form = viewChild<unknown, ElementRef<HTMLFormElement>>("form", {
    read: ElementRef,
  });
  private readonly fieldControls = viewChildren(BlockField);
  private readonly cardGroups = viewChildren(UioRadioCardGroup);

  private readonly injector = inject(Injector);

  protected readonly summaryId = `${this.titleId}:summary`;
  protected readonly summaryClass = "block-checkout__summary-title text-strong-heading-small";
  protected readonly summaryLevel = computed(
    () =>
      (this.title() != null
        ? Math.min(this.headingLevel() + 1, 6)
        : this.headingLevel()) as BlockHeadingLevel,
  );
  protected readonly busy = computed(() => this.status() === "submitting");

  /** What has been typed or chosen since the form began, while the values are the block's. */
  private readonly ownValues = signal<Record<string, string> | undefined>(undefined);
  /** Every control has a value, whatever the caller's record holds. */
  protected readonly current = computed(() => {
    const sections = this.sections();
    return checkoutInitialValues(
      sections,
      this.values() ?? this.ownValues() ?? checkoutInitialValues(sections, this.defaultValues()),
    );
  });

  private readonly errorState = fieldErrors(this.errors);
  protected readonly shown = this.errorState.shown;

  /** Each section with its kind, and what its controls are given. */
  protected readonly groups = computed(() => {
    const sections = this.sections();
    const choiceLabel = this.choiceLabel();
    return sections.map((section, index) => ({
      section,
      kind:
        section.fields != null
          ? ("fields" as const)
          : section.choices != null
            ? ("choices" as const)
            : ("content" as const),
      fields: section.fields != null ? checkoutSectionFields(sections, index) : [],
      name: section.name ?? "",
      options: (section.choices ?? []).map((choice) => ({
        value: choice.value,
        label: checkoutChoiceLabel(choice, choiceLabel),
        description: choice.description,
        disabled: choice.disabled,
      })),
    }));
  });

  /** Each line with its quantity in words, and its link when it has an `href`. */
  protected readonly entries = computed(() => {
    const template = this.lineQuantityLabel();
    return (this.lines() ?? []).map((line) => ({
      line,
      quantity: filterCountLabel(template, line.quantity),
      link:
        line.href != null
          ? blockLinkEntries([{ label: line.title, href: line.href }], this.injector, {
              className: "block-checkout__link",
            })[0]
          : undefined,
    }));
  });

  protected change(name: string, value: string): void {
    const current = this.current();
    if (current[name] !== value) {
      const next = { ...current, [name]: value };
      if (this.values() === undefined) this.ownValues.set(next);
      this.valuesChange.emit(next);
      this.errorState.answer(name);
    }
    // The library's controls keep what was typed or picked. Where the values
    // are the caller's and didn't follow, put each back on what the block
    // holds: after the press has drawn, or a radio the browser checked would
    // never be told to uncheck.
    if (this.values() === undefined) return;
    afterNextRender(
      () => {
        for (const field of this.fieldControls()) field.hold();
        const held = this.current();
        for (const group of this.cardGroups()) {
          const want = held[group.name() ?? ""] ?? "";
          if ((group.value() ?? "") !== want) group.value.set(want);
        }
      },
      { injector: this.injector },
    );
  }

  private focusControl(name: string): void {
    const cell = [
      ...(this.form()?.nativeElement.querySelectorAll<HTMLElement>("[data-checkout-field]") ?? []),
    ].find((element) => element.dataset["checkoutField"] === name);
    cell
      ?.querySelector<HTMLElement>(
        '.field__control, .select-field__trigger, input[type="radio"]:not(:disabled)',
      )
      ?.focus();
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.busy()) return;
    const sections = this.sections();
    const current = this.current();
    const found = validateCheckout(sections, current, this.messages());
    this.errorState.setOwn(found);
    const first = firstInvalidCheckoutField(sections, found);
    if (first != null) {
      this.focusControl(first);
      return;
    }
    this.checkoutSubmit.emit(checkoutSubmission(sections, current));
  }

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockCheckoutStyles({ layout: this.layout() });
  }
}
