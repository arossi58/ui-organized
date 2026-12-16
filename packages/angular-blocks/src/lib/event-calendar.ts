import {
  Component,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioButton,
  UioSegmentedControl,
  internalGlyph as glyph,
  nextMachineId,
} from "@ui-organized/angular";
import {
  EVENT_CALENDAR_DEFAULTS,
  EVENT_CALENDAR_LABELS,
  EVENT_CALENDAR_VIEWS,
  blockEventCalendarStyles,
  blockHeadingLevelBelow,
  calendarAgendaDays,
  calendarColumns,
  calendarDatePart,
  calendarDayNumber,
  calendarEventName,
  calendarEventTime,
  calendarHours,
  calendarNowOffset,
  calendarRange,
  calendarSlot,
  calendarView,
  eventsOnDay,
  formatCalendarMore,
  hasAllDayEvents,
  layoutDay,
  monthCellEvents,
  monthGrid,
  sameMonth,
  shiftCalendarDate,
  type CalendarDayEvent,
} from "@ui-organized/blocks-core";
import { blockAnnouncement } from "./block-announce";
import { blockLabelledBy } from "./block-section";
import type {
  BlockHeadingLevel,
  EventCalendarEvent,
  EventCalendarEventContext,
  EventCalendarRange,
  EventCalendarView,
  EventCalendarWeekday,
} from "./types";

/** EventCalendar's actions, at the end of the toolbar: a "New event" button. */
@Directive({ selector: "[uioEventCalendarActions]", standalone: true })
export class UioEventCalendarActions {}

/**
 * What an event draws beside its title and time, such as its attendees: an
 * `ng-template` given the event as `let-event`. Decorative: it sits inside the
 * event's body, which is hidden from assistive technology, so the event's name
 * stays the one thing said. React's `eventContent`.
 *
 * ```html
 * <ng-template uioEventCalendarEventContent let-event>{{ owners[event.id] }}</ng-template>
 * ```
 */
@Directive({ selector: "ng-template[uioEventCalendarEventContent]", standalone: true })
export class UioEventCalendarEventContent {
  readonly template = inject<TemplateRef<EventCalendarEventContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: UioEventCalendarEventContent,
    context: unknown,
  ): context is EventCalendarEventContext {
    return true;
  }
}

/** One event as the template draws it. */
interface EventEntry {
  key: string;
  event: EventCalendarEvent;
  context: EventCalendarEventContext;
  name: string;
  time: string | undefined;
  description: string | undefined;
  allDay: boolean;
  continuesBefore: boolean;
  continuesAfter: boolean;
}

/** A month cell's date. */
interface DayEntry {
  day: string;
  today: boolean;
  said: string;
  number: string;
}

interface MonthCell extends DayEntry {
  outside: boolean;
  events: EventEntry[];
  more: string | undefined;
  moreDay: string;
}

interface MonthModel {
  weekdays: { day: string; short: string; long: string }[];
  weeks: { key: string; cells: MonthCell[] }[];
}

interface TimedEntry extends EventEntry {
  start: number;
  end: number;
  lane: number;
  lanes: number;
  clippedStart: boolean;
  clippedEnd: boolean;
}

interface TimeModel {
  days: number;
  hours: { hour: string; index: number; label: string }[];
  heads: { day: string; today: boolean; weekday: string; number: string }[];
  allDay: { day: string; label: string; events: EventEntry[] }[] | null;
  allDayLabel: string | undefined;
  columns: {
    day: string;
    label: string;
    today: boolean;
    slots: { hour: string; label: string; start: string }[] | null;
    timed: TimedEntry[];
    now: number | undefined;
  }[];
  noEventsLabel: string | undefined;
}

interface AgendaModel {
  days: { date: string; today: boolean; heading: string; events: EventEntry[] }[];
}

