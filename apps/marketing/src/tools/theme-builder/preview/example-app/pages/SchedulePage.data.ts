/**
 * The Schedule's calendars and events: the team's November and December 2026,
 * centred on launch week, Monday 30 November to Sunday 6 December, when the
 * Pod Max goes on sale.
 */

/** The page's "today" and the time the red line marks. */
export const TODAY = "2026-11-30";
export const NOW_TIME = "10:40";

export type CalendarId = "launches" | "support" | "workshops" | "personal";

export interface TeamCalendar {
  id: CalendarId;
  label: string;
  /** Which `--color-chart-N` the calendar is drawn in. */
  chart: number;
}

export const CALENDARS: TeamCalendar[] = [
  { id: "launches", label: "Launches", chart: 1 },
  { id: "support", label: "Support rota", chart: 2 },
  { id: "workshops", label: "Workshops", chart: 3 },
  { id: "personal", label: "Personal", chart: 4 },
];

export interface CalendarEvent {
  id: string;
  title: string;
  calendar: CalendarId;
  /** ISO date of the (first) day. */
  date: string;
  /** `HH:MM`. Absent for an all-day event. */
  start?: string;
  end?: string;
  /** Last day of an all-day event that runs over several, inclusive. */
  until?: string;
  location?: string;
  notes?: string;
  /** TEAM ids. */
  attendees: string[];
  /** Shared by every occurrence of a repeating event. */
  series?: string;
}

const EVERYONE = ["vinny", "carmela", "adriana", "christopher", "meadow", "silvio"];

/** Nine weeks of the support rota, Monday 2 November to Sunday 3 January. */
function rota(): CalendarEvent[] {
  const weekday = ["adriana", "meadow", "christopher", "adriana", "carmela", "meadow", "adriana", "carmela", "christopher"];
  const weekend = ["carmela", "adriana", "carmela", "meadow", "meadow", "carmela", "christopher", "meadow", "adriana"];
  const names: Record<string, string> = {
    carmela: "Carmela Soprano",
    adriana: "Adriana La Cerva",
    meadow: "Meadow Soprano",
    christopher: "Christopher Moltisanti",
  };
  const out: CalendarEvent[] = [];
  for (let w = 0; w < 9; w++) {
    const monday = new Date(Date.UTC(2026, 10, 2 + w * 7));
    const iso = (offset: number) => new Date(monday.getTime() + offset * 86_400_000).toISOString().slice(0, 10);
    out.push({
      id: `rota-${w}`,
      title: `On call: ${names[weekday[w]!]}`,
      calendar: "support",
      date: iso(0),
      until: iso(4),
      notes: "First reply to every new ticket within two hours, 08:00 to 18:00.",
      attendees: [weekday[w]!],
    });
    out.push({
      id: `rota-weekend-${w}`,
      title: `Weekend cover: ${names[weekend[w]!]}`,
      calendar: "support",
      date: iso(5),
      until: iso(6),
      notes: "Checks the inbox at 10:00 and 16:00. Urgent tickets only.",
      attendees: [weekend[w]!],
    });
  }
  return out;
}

