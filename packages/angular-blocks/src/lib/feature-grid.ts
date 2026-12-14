import {
  Component,
  Directive,
  Injector,
  TemplateRef,
  computed,
  contentChild,
  inject,
  input,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { UioCard, UioFeaturedIcon, UioSectionHeaderActions } from "@ui-organized/angular";
import {
  blockFeatureGridStyles,
  blockGridStyles,
  cx,
  featureSpanClass,
  type BlockAlign,
  type BlockFeatureVariant,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import { UioBlockLink, UioBlockLinkButton, blockLinkEntries } from "./block-link";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, FeatureGridItemContext, FeatureItem } from "./types";

/** FeatureGrid's actions: buttons or links beside the heading. */
@Directive({ selector: "[uioFeatureGridActions]", standalone: true })
export class UioFeatureGridActions {}

/** Content under FeatureGrid's grid, usually a SectionFooter with a link to more. */
@Directive({ selector: "[uioFeatureGridFooter]", standalone: true })
export class UioFeatureGridFooter {}

/**
 * An item's media, drawn above its text from the item's `media`: an
 * `ng-template` given the item as `let-item` and its place as
 * `let-index="index"`. Only items with `media` render it.
 *
 * ```html
 * <ng-template uioFeatureGridItemMedia let-item>
 *   <img [src]="item.media" alt="" />
 * </ng-template>
 * ```
 */
@Directive({ selector: "ng-template[uioFeatureGridItemMedia]", standalone: true })
export class UioFeatureGridItemMedia {
  readonly template = inject<TemplateRef<FeatureGridItemContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: UioFeatureGridItemMedia,
    context: unknown,
  ): context is FeatureGridItemContext {
    return true;
  }
}

/**
 * A heading over a grid of features: plain text, cards, or a bento of cards
 * of different sizes.
 *
 * The features are a list, so a screen reader announces how many there are,
 * and each title is a heading one level below the section's. The title names
 * the section, unless `aria-label` or `aria-labelledby` on the host does;
 * without a title there is no heading at all.
 *
 * Item actions render as links: give the grid an `ng-template[uioBlockLink]`
 * to render them as router links.
 *
 * ```html
 * <section uioFeatureGrid title="Everything you need" variant="cards" [items]="features">
 *   <div uioFeatureGridFooter><a uioButton href="/features">See every feature</a></div>
 * </section>
 * ```
 */
@Component({
  selector: "[uioFeatureGrid]",
  standalone: true,
  imports: [
    BlockHeading,
    NgTemplateOutlet,
    UioBlockLinkButton,
    UioCard,
    UioFeaturedIcon,
    UioSectionHeaderActions,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-feature-grid__layout">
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
              <div uioSectionHeaderActions><ng-content select="[uioFeatureGridActions]" /></div>
            }
          </div>
        }
        <ul [class]="listClass()">
          @for (entry of entries(); track entry.key) {
            <li [class]="entry.className">
              @if (carded()) {
                <div uioCard [padding]="'none'" class="block-feature__card">
                  <ng-container
                    [ngTemplateOutlet]="feature"
                    [ngTemplateOutletContext]="{ $implicit: entry }"
                  />
                </div>
              } @else {
                <ng-container
                  [ngTemplateOutlet]="feature"
                  [ngTemplateOutletContext]="{ $implicit: entry }"
                />
              }
            </li>
          }
        </ul>
        @if (footer()) {
          <div class="block-feature-grid__footer">
            <ng-content select="[uioFeatureGridFooter]" />
          </div>
        }
      </div>
    </div>

    <ng-template #feature let-entry>
      @if (entry.item.media != null && itemMedia(); as media) {
        <div class="block-feature__media">
          <ng-container
            [ngTemplateOutlet]="media.template"
            [ngTemplateOutletContext]="{ $implicit: entry.item, index: entry.index }"
          />
        </div>
      }
      <div class="block-feature__body">
        @if (entry.item.icon != null) {
          <div class="block-feature__icon">
            <span uioFeaturedIcon [icon]="entry.item.icon" [size]="'lg'"></span>
          </div>
        }
        @switch (itemLevel()) {
          @case (1) {
            <h1 class="block-feature__title text-strong-heading-small">{{ entry.item.title }}</h1>
          }
          @case (2) {
            <h2 class="block-feature__title text-strong-heading-small">{{ entry.item.title }}</h2>
          }
          @case (3) {
            <h3 class="block-feature__title text-strong-heading-small">{{ entry.item.title }}</h3>
          }
          @case (4) {
            <h4 class="block-feature__title text-strong-heading-small">{{ entry.item.title }}</h4>
          }
          @case (5) {
            <h5 class="block-feature__title text-strong-heading-small">{{ entry.item.title }}</h5>
          }
          @default {
            <h6 class="block-feature__title text-strong-heading-small">{{ entry.item.title }}</h6>
          }
        }
        @if (entry.item.description != null) {
          <p class="block-feature__description text-default-body-medium">
            {{ entry.item.description }}
          </p>
        }
        @if (entry.action; as action) {
          <div class="block-feature__action">
            <ng-container
              [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
              [ngTemplateOutletContext]="{ $implicit: action.link }"
              [ngTemplateOutletInjector]="action.injector"
            />
          </div>
        }
      </div>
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
export class UioFeatureGrid extends TitledBlockSection {
  /** A word or two above the title naming the section's topic, such as "Features". */
  readonly eyebrow = input<string | undefined>(undefined);
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise.
   * Without one there's no heading, and the items' titles take its level.
   */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; each item's title is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The features, in reading order. */
  readonly items = input<readonly FeatureItem[]>([]);
  /** The columns at the grid's widest; it steps down as the section narrows. Defaults to 3. */
  readonly columns = input<2 | 3 | 4>(3);
  /**
   * `plain` sets each feature on the section, `cards` puts each in a Card,
   * and `bento` puts them in Cards that can span columns and rows. Defaults to
   * `plain`.
   */
  readonly variant = input<BlockFeatureVariant>("plain");
  /** Whether the heading and the features centre or start at the edge. Defaults to `start`. */
  readonly align = input<BlockAlign>("start");

  protected readonly actions = contentChild(UioFeatureGridActions);
  protected readonly footer = contentChild(UioFeatureGridFooter);
  protected readonly itemMedia = contentChild(UioFeatureGridItemMedia);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  private readonly injector = inject(Injector);

  protected readonly carded = computed(() => this.variant() !== "plain");
  /** One level under the section's title, or the section's own level without one. */
  protected readonly itemLevel = computed(() =>
    this.title() != null ? Math.min(this.headingLevel() + 1, 6) : this.headingLevel(),
  );
  protected readonly listClass = computed(() =>
    cx(
      blockGridStyles({ columns: this.columns(), gap: this.carded() ? "md" : "lg" }),
      "block-feature-grid__list",
    ),
  );
  /** Each item with its class, and its action with the injector its link reads. */
  protected readonly entries = computed(() => {
    const bento = this.variant() === "bento";
    const columns = this.columns();
    return this.items().map((item, index) => ({
      item,
      index,
      key: item.id ?? index,
      className: cx("block-feature", bento && featureSpanClass(item.span, columns)),
      action: item.action
        ? blockLinkEntries([item.action], this.injector, { intent: "link" })[0]
        : undefined,
    }));
  });

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockFeatureGridStyles({ variant: this.variant(), align: this.align() });
  }
}
