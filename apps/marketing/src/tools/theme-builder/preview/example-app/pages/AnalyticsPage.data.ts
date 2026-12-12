/**
 * The Analytics page's numbers: where shoppers come from, what they buy on, and
 * how gardeners use their Pods. Sessions and orders come from the Overview's
 * daily model, so the two pages agree; the rest is fixed here.
 */
import { PRODUCTS } from "../data";
import { TODAY, addDays, daysIn, totals, type Day } from "./OverviewPage.data";

// ─── The last fortnight ───────────────────────────────────────────────────────

/** App sign-ups a day over the fortnight, Black Friday (the 11th day) and on. */
const SIGNUPS = [38, 41, 36, 44, 47, 52, 49, 43, 46, 61, 118, 96, 84, 102];
/** Seed pod reorders a day over the same days. */
const REORDERS = [64, 58, 61, 66, 72, 85, 90, 63, 60, 67, 142, 121, 110, 131];
/** The fortnight before, for the change each figure shows. */
const SIGNUPS_BEFORE = 604;
const REORDERS_BEFORE = 951;

const onlineOrders = (d: Day) => d.desktopOrders + d.mobileOrders;

/** A type, not an interface, so it satisfies the charts' `Record<string, unknown>` rows. */
export type FortnightDay = {
  date: Date;
  sessions: number;
  orders: number;
  signups: number;
  reorders: number;
};

export const FORTNIGHT: FortnightDay[] = daysIn(addDays(TODAY, -13), TODAY).map((d, i) => ({
  date: d.date,
  sessions: d.desktopSessions + d.mobileSessions,
  orders: onlineOrders(d),
  signups: SIGNUPS[i]!,
  reorders: REORDERS[i]!,
}));

const previous = totals(daysIn(addDays(TODAY, -27), addDays(TODAY, -14)));

const sum = (key: keyof Omit<FortnightDay, "date">) => FORTNIGHT.reduce((n, d) => n + d[key], 0);

/** Each figure over the fortnight, and over the fortnight before. */
export const FIGURES = {
  sessions: { now: sum("sessions"), before: previous.sessions },
  orders: { now: sum("orders"), before: previous.onlineOrders },
  signups: { now: sum("signups"), before: SIGNUPS_BEFORE },
  reorders: { now: sum("reorders"), before: REORDERS_BEFORE },
};

/** Store sessions a day, and the share of them that ordered online: a count and a rate. */
export const CONVERSION = FORTNIGHT.map(({ date, sessions, orders }) => ({
  date,
  sessions,
  conversion: orders / sessions,
}));

/**
 * The fortnight's store sessions on the way to an online order. The first
 * stage and the last are the figures above; the shares between are the
 * store's own: 41% look at a Pod, 19% of those add one to the cart, and half
 * of those start the checkout.
 */
export const CHECKOUT_FUNNEL = (() => {
  const viewed = Math.round(FIGURES.sessions.now * 0.41);
  const carted = Math.round(viewed * 0.19);
  return [
    { stage: "Store sessions", sessions: FIGURES.sessions.now },
    { stage: "Viewed a Pod", sessions: viewed },
    { stage: "Added to cart", sessions: carted },
    { stage: "Started checkout", sessions: Math.round(carted * 0.52) },
    { stage: "Ordered", sessions: FIGURES.orders.now },
  ];
})();

// ─── Sessions by source, by week ──────────────────────────────────────────────

export const SOURCES = [
  { key: "search", label: "Search" },
  { key: "social", label: "Social" },
  { key: "email", label: "Email" },
  { key: "referral", label: "Referral" },
  { key: "direct", label: "Direct" },
];

/**
 * Thirteen weeks of store sessions to today, split by where they came from.
 * Social grows into the holidays, and the Black Friday emails lift the last
 * week; direct visits are what is left.
 */
