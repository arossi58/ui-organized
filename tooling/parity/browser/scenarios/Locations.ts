import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { LOCATIONS_CASES } from "../fixtures/blockLocations.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * Every case static, then the one state Locations has: the selected place,
 * moved by pressing a name with the pointer and with the keyboard, from
 * nothing selected and from a default. A controlled block stays where its
 * caller holds it. The rtl scenarios are the two sides a map can be on and a
 * selection, since the block's sides are logical and nothing in the markup
 * should change.
 */
/** The places by position: Harbour studio, Old Town office, Hillside workshop. */
const HARBOUR = 1;
const OLD_TOWN = 2;
const HILLSIDE = 3;
const name = (nth: number) => `.block-location:nth-child(${nth}) .block-location__select`;
const pressed = (nth: number) => `${name(nth)}[aria-pressed="true"]`;
const unpressed = (nth: number) => `${name(nth)}[aria-pressed="false"]`;
/** The place's own `<li>`, marked selected. */
const selected = (nth: number) => `.block-location--selected:nth-child(${nth})`;
const SELECTED = ".block-location--selected";

const SELECTABLE = propsOf(LOCATIONS_CASES, "selectable");
const PRESELECTED = propsOf(LOCATIONS_CASES, "selectable, defaultSelected");
const CONTROLLED = propsOf(LOCATIONS_CASES, "selectable, selected");

const scenarios: BrowserScenario[] = [
  ...staticScenarios("Locations", LOCATIONS_CASES),
  {
    component: "Locations",
    name: "a name clicked selects its place",
    props: SELECTABLE,
    steps: [
      { do: "click", target: name(OLD_TOWN) },
      { do: "wait", target: pressed(OLD_TOWN) },
      { do: "wait", target: selected(OLD_TOWN) },
      { do: "awaitFocus", target: SELECTED },
    ],
    regions: ["#mount"],
  },
  {
    component: "Locations",
    name: "Enter on a name selects its place",
    props: SELECTABLE,
    steps: [
      { do: "focus", target: name(HILLSIDE) },
      { do: "awaitFocus", target: ".block-locations__list" },
      { do: "press", key: "Enter" },
      { do: "wait", target: selected(HILLSIDE) },
    ],
    regions: ["#mount"],
  },
  {
    component: "Locations",
    name: "Space on a name selects its place",
    props: SELECTABLE,
    steps: [
      { do: "focus", target: name(HARBOUR) },
      { do: "awaitFocus", target: ".block-locations__list" },
      { do: "press", key: "Space" },
      { do: "wait", target: selected(HARBOUR) },
    ],
    regions: ["#mount"],
  },
  {
    /** The selection moves: the place selected at first is no longer pressed. */
    component: "Locations",
    name: "another name clicked moves the selection",
    props: PRESELECTED,
    steps: [
      { do: "wait", target: pressed(HARBOUR) },
      { do: "click", target: name(HILLSIDE) },
      { do: "wait", target: selected(HILLSIDE) },
      { do: "wait", target: unpressed(HARBOUR) },
    ],
    regions: ["#mount"],
  },
  {
    /** Pressing the selected place again leaves it selected: a name is not a toggle off. */
    component: "Locations",
    name: "the selected name clicked stays selected",
    props: PRESELECTED,
    steps: [
      { do: "click", target: name(HARBOUR) },
      { do: "awaitFocus", target: SELECTED },
      { do: "wait", target: pressed(HARBOUR) },
    ],
    regions: ["#mount"],
  },
  {
    /** Controlled, with a caller that doesn't move it: the press changes nothing. */
    component: "Locations",
    name: "controlled: a name clicked changes nothing",
    props: CONTROLLED,
    steps: [
      { do: "click", target: name(HARBOUR) },
      { do: "awaitFocus", target: ".block-locations__list" },
      { do: "wait", target: pressed(OLD_TOWN) },
      { do: "wait", target: unpressed(HARBOUR) },
    ],
    regions: ["#mount"],
  },
  ...staticScenarios("Locations", [
    { name: "rtl: default", props: propsOf(LOCATIONS_CASES, "default") },
    { name: "rtl: mapPosition/start", props: propsOf(LOCATIONS_CASES, "mapPosition/start") },
    { name: "rtl: selectable, selected", props: CONTROLLED },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  {
    component: "Locations",
    name: "rtl: a name clicked selects its place",
    dir: "rtl",
    props: SELECTABLE,
    steps: [
      { do: "click", target: name(OLD_TOWN) },
      { do: "wait", target: selected(OLD_TOWN) },
      { do: "awaitFocus", target: SELECTED },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;
