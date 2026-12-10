import type { ComponentType } from "react";
import { Sparkline as RSparkline } from "@ui-organized/react-charts";
import { Sparkline as SSparkline } from "@ui-organized/svelte-charts";
import { Sparkline as VSparkline } from "@ui-organized/vue-charts";
import { MONTHS } from "../fixtures/chartFixture.js";

const SPARK = { label: "Revenue", data: MONTHS, value: "revenue", locale: "en-US" };
import type { ParitySpec } from "./spec.js";

const spec: ParitySpec = {
  component: "Sparkline",
  // The drawing is aria-hidden and drawn after mount; what every library renders
  // itself is the root, named with the trend.
  // Wrapped in JSX: the harness calls `react` as a function, and these use hooks.
  react: (p) => <RSparkline {...(p as any)} />,
  svelte: SSparkline as unknown as ComponentType<any>,
  vue: VSparkline as unknown as ComponentType<any>,
  cases: [
    { name: "rising", props: SPARK },
    { name: "area", props: { ...SPARK, variant: "area" } },
    { name: "bar", props: { ...SPARK, variant: "bar" } },
    { name: "own trend label", props: { ...SPARK, trendLabel: "up a third this quarter" } },
    { name: "flat", props: { ...SPARK, data: [{ v: 5 }, { v: 9 }, { v: 5 }], value: "v" } },
  ],
};

export default spec;
