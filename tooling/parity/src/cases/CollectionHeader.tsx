import type { ComponentType } from "react";
import { CollectionHeader as RCollectionHeader } from "@ui-organized/react-blocks";
import CollectionHeaderFixture from "../fixtures/CollectionHeaderFixture.svelte";
import VueCollectionHeaderFixture from "../fixtures/vue/CollectionHeaderFixture.vue";
// The search's icons are names, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import { COLLECTION_HEADER_CASES } from "../../browser/fixtures/blockCollectionHeader.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * The top of a listing page. `slots` are `actions` and `featured`: see
 * blockCollectionHeader.ts.
 */
const spec: ParitySpec = {
  component: "CollectionHeader",
  react: ({ slots, ...p }) => <RCollectionHeader {...(p as any)} {...slotProps(slots)} />,
  svelte: CollectionHeaderFixture as unknown as ComponentType<any>,
  vue: VueCollectionHeaderFixture as unknown as ComponentType<any>,
  cases: COLLECTION_HEADER_CASES,
};

export default spec;
