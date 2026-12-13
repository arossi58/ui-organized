import type { ComponentType } from "react";
import { Integrations as RIntegrations } from "@ui-organized/react-blocks";
import IntegrationsFixture from "../fixtures/IntegrationsFixture.svelte";
import VueIntegrationsFixture from "../fixtures/vue/IntegrationsFixture.vue";
// The items' icons are names, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import {
  INTEGRATIONS_CASES,
  type ParityIntegrationItem,
} from "../../browser/fixtures/blockIntegrations.js";
import { paritySlot, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * Integrations under a filter and a search. `slots`, and each item's `logo` as
 * the `item-logo` slot: see blockIntegrations.ts.
 */
const spec: ParitySpec = {
  component: "Integrations",
  react: ({ slots, items, ...p }) => (
    <RIntegrations
      {...(p as any)}
      {...slotProps(slots)}
      items={(items as ParityIntegrationItem[]).map(({ logo, ...item }) =>
        logo === undefined ? item : { ...item, logo: paritySlot("item-logo", logo) },
      )}
    />
  ),
  svelte: IntegrationsFixture as unknown as ComponentType<any>,
  vue: VueIntegrationsFixture as unknown as ComponentType<any>,
  cases: INTEGRATIONS_CASES,
};

export default spec;