/**
 * A calendar of events: a month grid, a week or a day of hours, or an agenda
 * of the days that have events.
 *
 * It holds no events and reads no clock. The page passes the events, today's
 * date and the time now, and formats every date and time the reader sees
 * (`formatTitle`, `formatWeekday`, `formatDay`, `formatTime`); the calendar
 * places them. Moving between months, weeks and days, or switching the view,
 * is reported (`(dateChange)`, `(viewChange)`, `(rangeChange)`, the last once
 * on mount too) so the page can load what the new range needs.
 *
 * `view` and `date` are yours when you bind them, and stay where you hold them
 * until you answer the change; unbound, the block keeps them, starting from
 * `defaultView` and `defaultDate`.
 *
 * An event is a button when `activatable` is set, emitting `(eventActivate)`
 * with its id; a day's number (month) or each hour (week and day) is a button
 * when `slotsActivatable` is, emitting `(slotActivate)`. A day's "more" emits
 * `(moreActivate)`, and opens that day itself unless `moreOpensDay` is
 * `false`. Every event and every day button is in the tab order, row by row in
 * the month grid; there is no arrow-key grid navigation. The title names the
 * section, unless `aria-label` or `aria-labelledby` on the host does.
 *
 * ```html
 * <section
 *   uioEventCalendar
 *   title="Team calendar"
 *   [events]="events"
 *   defaultDate="2026-12-02"
 *   [viewLabels]="{ month: 'Month', week: 'Week', day: 'Day', agenda: 'Agenda' }"
 *   previousLabel="Previous"
 *   nextLabel="Next"
 *   [formatTitle]="formatTitle"
 *   [formatWeekday]="formatWeekday"
 *   [formatDay]="formatDay"
 *   [formatTime]="formatTime"
 *   (rangeChange)="load($event)"
 * ></section>
 * ```
 */
