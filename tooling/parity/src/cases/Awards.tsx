import type { ComponentType } from "react";
import { Awards as RAwards } from "@ui-organized/react-blocks";
import AwardsFixture from "../fixtures/AwardsFixture.svelte";
import VueAwardsFixture from "../fixtures/vue/AwardsFixture.vue";
import { AWARDS_CASES, type ParityAwardItem } from "../../browser/fixtures/blockAwards.js";
import { paritySlot } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** Prizes, as badges or rows. Each item's `logo` is the `item-logo` slot: see blockAwards.ts. */
const spec: ParitySpec = {
  component: "Awards",
  react: ({ items, ...p }) => (
    <RAwards
      {...(p as any)}
      items={(items as ParityAwardItem[]).map(({ logo, ...item }) =>
        logo === undefined ? item : { ...item, logo: paritySlot("item-logo", logo) },
      )}
    />
  ),
  svelte: AwardsFixture as unknown as ComponentType<any>,
  vue: VueAwardsFixture as unknown as ComponentType<any>,
  cases: AWARDS_CASES,
};

export default spec;
