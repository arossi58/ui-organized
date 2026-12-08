import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Alert,
  Avatar,
  AvatarGroup,
  Button,
  Card,
  DateRangeInput,
  Icon,
  Item,
  ItemGroup,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
  Meter,
  PageHeader,
  Progress,
  SectionHeader,
  SegmentedControl,
  Skeleton,
  Stat,
  Tag,
  Tooltip,
  useToastManager,
  type DateRangeValue,
} from "@ui-organized/react";
import { AreaChart, BarChart, DonutChart, LineChart, Sparkline, type ChartValueFormat } from "@ui-organized/react-charts";
import { useBuilderStore } from "../../../state/themeState";
import { useAppIcon } from "../icons";
import { ME, ORDERS, TEAM, customerById, shortDate, usd, usdCents, type OrderStatus } from "../data";
import { personPhoto } from "../photos";
import {
  CHANNELS,
  DAILY_UP_TO,
  MONTHS,
  QUARTER_REVENUE,
  RANGE_MIN,
  TODAY,
  addDays,
  averageOrder,
  buckets,
  conversion,
  daysBetween,
  daysIn,
  shortDay,
  totals,
} from "./OverviewPage.data";
import styles from "./OverviewPage.module.css";

/**
 * Mossway's dashboard, and the app's front door: how the business is doing over
 * a period, with the goals, capacity and people behind it. The period control
 * really changes every figure on the page, through a short reload.
 */

// ─── Period ───────────────────────────────────────────────────────────────────

const PRESETS = [
  { value: "7d", label: "7d", days: 7 },
  { value: "30d", label: "30d", days: 30 },
  { value: "90d", label: "90d", days: 90 },
] as const;

const lastDays = (days: number): DateRangeValue => ({ start: addDays(TODAY, -(days - 1)), end: TODAY });

/** The segment a range matches, or "" for a custom range, which selects none. */
function presetOf(range: DateRangeValue): string {
  if (range.end !== TODAY) return "";
  return PRESETS.find((p) => daysBetween(range.start, range.end) === p.days)?.value ?? "";
}

const DATE_PRESETS = [
  { label: "Black Friday to today", value: { start: "2026-11-27", end: TODAY } },
  { label: "November", value: { start: "2026-11-01", end: TODAY } },
  { label: "This quarter", value: { start: "2026-10-01", end: TODAY } },
  { label: "Year to date", value: { start: RANGE_MIN, end: TODAY } },
];

const isComplete = (r: DateRangeValue) =>
  r.start !== "" && r.end !== "" && r.start <= r.end && r.start >= RANGE_MIN && r.end <= TODAY;

/** How long a change of period takes to "load". Long enough to read as real. */
const RELOAD_MS = 600;

// ─── Formatting ───────────────────────────────────────────────────────────────

const USD_WHOLE = { style: "currency", currency: "USD", maximumFractionDigits: 0 } as const;
const USD_COMPACT = { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 } as const;
const PERCENT = { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 } as const;
const DAY_AXIS = { month: "short", day: "numeric" } as const;
const compactUsd = new Intl.NumberFormat("en-US", USD_COMPACT);
const count = new Intl.NumberFormat("en-US");

type Trend = "up" | "down" | "flat";

function change(now: number, before: number): { delta: string; trend: Trend } {
  const pct = before ? ((now - before) / before) * 100 : 0;
  if (Math.abs(pct) < 0.05) return { delta: "0.0%", trend: "flat" };
  return { delta: `${pct > 0 ? "+" : "-"}${Math.abs(pct).toFixed(1)}%`, trend: pct > 0 ? "up" : "down" };
}

/** Conversion moves in percentage points, not percent of itself. */
function pointChange(now: number, before: number): { delta: string; trend: Trend } {
  const pts = (now - before) * 100;
  if (Math.abs(pts) < 0.005) return { delta: "0.00 pts", trend: "flat" };
  return { delta: `${pts > 0 ? "+" : "-"}${Math.abs(pts).toFixed(2)} pts`, trend: pts > 0 ? "up" : "down" };
}

function rangeLabel(r: DateRangeValue): string {
  return r.start === r.end ? shortDay(r.start) : `${shortDay(r.start)} – ${shortDay(r.end)}`;
}

