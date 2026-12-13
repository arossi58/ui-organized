import {
  Component,
  Directive,
  Injector,
  TemplateRef,
  computed,
  contentChild,
  inject,
  input,
  model,
  signal,
  viewChildren,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioAccordion,
  UioIcon,
  UioSectionHeaderActions,
  UioTabs,
  type AccordionItem,
  type TabItem,
} from "@ui-organized/angular";
import {
  blockFeatureTabsStyles,
  featureTabsIndex,
  featureTabsValue,
  type BlockAlign,
  type BlockFeatureTabsVariant,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import { BlockItemView, itemViews } from "./block-item-view";
import { UioBlockLink, UioBlockLinkButton, blockLinkEntries } from "./block-link";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, FeatureTabsItem, FeatureTabsItemContext } from "./types";

/** FeatureTabs' actions: buttons or links beside the heading. */
@Directive({ selector: "[uioFeatureTabsActions]", standalone: true })
export class UioFeatureTabsActions {}

/**
 * An item's media, drawn from the item's `media`: an `ng-template` given the
 * item as `let-item` and its place as `let-index="index"`. Only items with
 * `media` render it: in the item's panel, and in an accordion's side column
 * for the open item.
 *
 * ```html
 * <ng-template uioFeatureTabsItemMedia let-item>
 *   <img [src]="item.media" alt="" />
 * </ng-template>
 * ```
 */
@Directive({ selector: "ng-template[uioFeatureTabsItemMedia]", standalone: true })
export class UioFeatureTabsItemMedia {
  readonly template = inject<TemplateRef<FeatureTabsItemContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: UioFeatureTabsItemMedia,
    context: unknown,
  ): context is FeatureTabsItemContext {
    return true;
  }
}

/**
 * A heading over a product's features, one at a time: a row of tabs over a
 * panel of text and media, or an accordion beside the open feature's media.
 *
 * In `tabs`, each panel's title is a heading one level below the section's.
 * In `accordion`, each trigger sits in a heading at that level instead, and
 * one item is always open, so the media column always has something to show.
 * The title names the section, unless `aria-label` or `aria-labelledby` on
 * the host does. Item actions render as links: give the block an
 * `ng-template[uioBlockLink]` to render them as router links.
 *
 * `value` is two-way: unbound, the block keeps the selected item itself,
 * starting from `defaultValue`; `[(value)]` keeps it in yours.
 *
 * A tab's and a trigger's label is the item's `label`, with its `icon` before
 * it when it has one.
 *
 * ```html
 * <section uioFeatureTabs title="One place for the whole team" [items]="features">
 *   <ng-template uioFeatureTabsItemMedia let-item><img [src]="item.media" alt="" /></ng-template>
 * </section>
 * ```
 */
