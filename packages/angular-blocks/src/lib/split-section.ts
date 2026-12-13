import { Component, Directive, contentChild, input } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  blockSplitStyles,
  type BlockAlign,
  type BlockMediaPosition,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel } from "./types";

/** SplitSection's media: the image, video, illustration or component beside the text. */
@Directive({ selector: "[uioSplitSectionMedia]", standalone: true })
export class UioSplitSectionMedia {}

/** SplitSection's actions: buttons or links in a row under the description. */
@Directive({ selector: "[uioSplitSectionActions]", standalone: true })
export class UioSplitSectionActions {}

/** Content under SplitSection's heading and actions, such as a checklist, an Accordion or a form. */
@Directive({ selector: "[uioSplitSectionContent]", standalone: true })
export class UioSplitSectionContent {}

/**
 * A heading and its content beside a piece of media: the feature, about and
 * sign-up sections of a marketing page.
 *
 * Text first in the document whatever `mediaPosition` says, except `top`, so a
 * screen reader meets the heading before the picture it describes. The title
 * also names the section, unless `aria-label` or `aria-labelledby` on the host
 * does.
 *
 * Each slot is an element marked with its directive. The media's column
 * renders even when it's empty; the actions' and the content's only when
 * they're there.
 *
 * ```html
 * <section uioSplitSection eyebrow="Analytics" title="See every order as it happens">
 *   <img uioSplitSectionMedia src="/orders.png" alt="The orders table" />
 *   <div uioSplitSectionActions><a uioButton href="/trial">Start free trial</a></div>
 * </section>
 * ```
 */
@Component({
  selector: "[uioSplitSection]",
  standalone: true,
  imports: [BlockHeading, NgTemplateOutlet],
  template: `
    <ng-template #mediaColumn>
      <div class="block-split__media"><ng-content select="[uioSplitSectionMedia]" /></div>
    </ng-template>
    <div [class]="innerClass()">
      <div class="block-split__layout">
        @if (mediaPosition() === "top") {
          <ng-container [ngTemplateOutlet]="mediaColumn" />
        }
        <div class="block-split__body">
          <div
            uioBlockHeading
            [size]="'lg'"
            [eyebrow]="eyebrow()"
            [title]="title()"
            [description]="description()"
            [headingLevel]="headingLevel()"
            [titleId]="titleId"
          ></div>
          @if (actions()) {
            <div class="block-split__actions"><ng-content select="[uioSplitSectionActions]" /></div>
          }
          @if (content()) {
            <div class="block-split__content"><ng-content select="[uioSplitSectionContent]" /></div>
          }
        </div>
        @if (mediaPosition() !== "top") {
          <ng-container [ngTemplateOutlet]="mediaColumn" />
        }
      </div>
    </div>
  `,
})
export class UioSplitSection extends TitledBlockSection {
  /** A word or two above the title naming the section's topic, such as "Pricing". */
  readonly eyebrow = input<string | undefined>(undefined);
  /** The section's title, an `<h2>` unless `headingLevel` says otherwise. */
  readonly title = input.required<string>();
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level. Defaults to 2, SectionHeader's. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /**
   * Where the media sits: after the text (`end`) or before it (`start`) once
   * the section is 45rem wide, or above it at every width (`top`). Below 45rem
   * `start` and `end` stack the text first. Defaults to `end`.
   */
  readonly mediaPosition = input<BlockMediaPosition>("end");
  /**
   * How the text and the media line up side by side: on their centres
   * (`center`) or their top edges (`start`). Defaults to `center`.
   */
  readonly align = input<BlockAlign>("center");

  protected readonly actions = contentChild(UioSplitSectionActions);
  protected readonly content = contentChild(UioSplitSectionContent);

  protected override blockClass(): string {
    return blockSplitStyles({ mediaPosition: this.mediaPosition(), align: this.align() });
  }
}
