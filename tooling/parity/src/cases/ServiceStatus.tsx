import type { ComponentType } from "react";
import { ServiceStatus as RServiceStatus } from "@ui-organized/react-blocks";
import ServiceStatusFixture from "../fixtures/ServiceStatusFixture.svelte";
import VueServiceStatusFixture from "../fixtures/vue/ServiceStatusFixture.vue";
// The states' icons are names, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import { SERVICE_STATUS_CASES } from "../../browser/fixtures/blockServiceStatus.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * A status page's body. `slots` are `actions`, `noIncidents` and `footer`:
 * see blockServiceStatus.ts.
 */
const spec: ParitySpec = {
  component: "ServiceStatus",
  react: ({ slots, ...p }) => <RServiceStatus {...(p as any)} {...slotProps(slots)} />,
  svelte: ServiceStatusFixture as unknown as ComponentType<any>,
  vue: VueServiceStatusFixture as unknown as ComponentType<any>,
  cases: SERVICE_STATUS_CASES,
  // Each tick's closed Tooltip positioner renders in place in React and is
  // portalled by the ports, as in cases/Team.tsx.
  exclude: '[data-scope="tooltip"][data-part="positioner"]',
};

export default spec;
