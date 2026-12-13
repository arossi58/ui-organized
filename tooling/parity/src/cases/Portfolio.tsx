import type { ComponentType } from "react";
import { Portfolio as RPortfolio } from "@ui-organized/react-blocks";
import PortfolioFixture from "../fixtures/PortfolioFixture.svelte";
import VuePortfolioFixture from "../fixtures/vue/PortfolioFixture.vue";
import { PORTFOLIO_CASES } from "../../browser/fixtures/blockPortfolio.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** Projects in a grid or a masonry, under a filter of tabs. `slots`: see blockPortfolio.ts. */
const spec: ParitySpec = {
  component: "Portfolio",
  react: ({ slots, ...p }) => <RPortfolio {...(p as any)} {...slotProps(slots)} />,
  svelte: PortfolioFixture as unknown as ComponentType<any>,
  vue: VuePortfolioFixture as unknown as ComponentType<any>,
  cases: PORTFOLIO_CASES,
};

export default spec;
