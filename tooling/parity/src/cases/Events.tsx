import type { ComponentType } from "react";
import { Events as REvents } from "@ui-organized/react-blocks";
import EventsFixture from "../fixtures/EventsFixture.svelte";
import VueEventsFixture from "../fixtures/vue/EventsFixture.vue";
import { EVENTS_CASES } from "../../browser/fixtures/blockEvents.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** What is coming up, as rows or cards. `slots`: see blockEvents.ts. */
const spec: ParitySpec = {
  component: "Events",
  react: ({ slots, ...p }) => <REvents {...(p as any)} {...slotProps(slots)} />,
  svelte: EventsFixture as unknown as ComponentType<any>,
  vue: VueEventsFixture as unknown as ComponentType<any>,
  cases: EVENTS_CASES,
};

export default spec;
