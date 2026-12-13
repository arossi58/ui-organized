/**
 * The cases Awards is compared in, shared by the SSR spec
 * (`src/cases/Awards.tsx`) and the browser scenarios. Playwright loads the
 * scenarios without Vite, so this file imports types and nothing else: no
 * `.svelte` or `.vue` file, and no value from a package.
 *
 * Text is passed as strings, and an award's link as its `href`. A router link
 * (React's `render` and `renderLink`) and an `onClick` are not in these cases:
 * every framework overrides a link its own way, so the ports' unit tests cover
 * it.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is blockMarketing.ts's (its top comment), restated for Awards:
 *
 *  - Awards has no block-level slot, so its cases carry no `slots`.
 *  - Its one rich field is per item: an award's `logo`, a string here, renders
 *    as exactly `<div class="parity-slot" data-slot="item-logo">text</div>`.
 *  - An award without a `logo` gets nothing for it: React draws the logo
 *    wrapper only when `item.logo != null`, so a port's per-item slot (snippet,
 *    scoped slot, template) runs only for the awards that have one, and the
 *    items reach the block with the field still on them.
 */
import type {
  BlockAlign,
  BlockAwardItemData,
  BlockAwardsColumns,
  BlockAwardsVariant,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { BlockCase } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** An award with its rich field: `logo` renders as the `item-logo` slot. */
export type ParityAwardItem = BlockAwardItemData & { logo?: string };

export type AwardsCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  "aria-label"?: string;
  items: ParityAwardItem[];
  variant?: BlockAwardsVariant;
  align?: BlockAlign;
  columns?: BlockAwardsColumns;
  tone?: BlockTone;
};

/** Linked, with every field. */
const TOOL: ParityAwardItem = {
  title: "Best developer tool",
  issuer: "Product Awards",
  year: "2025",
  href: "#developer-tool",
  logo: "Trophy badge",
};

/** An id, no link. */
const DESIGN: ParityAwardItem = {
  id: "design",
  title: "Design of the year",
  issuer: "Interface Prize",
  year: "2024",
  logo: "Medal badge",
};

/** No logo and no year. */
const WATCH: ParityAwardItem = { title: "Top 10 to watch", issuer: "Builder Weekly" };

/** No issuer. */
const PICK: ParityAwardItem = { title: "Editor's pick", year: "2023", logo: "Ribbon badge" };

export const AWARD_ITEMS: ParityAwardItem[] = [TOOL, DESIGN, WATCH, PICK];

const HEADING = { eyebrow: "Recognition", title: "Award-winning, four times over" };

export const AWARDS_CASES: BlockCase<AwardsCaseProps>[] = [
  // Four awards: four columns, from awardsColumns.
  { name: "default", props: { ...HEADING, items: AWARD_ITEMS } },
  {
    name: "variant/list",
    props: { variant: "list", align: "start", title: "Awards", items: AWARD_ITEMS },
  },
  {
    name: "columns/3, align/start",
    props: { columns: 3, align: "start", title: "Awards", items: AWARD_ITEMS },
  },
  {
    name: "seven items",
    props: {
      title: "Awards",
      items: [
        ...AWARD_ITEMS,
        ...AWARD_ITEMS.slice(1).map((item, i) => ({ ...item, id: `again-${i}` })),
      ],
    },
  },
  { name: "no title", props: { "aria-label": "Awards", items: AWARD_ITEMS } },
  { name: "headingLevel/3", props: { ...HEADING, headingLevel: 3, items: AWARD_ITEMS } },
  { name: "tone/inverse", props: { tone: "inverse", title: "Awards", items: AWARD_ITEMS } },
];
