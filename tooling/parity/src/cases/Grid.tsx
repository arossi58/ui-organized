import { createElement, type ComponentType } from "react";
import { Grid as RGrid } from "@ui-organized/react-blocks";
import GridFixture from "../fixtures/GridFixture.svelte";
import VueGridFixture from "../fixtures/vue/GridFixture.vue";
import { GRID_CASES, GRID_CELLS } from "../../browser/fixtures/blockLayout.js";
import type { ParitySpec } from "./spec.js";

/** Equal columns. */
const spec: ParitySpec = {
  component: "Grid",
  react: ({ as, ...p }) => (
    <RGrid {...p} render={as ? createElement(as as string) : undefined}>
      {GRID_CELLS.map((cell) =>
        as === "ul" ? <li key={cell}>{cell}</li> : <div key={cell}>{cell}</div>,
      )}
    </RGrid>
  ),
  svelte: GridFixture as unknown as ComponentType<any>,
  vue: VueGridFixture as unknown as ComponentType<any>,
  cases: GRID_CASES,
};

export default spec;