@Component({
  selector: "[uioFeatureTabs]",
  standalone: true,
  imports: [
    BlockHeading,
    BlockItemView,
    NgTemplateOutlet,
    UioAccordion,
    UioBlockLinkButton,
    UioIcon,
    UioSectionHeaderActions,
    UioTabs,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-feature-tabs__layout">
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
              <div uioSectionHeaderActions><ng-content select="[uioFeatureTabsActions]" /></div>
            }
          </div>
        }
        @if (variant() === "accordion") {
          <div class="block-feature-tabs__split">
            <!-- One template a panel, which the Accordion renders. -->
            @for (entry of entries(); track entry.key) {
              <ng-template [uioBlockItemView]="entry.key">
                <div class="block-feature-tabs__panel">
                  @if (entry.item.description != null) {
                    <p class="block-feature-tabs__description text-default-body-medium">
                      {{ entry.item.description }}
                    </p>
                  }
                  <ng-container
                    [ngTemplateOutlet]="action"
                    [ngTemplateOutletContext]="{ $implicit: entry }"
                  />
                  <ng-container
                    [ngTemplateOutlet]="media"
                    [ngTemplateOutletContext]="{ $implicit: entry }"
                  />
                </div>
              </ng-template>
            }
            <div
              uioAccordion
              class="block-feature-tabs__accordion"
              [size]="'lg'"
              [multiple]="false"
              [headingLevel]="triggerLevel()"
              [value]="openValue()"
              (valueChange)="onOpenChange($event)"
              [items]="accordionItems()"
            ></div>
            @if (hasMedia()) {
              <div class="block-feature-tabs__aside">
                <!-- Tracked by position, so the media is drawn afresh for each selection. -->
                @for (entry of selectedEntries(); track entry.key) {
                  <ng-container
                    [ngTemplateOutlet]="media"
                    [ngTemplateOutletContext]="{ $implicit: entry }"
                  />
                }
              </div>
            }
          </div>
        } @else {
          <!-- One template a panel, which the Tabs render. -->
          @for (entry of entries(); track entry.key) {
            <ng-template [uioBlockItemView]="entry.key">
              <div class="block-feature-tabs__panel">
                <div class="block-feature-tabs__text">
                  @if (entry.item.title != null) {
                    @switch (itemLevel()) {
                      @case (1) {
                        <h1 class="block-feature-tabs__title text-strong-heading-medium">
                          {{ entry.item.title }}
                        </h1>
                      }
                      @case (2) {
                        <h2 class="block-feature-tabs__title text-strong-heading-medium">
                          {{ entry.item.title }}
                        </h2>
                      }
                      @case (4) {
                        <h4 class="block-feature-tabs__title text-strong-heading-medium">
                          {{ entry.item.title }}
                        </h4>
                      }
                      @case (5) {
                        <h5 class="block-feature-tabs__title text-strong-heading-medium">
                          {{ entry.item.title }}
                        </h5>
                      }
                      @case (6) {
                        <h6 class="block-feature-tabs__title text-strong-heading-medium">
                          {{ entry.item.title }}
                        </h6>
                      }
                      @default {
                        <h3 class="block-feature-tabs__title text-strong-heading-medium">
                          {{ entry.item.title }}
                        </h3>
                      }
                    }
                  }
                  @if (entry.item.description != null) {
                    <p class="block-feature-tabs__description text-default-body-large">
                      {{ entry.item.description }}
                    </p>
                  }
                  <ng-container
                    [ngTemplateOutlet]="action"
                    [ngTemplateOutletContext]="{ $implicit: entry }"
                  />
                </div>
                <ng-container
                  [ngTemplateOutlet]="media"
                  [ngTemplateOutletContext]="{ $implicit: entry }"
                />
              </div>
            </ng-template>
          }
          <div
            uioTabs
            class="block-feature-tabs__tabs"
            [value]="selectedKey()"
            (valueChange)="select(+$event)"
            [tabs]="tabItems()"
          ></div>
        }
      </div>
    </div>

    <!-- One template a label: the item's icon before its text. -->
    @for (entry of entries(); track entry.key) {
      <ng-template [uioBlockItemView]="'label:' + entry.key">
        <span class="block-feature-tabs__label">
          @if (entry.item.icon; as icon) {
            <span uioIcon [name]="icon" [size]="20"></span>
          }
          {{ entry.item.label }}</span
        >
      </ng-template>
    }

    <!-- The item's link, under its description. -->
    <ng-template #action let-entry>
      @if (entry.action; as link) {
        <div class="block-feature-tabs__action">
          <ng-container
            [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
            [ngTemplateOutletContext]="{ $implicit: link.link }"
            [ngTemplateOutletInjector]="link.injector"
          />
        </div>
      }
    </ng-template>

    <ng-template #media let-entry>
      @if (entry.item.media != null && itemMedia(); as own) {
        <div class="block-feature-tabs__media">
          <ng-container [ngTemplateOutlet]="own.template" [ngTemplateOutletContext]="entry.media" />
        </div>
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
export class UioFeatureTabs extends TitledBlockSection {
  /** A word or two above the title naming the section's topic, such as "Features". */
  readonly eyebrow = input<string | undefined>(undefined);
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise.
   * Without one there's no heading, and the items' headings take its level.
   */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; each item's heading is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The features, in reading order. */
  readonly items = input<readonly FeatureTabsItem[]>([]);
  /**
   * `tabs` sets a row of tabs over one panel of text and media. `accordion`
   * sets an accordion of features beside the open one's media. Defaults to
   * `tabs`.
   */
  readonly variant = input<BlockFeatureTabsVariant>("tabs");
  /** Which side the media takes once the section is 45rem wide. Defaults to `end`. */
  readonly mediaPosition = input<"start" | "end">("end");
  /** Whether the heading and the tabs centre or start at the edge. Defaults to `start`. */
  readonly align = input<BlockAlign>("start");
  /**
   * The selected item's value: its `id`, or its label. Two-way: unbound, the
   * block keeps it, starting from `defaultValue`; `[(value)]` keeps it in
   * yours. A value no item has selects the first.
   */
  readonly value = model<string | undefined>(undefined);
  /** The item selected at first while `value` is unset. Defaults to the first. */
  readonly defaultValue = input<string | undefined>(undefined);

  protected readonly actions = contentChild(UioFeatureTabsActions);
  protected readonly itemMedia = contentChild(UioFeatureTabsItemMedia);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);
  private readonly views = viewChildren(BlockItemView);

  private readonly injector = inject(Injector);

  /** One level under the section's title, or the section's own level without one. */
  protected readonly itemLevel = computed(() =>
    this.title() != null ? Math.min(this.headingLevel() + 1, 6) : this.headingLevel(),
  );
  /**
   * Accordion's triggers sit in headings of level 2 to 6: under a level 1
   * section with no title, they stay at 2.
   */
  protected readonly triggerLevel = computed(
    () => Math.max(this.itemLevel(), 2) as 2 | 3 | 4 | 5 | 6,
  );

  /**
   * Each item with its key, its media's context and its action's link. The
   * block takes and reports items' values; the Tabs and the Accordion
   * underneath are keyed by position (blocks-core's feature-tabs.ts).
   */
  protected readonly entries = computed(() =>
    this.items().map((item, index) => ({
      key: String(index),
      item,
      media: { $implicit: item, index } satisfies FeatureTabsItemContext,
      action: item.action
        ? blockLinkEntries([item.action], this.injector, { intent: "link" })[0]
        : undefined,
    })),
  );
  private readonly values = computed(() => this.items().map(featureTabsValue));
  private readonly selected = computed(() =>
    featureTabsIndex(this.values(), this.value() ?? this.defaultValue()),
  );
  protected readonly selectedKey = computed(() => {
    const selected = this.selected();
    return selected === -1 ? undefined : String(selected);
  });
  /** The selected item alone, as a list an `@for` redraws when the selection moves. */
  protected readonly selectedEntries = computed(() => {
    const entry = this.entries()[this.selected()];
    return entry ? [entry] : [];
  });

  protected readonly hasMedia = computed(
    () => this.itemMedia() != null && this.items().some((item) => item.media != null),
  );

  protected readonly tabItems = computed<TabItem[]>(() => {
    const templates = itemViews(this.views);
    return this.entries().map((entry) => ({
      value: entry.key,
      label: templates.get(`label:${entry.key}`) ?? entry.item.label,
      content: templates.get(entry.key),
    }));
  });
  protected readonly accordionItems = computed<AccordionItem[]>(() => {
    const templates = itemViews(this.views);
    return this.entries().map((entry) => ({
      value: entry.key,
      title: templates.get(`label:${entry.key}`) ?? entry.item.label,
      content: templates.get(entry.key),
    }));
  });

  /** Bumped to hand the Accordion its value again after it closed its open item. */
  private readonly reasserted = signal(0);
  /**
   * The Accordion's open item: the selected one, always. A new list each time
   * it is asked for again, so the binding writes it over the Accordion's own.
   */
  protected readonly openValue = computed(() => {
    this.reasserted();
    const key = this.selectedKey();
    return key === undefined ? [] : [key];
  });

  protected select(index: number): void {
    const next = this.values()[index];
    if (next === undefined || index === this.selected()) return;
    this.value.set(next);
  }

  /**
   * Controlled, and never closed: closing the open item asks for no item at
   * all, which is refused by giving the Accordion its value back.
   */
  protected onOpenChange(open: readonly (string | number)[]): void {
    const next = open[0];
    if (next !== undefined) this.select(Number(next));
    else this.reasserted.update((count) => count + 1);
  }

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockFeatureTabsStyles({
      variant: this.variant(),
      mediaPosition: this.mediaPosition(),
      align: this.align(),
    });
  }
}
