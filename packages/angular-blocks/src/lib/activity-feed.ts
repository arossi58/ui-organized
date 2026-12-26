import {
  Component,
  Directive,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  output,
  untracked,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioButton,
  UioFeaturedIcon,
  UioSkeleton,
  UioSkeletonGroup,
  nextMachineId,
} from "@ui-organized/angular";
import {
  ACTIVITY_FEED_LABELS,
  ACTIVITY_FEED_SKELETON_ROWS,
  activityFeedGroups,
  activityHasUnread,
  activityItemCount,
  activityItemMarker,
  activityItemTarget,
  activityItemTone,
  activityUnreadCountLabel,
  blockActivityFeedStyles,
  blockHeadingLevelBelow,
  cx,
  type BlockActivityFeedVariant,
} from "@ui-organized/blocks-core";
import { BlockPersonAvatar, BlockUnreadCount } from "./block-collab";
import {
  UioBlockLink,
  UioBlockLinkButton,
  blockLinkList,
  type BlockLinkEntry,
} from "./block-link";
import { blockLabelledBy } from "./block-section";
import type { ActivityFeedGroup, ActivityFeedItem, BlockHeadingLevel } from "./types";

/** ActivityFeed's actions: a filter or a link at the header's end, after mark all read. */
@Directive({ selector: "[uioActivityFeedActions]", standalone: true })
export class UioActivityFeedActions {}

/** What stands in for a feed with nothing in it, such as an EmptyState. */
@Directive({ selector: "[uioActivityFeedEmpty]", standalone: true })
export class UioActivityFeedEmpty {}

/** Under the feed: a link to all activity, say. */
@Directive({ selector: "[uioActivityFeedFooter]", standalone: true })
export class UioActivityFeedFooter {}

/** A row, with what the template needs worked out once. */
interface ItemEntry {
  item: ActivityFeedItem;
  marker: ReturnType<typeof activityItemMarker>;
  tone: ReturnType<typeof activityItemTone>;
  itemClass: string;
  /** The sentence's link or button, when the row has a target. */
  link: BlockLinkEntry | undefined;
}

interface GroupEntry {
  id: string;
  title: string | null;
  headingId: string;
  items: ItemEntry[];
}

/**
 * A list of things that happened, newest first, grouped by day: the body of an
 * activity card or a notifications panel.
 *
 * The block holds no items. Each group is a section named by its heading, over
 * a list; flat `items` are one list. An item's sentence names who did it, so
 * the actor's avatar beside it is decorative. Unread is a dot and a hidden
 * word, never colour alone. An item with a target is one link or button, its
 * sentence, stretched over the whole row: a link with `href`, and a button
 * without one while `activatable` is set, which reports `(itemActivate)`.
 * The title names the section, unless `aria-label` or `aria-labelledby` on
 * the host does.
 *
 * ```html
 * <section uioActivityFeed title="Activity" [items]="items" activatable
 *   (itemActivate)="open($event)"></section>
 * ```
 */
