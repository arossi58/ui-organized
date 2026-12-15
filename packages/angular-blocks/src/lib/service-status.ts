import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  computed,
  contentChild,
  inject,
  input,
  signal,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioIcon,
  UioSectionHeaderActions,
  UioTag,
  UioTooltip,
  internalGlyph as glyph,
} from "@ui-organized/angular";
import {
  SERVICE_STATES,
  SERVICE_STATE_ICONS,
  SERVICE_STATE_TONES,
  blockServiceOverallStyles,
  blockServiceStatusStyles,
  blockServiceSwatchStyles,
  blockServiceTickStyles,
  moveServiceTickFocus,
  serviceHeadingLevels,
  serviceLegendShown,
  serviceLegendStates,
  serviceTickIndex,
  serviceTickKey,
  serviceTickStop,
  type BlockIncidentData,
  type BlockServiceData,
  type BlockServiceState,
  type BlockUptimeTickData,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, ServiceStatusOverall } from "./types";

/** ServiceStatus's actions: "Subscribe to updates" beside the heading. Drawn only with a title. */
@Directive({ selector: "[uioServiceStatusActions]", standalone: true })
export class UioServiceStatusActions {}

/** What the incidents group says when there are none, such as "No incidents in the last 90 days." */
@Directive({ selector: "[uioServiceStatusNoIncidents]", standalone: true })
export class UioServiceStatusNoIncidents {}

/** Under everything: a link to the history, or how the figures are measured. */
@Directive({ selector: "[uioServiceStatusFooter]", standalone: true })
export class UioServiceStatusFooter {}

/** Each state's glyph, resolved once. */
const STATE_GLYPHS = Object.fromEntries(
  SERVICE_STATES.map((state) => [state, glyph(SERVICE_STATE_ICONS[state])]),
) as Record<BlockServiceState, ReturnType<typeof glyph>>;

/** A tick, with what the template needs worked out once. */
interface TickEntry {
  key: string;
  tick: BlockUptimeTickData;
  className: string;
}

/**
 * A service's history: a list of ticks, oldest first, each a button named by
 * its label with a Tooltip that says the same. Internal: not exported.
 *
 * The row is one tab stop, the newest tick, and the arrow keys, Home and End
 * move between the ticks it shows (a roving tabindex). The stop goes back to
 * the newest tick when focus leaves the row, so it is never one a narrower
 * row has hidden.
 *
 * A move leaves the tick it is on and arrives at the next a task later
 * (`moveServiceTickFocus`), so the Tooltip of the one arrived at opens. Focus
 * is on the page in between, which is not the row being left.
 */
@Component({
  selector: "ol[uioServiceStatusTicks]",
  standalone: true,
  imports: [UioTooltip],
  template: `
    @for (entry of entries(); track entry.key; let index = $index) {
      <li class="block-service-status__tick-item">
        <button
          type="button"
          [class]="entry.className"
          [attr.aria-label]="entry.tick.label"
          [attr.tabindex]="index === stop() ? 0 : -1"
          [uioTooltip]="entry.tick.label"
          [triggerClass]="false"
          (focus)="onTickFocus(index)"
        ></button>
      </li>
    }
  `,
  host: {
    class: "block-service-status__ticks",
    "[attr.aria-label]": "name()",
    "(keydown)": "move($event)",
    "(focusout)": "onFocusOut($event)",
  },
})
export class ServiceStatusTicks {
  /** The service's name, which names the list. */
  readonly name = input.required<string>();
  /** The ticks, oldest first. */
  readonly ticks = input.required<readonly BlockUptimeTickData[]>();

  private readonly list = inject<ElementRef<HTMLOListElement>>(ElementRef).nativeElement;

  protected readonly entries = computed<TickEntry[]>(() =>
    this.ticks().map((tick, index) => ({
      key: serviceTickKey(tick, index),
      tick,
      className: blockServiceTickStyles({ state: tick.state }),
    })),
  );

