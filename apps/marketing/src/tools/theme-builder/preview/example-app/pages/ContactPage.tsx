import { useEffect, useRef, useState } from "react";
import { AvatarLabel, Button, useToastManager } from "@ui-organized/react";
import {
  CallToAction,
  Contact,
  ContactDialog,
  Locations,
  type ContactField,
  type ContactMethod,
  type ContactTopics,
  type Location,
} from "@ui-organized/react-blocks";
import { useAppIcon } from "../icons";
import { COMPANY, PRODUCTS, TEAM } from "../data";
import { personPhoto } from "../photos";
import { SiteFooter, SiteHeader, asButton } from "./SiteChrome";
import styles from "./ContactPage.module.css";

/**
 * mossway.co/contact: the grow line's form, the three places in Leeds a
 * person can walk into, and a demo request for anyone growing for a crowd.
 *
 * Built from blocks: a Contact form beside the ways to get in touch, Locations
 * with a map drawn here (no tiles, no map library, nothing fetched), a
 * CallToAction and a ContactDialog. Nothing is sent anywhere: a submission
 * waits a second and succeeds, the way it would against a real inbox.
 */

type SendStatus = "idle" | "submitting" | "success";

/** How long the pretend inbox takes to answer. */
const SEND_MS = 1100;

/**
 * A send that goes nowhere: `submitting` for about a second, then `success`.
 * The timer is cleared when the page is left mid-send.
 */
function useFakeSend(): [SendStatus, () => void, () => void] {
  const [status, setStatus] = useState<SendStatus>("idle");
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const send = () => {
    setStatus("submitting");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus("success"), SEND_MS);
  };
  const reset = () => {
    window.clearTimeout(timer.current);
    setStatus("idle");
  };
  return [status, send, reset];
}

// ─── Content ──────────────────────────────────────────────────────────────────

const CARMELA = TEAM.find((m) => m.id === "carmela") ?? TEAM[0]!;

const TOPICS: ContactTopics = {
  label: "What is this about?",
  options: [
    // One word each: the control shares the form's width between them, and clips what doesn't fit.
    { value: "plants", label: "Plants" },
    { value: "order", label: "Orders" },
    { value: "trade", label: "Trade" },
    { value: "press", label: "Press" },
  ],
};

const GARDENS = PRODUCTS.filter((p) => p.category === "Gardens");

const FIELDS: ContactField[] = [
  { name: "name", label: "Your name", required: true, autoComplete: "name", width: "half" },
  {
    name: "email",
    label: "Email",
    type: "email",
    required: true,
    autoComplete: "email",
    placeholder: "you@example.com",
    width: "half",
  },
  {
    name: "garden",
    label: "Your garden",
    type: "select",
    placeholder: "Pick one",
    options: [
      ...GARDENS.map((p) => ({ value: p.id, label: p.name })),
      { value: "none", label: "I don't have one yet" },
    ],
    width: "half",
  },
  {
    name: "order",
    label: "Order number",
    placeholder: "#10482",
    description: "If this is about an order.",
    width: "half",
  },
  {
    name: "message",
    label: "How can we help?",
    type: "textarea",
    required: true,
    description: "For a plant that's struggling, tell us the variety and how many days it's been.",
  },
];

const DEMO_FIELDS: ContactField[] = [
  { name: "name", label: "Your name", required: true, autoComplete: "name", width: "half" },
  {
    name: "email",
    label: "Work email",
    type: "email",
    required: true,
    autoComplete: "email",
    width: "half",
  },
  { name: "company", label: "Kitchen or company", required: true, autoComplete: "organization" },
  {
    name: "gardens",
    label: "How many gardens?",
    type: "select",
    required: true,
    placeholder: "Pick a range",
    options: [
      { value: "1-5", label: "1 to 5" },
      { value: "6-20", label: "6 to 20" },
      { value: "21+", label: "More than 20" },
    ],
  },
  {
    name: "notes",
    label: "Anything we should know?",
    type: "textarea",
    placeholder: "What you cook, where the gardens would live.",
  },
];

/** Where each place sits on the drawn map, in the map's own 800 × 600 units. */
const PLACES = [
  { id: "workshop", short: "Workshop", x: 236, y: 396 },
  { id: "shop", short: "Shop", x: 452, y: 268 },
  { id: "market", short: "Market stall", x: 618, y: 176 },
] as const;

type PlaceId = (typeof PLACES)[number]["id"];

// ─── Map ──────────────────────────────────────────────────────────────────────

const MAP = { width: 800, height: 600, zoom: 1.6 };