@Component({
  selector: "[uioActivityFeed]",
  standalone: true,
  imports: [
    BlockPersonAvatar,
    BlockUnreadCount,
    NgTemplateOutlet,
    UioBlockLinkButton,
    UioButton,
    UioFeaturedIcon,
    UioSkeleton,
    UioSkeletonGroup,
  ],
  template: `
    <div class="block-activity-feed__header">
      <div class="block-activity-feed__heading">
        <div class="block-activity-feed__title-row">
          @switch (headingLevel()) {
            @case (1) {
              <h1 [class]="titleClass">
                <span [id]="titleId">{{ title() }}</span>
              </h1>
            }
            @case (3) {
              <h3 [class]="titleClass">
                <span [id]="titleId">{{ title() }}</span>
              </h3>
            }
            @case (4) {
              <h4 [class]="titleClass">
                <span [id]="titleId">{{ title() }}</span>
              </h4>
            }
            @case (5) {
              <h5 [class]="titleClass">
                <span [id]="titleId">{{ title() }}</span>
              </h5>
            }
            @case (6) {
              <h6 [class]="titleClass">
                <span [id]="titleId">{{ title() }}</span>
              </h6>
            }
            @default {
              <h2 [class]="titleClass">
                <span [id]="titleId">{{ title() }}</span>
              </h2>
            }
          }
          @if (unread() !== "") {
            <span
              uioBlockUnreadCount
              class="block-activity-feed__count"
              [count]="unreadCount()!"
              [label]="unread()"
              [srClass]="'block-activity-feed__sr'"
            ></span>
          }
        </div>
        @if (description() != null) {
          <p class="block-activity-feed__description text-default-body-medium">
            {{ description() }}
          </p>
        }
      </div>
      @if (markAll() || actions()) {
        <div class="block-activity-feed__actions">
          @if (markAll()) {
            <button
              uioButton
              class="block-activity-feed__mark-read"
              [intent]="'ghost'"
              [size]="'sm'"
              (click)="onMarkAllRead($event)"
            >
              {{ markAllReadLabel() }}
            </button>
          }
          <ng-content select="[uioActivityFeedActions]" />
        </div>
      }
    </div>
    <div class="block-activity-feed__body" [attr.aria-busy]="loading() ? 'true' : null">
      @for (group of groupEntries(); track group.id) {
        @if (group.title == null) {
          <div class="block-activity-feed__ungrouped">
            <ng-container
              [ngTemplateOutlet]="list"
              [ngTemplateOutletContext]="{ $implicit: group }"
            />
          </div>
        } @else {
          <section class="block-activity-feed__group" [attr.aria-labelledby]="group.headingId">
            @switch (groupLevel()) {
              @case (1) {
                <h1 [id]="group.headingId" [class]="groupTitleClass">{{ group.title }}</h1>
              }
              @case (2) {
                <h2 [id]="group.headingId" [class]="groupTitleClass">{{ group.title }}</h2>
              }
              @case (4) {
                <h4 [id]="group.headingId" [class]="groupTitleClass">{{ group.title }}</h4>
              }
              @case (5) {
                <h5 [id]="group.headingId" [class]="groupTitleClass">{{ group.title }}</h5>
              }
              @case (6) {
                <h6 [id]="group.headingId" [class]="groupTitleClass">{{ group.title }}</h6>
              }
              @default {
                <h3 [id]="group.headingId" [class]="groupTitleClass">{{ group.title }}</h3>
              }
            }
            <ng-container
              [ngTemplateOutlet]="list"
              [ngTemplateOutletContext]="{ $implicit: group }"
            />
          </section>
        }
      }
      @if (loading()) {
        <div class="block-activity-feed__loading">
          @for (row of skeletonRows; track row) {
            <div class="block-activity-feed__skeleton">
              <span uioSkeleton [variant]="'circle'" [width]="32" [height]="32"></span>
              <div uioSkeletonGroup [variant]="'text'" [lines]="2"></div>
            </div>
          }
        </div>
      }
      @if (count() === 0 && !loading() && empty()) {
        <div class="block-activity-feed__empty">
          <ng-content select="[uioActivityFeedEmpty]" />
        </div>
      }
    </div>
    @if (footer()) {
      <div class="block-activity-feed__footer">
        <ng-content select="[uioActivityFeedFooter]" />
      </div>
    }

    <ng-template #list let-group>
      <ul class="block-activity-feed__list">
        @for (entry of group.items; track entry.item.id) {
          <li [class]="entry.itemClass">
            @if (entry.marker === "avatar" && entry.item.actor != null) {
              <div class="block-activity-feed__media">
                <div
                  uioBlockPersonAvatar
                  [name]="entry.item.actor.name"
                  [src]="entry.item.actor.avatar"
                ></div>
              </div>
            }
            @if (entry.marker === "icon" && entry.item.icon != null) {
              <div
                [class]="
                  variant() === 'timeline' ? 'block-timeline__marker' : 'block-activity-feed__media'
                "
              >
                <span
                  uioFeaturedIcon
                  [icon]="entry.item.icon"
                  [size]="'sm'"
                  [variant]="entry.tone"
                ></span>
              </div>
            }
            @if (entry.marker === "dot") {
              <div class="block-timeline__marker">
                <span
                  [class]="'block-timeline__dot block-activity-feed__dot--' + entry.tone"
                ></span>
              </div>
            }
            <div class="block-activity-feed__content">
              <p class="block-activity-feed__text text-default-body-medium">
                @if (entry.link; as link) {
                  <ng-container
                    [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                    [ngTemplateOutletContext]="{ $implicit: link.link }"
                    [ngTemplateOutletInjector]="link.injector"
                  />
                } @else {
                  {{ entry.item.text }}
                }
              </p>
              @if (entry.item.detail != null) {
                <p class="block-activity-feed__detail text-default-body-small">
                  {{ entry.item.detail }}
                </p>
              }
              <time
                class="block-activity-feed__date text-default-body-small"
                [attr.datetime]="entry.item.dateTime ?? null"
                >{{ entry.item.date }}</time
              >
            </div>
            @if (entry.item.unread) {
              <span class="block-activity-feed__unread"
                ><span class="block-activity-feed__sr">{{ unreadLabel() }}</span></span
              >
            }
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
  `,
  host: {
    "[class]": "hostClass()",
    "[attr.aria-labelledby]": "labelledBy()",
    "[attr.title]": "null",
  },
})
export class UioActivityFeed {
  /** The feed's title, an `<h2>` unless `headingLevel` says otherwise. */
  readonly title = input.required<string>();
  /** The title's heading level; a group's heading is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** A line under the title. */
  readonly description = input<string | undefined>(undefined);
  /**
   * `feed` sets each item beside its actor's avatar or its icon; `timeline`
   * strings them along a line of dots and icons. Defaults to `feed`.
   */
  readonly variant = input<BlockActivityFeedVariant>("feed");
  /** The items in titled groups, such as days. Give this or `items`. */
  readonly groups = input<readonly ActivityFeedGroup[] | undefined>(undefined);
  /** The items as one list, without headings. Give this or `groups`. */
  readonly items = input<readonly ActivityFeedItem[] | undefined>(undefined);
  /** The hidden word said for an unread item. Defaults to "Unread". */
  readonly unreadLabel = input<string>(ACTIVITY_FEED_LABELS.unread);
  /**
   * How many are unread, for the count beside the title (shown only above 0).
   * Given, it also decides whether anything is unread.
   */
  readonly unreadCount = input<number | undefined>(undefined);
  /** The count's words, `{count}` standing for the number. Defaults to "Unread: {count}". */
  readonly unreadCountLabel = input<string>(ACTIVITY_FEED_LABELS.unreadCount);
  /** Mark all read's text: the button shows with it while anything is unread. */
  readonly markAllReadLabel = input<string | undefined>(undefined);
  /**
   * Whether an item without an `href` is a button that reports
   * `(itemActivate)`. Angular can't tell whether an output is listened to, so
   * this stands for React's `onItemActivate` being given. Defaults to false.
   */
  readonly activatable = input(false, { transform: booleanAttribute });
  /** Draws three placeholder rows after the items and marks the body busy. Defaults to false. */
  readonly loading = input(false, { transform: booleanAttribute });

