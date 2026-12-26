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
import { UioCard, UioSectionHeaderActions, UioTag } from "@ui-organized/angular";
import {
  blockEventsStyles,
  blockGridStyles,
  cx,
  eventKey,
  eventsColumns,
  type BlockAlign,
  type BlockEventsColumns,
  type BlockEventsVariant,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import {
  UioBlockLink,
  UioBlockLinkButton,
  blockLinkList,
  type BlockLinkEntry,
} from "./block-link";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, EventItem } from "./types";

/** Events' actions: buttons or links beside the heading. */
@Directive({ selector: "[uioEventsActions]", standalone: true })
export class UioEventsActions {}

/** Shown in place of the list when `events` is empty, such as "Nothing planned yet". */
@Directive({ selector: "[uioEventsNoEvents]", standalone: true })
export class UioEventsNoEvents {}

/** Under the list, such as a link to past events. */
@Directive({ selector: "[uioEventsFooter]", standalone: true })
export class UioEventsFooter {}

/** An event, with what its template needs worked out once. */
interface EventEntry {
  key: string;
  event: EventItem;
  /** The title's link, when the event has an `href`. */
  link: BlockLinkEntry | undefined;
  /** The button beside or under the event. */
  action: BlockLinkEntry | undefined;
}

/**
 * What is coming up: a row each beside a date block, or a card each.
 *
 * The events are a list of articles. Each title is a heading one level below
 * the section's; with an `href`, the title is the link, stretched over the
 * whole event, and the action stays a button of its own above it. Give the
 * block an `ng-template[uioBlockLink]` to render both as router links. The
 * date block is decoration: the whole date is read from a `<time>`. The title
 * names the section, unless `aria-label` or `aria-labelledby` on the host
 * does.
 *
 * ```html
 * <section uioEvents title="Upcoming events" [events]="events"></section>
 * ```
 */
