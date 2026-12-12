import { CandlestickChart } from "@ui-organized/react-charts";
import { PRICES, PRICES_YEAR } from "./chartSamples";
import type { UsageExampleSet } from "./types";

const SHARES = {
  label: "Share price",
  description: "Daily, US dollars",
  index: "day",
  indexFormat: { month: "short", day: "numeric" },
  valueFormat: { style: "currency", currency: "USD" },
  height: 220,
  locale: "en-US",
} as const;

export const candlestickChartExamples: UsageExampleSet = {
  ranges: {
    layout: "padded",
    Do: () => <CandlestickChart {...SHARES} data={PRICES} />,
    // Only the closing price, so each period opens, peaks and bottoms where it closes: every candle a flat line.
    Dont: () => (
      <CandlestickChart
        {...SHARES}
        data={PRICES.map(({ day, close }) => ({
          day,
          open: close,
          high: close,
          low: close,
          close,
        }))}
      />
    ),
  },

  axis: {
    layout: "padded",
    Do: () => <CandlestickChart {...SHARES} data={PRICES} />,
    // The axis from 0: two weeks of moves of a few dollars squeezed into the top of the plot.
    Dont: () => <CandlestickChart {...SHARES} data={PRICES} yDomain={[0, undefined]} />,
  },

  density: {
    layout: "padded",
    Do: () => <CandlestickChart {...SHARES} data={PRICES} />,
    // A year of days in a card: candles a pixel or two wide, rises and falls told apart by colour alone.
    Dont: () => (
      <CandlestickChart {...SHARES} description="A year, daily, US dollars" data={PRICES_YEAR} />
    ),
  },
};
