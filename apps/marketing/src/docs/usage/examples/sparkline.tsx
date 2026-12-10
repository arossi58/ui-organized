import { Stat } from "@ui-organized/react";
import { Sparkline } from "@ui-organized/react-charts";
import { DAYS, WEEKS } from "./chartSamples";
import type { UsageExampleSet } from "./types";

export const sparklineExamples: UsageExampleSet = {
  "with-stat": {
    layout: "padded",
    Do: () => (
      <div style={{ maxWidth: 240 }}>
        <Stat
          label="Visits"
          value="1,640"
          delta="+6.4%"
          trend="up"
          description="vs last week"
          chart={
            <Sparkline label="Visits, last 12 weeks" data={WEEKS} value="visits" locale="en-US" />
          }
        />
      </div>
    ),
    // A trend with nothing to read it against.
    Dont: () => (
      <div style={{ maxWidth: 240 }}>
        <Sparkline label="Visits, last 12 weeks" data={WEEKS} value="visits" locale="en-US" />
      </div>
    ),
  },

  label: {
    layout: "padded",
    Do: () => (
      <div style={{ maxWidth: 240 }}>
        <Stat
          label="Visits"
          value="1,640"
          chart={
            <Sparkline label="Visits, last 12 weeks" data={WEEKS} value="visits" locale="en-US" />
          }
        />
      </div>
    ),
    // "Visits" alone: over a day, a week or a year?
    Dont: () => (
      <div style={{ maxWidth: 240 }}>
        <Stat
          label="Visits"
          value="1,640"
          chart={<Sparkline label="Visits" data={WEEKS} value="visits" locale="en-US" />}
        />
      </div>
    ),
  },

  brand: {
    layout: "padded",
    Do: () => (
      <div style={{ display: "flex", gap: 16, maxWidth: 520 }}>
        <Stat
          label="Revenue"
          value="$48,260"
          chart={
            <Sparkline
              label="Revenue, last 12 weeks"
              data={WEEKS}
              value="visits"
              color="brand"
              locale="en-US"
            />
          }
        />
        <Stat
          label="Visits"
          value="1,640"
          chart={
            <Sparkline label="Visits, last 12 weeks" data={WEEKS} value="visits" locale="en-US" />
          }
        />
      </div>
    ),
    // Every line in the brand colour: nothing is the headline any more.
    Dont: () => (
      <div style={{ display: "flex", gap: 16, maxWidth: 520 }}>
        {["Revenue", "Visits", "Orders"].map((label) => (
          <Stat
            key={label}
            label={label}
            value="1,640"
            chart={
              <Sparkline
                label={`${label}, last 12 weeks`}
                data={WEEKS}
                value="visits"
                color="brand"
                locale="en-US"
              />
            }
          />
        ))}
      </div>
    ),
  },

  bar: {
    layout: "padded",
    Do: () => (
      <div style={{ maxWidth: 240 }}>
        <Stat
          label="Orders"
          value="33"
          description="today"
          chart={
            <Sparkline
              label="Orders a day, last 14 days"
              data={DAYS}
              value="orders"
              variant="bar"
              locale="en-US"
            />
          }
        />
      </div>
    ),
    // A line through daily counts draws orders between the days that never happened.
    Dont: () => (
      <div style={{ maxWidth: 240 }}>
        <Stat
          label="Orders"
          value="33"
          description="today"
          chart={
            <Sparkline
              label="Orders a day, last 14 days"
              data={DAYS}
              value="orders"
              locale="en-US"
            />
          }
        />
      </div>
    ),
  },
};
