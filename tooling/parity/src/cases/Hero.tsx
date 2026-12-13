import type { ComponentType } from "react";
import { Hero as RHero } from "@ui-organized/react-blocks";
import HeroFixture from "../fixtures/HeroFixture.svelte";
import VueHeroFixture from "../fixtures/vue/HeroFixture.vue";
import { HERO_CASES } from "../../browser/fixtures/blockMarketing.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** The top of a page. `slots`: see blockMarketing.ts. */
const spec: ParitySpec = {
  component: "Hero",
  react: ({ slots, ...p }) => <RHero {...(p as any)} {...slotProps(slots)} />,
  svelte: HeroFixture as unknown as ComponentType<any>,
  vue: VueHeroFixture as unknown as ComponentType<any>,
  cases: HERO_CASES,
};

export default spec;
