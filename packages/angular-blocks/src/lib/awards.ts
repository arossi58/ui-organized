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
import { UioSectionHeaderActions } from "@ui-organized/angular";
import {
  awardKey,
  awardsColumns,
  blockAwardsStyles,
  cx,
  type BlockAlign,
  type BlockAwardsColumns,
  type BlockAwardsVariant,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import { UioBlockLink, UioBlockLinkButton, blockLinkEntries } from "./block-link";
import { TitledBlockSection } from "./block-section";
import type { AwardItem, AwardItemContext, BlockHeadingLevel } from "./types";

/** Awards' actions: buttons or links beside the heading. */
@Directive({ selector: "[uioAwardsActions]", standalone: true })
export class UioAwardsActions {}

/**
 * An award's badge or its issuer's logo, drawn from the item's `logo`: an
 * `ng-template` given the award as `let-item` and its place as
 * `let-index="index"`. Only awards with `logo` render it. It is decoration,
 * hidden from a screen reader, so give an image an empty `alt`.
 *
 * ```html
 * <ng-template uioAwardsItemLogo let-item>
 *   <img [src]="item.logo" alt="" />
 * </ng-template>
 * ```
 */
@Directive({ selector: "ng-template[uioAwardsItemLogo]", standalone: true })
export class UioAwardsItemLogo {
  readonly template = inject<TemplateRef<AwardItemContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: UioAwardsItemLogo,
    context: unknown,
  ): context is AwardItemContext {
    return true;
  }
}

/**
 * A heading over the prizes and recognition a product has won: badges in a
 * grid, or a row each.
 *
 * The awards are a list. A badge is decoration beside the title and issuer
 * that say what it shows. An award with an `href` is one link, its title,
 * stretched over the whole award, so a click anywhere on it follows the link
 * and a screen reader hears the title as its name: give the block an
 * `ng-template[uioBlockLink]` to render those as router links. The title names
 * the section, unless `aria-label` or `aria-labelledby` on the host does.
 *
 * ```html
 * <section uioAwards title="Award-winning" [items]="awards">
 *   <ng-template uioAwardsItemLogo let-item><img [src]="item.logo" alt="" /></ng-template>
 * </section>
 * ```
 */
@Component({
  selector: "[uioAwards]",
  standalone: true,
  imports: [BlockHeading, NgTemplateOutlet, UioBlockLinkButton, UioSectionHeaderActions],
  template: `
    <div [class]="innerClass()">
      <div class="block-awards__layout">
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
              <div uioSectionHeaderActions><ng-content select="[uioAwardsActions]" /></div>
            }
          </div>
        }
        <ul [class]="listClass()">
          @for (entry of entries(); track entry.key) {
            <li
              [class]="
                entry.link ? 'block-awards__item block-awards__item--linked' : 'block-awards__item'
              "
            >
              @if (entry.item.logo != null && itemLogo(); as logo) {
                <div class="block-awards__logo block-logo-cloud__logo" aria-hidden="true">
                  <ng-container
                    [ngTemplateOutlet]="logo.template"
                    [ngTemplateOutletContext]="entry.logo"
                  />
                </div>
              }
              <div class="block-awards__text">
                <p class="block-awards__title text-strong-body-large">
                  @if (entry.link; as link) {
                    <ng-container
                      [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                      [ngTemplateOutletContext]="{ $implicit: link.link }"
                      [ngTemplateOutletInjector]="link.injector"
                    />
                  } @else {
                    {{ entry.item.title }}
                  }
                </p>
                @if (entry.item.issuer != null) {
                  <p class="block-awards__issuer text-default-body-medium">
                    {{ entry.item.issuer }}
                  </p>
                }
              </div>
              @if (entry.item.year != null) {
                <p class="block-awards__year text-default-body-medium">{{ entry.item.year }}</p>
              }
            </li>
          }
        </ul>
      </div>
    </div>

    <ng-template #defaultLink let-link>
      <a uioBlockLinkButton [href]="link.href"></a>
    </ng-template>
  `,
})
export class UioAwards extends TitledBlockSection {
  /** A word or two above the title naming the section's topic, such as "Recognition". */
  readonly eyebrow = input<string | undefined>(undefined);
  /** The section's title, an `<h2>` unless `headingLevel` says otherwise. Without one there's no heading. */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The awards, in the order to show them. */
  readonly items = input<readonly AwardItem[]>([]);
  /**
   * `grid` sets each award's badge over its title, issuer and year, in cells.
   * `list` gives each a row, with the year at the end. Defaults to `grid`.
   */
  readonly variant = input<BlockAwardsVariant>("grid");
  /**
   * Whether the heading, and a grid's rows, centre or start at the edge. A
   * grid's awards are always centred in their cells. Defaults to `center`.
   */
  readonly align = input<BlockAlign>("center");
  /**
   * `grid` only: the columns at its widest, two across at first, three from
   * sm and these from md. Defaults to one per award up to six; past six,
   * whichever of six, five or four leaves the fullest last row, as a
   * LogoCloud's.
   */
  readonly columns = input<BlockAwardsColumns | undefined>(undefined);

  protected readonly actions = contentChild(UioAwardsActions);
  protected readonly itemLogo = contentChild(UioAwardsItemLogo);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  private readonly injector = inject(Injector);

  protected readonly listClass = computed(() =>
    cx(
      "block-awards__list",
      this.variant() === "grid" &&
        `block-awards__list--cols-${this.columns() ?? awardsColumns(this.items().length)}`,
    ),
  );

  /** Each award with its key, its logo's context, and its link when it has an `href`. */
  protected readonly entries = computed(() =>
    this.items().map((item, index) => ({
      key: awardKey(item),
      item,
      logo: { $implicit: item, index } satisfies AwardItemContext,
      link:
        item.href != null
          ? blockLinkEntries(
              [{ id: item.id, label: item.title, href: item.href, onClick: item.onClick }],
              this.injector,
              { className: "block-awards__link" },
            )[0]
          : undefined,
    })),
  );

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockAwardsStyles({ variant: this.variant(), align: this.align() });
  }
}
