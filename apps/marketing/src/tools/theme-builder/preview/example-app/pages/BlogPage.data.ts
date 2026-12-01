/**
 * The Mossway Journal: the post on screen, its comments, and the rest of the
 * Journal for "More from the Journal". The article is a list of blocks so the
 * public page and the editor render the same words.
 */

export const POST = {
  slug: "basil-all-winter",
  title: "Basil all winter: a growing guide for short days",
  dek: "Basil is a summer plant that hates a dim, cold windowsill. Here is how to keep a pot of it bushy and sweet from November to March, with or without a Pod.",
  section: "Growing guides",
  topics: "Herbs, lighting and pruning",
  authorId: "mateo",
  /** The post went live on Thursday 26 November 2026 at 08:00. */
  publishedAt: "2026-11-26T08:00",
  readMinutes: 9,
  url: "https://mossway.co/journal/basil-all-winter",
};

export const AUTHOR_BIO =
  "Edits the Journal and grows far too much basil on a north-facing sill, which is how this guide started.";

/** The Pod's schedule for basil, as the app writes it. */
export const SCHEDULE_JSON = `{
  "pod": "kitchen",
  "plant": "basil",
  "light": {
    "photoperiod": "14h",
    "followSunrise": true,
    "earliestStart": "06:30",
    "rampMinutes": 30,
    "intensity": 0.85
  },
  "dark": { "minimum": "8h" },
  "firmware": ">=3.4"
}`;

export type ArticleBlock =
  | { kind: "lede"; text: string }
  | { kind: "p"; text: string }
  | { kind: "h2"; id: string; text: string }
  | { kind: "h3"; text: string }
  | { kind: "quote"; text: string; cite: string }
  | { kind: "ul" | "ol"; items: string[] }
  | { kind: "figure"; caption: string }
  | { kind: "aside" }
  | { kind: "product" };

export const ARTICLE: ArticleBlock[] = [
  {
    kind: "lede",
    text: "Every November our support inbox fills with the same photo: a basil plant that was glossy in September and is now three tall stalks with a few pale leaves at the top. Nothing is wrong with the plant. It is doing exactly what basil does when the days get short.",
  },
  { kind: "h2", id: "why", text: "Why basil sulks in winter" },
  {
    kind: "p",
    text: "Basil comes from the tropics, and it measures the season by light. Below about twelve hours of usable light a day it stops putting energy into leaves and starts stretching toward whatever brightness it can find. A south-facing window in Leeds gets under eight hours of daylight in December, and much of that is too weak to count.",
  },
  {
    kind: "p",
    text: "Cold makes it worse. Basil stops growing below 10°C and blackens at 4°C, and the glass of a winter window can be several degrees colder than the room at night.",
  },
  { kind: "h3", text: "Light matters more than water" },
  {
    kind: "p",
    text: "Most struggling winter basil is overwatered, because a plant that is barely growing barely drinks. Fix the light first and the watering usually sorts itself out. If the soil is still damp a knuckle deep, wait another day.",
  },
  {
    kind: "quote",
    text: "Basil doesn't need a warmer room. It needs a longer day.",
    cite: "Hana Kobayashi, firmware engineer",
  },
  {
    kind: "figure",
    caption:
      "Figure 1. The same Genovese basil six weeks from seed: on a December windowsill (left) and under the Pod's 14-hour schedule (right).",
  },
  { kind: "h2", id: "longer-day", text: "Give it a longer day" },
  {
    kind: "p",
    text: "The fix is to stretch the day back to summer length: 14 to 16 hours of light, then at least eight hours of real dark. Basil needs the dark as well. It is when the plant moves sugars out of its leaves and into new growth.",
  },
  {
    kind: "p",
    text: "On a Pod, the light does this for you. Choose Basil in the app and the schedule switches to a 14-hour day that starts at sunrise, so the plant is lit while you are up and dark while you sleep.",
  },
  { kind: "aside" },
  { kind: "h2", id: "need", text: "What you'll need" },
  {
    kind: "ul",
    items: [
      "A Mossway Pod 2 or Pod Max, or any full-spectrum grow light on a timer.",
      "Herb Seed Pods, or a supermarket plant split into three.",
      "Nutrient Refill, a capful every two weeks once true leaves appear.",
      "Sharp scissors. Pinching with your fingers bruises the stem.",
    ],
  },
  { kind: "h2", id: "prune", text: "Prune early, prune often" },
  {
    kind: "p",
    text: "Basil grows from the top. Leave it alone and it becomes one tall stem; cut it and it branches. Once the plant has three pairs of true leaves, cut the main stem just above the second pair. Two new shoots will grow from that joint within a week.",
  },
  { kind: "h3", text: "A weekly routine" },
  {
    kind: "ol",
    items: [
      "Find the tallest stem and cut it back to just above a pair of leaves.",
      "Pinch out flower buds the day you see them. Once basil flowers, the leaves turn bitter.",
      "Never take more than a third of the plant at once.",
    ],
  },
  { kind: "h2", id: "harvest", text: "Harvest without starting over" },
  {
    kind: "p",
    text: "Harvest the way you prune: from the top, above a leaf pair, never by stripping leaves off the bottom. Three basil plants treated this way give about a cup of leaves a week. That is a jar of pesto a fortnight, all winter.",
  },
  { kind: "product" },
];