@Component({
  selector: "[uioEventCalendar]",
  standalone: true,
  imports: [NgTemplateOutlet, UioButton, UioSegmentedControl],
  template: `
    <div class="block-event-calendar__header">
      <div class="block-event-calendar__heading">
        <ng-container
          [ngTemplateOutlet]="heading"
          [ngTemplateOutletContext]="{
            level: headingLevel(),
            id: titleId,
            cls: titleClass,
            text: title(),
            current: false,
          }"
        />
        <p #range class="block-event-calendar__range text-strong-heading-small" tabindex="-1">
          {{ rangeTitle() }}
        </p>
      </div>
      <div class="block-event-calendar__toolbar">
        <div class="block-event-calendar__nav">
          @if (today() != null && todayLabel() != null) {
            <button
              uioButton
              class="block-event-calendar__today"
              [intent]="'secondary'"
              [size]="'sm'"
              (click)="goToToday()"
            >
              {{ todayLabel() }}
            </button>
          }
          <button
            uioButton
            class="block-event-calendar__previous"
            [intent]="'ghost'"
            [size]="'sm'"
            [icon]="previousIcon"
            [attr.aria-label]="previousLabel()"
            (click)="step(-1)"
          ></button>
          <button
            uioButton
            class="block-event-calendar__next"
            [intent]="'ghost'"
            [size]="'sm'"
            [icon]="nextIcon"
            [attr.aria-label]="nextLabel()"
            (click)="step(1)"
          ></button>
        </div>
        @if (offered().length > 1) {
          <div class="block-event-calendar__views">
            <div
              uioSegmentedControl
              [size]="'sm'"
              [aria-label]="viewLabel()"
              [items]="viewItems()"
              [value]="shown()"
              (valueChange)="$event !== undefined && chooseView($event)"
            ></div>
          </div>
        }
        @if (actions()) {
          <div class="block-event-calendar__actions">
            <ng-content select="[uioEventCalendarActions]" />
          </div>
        }
      </div>
    </div>
    <p class="block-event-calendar__status" role="status">{{ announcement() }}</p>
    <div class="block-event-calendar__body">
      @if (month(); as model) {
        <table class="block-event-calendar__month">
          <caption class="block-event-calendar__caption">
            {{
              rangeTitle()
            }}
          </caption>
          <thead>
            <tr>
              @for (weekday of model.weekdays; track weekday.day) {
                <th scope="col" class="block-event-calendar__weekday">
                  <span class="block-event-calendar__weekday-short" aria-hidden="true">{{
                    weekday.short
                  }}</span>
                  <span class="block-event-calendar__weekday-long">{{ weekday.long }}</span>
                </th>
              }
            </tr>
          </thead>
          <tbody>
            @for (week of model.weeks; track week.key) {
              <tr>
                @for (cell of week.cells; track cell.day) {
                  <td
                    class="block-event-calendar__cell"
                    [attr.data-outside]="cell.outside ? '' : null"
                    [attr.data-today]="cell.today ? '' : null"
                  >
                    <ng-container
                      [ngTemplateOutlet]="dayLabel"
                      [ngTemplateOutletContext]="{ $implicit: cell }"
                    />
                    @if (cell.events.length > 0) {
                      <ul class="block-event-calendar__events">
                        @for (entry of cell.events; track entry.key) {
                          <li class="block-event-calendar__item">
                            <ng-container
                              [ngTemplateOutlet]="eventTemplate"
                              [ngTemplateOutletContext]="{ $implicit: entry }"
                            />
                          </li>
                        }
                      </ul>
                    }
                    @if (cell.more != null) {
                      <button
                        type="button"
                        class="block-event-calendar__more"
                        (click)="openDay(cell.day)"
                      >
                        {{ cell.more
                        }}<span class="block-event-calendar__more-day">{{ cell.moreDay }}</span>
                      </button>
                    }
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
      } @else if (agenda(); as model) {
        @if (model.days.length > 0) {
          <ol class="block-event-calendar__agenda">
            @for (day of model.days; track day.date) {
              <li
                class="block-event-calendar__agenda-day"
                [attr.data-today]="day.today ? '' : null"
              >
                <ng-container
                  [ngTemplateOutlet]="heading"
                  [ngTemplateOutletContext]="{
                    level: subLevel(),
                    id: null,
                    cls: agendaDateClass,
                    text: day.heading,
                    current: day.today,
                  }"
                />
                <ul class="block-event-calendar__events">
                  @for (entry of day.events; track entry.key) {
                    <li class="block-event-calendar__item">
                      <ng-container
                        [ngTemplateOutlet]="eventTemplate"
                        [ngTemplateOutletContext]="{ $implicit: entry }"
                      />
                    </li>
                  }
                </ul>
              </li>
            }
          </ol>
        } @else if (noEventsLabel() != null) {
          <p class="block-event-calendar__agenda-empty text-default-body-medium">
            {{ noEventsLabel() }}
          </p>
        }
      } @else if (time(); as model) {
        <div class="block-event-calendar__scroller">
          <div
            class="block-event-calendar__grid"
            [style.--block-calendar-days]="model.days"
            [style.--block-calendar-hours]="model.hours.length"
          >
            <div class="block-event-calendar__columns-head" aria-hidden="true">
              <span class="block-event-calendar__corner"></span>
              @for (head of model.heads; track head.day) {
                <span
                  class="block-event-calendar__column-head"
                  [attr.data-today]="head.today ? '' : null"
                >
                  <span class="block-event-calendar__column-weekday">{{ head.weekday }}</span>
                  <span class="block-event-calendar__column-number">{{ head.number }}</span>
                </span>
              }
            </div>
            @if (model.allDay; as rows) {
              <div class="block-event-calendar__all-day">
                <span class="block-event-calendar__all-day-label" aria-hidden="true">{{
                  model.allDayLabel
                }}</span>
                @for (day of rows; track day.day) {
                  <div class="block-event-calendar__all-day-day">
                    @if (day.events.length > 0) {
                      <ul class="block-event-calendar__events" [attr.aria-label]="day.label">
                        @for (entry of day.events; track entry.key) {
                          <li class="block-event-calendar__item">
                            <ng-container
                              [ngTemplateOutlet]="eventTemplate"
                              [ngTemplateOutletContext]="{ $implicit: entry }"
                            />
                          </li>
                        }
                      </ul>
                    }
                  </div>
                }
              </div>
            }
            <div class="block-event-calendar__hours-body">
              <div class="block-event-calendar__hours" aria-hidden="true">
                @for (hour of model.hours; track hour.hour) {
                  <span
                    class="block-event-calendar__hour"
                    [style.--block-calendar-hour-index]="hour.index"
                    >{{ hour.label }}</span
                  >
                }
              </div>
              @for (column of model.columns; track column.day) {
                <div
                  role="group"
                  [attr.aria-label]="column.label"
                  [attr.aria-current]="column.today ? 'date' : null"
                  class="block-event-calendar__day-column"
                  [attr.data-today]="column.today ? '' : null"
                >
                  @if (column.slots; as slots) {
                    <div class="block-event-calendar__slots">
                      @for (slot of slots; track slot.hour) {
                        <button
                          type="button"
                          class="block-event-calendar__slot"
                          [attr.aria-label]="slot.label"
                          (click)="slotActivate.emit(slot.start)"
                        ></button>
                      }
                    </div>
                  }
                  @if (column.timed.length > 0) {
                    <ol class="block-event-calendar__timed">
                      @for (place of column.timed; track place.key) {
                        <li
                          class="block-event-calendar__timed-item"
                          [attr.data-clipped-start]="place.clippedStart ? '' : null"
                          [attr.data-clipped-end]="place.clippedEnd ? '' : null"
                          [style.--event-start]="place.start"
                          [style.--event-end]="place.end"
                          [style.--event-lane]="place.lane"
                          [style.--event-lanes]="place.lanes"
                        >
                          <ng-container
                            [ngTemplateOutlet]="eventTemplate"
                            [ngTemplateOutletContext]="{ $implicit: place }"
                          />
                        </li>
                      }
                    </ol>
                  } @else if (model.noEventsLabel != null) {
                    <p class="block-event-calendar__none">{{ model.noEventsLabel }}</p>
                  }
                  @if (column.now !== undefined) {
                    <span
                      class="block-event-calendar__now"
                      aria-hidden="true"
                      [style.--block-calendar-now]="column.now"
                    ></span>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      }
    </div>

    <ng-template #eventTemplate let-entry>
      @if (activatable()) {
        <button
          type="button"
          class="block-event-calendar__event"
          [attr.data-color]="entry.event.color"
          [attr.data-all-day]="entry.allDay ? '' : null"
          [attr.data-continues-before]="entry.continuesBefore ? '' : null"
          [attr.data-continues-after]="entry.continuesAfter ? '' : null"
          (click)="eventActivate.emit(entry.event.id)"
        >
          <ng-container
            [ngTemplateOutlet]="eventInside"
            [ngTemplateOutletContext]="{ $implicit: entry }"
          />
        </button>
      } @else {
        <div
          class="block-event-calendar__event"
          [attr.data-color]="entry.event.color"
          [attr.data-all-day]="entry.allDay ? '' : null"
          [attr.data-continues-before]="entry.continuesBefore ? '' : null"
          [attr.data-continues-after]="entry.continuesAfter ? '' : null"
        >
          <ng-container
            [ngTemplateOutlet]="eventInside"
            [ngTemplateOutletContext]="{ $implicit: entry }"
          />
        </div>
      }
    </ng-template>

    <ng-template #eventInside let-entry>
      <span class="block-event-calendar__event-name">{{ entry.name }}</span>
      <span class="block-event-calendar__event-body" aria-hidden="true">
        <span class="block-event-calendar__event-title">{{ entry.event.title }}</span>
        @if (entry.time != null) {
          <span class="block-event-calendar__event-time">{{ entry.time }}</span>
        }
        @if (entry.description != null) {
          <span class="block-event-calendar__event-description">{{ entry.description }}</span>
        }
        @if (eventContent(); as content) {
          <span class="block-event-calendar__event-extra"
            ><ng-container
              [ngTemplateOutlet]="content.template"
              [ngTemplateOutletContext]="entry.context"
          /></span>
        }
      </span>
    </ng-template>

    <ng-template #dayLabel let-cell>
      @if (slotsActivatable()) {
        <button
          type="button"
          class="block-event-calendar__day"
          [attr.aria-current]="cell.today ? 'date' : null"
          (click)="slotActivate.emit(cell.day)"
        >
          <span class="block-event-calendar__day-name">{{ cell.said }}</span>
          <span class="block-event-calendar__day-number" aria-hidden="true">{{ cell.number }}</span>
        </button>
      } @else {
        <span class="block-event-calendar__day" [attr.aria-current]="cell.today ? 'date' : null">
          <span class="block-event-calendar__day-name">{{ cell.said }}</span>
          <span class="block-event-calendar__day-number" aria-hidden="true">{{ cell.number }}</span>
        </span>
      }
    </ng-template>

    <ng-template
      #heading
      let-level="level"
      let-id="id"
      let-cls="cls"
      let-text="text"
      let-current="current"
    >
      @switch (level) {
        @case (1) {
          <h1 [attr.id]="id" [class]="cls" [attr.aria-current]="current ? 'date' : null">
            {{ text }}
          </h1>
        }
        @case (3) {
          <h3 [attr.id]="id" [class]="cls" [attr.aria-current]="current ? 'date' : null">
            {{ text }}
          </h3>
        }
        @case (4) {
          <h4 [attr.id]="id" [class]="cls" [attr.aria-current]="current ? 'date' : null">
            {{ text }}
          </h4>
        }
        @case (5) {
          <h5 [attr.id]="id" [class]="cls" [attr.aria-current]="current ? 'date' : null">
            {{ text }}
          </h5>
        }
        @case (6) {
          <h6 [attr.id]="id" [class]="cls" [attr.aria-current]="current ? 'date' : null">
            {{ text }}
          </h6>
        }
        @default {
          <h2 [attr.id]="id" [class]="cls" [attr.aria-current]="current ? 'date' : null">
            {{ text }}
          </h2>
        }
      }
    </ng-template>
  `,
  host: {
    "[class]": "hostClass()",
    "[attr.aria-labelledby]": "labelledBy()",
    "[attr.title]": "null",
  },
})
export class UioEventCalendar {
  /** The calendar's name, an `<h2>` unless `headingLevel` says otherwise. */
  readonly title = input.required<string>();
  /** The title's heading level; the agenda's dates are one below. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The events. The calendar draws the ones that fall in what it shows. */
  readonly events = input.required<readonly EventCalendarEvent[]>();
  /** The view shown. Bound, it is yours; unbound, the block keeps it. */
  readonly view = input<EventCalendarView | undefined>(undefined);
  /** The view shown at first while `view` is unset. Defaults to `month`. */
  readonly defaultView = input<EventCalendarView>("month");
  /**
   * The views the switch offers, in order. Defaults to all four (month, week,
   * day, agenda); one view draws no switch. A view not offered shows the first
   * that is.
   */
  readonly views = input<readonly EventCalendarView[]>(EVENT_CALENDAR_VIEWS);
  /** Each view's name in the switch. */
  readonly viewLabels = input.required<Record<EventCalendarView, string>>();
  /** The switch's accessible name. Defaults to "View". */
  readonly viewLabel = input<string>(EVENT_CALENDAR_LABELS.view);
  /** The day the view is anchored on, `YYYY-MM-DD`. Bound, it is yours; unbound, the block keeps it. */
  readonly date = input<string | undefined>(undefined);
  /** The day shown at first while `date` is unset. */
  readonly defaultDate = input<string | undefined>(undefined);
  /** Today, `YYYY-MM-DD`: marked in every view, and where the Today button goes. */
  readonly today = input<string | undefined>(undefined);
  /** The time now, `HH:mm`: a line across today in the week and day views. */
  readonly now = input<string | undefined>(undefined);
  /** The Previous button's accessible name. */
  readonly previousLabel = input.required<string>();
  /** The Next button's accessible name. */
  readonly nextLabel = input.required<string>();
  /** The Today button's text. No button without it, or without `today`. */
  readonly todayLabel = input<string | undefined>(undefined);
  /** The range's heading, and what the live region says after a move. */
  readonly formatTitle = input.required<(range: EventCalendarRange) => string>();
  /** A weekday's name, short (the month's columns) or long (said). */
  readonly formatWeekday = input.required<(date: string, style: "short" | "long") => string>();
  /** A day's full name, said wherever a day is named. */
  readonly formatDay = input.required<(date: string) => string>();
  /** A time, given as `HH:mm`. */
  readonly formatTime = input.required<(time: string) => string>();
  /** A day's number, drawn. Defaults to the day of the month. */
  readonly formatDayNumber = input<(date: string) => string>(calendarDayNumber);
  /** The first day of the week: 0 is Sunday. Defaults to 1, Monday. */
  readonly weekStartsOn = input<EventCalendarWeekday>(EVENT_CALENDAR_DEFAULTS.weekStartsOn);
  /** The first hour the week and day views draw. Defaults to 7. */
  readonly dayStartHour = input<number>(EVENT_CALENDAR_DEFAULTS.dayStartHour);
  /** The hour the week and day views end at. Defaults to 19. */
  readonly dayEndHour = input<number>(EVENT_CALENDAR_DEFAULTS.dayEndHour);
  /** Events are buttons, emitting `(eventActivate)`. React's `onEventActivate` being given. */
  readonly activatable = input(false, { transform: booleanAttribute });
  /**
   * A month's day numbers and the week and day views' hours are buttons,
   * emitting `(slotActivate)`. React's `onSlotActivate` being given.
   */
  readonly slotsActivatable = input(false, { transform: booleanAttribute });
  /** The most events a month cell draws before folding the rest into "more". Defaults to 3. */
  readonly maxEventsPerDay = input<number>(EVENT_CALENDAR_DEFAULTS.maxEventsPerDay);
  /** The "more" button's text, `{count}` standing for the number folded. Defaults to "{count} more". */
  readonly moreLabel = input<string>(EVENT_CALENDAR_LABELS.more);
  /**
   * Whether a day's "more" opens that day in the day view (when it is
   * offered), moving focus to the range heading. Defaults to `true`; `false`
   * leaves it to `(moreActivate)`, as React's `onMoreActivate` does.
   */
  readonly moreOpensDay = input(true, { transform: booleanAttribute });
  /** An event's name, `{title}`, `{start}` and `{end}`. Defaults to "{title}, {start} to {end}". */
  readonly eventLabel = input<string>(EVENT_CALENDAR_LABELS.event);
  /** The words for an all-day event, said and drawn. */
  readonly allDayLabel = input<string | undefined>(undefined);
  /** Said for a day with no events, and drawn in an empty day or agenda. */
  readonly noEventsLabel = input<string | undefined>(undefined);
  /** Said for the days after an event's first. Defaults to "Continued". */
  readonly continuedLabel = input<string>(EVENT_CALENDAR_LABELS.continued);

