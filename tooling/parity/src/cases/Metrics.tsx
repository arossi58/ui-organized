import type { ComponentType } from "react";
import { Metrics as RMetrics } from "@ui-organized/react-blocks";
import MetricsFixture from "../fixtures/MetricsFixture.svelte";
import VueMetricsFixture from "../fixtures/vue/MetricsFixture.vue";
// A delta's trend arrow is a glyph, drawn from the stub icon set.
import "../fixtures/reactIcons.js";
import { METRICS_CASES } from "../../browser/fixtures/blockMarketing.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** A heading over a row of Stats. `slots`: see blockMarketing.ts. */
const spec: ParitySpec = {
  component: "Metrics",
  react: ({ slots, ...p }) => <RMetrics {...(p as any)} {...slotProps(slots)} />,
  svelte: MetricsFixture as unknown as ComponentType<any>,
  vue: VueMetricsFixture as unknown as ComponentType<any>,
  stylesheets: ["Card/Card.css", "Tag/Tag.css", "Stat/Stat.css"],
  cases: METRICS_CASES,
};

export default spec;
