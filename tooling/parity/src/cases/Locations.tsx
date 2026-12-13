import type { ComponentType } from "react";
import { Locations as RLocations } from "@ui-organized/react-blocks";
import LocationsFixture from "../fixtures/LocationsFixture.svelte";
import VueLocationsFixture from "../fixtures/vue/LocationsFixture.vue";
import { LOCATIONS_CASES } from "../../browser/fixtures/blockLocations.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** Places beside or under a map. `slots` (`map`, `actions`): see blockLocations.ts. */
const spec: ParitySpec = {
  component: "Locations",
  react: ({ slots, ...p }) => <RLocations {...(p as any)} {...slotProps(slots)} />,
  svelte: LocationsFixture as unknown as ComponentType<any>,
  vue: VueLocationsFixture as unknown as ComponentType<any>,
  cases: LOCATIONS_CASES,
};

export default spec;
