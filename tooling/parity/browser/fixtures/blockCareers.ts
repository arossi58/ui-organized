/**
 * The cases Careers is compared in, shared by the SSR spec (`src/cases`) and
 * the browser scenarios. Playwright loads the scenarios without Vite, so this
 * file imports types and nothing else: no `.svelte` or `.vue` file, and no
 * value from a package.
 *
 * Text is passed as strings, and a job's link as its `href`. A router link is
 * not in these cases: every framework overrides a link its own way, so the
 * ports' unit tests cover it. A block has one tone case at most, to show it
 * hands the prop on.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is blockMarketing.ts's, unchanged:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. Careers has three:
 *    `actions` (beside the heading), `noJobs` (shown when no job is open, or
 *    the chosen department has none) and `footer` (under the openings).
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing. React requires `noJobs`, so every case has it.
 *  - Careers has no per-item rich field: a job is text all the way down.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * The filter is drawn only while there is something to narrow (blocks-core's
 * `careersFilter`): a department listed and a job open. `tabs` is the library
 * Tabs (underline, default size), `select` the library Select (default
 * variant, `label` = `filterLabel`, default "Department"). Their values are
 * "all" and each department's position ("0", "1", …), from `careersFilterValue`.
 * With Tabs every tab has a panel, and only the chosen tab's panel holds the
 * openings; the others are empty. The grouping is blocks-core's `groupCareers`.
 * The live region (`p.block-careers__status[role=status]`) renders whenever a
 * filter does, empty until the first change after mount. A department's count
 * is a neutral, subtle, pill, sm Tag with `aria-hidden`, beside a visually
 * hidden span of `openingsLabel` (default "{count} openings"). A job's tags are
 * brand, subtle, pill, sm Tags.
 */
import type {
  BlockAlign,
  BlockCareersFilter,
  BlockCareersJobData,
  BlockCategoryData,
  BlockTone,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Slots: `actions`, `noJobs`, `footer`. */
export type CareersCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  jobs: BlockCareersJobData[];
  departments: BlockCategoryData[];
  otherLabel?: string;
  align?: BlockAlign;
  filter?: BlockCareersFilter;
  allLabel?: string;
  department?: string | null;
  defaultDepartment?: string | null;
  filterLabel?: string;
  resultsLabel?: string;
  openingsLabel?: string;
  tone?: BlockTone;
  slots?: ParitySlots;
};

export const DEPARTMENTS: BlockCategoryData[] = [
  { id: "design", label: "Design" },
  { id: "engineering", label: "Engineering" },
  { id: "support", label: "Support" },
];

export const JOBS: BlockCareersJobData[] = [
  {
    id: "designer",
    title: "Product designer",
    href: "#designer",
    department: "design",
    location: "Lisbon",
    type: "Full-time",
    description: "Shape the flows people use every day.",
    tags: ["New"],
  },
  {
    id: "platform",
    title: "Platform engineer",
    href: "#platform",
    department: "engineering",
    location: "Remote, Europe",
    type: "Full-time",
  },
  // No link, and one fact: a plain row.
  { id: "writer", title: "Technical writer", department: "engineering", type: "Contract" },
];

/** A job whose department the block doesn't list: the last group's. */
const UNLISTED: BlockCareersJobData = {
  id: "analyst",
  title: "Analyst",
  href: "#analyst",
  department: "finance",
  location: "Lisbon",
};

const HEADING = {
  eyebrow: "Careers",
  title: "Open roles",
  description: "Come and build it with us.",
};

const NO_JOBS = { noJobs: "No openings right now" };
const BASE = { jobs: JOBS, departments: DEPARTMENTS, allLabel: "All", slots: NO_JOBS };

export const CAREERS_CASES: BlockCase<CareersCaseProps>[] = [
  { name: "default", props: { ...HEADING, ...BASE } },
  {
    name: "defaultDepartment",
    props: { title: "Open roles", ...BASE, defaultDepartment: "engineering" },
  },
  // Support has no opening: its panel holds `noJobs`.
  {
    name: "empty department",
    props: { title: "Open roles", ...BASE, defaultDepartment: "support" },
  },
  { name: "filter/select", props: { ...HEADING, ...BASE, filter: "select" } },
  {
    name: "filter/select, defaultDepartment",
    props: { title: "Open roles", ...BASE, filter: "select", defaultDepartment: "design" },
  },
  {
    name: "filter/none",
    props: { ...HEADING, jobs: JOBS, departments: DEPARTMENTS, filter: "none", slots: NO_JOBS },
  },
  // Nothing open: no filter is drawn, whatever `filter` says.
  { name: "no jobs", props: { title: "Open roles", ...BASE, jobs: [] } },
  {
    name: "otherLabel",
    props: { title: "Open roles", ...BASE, jobs: [...JOBS, UNLISTED], otherLabel: "Other" },
  },
  // Without the label the last group has no heading, and its jobs keep the group's level.
  {
    name: "unlisted, no otherLabel",
    props: { title: "Open roles", ...BASE, jobs: [...JOBS, UNLISTED] },
  },
  {
    name: "custom labels",
    props: {
      title: "Open roles",
      ...BASE,
      filter: "select",
      filterLabel: "Team",
      resultsLabel: "{count} roles",
      openingsLabel: "{count} open",
    },
  },
  {
    name: "align/center",
    props: {
      ...HEADING,
      ...BASE,
      align: "center",
      slots: { ...NO_JOBS, footer: "Don't see your role?" },
    },
  },
  {
    name: "actions and footer",
    props: {
      ...HEADING,
      ...BASE,
      slots: { ...NO_JOBS, actions: "Refer a friend", footer: "Don't see your role?" },
    },
  },
  // No title: no SectionHeader, the departments are h2 and the jobs h3.
  {
    name: "no title",
    props: { jobs: JOBS, departments: DEPARTMENTS, filter: "none", slots: NO_JOBS },
  },
  { name: "headingLevel/3", props: { ...HEADING, ...BASE, headingLevel: 3 } },
  { name: "tone/inverse", props: { tone: "inverse", title: "Open roles", ...BASE } },
];
