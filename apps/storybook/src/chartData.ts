/** Shared, deterministic sample data for the chart stories. */

/**
 * The control for every chart's `textSize`. Storybook's docgen does not follow
 * the `ChartTextSize` alias into charts-core, so without it the control is a
 * text box and a `textSize` URL arg is refused.
 */
export const TEXT_SIZE_ARG = { control: "inline-radio", options: ["sm", "md", "lg"] } as const;

/** The control for every chart's `palette`, for the same reason. */
export const PALETTE_ARG = { control: "inline-radio", options: ["categorical", "brand"] } as const;

export const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export const REVENUE = MONTHS.map((month, i) => ({
  month,
  subscriptions: Math.round(18_000 + i * 1_400 + Math.sin(i / 1.7) * 2_200),
  services: Math.round(9_000 + i * 600 + Math.cos(i / 1.3) * 1_500),
  refunds: Math.round(1_600 + Math.sin(i) * 500),
}));

export const REVENUE_SERIES = [
  { key: "subscriptions", label: "Subscriptions" },
  { key: "services", label: "Services" },
  { key: "refunds", label: "Refunds" },
];

export const USD = { style: "currency", currency: "USD", maximumFractionDigits: 0 } as const;

export const DAILY = Array.from({ length: 30 }, (_, i) => ({
  day: new Date(Date.UTC(2026, 10, 1 + i)),
  visits: Math.round(1_200 + i * 18 + Math.sin(i / 2.5) * 160),
}));

export const CHANNELS = [
  { channel: "Organic search", visits: 4_820 },
  { channel: "Direct", visits: 3_140 },
  { channel: "Referral", visits: 1_610 },
  { channel: "Social", visits: 980 },
];

/** Sessions by device: three parts of one whole, one of them most of it, which a pie shows plainly. */
export const DEVICES = [
  { device: "Desktop", sessions: 5_820 },
  { device: "Mobile", sessions: 3_960 },
  { device: "Tablet", sessions: 640 },
];

/** Orders a day over two weeks, lower at the weekends: counts in separate days, drawn as columns. */
export const DAILY_ORDERS = [42, 38, 51, 47, 55, 31, 28, 49, 53, 58, 50, 61, 36, 33].map(
  (orders, i) => ({ day: new Date(Date.UTC(2026, 10, 17 + i)), orders }),
);

/**
 * Last quarter's campaigns: what each cost, what it brought in and how many
 * orders, by channel. Spend and revenue rise together, and email earns the
 * most for the least: a correlation, and a cluster, which a scatter shows.
 */
export const CAMPAIGNS = [
  { campaign: "Spring seed sale", channel: "Search", spend: 2_400, revenue: 9_600, orders: 310 },
  { campaign: "Herb starter kits", channel: "Search", spend: 1_800, revenue: 6_900, orders: 240 },
  { campaign: "Tomato week", channel: "Search", spend: 1_200, revenue: 4_300, orders: 150 },
  { campaign: "Brand terms", channel: "Search", spend: 600, revenue: 3_900, orders: 140 },
  { campaign: "Grow lights", channel: "Search", spend: 3_100, revenue: 8_200, orders: 190 },
  { campaign: "Seed swap", channel: "Social", spend: 900, revenue: 1_700, orders: 70 },
  { campaign: "Balcony gardens", channel: "Social", spend: 1_500, revenue: 3_600, orders: 120 },
  { campaign: "Microgreens reel", channel: "Social", spend: 700, revenue: 2_600, orders: 95 },
  { campaign: "Pollinator month", channel: "Social", spend: 2_200, revenue: 4_100, orders: 130 },
  { campaign: "Newsletter", channel: "Email", spend: 150, revenue: 2_900, orders: 105 },
  { campaign: "Win-back", channel: "Email", spend: 300, revenue: 1_800, orders: 60 },
  { campaign: "Restock alerts", channel: "Email", spend: 200, revenue: 3_400, orders: 125 },
  { campaign: "Gift guide", channel: "Email", spend: 450, revenue: 5_200, orders: 160 },
];

export const REGIONS = [
  { region: "North America", q3: 42, q4: 51 },
  { region: "Europe", q3: 35, q4: 38 },
  { region: "Asia Pacific", q3: 28, q4: 36 },
  { region: "Latin America", q3: 12, q4: 15 },
];

export const PROFIT = MONTHS.slice(0, 6).map((month, i) => ({
  month,
  product: [12, 9, 14, 6, 11, 15][i]!,
  ads: [3, -2, 4, -4, 2, 5][i]!,
}));

/** Visits a month by where they came from: four sources whose mix shifts through the year. */
export const TRAFFIC = MONTHS.map((month, i) => ({
  month,
  search: Math.round(5_200 + i * 120 + Math.sin(i / 2) * 600),
  social: Math.round(1_400 + Math.max(0, 6 - Math.abs(i - 6)) * 520),
  email: Math.round(2_100 + Math.cos(i / 1.8) * 700),
  referral: Math.round(900 + i * 210),
}));

export const TRAFFIC_SERIES = [
  { key: "search", label: "Search" },
  { key: "social", label: "Social" },
  { key: "email", label: "Email" },
  { key: "referral", label: "Referral" },
];