  /** The view changed: emitted only on a real change. */
  readonly viewChange = output<EventCalendarView>();
  /** The anchor day changed: emitted only on a real change. */
  readonly dateChange = output<string>();
  /** The range shown: once on mount, then after every change of it. */
  readonly rangeChange = output<EventCalendarRange>();
  /** An event was pressed (with `activatable`): its id. */
  readonly eventActivate = output<string>();
  /** A day (`YYYY-MM-DD`) or an hour (`YYYY-MM-DDTHH:mm`) was pressed (with `slotsActivatable`). */
  readonly slotActivate = output<string>();
  /** A day's "more" was pressed: the day. */
  readonly moreActivate = output<string>();

  protected readonly actions = contentChild(UioEventCalendarActions);
  protected readonly eventContent = contentChild(UioEventCalendarEventContent);
  private readonly segmented = viewChild(UioSegmentedControl);
  private readonly rangeElement = viewChild<ElementRef<HTMLElement>>("range");

  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  /** The title's id, which names the calendar. */
  protected readonly titleId = `block:${nextMachineId()}:title`;
  protected readonly titleClass = "block-event-calendar__title text-strong-body-large";
  protected readonly agendaDateClass = "block-event-calendar__agenda-date text-strong-body-medium";
  protected readonly previousIcon = glyph("chevron-left");
  protected readonly nextIcon = glyph("chevron-right");

