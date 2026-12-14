/**
 * The cases Locations is compared in, shared by the SSR spec
 * (`src/cases/Locations.tsx`) and the browser scenarios. Playwright loads the
 * scenarios without Vite, so this file imports types and nothing else: no
 * `.svelte` or `.vue` file, and no value from a package.
 *
 * Text is passed as strings and a place's action as blocks-core's
 * `BlockLinkData` with an `href`. A router link (React's `render` and
 * `renderLink`) is not in these cases: every framework overrides a link its own
 * way, so the ports' unit tests cover it. A detail with an `href` is a plain
 * anchor in every framework. Callbacks are not in the cases either: a scenario
 * presses a name and compares what the block then shows.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is blockMarketing.ts's (its top comment), restated for
 * Locations:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    Locations has two slots: `map`, which the block sets in its frame, and
 *    `actions`, beside the heading.
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="map">text</div>`: that element, that
 *    class, that attribute and the text, nothing else.
 *  - A slot absent from `slots` passes nothing: no React prop, no snippet, no
 *    `<template #map>`, nothing projected. "Is there a map?" decides the
 *    root's `block-locations--with-map` or `--no-map` class, whether the frame
 *    renders, and whether the list is a Grid, so it has to get the same answer
 *    in every framework.
 *  - A place's fields are plain strings, so Locations has no per-item slot.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * The frame is `div.block-locations__map[role=group]` named by `mapLabel`
 * (default "Map"), and it comes before the list when `layout` is `stacked` or
 * `mapPosition` is `start`, after it otherwise. The list is a Grid
 * (`blockGridStyles` with `locationsColumns(count)` and `gap: "md"`) unless it
 * sits beside a map (`locationsGridded`). When `selectable`, each name is a
 * `<button type="button" aria-pressed>` inside its heading, and the selected
 * `<li>` takes `block-location--selected`; `resolveLocation` holds the
 * selection to a place the list has. Pressing a name selects it (uncontrolled)
 * and always calls `onLocationActivate`.
 */
import type {
  BlockAlign,
  BlockLocationData,
  BlockLocationsLayout,
  BlockLocationsMapPosition,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

/** Slots: `map`, `actions`. */
export type LocationsCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  "aria-label"?: string;
  locations: BlockLocationData[];
  layout?: BlockLocationsLayout;
  mapPosition?: BlockLocationsMapPosition;
  selectable?: boolean;
  selected?: string | null;
  defaultSelected?: string | null;
  mapLabel?: string;
  align?: BlockAlign;
  tone?: BlockTone;
  slots?: ParitySlots;
};

/** An id, three address lines, two details (one a link) and an action. */
const HARBOUR: BlockLocationData = {
  id: "harbour",
  name: "Harbour studio",
  address: ["12 Quay Street", "Floor 3", "Northport NP1 4AB"],
  details: [
    { label: "Hours", value: "Mon to Fri, 9:00 to 18:00" },
    { label: "Phone", value: "+1 555 010 0142", href: "tel:+15550100142" },
  ],
  action: { label: "Get directions", href: "#directions-harbour" },
};

/** No id, so its name is its key; one detail, no action. */
const OLD_TOWN: BlockLocationData = {
  name: "Old Town office",
  address: ["48 Lantern Lane", "Eastbridge EB2 9QT"],
  details: [{ label: "Email", value: "oldtown@example.com", href: "mailto:oldtown@example.com" }],
};

/** An address and an action, no details. */
const HILLSIDE: BlockLocationData = {
  id: "hillside",
  name: "Hillside workshop",
  address: ["7 Orchard Rise"],
  action: { label: "Book a visit", href: "#book-hillside" },
};

/** A name alone: no address, no details, no action, and empty lists draw nothing. */
const REMOTE: BlockLocationData = { name: "Remote", address: [], details: [] };

export const LOCATIONS: BlockLocationData[] = [HARBOUR, OLD_TOWN, HILLSIDE];

const HEADING = {
  eyebrow: "Visit",
  title: "Where to find us",
  description: "Three places, each open to visitors.",
};

const MAP = { map: "Map of the three places" };

export const LOCATIONS_CASES: BlockCase<LocationsCaseProps>[] = [
  { name: "default", props: { ...HEADING, locations: LOCATIONS, slots: MAP } },
  {
    name: "mapPosition/start",
    props: { title: "Offices", mapPosition: "start", locations: LOCATIONS, slots: MAP },
  },
  {
    name: "layout/stacked, actions",
    props: {
      ...HEADING,
      layout: "stacked",
      align: "center",
      locations: LOCATIONS,
      slots: { ...MAP, actions: "Book a visit" },
    },
  },
  // A stacked map ignores mapPosition: it is always first.
  {
    name: "layout/stacked, mapPosition/end",
    props: {
      title: "Offices",
      layout: "stacked",
      mapPosition: "end",
      locations: [HARBOUR, OLD_TOWN],
      slots: MAP,
    },
  },
  // No map: no frame, and the places are a grid, three across.
  { name: "no map", props: { ...HEADING, locations: LOCATIONS } },
  // Four places go two across, and one with nothing but a name.
  { name: "no map, four places", props: { title: "Offices", locations: [...LOCATIONS, REMOTE] } },
  { name: "one place", props: { title: "Office", locations: [HARBOUR], slots: MAP } },
  {
    name: "selectable",
    props: { title: "Pick a place", selectable: true, locations: LOCATIONS, slots: MAP },
  },
  {
    name: "selectable, defaultSelected",
    props: {
      title: "Pick a place",
      selectable: true,
      defaultSelected: "harbour",
      locations: LOCATIONS,
      slots: MAP,
    },
  },
  // Controlled, by a place's name where it has no id.
  {
    name: "selectable, selected",
    props: {
      title: "Pick a place",
      selectable: true,
      selected: "Old Town office",
      mapPosition: "start",
      locations: LOCATIONS,
      slots: MAP,
    },
  },
  // An id the list doesn't have selects nothing.
  {
    name: "selectable, unknown selection",
    props: {
      title: "Pick a place",
      selectable: true,
      selected: "paris",
      locations: LOCATIONS,
    },
  },
  // Not selectable: a selection is ignored, and no name is a button.
  {
    name: "selected, not selectable",
    props: { title: "Offices", selected: "harbour", locations: LOCATIONS },
  },
  {
    name: "mapLabel",
    props: { title: "Offices", mapLabel: "Map of our offices", locations: LOCATIONS, slots: MAP },
  },
  // No title: no SectionHeader, the section is named by aria-label, and each
  // name takes the section's own heading level.
  { name: "no title", props: { "aria-label": "Offices", locations: LOCATIONS, slots: MAP } },
  { name: "headingLevel/3", props: { ...HEADING, headingLevel: 3, locations: LOCATIONS } },
  { name: "headingLevel/6", props: { title: "Offices", headingLevel: 6, locations: [HARBOUR] } },
  {
    name: "tone/inverse",
    props: {
      tone: "inverse",
      title: "Offices",
      selectable: true,
      locations: LOCATIONS,
      slots: MAP,
    },
  },
];
