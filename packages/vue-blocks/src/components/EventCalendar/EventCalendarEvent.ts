import { defineComponent, h, type PropType, type StyleValue, type VNode } from "vue";
import { calendarEventName, cx, type CalendarDayEvent } from "@ui-organized/blocks-core";
import { drawsSomething } from "../../internal/slots.js";
import type { EventCalendarEvent } from "../../types.js";
import type { CalendarShared } from "./shared.js";

/**
 * One event: a button when the page listens for `eventActivate`, and a plain
 * box otherwise. Its name is said once, in a visually hidden span; what is
 * drawn (title, time, description, the page's `event-content`) is hidden from
 * assistive technology, so nothing is read twice. A render function, because
 * whether the page's slot drew anything decides whether its wrapper is drawn.
 */
export default defineComponent({
  name: "EventCalendarEvent",
  props: {
    entry: { type: Object as PropType<CalendarDayEvent<EventCalendarEvent>>, required: true },
    shared: { type: Object as PropType<CalendarShared>, required: true },
    time: { type: String, default: undefined },
    description: { type: Boolean, default: false },
    extraClass: { type: String, default: undefined },
    extraStyle: { type: [Object, String] as PropType<StyleValue>, default: undefined },
  },
  setup(props) {
    return () => {
      const { entry, shared } = props;
      const { event } = entry;
      const extra = shared.eventContent?.({ event }) as VNode[] | undefined;
      const name = calendarEventName(entry, {
        eventLabel: shared.eventLabel,
        allDayLabel: shared.allDayLabel,
        continuedLabel: shared.continuedLabel,
        formatTime: shared.formatTime,
        formatDay: shared.formatDay,
      });
      const activate = shared.onEventActivate;
      return h(
        activate ? "button" : "div",
        {
          type: activate ? "button" : undefined,
          class: cx("block-event-calendar__event", props.extraClass),
          style: props.extraStyle,
          "data-color": event.color,
          "data-all-day": entry.allDay ? "" : undefined,
          "data-continues-before": entry.continuesBefore ? "" : undefined,
          "data-continues-after": entry.continuesAfter ? "" : undefined,
          onClick: activate ? () => activate(event.id) : undefined,
        },
        [
          h("span", { class: "block-event-calendar__event-name" }, name),
          h("span", { class: "block-event-calendar__event-body", "aria-hidden": "true" }, [
            h("span", { class: "block-event-calendar__event-title" }, event.title),
            props.time != null
              ? h("span", { class: "block-event-calendar__event-time" }, props.time)
              : null,
            props.description && event.description != null
              ? h("span", { class: "block-event-calendar__event-description" }, event.description)
              : null,
            drawsSomething(extra)
              ? h("span", { class: "block-event-calendar__event-extra" }, extra)
              : null,
          ]),
        ],
      );
    };
  },
});
