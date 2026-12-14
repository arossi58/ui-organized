import { Component, TemplateRef, computed, input } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { UioCard, UioTag } from "@ui-organized/angular";
import {
  blockEntryStyles,
  cx,
  type BlockEntryLayout,
  type BlockImageData,
} from "@ui-organized/blocks-core";
import { UioBlockLinkButton, type BlockLinkEntry } from "./block-link";
import type { BlockHeadingLevel, BlockLinkContext } from "./types";

/**
 * The entry card BlogPosts and Portfolio share: an `<article>` holding a Card
 * with the picture, the tags, the title and the text. What follows the text (a
 * post's byline) is its content. Internal: not exported.
 *
 * With a link, the title is the link, stretched over the whole card by CSS, so
 * the card is one tab stop named by its title. The picture is lazy, and its
 * `width` and `height` hold its space until it loads.
 */
@Component({
  selector: "article[uioBlockEntry]",
  standalone: true,
  imports: [NgTemplateOutlet, UioBlockLinkButton, UioCard, UioTag],
  template: `
    <div uioCard [padding]="'none'" class="block-entry__card">
      @if (image(); as picture) {
        <div class="block-entry__media">
          <img
            class="block-entry__image"
            [attr.src]="picture.src"
            [attr.alt]="picture.alt"
            [attr.width]="picture.width ?? null"
            [attr.height]="picture.height ?? null"
            loading="lazy"
            decoding="async"
          />
        </div>
      }
      <div class="block-entry__body">
        @if (tagsFirst()) {
          <ng-container [ngTemplateOutlet]="tagList" />
        }
        @switch (level()) {
          @case (1) {
            <h1 [class]="titleClass()"><ng-container [ngTemplateOutlet]="heading" /></h1>
          }
          @case (2) {
            <h2 [class]="titleClass()"><ng-container [ngTemplateOutlet]="heading" /></h2>
          }
          @case (4) {
            <h4 [class]="titleClass()"><ng-container [ngTemplateOutlet]="heading" /></h4>
          }
          @case (5) {
            <h5 [class]="titleClass()"><ng-container [ngTemplateOutlet]="heading" /></h5>
          }
          @case (6) {
            <h6 [class]="titleClass()"><ng-container [ngTemplateOutlet]="heading" /></h6>
          }
          @default {
            <h3 [class]="titleClass()"><ng-container [ngTemplateOutlet]="heading" /></h3>
          }
        }
        @if (text() != null) {
          <p class="block-entry__text text-default-body-medium">{{ text() }}</p>
        }
        @if (!tagsFirst()) {
          <ng-container [ngTemplateOutlet]="tagList" />
        }
        <ng-content />
      </div>
    </div>

    <!-- The title: the link to the entry, or its text. -->
    <ng-template #heading>
      @if (link(); as entry) {
        <ng-container
          [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
          [ngTemplateOutletContext]="{ $implicit: entry.link }"
          [ngTemplateOutletInjector]="entry.injector"
        />
      } @else {
        {{ title() }}
      }
    </ng-template>

    <!-- The entry's tags, each a subtle neutral Tag, as a list. -->
    <ng-template #tagList>
      @if (tags()?.length) {
        <ul class="block-entry__tags">
          @for (tag of tags(); track $index) {
            <li>
              <span uioTag [variant]="'neutral'" [appearance]="'subtle'" [size]="'sm'">{{
                tag
              }}</span>
            </li>
          }
        </ul>
      }
    </ng-template>

    <ng-template #defaultLink let-link>
      <a uioBlockLinkButton [href]="link.href"></a>
    </ng-template>
  `,
  host: {
    "[class]": "hostClass()",
  },
})
export class BlockEntry {
  /** How the picture and the text are arranged. */
  readonly layout = input.required<BlockEntryLayout>();
  /** The title's heading level. */
  readonly level = input.required<BlockHeadingLevel>();
  readonly image = input<BlockImageData | undefined>(undefined);
  readonly tags = input<readonly string[] | undefined>(undefined);
  /** Whether the tags go over the title (a post) or under the text (a project). */
  readonly tagsFirst = input.required<boolean>();
  readonly title = input.required<string>();
  /** The excerpt or the description. */
  readonly text = input<string | undefined>(undefined);
  /**
   * The entry's link, built by the block with the class `block-entry__link`
   * (`blockLinkEntries`), when the entry has somewhere to go.
   */
  readonly link = input<BlockLinkEntry | undefined>(undefined);
  /** The block's `ng-template[uioBlockLink]`, when it has one. */
  readonly linkTemplate = input<TemplateRef<BlockLinkContext> | null>(null);

  protected readonly hostClass = computed(() =>
    blockEntryStyles({ layout: this.layout(), linked: this.link() != null }),
  );
  protected readonly titleClass = computed(() =>
    cx(
      "block-entry__title",
      this.layout() === "feature" ? "text-strong-heading-medium" : "text-strong-heading-small",
    ),
  );
}