// ─── Comments ─────────────────────────────────────────────────────────────────

export interface BlogComment {
  id: string;
  /** A customer id from `data.ts`, or a team member id for staff replies. */
  customerId?: string;
  teamId?: string;
  when: string;
  text: string;
  likes: number;
}

export const COMMENTS: BlogComment[] = [
  {
    id: "k1",
    customerId: "c08",
    when: "2 hours ago",
    text: "Aarhus gets about seven hours of daylight in December, so this is very timely. I moved my Pod off the windowsill after reading this and the cold glass explains a lot.",
    likes: 14,
  },
  {
    id: "k2",
    teamId: "mateo",
    when: "1 hour ago",
    text: "Oliver, that move alone should help within a week. If the top leaves stay pale after that, bump the intensity to 90% in the app.",
    likes: 6,
  },
  {
    id: "k3",
    customerId: "c05",
    when: "Yesterday",
    text: "My nonna would say the same about pinching out the flowers, only louder. Genovese from the Herb Seed Pods has been the best I've grown indoors.",
    likes: 22,
  },
  {
    id: "k4",
    customerId: "c03",
    when: "Yesterday",
    text: "Does follow sunrise still work in Toronto in January, when sunrise is close to 8am? I'd rather the light was on when I make breakfast.",
    likes: 3,
  },
  {
    id: "k5",
    teamId: "hana",
    when: "Yesterday",
    text: "It does, and that's what earliestStart is for. Set it to 06:30 and the day starts then even when the sun is later. The 14 hours still count from that start.",
    likes: 9,
  },
  {
    id: "k6",
    customerId: "c09",
    when: "28 Nov",
    text: "Reading this in a Melbourne summer, where my basil is trying to flower every other day. The pruning routine works just as well in reverse.",
    likes: 11,
  },
  {
    id: "k7",
    customerId: "c12",
    when: "28 Nov",
    text: "Halved my watering on the strength of the light-before-water section. Two weeks on, no more yellow bottom leaves.",
    likes: 7,
  },
  {
    id: "k8",
    customerId: "c06",
    when: "27 Nov",
    text: "Any advice for Thai basil? Mine grows twice as fast and goes woody by week five.",
    likes: 2,
  },
  {
    id: "k9",
    customerId: "c01",
    when: "27 Nov",
    text: "Can confirm the Leeds windowsill figure. Mine looked exactly like the left half of Figure 1 before I bought the Pod.",
    likes: 18,
  },
  {
    id: "k10",
    customerId: "c10",
    when: "26 Nov",
    text: "A cup a week from three plants matches what I get. I'd add: pick in the morning, the leaves are sweeter.",
    likes: 5,
  },
  {
    id: "k11",
    customerId: "c02",
    when: "26 Nov",
    text: "Would love the same guide for coriander. It bolts in my kitchen no matter what I do.",
    likes: 12,
  },
];

