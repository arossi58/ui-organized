import type { ComponentType } from "react";
import { ComparisonTable as RComparisonTable } from "@ui-organized/react-blocks";
import ComparisonTableFixture from "../fixtures/ComparisonTableFixture.svelte";
import VueComparisonTableFixture from "../fixtures/vue/ComparisonTableFixture.vue";
// A check and a dash are glyphs, drawn from the stub icon set.
import "../fixtures/reactIcons.js";
import { COMPARISON_TABLE_CASES } from "../../browser/fixtures/blockInteractive.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** A heading over a table of what each plan includes. `slots`: see blockMarketing.ts. */
const spec: ParitySpec = {
  component: "ComparisonTable",
  react: ({ slots, ...p }) => <RComparisonTable {...(p as any)} {...slotProps(slots)} />,
  svelte: ComparisonTableFixture as unknown as ComponentType<any>,
  vue: VueComparisonTableFixture as unknown as ComponentType<any>,
  cases: COMPARISON_TABLE_CASES,
};

export default spec;