export const SOURCE_WEEKS = (() => {
  const days = daysIn(addDays(TODAY, -90), TODAY);
  const weeks: Day[][] = [];
  for (let end = days.length; end > 0; end -= 7)
    weeks.unshift(days.slice(Math.max(0, end - 7), end));
  return weeks.map((week, w) => {
    const total = totals(week).sessions;
    const last = w === weeks.length - 1;
    const search = Math.round(total * (0.38 - 0.008 * w));
    const social = Math.round(total * (0.14 + 0.012 * w));
    const email = Math.round(total * (last ? 0.2 : 0.1));
    const referral = Math.round(total * 0.09);
    return {
      date: week[0]!.date,
      search,
      social,
      email,
      referral,
      direct: total - search - social - email - referral,
    };
  });
})();

// ─── Online orders by device ──────────────────────────────────────────────────

const month = totals(daysIn(addDays(TODAY, -29), TODAY));

export const DEVICES = [
  { device: "Mobile", orders: month.mobileOrders },
  { device: "Desktop", orders: month.desktopOrders },
];

// ─── Most-planted pods ────────────────────────────────────────────────────────

/** Each pod's place among the most planted, by month, read from the app. */
export const POD_RANKS = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"].map((month, i) => ({
  month,
  basil: [1, 1, 1, 2, 1, 1][i]!,
  rocket: [2, 3, 4, 5, 5, 5][i]!,
  mint: [3, 2, 3, 3, 4, 3][i]!,
  chives: [4, 5, 5, 4, 3, 2][i]!,
  padron: [5, 4, 2, 1, 2, 4][i]!,
}));

export const POD_SERIES = [
  { key: "basil", label: "Basil" },
  { key: "rocket", label: "Rocket" },
  { key: "mint", label: "Mint" },
  { key: "chives", label: "Chives" },
  { key: "padron", label: "Padrón peppers" },
];

// ─── The Pod Max beta survey ──────────────────────────────────────────────────

/** Shares of the 212 beta testers who answered, by statement. Each row sums to 1. */
export const BETA_SURVEY = [
  { statement: "Setup took under ten minutes", sd: 0.03, d: 0.07, n: 0.12, a: 0.44, sa: 0.34 },
  { statement: "The app said what to do next", sd: 0.05, d: 0.12, n: 0.2, a: 0.41, sa: 0.22 },
  { statement: "Plants grew as fast as promised", sd: 0.08, d: 0.17, n: 0.25, a: 0.33, sa: 0.17 },
  { statement: "The light suits a kitchen at night", sd: 0.12, d: 0.22, n: 0.2, a: 0.3, sa: 0.16 },
];

export const SURVEY_SCALE = [
  { key: "sd", label: "Strongly disagree" },
  { key: "d", label: "Disagree" },
  { key: "n", label: "Neutral" },
  { key: "a", label: "Agree" },
  { key: "sa", label: "Strongly agree" },
];

// ─── This year's campaigns ────────────────────────────────────────────────────

/**
 * What each campaign this year cost in ads, what it sold, and in how many
 * orders. Search, Social and Email come first in the order the sessions chart
 * lists them, so each channel keeps its colour from one chart to the next.
 * Email costs little and returns a lot; the Black Friday push is the big spend.
 */
export const CAMPAIGNS = [
  { campaign: "Spring seed sale", channel: "Search", spend: 4200, revenue: 18600, orders: 412 },
  { campaign: "Basil challenge", channel: "Social", spend: 2600, revenue: 7400, orders: 186 },
  { campaign: "Spring newsletter", channel: "Email", spend: 300, revenue: 5200, orders: 128 },
  { campaign: "Herb kit bundle", channel: "Search", spend: 3100, revenue: 11800, orders: 264 },
  { campaign: "Grow-along livestream", channel: "Social", spend: 1800, revenue: 3900, orders: 92 },
  { campaign: "Pod Max preorder", channel: "Email", spend: 450, revenue: 14200, orders: 118 },
  { campaign: "Back to school", channel: "Search", spend: 2200, revenue: 6100, orders: 151 },
  { campaign: "Kitchen garden reels", channel: "Social", spend: 3400, revenue: 9800, orders: 241 },
  { campaign: "Autumn planting guide", channel: "Email", spend: 250, revenue: 3600, orders: 97 },
  { campaign: "Black Friday search", channel: "Search", spend: 6800, revenue: 31400, orders: 688 },
  { campaign: "Black Friday reels", channel: "Social", spend: 5200, revenue: 17900, orders: 402 },
  { campaign: "Black Friday emails", channel: "Email", spend: 600, revenue: 22800, orders: 512 },
];

