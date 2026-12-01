/**
 * The Overview dashboard's numbers: two years of daily trading for Mossway,
 * generated from a fixed seed so every render (and every screenshot) agrees.
 *
 * One model drives every card. Store sessions convert into online orders by
 * device; retail partners, marketplaces and wholesale add orders of their own.
 * Average order value lands near the ~$145 of the orders in `data.ts`, and the
 * holidays are where they fall in 2026: Thanksgiving on the 26th, Black Friday
 * on the 27th and Cyber Monday today, the 30th.
 */
import type { SalesChannel } from "../data";

/** "Today" in the example app. */
export const TODAY = "2026-11-30";
/** The earliest day the custom range may start on. */
export const RANGE_MIN = "2026-01-01";

export interface Day {
  iso: string;
  date: Date;
  desktopSessions: number;
  mobileSessions: number;
  desktopOrders: number;
  mobileOrders: number;
  orders: Record<SalesChannel, number>;
  revenue: Record<SalesChannel, number>;
}

// ─── Dates ────────────────────────────────────────────────────────────────────

const DAY_MS = 86_400_000;

/** An ISO day as a count of days, never shifted by the reader's time zone. */
function dayNumber(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.round(Date.UTC(y!, m! - 1, d!) / DAY_MS);
}

function isoFromNumber(n: number): string {
  return new Date(n * DAY_MS).toISOString().slice(0, 10);
}

/** Local midnight, which is what the charts format their date axis in. */
function localDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
}

export function addDays(iso: string, days: number): string {
  return isoFromNumber(dayNumber(iso) + days);
}

/** Days from `start` to `end`, both included. */
export function daysBetween(start: string, end: string): number {
  return dayNumber(end) - dayNumber(start) + 1;
}

const SHORT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/** `2026-11-24` → `Nov 24`. */
export function shortDay(iso: string): string {
  return SHORT.format(new Date(dayNumber(iso) * DAY_MS));
}

// ─── The model ────────────────────────────────────────────────────────────────

const FIRST_DAY = "2024-12-01";

/** Sessions and conversion on the days that are not like the others. */
const EVENTS: Record<string, { traffic: number; lift: number; discount?: number }> = {
  "2025-11-27": { traffic: 1.3, lift: 0.002 },
  "2025-11-28": { traffic: 2.4, lift: 0.009, discount: 0.95 },
  "2025-11-29": { traffic: 1.7, lift: 0.005, discount: 0.95 },
  "2025-11-30": { traffic: 1.5, lift: 0.004, discount: 0.95 },
  "2025-12-01": { traffic: 2.0, lift: 0.007, discount: 0.95 },
  // Spring launch of the Grow Light Bar.
  "2026-03-17": { traffic: 1.6, lift: 0.002 },
  "2026-03-18": { traffic: 1.3, lift: 0.001 },
  // Marketplace summer sale.
  "2026-07-14": { traffic: 1.2, lift: 0.002, discount: 0.92 },
  "2026-07-15": { traffic: 1.2, lift: 0.002, discount: 0.92 },
  // Pod Max announced: plenty of looking, pre-orders not open yet.
  "2026-11-10": { traffic: 1.8, lift: -0.002 },
  "2026-11-11": { traffic: 1.4, lift: 0 },
  "2026-11-26": { traffic: 1.25, lift: 0.002 },
  "2026-11-27": { traffic: 2.6, lift: 0.01, discount: 0.94 },
  "2026-11-28": { traffic: 1.9, lift: 0.006, discount: 0.94 },
  "2026-11-29": { traffic: 1.7, lift: 0.005, discount: 0.94 },
  "2026-11-30": { traffic: 2.2, lift: 0.008, discount: 0.94 },
};

/**
 * Wholesale orders in the fortnight `data.ts` lists, so the channel split
 * agrees with the Orders page: the Wholesale orders there are #10476 and #10478.
 */
const WHOLESALE_SINCE = "2026-11-17";
const WHOLESALE: Record<string, number> = { "2026-11-27": 329, "2026-11-28": 714 };

