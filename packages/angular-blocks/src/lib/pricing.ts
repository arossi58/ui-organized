import {
  Component,
  Directive,
  Injector,
  computed,
  contentChild,
  inject,
  input,
  model,
  output,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioCard,
  UioDivider,
  UioIcon,
  UioSectionHeaderActions,
  UioSegmentedControl,
  UioTag,
  internalGlyph as glyph,
} from "@ui-organized/angular";
import {
  blockGridStyles,
  blockPricingStyles,
  cx,
  pricingColumns,
  resolveTierPrice,
  type BlockAlign,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import { UioBlockLink, UioBlockLinkButton, blockLinkList } from "./block-link";
import { TitledBlockSection } from "./block-section";
import type {
  BlockHeadingLevel,
  PricingPeriod,
  PricingPrice,
  PricingTier,
  PricingTierSelect,
} from "./types";

/** Pricing's actions: buttons or links beside the heading. */
@Directive({ selector: "[uioPricingActions]", standalone: true })
export class UioPricingActions {}

/** Content under Pricing's tiers, such as a note on taxes or a link to compare plans. */
@Directive({ selector: "[uioPricingFooter]", standalone: true })
export class UioPricingFooter {}

/**
 * A heading over a card per plan, with a switch between billing periods when
 * there is more than one.
 *
 * The plans are a list, and each name is a heading one level below the
 * section's. Amounts arrive formatted: the block only picks which one each
 * tier shows for the chosen period. The title names the section, unless
 * `aria-label` or `aria-labelledby` on the host does.
 *
 * `period` is two-way: unbound, the block keeps the visitor's choice itself,
 * starting from `defaultPeriod`; `[(period)]` keeps it in yours. Tier buttons
 * render as links: give the block an `ng-template[uioBlockLink]` to render
 * them as router links.
 *
 * ```html
 * <section uioPricing title="A plan for every shop" [periods]="periods" [tiers]="tiers"
 *   (tierSelect)="track($event)">
 *   <p uioPricingFooter>Prices exclude tax.</p>
 * </section>
 * ```
 */
@Component({
  selector: "[uioPricing]",
  host: {
    // `align` is an input; left as an attribute it right-aligns a div's text (#293).
    "[attr.align]": "null",
  },
  standalone: true,
  imports: [
    BlockHeading,
    NgTemplateOutlet,
    UioBlockLinkButton,
    UioCard,
    UioDivider,
    UioIcon,
    UioSectionHeaderActions,
    UioSegmentedControl,
    UioTag,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-pricing__layout">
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
              <div uioSectionHeaderActions><ng-content select="[uioPricingActions]" /></div>
            }
          </div>
        }
        @if (segments(); as items) {
          <div class="block-pricing__period">
            <div
              uioSegmentedControl
              [aria-label]="periodLabel()"
              [items]="items"
              [value]="currentPeriod()"
              (valueChange)="$event !== undefined && choose($event)"
            ></div>
            @if (currentBadge() != null) {
              <span uioTag variant="brand" appearance="subtle" shape="pill" size="sm">{{
                currentBadge()
              }}</span>
            }
          </div>
        }
        <ul [class]="listClass()">
          @for (entry of entries(); track entry.tier.id) {
            <li [class]="entry.className">
              <div
                uioCard
                [padding]="'none'"
                [variant]="entry.tier.highlighted ? 'elevated' : 'default'"
                class="block-pricing__card"
              >
                <div class="block-pricing__header">
                  <div class="block-pricing__name-row">
                    @switch (tierLevel()) {
                      @case (1) {
                        <h1 class="block-pricing__name text-strong-heading-small">
                          {{ entry.tier.name }}
                        </h1>
                      }
                      @case (2) {
                        <h2 class="block-pricing__name text-strong-heading-small">
                          {{ entry.tier.name }}
                        </h2>
                      }
                      @case (3) {
                        <h3 class="block-pricing__name text-strong-heading-small">
                          {{ entry.tier.name }}
                        </h3>
                      }
                      @case (4) {
                        <h4 class="block-pricing__name text-strong-heading-small">
                          {{ entry.tier.name }}
                        </h4>
                      }
                      @case (5) {
                        <h5 class="block-pricing__name text-strong-heading-small">
                          {{ entry.tier.name }}
                        </h5>
                      }
                      @default {
                        <h6 class="block-pricing__name text-strong-heading-small">
                          {{ entry.tier.name }}
                        </h6>
                      }
                    }
                    @if (entry.tier.badge != null) {
                      <span uioTag variant="brand" appearance="subtle" shape="pill" size="sm">{{
                        entry.tier.badge
                      }}</span>
                    }
                  </div>
                  @if (entry.tier.description != null) {
                    <p class="block-pricing__description text-default-body-medium">
                      {{ entry.tier.description }}
                    </p>
                  }
                </div>
                @if (priceOf(entry.tier); as price) {
                  <div class="block-pricing__price">
                    <p class="block-pricing__amount-row">
                      <span class="block-pricing__amount text-strong-display-medium">{{
                        price.amount
                      }}</span>
                      @if (price.unit != null) {
                        <span class="block-pricing__unit text-default-body-medium">{{
                          price.unit
                        }}</span>
                      }
                    </p>
                    @if (price.note != null) {
                      <p class="block-pricing__note text-default-body-small">{{ price.note }}</p>
                    }
                  </div>
                }
                @if (entry.tier.features?.length) {
                  <div class="block-pricing__features">
                    <div uioDivider></div>
                    <ul class="block-pricing__feature-list">
                      @for (feature of entry.tier.features; track $index) {
                        <li class="block-pricing__feature text-default-body-medium">
                          <span class="block-pricing__check"
                            ><span uioIcon [name]="check" [size]="20"></span
                          ></span>
                          <span>{{ feature }}</span>
                        </li>
                      }
                    </ul>
                  </div>
                }
                <div class="block-pricing__action">
                  <ng-container
                    [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                    [ngTemplateOutletContext]="{ $implicit: entry.action.link }"
                    [ngTemplateOutletInjector]="entry.action.injector"
                  />
                </div>
              </div>
            </li>
          }
        </ul>
        @if (footer()) {
          <div class="block-pricing__footer"><ng-content select="[uioPricingFooter]" /></div>
        }
      </div>
    </div>

    <ng-template #defaultLink let-link>
      @if (link.href !== undefined) {
        <a uioBlockLinkButton [href]="link.href"></a>
      } @else {
        <button uioBlockLinkButton></button>
      }
    </ng-template>
  `,
})
export class UioPricing extends TitledBlockSection {
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise.
   * Without one there's no heading, and the tiers' names take its level.
   */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; each tier's name is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The plans, in reading order: one column each, up to four. */
  readonly tiers = input<readonly PricingTier[]>([]);
  /**
   * The billing periods. With two or more, a switch above the tiers chooses
   * between them and each tier shows that period's price.
   */
  readonly periods = input<readonly PricingPeriod[] | undefined>(undefined);
  /**
   * The chosen period's id. Two-way: unbound, the block keeps the visitor's
   * choice itself; `[(period)]` keeps it in yours. Each switch emits
   * `periodChange` with the new id.
   */
  readonly period = model<string | undefined>(undefined);
  /** The period chosen at first while `period` is unset. Defaults to the first. */
  readonly defaultPeriod = input<string | undefined>(undefined);
  /** The period switch's accessible name. Defaults to "Billing period". */
  readonly periodLabel = input("Billing period");
  /** Whether the heading and the switch centre or start at the edge. Defaults to `center`. */
  readonly align = input<BlockAlign>("center");
  /**
   * Emitted when a tier's button is pressed, with the tier's id and the period
   * chosen then, after the action's own `onClick` and before any `(click)` the
   * caller's link element has of its own (see the class note in BLOCKS.md on
   * Angular's listener order).
   */
  readonly tierSelect = output<PricingTierSelect>();

  protected readonly actions = contentChild(UioPricingActions);
  protected readonly footer = contentChild(UioPricingFooter);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  private readonly injector = inject(Injector);
  protected readonly check = glyph("check");

  /** One level under the section's title, or the section's own level without one. */
  protected readonly tierLevel = computed(() =>
    this.title() != null ? Math.min(this.headingLevel() + 1, 6) : this.headingLevel(),
  );
  protected readonly currentPeriod = computed(
    () => this.period() ?? this.defaultPeriod() ?? this.periods()?.[0]?.id,
  );
  /** The switch's segments, or null when there's nothing to choose between. */
  protected readonly segments = computed(() => {
    const periods = this.periods();
    return periods && periods.length > 1
      ? periods.map((period) => ({ value: period.id, label: period.label }))
      : null;
  });
  protected readonly currentBadge = computed(
    () => this.periods()?.find((period) => period.id === this.currentPeriod())?.badge,
  );
  protected readonly listClass = computed(() =>
    cx(
      blockGridStyles({ columns: pricingColumns(this.tiers().length), gap: "md" }),
      "block-pricing__tiers",
    ),
  );

  /**
   * Each tier with its class and its button. The button's `onClick` runs the
   * action's own and then reports the tier, reading the period when it's
   * pressed, so the buttons are built once per tier list and not per period.
   * Each button is kept by its tier's id, as the list is tracked.
   */
  protected readonly entries = blockLinkList(this.injector, (entry) =>
    this.tiers().map((tier) => {
      const { intent, ...link } = tier.action;
      const action = {
        ...link,
        onClick: (event: MouseEvent) => {
          link.onClick?.(event);
          this.tierSelect.emit({ tierId: tier.id, period: this.currentPeriod() });
        },
      };
      return {
        tier,
        className: cx(
          "block-pricing__tier",
          tier.highlighted && "block-pricing__tier--highlighted",
        ),
        action: entry(tier.id, action, {
          intent: intent ?? (tier.highlighted ? "primary" : "secondary"),
          size: "lg",
        }),
      };
    }),
  );

  protected priceOf(tier: PricingTier): PricingPrice | undefined {
    return resolveTierPrice<PricingPrice>(tier.price, this.currentPeriod());
  }

  /**
   * The switch's change. SegmentedControl reports one change twice (its
   * `value` model and its `valueChange` output share a name), so a period
   * already chosen is not chosen again.
   */
  protected choose(next: string): void {
    if (next === this.currentPeriod()) return;
    this.period.set(next);
  }

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockPricingStyles({ align: this.align() });
  }
}
