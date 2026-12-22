import type { ComponentType } from "react";
import { LogoCloud as RLogoCloud } from "@ui-organized/react-blocks";
import LogoCloudFixture from "../fixtures/LogoCloudFixture.svelte";
import VueLogoCloudFixture from "../fixtures/vue/LogoCloudFixture.vue";
// The marquee's pause button is a glyph, drawn from the stub icon set.
import "../fixtures/reactIcons.js";
import { LOGO_CLOUD_CASES, type ParityLogo } from "../../browser/fixtures/blockInteractive.js";
import { paritySlot } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * A line over a grid or marquee of logos. Each logo's `logo` is the
 * `item-logo` slot, on every logo: see blockMarketing.ts. With `asData` it is
 * the string itself, which the other libraries draw without the slot.
 */
const spec: ParitySpec = {
  component: "LogoCloud",
  react: ({ logos, asData, ...p }) => (
    <RLogoCloud
      {...(p as any)}
      logos={(logos as ParityLogo[]).map(({ logo, ...item }) => ({
        ...item,
        logo: asData ? logo : paritySlot("item-logo", logo),
      }))}
    />
  ),
  svelte: LogoCloudFixture as unknown as ComponentType<any>,
  vue: VueLogoCloudFixture as unknown as ComponentType<any>,
  cases: LOGO_CLOUD_CASES,
};

export default spec;