export const EVENTS: CalendarEvent[] = [
  ...rota(),

  // ── Launch week ────────────────────────────────────────────────────────────
  {
    id: "go-no-go",
    title: "Pod Max launch: go/no-go",
    calendar: "launches",
    date: "2026-11-30",
    start: "14:00",
    end: "15:00",
    location: "Studio, first floor",
    notes: "Final check of stock, the store page and the press kit. The launch goes ahead unless something here says otherwise.",
    attendees: ["vinny", "christopher", "adriana", "meadow", "silvio"],
  },
  {
    id: "support-briefing",
    title: "Support briefing: Pod Max",
    calendar: "support",
    date: "2026-11-30",
    start: "11:00",
    end: "11:30",
    location: "Video call",
    notes: "Meadow walks the support team through setup, the new taller arm and the questions we expect on day one.",
    attendees: ["carmela", "adriana", "meadow"],
  },
  {
    id: "press-briefing",
    title: "Press briefing: Pod Max",
    calendar: "launches",
    date: "2026-12-01",
    start: "11:00",
    end: "11:45",
    location: "Video call",
    notes: "Embargoed briefing with three home and tech editors. Their review units arrived last week.",
    attendees: ["christopher", "vinny"],
  },
  {
    id: "run-club",
    title: "Run club",
    calendar: "personal",
    date: "2026-12-01",
    start: "07:30",
    end: "08:15",
    location: "Roundhay Park",
    attendees: ["vinny"],
  },
  {
    id: "dentist",
    title: "Dentist",
    calendar: "personal",
    date: "2026-12-01",
    start: "16:30",
    end: "17:15",
    location: "Oakwood Dental",
    attendees: ["vinny"],
  },
  {
    id: "run-through",
    title: "Workshop run-through",
    calendar: "workshops",
    date: "2026-12-02",
    start: "14:00",
    end: "14:45",
    location: "Kitchen studio",
    notes: "Camera check, the sowing demo and the five questions we always get.",
    attendees: ["christopher", "carmela", "silvio"],
  },
  {
    id: "store-sign-off",
    title: "Store page sign-off",
    calendar: "launches",
    date: "2026-12-02",
    start: "16:00",
    end: "16:30",
    notes: "Last look at the Pod Max page, photography and copy, before it goes public.",
    attendees: ["silvio", "christopher", "vinny"],
  },
  {
    id: "basil-live",
    title: "Live: Grow basil indoors",
    calendar: "workshops",
    date: "2026-12-02",
    start: "18:00",
    end: "19:00",
    location: "Livestream from the kitchen studio",
    notes: "Free live session for customers: sowing, light schedules and the first harvest. 214 people have registered.",
    attendees: ["christopher", "carmela"],
  },
  {
    id: "launch-cover",
    title: "Launch-day support cover",
    calendar: "support",
    date: "2026-12-03",
    start: "08:00",
    end: "12:00",
    location: "Support room",
    notes: "Three of us on the inbox and chat for the first morning. Pre-written answers are in Saved replies.",
    attendees: ["carmela", "adriana", "silvio"],
  },
  {
    id: "launch",
    title: "Pod Max launch",
    calendar: "launches",
    date: "2026-12-03",
    start: "09:00",
    end: "10:00",
    location: "Launch room and #pod-max",
    notes: "Pod Max goes live on the Store at 09:00. Christopher sends the newsletter at 09:05 and Carmela watches the inbox.",
    attendees: EVERYONE,
  },
  {
    id: "launch-dinner",
    title: "Launch dinner",
    calendar: "launches",
    date: "2026-12-03",
    start: "19:00",
    end: "21:00",
    location: "The Greenhouse, Chapel Allerton",
    notes: "Table for six at seven. Vinny's treat.",
    attendees: EVERYONE,
  },
  {
    id: "stocktake",
    title: "Warehouse stocktake",
    calendar: "launches",
    date: "2026-12-02",
    location: "Mossway warehouse, Leeds",
    notes: "Every Pod Max counted twice before launch day. The warehouse ships nothing else today.",
    attendees: ["adriana"],
  },
  {
    id: "lunch-silvio",
    title: "Lunch with Silvio",
    calendar: "personal",
    date: "2026-12-04",
    start: "12:30",
    end: "13:30",
    location: "Café Lento",
    attendees: ["vinny", "silvio"],
  },
  {
    id: "retro",
    title: "Launch retro",
    calendar: "launches",
    date: "2026-12-04",
    start: "15:00",
    end: "16:00",
    location: "Studio, first floor",
    notes: "What went well, what we'd change, and the first two days of numbers.",
    attendees: EVERYONE,
  },
  {
    id: "kids-herbs",
    title: "Windowsill herbs for kids",
    calendar: "workshops",
    date: "2026-12-05",
    start: "10:00",
    end: "11:30",
    location: "Leeds Central Library",
    notes: "Hands-on session for ages 6 to 11. Every child takes home a pot of chives.",
    attendees: ["meadow", "silvio"],
  },
  {
    id: "parkrun",
    title: "Parkrun",
    calendar: "personal",
    date: "2026-12-05",
    start: "09:00",
    end: "09:45",
    location: "Roundhay Park",
    attendees: ["vinny"],
  },

  // ── The rest of November and December ──────────────────────────────────────
  {
    id: "photo-shoot",
    title: "Pod Max photo shoot",
    calendar: "launches",
    date: "2026-11-16",
    start: "10:00",
    end: "16:00",
    location: "Kitchen studio",
    attendees: ["silvio", "christopher"],
  },
  {
    id: "salad-live",
    title: "Live: Salad greens in winter",
    calendar: "workshops",
    date: "2026-11-18",
    start: "18:00",
    end: "19:00",
    location: "Livestream",
    attendees: ["christopher", "meadow"],
  },
  {
    id: "black-friday",
    title: "Black Friday sale",
    calendar: "launches",
    date: "2026-11-27",
    until: "2026-11-29",
    notes: "20% off seed pods and the Grow Light Bar.",
    attendees: ["christopher", "adriana"],
  },
  {
    id: "microgreens-live",
    title: "Live: Microgreens in ten days",
    calendar: "workshops",
    date: "2026-12-09",
    start: "18:00",
    end: "19:00",
    location: "Livestream",
    attendees: ["christopher", "carmela"],
  },
  {
    id: "winter-pods",
    title: "Winter seed pod range: kickoff",
    calendar: "launches",
    date: "2026-12-10",
    start: "10:00",
    end: "11:00",
    attendees: ["vinny", "christopher", "silvio", "adriana"],
  },
  {
    id: "gift-guide",
    title: "Gift guide newsletter",
    calendar: "launches",
    date: "2026-12-15",
    start: "09:00",
    end: "09:30",
    attendees: ["christopher"],
  },
  {
    id: "chili-live",
    title: "Live: Chili peppers from seed",
    calendar: "workshops",
    date: "2026-12-16",
    start: "18:00",
    end: "19:00",
    location: "Livestream",
    attendees: ["christopher", "meadow"],
  },
  {
    id: "school-play",
    title: "School play",
    calendar: "personal",
    date: "2026-12-17",
    start: "14:00",
    end: "15:00",
    attendees: ["vinny"],
  },
];

/**
 * The Pod Max launch plan by team, from the product photos to launch day,
 * which is a milestone: it starts and ends on the 3rd. A task ends at the
 * start of its `end` day, so 9 to 18 November is nine days' work.
 */
export const LAUNCH_PLAN = [
  { task: "Product photos", team: "Design", start: "2026-11-09", end: "2026-11-18" },
  { task: "Store page", team: "Design", start: "2026-11-16", end: "2026-12-02" },
  { task: "Checkout changes", team: "Engineering", start: "2026-11-09", end: "2026-11-27" },
  { task: "Load testing", team: "Engineering", start: "2026-11-23", end: "2026-12-01" },
  { task: "Press kit", team: "Marketing", start: "2026-11-18", end: "2026-12-01" },
  { task: "Launch emails", team: "Marketing", start: "2026-11-26", end: "2026-12-04" },
  { task: "Launch", team: "Marketing", start: "2026-12-03", end: "2026-12-03" },
];