// ─── Days to a first harvest ──────────────────────────────────────────────────

/**
 * Each seed pod's typical days from planting to a first harvest, how far either
 * side a garden can land, how many gardens logged one, and the few that took
 * far longer (a pod started in a cold room, or under a light left off).
 */
const HARVEST_PODS = [
  { pod: "Basil", days: 28, reach: 16, gardens: 64, slow: [58] },
  { pod: "Lettuce", days: 32, reach: 18, gardens: 52, slow: [] },
  { pod: "Mint", days: 40, reach: 20, gardens: 41, slow: [76] },
  { pod: "Parsley", days: 46, reach: 22, gardens: 33, slow: [] },
  { pod: "Cherry tomato", days: 70, reach: 26, gardens: 46, slow: [124] },
  { pod: "Chili pepper", days: 86, reach: 30, gardens: 29, slow: [] },
  { pod: "Strawberry", days: 96, reach: 34, gardens: 22, slow: [] },
];

/**
 * Days from planting to a first harvest, a row per garden that planted the pod
 * this year and logged its first harvest in the app. Seeded, so the page draws
 * the same gardens every time: a Park–Miller sequence, three draws averaged for
 * a hump rather than a flat run.
 */
export const HARVESTS = HARVEST_PODS.flatMap(({ pod, days, reach, gardens, slow }, i) => {
  let state = (i + 1) * 104_729;
  const next = () => (state = (state * 48_271) % 2_147_483_647) / 2_147_483_647;
  const usual = Array.from({ length: gardens - slow.length }, () =>
    Math.round(days + ((next() + next() + next()) / 3 - 0.5) * reach * 2),
  );
  return [...usual, ...slow].map((taken) => ({ pod, days: taken }));
});

// ─── Pod owners by country ────────────────────────────────────────────────────

/**
 * Pod owners per 100,000 people in each country Mossway ships to, from the
 * app's sign-ups. A rate, not a count, so a small country with a keen
 * following reads as strongly as a large one: Denmark leads. Names are
 * world-atlas's, which the map matches on.
 */
export const OWNERS_BY_COUNTRY = [
  { country: "United States of America", owners: 41 },
  { country: "Canada", owners: 36 },
  { country: "United Kingdom", owners: 52 },
  { country: "Ireland", owners: 47 },
  { country: "Netherlands", owners: 58 },
  { country: "Belgium", owners: 31 },
  { country: "France", owners: 24 },
  { country: "Germany", owners: 33 },
  { country: "Austria", owners: 29 },
  { country: "Switzerland", owners: 44 },
  { country: "Denmark", owners: 63 },
  { country: "Sweden", owners: 49 },
  { country: "Norway", owners: 55 },
  { country: "Finland", owners: 38 },
  { country: "Spain", owners: 18 },
  { country: "Portugal", owners: 14 },
  { country: "Italy", owners: 21 },
  { country: "Australia", owners: 39 },
  { country: "New Zealand", owners: 45 },
];

// ─── Reviews, by Pod ──────────────────────────────────────────────────────────

/**
 * Store reviews this year, averaged out of 5 on six things reviewers rate.
 * Pod Max grows faster under a stronger light, and costs more for it.
 */
export const POD_REVIEWS = [
  { measure: "Setup", pod: 4.5, max: 4.1 },
  { measure: "Growth", pod: 3.6, max: 4.6 },
  { measure: "Quiet", pod: 4.4, max: 3.9 },
  { measure: "Light", pod: 3.4, max: 4.5 },
  { measure: "App", pod: 3.9, max: 4.2 },
  { measure: "Value", pod: 4.3, max: 3.5 },
];

export const REVIEWED_PODS = [
  { key: "pod", label: "Pod" },
  { key: "max", label: "Pod Max" },
];

// ─── Targets ──────────────────────────────────────────────────────────────────

/**
 * November against its targets, each ring filling toward its own: orders,
 * first orders from new customers, and five-star reviews.
 */