  /** The block's own view and date, once moved: until then, the defaults. */
  private readonly ownView = signal<EventCalendarView | undefined>(undefined);
  private readonly ownDate = signal<string | undefined>(undefined);

  /** The views the switch offers: all four when given none. */
  protected readonly offered = computed<readonly EventCalendarView[]>(() => {
    const views = this.views();
    return views.length > 0 ? views : EVENT_CALENDAR_VIEWS;
  });
  protected readonly shown = computed(() => {
    return calendarView(this.view() ?? this.ownView() ?? this.defaultView(), [...this.views()]);
  });
  protected readonly anchor = computed(() => {
    return calendarDatePart(this.date() ?? this.ownDate() ?? this.defaultDate() ?? "");
  });
  protected readonly range = computed(() =>
    calendarRange(this.shown(), this.anchor(), this.weekStartsOn()),
  );
  private readonly rangeKey = computed(() => {
    const range = this.range();
    return `${range.view}|${range.date}|${range.start}|${range.end}`;
  });
  protected readonly rangeTitle = computed(() => this.formatTitle()(this.range()));
  /** The range's title, said after a move, never on the first render. */
  protected readonly announcement = blockAnnouncement(this.rangeKey, this.rangeTitle);
  protected readonly subLevel = computed(() => blockHeadingLevelBelow(this.headingLevel()));
  protected readonly viewItems = computed(() =>
    this.offered().map((value) => ({ value, label: this.viewLabels()[value] })),
  );
  protected readonly hostClass = computed(() => blockEventCalendarStyles({ view: this.shown() }));

