import {
  Component,
  Directive,
  InjectionToken,
  Injector,
  TemplateRef,
  computed,
  contentChild,
  inject,
  input,
  output,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioAvatarLabel,
  UioDescriptionList,
  UioDescriptionListItem,
  UioIcon,
  UioTag,
  internalGlyph as glyph,
} from "@ui-organized/angular";
import {
  DETAIL_HEADER_COVER_THEME,
  blockDetailHeaderStyles,
  detailHeaderCrumbKey,
  detailHeaderCrumbKind,
  detailHeaderIsCover,
  type BlockAlign,
  type BlockDetailHeaderLayout,
  type BlockDetailHeaderMediaPosition,
  type DetailHeaderCrumbKind,
} from "@ui-organized/blocks-core";
import { BlockCountdown, blockCountdownClock } from "./block-countdown";
import { BlockHeading } from "./block-heading";
import { keyedInjectors } from "./block-injectors";
import {
  UioBlockLink,
  UioBlockLinkButton,
  blockLinkList,
  type BlockLinkEntry,
} from "./block-link";
import { TitledBlockSection } from "./block-section";
import type {
  BlockHeadingLevel,
  DetailHeaderBreadcrumb,
  DetailHeaderByline,
  DetailHeaderCountdown,
  DetailHeaderCrumbContext,
  DetailHeaderMetaItem,
} from "./types";

/** DetailHeader's actions: buttons under the text, such as Register and Share. */
@Directive({ selector: "[uioDetailHeaderActions]", standalone: true })
export class UioDetailHeaderActions {}

/**
 * DetailHeader's cover image or video: an `<img>` with its `width` and
 * `height`, or a `<video>`. In `cover` it is cropped to fill the panel.
 */
@Directive({ selector: "[uioDetailHeaderMedia]", standalone: true })
export class UioDetailHeaderMedia {}

/**
 * Renders DetailHeader's crumbs your way, such as router links: an
 * `ng-template` given each crumb as `let-crumb`, with `uioDetailHeaderCrumbLink`
 * on the element it renders. It replaces the trail's `<a href>` for every
 * crumb but the last, which is the current page and never a link. The facts'
 * links are Buttons, which `ng-template[uioBlockLink]` renders, as in every
 * block.
 *
 * ```html
 * <section uioDetailHeader title="Systems day" [breadcrumbs]="trail">
 *   <ng-template uioDetailHeaderCrumb let-crumb>
 *     <a uioDetailHeaderCrumbLink [routerLink]="crumb.href"></a>
 *   </ng-template>
 * </section>
 * ```
 */
@Directive({ selector: "ng-template[uioDetailHeaderCrumb]", standalone: true })
export class UioDetailHeaderCrumb {
  readonly template = inject<TemplateRef<DetailHeaderCrumbContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: UioDetailHeaderCrumb,
    context: unknown,
  ): context is DetailHeaderCrumbContext {
    return true;
  }
}

/** Provided per crumb, for the `uioDetailHeaderCrumbLink` a caller renders it with. */
/** The crumb as it is now: the injector is kept while its key is, and the crumb changes under it. */
const DETAIL_HEADER_CRUMB = new InjectionToken<() => DetailHeaderBreadcrumb>(
  "ui-organized detail header crumb",
);

function injectCrumb(): () => DetailHeaderBreadcrumb {
  const crumb = inject(DETAIL_HEADER_CRUMB, { optional: true });
  if (!crumb) {
    throw new Error(
      "uioDetailHeaderCrumbLink renders a DetailHeader crumb: put it inside an ng-template[uioDetailHeaderCrumb] in a DetailHeader.",
    );
  }
  return crumb;
}

/**
 * A crumb's link, as DetailHeader's trail draws one: the library Breadcrumb's
 * link class, and the crumb's label unless you give it your own. A crumb's
 * `onClick` runs before the element's own click handlers.
 *
 * ```html
 * <a uioDetailHeaderCrumbLink [routerLink]="crumb.href"></a>
 * ```
 */
@Component({
  selector: "a[uioDetailHeaderCrumbLink]",
  standalone: true,
  template: `<ng-content>{{ crumb().label }}</ng-content>`,
  host: {
    class: "breadcrumb__link",
    "(click)": "onClick($event)",
  },
})
export class UioDetailHeaderCrumbLink {
  protected readonly crumb = injectCrumb();

  protected onClick(event: MouseEvent): void {
    this.crumb().onClick?.(event);
  }
}

/** A crumb, with how it is drawn worked out once. */
interface CrumbEntry {
  key: string;
  crumb: DetailHeaderBreadcrumb;
  kind: DetailHeaderCrumbKind;
  context: DetailHeaderCrumbContext;
  /** The injector a caller's `uioDetailHeaderCrumbLink` reads the crumb from. */
  injector: Injector;
}

/** A fact, with its link when it has an `href`. */
interface MetaEntry {
  item: DetailHeaderMetaItem;
  link: BlockLinkEntry | undefined;
}

