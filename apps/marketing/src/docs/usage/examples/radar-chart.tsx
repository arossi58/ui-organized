import { RadarChart } from "@ui-organized/react-charts";
import {
  APP_RATING_SERIES,
  APP_RATINGS,
  RELEASE_RATING_SERIES,
  RELEASE_RATINGS,
  RELEASE_RATINGS_ALL,
} from "./chartSamples";
import type { UsageExampleSet } from "./types";

const RATINGS = {
  label: "How users rate each release",
  description: "Average score out of 5",
  index: "measure",
  indexLabel: "Measure",
  series: RELEASE_RATING_SERIES,
  max: 5,
  height: 220,
  locale: "en-US",
} as const;

export const radarChartExamples: UsageExampleSet = {
  series: {
    layout: "padded",
    Do: () => <RadarChart {...RATINGS} data={RELEASE_RATINGS} />,
    // Five apps over the same six spokes: the polygons cross and cover one another.
    Dont: () => (
      <RadarChart
        {...RATINGS}
        label="How users rate each app"
        data={APP_RATINGS}
        series={APP_RATING_SERIES}
      />
    ),
  },

  spokes: {
    layout: "padded",
    Do: () => <RadarChart {...RATINGS} data={RELEASE_RATINGS} />,
    // Fourteen spokes: the names crowd round the rim, and the plot shrinks inside them.
    Dont: () => <RadarChart {...RATINGS} data={RELEASE_RATINGS_ALL} />,
  },

  scale: {
    layout: "padded",
    Do: () => <RadarChart {...RATINGS} data={RELEASE_RATINGS} />,
    // A count of support tickets on a spoke beside the scores: the scale runs to 140,
    // so every score sits in a knot at the centre.
    Dont: () => (
      <RadarChart
        {...RATINGS}
        description="Average score out of 5, and support tickets"
        max={undefined}
        data={[...RELEASE_RATINGS, { measure: "Tickets", last: 138, now: 96 }]}
      />
    ),
  },
};
