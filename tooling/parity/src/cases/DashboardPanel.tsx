import type { ComponentType } from "react";
import { DashboardPanel as RDashboardPanel } from "@ui-organized/react-blocks";
import DashboardPanelFixture from "../fixtures/DashboardPanelFixture.svelte";
import VueDashboardPanelFixture from "../fixtures/vue/DashboardPanelFixture.vue";
// Icons are names or system glyphs, both resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import { DASHBOARD_PANEL_CASES } from "../../browser/fixtures/blockDashboardPanel.js";
import { hostElement, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * One card of a dashboard. `slots` (`actions`, `children`, `loading`, `empty`, `error`, `footer`): see
 * blockDashboardPanel.ts. `as` is React's `render`.
 */
const spec: ParitySpec = {
  component: "DashboardPanel",
  react: ({ slots, as, ...p }) => (
    <RDashboardPanel {...(p as any)} render={hostElement(as)} {...slotProps(slots)} />
  ),
  svelte: DashboardPanelFixture as unknown as ComponentType<any>,
  vue: VueDashboardPanelFixture as unknown as ComponentType<any>,
  cases: DASHBOARD_PANEL_CASES,
  // The range Select is the library Select: its spec's two allowances apply
  // here for the same reasons (cases/Select.tsx).
  exclude: '[data-scope="select"][data-part="positioner"]',
  allowTextIn: [
    {
      selector: "select option",
      reason:
        "Ark Vue's HiddenSelect renders an option's text through the collection's " +
        "path join. The element is the hidden native select, aria-hidden and " +
        "visually hidden; the submitted value is the option's `value`. See " +
        "cases/Select.tsx, which asserts the element stays aria-hidden.",
    },
  ],
};

export default spec;