  /** The tick the reader last focused, while focus is in the row. */
  private readonly active = signal<number | null>(null);
  protected readonly stop = computed(() => serviceTickStop(this.ticks().length, this.active()));
  /** Cancels a move still waiting: set while one is, so the row keeps its stop meanwhile. */
  private moving: (() => void) | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.moving?.());
  }

  protected onTickFocus(index: number): void {
    this.moving = undefined;
    this.active.set(index);
  }

  protected onFocusOut(event: FocusEvent): void {
    if (this.moving || this.list.contains(event.relatedTarget as Node | null)) return;
    this.active.set(null);
  }

  protected move(event: KeyboardEvent): void {
    const list = this.list;
    const view = list.ownerDocument.defaultView;
    if (!view) return;
    const items = Array.from(list.children);
    const first = items.findIndex((item) => view.getComputedStyle(item).display !== "none");
    const dir = view.getComputedStyle(list).direction === "rtl" ? "rtl" : "ltr";
    const next = serviceTickIndex(event, this.stop(), this.ticks().length, dir, Math.max(first, 0));
    if (next == null) return;
    event.preventDefault();
    const to = items[next]?.querySelector<HTMLElement>("button");
    if (!to) return;
    this.active.set(next);
    this.moving?.();
    // Marked as moving before the blur, which the list hears at once.
    this.moving = () => {};
    this.moving = moveServiceTickFocus(list.ownerDocument.activeElement as HTMLElement | null, to);
  }
}

/** A group of incidents, as the template draws it. */
interface IncidentGroup {
  kind: "incidents" | "maintenance";
  title: string | undefined;
  items: readonly BlockIncidentData[];
  /** Whether the group has words for an empty list: the incidents' slot. */
  none: boolean;
  itemLevel: BlockHeadingLevel;
}

/**
 * The body of a public status page: an overall banner, each service with its
 * state and its history as a row of ticks, then incidents and planned
 * maintenance.
 *
 * A state is never shown by colour alone. Each service says its state in the
 * page's own words (`stateLabels`) in a Tag with an icon, each tick is named
 * by its label and says it again in a tooltip, and the legend puts a word
 * beside every tick colour. A row of ticks is one stop in the tab order, with
 * the arrow keys between its ticks. The block fetches nothing and works
 * nothing out: every state, figure and date arrives as data. The title names
 * the section, unless `aria-label` or `aria-labelledby` on the host does;
 * without a title, name it with `aria-label`.
 *
 * ```html
 * <section
 *   uioServiceStatus
 *   title="System status"
 *   [overall]="{ state: 'operational', title: 'All systems operational' }"
 *   [services]="services"
 *   [stateLabels]="labels"
 *   [incidents]="incidents"
 *   incidentsTitle="Past incidents"
 * >
 *   <p uioServiceStatusNoIncidents>No incidents in the last 90 days.</p>
 * </section>
 * ```
 */
