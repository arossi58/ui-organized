import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@ui-organized/react";
import {
  ServiceStatus,
  worstServiceState,
  type ServiceStatusIncident,
  type ServiceStatusService,
  type ServiceStatusState,
  type ServiceStatusTick,
} from "@ui-organized/react-blocks";

const STATE_LABELS: Record<ServiceStatusState, string> = {
  operational: "Operational",
  degraded: "Degraded",
  "partial-outage": "Partial outage",
  "major-outage": "Major outage",
  maintenance: "Maintenance",
};

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
/** The newest tick's day. Fixed, so a story reads the same whenever it is drawn. */
const LAST_DAY = Date.UTC(2026, 2, 31);

const WORDS: Record<ServiceStatusTick["state"], string> = {
  operational: "No downtime",
  degraded: "Slow for 14 minutes",
  "partial-outage": "Partly down for 22 minutes",
  "major-outage": "Down for 41 minutes",
  maintenance: "Planned maintenance",
  "no-data": "No data",
};

/** `count` days ending on the last one, all operational but the days named in `events`. */
function history(
  count: number,
  events: Record<number, ServiceStatusTick["state"]> = {},
): ServiceStatusTick[] {
  return Array.from({ length: count }, (_, index) => {
    const state = events[index] ?? "operational";
    const day = DAY.format(LAST_DAY - (count - 1 - index) * 86_400_000);
    return { state, label: `${day}: ${WORDS[state]}` };
  });
}

const SERVICES: ServiceStatusService[] = [
  {
    id: "api",
    name: "API",
    description: "Requests from your apps and integrations.",
    state: "operational",
    uptime: "99.98% uptime over 90 days",
    ticks: history(90, { 41: "degraded" }),
  },
  {
    id: "dashboard",
    name: "Dashboard",
    state: "operational",
    uptime: "100% uptime over 90 days",
    ticks: history(90),
  },
  {
    id: "webhooks",
    name: "Webhooks",
    description: "Events delivered to your endpoints.",
    state: "operational",
    uptime: "99.91% uptime over 90 days",
    ticks: history(90, { 12: "partial-outage", 13: "degraded", 70: "maintenance" }),
  },
];

const TROUBLED: ServiceStatusService[] = [
  {
    ...SERVICES[0]!,
    state: "degraded",
    uptime: "99.62% uptime over 90 days",
    ticks: history(90, { 41: "degraded", 88: "degraded", 89: "degraded" }),
  },
  SERVICES[1]!,
  {
    ...SERVICES[2]!,
    state: "major-outage",
    uptime: "98.74% uptime over 90 days",
    ticks: history(90, { 12: "partial-outage", 70: "maintenance", 89: "major-outage" }),
  },
  {
    id: "exports",
    name: "Exports",
    state: "partial-outage",
    ticks: history(90, { 0: "no-data", 1: "no-data", 2: "no-data", 89: "partial-outage" }),
  },
  {
    id: "search",
    name: "Search",
    state: "maintenance",
    ticks: history(90, { 89: "maintenance" }),
  },
];

const INCIDENTS: ServiceStatusIncident[] = [
  {
    id: "webhooks-delays",
    title: "Webhook deliveries delayed",
    state: "major-outage",
    status: "Monitoring",
    services: ["Webhooks", "API"],
    updates: [
      {
        status: "Monitoring",
        text: "A fix is out and the queue is draining. Deliveries are catching up.",
        date: "31 March, 14:20 UTC",
        dateTime: "2026-03-31T14:20:00Z",
      },
      {
        status: "Identified",
        text: "A queue worker ran out of memory and stopped taking new events.",
        date: "31 March, 13:52 UTC",
        dateTime: "2026-03-31T13:52:00Z",
      },
      {
        status: "Investigating",
        text: "Some webhooks are arriving late or not at all.",
        date: "31 March, 13:40 UTC",
        dateTime: "2026-03-31T13:40:00Z",
      },
    ],
  },
  {
    id: "api-latency",
    title: "Slow API responses",
    state: "degraded",
    status: "Resolved",
    services: ["API"],
    updates: [
      {
        status: "Resolved",
        text: "Response times are back to normal.",
        date: "11 February, 09:14 UTC",
        dateTime: "2026-02-11T09:14:00Z",
      },
      {
        status: "Investigating",
        text: "Requests are taking longer than usual.",
        date: "11 February, 09:00 UTC",
        dateTime: "2026-02-11T09:00:00Z",
      },
    ],
  },
];

