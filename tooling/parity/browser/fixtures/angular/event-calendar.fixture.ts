import { Component } from "@angular/core";
import {
  UioEventCalendar,
  UioEventCalendarActions,
  UioEventCalendarEventContent,
} from "@ui-organized/angular-blocks";
import {
  EVENT_CALENDAR_DEFAULTS,
  EVENT_CALENDAR_LABELS,
  EVENT_CALENDAR_VIEWS,
} from "@ui-organized/blocks-core";
// The chevrons resolve through the stub icon set.
import "./icons.js";
import { EVENT_CALENDAR_FORMATS } from "../blockEventCalendar.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, and `event`, which stands for the per-event
 * `ng-template[uioEventCalendarEventContent]`): see block-slots.ts. `as` is
 * the host element. `aria-label` goes on the host, where the block reads it.
 * `activatable` and `slotsActivatable` are the block's own inputs (React's
 * callbacks being given). The formatters are the cases' shared functions.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [UioEventCalendar, UioEventCalendarActions, UioEventCalendarEventContent],
  template: `
    @if (p["as"] === "div") {
      <div
        uioEventCalendar
        [attr.aria-label]="p['aria-label']"
        [title]="p['title']"
        [headingLevel]="p['headingLevel'] ?? 2"
        [events]="p['events']"
        [view]="p['view']"
        [defaultView]="p['defaultView'] ?? 'month'"
        [views]="p['views'] ?? allViews"
        [viewLabels]="p['viewLabels']"
        [viewLabel]="p['viewLabel'] ?? labels.view"
        [date]="p['date']"
        [defaultDate]="p['defaultDate']"
        [today]="p['today']"
        [now]="p['now']"
        [previousLabel]="p['previousLabel']"
        [nextLabel]="p['nextLabel']"
        [todayLabel]="p['todayLabel']"
        [formatTitle]="formats.formatTitle"
        [formatDay]="formats.formatDay"
        [formatWeekday]="formats.formatWeekday"
        [formatTime]="formats.formatTime"
        [weekStartsOn]="p['weekStartsOn'] ?? defaults.weekStartsOn"
        [dayStartHour]="p['dayStartHour'] ?? defaults.dayStartHour"
        [dayEndHour]="p['dayEndHour'] ?? defaults.dayEndHour"
        [maxEventsPerDay]="p['maxEventsPerDay'] ?? defaults.maxEventsPerDay"
        [moreLabel]="p['moreLabel'] ?? labels.more"
        [eventLabel]="p['eventLabel'] ?? labels.event"
        [allDayLabel]="p['allDayLabel']"
        [noEventsLabel]="p['noEventsLabel']"
        [continuedLabel]="p['continuedLabel'] ?? labels.continued"
        [activatable]="!!p['activatable']"
        [slotsActivatable]="!!p['slotsActivatable']"
      >
        @if (s["actions"] != null) {
          <div uioEventCalendarActions class="parity-slot" data-slot="actions">
            {{ s["actions"] }}
          </div>
        }
        @if (s["event"] != null) {
          <ng-template uioEventCalendarEventContent
            ><div class="parity-slot" data-slot="event">{{ s["event"] }}</div></ng-template
          >
        }
      </div>
    } @else {
      <section
        uioEventCalendar
        [attr.aria-label]="p['aria-label']"
        [title]="p['title']"
        [headingLevel]="p['headingLevel'] ?? 2"
        [events]="p['events']"
        [view]="p['view']"
        [defaultView]="p['defaultView'] ?? 'month'"
        [views]="p['views'] ?? allViews"
        [viewLabels]="p['viewLabels']"
        [viewLabel]="p['viewLabel'] ?? labels.view"
        [date]="p['date']"
        [defaultDate]="p['defaultDate']"
        [today]="p['today']"
        [now]="p['now']"
        [previousLabel]="p['previousLabel']"
        [nextLabel]="p['nextLabel']"
        [todayLabel]="p['todayLabel']"
        [formatTitle]="formats.formatTitle"
        [formatDay]="formats.formatDay"
        [formatWeekday]="formats.formatWeekday"
        [formatTime]="formats.formatTime"
        [weekStartsOn]="p['weekStartsOn'] ?? defaults.weekStartsOn"
        [dayStartHour]="p['dayStartHour'] ?? defaults.dayStartHour"
        [dayEndHour]="p['dayEndHour'] ?? defaults.dayEndHour"
        [maxEventsPerDay]="p['maxEventsPerDay'] ?? defaults.maxEventsPerDay"
        [moreLabel]="p['moreLabel'] ?? labels.more"
        [eventLabel]="p['eventLabel'] ?? labels.event"
        [allDayLabel]="p['allDayLabel']"
        [noEventsLabel]="p['noEventsLabel']"
        [continuedLabel]="p['continuedLabel'] ?? labels.continued"
        [activatable]="!!p['activatable']"
        [slotsActivatable]="!!p['slotsActivatable']"
      >
        @if (s["actions"] != null) {
          <div uioEventCalendarActions class="parity-slot" data-slot="actions">
            {{ s["actions"] }}
          </div>
        }
        @if (s["event"] != null) {
          <ng-template uioEventCalendarEventContent
            ><div class="parity-slot" data-slot="event">{{ s["event"] }}</div></ng-template
          >
        }
      </section>
    }
  `,
})
export class EventCalendarFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
  protected readonly formats = EVENT_CALENDAR_FORMATS;
  protected readonly labels = EVENT_CALENDAR_LABELS;
  protected readonly defaults = EVENT_CALENDAR_DEFAULTS;
  protected readonly allViews = EVENT_CALENDAR_VIEWS;
}