  private readonly todayDate = computed(() => {
    const today = this.today();
    return today != null ? calendarDatePart(today) : undefined;
  });

  /** How an event is drawn: its name said, its title, time and description shown. */
  private entryOf(
    entry: CalendarDayEvent<EventCalendarEvent>,
    time: string | undefined,
    description: boolean,
  ): EventEntry {
    const { event } = entry;
    return {
      key: event.id,
      event,
      context: { $implicit: event },
      name: calendarEventName(entry, {
        eventLabel: this.eventLabel(),
        allDayLabel: this.allDayLabel(),
        continuedLabel: this.continuedLabel(),
        formatTime: this.formatTime(),
        formatDay: this.formatDay(),
      }),
      time,
      description: description ? event.description : undefined,
      allDay: entry.allDay,
      continuesBefore: entry.continuesBefore,
      continuesAfter: entry.continuesAfter,
    };
  }

  protected readonly month = computed<MonthModel | null>(() => {
    if (this.shown() !== "month") return null;
    const anchor = this.anchor();
    const weeks = monthGrid(anchor, this.weekStartsOn());
    const formatDay = this.formatDay();
    const formatWeekday = this.formatWeekday();
    const formatTime = this.formatTime();
    const formatDayNumber = this.formatDayNumber();
    const noEvents = this.noEventsLabel();
    const today = this.todayDate();
    const events = this.events();
    const max = this.maxEventsPerDay();
    const moreLabel = this.moreLabel();
    return {
      weekdays: weeks[0]!.map((day) => ({
        day,
        short: formatWeekday(day, "short"),
        long: formatWeekday(day, "long"),
      })),
      weeks: weeks.map((week) => ({
        key: week[0]!,
        cells: week.map((day): MonthCell => {
          const { shown, more } = monthCellEvents(events, day, max);
          return {
            day,
            today: day === today,
            said:
              shown.length === 0 && noEvents != null
                ? `${formatDay(day)}, ${noEvents}`
                : formatDay(day),
            number: formatDayNumber(day),
            outside: !sameMonth(day, anchor),
            events: shown.map((entry) =>
              this.entryOf(entry, calendarEventTime(entry, formatTime, "short"), false),
            ),
            more: more > 0 ? formatCalendarMore(moreLabel, more) : undefined,
            moreDay: `, ${formatDay(day)}`,
          };
        }),
      })),
    };
  });

