import { Component, Directive, computed, contentChild, input } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioCard,
  UioIcon,
  UioMeter,
  UioSectionHeaderActions,
  UioTag,
  internalGlyph as glyph,
} from "@ui-organized/angular";
import {
  billingCardHeadingLevel,
  billingColumns,
  blockBillingOverviewStyles,
  usageMeterKey,
  usageMeterPercent,
  usageMeterTone,
  type BlockBillingColumns,
  type BlockBillingPlanData,
  type BlockBillingUpcomingData,
  type BlockOrderSummaryData,
  type BlockPadding,
  type BlockPaymentMethodData,
  type BlockUsageMeterData,
  type BlockWidth,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import { BlockOrderSummary } from "./block-order-summary";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel } from "./types";

/** BillingOverview's actions: buttons or links beside the heading. Drawn only with a title. */
@Directive({ selector: "[uioBillingOverviewActions]", standalone: true })
export class UioBillingOverviewActions {}

/** At the foot of the plan's card: "Change plan", "Cancel". */
@Directive({ selector: "[uioBillingOverviewPlanActions]", standalone: true })
export class UioBillingOverviewPlanActions {}

/** At the foot of the payment card: "Update card". Alone, it still draws the card. */
@Directive({ selector: "[uioBillingOverviewPaymentActions]", standalone: true })
export class UioBillingOverviewPaymentActions {}

/** Under the cards: the page's own table or list of past invoices. */
@Directive({ selector: "[uioBillingOverviewInvoices]", standalone: true })
export class UioBillingOverviewInvoices {}

/** Over the cards: an Alert about the account, such as a failed payment. */
@Directive({ selector: "[uioBillingOverviewNotice]", standalone: true })
export class UioBillingOverviewNotice {}

/** A meter, with what the template needs worked out once. */
interface MeterEntry {
  key: string;
  meter: BlockUsageMeterData;
  percent: number | null;
  tone: ReturnType<typeof usageMeterTone>;
}

/**
 * An account's plan, what it has used, how it pays and what is due next.
 *
 * Display only: every amount and date is the text to show, the block holds no
 * state and reports nothing, and it never draws a field: changing the plan or
 * the card is the page's, through the action slots. A usage meter is drawn
 * from its `value` and `max`, and its `valueLabel` is always shown beside it.
 * The title names the section, unless `aria-label` or `aria-labelledby` on the
 * host does; without a title, name it with `aria-label`.
 *
 * ```html
 * <section
 *   uioBillingOverview
 *   title="Billing"
 *   [plan]="{ name: 'Team', price: '£24', period: 'per month' }"
 *   [usage]="usage"
 *   usageTitle="Usage"
 *   [upcoming]="upcoming"
 * >
 *   <button uioButton uioBillingOverviewPlanActions intent="secondary">Change plan</button>
 * </section>
 * ```
 */
