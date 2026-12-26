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
import { blockFooterStyles, type BlockFooterVariant } from "@ui-organized/blocks-core";
import {
  UioBlockLink,
  UioBlockLinkButton,
  blockLinkList,
  type BlockLinkKeeper,
} from "./block-link";
import { BlockSection } from "./block-section";
import type { BlockHeadingLevel, BlockLink, FooterColumn } from "./types";

/** Footer's brand: the logo, the site's name, or both. */
@Directive({ selector: "[uioFooterBrand]", standalone: true })
export class UioFooterBrand {}

/**
 * A sign-up form under Footer's tagline, such as a Field, an Input and a
 * Button. Not shown by `inline`.
 */
@Directive({ selector: "[uioFooterNewsletter]", standalone: true })
export class UioFooterNewsletter {}

/** Links to the site elsewhere, such as icon buttons, at the end of Footer's legal row. */
@Directive({ selector: "[uioFooterSocial]", standalone: true })
export class UioFooterSocial {}

/**
 * The foot of a page: the brand, the site's links, and a legal row. The
 * `inline` variant puts them all on one row that wraps, for a small site.
 *
 * On a `<footer>`, it's the page's footer landmark when it isn't inside an
 * `<article>`, `<main>` or `<section>`. Its links are a nav named "Footer",
 * and in the `columns` variant each column's title is a heading, so the
 * columns can be jumped between. Give it an `ng-template[uioBlockLink]` to
 * render the links as router links.
 *
 * ```html
 * <footer uioFooter tagline="Plans and reports for small teams." [columns]="columns" legal="© 2026 Mossway">
 *   <a uioFooterBrand href="/">Mossway</a>
 * </footer>
 * ```
 */
