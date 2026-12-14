import {
  Component,
  Directive,
  Injector,
  computed,
  contentChild,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioCard,
  UioDescriptionList,
  UioDescriptionListItem,
  UioSectionHeaderActions,
} from "@ui-organized/angular";
import {
  blockGridStyles,
  blockLocationsStyles,
  cx,
  locationKey,
  locationsColumns,
  locationsGridded,
  resolveLocation,
  type BlockAlign,
  type BlockLocationsLayout,
  type BlockLocationsMapPosition,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import {
  UioBlockLink,
  UioBlockLinkButton,
  blockLinkEntries,
  type BlockLinkEntry,
} from "./block-link";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, Location } from "./types";

/** Locations' actions: buttons or links beside the heading. */
@Directive({ selector: "[uioLocationsActions]", standalone: true })
export class UioLocationsActions {}

/** Locations' map: your own map, set in a frame named by `mapLabel`. Without it there is no frame. */
@Directive({ selector: "[uioLocationsMap]", standalone: true })
export class UioLocationsMap {}

/** A place, with what the template needs worked out once. */
interface LocationEntry {
  key: string;
  location: Location;
  action: BlockLinkEntry | undefined;
}

/**
 * The places a business can be found: a card each, with its address, its
 * details and a link, beside or under a map the caller supplies.
 *
 * The places are a list, each named by a heading one level below the
 * section's, with its address in an `<address>`. The map's frame is a group
 * named by `mapLabel`. When `selectable`, each name is a toggle button
 * (`aria-pressed`) that says which place the map should show; the block marks
 * that place and leaves moving the map to the caller. The title names the
 * section, unless `aria-label` or `aria-labelledby` on the host does.
 *
 * `selected` is yours when you bind it: a press then only emits
 * `locationActivate`, and the selection moves when you move it. Unbound, the
 * block keeps it, starting from `defaultSelected`. Each place's action renders
 * as a link: give the block an `ng-template[uioBlockLink]` to render it as a
 * router link.
 *
 * ```html
 * <section uioLocations title="Our offices" [locations]="offices" selectable (locationActivate)="pan($event)">
 *   <div uioLocationsMap><my-map /></div>
 * </section>
 * ```
 */
