import {
  createElement,
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Button, SegmentedControl, internalGlyph as glyph } from "@ui-organized/react";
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
  cx,
  eventsOnDay,
  formatCalendarMore,
  hasAllDayEvents,
  layoutDay,
  monthCellEvents,
  monthGrid,
  sameMonth,
  shiftCalendarDate,
  type BlockHeadingLevel,
  type CalendarDayEvent,
} from "@ui-organized/blocks-core";
import { useAnnouncement } from "../../internal/announce.js";
import { renderHost } from "../../internal/host.js";
import type {
  EventCalendarEvent,
  EventCalendarProps,
  EventCalendarView,
} from "./EventCalendar.types.js";

/** What every view needs to draw an event and a day. */
interface Shared {
  formatDay: (date: string) => string;
  formatTime: (time: string) => string;
  formatWeekday: (date: string, style: "short" | "long") => string;
  formatDayNumber: (date: string) => string;
  eventLabel: string;
  allDayLabel?: string;
  noEventsLabel?: string;
  continuedLabel: string;
  today?: string;
  onEventActivate?: (id: string) => void;
  onSlotActivate?: (start: string) => void;
  eventContent?: (event: EventCalendarEvent) => ReactNode;
}

/**
 * A calendar of events: a month grid, a week or a day of hours, or an agenda
 * of the days that have events.
 *
 * It holds no events and reads no clock. The page passes the events, today's
 * date and the time now, and formats every date and time the reader sees;
 * the calendar places them. Moving between months, weeks and days, or
 * switching the view, is reported (`onDateChange`, `onViewChange`,
 * `onRangeChange`) so the page can load what the new range needs.
 *
 * Every event and every day button is in the tab order, row by row in the
 * month grid. There is no arrow-key grid navigation.
 */
