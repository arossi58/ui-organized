import { useEffect, useMemo, useState, type RefObject } from "react";
import { Alert, Button, useToastManager } from "@ui-organized/react";
import {
  CollectionHeader,
  DetailHeader,
  Events,
  Prose,
  Section,
  type EventItem,
} from "@ui-organized/react-blocks";
import { useBuilderStore } from "../../../state/themeState";
import { useAppIcon } from "../icons";
import {
  BLOG_PHOTOS,
  LANDING_PHOTOS,
  LIFESTYLE_PHOTOS,
  PRODUCT_PHOTOS,
  type Photo,
} from "../photos";
import { SiteFooter, SiteHeader, asButton, asCrumb, underHeader, useViewTop } from "./SiteChrome";
import styles from "./EventsPage.module.css";

/**
 * mossway.co/events: workshops, open days and online sessions, and a page for
 * each with a countdown to its start.
 *
 * Built from blocks: a CollectionHeader whose tabs narrow an Events grid, and,
 * for one event, a DetailHeader with its facts and a `countdown`, the plan in
 * Prose and the other dates in an Events list. The dates are worked out from
 * today, so the next event is always a few days off and its countdown is
 * always running. Registering sends nothing and says it has saved a place.
 */

const KINDS = [
  { id: "workshops", label: "Workshops" },
  { id: "open-days", label: "Open days" },
  { id: "online", label: "Online" },
];

interface Planned {
  id: string;
  title: string;
  kind: string;
  /** Days from today, and the hour it starts, in the visitor's own time. */
  inDays: number;
  hour: number;
  minute?: number;
  /** How long it runs, as it is shown. */
  length: string;
  location: string;
  price: string;
  places: string;
  description: string;
  photo: Photo;
  expect: string;
  plan: string[];
  bring: string;
}

const PLANNED: Planned[] = [
  {
    id: "basil-clinic",
    title: "Winter basil clinic",
    kind: "workshops",
    inDays: 9,
    hour: 18,
    minute: 30,
    length: "90 minutes",
    location: "The workshop, Leeds",
    price: "£15, with a seed pod to take home",
    places: "6 of 24 left",
    description:
      "Bring a sulking plant, or a photo of one, and leave knowing why. Pruning, light and the two mistakes everyone makes.",
    photo: BLOG_PHOTOS.thriving,
    expect:
      "An evening at the long bench with the people who answer the grow line. We start with the three things basil wants in winter, then go round the room plant by plant.",
    plan: [
      "Why a windowsill in December is a tenth of what basil wants",
      "Pruning above the node, with scissors and a plant each",
      "Your plant on the bench: what is wrong and what to do tonight",
      "Pesto, made from what we cut",
    ],
    bring: "A plant if it will travel, or three photos if it will not. We have scissors.",
  },
  {
    id: "pod-max-live",
    title: "Pod Max live: setup and questions",
    kind: "online",
    inDays: 16,
    hour: 19,
    length: "45 minutes",
    location: "Online, with captions",
    price: "Free",
    places: "Open to everyone",
    description:
      "Unboxing to first light in twenty minutes, then as long as it takes to answer what you ask.",
    photo: PRODUCT_PHOTOS["pod-max"]!,
    expect:
      "A live setup of a Pod Max on a kitchen counter, by the engineer who wrote its schedule. The second half is yours: ask anything in the chat.",
    plan: [
      "What is in the box, and the one part people fit backwards",
      "Planting six pods so nothing shades anything else",
      "The sunrise schedule, and when to turn it off",
      "Questions, until they run out",
    ],
    bring: "Your Pod Max if it has arrived, and the app. Neither is needed to follow along.",
  },
  {
    id: "open-day",
    title: "Workshop open day",
    kind: "open-days",
    inDays: 23,
    hour: 10,
    length: "10:00 to 16:00, drop in",
    location: "The workshop, Leeds",
    price: "Free",
    places: "No booking needed",
    description:
      "See where the Pod is made and the shelf every new variety grows on first. Lunch comes off the wall.",
    photo: LIFESTYLE_PHOTOS[1]!,
    expect:
      "The doors are open all day. Walk the line a garden takes from a bare tray to a sealed box, meet the six of us, and eat something that was growing an hour before.",
    plan: [
      "Tours of the build line on the hour",
      "The test shelf: forty varieties, some of them a secret",
      "Seed your own pod at the bench, from eleven",
      "Soup and focaccia at one",
    ],
    bring: "Children, questions and an appetite. The workshop has step-free access throughout.",
  },
  {
    id: "chili-night",
    title: "Chili growers' night",
    kind: "workshops",
    inDays: 37,
    hour: 18,
    length: "2 hours",
    location: "The shop on Corn Mill Row, Leeds",
    price: "£20, with four chili pods",
    places: "11 of 20 left",
    description:
      "Four varieties from Padrón to Scotch bonnet: how to fruit them indoors, and a tasting for the brave.",
    photo: PRODUCT_PHOTOS["chili-pack"]!,
    expect:
      "Chili wants a longer day than anything else we sell. We cover the sixteen-hour schedule, hand pollination with a paintbrush, and when to pick.",
    plan: [
      "Why your chili flowers and then drops them",
      "Pollinating by hand, which takes ten seconds",
      "Picking green or waiting for red",
      "A tasting, mildest first, with milk on the table",
    ],
    bring: "Nothing. Wear something you do not mind sneezing in.",
  },
  {
    id: "seed-swap",
    title: "Seed swap Saturday",
    kind: "open-days",
    inDays: 44,
    hour: 11,
    length: "11:00 to 14:00, drop in",
    location: "The workshop, Leeds",
    price: "Free",
    places: "No booking needed",
    description:
      "Bring the pods you never planted and leave with something you will. Empty pods come back for refilling.",
    photo: PRODUCT_PHOTOS["herb-pack"]!,
    expect:
      "A long table of seed pods, sorted by how hard they are to grow. Put down what you will not use, take what you will, and hand back your empties.",
    plan: [
      "Swap table open from eleven",
      "Refill station: we reseed your empty pods while you wait",
      "What to sow now, a ten-minute talk at noon",
    ],
    bring: "Unused pods in their wrappers, and any empties.",
  },
  {
    id: "api-hour",
    title: "Build on your garden: an hour with the API",
    kind: "online",
    inDays: 58,
    hour: 17,
    length: "60 minutes",
    location: "Online, with captions",
    price: "Free",
    places: "Open to everyone",
    description:
      "Read your garden's light, moisture and tank from your own code, and make it tell you something useful.",
    photo: LANDING_PHOTOS.monitor,
    expect:
      "A live build with the firmware team: from an API key to a script that messages you before the tank runs dry. The code is yours to keep.",
    plan: [
      "Keys, scopes and the one endpoint you need first",
      "Reading a week of readings",
      "An alert before the tank is empty",
      "What people have built, and questions",
    ],
    bring: "A laptop and an API key from your account settings.",
  },
];