@Component({
  selector: "[uioEvents]",
  host: {
    // `align` is an input; left as an attribute it right-aligns a div's text (#293).
    "[attr.align]": "null",
  },
  standalone: true,
  imports: [
    BlockHeading,
    NgTemplateOutlet,
    UioBlockLinkButton,
    UioCard,
    UioSectionHeaderActions,
    UioTag,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-events__layout">
        @if (title() != null) {
          <div
            uioBlockHeading
            [size]="'lg'"
            [align]="align()"
            [title]="title()!"
            [description]="description()"
            [headingLevel]="headingLevel()"
            [titleId]="titleId"
          >
            @if (actions()) {
              <div uioSectionHeaderActions><ng-content select="[uioEventsActions]" /></div>
            }
          </div>
        }
        @if (entries().length > 0) {
          <ul [class]="listClass()">
            @for (entry of entries(); track entry.key) {
              <li class="block-events__item">
                <article [class]="entry.link ? 'block-event block-event--linked' : 'block-event'">
                  @if (variant() === "cards") {
                    <div uioCard [padding]="'none'" class="block-event__card">
                      <div
                        [class]="
                          entry.event.image != null
                            ? 'block-event__media block-event__media--image'
                            : 'block-event__media'
                        "
                      >
                        @if (entry.event.image; as picture) {
                          <img
                            class="block-event__image"
                            [attr.src]="picture.src"
                            [attr.alt]="picture.alt"
                            [attr.width]="picture.width ?? null"
                            [attr.height]="picture.height ?? null"
                            loading="lazy"
                            decoding="async"
                          />
                        }
                        <ng-container
                          [ngTemplateOutlet]="dateBlock"
                          [ngTemplateOutletContext]="{ $implicit: entry }"
                        />
                      </div>
                      <ng-container
                        [ngTemplateOutlet]="details"
                        [ngTemplateOutletContext]="{ $implicit: entry }"
                      />
                    </div>
                  } @else {
                    <ng-container
                      [ngTemplateOutlet]="dateBlock"
                      [ngTemplateOutletContext]="{ $implicit: entry }"
                    />
                    <ng-container
                      [ngTemplateOutlet]="details"
                      [ngTemplateOutletContext]="{ $implicit: entry }"
                    />
                  }
                </article>
              </li>
            }
          </ul>
        } @else if (noEvents()) {
          <div class="block-events__empty"><ng-content select="[uioEventsNoEvents]" /></div>
        }
        @if (footer()) {
          <div class="block-events__footer"><ng-content select="[uioEventsFooter]" /></div>
        }
      </div>
    </div>

    <!--
      The day over the month, for the eye. Hidden from a screen reader, which
      reads the whole date from the time element in the details.
    -->
    <ng-template #dateBlock let-entry>
      <div class="block-event__date" aria-hidden="true">
        <span class="block-event__day text-strong-heading-small">{{ entry.event.day }}</span>
        <span class="block-event__month text-emphasis-body-small">{{ entry.event.month }}</span>
      </div>
    </ng-template>

    <!-- The title, tags, the date and place, and the description; then the action. -->
    <ng-template #details let-entry>
      <div class="block-event__body">
        @switch (itemLevel()) {
          @case (1) {
            <h1 class="block-event__title text-strong-body-large">
              <ng-container
                [ngTemplateOutlet]="eventTitle"
                [ngTemplateOutletContext]="{ $implicit: entry }"
              />
            </h1>
          }
          @case (2) {
            <h2 class="block-event__title text-strong-body-large">
              <ng-container
                [ngTemplateOutlet]="eventTitle"
                [ngTemplateOutletContext]="{ $implicit: entry }"
              />
            </h2>
          }
          @case (4) {
            <h4 class="block-event__title text-strong-body-large">
              <ng-container
                [ngTemplateOutlet]="eventTitle"
                [ngTemplateOutletContext]="{ $implicit: entry }"
              />
            </h4>
          }
          @case (5) {
            <h5 class="block-event__title text-strong-body-large">
              <ng-container
                [ngTemplateOutlet]="eventTitle"
                [ngTemplateOutletContext]="{ $implicit: entry }"
              />
            </h5>
          }
          @case (6) {
            <h6 class="block-event__title text-strong-body-large">
              <ng-container
                [ngTemplateOutlet]="eventTitle"
                [ngTemplateOutletContext]="{ $implicit: entry }"
              />
            </h6>
          }
          @default {
            <h3 class="block-event__title text-strong-body-large">
              <ng-container
                [ngTemplateOutlet]="eventTitle"
                [ngTemplateOutletContext]="{ $implicit: entry }"
              />
            </h3>
          }
        }
        @if (entry.event.tags?.length) {
          <div class="block-event__tags">
            @for (tag of entry.event.tags; track $index) {
              <span
                uioTag
                [variant]="'neutral'"
                [appearance]="'subtle'"
                [shape]="'pill'"
                [size]="'sm'"
                >{{ tag }}</span
              >
            }
          </div>
        }
        <ul class="block-event__facts text-default-body-medium">
          <li class="block-event__fact block-event__fact--date">
            <time [attr.datetime]="entry.event.dateTime ?? null">{{ entry.event.date }}</time>
          </li>
          @if (entry.event.location != null) {
            <!-- [textContent]: a space here would sit between the dot before it and the text. -->
            <li
              class="block-event__fact block-event__fact--location"
              [textContent]="entry.event.location"
            ></li>
          }
        </ul>
        @if (entry.event.description != null) {
          <p class="block-event__description text-default-body-medium">
            {{ entry.event.description }}
          </p>
        }
      </div>
      @if (entry.action; as link) {
        <div class="block-event__action">
          <ng-container
            [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
            [ngTemplateOutletContext]="{ $implicit: link.link }"
            [ngTemplateOutletInjector]="link.injector"
          />
        </div>
      }
    </ng-template>

    <!-- An event's title: the link to its page, or its text. -->
    <ng-template #eventTitle let-entry>
      @if (entry.link; as link) {
        <ng-container
          [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
          [ngTemplateOutletContext]="{ $implicit: link.link }"
          [ngTemplateOutletInjector]="link.injector"
        />
      } @else {
        {{ entry.event.title }}
      }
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
export class UioEvents extends TitledBlockSection {
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise.
   * Without one there's no heading, and an event's title takes its level.
   */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; each event's title is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The events, in the order to show them. The block doesn't sort or date them. */
  readonly events = input<readonly EventItem[]>([]);
  /**
   * `list` gives each event a row beside a date block. `cards` puts each in a
   * Card, its image (when it has one) under the date block. Defaults to `list`.
   */
  readonly variant = input<BlockEventsVariant>("list");
  /** `cards` only: the columns at the widest. Defaults to 3. */
  readonly columns = input<BlockEventsColumns | undefined>(undefined);
  /** Whether the heading centres or starts at the edge. Defaults to `start`. */
  readonly align = input<BlockAlign>("start");

  protected readonly actions = contentChild(UioEventsActions);
  protected readonly noEvents = contentChild(UioEventsNoEvents);
  protected readonly footer = contentChild(UioEventsFooter);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  private readonly injector = inject(Injector);

  /** One level under the section's title, or the section's own level without one. */
  protected readonly itemLevel = computed(() =>
    this.title() != null ? Math.min(this.headingLevel() + 1, 6) : this.headingLevel(),
  );

  protected readonly listClass = computed(() =>
    cx(
      this.variant() === "cards" &&
        blockGridStyles({ columns: eventsColumns(this.columns()), gap: "md" }),
      "block-events__list",
    ),
  );

  /** Each event with its key, and its title's link and its action, kept by that key. */
  protected readonly entries = blockLinkList<EventEntry[]>(this.injector, (entry) =>
    this.events().map((event, index) => {
      const key = eventKey(event) || String(index);
      return {
        key,
        event,
        link:
          event.href != null
            ? entry(
                [key, "title"],
                { id: event.id, label: event.title, href: event.href, onClick: event.onClick },
                { className: "block-event__link" },
              )
            : undefined,
        action: event.action
          ? entry([key, "action"], event.action, { intent: "secondary", size: "sm" })
          : undefined,
      };
    }),
  );

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockEventsStyles({ variant: this.variant(), align: this.align() });
  }
}
