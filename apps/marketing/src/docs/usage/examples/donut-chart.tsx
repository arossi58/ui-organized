import { DonutChart } from "@ui-organized/react-charts";
import { MANY_SOURCES, PLANS, SOURCES } from "./chartSamples";
import type { UsageExampleSet } from "./types";

export const donutChartExamples: UsageExampleSet = {
  slices: {
    layout: "padded",
    Do: () => (
      <DonutChart
        label="Visits by source"
        data={SOURCES}
        index="source"
        value="visits"
        height={180}
        locale="en-US"
      />
    ),
    // Eleven slices: the smallest fold into Other, and still nothing can be compared.
    Dont: () => (
      <DonutChart
        label="Visits by source"
        data={MANY_SOURCES}
        index="source"
        value="visits"
        height={180}
        locale="en-US"
      />
    ),
  },

  center: {
    layout: "padded",
    Do: () => (
      <DonutChart
        label="Visits by source"
        data={SOURCES}
        index="source"
        value="visits"
        centerValue="100"
        centerLabel="Visits"
        height={180}
        locale="en-US"
      />
    ),
    // The total is missing; the reader has to add the slices up.
    Dont: () => (
      <DonutChart
        label="Visits by source"
        data={SOURCES}
        index="source"
        value="visits"
        height={180}
        locale="en-US"
      />
    ),
  },

  pie: {
    layout: "padded",
    Do: () => (
      <DonutChart
        label="Seats by plan"
        data={PLANS}
        index="plan"
        value="seats"
        shape="pie"
        height={180}
        locale="en-US"
      />
    ),
    // Eleven parts, folded to eight wedges and Other: the small ones are slivers at the point.
    Dont: () => (
      <DonutChart
        label="Visits by source"
        data={MANY_SOURCES}
        index="source"
        value="visits"
        shape="pie"
        height={180}
        locale="en-US"
      />
    ),
  },

  half: {
    layout: "padded",
    Do: () => (
      <DonutChart
        label="Visits by source"
        data={SOURCES}
        index="source"
        value="visits"
        angle="half"
        centerValue="100"
        centerLabel="Visits"
        height={120}
        locale="en-US"
      />
    ),
    // The same 120px row: a whole ring is half the size, with the row's width to spare.
    Dont: () => (
      <DonutChart
        label="Visits by source"
        data={SOURCES}
        index="source"
        value="visits"
        centerValue="100"
        centerLabel="Visits"
        height={120}
        locale="en-US"
      />
    ),
  },

  palette: {
    layout: "padded",
    Do: () => (
      <DonutChart
        label="Visits by source"
        data={SOURCES}
        index="source"
        value="visits"
        palette="brand"
        height={180}
        locale="en-US"
      />
    ),
    // Eleven sources: four in the brand's shades, three in the categorical palette
    // and four folded into Other, so the ring no longer reads as the brand.
    Dont: () => (
      <DonutChart
        label="Visits by source"
        data={MANY_SOURCES}
        index="source"
        value="visits"
        palette="brand"
        height={180}
        locale="en-US"
      />
    ),
  },
};
