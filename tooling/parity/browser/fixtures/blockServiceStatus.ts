/**
 * The cases ServiceStatus is compared in, shared by the SSR spec (`src/cases`)
 * and the browser scenarios. Playwright loads the scenarios without Vite, so
 * this file imports types and nothing else: no `.svelte` or `.vue` file, and
 * no value from a package. `propsOf` comes from `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings: `eyebrow`, `title`, `description`,
 * `servicesTitle`, `incidentsTitle` and `maintenanceTitle` are text props in
 * the ports, and the banner (`overall`), the services, the incidents and the
 * state labels are data. A block has one tone case at most, to show it hands
 * the prop on.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s, word for word:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. ServiceStatus has three:
 *    `actions` (beside the heading), `noIncidents` (what stands in for an
 *    empty list of incidents) and `footer`.
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing: the block's "is there a footer?" has to get the same answer in
 *    every framework.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * A service's state is the library Tag (`subtle`, `sm`) in the variant
 * blocks-core's `SERVICE_STATE_TONES` gives the state, with the icon
 * `SERVICE_STATE_ICONS` gives it; the banner draws the same icon at 24.
 *
 * A row of ticks is an `ol` named by the service, each tick a `button` named
 * by its label inside the library Tooltip, whose content is the same label.
 * The row is one tab stop: the newest tick has `tabindex="0"` and every other
 * `-1`, and the arrow keys, Home and End move the stop with focus
 * (blocks-core's `serviceTickStop` and `serviceTickIndex`). A move leaves the
 * tick it is on and arrives at the next a task later (`moveServiceTickFocus`),
 * so the scenarios wait for focus after every key.
 *
 * An incident's updates are Timeline's list (`ol.block-timeline__list`), with
 * no recipe of this block's own.
 */
import type {
  BlockIncidentData,
  BlockServiceData,
  BlockServiceState,
  BlockTone,
  BlockUptimeTickData,
} from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

/** Slots: `actions`, `noIncidents`, `footer`. */
export type ServiceStatusCaseProps = {
  eyebrow?: string;
  title?: string;
  description?: string;
  headingLevel?: HeadingLevel;
  overall?: {
    state: BlockServiceState;
    title: string;
    description?: string;
    updated?: string;
    updatedDateTime?: string;
  };
  services: BlockServiceData[];
  servicesTitle?: string;
  stateLabels: Record<BlockServiceState, string>;
  noDataLabel?: string;
  incidents?: BlockIncidentData[];
  incidentsTitle?: string;
  maintenance?: BlockIncidentData[];
  maintenanceTitle?: string;
  legend?: boolean;
  tone?: BlockTone;
  "aria-label"?: string;
  slots?: ParitySlots;
};

export const SERVICE_STATE_LABELS: Record<BlockServiceState, string> = {
  operational: "Operational",
  degraded: "Degraded",
  "partial-outage": "Partial outage",
  "major-outage": "Major outage",
  maintenance: "Maintenance",
};

/** Six days, oldest first, one of each state a tick has. */
export const SERVICE_TICKS: BlockUptimeTickData[] = [
  { state: "no-data", label: "1 March: no data" },
  { state: "operational", label: "2 March: no downtime" },
  { state: "degraded", label: "3 March: slow for 14 minutes" },
  { state: "partial-outage", label: "4 March: partly down" },
  { state: "major-outage", label: "5 March: down for 41 minutes" },
  { state: "maintenance", label: "6 March: planned maintenance" },
];

/** Three plain days: no legend word but "Operational". */
const QUIET_TICKS: BlockUptimeTickData[] = [
  { state: "operational", label: "4 March: no downtime" },
  { state: "operational", label: "5 March: no downtime" },
  { state: "operational", label: "6 March: no downtime" },
];

/** Names and states alone: no ticks, so no legend. */
const BARE: BlockServiceData[] = [
  { id: "api", name: "API", state: "operational" },
  { id: "search", name: "Search", state: "degraded" },
];

/** One of each state, with every optional field somewhere. */
const EVERY_STATE: BlockServiceData[] = [
  {
    id: "api",
    name: "API",
    description: "Requests from your own code.",
    state: "operational",
    uptime: "99.98% over 90 days",
    ticks: SERVICE_TICKS,
  },
  { id: "search", name: "Search", state: "degraded", ticks: QUIET_TICKS },
  { id: "files", name: "Files", state: "partial-outage", uptime: "99.1% over 90 days" },
  { id: "hooks", name: "Hooks", state: "major-outage" },
  { id: "exports", name: "Exports", state: "maintenance" },
];

const QUIET: BlockServiceData[] = [
  { id: "api", name: "API", state: "operational", ticks: QUIET_TICKS },
  { id: "search", name: "Search", state: "operational", ticks: QUIET_TICKS },
];

const INCIDENTS: BlockIncidentData[] = [
  {
    id: "hooks-delayed",
    title: "Hooks delayed",
    state: "major-outage",
    status: "Monitoring",
    services: ["Hooks", "API"],
    updates: [
      {
        status: "Monitoring",
        text: "A fix is out and deliveries are catching up.",
        date: "6 March, 14:20",
        dateTime: "2026-03-06T14:20:00Z",
      },
      // No machine date: a `time` with no `datetime`.
      { status: "Investigating", text: "Deliveries are running late.", date: "6 March, 13:05" },
    ],
  },
  // No status and no services: the state's Tag alone.
  {
    id: "search-slow",
    title: "Slow search",
    state: "degraded",
    updates: [
      {
        status: "Resolved",
        text: "Search is back to its usual speed.",
        date: "3 March, 09:40",
        dateTime: "2026-03-03T09:40:00Z",
      },
    ],
  },
];