/** Comments shown before "Show more". */
export const COMMENTS_SHOWN = 3;

// ─── The rest of the Journal ──────────────────────────────────────────────────

export interface JournalPost {
  id: string;
  title: string;
  excerpt: string;
  section: "Growing guides" | "Recipes" | "Product news" | "Field notes";
  authorId: string;
  date: string;
  minutes: number;
  /** Two chart tokens for the cover art, so every theme repaints it. */
  art: [number, number];
}

export const MORE_POSTS: JournalPost[] = [
  {
    id: "chili",
    title: "Chili Pepper Pods are back, now with Scotch bonnet",
    excerpt: "Four varieties from mild Padrón to properly fierce, and why the hot ones need a longer day than basil.",
    section: "Product news",
    authorId: "mateo",
    date: "24 Nov 2026",
    minutes: 4,
    art: [1, 6],
  },
  {
    id: "sensor",
    title: "Every ten minutes: inside the Soil Sensor",
    excerpt: "How a probe the size of a pencil reads moisture, light and temperature on one AA battery a year.",
    section: "Field notes",
    authorId: "hana",
    date: "17 Nov 2026",
    minutes: 7,
    art: [4, 9],
  },
  {
    id: "salads",
    title: "A week of salads from one Pod",
    excerpt: "Butterhead on Monday, rocket by Wednesday, mizuna for the weekend. A planting plan that keeps the bowl full.",
    section: "Recipes",
    authorId: "sam",
    date: "10 Nov 2026",
    minutes: 5,
    art: [2, 7],
  },
  {
    id: "pod-max",
    title: "Pod Max: what six pods and a taller arm change",
    excerpt: "We doubled the pods and raised the light by 14 cm. Here is what that means for tomatoes, peppers and you.",
    section: "Product news",
    authorId: "riley",
    date: "3 Nov 2026",
    minutes: 6,
    art: [3, 8],
  },
  {
    id: "mint",
    title: "Mint without the takeover",
    excerpt: "Mint will happily strangle everything sharing its Pod. Three ways to keep it to its own corner.",
    section: "Growing guides",
    authorId: "mateo",
    date: "27 Oct 2026",
    minutes: 5,
    art: [5, 2],
  },
  {
    id: "pesto",
    title: "Pesto, three ways, from a single harvest",
    excerpt: "Classic Genovese, a walnut version for the pine-nut-shy, and a winter pesto that leans on parsley.",
    section: "Recipes",
    authorId: "priya",
    date: "20 Oct 2026",
    minutes: 6,
    art: [6, 11],
  },
  {
    id: "spectrum",
    title: "Why we moved to full-spectrum LEDs",
    excerpt: "Pink grow lights work, but nobody wants a kitchen that looks like a nightclub. The trade-offs we measured.",
    section: "Field notes",
    authorId: "hana",
    date: "13 Oct 2026",
    minutes: 8,
    art: [9, 4],
  },
  {
    id: "holiday",
    title: "Holiday mode: leaving your garden for a week",
    excerpt: "What to top up, what to prune and what to switch off before you go, from the people who answer the panicked emails.",
    section: "Growing guides",
    authorId: "jordan",
    date: "6 Oct 2026",
    minutes: 4,
    art: [7, 12],
  },
  {
    id: "chives",
    title: "Chives, from pod to plate in 21 days",
    excerpt: "The fastest herb we sell, and the one most people cut wrong. A short guide to a long-lived plant.",
    section: "Growing guides",
    authorId: "mateo",
    date: "29 Sep 2026",
    minutes: 3,
    art: [10, 1],
  },
];

export const POSTS_PER_PAGE = 3;

export const JOURNAL_SECTIONS = ["Growing guides", "Recipes", "Product news", "Field notes"] as const;