/** Sunday evenings are when people plan the week's cooking. Monday first. */
const WEEKDAY = [1.0, 0.97, 0.95, 0.93, 0.88, 1.04, 1.16];

export const DAYS: Day[] = (() => {
  let seed = 20_261_130;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const jitter = (spread: number) => 1 - spread + next() * spread * 2;

  const first = dayNumber(FIRST_DAY);
  const last = dayNumber(TODAY);
  const days: Day[] = [];

  for (let n = first; n <= last; n++) {
    const iso = isoFromNumber(n);
    const t = n - first;
    const weekday = (new Date(n * DAY_MS).getUTCDay() + 6) % 7;
    const dayOfYear = n - dayNumber(`${iso.slice(0, 4)}-01-01`);
    const growth = 1 + (0.5 * t) / 365;
    // Indoor gardens sell in the dark months and dip in high summer.
    const season = 1 + 0.2 * Math.cos((2 * Math.PI * (dayOfYear - 12)) / 365);
    const event = EVENTS[iso] ?? { traffic: 1, lift: 0 };
    // December gifting, both years.
    const gifting = iso.slice(5, 7) === "12" && Number(iso.slice(8)) <= 20 ? 1.25 : 1;

    const sessions = 250 * growth * season * WEEKDAY[weekday]! * event.traffic * gifting * jitter(0.08);
    const desktopSessions = Math.round(sessions * 0.38 * jitter(0.05));
    const mobileSessions = Math.round(sessions - desktopSessions);

    const desktopRate = Math.max(0.012, (0.031 + event.lift) * jitter(0.1));
    const mobileRate = Math.max(0.008, (0.017 + event.lift * 0.75) * jitter(0.12));
    const desktopOrders = Math.round(desktopSessions * desktopRate);
    const mobileOrders = Math.round(mobileSessions * mobileRate);

    const discount = event.discount ?? 1;
    const busy = event.traffic > 1.5 ? 1.6 : 1;
    const retail = Math.round(2.4 * growth * season * (weekday >= 5 ? 1.5 : 0.85) * busy * jitter(0.35));
    const marketplace = Math.round(3.2 * growth * season * busy * jitter(0.3));
    const roll = next() < 0.22 * growth ? 1 : 0;
    const wholesale = iso >= WHOLESALE_SINCE ? (WHOLESALE[iso] ? 1 : 0) : roll;
    const online = desktopOrders + mobileOrders;

    const orders: Record<SalesChannel, number> = {
      "Online store": online,
      Retail: retail,
      Marketplace: marketplace,
      Wholesale: wholesale,
    };
    const revenue: Record<SalesChannel, number> = {
      "Online store": Math.round(online * 146 * discount * jitter(0.1)),
      Retail: Math.round(retail * 68 * jitter(0.15)),
      Marketplace: Math.round(marketplace * 158 * discount * jitter(0.12)),
      Wholesale: WHOLESALE[iso] ?? Math.round(wholesale * 560 * jitter(0.2)),
    };

    days.push({ iso, date: localDate(iso), desktopSessions, mobileSessions, desktopOrders, mobileOrders, orders, revenue });
  }
  return days;
})();

const FIRST_NUMBER = dayNumber(FIRST_DAY);

/** The days from `start` to `end`, both included, clamped to what the model holds. */
export function daysIn(start: string, end: string): Day[] {
  const from = Math.max(0, dayNumber(start) - FIRST_NUMBER);
  const to = Math.min(DAYS.length - 1, dayNumber(end) - FIRST_NUMBER);
  return from > to ? [] : DAYS.slice(from, to + 1);
}

// ─── Totals ───────────────────────────────────────────────────────────────────

export const CHANNELS: SalesChannel[] = ["Online store", "Marketplace", "Wholesale", "Retail"];

export interface Totals {
  revenue: number;
  orders: number;
  sessions: number;
  onlineOrders: number;
  desktopSessions: number;
  mobileSessions: number;
  desktopOrders: number;
  mobileOrders: number;
  byChannel: Record<SalesChannel, number>;
}

