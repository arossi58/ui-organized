import type { EventCalendarEvent } from "../../types.js";

/** What every view needs to draw an event and a day. */
export interface CalendarShared {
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
  /** The caller's `event-content` slot, given `{ event }`. */
  eventContent?: (scope: { event: EventCalendarEvent }) => unknown;
}
