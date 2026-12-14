import type { ComponentType } from "react";
import { EventCalendar as REventCalendar } from "@ui-organized/react-blocks";
import EventCalendarFixture from "../fixtures/EventCalendarFixture.svelte";
import VueEventCalendarFixture from "../fixtures/vue/EventCalendarFixture.vue";
// Icons are system glyphs, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import {
  EVENT_CALENDAR_CASES,
  EVENT_CALENDAR_FORMATS,
} from "../../browser/fixtures/blockEventCalendar.js";
import { hostElement, paritySlot, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

const ignore = () => {};

/**
 * A calendar of events. The formatters are blockEventCalendar.ts's, passed by
 * every fixture; `activatable` and `slotsActivatable` pass a callback that
 * does nothing. `slots` (`actions`, `event`): `event` stands for
 * `eventContent`, drawn the same for every event. `as` is React's `render`.
 */
const spec: ParitySpec = {
  component: "EventCalendar",
  react: ({ slots, as, activatable, slotsActivatable, ...p }) => {
    const { event, ...rest } = slots ?? {};
    return (
      <REventCalendar
        {...(p as any)}
        {...EVENT_CALENDAR_FORMATS}
        onEventActivate={activatable ? ignore : undefined}
        onSlotActivate={slotsActivatable ? ignore : undefined}
        eventContent={event !== undefined ? () => paritySlot("event", event) : undefined}
        render={hostElement(as)}
        {...slotProps(rest)}
      />
    );
  },
  svelte: EventCalendarFixture as unknown as ComponentType<any>,
  vue: VueEventCalendarFixture as unknown as ComponentType<any>,
  cases: EVENT_CALENDAR_CASES,
};

export default spec;
