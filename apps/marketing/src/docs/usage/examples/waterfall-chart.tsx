import { WaterfallChart } from "@ui-organized/react-charts";
import { CASH_WEEK, LEDGER } from "./chartSamples";
import type { UsageExampleSet } from "./types";

const USD = { style: "currency", currency: "USD", maximumFractionDigits: 0 } as const;

const QUARTER = {
  label: "Operating profit",
  description: "Last quarter, thousands of US dollars",
  index: "line",
  value: "amount",
  valueFormat: USD,
  height: 220,
  locale: "en-US",
} as const;

const WEEK = {
  label: "Cash this week",
  description: "Thousands of US dollars",
  index: "item",
  value: "amount",
  totalLabel: "Balance",
  valueFormat: USD,
  height: 220,
  locale: "en-US",
} as const;

export const waterfallChartExamples: UsageExampleSet = {
  totals: {
    layout: "padded",
    Do: () => <WaterfallChart {...QUARTER} data={LEDGER} total="subtotal" />,
    // The same changes with no subtotals: where they end is left to the reader.
    Dont: () => <WaterfallChart {...QUARTER} data={LEDGER.filter((row) => !row.subtotal)} />,
  },

  order: {
    layout: "padded",
    Do: () => <WaterfallChart {...WEEK} data={CASH_WEEK} total="balance" />,
    // Biggest change first: payments arrive before payroll, and the dip below 0 is gone.
    Dont: () => (
      <WaterfallChart
        {...WEEK}
        data={[CASH_WEEK[0]!, CASH_WEEK[2]!, CASH_WEEK[1]!, CASH_WEEK[3]!, CASH_WEEK[4]!]}
        total="balance"
      />
    ),
  },

  "opening-balance": {
    layout: "padded",
    Do: () => <WaterfallChart {...WEEK} data={CASH_WEEK} total="balance" />,
    // The opening balance as a change: blue, keyed as an increase, read as money earned.
    Dont: () => (
      <WaterfallChart
        {...WEEK}
        data={[{ item: "Opening", amount: 40 }, ...CASH_WEEK.slice(1)]}
        total="balance"
      />
    ),
  },
};