/** The map's shift and scale that puts a place in the middle, without showing past its edges. */
function focusOn(place: (typeof PLACES)[number] | undefined): string {
  if (!place) return "translate(0px, 0px) scale(1)";
  const clamp = (value: number, min: number) => Math.min(0, Math.max(min, value));
  const x = clamp(MAP.width / 2 - place.x * MAP.zoom, MAP.width - MAP.width * MAP.zoom);
  const y = clamp(MAP.height / 2 - place.y * MAP.zoom, MAP.height - MAP.height * MAP.zoom);
  return `translate(${x}px, ${y}px) scale(${MAP.zoom})`;
}

/**
 * Central Leeds as Mossway would draw it: the river, the canal basin, a park,
 * the streets and a pin for each place. The selected place's pin takes the
 * brand colour and its name, and the map moves in on it. Colours are the
 * theme's, so the map re-themes with everything else.
 *
 * The list beside it is the control a keyboard and a screen reader use; the
 * pins are a second way in for a pointer, so the drawing itself is one image.
 */
function LeedsMap({
  selected,
  onSelect,
}: {
  selected: PlaceId | null;
  onSelect: (id: PlaceId) => void;
}) {
  const current = PLACES.find((p) => p.id === selected);
  return (
    <svg
      className={styles.map}
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={
        current
          ? `A drawn map of central Leeds, centred on Mossway's ${current.short.toLowerCase()}`
          : "A drawn map of central Leeds, with Mossway's workshop, shop and market stall marked"
      }
    >
      <g className={styles.mapCanvas} style={{ transform: focusOn(current) }}>
        <rect className={styles.mapLand} width={MAP.width} height={MAP.height} />

        {/* City blocks, a shade off the land. */}
        <g className={styles.mapBlock}>
          <path d="M40 40h150v110H40zM230 30h170v90H230zM440 40h120v70H440zM690 60h90v150h-90zM40 190h120v120H40zM200 160h180v70H200zM520 300h140v90H520zM700 250h80v110h-80zM330 420h150v90H330zM520 430h130v130H520zM60 470h110v90H60z" />
        </g>

        <path
          className={styles.mapPark}
          d="M560 90c40-22 96-10 108 26s-18 70-62 74-86-18-90-50 12-36 44-50z"
        />
        <path
          className={styles.mapWater}
          d="M-20 330c90-30 150 20 240 6s120-62 210-40 110 86 200 92 150-40 200-30v70c-60-8-110 34-204 28s-120-70-200-90-110 26-204 40-150-34-242-4z"
        />
        <path className={styles.mapWater} d="M250 300h70v40h-70z" />

        {/* Streets, then the two bridges over the river. */}
        <g className={styles.mapRoad}>
          <path d="M0 170h800M0 440h330M480 410h320M180 0v320M410 0v280M670 0v390M500 120l170 60M180 250l230-20M300 370v230M500 420v180" />
        </g>
        <g className={styles.mapRoadMain}>
          <path d="M0 250l410-20 260 40h130M410 230l40 200v170" />
        </g>
        <g className={styles.mapRail}>
          <path d="M0 520c120-20 240-10 330-60s210-60 470-40" />
        </g>

        <g className={styles.mapNames} aria-hidden="true">
          <text x="560" y="486" className={styles.mapNameWater}>
            River Aire
          </text>
          <text x="70" y="160">
            Wellington Street
          </text>
        </g>

        {PLACES.map((place) => {
          const on = place.id === selected;
          return (
            <g
              key={place.id}
              className={styles.pin}
              data-selected={on || undefined}
              transform={`translate(${place.x} ${place.y})`}
              onClick={() => onSelect(place.id)}
            >
              <circle className={styles.pinHit} r="30" cy="-18" />
              <ellipse className={styles.pinShadow} rx="9" ry="3.5" />
              <g className={styles.pinBody}>
                <path d="M0 0c-9-13-16-20-16-29a16 16 0 1 1 32 0c0 9-7 16-16 29z" />
                <circle className={styles.pinDot} cy="-29" r="6" />
              </g>
              {on && (
                <g className={styles.pinLabel} transform="translate(0 -58)">
                  <rect
                    x={-(place.short.length * 4.4 + 12)}
                    y="-13"
                    width={place.short.length * 8.8 + 24}
                    height="24"
                    rx="12"
                  />
                  <text textAnchor="middle" y="4">
                    {place.short}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function ContactPage() {
  const icon = useAppIcon();
  const toast = useToastManager();

  const [status, send] = useFakeSend();
  const [demoStatus, sendDemo, resetDemo] = useFakeSend();
  const [demoOpen, setDemoOpen] = useState(false);
  const [place, setPlace] = useState<PlaceId | null>("workshop");

  // Nothing leaves the preview, so an address or a number is "copied" with a toast.
  const copied = (title: string, description: string) => () =>
    toast.add({ title, description, type: "success" });

  const methods: ContactMethod[] = [
    {
      id: "email",
      icon: icon("mail"),
      title: "The grow line",
      description: "A person answers within one working day.",
      action: { label: "grow@mossway.co", onClick: copied("Address copied", "grow@mossway.co") },
    },
    {
      id: "phone",
      icon: icon("phone"),
      title: "Call the workshop",
      description: "Monday to Friday, 9:00 to 17:00 UK time.",
      action: { label: "0113 496 0142", onClick: copied("Number copied", "0113 496 0142") },
    },
    {
      id: "chat",
      icon: icon("chat"),
      title: "Chat in the app",
      description: "Send a photo of the plant and we'll tell you what it wants.",
    },
  ];

  const directions = (name: string) => ({
    label: "Get directions",
    onClick: copied("Directions on their way", `We'd open your maps app at ${name}.`),
  });

  const locations: Location[] = [
    {
      id: "workshop",
      name: "The workshop",
      address: ["Unit 4, Tannery Yard", "Leeds LS11 9XW"],
      details: [
        { label: "Open", value: "Mon to Fri, 9:00 to 17:00" },
        { label: "Good for", value: "Repairs, returns, a look at how a Pod is built" },
      ],
      action: directions("the workshop"),
    },
    {
      id: "shop",
      name: "The shop on Corn Mill Row",
      address: ["12 Corn Mill Row", "Leeds LS1 6QT"],
      details: [
        { label: "Open", value: "Tue to Sun, 10:00 to 18:00" },
        { label: "Good for", value: "Every garden growing, and all 40 pod varieties" },
      ],
      action: directions("the shop"),
    },
    {
      id: "market",
      name: "Saturday market stall",
      address: ["Stall 41, Penny Fields Market", "Leeds LS2 7HB"],
      details: [
        { label: "Open", value: "Saturdays, 8:00 to 14:00" },
        { label: "Good for", value: "Seed pods, cuttings and a chat with Vinny" },
      ],
      action: directions("the stall"),
    },
  ];

  const openDemo = () => setDemoOpen(true);

  return (
    <div className={styles.contact}>
      <SiteHeader
        current="contact"
        actions={
          <Button size="sm" icon={icon("video")} onClick={openDemo}>
            Request a demo
          </Button>
        }
      />

      <Contact
        layout="split"
        headingLevel={1}
        eyebrow="Contact"
        title="Talk to the people who grow it"
        description="Six of us make every Pod, and one of us reads every message. Ask about a leggy basil, a late parcel or forty gardens for a restaurant."
        topics={TOPICS}
        fields={FIELDS}
        methods={methods}
        renderLink={asButton}
        media={
          <div className={styles.answers}>
            <AvatarLabel
              name={CARMELA.name}
              src={personPhoto(CARMELA.id)}
              description="Answers the grow line"
              size="md"
              status={CARMELA.status}
              statusLabel="Online"
            />
          </div>
        }
        submitLabel="Send message"
        status={status}
        successTitle="Message sent"
        successMessage={`Thanks. ${CARMELA.name.split(" ")[0]} or one of the team will reply within one working day.`}
        honeypot="website"
        // A filled trap is a script. It is told the same thing and nothing is kept.
        onContactSubmit={() => send()}
        note="We use your address to reply, and for nothing else."
      />

      <Locations
        tone="subtle"
        eyebrow="Visit"
        title="Three places to find us in Leeds"
        description="Come and see a Pod growing before you buy one. Pick a place to find it on the map."
        mapLabel="Map of Mossway's places in Leeds"
        selectable
        selected={place}
        onLocationActivate={(id) => setPlace(id as PlaceId)}
        locations={locations}
        renderLink={asButton}
        map={<LeedsMap selected={place} onSelect={setPlace} />}
      />

      <CallToAction
        tone="inverse"
        title="Growing for a crowd?"
        description="Cafés, offices and schools grow on Pod Max too. See a wall of them running, live from the workshop, in twenty minutes."
        actions={
          <Button size="lg" icon={icon("video")} onClick={openDemo}>
            Request a demo
          </Button>
        }
      />

      <SiteFooter current="contact" />

      {/* Opened from the header and the band above, so it has no trigger of its own. */}
      <ContactDialog
        open={demoOpen}
        onOpenChange={(open) => {
          setDemoOpen(open);
          // Closed, the next opening is a fresh request, not the last one's thanks.
          if (!open) resetDemo();
        }}
        title="Request a demo"
        description={`Twenty minutes on video with ${CARMELA.name.split(" ")[0]}, from a workshop full of gardens. Pick a time once we've replied.`}
        fields={DEMO_FIELDS}
        submitLabel="Request a demo"
        status={demoStatus}
        successTitle="Request sent"
        successMessage="We'll email you three times to choose from, usually the same day."
        honeypot="website"
        onContactSubmit={() => sendDemo()}
        note={`${COMPANY.name} demos are free, and there is no sales call afterwards.`}
      />
    </div>
  );
}
