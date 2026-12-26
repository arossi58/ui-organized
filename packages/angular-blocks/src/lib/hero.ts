import { Component, Directive, contentChild, input } from "@angular/core";
import { blockHeroStyles, type BlockAlign, type BlockPadding } from "@ui-organized/blocks-core";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel } from "./types";

/** Hero's badge: a short label above the title, usually a TagGroup or a Tag. */
@Directive({ selector: "[uioHeroBadge]", standalone: true })
export class UioHeroBadge {}

/**
 * Hero's actions: mark each button or link, and they sit in a row under the
 * description with a gap between them. A wrapper marked instead is one item
 * of the row, so its buttons touch.
 */
@Directive({ selector: "[uioHeroActions]", standalone: true })
export class UioHeroActions {}

/** Hero's media: an image, video or component under the text, or beside it for `align="start"`. */
@Directive({ selector: "[uioHeroMedia]", standalone: true })
export class UioHeroMedia {}

/** Content under Hero's actions, such as a line of proof: logos, avatars or a rating. */
@Directive({ selector: "[uioHeroContent]", standalone: true })
export class UioHeroContent {}

/**
 * The top of a page: its title, a badge, a lead, the main actions and a
 * picture of the product.
 *
 * The text comes first in the document at every alignment, so the title is
 * the first thing a screen reader meets. The title also names the section,
 * unless `aria-label` or `aria-labelledby` on the host does.
 *
 * Each slot is an element marked with its directive, and its wrapper renders
 * only when it's there. The host is any element (React's `render`), and a
 * Section's `tone` and `width` apply.
 *
 * ```html
 * <section uioHero title="Every order in one place" description="Live totals, nothing to refresh.">
 *   <div uioHeroBadge><span uioTag>New</span></div>
 *   <a uioButton uioHeroActions href="/start">Get started</a>
 *   <a uioButton uioHeroActions intent="secondary" href="/blocks">See every block</a>
 *   <img uioHeroMedia src="/product.png" alt="The dashboard" />
 * </section>
 * ```
 */
@Component({
  selector: "[uioHero]",
  host: {
    // `align` is an input; left as an attribute it right-aligns a div's text (#293).
    "[attr.align]": "null",
  },
  standalone: true,
  template: `
    <div [class]="innerClass()">
      <div class="block-hero__layout">
        <div class="block-hero__body">
          <div class="block-hero__heading">
            @if (badge()) {
              <div class="block-hero__badge"><ng-content select="[uioHeroBadge]" /></div>
            }
            @switch (headingLevel()) {
              @case (2) {
                <h2 [id]="titleId" class="block-hero__title text-strong-display-medium">
                  {{ title() }}
                </h2>
              }
              @case (3) {
                <h3 [id]="titleId" class="block-hero__title text-strong-display-medium">
                  {{ title() }}
                </h3>
              }
              @case (4) {
                <h4 [id]="titleId" class="block-hero__title text-strong-display-medium">
                  {{ title() }}
                </h4>
              }
              @case (5) {
                <h5 [id]="titleId" class="block-hero__title text-strong-display-medium">
                  {{ title() }}
                </h5>
              }
              @case (6) {
                <h6 [id]="titleId" class="block-hero__title text-strong-display-medium">
                  {{ title() }}
                </h6>
              }
              @default {
                <h1 [id]="titleId" class="block-hero__title text-strong-display-medium">
                  {{ title() }}
                </h1>
              }
            }
            @if (description() != null) {
              <p class="block-hero__description text-default-body-large">{{ description() }}</p>
            }
          </div>
          @if (actions()) {
            <div class="block-hero__actions"><ng-content select="[uioHeroActions]" /></div>
          }
          @if (content()) {
            <div class="block-hero__content"><ng-content select="[uioHeroContent]" /></div>
          }
        </div>
        @if (media()) {
          <div class="block-hero__media"><ng-content select="[uioHeroMedia]" /></div>
        }
      </div>
    </div>
  `,
})
export class UioHero extends TitledBlockSection {
  /** The page's title, an `<h1>` unless `headingLevel` says otherwise. */
  readonly title = input.required<string>();
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /**
   * `center` centres the text and puts the media under it at every width.
   * `start` aligns the text to the start edge and puts the media beside it once
   * the section is 45rem wide. Defaults to `center`.
   */
  readonly align = input<BlockAlign>("center");
  /** The title's heading level. Defaults to 1: a page has one hero. */
  readonly headingLevel = input<BlockHeadingLevel>(1);
  /** The space above and below the content. Defaults to `lg`, where a Section's is `md`. */
  override readonly padding = input<BlockPadding>("lg");

  protected readonly badge = contentChild(UioHeroBadge);
  protected readonly actions = contentChild(UioHeroActions);
  protected readonly media = contentChild(UioHeroMedia);
  protected readonly content = contentChild(UioHeroContent);

  protected override blockClass(): string {
    return blockHeroStyles({ align: this.align() });
  }
}
