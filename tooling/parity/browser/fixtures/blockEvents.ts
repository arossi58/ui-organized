/**
 * The cases Events is compared in, shared by the SSR spec (`src/cases`) and
 * the browser scenarios. Playwright loads the scenarios without Vite, so this
 * file imports types and nothing else: no `.svelte` or `.vue` file, and no
 * value from a package.
 *
 * Text is passed as strings, an event's link as its `href`, and its action as
 * blocks-core's `BlockLinkData` with an `href`. A router link is not in these
 * cases: every framework overrides a link its own way, so the ports' unit
 * tests cover it. A block has one tone case at most, to show it hands the prop
 * on.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is blockMarketing.ts's, unchanged:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. Events has three:
 *    `actions` (beside the heading), `noEvents` (shown in place of the list
 *    when there is no event) and `footer` (under the list).
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing.
 *  - Events has no per-item rich field: an event's picture is data (`image`,
 *    a URL with its alt and size), which the block draws as an `<img>`.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * Each event is an `<article>` in an `<li>`. `cards` wrap the article's
 * content in the library Card (`padding="none"`) and take Grid's classes on
 * the list (`block-grid--cols-{columns}`, gap md); `list` draws no Card and no
 * picture. The date block is `aria-hidden`. Tags are neutral, subtle, pill, sm
 * Tags. The title's link is the block link (Button `link-neutral`) with the
 * class `block-event__link`; the action is the block link as a `secondary`,
 * `sm` Button. An `<img>` carries the image's `width` and `height`,
 * `loading="lazy"` and `decoding="async"`.
 */
import type {
  BlockAlign,
  BlockEventData,
  BlockEventsColumns,
  BlockEventsVariant,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Slots: `actions`, `noEvents`, `footer`. */
export type EventsCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  events: BlockEventData[];
  variant?: BlockEventsVariant;
  columns?: BlockEventsColumns;
  align?: BlockAlign;
  tone?: BlockTone;
  slots?: ParitySlots;
};

/** A one-pixel picture, so a case fetches nothing. */
const PIXEL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'%3E%3Crect width='16' height='9' fill='%238fc4c6'/%3E%3C/svg%3E";

export const EVENTS: BlockEventData[] = [
  {
    id: "studio",
    title: "Open studio evening",
    href: "#studio",
    day: "14",
    month: "Mar",
    date: "14 March 2026, 18:00",
    dateTime: "2026-03-14T18:00",
    location: "Lisbon studio",
    description: "Demos, then questions.",
    image: { src: PIXEL, alt: "", width: 1600, height: 900 },
    tags: ["Meetup", "Free"],
    action: { label: "Register", href: "#register" },
  },
  {
    id: "workshop",
    title: "Theming from tokens",
    href: "#workshop",
    day: "2",
    month: "Apr",
    date: "2 April 2026, 16:00",
    dateTime: "2026-04-02T16:00",
    location: "Online",
    image: { src: PIXEL, alt: "A colour wheel", width: 1600, height: 900 },
  },
  // The least an event has: no link, no machine date, no place, no picture.
  { title: "Office hours", day: "9", month: "Apr", date: "9 April 2026" },
];

const HEADING = {
  eyebrow: "Events",
  title: "Coming up",
  description: "Meet the team.",
};

export const EVENTS_CASES: BlockCase<EventsCaseProps>[] = [
  { name: "default", props: { ...HEADING, events: EVENTS } },
  { name: "variant/cards", props: { ...HEADING, variant: "cards", events: EVENTS } },
  {
    name: "variant/cards, columns/2",
    props: { title: "Coming up", variant: "cards", columns: 2, events: EVENTS },
  },
  {
    name: "no events",
    props: { title: "Coming up", events: [], slots: { noEvents: "Nothing planned yet" } },
  },
  // No events and no `noEvents`: the heading alone.
  { name: "no events, no slot", props: { title: "Coming up", events: [] } },
  {
    name: "actions and footer",
    props: {
      ...HEADING,
      events: EVENTS,
      slots: { actions: "Add to calendar", footer: "Past events" },
    },
  },
  {
    name: "align/center",
    props: {
      ...HEADING,
      align: "center",
      variant: "cards",
      events: EVENTS,
      slots: { footer: "Past events" },
    },
  },
  // No title: no SectionHeader, and the events' titles are h2.
  { name: "no title", props: { events: EVENTS } },
  {
    name: "headingLevel/3",
    props: { ...HEADING, headingLevel: 3, variant: "cards", events: EVENTS },
  },
  {
    name: "tone/inverse",
    props: { tone: "inverse", variant: "cards", title: "Coming up", events: EVENTS },
  },
];
