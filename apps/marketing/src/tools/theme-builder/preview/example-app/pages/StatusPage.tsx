import { useRef, useState, type FormEvent } from "react";
import { Alert, Button, Input } from "@ui-organized/react";
import {
  ServiceStatus,
  worstServiceState,
  type ServiceStatusIncident,
  type ServiceStatusService,
  type ServiceStatusState,
  type ServiceStatusTick,
} from "@ui-organized/react-blocks";
import { useBuilderStore } from "../../../state/themeState";
import { useAppIcon } from "../icons";
import { SiteFooter, SiteHeader } from "./SiteChrome";
import styles from "./StatusPage.module.css";

/**
 * status.mossway.co: whether the app, the Pods' cloud and the store are up,
 * the last ninety days of each, and what went wrong when something did.
 *
 * One ServiceStatus block is the page. It holds nothing: the histories below
 * are written out by hand, the banner's state is the worst of the services
 * (the block's own `worstServiceState`), and its words are the page's.
 */

// ─── History ──────────────────────────────────────────────────────────────────

const DAYS = 90;
/** The app's "today", as everywhere else in Mossway. */
const TODAY = Date.UTC(2026, 10, 30);
const DAY_MS = 86_400_000;
const DAY = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

type TickState = ServiceStatusTick["state"];

/** A day that was not an ordinary one: its state, and what happened. */
type Event = [state: TickState, note: string];

const QUIET: Record<TickState, string> = {
  operational: "No downtime",
  degraded: "Slow for part of the day",
  "partial-outage": "Down for some people",
  "major-outage": "Down",
  maintenance: "Planned maintenance",
  "no-data": "No data: not launched yet",
};

/**
 * Ninety days, oldest first. `events` is keyed by how many days ago the day
 * was (0 is today); `since` leaves every day before a service launched blank.
 */
function history(events: Record<number, Event> = {}, since = DAYS): ServiceStatusTick[] {
  return Array.from({ length: DAYS }, (_, i) => {
    const ago = DAYS - 1 - i;
    const date = DAY.format(TODAY - ago * DAY_MS);
    if (ago >= since) return { state: "no-data", label: `${date}: ${QUIET["no-data"]}` };
    const [state, note] = events[ago] ?? ["operational", QUIET.operational];
    return { state, label: `${date}: ${note}` };
  });
}

// ─── Services ─────────────────────────────────────────────────────────────────

const SERVICES: ServiceStatusService[] = [
  {
    id: "app",
    name: "Mossway app",
    description: "The iPhone and Android apps, and the garden's live view.",
    state: "operational",
    uptime: "99.98% uptime over 90 days",
    ticks: history({ 33: ["degraded", "18 minutes of slow sign-ins"] }),
  },
  {
    id: "cloud",
    name: "Device cloud",
    description: "Where every Pod sends its readings and fetches its schedule.",
    state: "operational",
    uptime: "99.81% uptime over 90 days",
    ticks: history({
      12: ["major-outage", "1 hour 34 minutes down. Pods kept to their last schedule"],
      11: ["degraded", "Readings arrived up to 20 minutes late"],
      58: ["maintenance", "Planned maintenance, 40 minutes"],
    }),
  },
  {
    id: "store",
    name: "Online store",
    description: "mossway.co, the cart and checkout.",
    state: "operational",
    uptime: "99.99% uptime over 90 days",
    ticks: history({ 3: ["degraded", "9 minutes of slow checkouts on Black Friday"] }),
  },
  {
    id: "firmware",
    name: "Firmware updates",
    description: "Overnight updates for Pod 2 and Pod Max.",
    state: "degraded",
    uptime: "99.72% uptime over 90 days",
    ticks: history({
      0: ["degraded", "Updates are downloading slowly"],
      1: ["degraded", "Updates downloaded slowly for 3 hours"],
      47: ["partial-outage", "Pod Max updates paused for 2 hours"],
    }),
  },
  {
    id: "api",
    name: "Developer API",
    description: "Readings, schedules and webhooks for your own tools.",
    state: "operational",
    uptime: "99.95% uptime over 90 days",
    ticks: history({
      12: ["partial-outage", "Webhooks delayed for 1 hour 34 minutes"],
      70: ["degraded", "26 minutes of slow responses"],
    }),
  },
  {
    id: "sensor",
    name: "Soil Sensor sync",
    description: "Launched with the Soil Sensor in October.",
    state: "operational",
    uptime: "100% uptime since launch",
    // Six weeks old: the days before it launched have nothing to show.
    ticks: history({}, 44),
  },
];

const STATE_LABELS: Record<ServiceStatusState, string> = {
  operational: "Operational",
  degraded: "Degraded",
  "partial-outage": "Partial outage",
  "major-outage": "Major outage",
  maintenance: "Maintenance",
};

/** The banner's words for each state the services can add up to. */
const OVERALL: Record<ServiceStatusState, { title: string; description: string }> = {
  operational: {
    title: "All systems operational",
    description: "Every Pod is talking to the cloud and the store is taking orders.",
  },
  degraded: {
    title: "One service is running slowly",
    description:
      "Firmware updates are taking longer than usual. Your Pod keeps growing either way.",
  },
  "partial-outage": {
    title: "Some people can't reach a service",
    description: "We're working on it. Your Pod keeps to its last schedule in the meantime.",
  },
  "major-outage": {
    title: "A service is down",
    description: "We're working on it. Your Pod keeps to its last schedule in the meantime.",
  },
  maintenance: {
    title: "Planned maintenance is under way",
    description: "Some features pause while we work. Nothing is lost.",
  },
};