@Component({
  selector: "[uioServiceStatus]",
  standalone: true,
  imports: [
    BlockHeading,
    NgTemplateOutlet,
    ServiceStatusTicks,
    UioIcon,
    UioSectionHeaderActions,
    UioTag,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-service-status__layout">
        @if (title() != null) {
          <div
            uioBlockHeading
            [size]="'lg'"
            [title]="title()!"
            [description]="description()"
            [headingLevel]="headingLevel()"
            [titleId]="titleId"
          >
            @if (actions()) {
              <div uioSectionHeaderActions>
                <ng-content select="[uioServiceStatusActions]" />
              </div>
            }
          </div>
        }
        @if (overall(); as banner) {
          <div [class]="overallClass()">
            <span class="block-service-status__overall-icon">
              <span uioIcon [name]="glyphs[banner.state]" [size]="24"></span>
            </span>
            <div class="block-service-status__overall-text">
              <p class="block-service-status__overall-title text-strong-heading-small">
                {{ banner.title }}
              </p>
              @if (banner.description != null) {
                <p class="block-service-status__overall-description text-default-body-medium">
                  {{ banner.description }}
                </p>
              }
            </div>
            @if (banner.updated != null) {
              <p class="block-service-status__updated text-default-body-small">
                <time [attr.datetime]="banner.updatedDateTime ?? null">{{ banner.updated }}</time>
              </p>
            }
          </div>
        }
        <div class="block-service-status__group block-service-status__group--services">
          @if (servicesTitle() != null) {
            <ng-container
              [ngTemplateOutlet]="heading"
              [ngTemplateOutletContext]="{
                $implicit: servicesTitle(),
                level: levels().group,
                cls: groupTitleClass,
              }"
            />
          }
          <ul class="block-service-status__services">
            @for (service of services(); track service.id) {
              <li class="block-service-status__service">
                <div class="block-service-status__service-head">
                  <div class="block-service-status__service-text">
                    <p class="block-service-status__service-name text-strong-body-large">
                      {{ service.name }}
                    </p>
                    @if (service.description != null) {
                      <p class="block-service-status__service-description text-default-body-small">
                        {{ service.description }}
                      </p>
                    }
                  </div>
                  <ng-container
                    [ngTemplateOutlet]="stateTag"
                    [ngTemplateOutletContext]="{ $implicit: service.state }"
                  />
                </div>
                @if (service.ticks?.length) {
                  <ol uioServiceStatusTicks [name]="service.name" [ticks]="service.ticks!"></ol>
                }
                @if (service.uptime != null) {
                  <p class="block-service-status__uptime text-default-body-small">
                    {{ service.uptime }}
                  </p>
                }
              </li>
            }
          </ul>
          @if (legendShown()) {
            <ul class="block-service-status__legend text-default-body-small">
              @for (entry of legendEntries(); track entry.state) {
                <li class="block-service-status__legend-item">
                  <span [class]="entry.className" aria-hidden="true"></span>{{ entry.label }}
                </li>
              }
            </ul>
          }
        </div>
        @for (group of groups(); track group.kind) {
          <div [class]="'block-service-status__group block-service-status__group--' + group.kind">
            @if (group.title != null) {
              <ng-container
                [ngTemplateOutlet]="heading"
                [ngTemplateOutletContext]="{
                  $implicit: group.title,
                  level: levels().group,
                  cls: groupTitleClass,
                }"
              />
            }
            @if (group.items.length > 0) {
              <ul class="block-service-status__incidents">
                @for (incident of group.items; track incident.id) {
                  <li>
                    <article class="block-service-status__incident">
                      <div class="block-service-status__incident-head">
                        <ng-container
                          [ngTemplateOutlet]="heading"
                          [ngTemplateOutletContext]="{
                            $implicit: incident.title,
                            level: group.itemLevel,
                            cls: incidentTitleClass,
                          }"
                        />
                        <div class="block-service-status__incident-tags">
                          <ng-container
                            [ngTemplateOutlet]="stateTag"
                            [ngTemplateOutletContext]="{ $implicit: incident.state }"
                          />
                          @if (incident.status != null) {
                            <span
                              uioTag
                              [variant]="'neutral'"
                              [appearance]="'outline'"
                              [size]="'sm'"
                              >{{ incident.status }}</span
                            >
                          }
                        </div>
                      </div>
                      @if (incident.services?.length) {
                        <p class="block-service-status__incident-services text-default-body-small">
                          {{ incident.services!.join(", ") }}
                        </p>
                      }
                      @if (incident.updates.length > 0) {
                        <!-- Timeline's entries: its list, marker and body. -->
                        <ol class="block-timeline__list">
                          @for (update of incident.updates; track $index) {
                            <li class="block-timeline__entry">
                              <div class="block-timeline__marker">
                                <span class="block-timeline__dot"></span>
                              </div>
                              <div class="block-timeline__body">
                                <time
                                  class="block-timeline__date text-emphasis-body-small"
                                  [attr.datetime]="update.dateTime ?? null"
                                  >{{ update.date }}</time
                                >
                                <p class="block-timeline__title text-strong-body-medium">
                                  {{ update.status }}
                                </p>
                                <p class="block-timeline__description text-default-body-medium">
                                  {{ update.text }}
                                </p>
                              </div>
                            </li>
                          }
                        </ol>
                      }
                    </article>
                  </li>
                }
              </ul>
            } @else {
              <div class="block-service-status__empty text-default-body-medium">
                <ng-content select="[uioServiceStatusNoIncidents]" />
              </div>
            }
          </div>
        }
        @if (footer()) {
          <div class="block-service-status__footer">
            <ng-content select="[uioServiceStatusFooter]" />
          </div>
        }
      </div>
    </div>

    <!-- A state in words, in its colour, beside its icon: never the colour alone. -->
    <ng-template #stateTag let-state>
      <span
        uioTag
        [variant]="tones[asState(state)]"
        [appearance]="'subtle'"
        [size]="'sm'"
        [icon]="glyphs[asState(state)]"
        >{{ stateLabels()[asState(state)] }}</span
      >
    </ng-template>

    <ng-template #heading let-text let-level="level" let-cls="cls">
      @switch (level) {
        @case (1) {
          <h1 [class]="cls">{{ text }}</h1>
        }
        @case (2) {
          <h2 [class]="cls">{{ text }}</h2>
        }
        @case (3) {
          <h3 [class]="cls">{{ text }}</h3>
        }
        @case (4) {
          <h4 [class]="cls">{{ text }}</h4>
        }
        @case (5) {
          <h5 [class]="cls">{{ text }}</h5>
        }
        @default {
          <h6 [class]="cls">{{ text }}</h6>
        }
      }
    </ng-template>
  `,
})
export class UioServiceStatus extends TitledBlockSection {
  /** The section's title, an `<h2>` unless `headingLevel` says otherwise. Without one there's no heading. */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; each group's title is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The banner: how everything together is doing, in the page's own words. */
  readonly overall = input<ServiceStatusOverall | undefined>(undefined);
  /** The services, in the order to show them. */
  readonly services = input.required<readonly BlockServiceData[]>();
  /** The heading over the services. */
  readonly servicesTitle = input<string | undefined>(undefined);
  /** The words for each state, shown in every Tag and in the legend. There are no defaults. */
  readonly stateLabels = input.required<Record<BlockServiceState, string>>();
  /** The legend's word for a tick with no data. Without it the legend leaves those out. */
  readonly noDataLabel = input<string | undefined>(undefined);
  /** Incidents, newest first. */
  readonly incidents = input<readonly BlockIncidentData[] | undefined>(undefined);
  /** The heading over the incidents. */
  readonly incidentsTitle = input<string | undefined>(undefined);
  /** Planned maintenance windows. None draws no group. */
  readonly maintenance = input<readonly BlockIncidentData[] | undefined>(undefined);
  /** The heading over the maintenance windows. */
  readonly maintenanceTitle = input<string | undefined>(undefined);
  /**
   * Whether the legend under the services shows. Defaults to showing whenever
   * a service has ticks; it never shows when none does.
   */
  readonly legend = input<boolean | undefined>(undefined);

  protected readonly actions = contentChild(UioServiceStatusActions);
  protected readonly noIncidents = contentChild(UioServiceStatusNoIncidents);
  protected readonly footer = contentChild(UioServiceStatusFooter);

  protected readonly glyphs = STATE_GLYPHS;
  protected readonly tones = SERVICE_STATE_TONES;
  /** The outlet's context is untyped: every caller passes a service state. */
  protected asState(state: unknown): BlockServiceState {
    return state as BlockServiceState;
  }
  protected readonly groupTitleClass =
    "block-service-status__group-title text-strong-heading-small";
  protected readonly incidentTitleClass =
    "block-service-status__incident-title text-strong-body-large";

  protected readonly levels = computed(() =>
    serviceHeadingLevels(this.headingLevel(), this.title() != null),
  );
  protected readonly overallClass = computed(() => {
    const banner = this.overall();
    return banner ? blockServiceOverallStyles({ tone: SERVICE_STATE_TONES[banner.state] }) : "";
  });
  protected readonly legendShown = computed(() =>
    serviceLegendShown(this.legend(), this.services()),
  );
  protected readonly legendEntries = computed(() =>
    serviceLegendStates(this.services(), this.noDataLabel() != null).map((state) => ({
      state,
      className: blockServiceSwatchStyles({ state }),
      label: state === "no-data" ? this.noDataLabel() : this.stateLabels()[state],
    })),
  );

  /** The incidents, when there are some or words for none, then the maintenance, when there is some. */
  protected readonly groups = computed<IncidentGroup[]>(() => {
    const levels = this.levels();
    const incidents = this.incidents() ?? [];
    const maintenance = this.maintenance() ?? [];
    const none = this.noIncidents() != null;
    const groups: IncidentGroup[] = [];
    if (incidents.length > 0 || none) {
      groups.push({
        kind: "incidents",
        title: this.incidentsTitle(),
        items: incidents,
        none,
        itemLevel: levels.incident(this.incidentsTitle() != null),
      });
    }
    if (maintenance.length > 0) {
      groups.push({
        kind: "maintenance",
        title: this.maintenanceTitle(),
        items: maintenance,
        none: false,
        itemLevel: levels.incident(this.maintenanceTitle() != null),
      });
    }
    return groups;
  });

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockServiceStatusStyles();
  }
}
