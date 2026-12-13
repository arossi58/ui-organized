/**
 * The cases DashboardPanel is compared in, shared by the SSR spec
 * (`src/cases`) and the browser scenarios. Playwright loads the scenarios
 * without Vite, so this file imports types and nothing else: no `.svelte` or
 * `.vue` file, and no value from a package. `propsOf` comes from
 * `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings: `title`, `description` and every field of a
 * stat are text props in the ports. `as` stands for React's `render`, as in
 * `blockLayout.ts`.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s, word for word: a case's
 * `props.slots` maps slot name to text; a slot present renders as exactly
 * `<div class="parity-slot" data-slot="<name>">text</div>`; a slot absent
 * passes nothing at all; `slots` is the fixture's to read, never a prop the
 * block is given. DashboardPanel has six: `actions`, `children` (the body),
 * `loading`, `empty`, `error` (each in place of the body in its state) and
 * `footer`.
 *
 * ── The range ───────────────────────────────────────────────────────────────
 *
 * The block keeps the chosen range itself unless `rangeValue` is passed, and
 * reports a change through `onRangeChange` (an event in the ports), which no
 * case listens to: what a choice changes here is the control alone.
 */
import type {
  BlockDashboardPanelPadding,
  BlockDashboardPanelState,
  BlockDashboardRangeControl,
  BlockPanelStatData,
  BlockRangeOptionData,
} from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

/** Slots: `actions`, `children`, `loading`, `empty`, `error`, `footer`. */
export type DashboardPanelCaseProps = {
  title: string;
  description?: string;
  headingLevel?: HeadingLevel;
  stats?: BlockPanelStatData[];
  changeLabels?: Partial<Record<"up" | "down" | "flat", string>>;
  range?: { options: BlockRangeOptionData[]; label: string };
  rangeValue?: string;
  defaultRangeValue?: string;
  rangeControl?: BlockDashboardRangeControl;
  state?: BlockDashboardPanelState;
  skeletonHeight?: number | string;
  padding?: BlockDashboardPanelPadding;
  as?: string;
  "aria-label"?: string;
  slots?: ParitySlots;
};

const TITLE = { title: "Revenue" };
const BODY = { children: "Chart" };

export const DASHBOARD_RANGE = {
  label: "Period",
  options: [
    { value: "7d", label: "7 days" },
    { value: "30d", label: "30 days" },
    { value: "12m", label: "12 months" },
  ],
};

const STATS: BlockPanelStatData[] = [
  { label: "Revenue", value: "$48,200", change: "+12%", trend: "up" },
  // Up, and bad news: the error colour under the same arrow.
  { label: "Refunds", value: "$1,140", change: "+3%", trend: "up", sentiment: "negative" },
  { label: "Orders", value: "1,284", change: "0%", trend: "flat" },
];