@Component({
  selector: "[uioLocations]",
  standalone: true,
  imports: [
    BlockHeading,
    NgTemplateOutlet,
    UioBlockLinkButton,
    UioCard,
    UioDescriptionList,
    UioDescriptionListItem,
    UioSectionHeaderActions,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-locations__layout">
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
              <div uioSectionHeaderActions><ng-content select="[uioLocationsActions]" /></div>
            }
          </div>
        }
        <div class="block-locations__body">
          @if (map() && mapFirst()) {
            <ng-container [ngTemplateOutlet]="frame" />
          }
          <ul [class]="listClass()">
            @for (entry of entries(); track entry.key) {
              <li
                [class]="
                  chosen() === entry.key
                    ? 'block-location block-location--selected'
                    : 'block-location'
                "
              >
                <div uioCard [padding]="'none'" class="block-location__card">
                  <div class="block-location__body">
                    @switch (nameLevel()) {
                      @case (1) {
                        <h1 class="block-location__name text-strong-heading-small">
                          <ng-container
                            [ngTemplateOutlet]="name"
                            [ngTemplateOutletContext]="{ $implicit: entry }"
                          />
                        </h1>
                      }
                      @case (2) {
                        <h2 class="block-location__name text-strong-heading-small">
                          <ng-container
                            [ngTemplateOutlet]="name"
                            [ngTemplateOutletContext]="{ $implicit: entry }"
                          />
                        </h2>
                      }
                      @case (4) {
                        <h4 class="block-location__name text-strong-heading-small">
                          <ng-container
                            [ngTemplateOutlet]="name"
                            [ngTemplateOutletContext]="{ $implicit: entry }"
                          />
                        </h4>
                      }
                      @case (5) {
                        <h5 class="block-location__name text-strong-heading-small">
                          <ng-container
                            [ngTemplateOutlet]="name"
                            [ngTemplateOutletContext]="{ $implicit: entry }"
                          />
                        </h5>
                      }
                      @case (6) {
                        <h6 class="block-location__name text-strong-heading-small">
                          <ng-container
                            [ngTemplateOutlet]="name"
                            [ngTemplateOutletContext]="{ $implicit: entry }"
                          />
                        </h6>
                      }
                      @default {
                        <h3 class="block-location__name text-strong-heading-small">
                          <ng-container
                            [ngTemplateOutlet]="name"
                            [ngTemplateOutletContext]="{ $implicit: entry }"
                          />
                        </h3>
                      }
                    }
                    @if (entry.location.address?.length) {
                      <address class="block-location__address text-default-body-medium">
                        @for (line of entry.location.address; track $index) {
                          <span class="block-location__line">{{ line }}</span>
                        }
                      </address>
                    }
                    @if (entry.location.details?.length) {
                      <dl uioDescriptionList [size]="'sm'" class="block-location__details">
                        @for (detail of entry.location.details; track $index) {
                          <div uioDescriptionListItem [term]="detail.label">
                            @if (detail.href != null) {
                              <a class="block-location__detail-link" [attr.href]="detail.href">{{
                                detail.value
                              }}</a>
                            } @else {
                              {{ detail.value }}
                            }
                          </div>
                        }
                      </dl>
                    }
                    @if (entry.action; as link) {
                      <div class="block-location__action">
                        <ng-container
                          [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                          [ngTemplateOutletContext]="{ $implicit: link.link }"
                          [ngTemplateOutletInjector]="link.injector"
                        />
                      </div>
                    }
                  </div>
                </div>
              </li>
            }
          </ul>
          @if (map() && !mapFirst()) {
            <ng-container [ngTemplateOutlet]="frame" />
          }
        </div>
      </div>
    </div>

    <!-- The map sits before the list or after it, and an ng-content fills only one place. -->
    <ng-template #frame>
      <div class="block-locations__map" role="group" [attr.aria-label]="mapLabel()">
        <ng-content select="[uioLocationsMap]" />
      </div>
    </ng-template>

    <!-- A place's name: a toggle button when the places can be selected. -->
    <ng-template #name let-entry>
      @if (selectable()) {
        <button
          type="button"
          class="block-location__select"
          [attr.aria-pressed]="chosen() === entry.key ? 'true' : 'false'"
          (click)="activate(entry.key)"
        >
          {{ entry.location.name }}
        </button>
      } @else {
        {{ entry.location.name }}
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
export class UioLocations extends TitledBlockSection {
  /** A word or two above the title naming the section's topic, such as "Visit us". */
  readonly eyebrow = input<string | undefined>(undefined);
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise.
   * Without one there's no heading, and a place's name takes its level.
   */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; each place's name is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The places, in the order to show them. */
  readonly locations = input<readonly Location[]>([]);
  /**
   * `split` sets the places in a column beside the map from the `md`
   * breakpoint. `stacked` puts the map over a grid of them. Without a map the
   * places are a grid either way. Defaults to `split`.
   */
  readonly layout = input<BlockLocationsLayout>("split");
  /** `split` only: the side the map is on. Defaults to `end`. */
  readonly mapPosition = input<BlockLocationsMapPosition>("end");
  /**
   * Makes each place's name a toggle button that says which place the map
   * should show. Defaults to false.
   */
  readonly selectable = input(false);
  /**
   * The selected place's `id` (or its name, without one), or `null` for none.
   * Bound, it is yours: a press only emits `locationActivate`. A key no place
   * has selects nothing. Ignored unless `selectable`.
   */
  readonly selected = input<string | null | undefined>(undefined);
  /** The place selected at first while `selected` is unset. Defaults to `null`, none. */
  readonly defaultSelected = input<string | null>(null);
  /** The name of the map's frame. Defaults to "Map". */
  readonly mapLabel = input("Map");
  /** Whether the heading centres or starts at the edge. Defaults to `start`. */
  readonly align = input<BlockAlign>("start");

  /**
   * A place's name was pressed: its `id`, or its name without one. Emitted on
   * every press, including a press of the place already selected.
   */
  readonly locationActivate = output<string>();

  protected readonly actions = contentChild(UioLocationsActions);
  protected readonly map = contentChild(UioLocationsMap);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  private readonly injector = inject(Injector);

  /** The block's own selection, once a press has made one: until then, `defaultSelected`. */
  private readonly ownSelected = signal<string | null | undefined>(undefined);

  /** One level under the section's title, or the section's own level without one. */
  protected readonly nameLevel = computed(() =>
    this.title() != null ? Math.min(this.headingLevel() + 1, 6) : this.headingLevel(),
  );
  protected readonly mapFirst = computed(
    () => this.layout() === "stacked" || this.mapPosition() === "start",
  );

  protected readonly chosen = computed(() => {
    if (!this.selectable()) return null;
    const selected = this.selected();
    const own = this.ownSelected();
    return resolveLocation(
      this.locations(),
      selected !== undefined ? selected : own !== undefined ? own : this.defaultSelected(),
    );
  });

  protected readonly entries = computed<LocationEntry[]>(() =>
    this.locations().map((location) => ({
      key: locationKey(location),
      location,
      action: location.action
        ? blockLinkEntries([location.action], this.injector, { intent: "link" })[0]
        : undefined,
    })),
  );

  protected readonly listClass = computed(() =>
    cx(
      locationsGridded(this.layout(), this.map() != null) &&
        blockGridStyles({ columns: locationsColumns(this.locations().length), gap: "md" }),
      "block-locations__list",
    ),
  );

  protected activate(key: string): void {
    if (this.selected() === undefined) this.ownSelected.set(key);
    this.locationActivate.emit(key);
  }

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockLocationsStyles({
      layout: this.layout(),
      mapPosition: this.mapPosition(),
      align: this.align(),
      map: this.map() != null,
    });
  }
}
