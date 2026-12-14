import {
  Component,
  Directive,
  ElementRef,
  TemplateRef,
  afterRenderEffect,
  computed,
  contentChild,
  inject,
  input,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { UioFeaturedIcon, UioSectionHeaderActions } from "@ui-organized/angular";
import {
  blockTimelineStyles,
  observeTimelineReveal,
  type BlockAlign,
  type BlockTimelineOrientation,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, TimelineItem, TimelineItemContext } from "./types";

/** Timeline's actions: buttons or links beside the heading. */
@Directive({ selector: "[uioTimelineActions]", standalone: true })
export class UioTimelineActions {}

/**
 * An entry's media, drawn under its text from the item's `media`: an
 * `ng-template` given the entry as `let-item` and its place as
 * `let-index="index"`. Only entries with `media` render it.
 *
 * ```html
 * <ng-template uioTimelineItemMedia let-item>
 *   <img [src]="item.media" alt="" />
 * </ng-template>
 * ```
 */
@Directive({ selector: "ng-template[uioTimelineItemMedia]", standalone: true })
export class UioTimelineItemMedia {
  readonly template = inject<TemplateRef<TimelineItemContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: UioTimelineItemMedia,
    context: unknown,
  ): context is TimelineItemContext {
    return true;
  }
}

/**
 * A heading over what happened when: an ordered list of dated entries along a
 * line, down the page or across it.
 *
 * Each entry's date is a `<time>`, machine-readable when given a `dateTime`,
 * and its title a heading one level below the section's. A horizontal
 * timeline that runs past the column's edge scrolls sideways in a group a
 * keyboard can focus. With `reveal`, entries fade in as they scroll into view,
 * but only once the page's script has run, never one already on screen, and
 * never for a reader who prefers reduced motion. The title names the section,
 * unless `aria-label` or `aria-labelledby` on the host does.
 *
 * ```html
 * <section uioTimeline title="How we got here" [items]="milestones"></section>
 * ```
 */
@Component({
  selector: "[uioTimeline]",
  standalone: true,
  imports: [BlockHeading, NgTemplateOutlet, UioFeaturedIcon, UioSectionHeaderActions],
  template: `
    <div [class]="innerClass()">
      <div class="block-timeline__layout">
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
              <div uioSectionHeaderActions><ng-content select="[uioTimelineActions]" /></div>
            }
          </div>
        }
        @if (orientation() === "horizontal") {
          <!--
            Focusable, so a keyboard can scroll a row wider than the column. A
            group, not a region: the section is already a region of the same name.
          -->
          <div
            class="block-timeline__scroller"
            role="group"
            tabindex="0"
            [attr.aria-labelledby]="title() != null ? titleId : null"
            [attr.aria-label]="title() != null ? null : label()"
          >
            <ng-container [ngTemplateOutlet]="list" />
          </div>
        } @else {
          <ng-container [ngTemplateOutlet]="list" />
        }
      </div>
    </div>

    <ng-template #list>
      <ol #listEl class="block-timeline__list">
        @for (entry of entries(); track entry.key) {
          <li class="block-timeline__entry">
            <div class="block-timeline__marker">
              @if (entry.item.icon != null) {
                <span uioFeaturedIcon [icon]="entry.item.icon" [size]="'sm'"></span>
              } @else {
                <span class="block-timeline__dot"></span>
              }
            </div>
            <div class="block-timeline__body">
              <time
                class="block-timeline__date text-emphasis-body-small"
                [attr.datetime]="entry.item.dateTime ?? null"
                >{{ entry.item.date }}</time
              >
              @switch (itemLevel()) {
                @case (1) {
                  <h1 class="block-timeline__title text-strong-heading-small">
                    {{ entry.item.title }}
                  </h1>
                }
                @case (2) {
                  <h2 class="block-timeline__title text-strong-heading-small">
                    {{ entry.item.title }}
                  </h2>
                }
                @case (4) {
                  <h4 class="block-timeline__title text-strong-heading-small">
                    {{ entry.item.title }}
                  </h4>
                }
                @case (5) {
                  <h5 class="block-timeline__title text-strong-heading-small">
                    {{ entry.item.title }}
                  </h5>
                }
                @case (6) {
                  <h6 class="block-timeline__title text-strong-heading-small">
                    {{ entry.item.title }}
                  </h6>
                }
                @default {
                  <h3 class="block-timeline__title text-strong-heading-small">
                    {{ entry.item.title }}
                  </h3>
                }
              }
              @if (entry.item.description != null) {
                <p class="block-timeline__description text-default-body-medium">
                  {{ entry.item.description }}
                </p>
              }
              @if (entry.item.media != null && itemMedia(); as media) {
                <div class="block-timeline__media">
                  <ng-container
                    [ngTemplateOutlet]="media.template"
                    [ngTemplateOutletContext]="entry.media"
                  />
                </div>
              }
            </div>
          </li>
        }
      </ol>
    </ng-template>
  `,
})
export class UioTimeline extends TitledBlockSection {
  /** A word or two above the title naming the section's topic, such as "History". */
  readonly eyebrow = input<string | undefined>(undefined);
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise.
   * Without one there's no heading, and the entries' titles take its level.
   */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; each entry's title is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The entries, in the order they happened. */
  readonly items = input<readonly TimelineItem[]>([]);
  /**
   * `vertical` runs the line down the page. `horizontal` runs it across once
   * the section is 45rem wide, and down it below that. Defaults to `vertical`.
   */
  readonly orientation = input<BlockTimelineOrientation>("vertical");
  /**
   * `vertical` only: set the entries on alternate sides of a centred line,
   * once the section is 45rem wide. Defaults to false.
   */
  readonly alternate = input(false);
  /**
   * Fade each entry in as it scrolls into view. It starts after the page has
   * loaded, never hides an entry already on screen, and does nothing for a
   * reader who prefers reduced motion. Defaults to false.
   */
  readonly reveal = input(false);
  /** Whether the heading centres or starts at the edge. Defaults to `start`. */
  readonly align = input<BlockAlign>("start");
  /**
   * What a screen reader calls a horizontal timeline's scrolling group when
   * the block has no title to name it. Defaults to "Timeline".
   */
  readonly label = input("Timeline");

  protected readonly actions = contentChild(UioTimelineActions);
  protected readonly itemMedia = contentChild(UioTimelineItemMedia);
  private readonly listElement = viewChild<ElementRef<HTMLOListElement>>("listEl");

  /** One level under the section's title, or the section's own level without one. */
  protected readonly itemLevel = computed(() =>
    this.title() != null ? Math.min(this.headingLevel() + 1, 6) : this.headingLevel(),
  );

  protected readonly entries = computed(() =>
    this.items().map((item, index) => ({
      key: item.id ?? item.title,
      item,
      media: { $implicit: item, index } satisfies TimelineItemContext,
    })),
  );
  /** Changes when an entry comes, goes or moves, so the reveal watches the new list. */
  private readonly entryKeys = computed(() =>
    this.entries()
      .map((entry) => entry.key)
      .join("\u0000"),
  );

  constructor() {
    super();
    // After a render, and in a browser only: the server's markup and the first
    // render show every entry. Run again when the entries change, so a new one
    // is watched too; what was seen stays seen.
    afterRenderEffect((onCleanup) => {
      this.entryKeys();
      const list = this.listElement()?.nativeElement;
      if (!this.reveal() || !list) return;
      onCleanup(observeTimelineReveal(list));
    });
  }

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockTimelineStyles({
      orientation: this.orientation(),
      alternate: this.alternate(),
      align: this.align(),
    });
  }
}