@Component({
  selector: "[uioFooter]",
  standalone: true,
  imports: [NgTemplateOutlet, UioBlockLinkButton],
  template: `
    <ng-template #logo>
      <div class="block-footer__logo"><ng-content select="[uioFooterBrand]" /></div>
    </ng-template>

    <ng-template #nav>
      <nav class="block-footer__nav" [attr.aria-label]="navLabel()">
        @if (resolvedVariant() === "columns") {
          <div class="block-footer__columns">
            @for (column of columnEntries(); track column.key) {
              <div class="block-footer__column">
                @switch (headingLevel()) {
                  @case (1) {
                    <h1 class="block-footer__column-title text-strong-body-medium">
                      {{ column.title }}
                    </h1>
                  }
                  @case (3) {
                    <h3 class="block-footer__column-title text-strong-body-medium">
                      {{ column.title }}
                    </h3>
                  }
                  @case (4) {
                    <h4 class="block-footer__column-title text-strong-body-medium">
                      {{ column.title }}
                    </h4>
                  }
                  @case (5) {
                    <h5 class="block-footer__column-title text-strong-body-medium">
                      {{ column.title }}
                    </h5>
                  }
                  @case (6) {
                    <h6 class="block-footer__column-title text-strong-body-medium">
                      {{ column.title }}
                    </h6>
                  }
                  @default {
                    <h2 class="block-footer__column-title text-strong-body-medium">
                      {{ column.title }}
                    </h2>
                  }
                }
                <ng-container
                  [ngTemplateOutlet]="list"
                  [ngTemplateOutletContext]="{
                    $implicit: column.links,
                    listClass: 'block-footer__list',
                  }"
                />
              </div>
            }
          </div>
        } @else {
          <ng-container
            [ngTemplateOutlet]="list"
            [ngTemplateOutletContext]="{
              $implicit: linkEntries(),
              listClass: 'block-footer__list block-footer__links',
            }"
          />
        }
      </nav>
    </ng-template>

    <ng-template #legalParts>
      @if (legal() != null) {
        <p class="block-footer__legal text-default-body-medium">{{ legal() }}</p>
      }
      @if (legalEntries().length > 0) {
        <ng-container
          [ngTemplateOutlet]="list"
          [ngTemplateOutletContext]="{
            $implicit: legalEntries(),
            listClass: 'block-footer__list block-footer__legal-links',
          }"
        />
      }
      @if (social()) {
        <div class="block-footer__social"><ng-content select="[uioFooterSocial]" /></div>
      }
    </ng-template>

    <ng-template #list let-entries let-listClass="listClass">
      <ul [class]="listClass">
        @for (entry of entries; track entry.link.id ?? $index) {
          <li>
            <ng-container
              [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
              [ngTemplateOutletContext]="{ $implicit: entry.link }"
              [ngTemplateOutletInjector]="entry.injector"
            />
          </li>
        }
      </ul>
    </ng-template>

    <ng-template #defaultLink let-link>
      @if (link.href !== undefined) {
        <a uioBlockLinkButton [href]="link.href"></a>
      } @else {
        <button uioBlockLinkButton></button>
      }
    </ng-template>

    <div [class]="innerClass()">
      <div class="block-footer__layout">
        @if (resolvedVariant() === "inline") {
          <!-- One row of the parts themselves. The tagline and newsletter belong to the stacked variants. -->
          @if (brand()) {
            <ng-container [ngTemplateOutlet]="logo" />
          }
          @if (hasNav()) {
            <ng-container [ngTemplateOutlet]="nav" />
          }
          <ng-container [ngTemplateOutlet]="legalParts" />
        } @else {
          @if (hasBrand() || hasNav()) {
            <div class="block-footer__top">
              @if (hasBrand()) {
                <div class="block-footer__brand">
                  @if (brand()) {
                    <ng-container [ngTemplateOutlet]="logo" />
                  }
                  @if (tagline() != null) {
                    <p class="block-footer__tagline text-default-body-medium">{{ tagline() }}</p>
                  }
                  @if (newsletter()) {
                    <div class="block-footer__newsletter">
                      <ng-content select="[uioFooterNewsletter]" />
                    </div>
                  }
                </div>
              }
              @if (hasNav()) {
                <ng-container [ngTemplateOutlet]="nav" />
              }
            </div>
          }
          @if (hasBottom()) {
            <div class="block-footer__bottom">
              <ng-container [ngTemplateOutlet]="legalParts" />
            </div>
          }
        }
      </div>
    </div>
  `,
})
export class UioFooter extends BlockSection {
  /**
   * How the links are laid out: `columns` of links under headings beside the
   * brand, one row of `links` above the legal row (`simple`), or the brand,
   * `links` and legal row all on one row that wraps (`inline`). Defaults to
   * `columns` when you pass `columns`, and `simple` otherwise.
   */
  readonly variant = input<BlockFooterVariant | undefined>(undefined);
  /** A sentence under the brand on what the site is. Not shown by `inline`. */
  readonly tagline = input<string | undefined>(undefined);
  /** The `columns` variant's links, each column under a heading. */
  readonly columns = input<readonly FooterColumn[] | undefined>(undefined);
  /** The `simple` and `inline` variants' links, in one row. */
  readonly links = input<readonly BlockLink[] | undefined>(undefined);
  /** The copyright line, at the start of the legal row. */
  readonly legal = input<string | undefined>(undefined);
  /** Links beside the copyright line, such as "Privacy" and "Terms". */
  readonly legalLinks = input<readonly BlockLink[] | undefined>(undefined);
  /** The nav's accessible name. Defaults to "Footer". */
  readonly navLabel = input("Footer");
  /** The level of each column's heading. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);

  protected readonly brand = contentChild(UioFooterBrand);
  protected readonly newsletter = contentChild(UioFooterNewsletter);
  protected readonly social = contentChild(UioFooterSocial);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  private readonly injector = inject(Injector);

  protected readonly resolvedVariant = computed<BlockFooterVariant>(
    () => this.variant() ?? (this.columns() ? "columns" : "simple"),
  );
  protected readonly hasBrand = computed(
    () => !!this.brand() || this.tagline() != null || !!this.newsletter(),
  );
  /** The nav renders only for a non-empty list: an empty `columns` still means the columns variant. */
  protected readonly hasNav = computed(() =>
    this.resolvedVariant() === "columns"
      ? (this.columns()?.length ?? 0) > 0
      : (this.links()?.length ?? 0) > 0,
  );
  protected readonly hasBottom = computed(
    () => this.legal() != null || (this.legalLinks()?.length ?? 0) > 0 || !!this.social(),
  );

  /** Each column's links, kept by the column's key and each link's, as they are tracked. */
  protected readonly columnEntries = blockLinkList(this.injector, (entry) =>
    (this.columns() ?? []).map((column, index) => {
      const key = column.id ?? index;
      return { key, title: column.title, links: entries(column.links, entry, key) };
    }),
  );
  protected readonly linkEntries = blockLinkList(this.injector, (entry) =>
    entries(this.links(), entry),
  );
  protected readonly legalEntries = blockLinkList(this.injector, (entry) =>
    entries(this.legalLinks(), entry),
  );

  protected override blockClass(): string {
    return blockFooterStyles({ variant: this.resolvedVariant() });
  }
}

/** A list of the footer's links, each kept by its id or its place, inside a column's key when it has one. */
function entries(
  links: readonly BlockLink[] | undefined,
  entry: BlockLinkKeeper,
  column?: string | number,
) {
  return (links ?? []).map((link, index) =>
    entry(column === undefined ? [link.id ?? index] : [column, link.id ?? index], link, {
      size: "sm",
    }),
  );
}
