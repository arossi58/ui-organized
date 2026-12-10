<script lang="ts">
  import { Stat } from "@ui-organized/svelte";
  import { AreaChart, BarChart, DonutChart, LineChart, Sparkline } from "@ui-organized/svelte-charts";

  const MONTHS = [
    { month: "Jan", revenue: 120, costs: 80, refunds: 9 },
    { month: "Feb", revenue: 140, costs: 85, refunds: 12 },
    { month: "Mar", revenue: 135, costs: 90, refunds: 8 },
    { month: "Apr", revenue: 160, costs: 95, refunds: 11 },
    { month: "May", revenue: 175, costs: 99, refunds: 10 },
    { month: "Jun", revenue: 190, costs: 104, refunds: 14 },
  ];
  const SERIES = [
    { key: "revenue", label: "Revenue" },
    { key: "costs", label: "Costs" },
    { key: "refunds", label: "Refunds" },
  ];
  /** A line, a band and an index line: every kind of reference. */
  const REFERENCES = [
    { label: "Target", value: 200 },
    { label: "Normal costs", from: 80, to: 100 },
    { label: "Launch", axis: "index", value: "Apr" },
  ];
  const CHANNELS = [
    { channel: "Search", visits: 52 },
    { channel: "Direct", visits: 27 },
    { channel: "Referral", visits: 21 },
  ];
</script>

{#snippet spark()}
  <Sparkline label="Revenue, last 6 months" data={MONTHS} value="revenue" locale="en-US" />
{/snippet}

<main>
  <LineChart label="Revenue by month" data={MONTHS} index="month" series={SERIES} locale="en-US" />
  <AreaChart label="Revenue and costs, month by month" data={MONTHS} index="month" series={SERIES.slice(0, 2)} references={REFERENCES} locale="en-US" />
  <BarChart label="Revenue and costs" data={MONTHS} index="month" series={SERIES.slice(0, 2)} layout="stacked" locale="en-US" />
  <DonutChart label="Visits by channel" data={CHANNELS} index="channel" value="visits" locale="en-US" />
  <Stat label="Revenue" value="$190K" chart={spark} />
</main>