/**
 * The top of one entry's page, such as a post, an event or a case study: a
 * trail back to its collection, its tags, its title, who wrote it and when, a
 * row of facts, a countdown, actions and a cover.
 *
 * The text comes first in the document in every layout, so the title is the
 * first thing a screen reader meets. In `cover` the text is laid over the
 * media on a scrim, in the dark mode's colours whatever the page's mode. The
 * title names the section, unless `aria-label` or `aria-labelledby` on the
 * host does.
 *
 * The trail is the library Breadcrumb's markup, written out so a crumb can be
 * a router link: give the block an `ng-template[uioDetailHeaderCrumb]` for the
 * crumbs, and an `ng-template[uioBlockLink]` for the facts' links.
 *
 * ```html
 * <section uioDetailHeader title="Laying out against the container" [breadcrumbs]="trail">
 *   <img uioDetailHeaderMedia src="/cover.jpg" alt="" width="1600" height="900" />
 * </section>
 * ```
 */
@Component({
  selector: "[uioDetailHeader]",
  host: {
    // `align` is an input; left as an attribute it right-aligns a div's text (#293).
    "[attr.align]": "null",
  },
  standalone: true,
  imports: [
    BlockCountdown,
    BlockHeading,
    NgTemplateOutlet,
    UioAvatarLabel,
    UioBlockLinkButton,
    UioDescriptionList,
    UioDescriptionListItem,
    UioIcon,
    UioTag,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-detail-header__layout">
        <div class="block-detail-header__body" [attr.data-theme]="theme()">
          @if (crumbs().length > 0) {
            <!-- The library Breadcrumb's markup, written out: a crumb can be a router link. -->
            <nav
              class="breadcrumb text-default-body-medium block-detail-header__breadcrumbs"
              [attr.aria-label]="breadcrumbLabel()"
            >
              <ol class="breadcrumb__list">
                @for (entry of crumbs(); track entry.key) {
                  <li class="breadcrumb__item">
                    @if (entry.kind === "link") {
                      <ng-container
                        [ngTemplateOutlet]="crumbTemplate() ?? defaultCrumb"
                        [ngTemplateOutletContext]="entry.context"
                        [ngTemplateOutletInjector]="entry.injector"
                      />
                    } @else {
                      <span
                        class="breadcrumb__current"
                        [attr.aria-current]="entry.kind === 'current' ? 'page' : null"
                        >{{ entry.crumb.label }}</span
                      >
                    }
                    @if (entry.kind !== "current") {
                      <span class="breadcrumb__separator" aria-hidden="true">
                        <span uioIcon [name]="chevron" [size]="16"></span>
                      </span>
                    }
                  </li>
                }
              </ol>
            </nav>
          }
          <div class="block-detail-header__heading">
            @if (tags()?.length) {
              <ul class="block-detail-header__tags">
                @for (tag of tags(); track $index) {
                  <li>
                    <span uioTag [variant]="'brand'" [appearance]="'subtle'">{{ tag }}</span>
                  </li>
                }
              </ul>
            }
            <div
              uioBlockHeading
              [size]="'lg'"
              [align]="align()"
              [title]="title()"
              [description]="description()"
              [headingLevel]="headingLevel()"
              [titleId]="titleId"
            ></div>
          </div>
          @if (byline(); as by) {
            <div class="block-detail-header__byline">
              <div
                uioAvatarLabel
                [name]="by.author.name"
                [description]="by.author.description"
                [src]="by.author.avatar"
                [size]="'md'"
              ></div>
              @if (by.date != null || by.detail != null) {
                <p class="block-detail-header__published text-default-body-medium">
                  @if (by.date != null) {
                    <time class="block-detail-header__date" [attr.datetime]="by.dateTime ?? null">{{
                      by.date
                    }}</time>
                  }
                  @if (by.detail != null) {
                    <span class="block-detail-header__detail">{{ by.detail }}</span>
                  }
                </p>
              }
            </div>
          }
          @if (facts().length > 0) {
            <dl uioDescriptionList [layout]="'stacked'" class="block-detail-header__meta">
              @for (fact of facts(); track $index) {
                <div uioDescriptionListItem [term]="fact.item.label">
                  @if (fact.link; as link) {
                    <ng-container
                      [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                      [ngTemplateOutletContext]="{ $implicit: link.link }"
                      [ngTemplateOutletInjector]="link.injector"
                    />
                  } @else {
                    {{ fact.item.value }}
                  }
                </div>
              }
            </dl>
          }
          @if (countdown() != null && !clock.ended()) {
            <div
              uioBlockCountdown
              class="block-detail-header__countdown"
              [placeholderClass]="'block-detail-header__placeholder'"
              [clock]="clock"
              [size]="'lg'"
              [variant]="'boxed'"
            ></div>
          }
          @if (actions()) {
            <div class="block-detail-header__actions">
              <ng-content select="[uioDetailHeaderActions]" />
            </div>
          }
        </div>
        @if (media()) {
          <div class="block-detail-header__media">
            <ng-content select="[uioDetailHeaderMedia]" />
          </div>
        }
      </div>
    </div>

    <ng-template #defaultCrumb let-crumb>
      <a class="breadcrumb__link" [attr.href]="crumb.href" (click)="crumb.onClick?.($event)">{{
        crumb.label
      }}</a>
    </ng-template>

    <ng-template #defaultLink let-link>
      <a uioBlockLinkButton [href]="link.href"></a>
    </ng-template>
  `,
})
export class UioDetailHeader extends TitledBlockSection {
  /**
   * `stacked` puts the media under the text. `split` puts it beside the text
   * once the section is 45rem wide. `cover` lays the text over the media, on a
   * scrim, in light text whatever the page's mode and the section's `tone`.
   * Defaults to `stacked`.
   */
  readonly layout = input<BlockDetailHeaderLayout>("stacked");
  /** Whether the text starts at the edge or centres. Defaults to `start`. */
  readonly align = input<BlockAlign>("start");
  /**
   * The trail back to the entry's collection, from the root to this page. The
   * last is the current page and is never a link. The others link through the
   * block's `ng-template[uioDetailHeaderCrumb]`, or a plain `<a href>`.
   */
  readonly breadcrumbs = input<readonly DetailHeaderBreadcrumb[] | undefined>(undefined);
  /** The trail's accessible name. Defaults to "Breadcrumb". */
  readonly breadcrumbLabel = input("Breadcrumb");
  /** Short labels above the title, such as the entry's category. Drawn as Tags. */
  readonly tags = input<readonly string[] | undefined>(undefined);
  /** The entry's title. */
  readonly title = input.required<string>();
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level. Defaults to 1: this block is usually the page's heading. */
  readonly headingLevel = input<BlockHeadingLevel>(1);
  /** The author as an AvatarLabel, then the date and a short fact such as the reading time. */
  readonly byline = input<DetailHeaderByline | undefined>(undefined);
  /**
   * A row of facts, each a label over its value: an event's date, place and
   * price, or a case study's client, year and role. A fact with an `href` is
   * a link.
   */
  readonly meta = input<readonly DetailHeaderMetaItem[] | undefined>(undefined);
  /**
   * A countdown to a moment, such as an event's start, through Timer. It
   * starts once the page has loaded, so the server never renders a time the
   * reader's clock then changes; until then its space is held empty. Show days
   * when the end may be more than a day away: without them the hours wrap at 24.
   */
  readonly countdown = input<DetailHeaderCountdown | undefined>(undefined);
  /** `split` only: the side the media sits on. Defaults to `end`. */
  readonly mediaPosition = input<BlockDetailHeaderMediaPosition>("end");

  /** The countdown reached zero, or had already on load. */
  readonly countdownComplete = output<void>();

  protected readonly actions = contentChild(UioDetailHeaderActions);
  protected readonly media = contentChild(UioDetailHeaderMedia);
  private readonly crumbOverride = contentChild(UioDetailHeaderCrumb);
  protected readonly crumbTemplate = computed(() => this.crumbOverride()?.template ?? null);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  private readonly injector = inject(Injector);

  protected readonly chevron = glyph("chevron-right");
  /** Read once the page has loaded, and again when the end changes. */
  protected readonly clock = blockCountdownClock(this.countdown, () =>
    this.countdownComplete.emit(),
  );

  /** `"dark"` on the text of a cover that has media to lie over, else nothing. */
  protected readonly theme = computed(() =>
    detailHeaderIsCover(this.layout(), this.media() != null) ? DETAIL_HEADER_COVER_THEME : null,
  );

  /**
   * Each crumb with its key and its kind: a link, plain text, or the current
   * page. Its injector is kept by that key, so a caller's crumb link stays.
   */
  protected readonly crumbs = keyedInjectors<CrumbEntry[]>(this.injector, (keep) => {
    const crumbs = this.breadcrumbs() ?? [];
    const override = this.crumbTemplate() != null;
    return crumbs.map((crumb, index) => {
      const key = detailHeaderCrumbKey(crumb, index);
      return {
        key,
        crumb,
        kind: detailHeaderCrumbKind(index, crumbs.length, override || Boolean(crumb.href)),
        context: { $implicit: crumb, index },
        injector: keep(key, crumb, (current) => [
          { provide: DETAIL_HEADER_CRUMB, useValue: current },
        ]),
      };
    });
  });

  /** Each fact, with its link when it has somewhere to go, kept by its place, as it is tracked. */
  protected readonly facts = blockLinkList<MetaEntry[]>(this.injector, (entry) =>
    (this.meta() ?? []).map((item, index) => ({
      item,
      link:
        item.href != null
          ? entry(
              index,
              { label: item.value, href: item.href, onClick: item.onClick },
              { intent: "link" },
            )
          : undefined,
    })),
  );

  protected override blockClass(): string {
    return blockDetailHeaderStyles({
      layout: this.layout(),
      align: this.align(),
      mediaPosition: this.mediaPosition(),
      media: this.media() != null,
    });
  }
}