export const NOVEMBER_TARGETS = [
  { target: "Orders", done: 4_120, goal: 5_000 },
  { target: "New customers", done: 1_310, goal: 1_500 },
  { target: "Five-star reviews", done: 142, goal: 200 },
];

// ─── What orders came to ──────────────────────────────────────────────────────

/**
 * What each of the fortnight's online orders came to, as many as its figure
 * above, from the catalogue's prices so the store and this chart agree. Most
 * are refills, one to four packs of seed pods or nutrients, under $120; an
 * order with a garden in it starts at a Pod 2's $189 or a Pod Max's $329.
 * Seeded, so every render (and every screenshot) is the same.
 */
export const ORDER_VALUES = (() => {
  let seed = 20_261_211;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const price = (id: string) => PRODUCTS.find((p) => p.id === id)!.price;
  const REFILLS = ["herb-pack", "salad-pack", "chili-pack", "nutrients"];
  const EXTRAS = ["light-bar", "soil-sensor", "planter", "wall-kit", ...REFILLS];
  const pick = (ids: string[]) => ids[Math.floor(next() * ids.length)]!;
  return Array.from({ length: FIGURES.orders.now }, () => {
    const garden = next() < 0.22;
    let value = garden ? price(next() < 0.7 ? "pod-2" : "pod-max") : 0;
    const lines = garden ? Math.floor(next() * 3) : 1 + Math.floor(next() * 4);
    for (let i = 0; i < lines; i++) value += price(pick(garden ? EXTRAS : REFILLS));
    return { basket: garden ? "With a garden" : "Refills only", value };
  });
})();

// ─── Where the sessions went ──────────────────────────────────────────────────

/**
 * The fortnight's store sessions, from where they came from to the page they
 * landed on, and on to an online order or not. The sources share the sessions
 * about as the sessions chart's recent weeks do; the orders are the figure
 * above, most of them from a Pod's own page.
 */
export const SESSION_FLOWS = (() => {
  const sessions = FIGURES.sessions.now;
  const landed: [string, string, number][] = [
    ["Search", "Home", 0.08],
    ["Search", "Pod pages", 0.16],
    ["Search", "Growing guides", 0.08],
    ["Social", "Pod pages", 0.1],
    ["Social", "Growing guides", 0.14],
    ["Email", "Pod pages", 0.14],
    ["Referral", "Home", 0.04],
    ["Referral", "Pod pages", 0.05],
    ["Direct", "Home", 0.21],
  ];
  const flows = landed.map(([from, to, share]) => ({
    from,
    to,
    sessions: Math.round(sessions * share),
  }));
  const ordered: [string, number][] = [
    ["Home", 0.25],
    ["Pod pages", 0.7],
    ["Growing guides", 0.05],
  ];
  for (const [page, share] of ordered) {
    const landedThere = flows.filter((f) => f.to === page).reduce((n, f) => n + f.sessions, 0);
    const orders = Math.round(FIGURES.orders.now * share);
    flows.push(
      { from: page, to: "Ordered", sessions: orders },
      { from: page, to: "Left", sessions: landedThere - orders },
    );
  }
  return flows;
})();

// ─── When gardeners open the app ──────────────────────────────────────────────

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SLOTS = ["6am", "8am", "10am", "12pm", "2pm", "4pm", "6pm", "8pm", "10pm"];

/**
 * App sessions over the last four weeks, by day and two-hour slot. On
 * weekdays gardeners check their Pods before work and again after it; at the
 * weekend they come late in the morning and stay through the day.
 */
export const APP_HOURS = WEEK.flatMap((day, d) =>
  SLOTS.map((slot, s) => {
    const hour = 7 + s * 2;
    const weekend = d >= 5;
    const shape = weekend
      ? 0.2 + 0.9 * Math.exp(-((hour - 12) ** 2) / 14)
      : 0.15 + 0.7 * Math.exp(-((hour - 7) ** 2) / 3) + 1 * Math.exp(-((hour - 20) ** 2) / 5);
    return { day, slot, sessions: Math.round(1_800 * shape) };
  }),
);