  /** Mark all read was pressed. */
  readonly markAllRead = output<void>();
  /** An item's link or button was pressed: its id. */
  readonly itemActivate = output<string>();

  protected readonly actions = contentChild(UioActivityFeedActions);
  protected readonly empty = contentChild(UioActivityFeedEmpty);
  protected readonly footer = contentChild(UioActivityFeedFooter);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  /** The title's id, which names the feed; a group heading's is it with `-group-<n>`. */
  protected readonly titleId = `block:${nextMachineId()}:title`;
  protected readonly titleClass = "block-activity-feed__title text-strong-heading-small";
  protected readonly groupTitleClass = "block-activity-feed__group-title text-emphasis-body-small";
  protected readonly skeletonRows = Array.from(
    { length: ACTIVITY_FEED_SKELETON_ROWS },
    (_, index) => index,
  );

  private readonly lists = computed(() => activityFeedGroups(this.groups(), this.items()));
  protected readonly count = computed(() => activityItemCount(this.lists()));
  protected readonly markAll = computed(
    () => this.markAllReadLabel() != null && activityHasUnread(this.lists(), this.unreadCount()),
  );
  protected readonly groupLevel = computed(() => blockHeadingLevelBelow(this.headingLevel()));
  protected readonly unread = computed(() =>
    activityUnreadCountLabel(this.unreadCountLabel(), this.unreadCount()),
  );

  /** Each group and its items; an item's link or button is kept by the item's id, as it is tracked. */
  protected readonly groupEntries = blockLinkList<GroupEntry[]>(this.injector, (entry) => {
    const variant = this.variant();
    const activatable = this.activatable();
    return this.lists().map((group, index) => ({
      id: group.id,
      title: group.title,
      headingId: `${this.titleId}-group-${index}`,
      items: group.items.map((item) => {
        const target = activityItemTarget(item, activatable);
        const activate = activatable ? () => this.itemActivate.emit(item.id) : undefined;
        return {
          item,
          marker: activityItemMarker(variant, item),
          tone: activityItemTone(item),
          itemClass: cx(
            "block-activity-feed__item",
            item.unread && "block-activity-feed__item--unread",
            target !== "none" && "block-activity-feed__item--linked",
          ),
          link:
            target === "none"
              ? undefined
              : entry(
                  item.id,
                  { label: item.text, href: item.href, onClick: activate },
                  { className: "block-activity-feed__link" },
                ),
        };
      }),
    }));
  });

  protected readonly hostClass = computed(() =>
    blockActivityFeedStyles({ variant: this.variant() }),
  );

  /** Whether mark all read had focus when pressed, so focus can move on once it leaves. */
  private markedAll = false;

  constructor() {
    // Mark all read leaves once nothing is unread. If focus left with it, it
    // moves to the first item's link or button, else stays with the page.
    effect(() => {
      const shown = this.markAll();
      untracked(() => {
        if (shown || !this.markedAll) return;
        this.markedAll = false;
        afterNextRender(
          () => this.hostElement.querySelector<HTMLElement>(".block-activity-feed__link")?.focus(),
          { injector: this.injector },
        );
      });
    });
  }

  protected labelledBy(): string | null {
    return blockLabelledBy(this.hostElement, this.titleId);
  }

  protected onMarkAllRead(event: Event): void {
    const button = event.currentTarget as HTMLElement;
    this.markedAll = button === button.ownerDocument.activeElement;
    this.markAllRead.emit();
  }
}