/** Survey answers, as shares of each question's respondents, from one end of the scale to the other. */
export const SURVEY = [
  { question: "Setup was easy", sd: 0.04, d: 0.09, n: 0.14, a: 0.41, sa: 0.32 },
  { question: "The docs answered my questions", sd: 0.06, d: 0.15, n: 0.22, a: 0.38, sa: 0.19 },
  { question: "Theming fit our brand", sd: 0.03, d: 0.07, n: 0.18, a: 0.36, sa: 0.36 },
  { question: "Upgrades went smoothly", sd: 0.11, d: 0.21, n: 0.25, a: 0.3, sa: 0.13 },
];

export const SURVEY_SERIES = [
  { key: "sd", label: "Strongly disagree" },
  { key: "d", label: "Disagree" },
  { key: "n", label: "Neutral" },
  { key: "a", label: "Agree" },
  { key: "sa", label: "Strongly agree" },
];

export const SHARE = { style: "percent" } as const;

/** Each region's revenue in two quarters: a slope chart's two columns. Millions of US dollars. */
export const SLOPE = [
  { quarter: "Q3", na: 42, eu: 35, apac: 28, latam: 12 },
  { quarter: "Q4", na: 51, eu: 38, apac: 36, latam: 15 },
];

export const SLOPE_SERIES = [
  { key: "na", label: "North America" },
  { key: "eu", label: "Europe" },
  { key: "apac", label: "Asia Pacific" },
  { key: "latam", label: "Latin America" },
];

/** Five templates' rank by installs, month by month: each month's ranks run 1 to 5. */
export const RANKS = MONTHS.slice(0, 6).map((month, i) => ({
  month,
  dashboard: [1, 1, 2, 2, 3, 3][i]!,
  storefront: [2, 3, 1, 1, 1, 2][i]!,
  blog: [3, 2, 3, 4, 2, 1][i]!,
  docs: [4, 5, 5, 3, 4, 4][i]!,
  portfolio: [5, 4, 4, 5, 5, 5][i]!,
}));

export const RANK_SERIES = [
  { key: "dashboard", label: "Dashboard" },
  { key: "storefront", label: "Storefront" },
  { key: "blog", label: "Blog" },
  { key: "docs", label: "Docs" },
  { key: "portfolio", label: "Portfolio" },
];

/** A rank, written as one: "#1". */
export const RANK = (value: number) => `#${value}`;

/**
 * Subscription revenue: actual to August, then a forecast to December whose
 * 80% interval widens as it reaches further. The forecast starts at August's
 * actual, so the two lines meet.
 */
export const FORECAST = MONTHS.map((month, i) => {
  const actual = REVENUE[i]!.subscriptions;
  const ahead = i - 7;
  const forecast = ahead >= 0 ? Math.round(REVENUE[7]!.subscriptions + ahead * 1_500) : null;
  const spread = ahead * 1_400;
  return {
    month,
    actual: ahead <= 0 ? actual : null,
    forecast,
    low: forecast === null ? null : forecast - spread,
    high: forecast === null ? null : forecast + spread,
  };
});

export const FORECAST_SERIES = [
  { key: "actual", label: "Actual" },
  { key: "forecast", label: "Forecast" },
];

/** Requests a second at second `t` of a fixed morning, the same every run. */
export const requestsAt = (t: number) => ({
  time: new Date(Date.UTC(2026, 0, 12, 9, 0, t)),
  requests: Math.round(240 + Math.sin(t / 4) * 60 + Math.sin(t / 1.3) * 18 + (t % 7) * 4),
});

/** Satisfaction by store out of 100, last year and this: a dot plot's and a dumbbell's rows. */
export const STORES = [
  { store: "Portland", last: 78, now: 86 },
  { store: "Austin", last: 82, now: 84 },
  { store: "Denver", last: 71, now: 80 },
  { store: "Chicago", last: 88, now: 85 },
  { store: "Boston", last: 74, now: 83 },
  { store: "Seattle", last: 80, now: 91 },
];

export const STORE_SERIES = [
  { key: "last", label: "Last year" },
  { key: "now", label: "This year" },
];

/** Units sold last month by product, most first: a lollipop's rows. */
export const PRODUCTS = [
  { product: "Herb starter kit", units: 412 },
  { product: "Seed pod refills", units: 365 },
  { product: "Grow light", units: 298 },
  { product: "Pod Max", units: 214 },
  { product: "Watering can", units: 176 },
  { product: "Plant food", units: 142 },
  { product: "Trellis set", units: 87 },
  { product: "Gift card", units: 54 },
];

/** Store sessions a month, and the share of them that ordered: a count and a rate, for a composed chart's two axes. */
export const SESSIONS = MONTHS.map((month, i) => ({
  month,
  sessions: Math.round(42_000 + i * 1_800 + Math.sin(i / 1.6) * 5_000),
  conversion: Math.round((0.026 + Math.cos(i / 2.1) * 0.006 + i * 0.0004) * 10_000) / 10_000,
}));