  protected readonly agenda = computed<AgendaModel | null>(() => {
    if (this.shown() !== "agenda") return null;
    const today = this.todayDate();
    const formatTime = this.formatTime();
    const allDayLabel = this.allDayLabel();
    return {
      days: calendarAgendaDays(this.events(), this.range()).map(({ date, events }) => ({
        date,
        today: date === today,
        heading: this.formatDay()(date),
        events: events.map((entry) =>
          this.entryOf(
            entry,
            entry.allDay ? allDayLabel : calendarEventTime(entry, formatTime, "range"),
            true,
          ),
        ),
      })),
    };
  });

  protected readonly time = computed<TimeModel | null>(() => {
    const shown = this.shown();
    if (shown !== "week" && shown !== "day") return null;
    const days = calendarColumns(shown, this.anchor(), this.weekStartsOn());
    const startHour = this.dayStartHour();
    const endHour = this.dayEndHour();
    const hours = calendarHours(startHour, endHour);
    const events = this.events();
    const now = this.now();
    const nowAt = now != null ? calendarNowOffset(now, startHour, endHour) : undefined;
    const today = this.todayDate();
    const formatDay = this.formatDay();
    const formatTime = this.formatTime();
    const formatWeekday = this.formatWeekday();
    const formatDayNumber = this.formatDayNumber();
    const slots = this.slotsActivatable();
    return {
      days: days.length,
      hours: hours.map((hour, index) => ({ hour, index, label: formatTime(hour) })),
      heads: days.map((day) => ({
        day,
        today: day === today,
        weekday: formatWeekday(day, "short"),
        number: formatDayNumber(day),
      })),
      allDay: hasAllDayEvents(events, days)
        ? days.map((day) => ({
            day,
            label: formatDay(day),
            events: eventsOnDay(events, day)
              .filter((entry) => entry.allDay)
              .map((entry) => this.entryOf(entry, undefined, false)),
          }))
        : null,
      allDayLabel: this.allDayLabel(),
      columns: days.map((day) => ({
        day,
        label: formatDay(day),
        today: day === today,
        slots: slots
          ? hours.map((hour) => ({
              hour,
              label: `${formatDay(day)}, ${formatTime(hour)}`,
              start: calendarSlot(day, hour),
            }))
          : null,
        timed: layoutDay(events, day, startHour, endHour).map(
          (place): TimedEntry => ({
            ...this.entryOf(place, calendarEventTime(place, formatTime, "range"), true),
            start: place.start,
            end: place.end,
            lane: place.lane,
            lanes: place.lanes,
            clippedStart: place.clippedStart,
            clippedEnd: place.clippedEnd,
          }),
        ),
        now: day === today ? nowAt : undefined,
      })),
      noEventsLabel: this.noEventsLabel(),
    };
  });

