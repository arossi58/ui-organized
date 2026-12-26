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
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { UioAvatar } from "@ui-organized/angular";
import {
  blockLinkPageStyles,
  blockToneAttributes,
  linkPageItemIntent,
  linkPageItemKey,
  type BlockTone,
} from "@ui-organized/blocks-core";
import {
  UioBlockLink,
  UioBlockLinkButton,
  blockLinkList,
  type BlockLinkEntry,
} from "./block-link";
import type { BlockHeadingLevel, LinkPageItem, LinkPageSocial } from "./types";

/** Under LinkPage's links and socials, such as a line of small print. */
@Directive({ selector: "[uioLinkPageFooter]", standalone: true })
export class UioLinkPageFooter {}

/**
 * A "link in bio" page: an avatar, a name, a line, a stack of full-width
 * links and a row of social icons, in one narrow column.
 *
 * A whole small page rather than a band in one, so it is not a section: put
 * it on the page's `<main>`, and its name is the page's `<h1>`. The links are
 * a list in a navigation landmark; a social link drawn as an icon is named by
 * its label. The avatar is hidden from a screen reader, since the name is
 * beside it. Give the block an `ng-template[uioBlockLink]` to render its links
 * as router links.
 *
 * ```html
 * <main uioLinkPage name="Vinny Rossi" [links]="links" [socials]="socials"></main>
 * ```
 */
@Component({
  selector: "[uioLinkPage]",
  standalone: true,
  imports: [NgTemplateOutlet, UioAvatar, UioBlockLinkButton],
  template: `
    <div class="block-link-page__inner">
      <header class="block-link-page__header">
        <div
          uioAvatar
          class="block-link-page__avatar"
          aria-hidden="true"
          [alt]="''"
          [size]="'xl'"
          [name]="name()"
          [src]="avatar()"
        ></div>
        @switch (headingLevel()) {
          @case (2) {
            <h2 class="block-link-page__name text-strong-heading-medium">{{ name() }}</h2>
          }
          @case (3) {
            <h3 class="block-link-page__name text-strong-heading-medium">{{ name() }}</h3>
          }
          @case (4) {
            <h4 class="block-link-page__name text-strong-heading-medium">{{ name() }}</h4>
          }
          @case (5) {
            <h5 class="block-link-page__name text-strong-heading-medium">{{ name() }}</h5>
          }
          @case (6) {
            <h6 class="block-link-page__name text-strong-heading-medium">{{ name() }}</h6>
          }
          @default {
            <h1 class="block-link-page__name text-strong-heading-medium">{{ name() }}</h1>
          }
        }
        @if (description() != null) {
          <p class="block-link-page__description text-default-body-medium">{{ description() }}</p>
        }
      </header>
      @if (linkEntries().length > 0) {
        <nav class="block-link-page__nav" [attr.aria-label]="linksLabel()">
          <ul class="block-link-page__links">
            @for (entry of linkEntries(); track entry.key) {
              <li class="block-link-page__item">
                <ng-container
                  [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                  [ngTemplateOutletContext]="{ $implicit: entry.link }"
                  [ngTemplateOutletInjector]="entry.injector"
                />
              </li>
            }
          </ul>
        </nav>
      }
      @if (socialEntries().length > 0) {
        <ul class="block-link-page__socials" [attr.aria-label]="socialsLabel()">
          @for (entry of socialEntries(); track entry.key) {
            <li>
              <ng-container
                [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                [ngTemplateOutletContext]="{ $implicit: entry.link }"
                [ngTemplateOutletInjector]="entry.injector"
              />
            </li>
          }
        </ul>
      }
      @if (footer()) {
        <div class="block-link-page__footer text-default-body-small">
          <ng-content select="[uioLinkPageFooter]" />
        </div>
      }
    </div>

    <!-- A stacked link's text: its label over its line of detail. -->
    <ng-template #linkText let-item>
      <span class="block-link-page__text">
        <span class="block-link-page__label">{{ item.label }}</span>
        @if (item.description != null) {
          <span class="block-link-page__detail text-default-body-small">{{
            item.description
          }}</span>
        }
      </span>
    </ng-template>

    <ng-template #defaultLink let-link>
      @if (link.href !== undefined) {
        <a
          uioBlockLinkButton
          [href]="link.href"
          [attr.target]="link.target ?? null"
          [attr.rel]="link.rel ?? null"
        ></a>
      } @else {
        <button uioBlockLinkButton></button>
      }
    </ng-template>
  `,
  host: {
    "[class]": "hostClass()",
    "[attr.data-tone]": "dataTone()",
  },
})
export class UioLinkPage {
  /** Whose page it is: the heading, and the avatar's initials. */
  readonly name = input.required<string>();
  /** The avatar's image. Without one the avatar shows the name's initials. */
  readonly avatar = input<string | undefined>(undefined);
  /** A line under the name. */
  readonly description = input<string | undefined>(undefined);
  /** The stacked links, in order. The one marked `featured` is the primary button. */
  readonly links = input<readonly LinkPageItem[]>([]);
  /** A row of links under the stack, such as social profiles: an icon each, named by its label. */
  readonly socials = input<readonly LinkPageSocial[] | undefined>(undefined);
  /**
   * The page's surface: `default` or `subtle` from the page's own, `inverse`
   * for the other mode, or `none` to paint nothing. Defaults to `default`.
   */
  readonly tone = input<BlockTone>("default");
  /**
   * Make the page at least as tall as the window and centre the column in
   * it, for a page with nothing else on it. Defaults to true.
   */
  readonly fill = input(true);
  /** The name's heading level. Defaults to 1: this is usually the whole page. */
  readonly headingLevel = input<BlockHeadingLevel>(1);
  /** The links' landmark's accessible name. Defaults to "Links". */
  readonly linksLabel = input("Links");
  /** The socials list's accessible name. Defaults to "Social profiles". */
  readonly socialsLabel = input("Social profiles");

  protected readonly footer = contentChild(UioLinkPageFooter);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);
  private readonly textTemplate = viewChild.required<TemplateRef<unknown>>("linkText");

  private readonly injector = inject(Injector);

  protected readonly hostClass = computed(() =>
    blockLinkPageStyles({ tone: this.tone(), fill: this.fill() }),
  );
  /** `"inverse"` or `undefined`, which leaves the attribute off. */
  protected readonly dataTone = computed(() => blockToneAttributes(this.tone())["data-tone"]);

  /** Each stacked link as a large Button holding its icon and its text, kept by its key. */
  protected readonly linkEntries = blockLinkList<(BlockLinkEntry & { key: string })[]>(
    this.injector,
    (entry) =>
      this.links().map((item) => {
        const { description: _description, icon, featured, ...link } = item;
        const context = { $implicit: item };
        const key = linkPageItemKey(item);
        return {
          ...entry(key, link, {
            intent: linkPageItemIntent({ featured }),
            size: "lg",
            icon,
            className: "block-link-page__link",
            content: () => ({ template: this.textTemplate(), context }),
          }),
          key,
        };
      }),
  );

  /**
   * Each social link: the icon alone, named by its label, or the label as a
   * text link. Kept by its key.
   */
  protected readonly socialEntries = blockLinkList<(BlockLinkEntry & { key: string })[]>(
    this.injector,
    (entry) =>
      (this.socials() ?? []).map((social) => {
        const { icon, ...link } = social;
        const key = linkPageItemKey(social);
        return {
          ...(icon != null
            ? entry(key, link, { intent: "ghost", size: "md", icon, ariaLabel: link.label })
            : entry(key, link)),
          key,
        };
      }),
  );
}
