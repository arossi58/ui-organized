import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type {
  BlockCalendarEventData,
  BlockCalendarRange,
  BlockCalendarView,
  BlockCalendarWeekday,
} from "@ui-organized/blocks-core";

/** One event. Its text is plain strings: the title is part of its accessible name. */
export type EventCalendarEvent = BlockCalendarEventData;

/** The days an EventCalendar is showing, as `onRangeChange` reports them. */
export type EventCalendarRange = BlockCalendarRange;

/** A view: a month grid, a week or a day of hours, or a list by day. */
export type EventCalendarView = BlockCalendarView;

/** Where the calendar is anchored: held by the page (`date`) or by the calendar (`defaultDate`). One is required. */
export type EventCalendarDateProps =
  | {
      /** The day the view is anchored on (`YYYY-MM-DD`), when the page holds it. Pair it with `onDateChange`. */
      date: string;
      /** The day the calendar starts on, when it holds the date itself. */
      defaultDate?: string;
    }
  | {
      date?: undefined;
      defaultDate: string;
    };

export interface EventCalendarBaseProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** The calendar's name, as a heading at `headingLevel`. It also names the calendar, unless `aria-label` or `aria-labelledby` does. */
  title: ReactNode;
  /** The title's heading level. Defaults to 2. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Buttons at the end of the toolbar, such as New event. */
  actions?: ReactNode;

  /** The events, in any order. The calendar sorts its own copy for each day and never changes yours. */
  events: EventCalendarEvent[];

  /** The view shown, when the page holds it. Pair it with `onViewChange`. */
  view?: EventCalendarView;
  /** The view shown at first, when the calendar holds it. Defaults to `month`. */
  defaultView?: EventCalendarView;
  /** Runs with the view the reader picks, or `day` when they open a day's "more". */
  onViewChange?: (view: EventCalendarView) => void;
  /** The views the switch offers, in order. Defaults to all four. With one, there is no switch. */
  views?: EventCalendarView[];
  /** Each view's name on the switch. Visible copy, so required. */
  viewLabels: Record<EventCalendarView, string>;
  /** The view switch's accessible name. Defaults to "View". */
  viewLabel?: string;

  /** Runs with the day the reader moves to: Previous, Next, Today or a day's "more". */
  onDateChange?: (date: string) => void;
  /** Today (`YYYY-MM-DD`). The calendar never reads the clock: without it, no day is marked and there is no Today button. */
  today?: string;
  /** The time now (`HH:mm`), drawn as a line across `today` in the week and day views. */
  now?: string;
  /** Runs with the days shown once on mount, and again after every change of view or date. Load events from here. */
  onRangeChange?: (range: EventCalendarRange) => void;

  /** The Previous button's accessible name, such as "Previous month". */
  previousLabel: string;
  /** The Next button's accessible name. */
  nextLabel: string;
  /** The Today button's text. The button shows only when this and `today` are given. */
  todayLabel?: string;

  /** The heading over the view, from the days shown, such as "November 2026". */
  formatTitle: (range: EventCalendarRange) => string;
  /** A weekday's name: `short` over a column, `long` for its accessible name. */
  formatWeekday: (date: string, style: "short" | "long") => string;
  /** A full date, for accessible names and the agenda's headings, such as "Monday 30 November". */
  formatDay: (date: string) => string;
  /** A time: `HH:mm` in, such as "9:30 am" out. */
  formatTime: (time: string) => string;
  /** The number in a day's cell or column head. Defaults to the day of the month without a leading zero. */
  formatDayNumber?: (date: string) => string;

  /** The week's first day: 0 is Sunday, 6 Saturday. Defaults to 1, Monday. */
  weekStartsOn?: BlockCalendarWeekday;
  /** The first hour the week and day views show. Defaults to 7. Earlier events are clipped to the top, their real time in their name. */
  dayStartHour?: number;
  /** The hour the week and day views end at. Defaults to 19. */
  dayEndHour?: number;

  /** Runs with an event's id when it is pressed. Without it, events are not buttons. */
  onEventActivate?: (id: string) => void;
  /**
   * Runs when the reader presses an empty day (`YYYY-MM-DD`, in the month view)
   * or an hour (`YYYY-MM-DDTHH:mm`, in the week and day views), to add an event
   * there. Without it, days and hours are not buttons.
   */
  onSlotActivate?: (start: string) => void;
  /** Events a month cell lists before the rest fold into "more". Defaults to 3. */
  maxEventsPerDay?: number;
  /** The "more" button's text. `{count}` is how many are hidden. Defaults to "{count} more". */
  moreLabel?: string;
  /** Runs with the day whose "more" is pressed. Without it, the calendar opens that day in the day view. */
  onMoreActivate?: (date: string) => void;

  /** An event's accessible name. `{title}`, `{start}` and `{end}` are filled in. Defaults to "{title}, {start} to {end}". */
  eventLabel?: string;
  /** The words for all day: the week and day views' all-day row, and all-day events' names. Required when any event is all-day. */
  allDayLabel?: string;
  /** Said for a day with no events, and shown in an agenda with none. */
  noEventsLabel?: string;
  /** Said after an event's name on each day after its first. Defaults to "Continued". */
  continuedLabel?: string;

  /** Extra content inside an event, under its title, such as who is going. It is drawn, not read: the event's name says what it is. */
  eventContent?: (event: EventCalendarEvent) => ReactNode;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}

export type EventCalendarProps = EventCalendarBaseProps & EventCalendarDateProps;
