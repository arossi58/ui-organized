import { DonutChart } from "@ui-organized/react-charts";
import { MANY_SOURCES, SOURCES } from "./chartSamples";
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
};
