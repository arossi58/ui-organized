import type { ComponentType } from "react";
import { CandlestickChart as RCandlestickChart } from "@ui-organized/react-charts";
import { CandlestickChart as SCandlestickChart } from "@ui-organized/svelte-charts";
import { CandlestickChart as VCandlestickChart } from "@ui-organized/vue-charts";
import { PRICES } from "../fixtures/chartFixture.js";
import type { ParitySpec } from "./spec.js";

const CANDLESTICK = {
  label: "Share price",
  data: PRICES,
  index: "day",
  locale: "en-US",
};

const spec: ParitySpec = {
  component: "CandlestickChart",
  // The plot is drawn after mount, so a server render is the frame alone:
  // caption, legend, view toggle, the empty plot box and the table. The
  // browser scenarios compare the plot.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RCandlestickChart {...(p as any)} />,
  svelte: SCandlestickChart as unknown as ComponentType<any>,
  vue: VCandlestickChart as unknown as ComponentType<any>,
  cases: [
    { name: "default", props: CANDLESTICK },
    { name: "falls hidden", props: { ...CANDLESTICK, defaultHiddenSeries: ["down"] } },
    { name: "rises only, so no legend", props: { ...CANDLESTICK, data: PRICES.slice(0, 2) } },
    { name: "table view", props: { ...CANDLESTICK, defaultView: "table" } },
    {
      name: "fields, labels and formats",
      props: {
        ...CANDLESTICK,
        data: PRICES.map(({ day, open, high, low, close }) => ({
          day,
          o: open,
          h: high,
          l: low,
          c: close,
        })),
        open: "o",
        high: "h",
        low: "l",
        close: "c",
        indexLabel: "Day",
        openLabel: "First",
        highLabel: "Top",
        lowLabel: "Bottom",
        closeLabel: "Last",
        upLabel: "Gain",
        downLabel: "Loss",
        valueFormat: { style: "currency", currency: "USD" },
      },
    },
    { name: "empty", props: { ...CANDLESTICK, data: [] } },
    { name: "no legend", props: { ...CANDLESTICK, legend: false } },
    { name: "no keyboard", props: { ...CANDLESTICK, keyboard: false } },
    { name: "no readouts, so no focus", props: { ...CANDLESTICK, tooltip: false } },
    {
      name: "references",
      props: {
        ...CANDLESTICK,
        references: [
          { label: "Target", value: 190 },
          { label: "Range", from: 184, to: 188 },
          { label: "Results", axis: "index", value: "Mar 9" },
        ],
      },
    },
    { name: "fixed domain, no grid", props: { ...CANDLESTICK, yDomain: [170, 200], grid: false } },
  ],
};

export default spec;
