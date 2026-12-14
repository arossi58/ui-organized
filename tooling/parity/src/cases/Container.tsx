import { createElement, type ComponentType } from "react";
import { Container as RContainer } from "@ui-organized/react-blocks";
import ContainerFixture from "../fixtures/ContainerFixture.svelte";
import VueContainerFixture from "../fixtures/vue/ContainerFixture.vue";
import { CONTAINER_CASES } from "../../browser/fixtures/blockLayout.js";
import type { ParitySpec } from "./spec.js";

/** A centred column. */
const spec: ParitySpec = {
  component: "Container",
  react: ({ as, ...p }) => (
    <RContainer {...p} render={as ? createElement(as as string) : undefined}>
      <p>Container content</p>
    </RContainer>
  ),
  svelte: ContainerFixture as unknown as ComponentType<any>,
  vue: VueContainerFixture as unknown as ComponentType<any>,
  cases: CONTAINER_CASES,
};

export default spec;
