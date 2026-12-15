import type { ComponentType } from "react";
import { CookieConsent as RCookieConsent } from "@ui-organized/react-blocks";
import CookieConsentFixture from "../fixtures/CookieConsentFixture.svelte";
import VueCookieConsentFixture from "../fixtures/vue/CookieConsentFixture.vue";
// The preferences dialog's close glyph, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import { COOKIE_CONSENT_CASES } from "../../browser/fixtures/blockCookieConsent.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * A strip that asks which cookies a site may set. `slots` (`message` only):
 * see blockCookieConsent.ts. Only the banner's cases are here: the `dialog`
 * variant and a closed block render nothing on a server, and are the browser
 * scenarios' (`COOKIE_CONSENT_BROWSER_CASES`), which mount them through this
 * same builder.
 */
const spec: ParitySpec = {
  component: "CookieConsent",
  react: ({ slots, ...p }) => <RCookieConsent {...(p as any)} {...slotProps(slots)} />,
  svelte: CookieConsentFixture as unknown as ComponentType<any>,
  vue: VueCookieConsentFixture as unknown as ComponentType<any>,
  cases: COOKIE_CONSENT_CASES,
};

export default spec;