export const DASHBOARD_PANEL_CASES: BlockCase<DashboardPanelCaseProps>[] = [
  // A <section> named by its h3, holding one Card: a header and a body.
  { name: "default", props: { ...TITLE, slots: BODY } },
  // Nothing for the body: it is still drawn, empty, so a port never has to ask whether its slot is filled.
  { name: "title only", props: TITLE },
  {
    name: "description",
    props: { ...TITLE, description: "Compared with last week.", slots: BODY },
  },
  { name: "headingLevel/2", props: { ...TITLE, headingLevel: 2, slots: BODY } },
  { name: "actions", props: { ...TITLE, slots: { ...BODY, actions: "Export" } } },
  { name: "footer", props: { ...TITLE, slots: { ...BODY, footer: "View all reports" } } },
  { name: "stats", props: { ...TITLE, stats: STATS, slots: BODY } },
  {
    // A value alone, a change without a direction, and each direction with its sentiment.
    name: "stats, every shape",
    props: {
      ...TITLE,
      stats: [
        { label: "Visits", value: "9,410" },
        { label: "Signups", value: "312", change: "+8" },
        { label: "Churn", value: "2.1%", change: "-0.4%", trend: "down", sentiment: "positive" },
        { label: "Wait", value: "4m", change: "-12s", trend: "down" },
        { label: "Queue", value: "18", change: "+2", trend: "up", sentiment: "neutral" },
      ],
      slots: BODY,
    },
  },
  {
    // The hidden word for each direction, translated. One left out keeps its default.
    name: "changeLabels",
    props: {
      ...TITLE,
      stats: STATS,
      changeLabels: { up: "Increase", flat: "Unchanged" },
      slots: BODY,
    },
  },
  { name: "stats, empty", props: { ...TITLE, stats: [], slots: BODY } },
  // A SegmentedControl named by the range's label, the first option chosen.
  { name: "range", props: { ...TITLE, range: DASHBOARD_RANGE, slots: BODY } },
  {
    name: "range, default value",
    props: { ...TITLE, range: DASHBOARD_RANGE, defaultRangeValue: "30d", slots: BODY },
  },
  {
    name: "range, controlled",
    props: { ...TITLE, range: DASHBOARD_RANGE, rangeValue: "12m", slots: BODY },
  },
  // A value the options don't list shows the first.
  {
    name: "range, unknown value",
    props: { ...TITLE, range: DASHBOARD_RANGE, defaultRangeValue: "gone", slots: BODY },
  },
  // No options is no control.
  {
    name: "range, no options",
    props: { ...TITLE, range: { label: "Period", options: [] }, slots: BODY },
  },
  {
    name: "range and actions",
    props: { ...TITLE, range: DASHBOARD_RANGE, slots: { ...BODY, actions: "Export" } },
  },
  // A ghost Select, its label hidden but still its name.
  {
    name: "rangeControl/select",
    props: { ...TITLE, range: DASHBOARD_RANGE, rangeControl: "select", slots: BODY },
  },
  {
    name: "rangeControl/select, default value",
    props: {
      ...TITLE,
      range: DASHBOARD_RANGE,
      rangeControl: "select",
      defaultRangeValue: "30d",
      slots: BODY,
    },
  },
  // Loading: the body is busy, a Skeleton 15rem tall stands in, and the children are not rendered.
  { name: "state/loading", props: { ...TITLE, state: "loading", slots: BODY } },
  {
    name: "state/loading, skeletonHeight number",
    props: { ...TITLE, state: "loading", skeletonHeight: 120 },
  },
  {
    name: "state/loading, skeletonHeight string",
    props: { ...TITLE, state: "loading", skeletonHeight: "8rem" },
  },
  // The caller's own placeholder in place of the Skeleton.
  {
    name: "state/loading, loading slot",
    props: { ...TITLE, state: "loading", slots: { ...BODY, loading: "Loading revenue" } },
  },
  {
    name: "state/empty",
    props: { ...TITLE, state: "empty", slots: { ...BODY, empty: "No sales yet" } },
  },
  // Nothing given for the state: an empty body, never the children.
  { name: "state/empty, no slot", props: { ...TITLE, state: "empty", slots: BODY } },
  {
    name: "state/error",
    props: { ...TITLE, state: "error", slots: { ...BODY, error: "Couldn't load revenue" } },
  },
  // A slot for a state the panel is not in is not drawn.
  {
    name: "state/ready, other slots ignored",
    props: { ...TITLE, slots: { ...BODY, loading: "Loading", empty: "Empty", error: "Error" } },
  },
  {
    name: "padding/none",
    props: { ...TITLE, padding: "none", slots: { ...BODY, footer: "View all" } },
  },
  {
    name: "everything",
    props: {
      ...TITLE,
      description: "Compared with the period before.",
      stats: STATS,
      range: DASHBOARD_RANGE,
      slots: { ...BODY, actions: "Export", footer: "View all reports" },
    },
  },
  { name: "as/div", props: { ...TITLE, as: "div", slots: BODY } },
  // Named by aria-label: the title no longer names the section.
  { name: "aria-label", props: { ...TITLE, "aria-label": "Revenue this week", slots: BODY } },
];
