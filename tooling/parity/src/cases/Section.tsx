import { createElement, type ComponentType } from "react";
import { Section as RSection } from "@ui-organized/react-blocks";
import SectionFixture from "../fixtures/SectionFixture.svelte";
import VueSectionFixture from "../fixtures/vue/SectionFixture.vue";
import { SECTION_CASES } from "../../browser/fixtures/blockLayout.js";
import type { ParitySpec } from "./spec.js";

/** The band every block is built on. */
const spec: ParitySpec = {
  component: "Section",
  react: ({ as, ...p }) => (
    <RSection {...p} render={as ? createElement(as as string) : undefined}>
      <p>Section content</p>
    </RSection>
  ),
  svelte: SectionFixture as unknown as ComponentType<any>,
  vue: VueSectionFixture as unknown as ComponentType<any>,
  cases: SECTION_CASES,
};

export default spec;
