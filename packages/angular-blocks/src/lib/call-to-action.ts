import { Component, Directive, contentChild, input } from "@angular/core";
import {
  blockCallToActionStyles,
  type BlockAlign,
  type BlockCallToActionVariant,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel } from "./types";

/**
 * CallToAction's actions: the buttons or links that do what it asks, such as
 * "Start for free". Usually one primary, and at most one more beside it.
 */
@Directive({ selector: "[uioCallToActionActions]", standalone: true })
export class UioCallToActionActions {}

/**
 * A form in place of CallToAction's actions, or above them: usually an email
 * field and a button. The block sets its width, up to 24rem.
 */
@Directive({ selector: "[uioCallToActionForm]", standalone: true })
export class UioCallToActionForm {}

/** CallToAction's media: an image, video or component under the heading and the actions. */
@Directive({ selector: "[uioCallToActionMedia]", standalone: true })
export class UioCallToActionMedia {}

/**
 * A band that asks the reader to do one thing: a heading, and the actions or
 * the form that do it.
 *
 * The heading comes first in the document at every alignment, so a screen
 * reader hears what is asked before the button that does it. The title also
 * names the section, unless `aria-label` or `aria-labelledby` on the host does.
 *
 * ```html
 * <section uioCallToAction title="Start building today" variant="card">
 *   <div uioCallToActionActions><a uioButton href="/signup">Start for free</a></div>
 * </section>
 * ```
 */
@Component({
  selector: "[uioCallToAction]",
  standalone: true,
  imports: [BlockHeading],
  template: `
    <div [class]="innerClass()">
      <div class="block-cta__panel">
        <div class="block-cta__layout">
          <div
            uioBlockHeading
            [size]="'lg'"
            [align]="align()"
            [eyebrow]="eyebrow()"
            [title]="title()"
            [description]="description()"
            [headingLevel]="headingLevel()"
            [titleId]="titleId"
          ></div>
          @if (form() || actions()) {
            <div class="block-cta__aside">
              @if (form()) {
                <div class="block-cta__form"><ng-content select="[uioCallToActionForm]" /></div>
              }
              @if (actions()) {
                <div class="block-cta__actions">
                  <ng-content select="[uioCallToActionActions]" />
                </div>
              }
            </div>
          }
        </div>
        @if (media()) {
          <div class="block-cta__media"><ng-content select="[uioCallToActionMedia]" /></div>
        }
      </div>
    </div>
  `,
})
export class UioCallToAction extends TitledBlockSection {
  /** A word or two above the title, such as "Get started". */
  readonly eyebrow = input<string | undefined>(undefined);
  /** What the reader is asked to do, as a heading at `headingLevel`. */
  readonly title = input.required<string>();
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /**
   * `center` stacks the heading over the actions on the column's axis. `start`
   * aligns them to the start edge and, once the section is 45rem wide, puts the
   * actions and the form beside the heading. Defaults to `center`.
   */
  readonly align = input<BlockAlign>("center");
  /**
   * `plain` sets the content on the section; `card` puts it in a tinted,
   * rounded panel on it. Defaults to `plain`.
   */
  readonly variant = input<BlockCallToActionVariant>("plain");

  protected readonly actions = contentChild(UioCallToActionActions);
  protected readonly form = contentChild(UioCallToActionForm);
  protected readonly media = contentChild(UioCallToActionMedia);

  protected override blockClass(): string {
    return blockCallToActionStyles({ variant: this.variant(), align: this.align() });
  }
}