/** A planned event with its dates worked out: what the Events block takes, and the rest. */
interface Dated extends Planned {
  at: Date;
  day: string;
  month: string;
  date: string;
  dateTime: string;
  weekday: string;
}

const pad = (n: number) => String(n).padStart(2, "0");

function dated(plan: Planned, today: Date): Dated {
  const at = new Date(today);
  at.setDate(at.getDate() + plan.inDays);
  at.setHours(plan.hour, plan.minute ?? 0, 0, 0);
  const month = at.toLocaleDateString("en-GB", { month: "long" });
  const time = `${pad(at.getHours())}:${pad(at.getMinutes())}`;
  return {
    ...plan,
    at,
    day: String(at.getDate()),
    month: month.slice(0, 3),
    date: `${at.getDate()} ${month} ${at.getFullYear()}, ${time}`,
    // Local time, no zone: the moment the visitor's own clock will show.
    dateTime: `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}T${time}`,
    weekday: at.toLocaleDateString("en-GB", { weekday: "long" }),
  };
}

/**
 * Whether the page is too narrow for a countdown of four units. The block's
 * Timer is a fixed size, and days, hours, minutes and seconds side by side are
 * wider than a phone's column, so there the page leaves the seconds out.
 */
function useNarrow(ref: RefObject<HTMLElement>, below = 420): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) =>
      setNarrow((entry?.contentRect.width ?? below) < below),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, below]);
  return narrow;
}

const kindLabel = (id: string) => KINDS.find((k) => k.id === id)?.label ?? id;