// ─── Incidents ────────────────────────────────────────────────────────────────

const INCIDENTS: ServiceStatusIncident[] = [
  {
    id: "firmware-slow",
    title: "Firmware 4.2.0 is downloading slowly",
    state: "degraded",
    status: "Monitoring",
    services: ["Firmware updates"],
    updates: [
      {
        status: "Monitoring",
        text: "We added download servers in Europe. New updates finish in about ten minutes; Pods that timed out try again tonight.",
        date: "Nov 30, 9:10 am PT",
        dateTime: "2026-11-30T17:10:00Z",
      },
      {
        status: "Identified",
        text: "More Pods than we planned for asked for 4.2.0 at once, after Black Friday's deliveries were plugged in.",
        date: "Nov 29, 10:40 pm PT",
        dateTime: "2026-11-30T06:40:00Z",
      },
      {
        status: "Investigating",
        text: "Some Pods are taking over an hour to update, and a few are giving up. Nothing is wrong with the Pods themselves.",
        date: "Nov 29, 9:55 pm PT",
        dateTime: "2026-11-30T05:55:00Z",
      },
    ],
  },
  {
    id: "cloud-outage",
    title: "Pods could not reach the device cloud",
    state: "major-outage",
    status: "Resolved",
    services: ["Device cloud", "Developer API"],
    updates: [
      {
        status: "Resolved",
        text: "Every Pod is back online and the readings it stored while offline have been uploaded. We are sorry for the gap in your charts.",
        date: "Nov 18, 4:02 pm PT",
        dateTime: "2026-11-19T00:02:00Z",
      },
      {
        status: "Identified",
        text: "A certificate on the cloud's front door expired a day early. Pods refuse a connection they can't verify, which is what they should do.",
        date: "Nov 18, 2:51 pm PT",
        dateTime: "2026-11-18T22:51:00Z",
      },
      {
        status: "Investigating",
        text: "Pods show as offline in the app. They are still lighting and watering on their last schedule.",
        date: "Nov 18, 2:28 pm PT",
        dateTime: "2026-11-18T22:28:00Z",
      },
    ],
  },
];

const MAINTENANCE: ServiceStatusIncident[] = [
  {
    id: "database-move",
    title: "Moving the readings database",
    state: "maintenance",
    status: "Scheduled",
    services: ["Device cloud", "Developer API"],
    updates: [
      {
        status: "Scheduled",
        text: "On Sunday, Dec 6, from 1 am to 2 am PT, charts in the app stop updating while we move to faster storage. Pods store their readings and send them afterwards.",
        date: "Posted Nov 27",
        dateTime: "2026-11-27T18:00:00Z",
      },
    ],
  },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

/** The way to hear about the next incident: one field, checked here, sent nowhere. */
function Subscribe() {
  const icon = useAppIcon();
  const inputRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [sentTo, setSentTo] = useState<string | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const address = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(address)) {
      setError("Enter an email address, like you@example.com.");
      inputRef.current?.focus();
      return;
    }
    setSentTo(address);
    setEmail("");
  };

  return (
    <div className={styles.subscribe}>
      <div className={styles.subscribeText}>
        <h2 className={styles.subscribeTitle}>Hear about it first</h2>
        <p className={styles.subscribeNote}>
          One email when something breaks and one when it's fixed. Nothing else.
        </p>
      </div>
      <form className={styles.subscribeForm} noValidate onSubmit={submit}>
        <div className={styles.subscribeField}>
          <Input
            ref={inputRef}
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            startIcon={icon("mail")}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(undefined);
            }}
            error={error}
          />
        </div>
        <Button type="submit" className={styles.subscribeButton}>
          Subscribe
        </Button>
      </form>
      <div role="status" className={styles.subscribeResult}>
        {sentTo && (
          <Alert variant="success" title="You're subscribed" onDismiss={() => setSentTo(null)}>
            We'll write to {sentTo} about incidents and planned maintenance.
          </Alert>
        )}
      </div>
    </div>
  );
}

export function StatusPage() {
  const icon = useAppIcon();
  const go = useBuilderStore((s) => s.setActiveExample);
  const overall = worstServiceState(SERVICES);

  return (
    <div className={styles.root}>
      <SiteHeader />

      <ServiceStatus
        className={styles.main}
        headingLevel={1}
        eyebrow="Status"
        title="Mossway status"
        description="The app, the cloud your Pod talks to and the store, checked every minute from four continents."
        actions={
          <Button intent="secondary" icon={icon("chat")} onClick={() => go("contact")}>
            Report a problem
          </Button>
        }
        overall={{
          state: overall,
          ...OVERALL[overall],
          updated: "Updated 2 minutes ago",
          updatedDateTime: "2026-11-30T17:58:00Z",
        }}
        servicesTitle="Services"
        services={SERVICES}
        stateLabels={STATE_LABELS}
        noDataLabel="No data"
        incidentsTitle="Incidents"
        incidents={INCIDENTS}
        noIncidents="No incidents in the last 90 days."
        maintenanceTitle="Planned maintenance"
        maintenance={MAINTENANCE}
        footer={<Subscribe />}
      />

      <SiteFooter />
    </div>
  );
}
