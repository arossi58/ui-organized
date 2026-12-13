/**
 * The cases Timeline is compared in, shared by the SSR spec (`src/cases`) and
 * the browser scenarios. Playwright loads the scenarios without Vite, so this
 * file imports types and nothing else: no `.svelte` or `.vue` file, and no
 * value from a package. `propsOf` comes from `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings. An item's icon is a name, `check` or `info`: the
 * names every framework's stub icon set registers.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s, word for word: a case's
 * `props.slots` maps slot name to text; a slot present renders as exactly
 * `<div class="parity-slot" data-slot="<name>">text</div>`; a slot absent
 * passes nothing at all; a per-item rich field goes in the item as a string
 * and renders the same way named `item-<field>`, only for the items that have
 * it; `slots` is the fixture's to read, never a prop the block is given.
 *
 * Timeline's one rich field is the item's `media`, so its one slot is
 * `item-media`. It has no block-level slots: its heading's `actions` is
 * SectionHeader's, compared there.
 */
import type {
  BlockAlign,
  BlockTimelineItemData,
  BlockTimelineOrientation,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** An item, with its `media` as the text of the `item-media` slot. */
export type ParityTimelineItem = BlockTimelineItemData & { media?: string };

/** Item slot: `item-media`. */
export type TimelineCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  items: ParityTimelineItem[];
  orientation?: BlockTimelineOrientation;
  alternate?: boolean;
  reveal?: boolean;
  align?: BlockAlign;
  label?: string;
  tone?: BlockTone;
  "aria-label"?: string;
  slots?: ParitySlots;
};

/** An icon on the first and last, a dot between; a `dateTime` on all but one. */
const ITEMS: ParityTimelineItem[] = [
  {
    date: "March 2022",
    dateTime: "2022-03",
    title: "First release",
    description: "Twelve components and one theme.",
    icon: "check",
  },
  { date: "October 2022", dateTime: "2022-10", title: "Dark mode" },
  {
    date: "June 2023",
    dateTime: "2023-06",
    title: "A second library",
    description: "The same components on a shared core.",
  },
  { date: "Today", title: "Blocks", description: "Whole sections of a page.", icon: "info" },
];

/** Media on the first entry only, so the second shows an item without it. */
const WITH_MEDIA: ParityTimelineItem[] = [{ ...ITEMS[0]!, media: "Release screenshot" }, ITEMS[1]!];

/**
 * Long enough that its last entries start below an 800px window: what the
 * reveal hides after mount, and shows when they scroll into view.
 */
export const REVEAL_ITEMS: ParityTimelineItem[] = Array.from({ length: 10 }, (_, index) => ({
  id: `entry-${index + 1}`,
  date: `${2016 + index}`,
  dateTime: `${2016 + index}`,
  title: `Milestone ${index + 1}`,
  description: "A sentence about what changed that year, long enough to take a line.",
}));

export const TIMELINE_CASES: BlockCase<TimelineCaseProps>[] = [
  {
    name: "default",
    props: {
      eyebrow: "History",
      title: "How we got here",
      description: "Four years in four entries.",
      items: ITEMS,
    },
  },
  // No title: the entries take the section's own level, and the name is the caller's.
  { name: "no title", props: { "aria-label": "History", headingLevel: 3, items: ITEMS } },
  { name: "heading level 3", props: { title: "How we got here", headingLevel: 3, items: ITEMS } },
  {
    name: "alternate, centred",
    props: { title: "How we got here", alternate: true, align: "center", items: ITEMS },
  },
  // The scroller is labelled by the title.
  {
    name: "horizontal",
    props: { title: "The road so far", orientation: "horizontal", items: ITEMS },
  },
  // `alternate` is vertical only: no class for it here.
  {
    name: "horizontal, alternate ignored",
    props: { title: "The road so far", orientation: "horizontal", alternate: true, items: ITEMS },
  },
  // No title: the scroller is named by `label`.
  {
    name: "horizontal, label",
    props: {
      "aria-label": "History",
      orientation: "horizontal",
      label: "Milestones",
      items: ITEMS,
    },
  },
  { name: "media", props: { title: "Release notes", items: WITH_MEDIA } },
  { name: "tone/inverse", props: { title: "How we got here", tone: "inverse", items: ITEMS } },
  // Every entry on screen: the reveal marks them all seen and hides nothing.
  { name: "reveal, all in view", props: { title: "How we got here", reveal: true, items: ITEMS } },
];