/** Subscription revenue a month, with its average over the three months to then. */
export const SUBSCRIPTIONS = REVENUE.map((row, i) => {
  const last = REVENUE.slice(Math.max(0, i - 2), i + 1);
  return {
    month: row.month,
    subscriptions: row.subscriptions,
    average: Math.round(last.reduce((n, r) => n + r.subscriptions, 0) / last.length),
  };
});

/**
 * A quarter's income statement, thousands of US dollars: revenue, what it cost
 * and what came in besides, with the gross and operating profit as subtotals.
 */
export const INCOME = [
  { line: "Revenue", amount: 520 },
  { line: "Cost of goods", amount: -210 },
  { line: "Gross profit", subtotal: true },
  { line: "Marketing", amount: -90 },
  { line: "Salaries", amount: -120 },
  { line: "Other income", amount: 30 },
  { line: "Operating profit", subtotal: true },
];

/**
 * A month's cash, thousands of US dollars: an opening balance with a value of
 * its own, what came in and went out, and the closing balance it left.
 */
export const CASH = [
  { item: "Opening balance", amount: 1_200, balance: true },
  { item: "Customer payments", amount: 860 },
  { item: "Payroll", amount: -540 },
  { item: "Rent", amount: -120 },
  { item: "Equipment", amount: -310 },
  { item: "Refunds", amount: -45 },
  { item: "Closing balance", balance: true },
];

/** A month's sign-ups: how many people reached each stage, from a visit to paying. */
export const SIGNUPS = [
  { stage: "Visited the site", people: 48_200 },
  { stage: "Signed up", people: 9_640 },
  { stage: "Started a trial", people: 4_120 },
  { stage: "Invited a teammate", people: 1_850 },
  { stage: "Paid", people: 690 },
];

/** A quarter's hiring: how many candidates reached each stage. */
export const HIRING = [
  { stage: "Applied", candidates: 640 },
  { stage: "Screened", candidates: 210 },
  { stage: "Interviewed", candidates: 72 },
  { stage: "Offered", candidates: 14 },
  { stage: "Hired", candidates: 11 },
];

const cents = (v: number) => Math.round(v * 100) / 100;

/** A month of trading days, weekends left out: each day's open, high, low and close, in US dollars. */
export const PRICES = (() => {
  const days: Date[] = [];
  for (let d = 2; d <= 31; d++) {
    const day = new Date(2026, 2, d);
    if (day.getDay() !== 0 && day.getDay() !== 6) days.push(day);
  }
  let close = 182.4;
  return days.map((day, i) => {
    const open = cents(close + Math.sin(i * 2.1) * 0.9);
    close = cents(open + Math.sin(i * 1.3 + 0.6) * 3.4 + 0.4);
    const high = cents(Math.max(open, close) + 0.5 + Math.abs(Math.cos(i * 1.7)) * 1.5);
    const low = cents(Math.min(open, close) - 0.4 - Math.abs(Math.sin(i * 2.3)) * 1.4);
    return { day, open, high, low, close };
  });
})();

/** A year of weeks, each from its Monday: a share's open, high, low and close, in US dollars. */
export const WEEKLY_PRICES = (() => {
  let close = 64;
  return Array.from({ length: 52 }, (_, i) => {
    const open = cents(close + Math.sin(i * 1.9) * 1.2);
    close = cents(open + Math.sin(i * 0.7 + 1) * 4.5 + 0.9);
    const high = cents(Math.max(open, close) + 1 + Math.abs(Math.cos(i * 1.3)) * 2.5);
    const low = cents(Math.min(open, close) - 0.8 - Math.abs(Math.sin(i * 2.1)) * 2.2);
    return { week: new Date(2025, 0, 6 + i * 7), open, high, low, close };
  });
})();

/** Prices to the cent. */
export const PRICE = { style: "currency", currency: "USD" } as const;

/**
 * A seeded stream of values spread round a mean, for the distribution stories:
 * the same every run and in every browser, so baselines and readouts hold.
 * Park–Miller for the draws and four of them summed for the bell (Irwin–Hall),
 * plain arithmetic throughout; `skew` stretches the high side.
 */