const MAINTENANCE: BlockIncidentData[] = [
  {
    id: "index-upgrade",
    title: "Search index upgrade",
    state: "maintenance",
    status: "Scheduled",
    services: ["Search"],
    updates: [
      {
        status: "Scheduled",
        text: "Search may be slow for an hour.",
        date: "9 March, 02:00",
        dateTime: "2026-03-09T02:00:00Z",
      },
    ],
  },
];

const HEADING = {
  eyebrow: "Status",
  title: "System status",
  description: "How each service is doing right now.",
};
const LABELS = { stateLabels: SERVICE_STATE_LABELS };

export const SERVICE_STATUS_CASES: BlockCase<ServiceStatusCaseProps>[] = [
  // Names and states: no banner, no ticks, no legend, no incidents.
  { name: "default", props: { ...HEADING, ...LABELS, services: BARE } },
  // No title: no SectionHeader, and the caller names the section.
  { name: "no title", props: { "aria-label": "Status", ...LABELS, services: BARE } },
  { name: "headingLevel/1", props: { ...HEADING, ...LABELS, headingLevel: 1, services: BARE } },
  {
    name: "overall",
    props: {
      ...HEADING,
      ...LABELS,
      overall: { state: "operational", title: "All systems operational" },
      services: BARE,
    },
  },
  {
    name: "overall, description and updated",
    props: {
      ...HEADING,
      ...LABELS,
      overall: {
        state: "major-outage",
        title: "Hooks are down",
        description: "We are working on it.",
        updated: "Updated 6 March, 14:20",
        updatedDateTime: "2026-03-06T14:20:00Z",
      },
      services: BARE,
    },
  },
  // A date as text alone: a `time` with no `datetime`.
  {
    name: "overall, updated without a machine date",
    props: {
      ...HEADING,
      ...LABELS,
      overall: { state: "degraded", title: "Search is slow", updated: "Updated just now" },
      services: BARE,
    },
  },
  {
    name: "overall/maintenance",
    props: {
      ...LABELS,
      "aria-label": "Status",
      overall: { state: "maintenance", title: "Maintenance under way" },
      services: BARE,
    },
  },
  {
    name: "overall/partial-outage",
    props: {
      ...LABELS,
      "aria-label": "Status",
      overall: { state: "partial-outage", title: "Files are partly down" },
      services: BARE,
    },
  },
  {
    name: "services title",
    props: { ...HEADING, ...LABELS, servicesTitle: "Services", services: BARE },
  },
  // Every state's Tag, every tick's colour, and the legend with all six words.
  {
    name: "every state",
    props: { ...HEADING, ...LABELS, noDataLabel: "No data", services: EVERY_STATE },
  },
  // No word for no data: the legend leaves it out.
  { name: "no noDataLabel", props: { ...HEADING, ...LABELS, services: EVERY_STATE } },
  // The legend holds only the states the ticks have.
  { name: "ticks, one state", props: { ...HEADING, ...LABELS, services: QUIET } },
  {
    name: "legend/false",
    props: { ...HEADING, ...LABELS, noDataLabel: "No data", legend: false, services: EVERY_STATE },
  },
  // Asked for with no ticks to explain: still none.
  { name: "legend/true, no ticks", props: { ...HEADING, ...LABELS, legend: true, services: BARE } },
  {
    name: "incidents",
    props: {
      ...HEADING,
      ...LABELS,
      servicesTitle: "Services",
      services: BARE,
      incidents: INCIDENTS,
      incidentsTitle: "Incidents",
    },
  },
  // No group titles: an incident's title is one level under the section's.
  {
    name: "incidents, untitled",
    props: { ...HEADING, ...LABELS, services: BARE, incidents: INCIDENTS },
  },
  {
    name: "no incidents",
    props: {
      ...HEADING,
      ...LABELS,
      services: BARE,
      incidents: [],
      incidentsTitle: "Incidents",
      slots: { noIncidents: "No incidents in the last 14 days." },
    },
  },
  // An empty list and no words for it: no group at all.
  {
    name: "no incidents, no words",
    props: { ...HEADING, ...LABELS, services: BARE, incidents: [], incidentsTitle: "Incidents" },
  },
  {
    name: "maintenance",
    props: {
      ...HEADING,
      ...LABELS,
      services: BARE,
      maintenance: MAINTENANCE,
      maintenanceTitle: "Scheduled maintenance",
    },
  },
  {
    name: "actions and footer",
    props: {
      ...HEADING,
      ...LABELS,
      services: BARE,
      slots: { actions: "Subscribe", footer: "Footer" },
    },
  },
  {
    name: "everything",
    props: {
      ...HEADING,
      ...LABELS,
      noDataLabel: "No data",
      overall: {
        state: "major-outage",
        title: "Hooks are down",
        description: "We are working on it.",
        updated: "Updated 6 March, 14:20",
        updatedDateTime: "2026-03-06T14:20:00Z",
      },
      servicesTitle: "Services",
      services: EVERY_STATE,
      incidents: INCIDENTS,
      incidentsTitle: "Incidents",
      maintenance: MAINTENANCE,
      maintenanceTitle: "Scheduled maintenance",
      slots: { actions: "Subscribe", footer: "Footer" },
    },
  },
  // `data-tone="inverse"` on the root.
  {
    name: "tone/inverse",
    props: {
      ...HEADING,
      ...LABELS,
      tone: "inverse",
      noDataLabel: "No data",
      overall: { state: "operational", title: "All systems operational" },
      services: EVERY_STATE,
    },
  },
];
