import type { ComponentType } from "react";
import { LinkPage as RLinkPage } from "@ui-organized/react-blocks";
import LinkPageFixture from "../fixtures/LinkPageFixture.svelte";
import VueLinkPageFixture from "../fixtures/vue/LinkPageFixture.vue";
// The links' icons are names, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import { LINK_PAGE_CASES } from "../../browser/fixtures/blockLinkPage.js";
import { hostElement, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** A "link in bio" page. `slots` (`footer`): see blockLinkPage.ts. */
const spec: ParitySpec = {
  component: "LinkPage",
  react: ({ slots, as, ...p }) => (
    <RLinkPage {...(p as any)} {...slotProps(slots)} render={hostElement(as)} />
  ),
  svelte: LinkPageFixture as unknown as ComponentType<any>,
  vue: VueLinkPageFixture as unknown as ComponentType<any>,
  cases: LINK_PAGE_CASES,
};

export default spec;
