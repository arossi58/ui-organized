import {
  Component,
  Directive,
  Injector,
  TemplateRef,
  computed,
  contentChild,
  inject,
  input,
  viewChild,
  viewChildren,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { UioMarquee, type MarqueeItem } from "@ui-organized/angular";
import {
  blockLogoCloudStyles,
  cx,
  logoCloudColumns,
  type BlockAlign,
  type BlockLogoCloudColumns,
  type BlockLogoCloudVariant,
} from "@ui-organized/blocks-core";
import { UioBlockLink, UioBlockLinkButton, blockLinkList } from "./block-link";
import { BlockItemView, itemViews } from "./block-item-view";
import { TitledBlockSection } from "./block-section";
import { asTemplate, asText } from "./block-content";
import type { BlockHeadingLevel, LogoCloudItem, LogoCloudItemContext } from "./types";

/**
 * The logo itself, drawn from the item: an `ng-template` given the logo as
 * `let-item` and its place as `let-index="index"`. It runs for every logo, in
 * the logo's named picture, and in a marquee for every copy the marquee draws.
 * Give an image an empty `alt`: the logo's `name` names it. Without one, each
 * logo's own `logo` is drawn, as React draws it: a string as a wordmark, and a
 * `TemplateRef` as a picture.
 *
 * ```html
 * <ng-template uioLogoCloudItemLogo let-item>
 *   <img [src]="item.logo" alt="" />
 * </ng-template>
 * ```
 */
@Directive({ selector: "ng-template[uioLogoCloudItemLogo]", standalone: true })
export class UioLogoCloudItemLogo {
  readonly template = inject<TemplateRef<LogoCloudItemContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: UioLogoCloudItemLogo,
    context: unknown,
  ): context is LogoCloudItemContext {
    return true;
  }
}

/**
 * A logo's picture as the marquee and the grid draw it: the item with its
 * place, built once per item so the templates rendering it keep their views.
 */
interface MarkContext {
  $implicit: LogoCloudItem;
  index: number;
}

/**
 * Marquee's speed when the block is given none: the Marquee's own default. The
 * Angular Marquee's `speed` takes no "unset", so the block passes the number
 * React's Marquee falls back to.
 */
const MARQUEE_SPEED = 50;

/**
 * The names a product is known by, as a row of logos under or beside a line
 * that says who they are.
 *
 * Each logo is a picture named by its `name`, so a screen reader hears the
 * names, not the file names. In a grid they are a list, and a logo with an
 * `href` is a link: give the block an `ng-template[uioBlockLink]` to render
 * those as router links. The title names the section, unless `aria-label` or
 * `aria-labelledby` on the host does.
 *
 * ```html
 * <section uioLogoCloud title="Trusted by 4,000 teams" [logos]="logos">
 *   <ng-template uioLogoCloudItemLogo let-item><img [src]="item.logo" alt="" /></ng-template>
 * </section>
 * ```
 */
