import { WaffleChart } from "@ui-organized/react-charts";
import { MANY_SOURCES, RENEWALS_DUE, RENEWED, SOURCES } from "./chartSamples";
import type { UsageExampleSet } from "./types";

export const waffleChartExamples: UsageExampleSet = {
  parts: {
    layout: "padded",
    Do: () => (
      <WaffleChart
        label="Visits by source"
        data={SOURCES}
        index="source"
        value="visits"
        height={180}
        locale="en-US"
      />
    ),
    // Eleven sources, folded to eight parts: the small ones are a square or two at the end.
    Dont: () => (
      <WaffleChart
        label="Visits by source"
        data={MANY_SOURCES}
        index="source"
        value="visits"
        height={180}
        locale="en-US"
      />
    ),
  },

  total: {
    layout: "padded",
    Do: () => (
      <WaffleChart
        label="Renewals this year"
        data={RENEWED}
        index="status"
        value="members"
        total={RENEWALS_DUE}
        height={180}
        locale="en-US"
      />
    ),
    // The rest made into a part: a second colour and a legend entry for what didn't happen.
    Dont: () => (
      <WaffleChart
        label="Renewals this year"
        data={[...RENEWED, { status: "Not renewed", members: RENEWALS_DUE - RENEWED[0]!.members }]}
        index="status"
        value="members"
        height={180}
        locale="en-US"
      />
    ),
  },

  order: {
    layout: "padded",
    Do: () => (
      <WaffleChart
        label="Visits by source"
        data={SOURCES}
        index="source"
        value="visits"
        height={180}
        locale="en-US"
      />
    ),
    // Smallest first and out of order: the largest part starts halfway down the grid.
    Dont: () => (
      <WaffleChart
        label="Visits by source"
        data={[SOURCES[3]!, SOURCES[2]!, SOURCES[0]!, SOURCES[1]!]}
        index="source"
        value="visits"
        height={180}
        locale="en-US"
      />
    ),
  },
};
