/**
 * The cases FeatureTabs is compared in, shared by the SSR spec (`src/cases`)
 * and the browser scenarios. Playwright loads the scenarios without Vite, so
 * this file imports types and nothing else: no `.svelte` or `.vue` file, and no
 * value from a package.
 *
 * Text is passed as strings, and links as blocks-core's `BlockLinkData` with an
 * `href`. A router link (React's `renderLink`, and each port's own spelling) is
 * not in these cases: every framework overrides a link its own way, so the
 * ports' unit tests cover it. Tone and padding are Section's cases; a block has
 * one tone case at most, to show it hands the prop on.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is blockMarketing.ts's, unchanged:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. FeatureTabs has one:
 *    `actions` (beside the heading).
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing: no React prop, no snippet, no `<template #name>`, nothing
 *    projected.
 *  - A per-item rich field goes in the item as a string and renders the same
 *    way with the name `item-<field>`. FeatureTabs has one: an item's `media`,
 *    as `<div class="parity-slot" data-slot="item-media">Reports chart</div>`.
 *    An item without the field gets nothing for it: React renders an item's
 *    media wrapper only when `item.media != null`, so a port's per-item slot
 *    runs only for the items that have the field, and the items reach the
 *    block with the field still on them.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * The values the composed Tabs and Accordion are keyed by are the items'
 * positions ("0", "1", …), not their ids: an id with a space in it would split
 * an `aria-labelledby` in two. `value`, `defaultValue` and `onValueChange`
 * speak in item ids (blocks-core's `featureTabsValue`), translated at the
 * boundary with `featureTabsIndex`. So a tab's `data-value`, and the ids built
 * from it, come out the same whatever the ids are.
 *
 * The accordion's media is in the document twice: in each open panel (shown
 * below 45rem) and in the side column (shown from 45rem, the open item's only).
 * The side column renders only when some item has media.
 */
import type {
  BlockAlign,
  BlockFeatureTabsItemData,
  BlockFeatureTabsVariant,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** A feature with its rich field: `media` renders as the `item-media` slot. */
export type ParityFeatureTabsItem = BlockFeatureTabsItemData & { media?: string };

/** Slots: `actions` (beside the heading). Item slot: `item-media`. */
export type FeatureTabsCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  items: ParityFeatureTabsItem[];
  variant?: BlockFeatureTabsVariant;
  mediaPosition?: "start" | "end";
  align?: BlockAlign;
  value?: string;
  defaultValue?: string;
  tone?: BlockTone;
  slots?: ParitySlots;
};

// Icons are `check` and `info`: the names every framework's stub icon set
// registers (`src/fixtures/*Icons.ts*`, `browser/fixtures/angular/icons.ts`).
const REPORTS: ParityFeatureTabsItem = {
  id: "reports",
  label: "Reports",
  icon: "check",
  title: "Numbers you can act on",
  description: "Totals by day, week or month, each beside the period before.",
  action: { label: "See a sample report", href: "#reports" },
  media: "Reports chart",
};

const TASKS: ParityFeatureTabsItem = {
  id: "tasks",
  label: "Tasks",
  icon: "info",
  title: "One list for the whole team",
  description: "Assign a task, set a date, and get a nudge the day before.",
  action: { label: "How tasks work", href: "#tasks" },
  media: "Task list",
};

const FILES: ParityFeatureTabsItem = {
  id: "files",
  label: "Files",
  title: "Every file where you expect it",
  description: "Find any file again by name, date or owner.",
  media: "File grid",
};

/** Two with an icon and a link, one with neither. */
const FEATURES: ParityFeatureTabsItem[] = [REPORTS, TASKS, FILES];

const HEADING = {
  eyebrow: "Features",
  title: "One place for the whole team",
  description: "Reports, tasks and files, side by side.",
};

/** Every feature without `field`, for the cases that need features without it. */
const without = (field: keyof ParityFeatureTabsItem) =>
  FEATURES.map((item) => {
    const copy = { ...item };
    delete copy[field];
    return copy;
  });

export const FEATURE_TABS_CASES: BlockCase<FeatureTabsCaseProps>[] = [
  { name: "default", props: { ...HEADING, items: FEATURES } },
  { name: "defaultValue", props: { ...HEADING, items: FEATURES, defaultValue: "tasks" } },
  // Controlled from outside: the third tab is selected and its panel shown.
  { name: "controlled value", props: { title: "Features", items: FEATURES, value: "files" } },
  // An id no item has falls back to the first.
  {
    name: "unknown defaultValue",
    props: { title: "Features", items: FEATURES, defaultValue: "nope" },
  },
  {
    name: "mediaPosition/start, align/center",
    props: { ...HEADING, items: FEATURES, mediaPosition: "start", align: "center" },
  },
  // Values from labels, one with a space in it: the internal values stay "0", "1".
  {
    name: "ids from labels",
    props: {
      title: "Features",
      items: [{ ...without("id")[0]!, label: "Live reports" }, without("id")[1]!],
    },
  },
  // An item with no media: its panel holds the text alone.
  {
    name: "item without media",
    props: {
      title: "Features",
      items: [REPORTS, without("media")[1]!],
      defaultValue: "tasks",
    },
  },
  {
    name: "heading actions",
    props: { ...HEADING, items: FEATURES, slots: { actions: "Take the tour" } },
  },
  // No title: no SectionHeader, no `aria-labelledby`, and the panels' titles
  // take the section's own level (h2) rather than one below it.
  { name: "no title", props: { items: FEATURES } },
  { name: "headingLevel/3", props: { ...HEADING, headingLevel: 3, items: FEATURES } },
  { name: "variant/accordion", props: { ...HEADING, variant: "accordion", items: FEATURES } },
  {
    name: "variant/accordion, mediaPosition/start, defaultValue",
    props: {
      title: "Features",
      variant: "accordion",
      mediaPosition: "start",
      defaultValue: "files",
      items: FEATURES,
    },
  },
  // No item has media, so there is no side column at all.
  {
    name: "variant/accordion, no media",
    props: { title: "Features", variant: "accordion", items: without("media") },
  },
  // No title: the triggers' headings are h2, the section's own level.
  { name: "variant/accordion, no title", props: { variant: "accordion", items: FEATURES } },
  {
    name: "tone/inverse",
    props: {
      tone: "inverse",
      variant: "accordion",
      title: "Built for the whole team",
      items: FEATURES,
    },
  },
];