function listNames(names: string[]): string {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

const firstName = (name: string) => name.split(" ")[0]!;

// ─── The period's figures ─────────────────────────────────────────────────────

function useFigures(range: DateRangeValue) {
  return useMemo(() => {
    const length = daysBetween(range.start, range.end);
    const current = daysIn(range.start, range.end);
    const previous = daysIn(addDays(range.start, -length), addDays(range.start, -1));
    const now = totals(current);
    const before = totals(previous);
    const points = buckets(current);
    const weekly = length > DAILY_UP_TO;
    return { length, now, before, points, weekly };
  }, [range]);
}

// ─── Parts ────────────────────────────────────────────────────────────────────

/** An info button whose tooltip says exactly what a metric counts. */
function Definition({ metric, children }: { metric: string; children: string }) {
  const icon = useAppIcon();
  return (
    <Tooltip content={children} side="top">
      <button type="button" className={styles.definition} aria-label={`How ${metric} is counted`}>
        <Icon name={icon("info")} size={16} />
      </button>
    </Tooltip>
  );
}

interface Metric {
  id: string;
  label: string;
  definition: string;
  value: string;
  delta: string;
  trend: Trend;
  spark: { key: string; format: ChartValueFormat; brand?: boolean };
}

function ExportMenu({ period }: { period: string }) {
  const icon = useAppIcon();
  const toast = useToastManager();
  const [series, setSeries] = useState<Record<string, boolean>>({
    sales: true,
    sessions: true,
    conversion: true,
    channels: false,
  });
  const [format, setFormat] = useState("csv");
  const chosen = Object.values(series).filter(Boolean).length;

  const options = [
    { id: "sales", label: "Revenue and orders" },
    { id: "sessions", label: "Store sessions" },
    { id: "conversion", label: "Conversion rate" },
    { id: "channels", label: "Sales by channel" },
  ];

  return (
    <Menu>
      <MenuTrigger render={<Button intent="secondary" size="sm" icon={icon("download")} />}>Export</MenuTrigger>
      <MenuContent align="end" className={styles.exportMenu}>
        <MenuGroup>
          <MenuGroupLabel>Include</MenuGroupLabel>
          {options.map((o) => (
            <MenuCheckboxItem
              key={o.id}
              value={o.id}
              checked={series[o.id]}
              onCheckedChange={(checked) => setSeries((s) => ({ ...s, [o.id]: checked }))}
            >
              {o.label}
            </MenuCheckboxItem>
          ))}
        </MenuGroup>
        <MenuSeparator />
        <MenuGroup>
          <MenuGroupLabel>Format</MenuGroupLabel>
          <MenuRadioGroup value={format} onValueChange={setFormat}>
            <MenuRadioItem value="csv">CSV spreadsheet</MenuRadioItem>
            <MenuRadioItem value="pdf">PDF report</MenuRadioItem>
          </MenuRadioGroup>
        </MenuGroup>
        <MenuSeparator />
        <MenuItem
          icon={icon("mail")}
          disabled={chosen === 0}
          onSelect={() =>
            toast.add({
              title: `Exporting the overview as ${format === "csv" ? "CSV" : "a PDF"}`,
              description: `${chosen} ${chosen === 1 ? "section" : "sections"} for ${period}, emailed to ${ME.email} in a minute or two.`,
              type: "success",
            })
          }
        >
          Email export
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

function StatValue({ loading, children }: { loading: boolean; children: ReactNode }) {
  return loading ? <Skeleton width="7rem" height="var(--type-leading-heading-medium)" /> : <>{children}</>;
}

// ─── Cards below the charts ───────────────────────────────────────────────────

const GOALS = [
  {
    id: "revenue",
    label: "Revenue",
    value: QUARTER_REVENUE,
    max: 340_000,
    note: `${usd.format(QUARTER_REVENUE)} of ${usd.format(340_000)}, with December still to come`,
    variant: "default" as const,
  },
  { id: "preorders", label: "Pod Max pre-orders", value: 214, max: 300, note: "214 of 300 before launch day", variant: "default" as const },
  {
    id: "subscriptions",
    label: "Seed pod subscriptions",
    value: 1_126,
    max: 1_400,
    note: "1,126 of 1,400 active, ahead of plan",
    variant: "success" as const,
  },
  {
    id: "wholesale",
    label: "Wholesale partners",
    value: 9,
    max: 15,
    note: "9 of 15 signed, behind plan",
    variant: "warning" as const,
  },
];

function GoalsCard() {
  return (
    <Card padding="lg" className={styles.goals}>
      <SectionHeader title="Q4 goals" description="October to December, 31 days left" size="sm" />
      <div className={styles.goalList}>
        {GOALS.map((goal) => (
          <div key={goal.id} className={styles.goal}>
            <Progress label={goal.label} value={goal.value} max={goal.max} showValue variant={goal.variant} />
            <p className={styles.note}>{goal.note}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

const PAYMENT_TAG: Record<OrderStatus, "success" | "caution" | "neutral" | "error"> = {
  Paid: "success",
  Pending: "caution",
  Refunded: "neutral",
  Failed: "error",
};

function RecentOrdersCard() {
  const go = useBuilderStore((s) => s.setActiveExample);
  return (
    <Card padding="lg" className={styles.recent}>
      <SectionHeader
        title="Recent orders"
        description="The latest five, from every channel"
        size="sm"
        actions={
          <Button intent="link" size="sm" onClick={() => go("orders")}>
            View all
          </Button>
        }
      />
      <ItemGroup>
        {ORDERS.slice(0, 5).map((order) => {
          const customer = customerById(order.customerId);
          return (
            <Item
              key={order.id}
              size="sm"
              media={<Avatar name={customer.name} src={personPhoto(customer.name)} size="sm" />}
              title={customer.name}
              description={`${order.id} · ${shortDate(order.date)}`}
              actions={
                <span className={styles.orderEnd}>
                  <span className={styles.orderTotal}>{usd.format(order.total)}</span>
                  <Tag variant={PAYMENT_TAG[order.payment]} appearance="subtle" size="sm">
                    {order.payment}
                  </Tag>
                </span>
              }
            />
          );
        })}
      </ItemGroup>
    </Card>
  );
}

function CloudCard() {
  const go = useBuilderStore((s) => s.setActiveExample);
  return (
    <Card padding="lg">
      <SectionHeader
        title="Device cloud"
        description="This month's usage, resets Dec 1"
        size="sm"
        actions={
          <Button intent="link" size="sm" onClick={() => go("settings-billing")}>
            Billing
          </Button>
        }
      />
      <div className={styles.goalList}>
        <div className={styles.goal}>
          <Meter label="Connected gardens" value={3_412} max={4_000} variant="warning" />
          <p className={styles.note}>3,412 of 4,000. Pod Max owners start joining on Dec 8.</p>
        </div>
        <div className={styles.goal}>
          <Meter label="Sensor readings" value={41.2} max={60} />
          <p className={styles.note}>41.2 million of 60 million</p>
        </div>
      </div>
    </Card>
  );
}

function TeamCard() {
  const go = useBuilderStore((s) => s.setActiveExample);
  const here = TEAM.filter((m) => m.status !== "offline");
  const online = here.filter((m) => m.status === "online").map((m) => firstName(m.name));
  const elsewhere = here.filter((m) => m.status !== "online").map((m) => `${firstName(m.name)} is ${m.status}`);
  return (
    <Card padding="lg">
      <SectionHeader
        title="Team online"
        description={`${here.length} of ${TEAM.length} signed in`}
        size="sm"
        actions={
          <Button intent="link" size="sm" onClick={() => go("settings-workspace")}>
            Invite
          </Button>
        }
      />
      <AvatarGroup items={here.map((m) => ({ name: m.name, src: personPhoto(m.name) }))} max={5} size="md" label="Teammates signed in" />
      <p className={styles.note}>
        {listNames(online)} are online. {elsewhere.join(", ")}.
      </p>
    </Card>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function OverviewPage() {
  const [range, setRange] = useState<DateRangeValue>(() => lastDays(30));
  // What the inputs show, which may be half-typed, and what the page shows,
  // which follows a moment later.
  const [draft, setDraft] = useState<DateRangeValue>(range);
  const [shown, setShown] = useState<DateRangeValue>(range);
  const [loading, setLoading] = useState(false);
  const [bannerOpen, setBannerOpen] = useState(true);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const apply = (next: DateRangeValue) => {
    setDraft(next);
    if (next.start === range.start && next.end === range.end) return;
    setRange(next);
    setLoading(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setShown(next);
      setLoading(false);
    }, RELOAD_MS);
  };

  const { length, now, before, points, weekly } = useFigures(shown);
  const period = rangeLabel(shown);
  const against = `vs previous ${length} ${length === 1 ? "day" : "days"}`;
  const grain = weekly ? "Daily average by week" : "By day";

  const metrics: Metric[] = [
    {
      id: "revenue",
      label: "Revenue",
      definition: "Sales from every channel after discounts and refunds, before tax and shipping.",
      value: usd.format(now.revenue),
      ...change(now.revenue, before.revenue),
      spark: { key: "revenue", format: USD_WHOLE, brand: true },
    },
    {
      id: "orders",
      label: "Orders",
      definition: "Paid orders from the store, retail partners, marketplaces and wholesale.",
      value: count.format(now.orders),
      ...change(now.orders, before.orders),
      spark: { key: "orders", format: { maximumFractionDigits: 1 } },
    },
    {
      id: "conversion",
      label: "Conversion rate",
      definition: "Online store orders divided by store sessions. Other channels have no sessions.",
      value: `${(conversion(now) * 100).toFixed(2)}%`,
      ...pointChange(conversion(now), conversion(before)),
      spark: { key: "conversion", format: PERCENT },
    },
    {
      id: "aov",
      label: "Average order value",
      definition: "Revenue divided by orders, across every channel.",
      value: usdCents.format(averageOrder(now)),
      ...change(averageOrder(now), averageOrder(before)),
      spark: { key: "aov", format: USD_WHOLE },
    },
  ];

  const channels = CHANNELS.map((channel) => ({ channel, revenue: now.byChannel[channel] }));

  return (
    <div className={styles.root}>
      <PageHeader
        title="Overview"
        description="How Mossway is selling across the store, retail partners, marketplaces and wholesale."
        actions={
          <div className={styles.actions}>
            <SegmentedControl
              aria-label="Reporting period"
              size="sm"
              items={PRESETS.map(({ value, label }) => ({ value, label }))}
              value={presetOf(range)}
              onValueChange={(value) => {
                const preset = PRESETS.find((p) => p.value === value);
                if (preset) apply(lastDays(preset.days));
              }}
            />
            <DateRangeInput
              className={styles.range}
              size="sm"
              startLabel="Report start date"
              endLabel="Report end date"
              value={draft}
              min={RANGE_MIN}
              max={TODAY}
              presets={DATE_PRESETS}
              presetsLabel="Periods"
              onChange={(next) => (isComplete(next) ? apply(next) : setDraft(next))}
            />
            <ExportMenu period={period} />
          </div>
        }
      />

      {bannerOpen && (
        <Alert variant="info" title="Pod Max ships Tuesday, December 8" onDismiss={() => setBannerOpen(false)}>
          214 pre-orders are waiting to go out. Adriana needs final pick counts from the warehouse by Friday, December 4.
        </Alert>
      )}

      <section className={styles.stats} aria-label={`Key figures, ${period}`} aria-busy={loading}>
        {metrics.map((m) => (
          <Stat
            key={m.id}
            label={
              <span className={styles.statLabel}>
                {m.label}
                <Definition metric={m.label.toLowerCase()}>{m.definition}</Definition>
              </span>
            }
            value={<StatValue loading={loading}>{m.value}</StatValue>}
            delta={loading ? undefined : m.delta}
            trend={m.trend}
            description={against}
            chart={
              loading ? (
                <Skeleton variant="rounded" height={32} />
              ) : (
                <Sparkline
                  label={`${m.label}, ${period}`}
                  data={points}
                  index="date"
                  value={m.spark.key}
                  variant={m.spark.brand ? "area" : "line"}
                  color={m.spark.brand ? "brand" : 1}
                  valueFormat={m.spark.format}
                  locale="en-US"
                />
              )
            }
          />
        ))}
      </section>

      <div className={styles.grid}>
        <Card padding="lg" className={styles.sessions}>
          <AreaChart
            label="Store sessions"
            description={`Visits to mossway.co, ${period}. ${grain}.`}
            data={points}
            index="date"
            indexLabel={weekly ? "Week of" : "Day"}
            indexFormat={DAY_AXIS}
            series={[{ key: "sessions", label: "Sessions" }]}
            valueFormat={{ maximumFractionDigits: 0 }}
            loading={loading}
            locale="en-US"
            height={240}
          />
        </Card>

        <Card padding="lg" className={styles.channels}>
          <DonutChart
            label="Sales by channel"
            description={`Revenue, ${period}`}
            data={channels}
            index="channel"
            value="revenue"
            indexLabel="Channel"
            valueLabel="Revenue"
            centerValue={compactUsd.format(now.revenue)}
            centerLabel="Revenue"
            valueFormat={USD_WHOLE}
            loading={loading}
            locale="en-US"
            height={200}
          />
        </Card>

        <Card padding="lg" className={styles.conversion}>
          <LineChart
            label="Conversion rate"
            description={`Online store orders per session, by device. ${grain}.`}
            data={points}
            index="date"
            indexLabel={weekly ? "Week of" : "Day"}
            indexFormat={DAY_AXIS}
            series={[
              { key: "desktop", label: "Desktop" },
              { key: "mobile", label: "Mobile" },
            ]}
            valueFormat={PERCENT}
            loading={loading}
            locale="en-US"
            height={200}
          />
        </Card>

        <Card padding="lg" className={styles.revenue}>
          <BarChart
            label="Revenue and costs"
            description="By month since June. Costs are goods, fulfilment and ads."
            data={MONTHS}
            index="month"
            indexLabel="Month"
            series={[
              { key: "revenue", label: "Revenue" },
              { key: "costs", label: "Costs" },
            ]}
            valueFormat={USD_COMPACT}
            locale="en-US"
            height={200}
          />
        </Card>

        <GoalsCard />
        <RecentOrdersCard />
        <div className={styles.side}>
          <CloudCard />
          <TeamCard />
        </div>
      </div>
    </div>
  );
}