export const EventCalendar = forwardRef<HTMLElement, EventCalendarProps>(function EventCalendar(
  {
    title,
    headingLevel = 2,
    actions,
    events,
    view,
    defaultView = "month",
    onViewChange,
    views = EVENT_CALENDAR_VIEWS as EventCalendarView[],
    viewLabels,
    viewLabel = EVENT_CALENDAR_LABELS.view,
    date,
    defaultDate,
    onDateChange,
    today,
    now,
    onRangeChange,
    previousLabel,
    nextLabel,
    todayLabel,
    formatTitle,
    formatWeekday,
    formatDay,
    formatTime,
    formatDayNumber = calendarDayNumber,
    weekStartsOn = EVENT_CALENDAR_DEFAULTS.weekStartsOn,
    dayStartHour = EVENT_CALENDAR_DEFAULTS.dayStartHour,
    dayEndHour = EVENT_CALENDAR_DEFAULTS.dayEndHour,
    onEventActivate,
    onSlotActivate,
    maxEventsPerDay = EVENT_CALENDAR_DEFAULTS.maxEventsPerDay,
    moreLabel = EVENT_CALENDAR_LABELS.more,
    onMoreActivate,
    eventLabel = EVENT_CALENDAR_LABELS.event,
    allDayLabel,
    noEventsLabel,
    continuedLabel = EVENT_CALENDAR_LABELS.continued,
    eventContent,
    render,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;

  // The views the switch offers: all four when given none, as `calendarView` reads it.
  const offered = views.length > 0 ? views : (EVENT_CALENDAR_VIEWS as EventCalendarView[]);
  const [ownView, setOwnView] = useState<EventCalendarView>(defaultView);
  const shown = calendarView(view ?? ownView, views);
  const [ownDate, setOwnDate] = useState(defaultDate);
  const anchor = calendarDatePart(date ?? ownDate ?? "");
  const range = calendarRange(shown, anchor, weekStartsOn);
  const rangeTitle = formatTitle(range);

  const changeView = (next: EventCalendarView) => {
    if (next === shown) return;
    if (view === undefined) setOwnView(next);
    onViewChange?.(next);
  };
  const changeDate = (next: string) => {
    if (next === anchor) return;
    if (date === undefined) setOwnDate(next);
    onDateChange?.(next);
  };

  // Once on mount, then after each move: the page loads the events it needs.
  const reportRange = useRef(onRangeChange);
  reportRange.current = onRangeChange;
  const rangeKey = `${range.view}|${range.date}|${range.start}|${range.end}`;
  useEffect(() => {
    reportRange.current?.(range);
    // `rangeKey` stands for `range`, which is a new object every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rangeKey]);

  // The range's title, said after a move, never on the first render.
  const announcement = useAnnouncement(rangeKey, rangeTitle);

  // A day's "more" replaces the month with that day: the button pressed is
  // gone, so focus goes to the heading that names what is now shown.
  const rangeRef = useRef<HTMLParagraphElement>(null);
  const focusRange = useRef(false);
  useEffect(() => {
    if (!focusRange.current) return;
    focusRange.current = false;
    rangeRef.current?.focus();
  }, [rangeKey]);

  const openDay = (day: string) => {
    if (onMoreActivate) {
      onMoreActivate(day);
      return;
    }
    const toDay = offered.includes("day") && shown !== "day";
    // Only when the range moves: a flag left set would pull focus to the
    // heading on some later, unrelated move.
    if (!toDay && day === anchor) return;
    focusRange.current = true;
    if (toDay) changeView("day");
    changeDate(day);
  };

  const shared: Shared = {
    formatDay,
    formatTime,
    formatWeekday,
    formatDayNumber,
    eventLabel,
    allDayLabel,
    noEventsLabel,
    continuedLabel,
    today,
    onEventActivate,
    onSlotActivate,
    eventContent,
  };
  const subLevel = blockHeadingLevelBelow(headingLevel);

  let body: ReactNode;
  if (shown === "month") {
    body = (
      <MonthView
        shared={shared}
        date={anchor}
        caption={rangeTitle}
        weekStartsOn={weekStartsOn}
        events={events}
        max={maxEventsPerDay}
        moreLabel={moreLabel}
        onMore={openDay}
      />
    );
  } else if (shown === "agenda") {
    body = <AgendaView shared={shared} events={events} range={range} level={subLevel} />;
  } else {
    body = (
      <TimeView
        shared={shared}
        days={calendarColumns(shown, anchor, weekStartsOn)}
        events={events}
        startHour={dayStartHour}
        endHour={dayEndHour}
        now={now}
      />
    );
  }

  return renderHost(
    "section",
    render,
    {
      "aria-labelledby": named ? undefined : titleId,
      ...props,
      className: cx(blockEventCalendarStyles({ view: shown }), className),
      ref: ref as never,
    },
    <>
      <div className="block-event-calendar__header">
        <div className="block-event-calendar__heading">
          {createElement(
            `h${headingLevel}`,
            { id: titleId, className: "block-event-calendar__title text-strong-body-large" },
            title,
          )}
          <p
            ref={rangeRef}
            className="block-event-calendar__range text-strong-heading-small"
            tabIndex={-1}
          >
            {rangeTitle}
          </p>
        </div>
        <div className="block-event-calendar__toolbar">
          <div className="block-event-calendar__nav">
            {today != null && todayLabel != null && (
              <Button
                className="block-event-calendar__today"
                intent="secondary"
                size="sm"
                onClick={() => changeDate(calendarDatePart(today))}
              >
                {todayLabel}
              </Button>
            )}
            <Button
              className="block-event-calendar__previous"
              intent="ghost"
              size="sm"
              icon={glyph("chevron-left")}
              aria-label={previousLabel}
              onClick={() => changeDate(shiftCalendarDate(shown, anchor, -1))}
            />
            <Button
              className="block-event-calendar__next"
              intent="ghost"
              size="sm"
              icon={glyph("chevron-right")}
              aria-label={nextLabel}
              onClick={() => changeDate(shiftCalendarDate(shown, anchor, 1))}
            />
          </div>
          {offered.length > 1 && (
            <div className="block-event-calendar__views">
              <SegmentedControl
                size="sm"
                aria-label={viewLabel}
                items={offered.map((value) => ({ value, label: viewLabels[value] }))}
                value={shown}
                onValueChange={(next) => changeView(next as EventCalendarView)}
              />
            </div>
          )}
          {actions != null && <div className="block-event-calendar__actions">{actions}</div>}
        </div>
      </div>
      <p className="block-event-calendar__status" role="status">
        {announcement}
      </p>
      <div className="block-event-calendar__body">{body}</div>
    </>,
  );
});

// ── An event ────────────────────────────────────────────────────────────────

/**
 * One event: a button when the page listens for `onEventActivate`, and a
 * plain box otherwise. Its name is said once, in a visually hidden span; what
 * is drawn (title, time, description, the page's extra) is hidden from
 * assistive technology, so nothing is read twice.
 */
function CalendarEvent({
  entry,
  shared,
  time,
  description,
  className,
  style,
}: {
  entry: CalendarDayEvent<EventCalendarEvent>;
  shared: Shared;
  time?: string;
  description?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const { event } = entry;
  const extra = shared.eventContent?.(event);
  const name = calendarEventName(entry, {
    eventLabel: shared.eventLabel,
    allDayLabel: shared.allDayLabel,
    continuedLabel: shared.continuedLabel,
    formatTime: shared.formatTime,
    formatDay: shared.formatDay,
  });
  const activate = shared.onEventActivate;
  return createElement(
    activate ? "button" : "div",
    {
      type: activate ? "button" : undefined,
      className: cx("block-event-calendar__event", className),
      style,
      "data-color": event.color,
      "data-all-day": entry.allDay ? "" : undefined,
      "data-continues-before": entry.continuesBefore ? "" : undefined,
      "data-continues-after": entry.continuesAfter ? "" : undefined,
      onClick: activate ? () => activate(event.id) : undefined,
    },
    <span className="block-event-calendar__event-name">{name}</span>,
    <span className="block-event-calendar__event-body" aria-hidden="true">
      <span className="block-event-calendar__event-title">{event.title}</span>
      {time != null && <span className="block-event-calendar__event-time">{time}</span>}
      {description && event.description != null && (
        <span className="block-event-calendar__event-description">{event.description}</span>
      )}
      {extra != null && extra !== false && (
        <span className="block-event-calendar__event-extra">{extra}</span>
      )}
    </span>,
  );
}

/**
 * A day's date: its full name said, its number drawn. A button that reports
 * the day when the page listens for `onSlotActivate`, and text otherwise.
 */
function DayLabel({
  day,
  shared,
  empty,
  className,
}: {
  day: string;
  shared: Shared;
  empty: boolean;
  className: string;
}) {
  const isToday = shared.today != null && calendarDatePart(shared.today) === day;
  const activate = shared.onSlotActivate;
  const said =
    empty && shared.noEventsLabel != null
      ? `${shared.formatDay(day)}, ${shared.noEventsLabel}`
      : shared.formatDay(day);
  return createElement(
    activate ? "button" : "span",
    {
      type: activate ? "button" : undefined,
      className,
      "aria-current": isToday ? "date" : undefined,
      onClick: activate ? () => activate(day) : undefined,
    },
    <span className="block-event-calendar__day-name">{said}</span>,
    <span className="block-event-calendar__day-number" aria-hidden="true">
      {shared.formatDayNumber(day)}
    </span>,
  );
}

// ── Month ───────────────────────────────────────────────────────────────────

function MonthView({
  shared,
  date,
  caption,
  weekStartsOn,
  events,
  max,
  moreLabel,
  onMore,
}: {
  shared: Shared;
  date: string;
  caption: string;
  weekStartsOn: number;
  events: EventCalendarEvent[];
  max: number;
  moreLabel: string;
  onMore: (day: string) => void;
}) {
  const weeks = monthGrid(date, weekStartsOn);
  return (
    <table className="block-event-calendar__month">
      <caption className="block-event-calendar__caption">{caption}</caption>
      <thead>
        <tr>
          {weeks[0]!.map((day) => (
            <th key={day} scope="col" className="block-event-calendar__weekday">
              <span className="block-event-calendar__weekday-short" aria-hidden="true">
                {shared.formatWeekday(day, "short")}
              </span>
              <span className="block-event-calendar__weekday-long">
                {shared.formatWeekday(day, "long")}
              </span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week) => (
          <tr key={week[0]}>
            {week.map((day) => {
              const { shown, more } = monthCellEvents(events, day, max);
              const isToday = shared.today != null && calendarDatePart(shared.today) === day;
              return (
                <td
                  key={day}
                  className="block-event-calendar__cell"
                  data-outside={sameMonth(day, date) ? undefined : ""}
                  data-today={isToday ? "" : undefined}
                >
                  <DayLabel
                    day={day}
                    shared={shared}
                    empty={shown.length === 0}
                    className="block-event-calendar__day"
                  />
                  {shown.length > 0 && (
                    <ul className="block-event-calendar__events">
                      {shown.map((entry) => (
                        <li key={entry.event.id} className="block-event-calendar__item">
                          <CalendarEvent
                            entry={entry}
                            shared={shared}
                            time={calendarEventTime(entry, shared.formatTime, "short")}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                  {more > 0 && (
                    <button
                      type="button"
                      className="block-event-calendar__more"
                      onClick={() => onMore(day)}
                    >
                      {formatCalendarMore(moreLabel, more)}
                      <span className="block-event-calendar__more-day">{`, ${shared.formatDay(day)}`}</span>
                    </button>
                  )}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ── Week and day ────────────────────────────────────────────────────────────

function TimeView({
  shared,
  days,
  events,
  startHour,
  endHour,
  now,
}: {
  shared: Shared;
  days: string[];
  events: EventCalendarEvent[];
  startHour: number;
  endHour: number;
  now?: string;
}) {
  const hours = calendarHours(startHour, endHour);
  const allDay = hasAllDayEvents(events, days);
  const nowAt = now != null ? calendarNowOffset(now, startHour, endHour) : undefined;
  const todayDate = shared.today != null ? calendarDatePart(shared.today) : undefined;
  const gridStyle = {
    "--block-calendar-days": days.length,
    "--block-calendar-hours": hours.length,
  } as CSSProperties;

  return (
    <div className="block-event-calendar__scroller">
      <div className="block-event-calendar__grid" style={gridStyle}>
        <div className="block-event-calendar__columns-head" aria-hidden="true">
          <span className="block-event-calendar__corner" />
          {days.map((day) => (
            <span
              key={day}
              className="block-event-calendar__column-head"
              data-today={day === todayDate ? "" : undefined}
            >
              <span className="block-event-calendar__column-weekday">
                {shared.formatWeekday(day, "short")}
              </span>
              <span className="block-event-calendar__column-number">
                {shared.formatDayNumber(day)}
              </span>
            </span>
          ))}
        </div>
        {allDay && (
          <div className="block-event-calendar__all-day">
            <span className="block-event-calendar__all-day-label" aria-hidden="true">
              {shared.allDayLabel}
            </span>
            {days.map((day) => {
              const entries = eventsOnDay(events, day).filter((entry) => entry.allDay);
              return (
                <div key={day} className="block-event-calendar__all-day-day">
                  {entries.length > 0 && (
                    <ul className="block-event-calendar__events" aria-label={shared.formatDay(day)}>
                      {entries.map((entry) => (
                        <li key={entry.event.id} className="block-event-calendar__item">
                          <CalendarEvent entry={entry} shared={shared} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <div className="block-event-calendar__hours-body">
          <div className="block-event-calendar__hours" aria-hidden="true">
            {hours.map((hour, index) => (
              <span
                key={hour}
                className="block-event-calendar__hour"
                style={{ "--block-calendar-hour-index": index } as CSSProperties}
              >
                {shared.formatTime(hour)}
              </span>
            ))}
          </div>
          {days.map((day) => {
            const placed = layoutDay(events, day, startHour, endHour);
            const isToday = day === todayDate;
            return (
              <div
                key={day}
                role="group"
                aria-label={shared.formatDay(day)}
                aria-current={isToday ? "date" : undefined}
                className="block-event-calendar__day-column"
                data-today={isToday ? "" : undefined}
              >
                {shared.onSlotActivate != null && (
                  <div className="block-event-calendar__slots">
                    {hours.map((hour) => (
                      <button
                        key={hour}
                        type="button"
                        className="block-event-calendar__slot"
                        aria-label={`${shared.formatDay(day)}, ${shared.formatTime(hour)}`}
                        onClick={() => shared.onSlotActivate!(calendarSlot(day, hour))}
                      />
                    ))}
                  </div>
                )}
                {placed.length > 0 ? (
                  <ol className="block-event-calendar__timed">
                    {placed.map((place) => (
                      <li
                        key={place.event.id}
                        className="block-event-calendar__timed-item"
                        data-clipped-start={place.clippedStart ? "" : undefined}
                        data-clipped-end={place.clippedEnd ? "" : undefined}
                        style={
                          {
                            "--event-start": place.start,
                            "--event-end": place.end,
                            "--event-lane": place.lane,
                            "--event-lanes": place.lanes,
                          } as CSSProperties
                        }
                      >
                        <CalendarEvent
                          entry={place}
                          shared={shared}
                          time={calendarEventTime(place, shared.formatTime, "range")}
                          description
                        />
                      </li>
                    ))}
                  </ol>
                ) : (
                  shared.noEventsLabel != null && (
                    <p className="block-event-calendar__none">{shared.noEventsLabel}</p>
                  )
                )}
                {isToday && nowAt !== undefined && (
                  <span
                    className="block-event-calendar__now"
                    aria-hidden="true"
                    style={{ "--block-calendar-now": nowAt } as CSSProperties}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Agenda ──────────────────────────────────────────────────────────────────

function AgendaView({
  shared,
  events,
  range,
  level,
}: {
  shared: Shared;
  events: EventCalendarEvent[];
  range: { start: string; end: string };
  level: BlockHeadingLevel;
}) {
  const days = calendarAgendaDays(events, range);
  const todayDate = shared.today != null ? calendarDatePart(shared.today) : undefined;
  if (days.length === 0) {
    return shared.noEventsLabel != null ? (
      <p className="block-event-calendar__agenda-empty text-default-body-medium">
        {shared.noEventsLabel}
      </p>
    ) : null;
  }
  return (
    <ol className="block-event-calendar__agenda">
      {days.map(({ date, events: entries }) => (
        <li
          key={date}
          className="block-event-calendar__agenda-day"
          data-today={date === todayDate ? "" : undefined}
        >
          {createElement(
            `h${level}`,
            {
              className: "block-event-calendar__agenda-date text-strong-body-medium",
              "aria-current": date === todayDate ? "date" : undefined,
            },
            shared.formatDay(date),
          )}
          <ul className="block-event-calendar__events">
            {entries.map((entry) => (
              <li key={entry.event.id} className="block-event-calendar__item">
                <CalendarEvent
                  entry={entry}
                  shared={shared}
                  time={
                    entry.allDay
                      ? shared.allDayLabel
                      : calendarEventTime(entry, shared.formatTime, "range")
                  }
                  description
                />
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}
