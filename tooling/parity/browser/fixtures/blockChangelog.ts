/**
 * The cases Changelog is compared in, shared by the SSR spec (`src/cases`) and
 * the browser scenarios. Playwright loads the scenarios without Vite, so this
 * file imports types and nothing else: no `.svelte` or `.vue` file, and no
 * value from a package. `propsOf` comes from `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings: a release's `title` and `summary` are text in the
 * ports. A change's `href` is a plain link; a router link is not in these
 * cases (see `blockMarketing.ts`). `as` stands for React's `render`.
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
 * Changelog has one block-level slot, `footer`, and one per-item rich field, a
 * release's `content`, so its item slot is `item-content`. Its heading's
 * `actions` is SectionHeader's, compared there.
 */
import type {
  BlockAlign,
  BlockChangelogChangeType,
  BlockChangelogReleaseData,
  BlockChangelogVariant,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** A release, with its `content` as the text of the `item-content` slot. */
export type ParityChangelogRelease = BlockChangelogReleaseData & { content?: string };

/** Slot: `footer`. Item slot: `item-content`. */
export type ChangelogCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  releases: ParityChangelogRelease[];
  variant?: BlockChangelogVariant;
  changeLabels?: Partial<Record<BlockChangelogChangeType, string>>;
  groupChanges?: boolean;
  changeLinkLabel?: string;
  align?: BlockAlign;
  tone?: BlockTone;
  as?: string;
  "aria-label"?: string;
  slots?: ParitySlots;
};

/**
 * Everything a release can have: a badge, a date with its machine value, a
 * headline, a summary, and changes of three kinds out of order, one with a
 * link and one with no kind.
 */
const FULL: ParityChangelogRelease = {
  version: "3.2.0",
  date: "12 May 2025",
  dateTime: "2025-05-12",
  badge: "Latest",
  title: "Charts in every library",
  summary: "Line, bar and area charts.",
  changes: [
    { type: "fixed", text: "Menus close on Escape.", href: "#pull-409" },
    { type: "added", text: "Line and bar charts." },
    { text: "Housekeeping." },
    { type: "added", text: "A palette for a chart's series." },
    { type: "security", text: "New tabs no longer share the window." },
  ],
};

/** Its own id, a date with no machine value, and the two kinds FULL lacks. */
const PLAIN: ParityChangelogRelease = {
  id: "v3-1-0",
  version: "3.1.0",
  date: "April 2025",
  changes: [
    { type: "changed", text: "Tooltips open sooner." },
    { type: "removed", text: "The old shadow tokens." },
  ],
};

/** A version and nothing else. */
const BARE: ParityChangelogRelease = { version: "3.0.0" };

const RELEASES = [FULL, PLAIN, BARE];

export const CHANGELOG_CASES: BlockCase<ChangelogCaseProps>[] = [
  {
    name: "default",
    props: {
      eyebrow: "Releases",
      title: "Changelog",
      description: "What shipped, and when.",
      releases: RELEASES,
    },
  },
  // No title: the versions take the section's own level, and the name is the caller's.
  { name: "no title", props: { "aria-label": "Changelog", headingLevel: 3, releases: RELEASES } },
  { name: "heading level 3", props: { title: "Changelog", headingLevel: 3, releases: RELEASES } },
  // The versions stop at h6.
  { name: "heading level 6", props: { title: "Changelog", headingLevel: 6, releases: [FULL] } },
  { name: "variant/list", props: { title: "Changelog", variant: "list", releases: RELEASES } },
  {
    name: "variant/list, centred",
    props: { title: "Changelog", variant: "list", align: "center", releases: RELEASES },
  },
  { name: "align/center", props: { title: "Changelog", align: "center", releases: RELEASES } },
  // The caller's order, a Tag a line, and a line with no kind and no Tag.
  { name: "ungrouped", props: { title: "Changelog", groupChanges: false, releases: RELEASES } },
  {
    name: "change labels",
    props: {
      title: "Changelog",
      changeLabels: { added: "New", fixed: "Repaired" },
      releases: [FULL],
    },
  },
  {
    name: "change labels, ungrouped",
    props: {
      title: "Changelog",
      groupChanges: false,
      changeLabels: { security: "Safety" },
      releases: [FULL],
    },
  },
  {
    name: "change link label",
    props: { title: "Changelog", changeLinkLabel: "Pull request", releases: [FULL] },
  },
  // Content on the first release only, so the second shows one without it.
  {
    name: "content",
    props: { title: "Changelog", releases: [{ ...FULL, content: "Upgrade notes" }, PLAIN] },
  },
  // Content with nothing else in the body.
  {
    name: "content alone",
    props: { title: "Changelog", releases: [{ ...BARE, content: "Upgrade notes" }] },
  },
  {
    name: "footer",
    props: { title: "Changelog", releases: [PLAIN], slots: { footer: "Older releases" } },
  },
  // An empty list, and still a footer.
  {
    name: "no releases",
    props: { title: "Changelog", releases: [], slots: { footer: "Nothing yet" } },
  },
  { name: "tone/inverse", props: { title: "Changelog", tone: "inverse", releases: RELEASES } },
  { name: "as/div", props: { title: "Changelog", as: "div", releases: [PLAIN] } },
];
