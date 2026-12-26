import {
  Component,
  Directive,
  Injector,
  computed,
  contentChild,
  inject,
  input,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { UioAvatar, UioIcon, UioTag } from "@ui-organized/angular";
import {
  blockProfileHeaderStyles,
  blockToneAttributes,
  profileDetailKey,
  profileStatKey,
  type BlockProfileAvatarSize,
  type BlockProfileHeaderLayout,
  type BlockTone,
} from "@ui-organized/blocks-core";
import {
  UioBlockLink,
  UioBlockLinkButton,
  blockLinkList,
  type BlockLinkEntry,
} from "./block-link";
import type {
  BlockHeadingLevel,
  ProfileHeaderDetail,
  ProfileHeaderProfile,
  ProfileHeaderStat,
} from "./types";

/** ProfileHeader's cover: a picture across the top. Drawn only when `layout` is `cover`. */
@Directive({ selector: "[uioProfileHeaderCover]", standalone: true })
export class UioProfileHeaderCover {}

/** ProfileHeader's actions: "Follow", "Message", "Edit profile". */
@Directive({ selector: "[uioProfileHeaderActions]", standalone: true })
export class UioProfileHeaderActions {}

/** At the foot: the page's Tabs. Their panels are hidden: the page shows the content. */
@Directive({ selector: "[uioProfileHeaderTabs]", standalone: true })
export class UioProfileHeaderTabs {}

/** A detail, with what the template needs worked out once. */
interface DetailEntry {
  key: string;
  detail: ProfileHeaderDetail;
  link: BlockLinkEntry | undefined;
}

/** A stat, with what the template needs worked out once. */
interface StatEntry {
  key: string;
  stat: ProfileHeaderStat;
  link: BlockLinkEntry | undefined;
}

/**
 * The top of a person's or a team's page: who they are, a few facts and
 * figures, what a visitor can do, and the page's tabs.
 *
 * The avatar is decoration beside the name it repeats. A detail with an `href`
 * is a link, and a stat with one makes its figure a link named by the figure
 * and its label. The stats are a named group (`statsLabel`). The host is a
 * `<header>` in the usual case, and is not a landmark that needs a name: a
 * caller's `aria-label` passes through.
 *
 * Links render as links: give the block an `ng-template[uioBlockLink]` to
 * render them as router links.
 *
 * ```html
 * <header
 *   uioProfileHeader
 *   [profile]="{ name: 'Vinny Rossi', handle: '@vinny', bio: 'Designs the tokens.' }"
 *   [stats]="[{ label: 'Followers', value: '1,284', href: '/vinny/followers' }]"
 * >
 *   <button uioButton uioProfileHeaderActions>Follow</button>
 * </header>
 * ```
 */
@Component({
  selector: "[uioProfileHeader]",
  standalone: true,
  imports: [NgTemplateOutlet, UioAvatar, UioBlockLinkButton, UioIcon, UioTag],
  template: `
    @if (layout() === "cover" && cover()) {
      <div class="block-profile-header__cover"><ng-content select="[uioProfileHeaderCover]" /></div>
    }
    <div class="block-profile-header__inner">
      <div class="block-profile-header__main">
        <div
          uioAvatar
          class="block-profile-header__avatar"
          aria-hidden="true"
          [alt]="''"
          [size]="avatarSize()"
          [name]="profile().name"
          [src]="profile().avatar"
        ></div>
        <div class="block-profile-header__identity">
          <div class="block-profile-header__title">
            @switch (headingLevel()) {
              @case (2) {
                <h2 [class]="nameClass">{{ profile().name }}</h2>
              }
              @case (3) {
                <h3 [class]="nameClass">{{ profile().name }}</h3>
              }
              @case (4) {
                <h4 [class]="nameClass">{{ profile().name }}</h4>
              }
              @case (5) {
                <h5 [class]="nameClass">{{ profile().name }}</h5>
              }
              @case (6) {
                <h6 [class]="nameClass">{{ profile().name }}</h6>
              }
              @default {
                <h1 [class]="nameClass">{{ profile().name }}</h1>
              }
            }
            @if (profile().badge != null) {
              <span
                uioTag
                [variant]="profile().badgeTone ?? 'neutral'"
                [appearance]="'subtle'"
                [size]="'sm'"
                >{{ profile().badge }}</span
              >
            }
          </div>
          @if (profile().handle != null) {
            <p class="block-profile-header__handle text-default-body-medium">
              {{ profile().handle }}
            </p>
          }
          @if (profile().description != null) {
            <p class="block-profile-header__description text-default-body-medium">
              {{ profile().description }}
            </p>
          }
        </div>
        @if (actions()) {
          <div class="block-profile-header__actions">
            <ng-content select="[uioProfileHeaderActions]" />
          </div>
        }
      </div>
      @if (profile().bio != null) {
        <p class="block-profile-header__bio text-default-body-large">{{ profile().bio }}</p>
      }
      @if (details().length > 0) {
        <ul class="block-profile-header__details text-default-body-medium">
          @for (entry of details(); track entry.key) {
            <li class="block-profile-header__detail">
              @if (entry.detail.icon != null) {
                <span class="block-profile-header__detail-icon">
                  <span uioIcon [name]="entry.detail.icon" [size]="16"></span>
                </span>
              }
              @if (entry.link; as link) {
                <ng-container
                  [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                  [ngTemplateOutletContext]="{ $implicit: link.link }"
                  [ngTemplateOutletInjector]="link.injector"
                />
              } @else {
                <span class="block-profile-header__detail-label">{{ entry.detail.label }}</span>
              }
            </li>
          }
        </ul>
      }
      @if (statEntries().length > 0) {
        <div class="block-profile-header__stats" role="group" [attr.aria-label]="statsLabel()">
          <dl class="block-profile-header__stat-list">
            @for (entry of statEntries(); track entry.key) {
              <div class="block-profile-header__stat">
                <dt class="block-profile-header__stat-label text-default-body-small">
                  {{ entry.stat.label }}
                </dt>
                <dd class="block-profile-header__stat-value text-strong-body-large">
                  @if (entry.link; as link) {
                    <ng-container
                      [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                      [ngTemplateOutletContext]="{ $implicit: link.link }"
                      [ngTemplateOutletInjector]="link.injector"
                    />
                  } @else {
                    {{ entry.stat.value }}
                  }
                </dd>
              </div>
            }
          </dl>
        </div>
      }
    </div>
    @if (tabs()) {
      <div class="block-profile-header__tabs"><ng-content select="[uioProfileHeaderTabs]" /></div>
    }

    <ng-template #defaultLink let-link>
      @if (link.href !== undefined) {
        <a uioBlockLinkButton [href]="link.href"></a>
      } @else {
        <button uioBlockLinkButton></button>
      }
    </ng-template>
  `,
  host: {
    // `align` is an input; left as an attribute it right-aligns a div's text (#293).
    "[attr.align]": "null",
    "[class]": "hostClass()",
    "[attr.data-tone]": "dataTone()",
  },
})
export class UioProfileHeader {
  /** Who the page is about: a name, and whatever else they have. */
  readonly profile = input.required<ProfileHeaderProfile>();
  /** `plain` is the avatar beside the name; `cover` sets it over a picture. Defaults to `plain`. */
  readonly layout = input<BlockProfileHeaderLayout>("plain");
  /** The name's heading level. Defaults to 1: this block is usually the page's heading. */
  readonly headingLevel = input<BlockHeadingLevel>(1);
  /** The avatar's size. Defaults to `xl`. */
  readonly avatarSize = input<BlockProfileAvatarSize>("xl");
  /** Figures under the bio, such as followers and posts. None draws nothing. */
  readonly stats = input<readonly ProfileHeaderStat[] | undefined>(undefined);
  /** The stats group's accessible name. Defaults to "Stats". */
  readonly statsLabel = input("Stats");
  /** Whether the header starts at the edge or centres. Defaults to `start`. */
  readonly align = input<"start" | "center">("start");
  /**
   * The surface: `default` or `none` for the page's own, with no inset, or
   * `subtle` or `inverse` for one of the header's own. Defaults to `default`.
   */
  readonly tone = input<BlockTone>("default");

  protected readonly cover = contentChild(UioProfileHeaderCover);
  protected readonly actions = contentChild(UioProfileHeaderActions);
  protected readonly tabs = contentChild(UioProfileHeaderTabs);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  private readonly injector = inject(Injector);

  protected readonly nameClass = "block-profile-header__name text-strong-heading-large";

  /** Each detail, its link kept by the detail's key. */
  protected readonly details = blockLinkList<DetailEntry[]>(this.injector, (entry) =>
    (this.profile().details ?? []).map((detail, index) => {
      const key = profileDetailKey(detail, index);
      return {
        key,
        detail,
        link:
          detail.href != null
            ? entry(
                key,
                { label: detail.label, href: detail.href, onClick: detail.onClick },
                { className: "block-profile-header__link" },
              )
            : undefined,
      };
    }),
  );

  /** Each stat, its link kept by the stat's key. */
  protected readonly statEntries = blockLinkList<StatEntry[]>(this.injector, (entry) =>
    (this.stats() ?? []).map((stat) => ({
      key: profileStatKey(stat),
      stat,
      link:
        stat.href != null
          ? entry(
              profileStatKey(stat),
              { label: stat.value, href: stat.href, onClick: stat.onClick },
              {
                className: "block-profile-header__link",
                ariaLabel: `${stat.value} ${stat.label}`,
              },
            )
          : undefined,
    })),
  );

  protected readonly hostClass = computed(() =>
    blockProfileHeaderStyles({
      layout: this.layout(),
      align: this.align(),
      tone: this.tone(),
      avatarSize: this.avatarSize(),
    }),
  );
  /** `"inverse"` or `undefined`, which leaves the attribute off. */
  protected readonly dataTone = computed(() => blockToneAttributes(this.tone())["data-tone"]);
}