@Component({
  selector: "[uioBillingOverview]",
  standalone: true,
  imports: [
    BlockHeading,
    BlockOrderSummary,
    NgTemplateOutlet,
    UioCard,
    UioIcon,
    UioMeter,
    UioSectionHeaderActions,
    UioTag,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-billing-overview__layout">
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
              <div uioSectionHeaderActions>
                <ng-content select="[uioBillingOverviewActions]" />
              </div>
            }
          </div>
        }
        @if (notice()) {
          <div class="block-billing-overview__notice">
            <ng-content select="[uioBillingOverviewNotice]" />
          </div>
        }
        <div class="block-billing-overview__grid">
          <div class="block-billing-overview__column">
            <div
              uioCard
              [padding]="'none'"
              class="block-billing-overview__card block-billing-overview__plan"
            >
              <div class="block-billing-overview__plan-head">
                <div class="block-billing-overview__plan-text">
                  <div class="block-billing-overview__plan-title">
                    <ng-container
                      [ngTemplateOutlet]="heading"
                      [ngTemplateOutletContext]="{ $implicit: plan().name, cls: planNameClass }"
                    />
                    @if (plan().badge != null) {
                      <span
                        uioTag
                        [variant]="plan().badgeTone ?? 'neutral'"
                        [appearance]="'subtle'"
                        [size]="'sm'"
                        >{{ plan().badge }}</span
                      >
                    }
                  </div>
                  @if (plan().description != null) {
                    <p class="block-billing-overview__plan-description text-default-body-medium">
                      {{ plan().description }}
                    </p>
                  }
                </div>
                @if (plan().price != null) {
                  <p class="block-billing-overview__price">
                    <span class="block-billing-overview__amount text-heavy-heading-medium">{{
                      plan().price
                    }}</span>
                    @if (plan().period != null) {
                      <span class="block-billing-overview__period text-default-body-medium">{{
                        plan().period
                      }}</span>
                    }
                  </p>
                }
              </div>
              @if (plan().features?.length) {
                <ul class="block-billing-overview__features text-default-body-medium">
                  @for (feature of plan().features; track $index) {
                    <li class="block-billing-overview__feature">
                      <span class="block-billing-overview__feature-icon">
                        <span uioIcon [name]="check" [size]="16"></span>
                      </span>
                      <span>{{ feature }}</span>
                    </li>
                  }
                </ul>
              }
              @if (planActions()) {
                <div class="block-billing-overview__actions">
                  <ng-content select="[uioBillingOverviewPlanActions]" />
                </div>
              }
            </div>
            @if (meters().length > 0) {
              <div
                uioCard
                [padding]="'none'"
                class="block-billing-overview__card block-billing-overview__usage"
              >
                @if (usageTitle() != null) {
                  <ng-container
                    [ngTemplateOutlet]="heading"
                    [ngTemplateOutletContext]="{ $implicit: usageTitle(), cls: cardTitleClass }"
                  />
                }
                <ul class="block-billing-overview__meters">
                  @for (entry of meters(); track entry.key) {
                    <li class="block-billing-overview__meter">
                      <div class="block-billing-overview__meter-head">
                        <span class="block-billing-overview__meter-label text-strong-body-medium">{{
                          entry.meter.label
                        }}</span>
                        <span
                          class="block-billing-overview__meter-value text-default-body-medium"
                          >{{ entry.meter.valueLabel }}</span
                        >
                      </div>
                      @if (entry.percent != null) {
                        <div
                          uioMeter
                          [value]="entry.percent"
                          [variant]="entry.tone"
                          [size]="'sm'"
                          [aria-label]="entry.meter.label"
                        ></div>
                      }
                      @if (entry.meter.description != null) {
                        <p
                          class="block-billing-overview__meter-description text-default-body-small"
                        >
                          {{ entry.meter.description }}
                        </p>
                      }
                    </li>
                  }
                </ul>
              </div>
            }
          </div>
          @if (hasAside()) {
            <div class="block-billing-overview__column">
              @if (hasPayment()) {
                <div
                  uioCard
                  [padding]="'none'"
                  class="block-billing-overview__card block-billing-overview__payment"
                >
                  @if (paymentTitle() != null) {
                    <ng-container
                      [ngTemplateOutlet]="heading"
                      [ngTemplateOutletContext]="{ $implicit: paymentTitle(), cls: cardTitleClass }"
                    />
                  }
                  @if (paymentMethod(); as method) {
                    <div class="block-billing-overview__method">
                      @if (method.icon != null) {
                        <span class="block-billing-overview__method-icon">
                          <span uioIcon [name]="method.icon" [size]="20"></span>
                        </span>
                      }
                      <div class="block-billing-overview__method-text">
                        <p class="block-billing-overview__method-label text-strong-body-medium">
                          <span>{{ method.label }}</span>
                          @if (method.badge != null) {
                            <span
                              uioTag
                              [variant]="method.badgeTone ?? 'neutral'"
                              [appearance]="'subtle'"
                              [size]="'sm'"
                              >{{ method.badge }}</span
                            >
                          }
                        </p>
                        @if (method.detail != null) {
                          <p class="block-billing-overview__method-detail text-default-body-small">
                            {{ method.detail }}
                          </p>
                        }
                      </div>
                    </div>
                  }
                  @if (paymentActions()) {
                    <div class="block-billing-overview__actions">
                      <ng-content select="[uioBillingOverviewPaymentActions]" />
                    </div>
                  }
                </div>
              }
              @if (upcoming(); as next) {
                <div
                  uioCard
                  [padding]="'none'"
                  class="block-billing-overview__card block-billing-overview__upcoming"
                >
                  <ng-container
                    [ngTemplateOutlet]="heading"
                    [ngTemplateOutletContext]="{ $implicit: next.title, cls: cardTitleClass }"
                  />
                  <dl uioBlockOrderSummary [summary]="summary()!"></dl>
                  @if (next.note != null) {
                    <p class="block-billing-overview__note text-default-body-small">
                      {{ next.note }}
                    </p>
                  }
                </div>
              }
            </div>
          }
        </div>
        @if (invoices()) {
          <div class="block-billing-overview__invoices">
            @if (invoicesTitle() != null) {
              <ng-container
                [ngTemplateOutlet]="heading"
                [ngTemplateOutletContext]="{ $implicit: invoicesTitle(), cls: cardTitleClass }"
              />
            }
            <ng-content select="[uioBillingOverviewInvoices]" />
          </div>
        }
      </div>
    </div>

    <!-- A card's heading: one level under the title, or the title's own without one. -->
    <ng-template #heading let-text let-cls="cls">
      @switch (cardLevel()) {
        @case (1) {
          <h1 [class]="cls">{{ text }}</h1>
        }
        @case (2) {
          <h2 [class]="cls">{{ text }}</h2>
        }
        @case (4) {
          <h4 [class]="cls">{{ text }}</h4>
        }
        @case (5) {
          <h5 [class]="cls">{{ text }}</h5>
        }
        @case (6) {
          <h6 [class]="cls">{{ text }}</h6>
        }
        @default {
          <h3 [class]="cls">{{ text }}</h3>
        }
      }
    </ng-template>
  `,
})
export class UioBillingOverview extends TitledBlockSection {
  /** A word or two above the title, such as "Account". */
  readonly eyebrow = input<string | undefined>(undefined);
  /** The section's title, an `<h2>` unless `headingLevel` says otherwise. Without one there's no heading. */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; each card's heading is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The plan the account is on: its name, and whatever else it has. */
  readonly plan = input.required<BlockBillingPlanData>();
  /** The metered allowances, such as seats or storage. None draws no card. */
  readonly usage = input<readonly BlockUsageMeterData[] | undefined>(undefined);
  /** The usage card's heading. */
  readonly usageTitle = input<string | undefined>(undefined);
  /** The saved way of paying, as a summary. Never a field. */
  readonly paymentMethod = input<BlockPaymentMethodData | undefined>(undefined);
  /** The payment card's heading. */
  readonly paymentTitle = input<string | undefined>(undefined);
  /** The next invoice: its title, rows, total and a line under them. */
  readonly upcoming = input<BlockBillingUpcomingData | undefined>(undefined);
  /** The heading over the invoices slot. Drawn only with the slot. */
  readonly invoicesTitle = input<string | undefined>(undefined);
  /**
   * The columns of cards from 45rem. Defaults to 2, and is always 1 when there
   * is no payment card and no next invoice.
   */
  readonly columns = input<BlockBillingColumns | undefined>(undefined);
  /** The space above and below. Defaults to `none`: the page's shell has its own. */
  override readonly padding = input<BlockPadding>("none");
  /** The widest the inner column gets. Defaults to `full`. */
  override readonly width = input<BlockWidth>("full");

  protected readonly actions = contentChild(UioBillingOverviewActions);
  protected readonly planActions = contentChild(UioBillingOverviewPlanActions);
  protected readonly paymentActions = contentChild(UioBillingOverviewPaymentActions);
  protected readonly invoices = contentChild(UioBillingOverviewInvoices);
  protected readonly notice = contentChild(UioBillingOverviewNotice);

  protected readonly check = glyph("check");
  protected readonly planNameClass = "block-billing-overview__plan-name text-strong-heading-small";
  protected readonly cardTitleClass = "block-billing-overview__card-title text-strong-body-large";

  protected readonly hasPayment = computed(
    () => this.paymentMethod() != null || this.paymentActions() != null,
  );
  protected readonly hasAside = computed(() => this.hasPayment() || this.upcoming() != null);
  protected readonly cardLevel = computed(() =>
    billingCardHeadingLevel(this.headingLevel(), this.title() != null),
  );
  protected readonly meters = computed<MeterEntry[]>(() =>
    (this.usage() ?? []).map((meter) => ({
      key: usageMeterKey(meter),
      meter,
      percent: usageMeterPercent(meter),
      tone: usageMeterTone(meter),
    })),
  );
  protected readonly summary = computed<BlockOrderSummaryData | undefined>(() => {
    const next = this.upcoming();
    return next ? { rows: next.rows, total: next.total } : undefined;
  });

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockBillingOverviewStyles({
      columns: billingColumns(this.columns(), this.hasAside()),
    });
  }
}
