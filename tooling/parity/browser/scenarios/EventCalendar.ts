import { CLICKED, part, type BrowserScenario } from "./scenario.js";
import { EVENT_CALENDAR_CASES } from "../fixtures/blockEventCalendar.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/** A view's segment, as in SegmentedControl.ts. */
const segment = (value: string) => `${part("segment-group", "item")}[id$=":radio:${value}"]`;

const DEFAULT = propsOf(EVENT_CALENDAR_CASES, "default");
const TODAY = propsOf(EVENT_CALENDAR_CASES, "today");
const MORE = propsOf(EVENT_CALENDAR_CASES, "maxEventsPerDay/1");

/**
 * The live region is filled after a move, never on mount, and every move waits
 * for it, a change of view included. React fills it in an effect, one render
 * after the move itself, so a scenario that waits only for the new view can
 * capture React's region still empty while the other three have the range.
 */
const ANNOUNCED = ".block-event-calendar__status:not(:empty)";

/**
 * Every case once mounted, a few again under rtl, then the moves: Next and
 * Previous by pointer and by keyboard (each says the range in the live
 * region), Today back from another month, a view chosen from the switch
 * (whose arrow keys reverse under rtl), and a day's more, which opens that
 * day and moves focus to the range heading. What the page hears is the ports'
 * unit tests' to check.
 */
const scenarios: BrowserScenario[] = [
  ...EVENT_CALENDAR_CASES.map(
    ({ name, props }): BrowserScenario => ({
      component: "EventCalendar",
      name,
      props,
      steps: [],
      regions: ["#mount"],
    }),
  ),
  ...["today", "view/week", "view/day", "view/agenda", "maxEventsPerDay/1"].map(
    (name): BrowserScenario => ({
      component: "EventCalendar",
      name: `rtl: ${name}`,
      dir: "rtl",
      props: propsOf(EVENT_CALENDAR_CASES, name),
      steps: [],
      regions: ["#mount"],
    }),
  ),
  {
    component: "EventCalendar",
    name: "next clicked",
    props: DEFAULT,
    steps: [
      { do: "click", target: ".block-event-calendar__next" },
      { do: "wait", target: ANNOUNCED },
    ],
    regions: ["#mount"],
  },
  {
    component: "EventCalendar",
    name: "previous by keyboard",
    props: DEFAULT,
    steps: [
      { do: "focus", target: ".block-event-calendar__previous" },
      { do: "press", key: "Enter" },
      { do: "wait", target: ANNOUNCED },
      { do: "awaitFocus", target: ".block-event-calendar__previous" },
    ],
    regions: ["#mount"],
  },
  {
    /** Away to January, where 2 December is not drawn, and back. */
    component: "EventCalendar",
    name: "today returns",
    props: TODAY,
    steps: [
      { do: "click", target: ".block-event-calendar__next" },
      { do: "wait", target: ANNOUNCED },
      { do: "click", target: ".block-event-calendar__today" },
      { do: "wait", target: ".block-event-calendar__cell[data-today]" },
    ],
    regions: ["#mount"],
  },
  {
    component: "EventCalendar",
    name: "week chosen",
    props: TODAY,
    steps: [
      { do: "click", target: segment("week") },
      { do: "wait", target: `${segment("week")}${CLICKED}` },
      { do: "wait", target: ".block-event-calendar--week" },
      { do: "wait", target: ANNOUNCED },
      { do: "awaitFocus", target: part("segment-group", "item") },
    ],
    regions: ["#mount"],
  },
  {
    component: "EventCalendar",
    name: "ArrowRight chooses the next view",
    props: DEFAULT,
    steps: [
      { do: "click", target: segment("month") },
      { do: "wait", target: `${segment("month")}[data-hover]` },
      { do: "awaitFocus", target: part("segment-group", "item") },
      { do: "press", key: "ArrowRight" },
      { do: "wait", target: ".block-event-calendar--week" },
      { do: "wait", target: ANNOUNCED },
    ],
    regions: ["#mount"],
  },
  {
    component: "EventCalendar",
    name: "rtl: ArrowLeft chooses the next view",
    dir: "rtl",
    props: DEFAULT,
    steps: [
      { do: "click", target: segment("month") },
      { do: "wait", target: `${segment("month")}[data-hover]` },
      { do: "awaitFocus", target: part("segment-group", "item") },
      { do: "press", key: "ArrowLeft" },
      { do: "wait", target: ".block-event-calendar--week" },
      { do: "wait", target: ANNOUNCED },
    ],
    regions: ["#mount"],
  },
  {
    /** The button pressed is gone, so focus lands on the range heading. */
    component: "EventCalendar",
    name: "more opens the day",
    props: MORE,
    steps: [
      { do: "click", target: ".block-event-calendar__more" },
      { do: "wait", target: ".block-event-calendar--day" },
      { do: "wait", target: ANNOUNCED },
      { do: "awaitFocus", target: ".block-event-calendar__range" },
    ],
    regions: ["#mount"],
  },
  {
    component: "EventCalendar",
    name: "rtl: more opens the day",
    dir: "rtl",
    props: MORE,
    steps: [
      { do: "click", target: ".block-event-calendar__more" },
      { do: "wait", target: ".block-event-calendar--day" },
      { do: "wait", target: ANNOUNCED },
      { do: "awaitFocus", target: ".block-event-calendar__range" },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;