export function EventsPage() {
  const toast = useToastManager();
  const [open, setOpen] = useState<string | null>(null);
  const [kind, setKind] = useState<string | null>(null);
  const [going, setGoing] = useState<Set<string>>(() => new Set());
  const rootRef = useViewTop<HTMLDivElement>(open);
  const narrow = useNarrow(rootRef);

  // Once, when the page opens: the dates must not move while it is on screen.
  const events = useMemo(() => {
    const today = new Date();
    return PLANNED.map((plan) => dated(plan, today));
  }, []);

  const register = (event: Dated) => {
    setGoing((prev) => new Set(prev).add(event.id));
    toast.add({
      title: "Your place is saved",
      description: `${event.title}, ${event.weekday} ${event.date}.`,
      type: "success",
    });
  };

  const item = (event: Dated, withImage: boolean): EventItem => ({
    id: event.id,
    title: event.title,
    day: event.day,
    month: event.month,
    date: event.date,
    dateTime: event.dateTime,
    location: event.location,
    description: event.description,
    tags: [kindLabel(event.kind), event.price.split(",")[0]!],
    image: withImage
      ? { src: event.photo.src, alt: "", width: event.photo.width, height: event.photo.height }
      : undefined,
    render: asButton(),
    onClick: () => setOpen(event.id),
    action: going.has(event.id)
      ? { label: "See your place", render: asButton(), onClick: () => setOpen(event.id) }
      : { label: "Save a place", render: asButton(), onClick: () => register(event) },
  });

  const current = open ? events.find((e) => e.id === open) : undefined;
  const next = events[0]!;
  const shown = kind ? events.filter((e) => e.kind === kind) : events;

  return (
    <div ref={rootRef} className={styles.events}>
      <SiteHeader current={current ? undefined : "events"} />

      <div className={styles.main}>
        {current ? (
          <EventView
            key={current.id}
            event={current}
            going={going.has(current.id)}
            narrow={narrow}
            onRegister={() => register(current)}
            onBack={() => setOpen(null)}
            more={events.filter((e) => e.id !== current.id).map((e) => item(e, false))}
          />
        ) : (
          <>
            <CollectionHeader
              padding="sm"
              eyebrow="Events"
              title="Come and grow something with us"
              description="Evenings at the workshop bench, open days with lunch off the wall, and online sessions for everyone who is not in Leeds."
              categories={KINDS}
              allLabel="All events"
              filterLabel="Kind of event"
              category={kind}
              onCategoryChange={setKind}
              featured={
                <Alert
                  variant="info"
                  title={`Next up: ${next.title}, ${next.weekday} ${next.date}`}
                >
                  {next.location}. {next.places}.{" "}
                  <Button intent="link" size="sm" onClick={() => setOpen(next.id)}>
                    See the details
                  </Button>
                </Alert>
              }
            />

            <Events
              className={underHeader}
              padding="sm"
              aria-label={kind ? kindLabel(kind) : "All events"}
              variant="cards"
              events={shown.map((e) => item(e, true))}
              noEvents={<p className={styles.note}>Nothing of this kind is planned yet.</p>}
              footer={
                <p className={styles.note} role="status">
                  {shown.length} {shown.length === 1 ? "event" : "events"}
                  {kind ? ` in ${kindLabel(kind)}` : " in the next two months"}. Times are in your
                  own time zone.
                </p>
              }
            />
          </>
        )}
      </div>

      <SiteFooter current={current ? undefined : "events"} />
    </div>
  );
}

// ─── One event ────────────────────────────────────────────────────────────────

function EventView({
  event,
  going,
  narrow,
  more,
  onRegister,
  onBack,
}: {
  event: Dated;
  going: boolean;
  /** Too narrow for the seconds: see `useNarrow`. */
  narrow: boolean;
  more: EventItem[];
  onRegister: () => void;
  onBack: () => void;
}) {
  const icon = useAppIcon();
  const go = useBuilderStore((s) => s.setActiveExample);
  const toast = useToastManager();
  // The countdown reaching zero is the event starting.
  const [started, setStarted] = useState(false);

  return (
    <article>
      <DetailHeader
        layout="split"
        tone="subtle"
        breadcrumbs={[
          { label: "Events", render: asCrumb(), onClick: onBack },
          { label: event.title },
        ]}
        tags={[kindLabel(event.kind), ...(started ? ["Happening now"] : [])]}
        title={event.title}
        description={event.description}
        countdown={{
          to: event.at.getTime(),
          parts: narrow ? ["days", "hours", "minutes"] : undefined,
        }}
        onCountdownComplete={() => setStarted(true)}
        meta={[
          { label: "When", value: `${event.weekday} ${event.date}` },
          { label: "How long", value: event.length },
          {
            label: "Where",
            value: event.location,
            // The places in Leeds are on the Contact page's map.
            ...(event.kind === "online"
              ? {}
              : { render: asButton(), onClick: () => go("contact") }),
          },
          { label: "Price", value: event.price },
          { label: "Places", value: going ? "One of them is yours" : event.places },
        ]}
        actions={
          <>
            <Button icon={icon(going ? "check" : "plus")} disabled={going} onClick={onRegister}>
              {going ? "You're going" : "Save a place"}
            </Button>
            <Button
              intent="secondary"
              icon={icon("schedule")}
              onClick={() =>
                toast.add({
                  title: "Added to your calendar",
                  description: `${event.title}, ${event.date}.`,
                  type: "success",
                })
              }
            >
              Add to calendar
            </Button>
          </>
        }
        media={
          <img
            className={styles.photo}
            src={event.photo.src}
            alt={event.photo.alt}
            width={event.photo.width}
            height={event.photo.height}
            decoding="async"
          />
        }
      />

      <Section width="sm" padding="sm">
        <Prose size="lg">
          <h2>What to expect</h2>
          <p>{event.expect}</p>
          <h2>The plan</h2>
          <ol>
            {event.plan.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <h2>What to bring</h2>
          <p>{event.bring}</p>
        </Prose>
      </Section>

      <Events
        title="More dates"
        description="Everything else on the calendar."
        variant="list"
        events={more}
        actions={
          <Button intent="secondary" size="sm" onClick={onBack}>
            All events
          </Button>
        }
      />
    </article>
  );
}