const MAINTENANCE: ServiceStatusIncident[] = [
  {
    id: "search-upgrade",
    title: "Search index upgrade",
    state: "maintenance",
    status: "Scheduled",
    services: ["Search"],
    updates: [
      {
        status: "Scheduled",
        text: "Search results may be a few minutes behind while the index is rebuilt.",
        date: "4 April, 02:00 to 03:00 UTC",
        dateTime: "2026-04-04T02:00:00Z",
      },
    ],
  },
];

const meta: Meta<typeof ServiceStatus> = {
  title: "Components/App Blocks/ServiceStatus",
  component: ServiceStatus,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The body of a public status page: an overall banner, each service with its uptime history, and incidents.",
      },
    },
  },
  argTypes: {
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
    legend: { control: "boolean" },
    actions: { control: false },
    footer: { control: false },
    noIncidents: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof ServiceStatus>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    tone: "default",
    padding: "md",
    width: "lg",
    legend: true,
    title: "System status",
    description: "How every part of the product is doing right now.",
    overall: {
      state: "operational",
      title: "All systems operational",
      updated: "Updated 2 minutes ago",
      updatedDateTime: "2026-03-31T15:02:00Z",
    },
    services: SERVICES,
    servicesTitle: "Services",
    stateLabels: STATE_LABELS,
    noDataLabel: "No data",
    incidentsTitle: "Incidents",
    noIncidents: "No incidents in the last 14 days.",
  },
};

/** A quiet day: the banner, three services with ninety days each, the legend, and no incidents. */
export const Default: Story = {
  render: () => (
    <ServiceStatus
      data-testid="service-status"
      title="System status"
      description="How every part of the product is doing right now."
      overall={{
        state: "operational",
        title: "All systems operational",
        updated: "Updated 2 minutes ago",
        updatedDateTime: "2026-03-31T15:02:00Z",
      }}
      services={SERVICES}
      servicesTitle="Services"
      stateLabels={STATE_LABELS}
      incidentsTitle="Incidents"
      noIncidents="No incidents in the last 14 days."
    />
  ),
};

/** A bad day: every state at once, an open incident with its updates, a past one, and planned maintenance. */
export const Incident: Story = {
  render: () => (
    <ServiceStatus
      data-testid="service-status-incident"
      title="System status"
      overall={{
        state: worstServiceState(TROUBLED),
        title: "Webhooks are down",
        description: "We know what went wrong and a fix is going out.",
        updated: "Updated 1 minute ago",
        updatedDateTime: "2026-03-31T14:21:00Z",
      }}
      services={TROUBLED}
      servicesTitle="Services"
      stateLabels={STATE_LABELS}
      noDataLabel="No data"
      incidents={INCIDENTS}
      incidentsTitle="Incidents"
      maintenance={MAINTENANCE}
      maintenanceTitle="Scheduled maintenance"
      footer={<Button intent="secondary">Subscribe to updates</Button>}
    />
  ),
};

/** Services alone, with no history: a state in words for each, and so no legend. */
export const ServicesOnly: Story = {
  render: () => (
    <ServiceStatus
      data-testid="service-status-services"
      width="md"
      title="System status"
      services={TROUBLED.map(({ ticks: _ticks, uptime: _uptime, ...service }) => service)}
      stateLabels={STATE_LABELS}
    />
  ),
};

/** On an inverse band, during planned maintenance. */
export const Inverse: Story = {
  render: () => (
    <ServiceStatus
      data-testid="service-status-inverse"
      tone="inverse"
      title="System status"
      overall={{
        state: "maintenance",
        title: "Planned maintenance in progress",
        description: "Search may be a few minutes behind until 03:00 UTC.",
      }}
      services={[
        SERVICES[0]!,
        { ...TROUBLED[4]!, uptime: "99.95% uptime over 90 days" },
        SERVICES[2]!,
      ]}
      stateLabels={STATE_LABELS}
      maintenance={MAINTENANCE}
      maintenanceTitle="Scheduled maintenance"
    />
  ),
};