  /** Set by a day's "more" when it moves the range: focus goes to the range heading. */
  private focusRange = false;

  constructor() {
    // Once on mount, then after each move: the page loads the events it needs.
    effect(() => {
      this.rangeKey();
      const range = this.range();
      untracked(() => this.rangeChange.emit(range));
    });
    // A day's "more" replaces the month with that day: the button pressed is
    // gone, so focus goes to the heading that names what is now shown.
    effect(() => {
      this.rangeKey();
      untracked(() => {
        if (!this.focusRange) return;
        this.focusRange = false;
        afterNextRender(() => this.rangeElement()?.nativeElement.focus(), {
          injector: this.injector,
        });
      });
    });
  }

  protected labelledBy(): string | null {
    return blockLabelledBy(this.hostElement, this.titleId);
  }

  private changeView(next: EventCalendarView): void {
    if (next === this.shown()) return;
    if (this.view() === undefined) this.ownView.set(next);
    this.viewChange.emit(next);
  }

  private changeDate(next: string): void {
    if (next === this.anchor()) return;
    if (this.date() === undefined) this.ownDate.set(next);
    this.dateChange.emit(next);
  }

  protected chooseView(next: string): void {
    this.changeView(next as EventCalendarView);
    // The SegmentedControl has moved itself. Where the view is the caller's
    // and didn't follow, put it back on the one shown, after it has drawn the
    // press, as DashboardPanel's range does.
    if (this.segmented()?.value() !== this.shown()) {
      afterNextRender(() => this.segmented()?.value.set(this.shown()), {
        injector: this.injector,
      });
    }
  }

  protected goToToday(): void {
    const today = this.today();
    if (today != null) this.changeDate(calendarDatePart(today));
  }

  protected step(by: number): void {
    this.changeDate(shiftCalendarDate(this.shown(), this.anchor(), by));
  }

  protected openDay(day: string): void {
    this.moreActivate.emit(day);
    if (!this.moreOpensDay()) return;
    const toDay = this.offered().includes("day") && this.shown() !== "day";
    // Only when the range moves: a flag left set would pull focus to the
    // heading on some later, unrelated move.
    if (!toDay && day === this.anchor()) return;
    this.focusRange = true;
    if (toDay) this.changeView("day");
    this.changeDate(day);
  }
}