@Component({
  selector: "[uioLogoCloud]",
  host: {
    // `align` is an input; left as an attribute it right-aligns a div's text (#293).
    "[attr.align]": "null",
  },
  standalone: true,
  imports: [BlockItemView, NgTemplateOutlet, UioBlockLinkButton, UioMarquee],
  template: `
    <div [class]="innerClass()">
      <div class="block-logo-cloud__layout">
        @if (title() != null) {
          @switch (headingLevel()) {
            @case (1) {
              <h1 [id]="titleId" class="block-logo-cloud__title text-emphasis-body-large">
                {{ title() }}
              </h1>
            }
            @case (3) {
              <h3 [id]="titleId" class="block-logo-cloud__title text-emphasis-body-large">
                {{ title() }}
              </h3>
            }
            @case (4) {
              <h4 [id]="titleId" class="block-logo-cloud__title text-emphasis-body-large">
                {{ title() }}
              </h4>
            }
            @case (5) {
              <h5 [id]="titleId" class="block-logo-cloud__title text-emphasis-body-large">
                {{ title() }}
              </h5>
            }
            @case (6) {
              <h6 [id]="titleId" class="block-logo-cloud__title text-emphasis-body-large">
                {{ title() }}
              </h6>
            }
            @default {
              <h2 [id]="titleId" class="block-logo-cloud__title text-emphasis-body-large">
                {{ title() }}
              </h2>
            }
          }
        }
        @if (variant() === "marquee") {
          <!-- One template a logo, which the Marquee renders in every copy it draws. -->
          @for (entry of entries(); track entry.key) {
            <ng-template [uioBlockItemView]="entry.key">
              <ng-container [ngTemplateOutlet]="mark" [ngTemplateOutletContext]="entry.mark" />
            </ng-template>
          }
          <!-- The logos sit four space-06 steps apart, about as far as a grid's are at its widest. -->
          <div
            uioMarquee
            class="block-logo-cloud__marquee"
            [items]="marqueeItems()"
            [speed]="speed() ?? defaultSpeed"
            spacing="calc(var(--spacing-space-06) * 4)"
            [pauseOnInteraction]="true"
          ></div>
        } @else {
          <ul [class]="listClass()">
            @for (entry of entries(); track entry.key) {
              <li class="block-logo-cloud__item">
                @if (entry.link; as link) {
                  <ng-container
                    [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                    [ngTemplateOutletContext]="{ $implicit: link.link }"
                    [ngTemplateOutletInjector]="link.injector"
                  />
                } @else {
                  <ng-container [ngTemplateOutlet]="mark" [ngTemplateOutletContext]="entry.mark" />
                }
              </li>
            }
          </ul>
        }
      </div>
    </div>

    <ng-template #mark let-item let-index="index">
      <span class="block-logo-cloud__logo" role="img" [attr.aria-label]="item.name">
        @if (itemLogo(); as logo) {
          <ng-container
            [ngTemplateOutlet]="logo.template"
            [ngTemplateOutletContext]="{ $implicit: item, index: index }"
          />
        } @else if (asTemplate(item.logo); as template) {
          <ng-container [ngTemplateOutlet]="template" />
        } @else {
          {{ asText(item.logo) }}
        }
      </span>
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
export class UioLogoCloud extends TitledBlockSection {
  /**
   * A line saying who the logos are, such as "Trusted by 4,000 teams", as a
   * heading at `headingLevel`. It also names the section, unless `aria-label`
   * or `aria-labelledby` does.
   */
  readonly title = input<string | undefined>(undefined);
  /** The title's heading level. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The logos, in the order to show them. */
  readonly logos = input<readonly LogoCloudItem[]>([]);
  /**
   * `grid` sets the logos in equal cells that wrap; `marquee` scrolls them in
   * one row, and pauses while hovered or focused. In a marquee the logos are
   * never links: a moving target is hard to hit, and the copies the marquee
   * draws to fill the row cannot hold focus. Defaults to `grid`.
   */
  readonly variant = input<BlockLogoCloudVariant>("grid");
  /**
   * `center` centres the title over the logos. `start` starts it at the edge
   * and, once the section is 45rem wide, puts it beside them. Defaults to
   * `center`.
   */
  readonly align = input<BlockAlign>("center");
  /**
   * The grid's columns at its widest: two across at first, three from sm, and
   * these from md. Defaults to one per logo up to six; past six, whichever of
   * six, five or four leaves the fullest last row.
   */
  readonly columns = input<BlockLogoCloudColumns | undefined>(undefined);
  /** A marquee's speed, in pixels a second. Defaults to Marquee's own. */
  readonly speed = input<number | undefined>(undefined);

  protected readonly itemLogo = contentChild(UioLogoCloudItemLogo);
  protected readonly asTemplate = asTemplate;
  protected readonly asText = asText;
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);
  private readonly markTemplate = viewChild.required<TemplateRef<MarkContext>>("mark");
  private readonly views = viewChildren(BlockItemView);

  private readonly injector = inject(Injector);
  protected readonly defaultSpeed = MARQUEE_SPEED;

  protected readonly listClass = computed(() =>
    cx(
      "block-logo-cloud__list",
      `block-logo-cloud__list--cols-${this.columns() ?? logoCloudColumns(this.logos().length)}`,
    ),
  );

  /**
   * Each logo with its key, its picture's context, and in a grid its link,
   * which holds the picture in place of a label, kept by the logo's key.
   */
  protected readonly entries = blockLinkList(this.injector, (entry) =>
    this.logos().map((logo, index) => {
      const mark: MarkContext = { $implicit: logo, index };
      const linked = logo.href != null && this.variant() !== "marquee";
      const key = logo.id ?? logo.name;
      return {
        key,
        mark,
        link: linked
          ? entry(
              key,
              { id: logo.id, label: logo.name, href: logo.href, onClick: logo.onClick },
              { content: () => ({ template: this.markTemplate(), context: mark }) },
            )
          : undefined,
      };
    }),
  );

  protected readonly marqueeItems = computed<MarqueeItem[]>(() => {
    const templates = itemViews(this.views);
    return this.entries().map((entry) => ({
      id: entry.key,
      content: templates.get(entry.key),
    }));
  });

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockLogoCloudStyles({ variant: this.variant(), align: this.align() });
  }
}
