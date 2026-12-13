import {
  ServiceStatus,
  type ServiceStatusService,
  type ServiceStatusState,
  type ServiceStatusTick,
} from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

const LABELS: Record<ServiceStatusState, string> = {
  operational: "Operational",
  degraded: "Degraded",
  "partial-outage": "Partial outage",
  "major-outage": "Major outage",
  maintenance: "Maintenance",
};

const BARE: ServiceStatusService[] = [
  { id: "api", name: "API", state: "operational" },
  { id: "search", name: "Search", state: "degraded" },
  { id: "exports", name: "Exports", state: "operational" },
];

const WORDS: Record<ServiceStatusTick["state"], string> = {
  operational: "no downtime",
  degraded: "slow for 14 minutes",
  "partial-outage": "partly down",
  "major-outage": "down for 41 minutes",
  maintenance: "planned maintenance",
  "no-data": "no data",
};

/** Twenty days, all fine but the ones named. */
const history = (events: Record<number, ServiceStatusTick["state"]>): ServiceStatusTick[] =>
  Array.from({ length: 20 }, (_, index) => {
    const state = events[index] ?? "operational";
    return { state, label: `${index + 1} March: ${WORDS[state]}` };
  });

const WITH_HISTORY: ServiceStatusService[] = [
  {
    id: "api",
    name: "API",
    state: "operational",
    ticks: history({ 0: "no-data", 1: "no-data", 8: "degraded", 14: "major-outage" }),
  },
];

export const serviceStatusExamples: UsageExampleSet = {
  overall: {
    layout: "fullscreen",
    Do: () => (
      <ServiceStatus
        padding="sm"
        headingLevel={3}
        title="Status"
        overall={{ state: "degraded", title: "Search is slow" }}
        services={BARE}
        stateLabels={LABELS}
      />
    ),
    // No banner: the reader has to read every row to find the one that is off.
    Dont: () => (
      <ServiceStatus
        padding="sm"
        headingLevel={3}
        title="Status"
        services={BARE}
        stateLabels={LABELS}
      />
    ),
  },

  ticks: {
    layout: "fullscreen",
    Do: () => (
      <ServiceStatus
        padding="sm"
        headingLevel={3}
        title="Status"
        services={WITH_HISTORY}
        stateLabels={LABELS}
        noDataLabel="No data"
      />
    ),
    // No legend and no word for the grey ticks: the colours have to explain themselves.
    Dont: () => (
      <ServiceStatus
        padding="sm"
        headingLevel={3}
        title="Status"
        services={WITH_HISTORY}
        stateLabels={LABELS}
        legend={false}
      />
    ),
  },
};