export function totals(days: readonly Day[]): Totals {
  const byChannel: Record<SalesChannel, number> = { "Online store": 0, Retail: 0, Marketplace: 0, Wholesale: 0 };
  const t: Totals = {
    revenue: 0,
    orders: 0,
    sessions: 0,
    onlineOrders: 0,
    desktopSessions: 0,
    mobileSessions: 0,
    desktopOrders: 0,
    mobileOrders: 0,
    byChannel,
  };
  for (const d of days) {
    for (const c of CHANNELS) {
      byChannel[c] += d.revenue[c];
      t.revenue += d.revenue[c];
      t.orders += d.orders[c];
    }
    t.desktopSessions += d.desktopSessions;
    t.mobileSessions += d.mobileSessions;
    t.desktopOrders += d.desktopOrders;
    t.mobileOrders += d.mobileOrders;
  }
  t.sessions = t.desktopSessions + t.mobileSessions;
  t.onlineOrders = t.desktopOrders + t.mobileOrders;
  return t;
}

export const conversion = (t: Totals) => (t.sessions ? t.onlineOrders / t.sessions : 0);
export const averageOrder = (t: Totals) => (t.orders ? t.revenue / t.orders : 0);

// ─── Buckets ──────────────────────────────────────────────────────────────────

/** Longer than this, the charts plot weeks instead of days. */
export const DAILY_UP_TO = 45;

/** A type, not an interface, so it satisfies the charts' `Record<string, unknown>` rows. */
export type Bucket = {
  /** The bucket's first day, for the date axis. */
  date: Date;
  iso: string;
  /** Sessions, revenue and orders are per day: a week's points are its daily average. */
  sessions: number;
  revenue: number;
  orders: number;
  conversion: number;
  desktop: number;
  mobile: number;
  aov: number;
};

/**
 * The range as chart points: one a day up to `DAILY_UP_TO` days, one a week
 * past it. Weeks are counted back from the range's last day, so the newest
 * point is always a whole week, and each reads as its daily average, so a
 * shorter first week does not look like a slump.
 */
export function buckets(days: readonly Day[]): Bucket[] {
  const size = days.length > DAILY_UP_TO ? 7 : 1;
  const groups: Day[][] = [];
  for (let end = days.length; end > 0; end -= size) groups.unshift(days.slice(Math.max(0, end - size), end));
  // A stub of a few days at the front would read as a collapse in traffic.
  if (size === 7 && groups.length > 1 && groups[0]!.length < 4) groups.shift();
  return groups.map((group) => {
    const t = totals(group);
    const n = group.length;
    return {
      date: group[0]!.date,
      iso: group[0]!.iso,
      sessions: Math.round(t.sessions / n),
      revenue: Math.round(t.revenue / n),
      orders: Math.round((t.orders / n) * 10) / 10,
      conversion: conversion(t),
      desktop: t.desktopSessions ? t.desktopOrders / t.desktopSessions : 0,
      mobile: t.mobileSessions ? t.mobileOrders / t.mobileSessions : 0,
      aov: averageOrder(t),
    };
  });
}

// ─── By month ─────────────────────────────────────────────────────────────────

/** Ad spend by month, which is most of what moves costs. Higher into the holidays. */
const AD_SPEND: Record<string, number> = {
  "2026-06": 5_200,
  "2026-07": 6_800,
  "2026-08": 5_600,
  "2026-09": 7_400,
  "2026-10": 9_800,
  "2026-11": 16_500,
};

const MONTH = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

/** Revenue against costs (goods, fulfilment and ads) for the last six months. */
export const MONTHS = Object.keys(AD_SPEND).map((key) => {
  const [y, m] = key.split("-").map(Number);
  const start = `${key}-01`;
  const end = isoFromNumber(Math.round(Date.UTC(y!, m!, 0) / DAY_MS));
  const t = totals(daysIn(start, end));
  return {
    month: MONTH.format(new Date(Date.UTC(y!, m! - 1, 1))),
    revenue: t.revenue,
    costs: Math.round((t.revenue * 0.47 + AD_SPEND[key]! + 6_000) / 100) * 100,
  };
});

/** Revenue so far this quarter, for the goals card. */
export const QUARTER_REVENUE = totals(daysIn("2026-10-01", TODAY)).revenue;