function spread(seed: number) {
  let state = seed;
  const draw = () => (state = (state * 48_271) % 2_147_483_647) / 2_147_483_647;
  return (mean: number, sd: number, skew = 1) => {
    const z = (draw() + draw() + draw() + draw() - 2) * Math.sqrt(3);
    return mean + sd * (z > 0 ? z * skew : z);
  };
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Minutes to a support ticket's first reply, 30 tickets a day: slower at the weekend, with a few long waits. */
export const FIRST_REPLY = (() => {
  const next = spread(7);
  const means = [34, 29, 27, 26, 31, 48, 55];
  const rows = WEEKDAYS.flatMap((day, d) =>
    Array.from({ length: 30 }, () => ({
      day,
      minutes: Math.max(4, Math.round(next(means[d]!, 6 + d, 1.6))),
    })),
  );
  // A Monday backlog and a quiet Sunday's forgotten ticket.
  rows[3]!.minutes = 96;
  rows[11]!.minutes = 88;
  rows[6 * 30 + 4]!.minutes = 128;
  return rows;
})();

/**
 * Hours from order to delivery, 80 orders from each warehouse: two humps,
 * same-day and next-day, in different mixes, which a box plot hides.
 */
export const DELIVERY_HOURS = (() => {
  const next = spread(11);
  const sameDay = { Leeds: 0.7, Bristol: 0.45, Glasgow: 0.2, Cardiff: 0.55 };
  return Object.entries(sameDay).flatMap(([warehouse, share]) =>
    Array.from({ length: 80 }, (_, i) => ({
      warehouse,
      hours: Math.round(Math.max(2, i < share * 80 ? next(7, 2.2) : next(27, 4.5, 1.3)) * 10) / 10,
    })),
  );
})();

/** Each day's high in a year, in °C, by month: a ridge per month. */
export const DAILY_HIGHS = (() => {
  const next = spread(23);
  const means = [6, 7, 10, 13, 17, 20, 23, 22.5, 19, 14.5, 9.5, 6.5];
  return MONTHS.flatMap((month, m) =>
    Array.from({ length: 30 }, () => ({
      month,
      high: Math.round(next(means[m]!, 2.6) * 10) / 10,
    })),
  );
})();

/** Hours to a pull request's first review, by team: 24 each. */
export const REVIEW_HOURS = (() => {
  const next = spread(31);
  const teams = { Platform: [5, 2.5], Payments: [9, 4], Mobile: [4, 1.6], Growth: [14, 6] };
  return Object.entries(teams).flatMap(([team, [mean, sd]]) =>
    Array.from({ length: 24 }, () => ({
      team,
      hours: Math.max(0.5, Math.round(next(mean!, sd!, 1.4) * 2) / 2),
    })),
  );
})();

export const MINUTES = {
  style: "unit",
  unit: "minute",
  unitDisplay: "short",
  maximumFractionDigits: 1,
} as const;
export const HOURS = {
  style: "unit",
  unit: "hour",
  unitDisplay: "short",
  maximumFractionDigits: 1,
} as const;
export const CELSIUS = { style: "unit", unit: "celsius", maximumFractionDigits: 1 } as const;

/**
 * The share of trial teams that went on to pay, by country, for a
 * choropleth. A rate, not a count, so a big country doesn't read as busy for
 * its size alone. Countries by their names in world-atlas' `countries-110m`.
 */
export const TRIAL_CONVERSION = [
  { country: "United States of America", rate: 0.34 },
  { country: "Canada", rate: 0.31 },
  { country: "Mexico", rate: 0.19 },
  { country: "Brazil", rate: 0.22 },
  { country: "Argentina", rate: 0.17 },
  { country: "Chile", rate: 0.24 },
  { country: "Colombia", rate: 0.18 },
  { country: "United Kingdom", rate: 0.38 },
  { country: "Ireland", rate: 0.36 },
  { country: "France", rate: 0.29 },
  { country: "Germany", rate: 0.41 },
  { country: "Netherlands", rate: 0.44 },
  { country: "Spain", rate: 0.23 },
  { country: "Portugal", rate: 0.26 },
  { country: "Italy", rate: 0.21 },
  { country: "Switzerland", rate: 0.39 },
  { country: "Sweden", rate: 0.46 },
  { country: "Norway", rate: 0.42 },
  { country: "Finland", rate: 0.4 },
  { country: "Poland", rate: 0.27 },
  { country: "Ukraine", rate: 0.2 },
  { country: "Turkey", rate: 0.16 },
  { country: "Israel", rate: 0.33 },
  { country: "India", rate: 0.15 },
  { country: "China", rate: 0.12 },
  { country: "Japan", rate: 0.28 },
  { country: "South Korea", rate: 0.3 },
  { country: "Indonesia", rate: 0.14 },
  { country: "Australia", rate: 0.35 },
  { country: "New Zealand", rate: 0.37 },
  { country: "South Africa", rate: 0.21 },
  { country: "Nigeria", rate: 0.13 },
  { country: "Kenya", rate: 0.18 },
  { country: "Egypt", rate: 0.12 },
];

/** Teams on UI Organized in each city, for a bubble map: a count, sized by area. */
export const TEAMS_BY_CITY = [
  { city: "San Francisco", lon: -122.42, lat: 37.77, teams: 420 },
  { city: "New York", lon: -74.01, lat: 40.71, teams: 380 },
  { city: "Toronto", lon: -79.38, lat: 43.65, teams: 140 },
  { city: "Austin", lon: -97.74, lat: 30.27, teams: 110 },
  { city: "Mexico City", lon: -99.13, lat: 19.43, teams: 90 },
  { city: "São Paulo", lon: -46.63, lat: -23.55, teams: 160 },
  { city: "London", lon: -0.13, lat: 51.51, teams: 350 },
  { city: "Paris", lon: 2.35, lat: 48.86, teams: 190 },
  { city: "Amsterdam", lon: 4.9, lat: 52.37, teams: 120 },
  { city: "Berlin", lon: 13.4, lat: 52.52, teams: 230 },
  { city: "Stockholm", lon: 18.07, lat: 59.33, teams: 80 },
  { city: "Lagos", lon: 3.38, lat: 6.52, teams: 60 },
  { city: "Nairobi", lon: 36.82, lat: -1.29, teams: 35 },
  { city: "Dubai", lon: 55.27, lat: 25.2, teams: 50 },
  { city: "Bengaluru", lon: 77.59, lat: 12.97, teams: 300 },
  { city: "Singapore", lon: 103.82, lat: 1.35, teams: 150 },
  { city: "Seoul", lon: 126.98, lat: 37.57, teams: 130 },
  { city: "Tokyo", lon: 139.69, lat: 35.69, teams: 210 },
  { city: "Sydney", lon: 151.21, lat: -33.87, teams: 170 },
];

/** Where each of UI Organized's data regions is, as `[longitude, latitude]`. */
export const DATA_REGIONS: Record<string, readonly [number, number]> = {
  Oregon: [-120.5, 44],
  Virginia: [-77.5, 38.9],
  "São Paulo": [-46.63, -23.55],
  Dublin: [-6.26, 53.35],
  Frankfurt: [8.68, 50.11],
  Mumbai: [72.88, 19.08],
  Singapore: [103.82, 1.35],
  Tokyo: [139.69, 35.69],
  Sydney: [151.21, -33.87],
};

/** Data copied between those regions, GB a day, for a route map. */
export const REPLICATION = [
  { from: "Virginia", to: "Oregon", gb: 840 },
  { from: "Virginia", to: "Dublin", gb: 620 },
  { from: "Virginia", to: "São Paulo", gb: 210 },
  { from: "Dublin", to: "Frankfurt", gb: 480 },
  { from: "Frankfurt", to: "Mumbai", gb: 260 },
  { from: "Frankfurt", to: "Singapore", gb: 190 },
  { from: "Oregon", to: "Tokyo", gb: 350 },
  { from: "Tokyo", to: "Singapore", gb: 310 },
  { from: "Singapore", to: "Mumbai", gb: 170 },
  { from: "Singapore", to: "Sydney", gb: 230 },
];

/**
 * The prevailing surface winds, every 30° of longitude across seven belts of
 * latitude, for a vector field: the trade winds, the westerlies and the polar
 * easterlies, each arrow pointing where the wind blows to, in m/s. Smoothed
 * from the textbook belts, not measured.
 */
const WIND_BELTS = [
  { lat: 65, toward: 240, speed: 5 },
  { lat: 45, toward: 70, speed: 9 },
  { lat: 25, toward: 235, speed: 6 },
  { lat: 5, toward: 255, speed: 3 },
  { lat: -15, toward: 300, speed: 6 },
  { lat: -35, toward: 95, speed: 8 },
  { lat: -55, toward: 100, speed: 13 },
];
const degrees = (value: number, positive: string, negative: string) =>
  `${Math.abs(value)}°${value < 0 ? negative : positive}`;
export const WINDS = WIND_BELTS.flatMap(({ lat, toward, speed }) =>
  Array.from({ length: 12 }, (_, i) => {
    const lon = -165 + i * 30;
    return {
      place: `${degrees(lat, "N", "S")} ${degrees(lon, "E", "W")}`,
      lon,
      lat,
      toward: Math.round(toward + 15 * Math.sin((lon * Math.PI) / 60 + lat / 20)),
      speed: Math.round(speed * (1 + 0.2 * Math.cos((lon * Math.PI) / 90)) * 10) / 10,
    };
  }),
);

/** How users scored two releases on six measures, out of 5: a radar's spokes. */
export const RELEASE_SCORES = [
  { measure: "Speed", v5: 3.4, v6: 4.4 },
  { measure: "Reliability", v5: 4.1, v6: 4.3 },
  { measure: "Ease of use", v5: 3.2, v6: 4.0 },
  { measure: "Docs", v5: 2.6, v6: 3.9 },
  { measure: "Support", v5: 4.2, v6: 3.6 },
  { measure: "Price", v5: 3.8, v6: 3.1 },
];

export const RELEASE_SERIES = [
  { key: "v5", label: "Version 5" },
  { key: "v6", label: "Version 6" },
];

/** Support tickets opened in each hour of an average day, on weekdays and at weekends: a radial chart's clock. */
export const TICKETS_BY_HOUR = [
  { hour: "00:00", weekday: 6, weekend: 9 },
  { hour: "01:00", weekday: 4, weekend: 7 },
  { hour: "02:00", weekday: 3, weekend: 5 },
  { hour: "03:00", weekday: 2, weekend: 4 },
  { hour: "04:00", weekday: 3, weekend: 3 },
  { hour: "05:00", weekday: 6, weekend: 3 },
  { hour: "06:00", weekday: 14, weekend: 5 },
  { hour: "07:00", weekday: 28, weekend: 8 },
  { hour: "08:00", weekday: 46, weekend: 13 },
  { hour: "09:00", weekday: 62, weekend: 19 },
  { hour: "10:00", weekday: 58, weekend: 24 },
  { hour: "11:00", weekday: 54, weekend: 27 },
  { hour: "12:00", weekday: 41, weekend: 29 },
  { hour: "13:00", weekday: 49, weekend: 28 },
  { hour: "14:00", weekday: 53, weekend: 26 },
  { hour: "15:00", weekday: 50, weekend: 24 },
  { hour: "16:00", weekday: 44, weekend: 22 },
  { hour: "17:00", weekday: 35, weekend: 21 },
  { hour: "18:00", weekday: 24, weekend: 20 },
  { hour: "19:00", weekday: 19, weekend: 21 },
  { hour: "20:00", weekday: 17, weekend: 22 },
  { hour: "21:00", weekday: 15, weekend: 20 },
  { hour: "22:00", weekday: 12, weekend: 16 },
  { hour: "23:00", weekday: 9, weekend: 12 },
];

export const TICKET_DAYS = [
  { key: "weekday", label: "Weekdays" },
  { key: "weekend", label: "Weekends" },
];

/** A month's revenue against its target: a gauge's one value. */
export const REVENUE_TARGET = [{ measure: "Revenue", value: 186_400, target: 240_000 }];

/** A support team's day, each goal against its own target: a gauge's rings. */
export const TEAM_GOALS = [
  { goal: "Orders packed", done: 412, target: 500 },
  { goal: "Tickets closed", done: 38, target: 45 },
  { goal: "Reviews answered", done: 9, target: 12 },
];

/**
 * November's 400 orders: what each came to, on the web store or in the shop.
 * Drawn from a seeded generator, so every run and every baseline gets the same
 * values: web orders gather near $44 and shop orders near $68, each with a
 * long tail of large baskets.
 */
export const ORDER_VALUES = (() => {
  let seed = 0x5eed;
  // mulberry32: integer steps only, the same numbers in every engine.
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // About normal, as the sum of twelve uniforms: no exp or log, whose last
  // digits differ between engines.
  const normal = () => {
    let sum = -6;
    for (let i = 0; i < 12; i++) sum += random();
    return sum;
  };
  return Array.from({ length: 400 }, (_, i) => {
    const web = i % 8 < 5;
    const z = Math.max(-2.2, normal());
    return {
      channel: web ? "Web" : "Shop",
      value: Math.round((web ? 44 : 68) * (1 + 0.28 * z) ** 2),
    };
  });
})();

/**
 * November's 1,600 deliveries: how far each went and how long it took. Drawn
 * from a seeded generator, so every run and every baseline gets the same
 * values: most are short, with a tail of long ones, and time rises with
 * distance. One in four left at rush hour and took about 18 minutes longer,
 * a second band a hexbin shows and a cloud of points hides.
 */
export const DELIVERIES = (() => {
  let seed = 0xde11;
  // mulberry32: integer steps only, the same numbers in every engine.
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // About normal, as the sum of twelve uniforms.
  const normal = () => {
    let sum = -6;
    for (let i = 0; i < 12; i++) sum += random();
    return sum;
  };
  return Array.from({ length: 1600 }, (_, i) => {
    const far = Math.max(-1.8, normal());
    const km = Math.round((0.8 + 2.6 * (1 + 0.42 * far) ** 2) * 10) / 10;
    const rush = i % 4 === 0 ? 18 : 0;
    return { km, minutes: Math.round(10 + 3.4 * km + rush + 3 * normal()) };
  });
})();

/**
 * A month's visits: where they came from, the page they landed on, and
 * whether they signed up. Every page passes on all it takes in.
 */
export const VISIT_FLOWS = [
  { from: "Search", to: "Home", visits: 4_200 },
  { from: "Search", to: "Pricing", visits: 1_800 },
  { from: "Social", to: "Home", visits: 2_100 },
  { from: "Social", to: "Blog", visits: 1_600 },
  { from: "Email", to: "Pricing", visits: 900 },
  { from: "Email", to: "Blog", visits: 400 },
  { from: "Home", to: "Signed up", visits: 1_900 },
  { from: "Home", to: "Left", visits: 4_400 },
  { from: "Pricing", to: "Signed up", visits: 1_500 },
  { from: "Pricing", to: "Left", visits: 1_200 },
  { from: "Blog", to: "Signed up", visits: 300 },
  { from: "Blog", to: "Left", visits: 1_700 },
];

/**
 * What a design system is made of: its sections, their parts, and the docs
 * pages each part has. A parent's pages are its parts' sum.
 */
export const SYSTEM_PARTS = [
  { part: "UI Organized" },
  { part: "Foundations", parent: "UI Organized" },
  { part: "Color", parent: "Foundations", pages: 4 },
  { part: "Typography", parent: "Foundations", pages: 3 },
  { part: "Spacing", parent: "Foundations", pages: 2 },
  { part: "Components", parent: "UI Organized" },
  { part: "Forms", parent: "Components" },
  { part: "Button", parent: "Forms", pages: 3 },
  { part: "Input", parent: "Forms", pages: 4 },
  { part: "Select", parent: "Forms", pages: 3 },
  { part: "Overlays", parent: "Components" },
  { part: "Dialog", parent: "Overlays", pages: 3 },
  { part: "Tooltip", parent: "Overlays", pages: 2 },
  { part: "Charts", parent: "UI Organized" },
  { part: "Line chart", parent: "Charts", pages: 5 },
  { part: "Sankey chart", parent: "Charts", pages: 3 },
  { part: "Tree chart", parent: "Charts", pages: 3 },
];

/** Who works on a design system: each team, the team it reports to, and how many are on it. */
export const ORG_TEAMS = [
  { team: "UI Organized" },
  { team: "Design", parent: "UI Organized" },
  { team: "Product design", parent: "Design", people: 4 },
  { team: "Brand", parent: "Design", people: 2 },
  { team: "Engineering", parent: "UI Organized" },
  { team: "Web", parent: "Engineering", people: 5 },
  { team: "Native", parent: "Engineering", people: 3 },
  { team: "Docs", parent: "UI Organized", people: 2 },
];

/** Who reviews a design system's work: each person, and the team they are on. */
export const REVIEWERS = [
  { name: "Vinny", team: "Design" },
  { name: "Tony", team: "Design" },
  { name: "Carmela", team: "Design" },
  { name: "Paulie", team: "Design" },
  { name: "Silvio", team: "Engineering" },
  { name: "Meadow", team: "Engineering" },
  { name: "Junior", team: "Engineering" },
  { name: "Hesh", team: "Engineering" },
  { name: "Livia", team: "Engineering" },
  { name: "Janice", team: "Engineering" },
  { name: "Bobby", team: "Docs" },
  { name: "Furio", team: "Docs" },
  { name: "Artie", team: "Research" },
  { name: "Adriana", team: "Research" },
];

/** Who reviewed whose pull requests in November, and how many, either way round. */
export const REVIEWS = [
  { from: "Vinny", to: "Tony", reviews: 14 },
  { from: "Vinny", to: "Carmela", reviews: 9 },
  { from: "Tony", to: "Carmela", reviews: 6 },
  { from: "Carmela", to: "Paulie", reviews: 5 },
  { from: "Vinny", to: "Silvio", reviews: 7 },
  { from: "Tony", to: "Meadow", reviews: 4 },
  { from: "Paulie", to: "Junior", reviews: 3 },
  { from: "Silvio", to: "Meadow", reviews: 18 },
  { from: "Silvio", to: "Junior", reviews: 12 },
  { from: "Meadow", to: "Hesh", reviews: 10 },
  { from: "Junior", to: "Hesh", reviews: 8 },
  { from: "Hesh", to: "Livia", reviews: 11 },
  { from: "Livia", to: "Janice", reviews: 9 },
  { from: "Silvio", to: "Janice", reviews: 6 },
  { from: "Meadow", to: "Livia", reviews: 5 },
  { from: "Bobby", to: "Furio", reviews: 8 },
  { from: "Bobby", to: "Silvio", reviews: 4 },
  { from: "Furio", to: "Janice", reviews: 3 },
  { from: "Bobby", to: "Vinny", reviews: 2 },
  { from: "Artie", to: "Adriana", reviews: 7 },
  { from: "Artie", to: "Vinny", reviews: 5 },
  { from: "Adriana", to: "Tony", reviews: 3 },
  { from: "Adriana", to: "Hesh", reviews: 2 },
];

/** A week's two-hour slots: the heatmap's columns, against `WEEKDAYS` as its rows. */
const SLOTS = [
  "12am",
  "2am",
  "4am",
  "6am",
  "8am",
  "10am",
  "12pm",
  "2pm",
  "4pm",
  "6pm",
  "8pm",
  "10pm",
];

/**
 * Store sessions in a typical week, by day and two-hour slot: quiet overnight,
 * a morning rise and an evening peak, lighter at the weekend.
 */
export const WEEK_SESSIONS = WEEKDAYS.flatMap((day, d) =>
  SLOTS.map((slot, s) => {
    const hour = s * 2 + 1;
    const weekend = d >= 5;
    const shape =
      0.12 +
      (weekend ? 0.55 : 0.45) * Math.exp(-((hour - (weekend ? 12 : 10)) ** 2) / 10) +
      (weekend ? 0.5 : 0.85) * Math.exp(-((hour - 20) ** 2) / 8);
    return { day, slot, sessions: Math.round(420 * shape * (1 + Math.sin(d * 1.3) * 0.08)) };
  }),
);

/**
 * Revenue against the same month last year, by region, July to December: a
 * share, signed. The Middle East and Africa's December is not in yet.
 */
export const REGION_CHANGE = (
  [
    ["North America", [0.06, 0.08, 0.04, 0.11, 0.14, 0.18]],
    ["Europe", [-0.03, -0.05, 0.01, 0.03, 0.02, 0.07]],
    ["Asia Pacific", [0.12, 0.15, 0.21, 0.19, 0.24, 0.22]],
    ["Latin America", [-0.08, -0.12, -0.06, -0.02, 0.03, 0.05]],
    ["Middle East and Africa", [-0.15, -0.18, -0.09, -0.11, -0.04, null]],
  ] as const
).flatMap(([region, changes]) =>
  changes.map((change, i) => ({ region, month: MONTHS[6 + i]!, change })),
);

/** A signed share: "+12%", "-5%", "0%". */
export const SIGNED_PERCENT = {
  style: "percent",
  signDisplay: "exceptZero",
  maximumFractionDigits: 0,
} as const;

/** Members by plan: shares that don't fall on whole hundredths, for a waffle. */
export const MEMBER_PLANS = [
  { plan: "Annual", members: 4_820 },
  { plan: "Monthly", members: 3_150 },
  { plan: "Trial", members: 1_460 },
  { plan: "Team", members: 790 },
];

/** This year's renewals, out of the memberships that came up for renewal. */
export const RENEWALS = [{ status: "Renewed", members: 1_732 }];
export const RENEWALS_DUE = 2_310;

const spring = (month: number, day: number) => new Date(2026, month - 1, day);

/**
 * A spring release plan, each task with the team that owns it: overlapping
 * work, and two milestones that start and end on one day.
 */
export const RELEASE_PLAN = [
  { task: "Discovery", team: "Design", start: spring(3, 2), end: spring(3, 13) },
  { task: "Wireframes", team: "Design", start: spring(3, 9), end: spring(3, 20) },
  { task: "API", team: "Engineering", start: spring(3, 16), end: spring(4, 10) },
  { task: "Web app", team: "Engineering", start: spring(3, 23), end: spring(4, 24) },
  { task: "Beta", team: "Engineering", start: spring(4, 27), end: spring(4, 27) },
  { task: "Launch campaign", team: "Marketing", start: spring(4, 13), end: spring(5, 8) },
  { task: "Launch", team: "Marketing", start: spring(5, 11), end: spring(5, 11) },
];

/** The plan's "Today" and its code freeze, fixed so the stories never move. */
export const PLAN_TODAY = spring(4, 6);
export const CODE_FREEZE = { from: spring(4, 27), to: spring(5, 8) };

/**
 * A year's spend by department and team: a treemap's rows. A department has
 * no value of its own; it is the sum of its teams.
 */
export const SPEND = [
  { team: "Engineering" },
  { team: "Platform", parent: "Engineering", spend: 420_000 },
  { team: "Product", parent: "Engineering", spend: 380_000 },
  { team: "Data", parent: "Engineering", spend: 210_000 },
  { team: "Security", parent: "Engineering", spend: 90_000 },
  { team: "Sales" },
  { team: "Field", parent: "Sales", spend: 340_000 },
  { team: "Inside", parent: "Sales", spend: 180_000 },
  { team: "Partners", parent: "Sales", spend: 120_000 },
  { team: "Marketing" },
  { team: "Growth", parent: "Marketing", spend: 210_000 },
  { team: "Brand", parent: "Marketing", spend: 150_000 },
  { team: "Events", parent: "Marketing", spend: 80_000 },
  { team: "Operations" },
  { team: "People", parent: "Operations", spend: 110_000 },
  { team: "Finance", parent: "Operations", spend: 95_000 },
  { team: "Legal", parent: "Operations", spend: 60_000 },
];

/**
 * A year's revenue by region, country and city: rows three levels deep in
 * places, two in others, where a country is counted whole.
 */
export const MARKETS = [
  { market: "Americas" },
  { market: "United States", parent: "Americas" },
  { market: "New York", parent: "United States", revenue: 380_000 },
  { market: "San Francisco", parent: "United States", revenue: 310_000 },
  { market: "Chicago", parent: "United States", revenue: 140_000 },
  { market: "Canada", parent: "Americas" },
  { market: "Toronto", parent: "Canada", revenue: 120_000 },
  { market: "Vancouver", parent: "Canada", revenue: 70_000 },
  { market: "Brazil", parent: "Americas", revenue: 90_000 },
  { market: "Europe" },
  { market: "United Kingdom", parent: "Europe", revenue: 260_000 },
  { market: "Germany", parent: "Europe" },
  { market: "Berlin", parent: "Germany", revenue: 150_000 },
  { market: "Munich", parent: "Germany", revenue: 110_000 },
  { market: "France", parent: "Europe", revenue: 130_000 },
  { market: "Netherlands", parent: "Europe", revenue: 80_000 },
  { market: "Asia Pacific" },
  { market: "Japan", parent: "Asia Pacific" },
  { market: "Tokyo", parent: "Japan", revenue: 180_000 },
  { market: "Osaka", parent: "Japan", revenue: 60_000 },
  { market: "Australia", parent: "Asia Pacific" },
  { market: "Sydney", parent: "Australia", revenue: 90_000 },
  { market: "Melbourne", parent: "Australia", revenue: 60_000 },
  { market: "Singapore", parent: "Asia Pacific", revenue: 70_000 },
];

/**
 * A year's revenue by sales channel and product line: a marimekko's rows,
 * one per channel, a value per line. Wholesale sells no accessories.
 */
export const CHANNEL_REVENUE = [
  { channel: "Online", gardens: 420_000, pods: 260_000, lighting: 90_000, accessories: 70_000 },
  { channel: "Retail", gardens: 310_000, pods: 80_000, lighting: 60_000, accessories: 50_000 },
  { channel: "Resellers", gardens: 120_000, pods: 140_000, lighting: 20_000, accessories: 40_000 },
  { channel: "Wholesale", gardens: 150_000, pods: 20_000, lighting: 30_000, accessories: 0 },
  { channel: "Partners", gardens: 40_000, pods: 30_000, lighting: 10_000, accessories: 20_000 },
];

export const PRODUCT_LINE_SERIES = [
  { key: "gardens", label: "Gardens" },
  { key: "pods", label: "Seed pods" },
  { key: "lighting", label: "Lighting" },
  { key: "accessories", label: "Accessories" },
];
