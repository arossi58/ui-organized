import type { ComponentType } from "react";
import { Careers as RCareers } from "@ui-organized/react-blocks";
import CareersFixture from "../fixtures/CareersFixture.svelte";
import VueCareersFixture from "../fixtures/vue/CareersFixture.vue";
// The Select's chevron and check are glyphs, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import { CAREERS_CASES } from "../../browser/fixtures/blockCareers.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** Open roles by department, under tabs, a Select or no filter. `slots`: see blockCareers.ts. */
const spec: ParitySpec = {
  component: "Careers",
  react: ({ slots, ...p }) => <RCareers {...(p as any)} {...slotProps(slots)} />,
  svelte: CareersFixture as unknown as ComponentType<any>,
  vue: VueCareersFixture as unknown as ComponentType<any>,
  cases: CAREERS_CASES,
  // `filter="select"` is the library Select, so its spec's two allowances
  // apply here for the same reasons (cases/Select.tsx): React renders the
  // closed popup's positioner in place where the ports portal it, and Ark
  // Vue's hidden native select spells an option's text differently.
  exclude: '[data-scope="select"][data-part="positioner"]',
  allowTextIn: [
    {
      selector: "select option",
      reason:
        "Ark Vue's HiddenSelect renders an option's text through the collection's " +
        "path join. The element is the hidden native select, aria-hidden and " +
        "visually hidden; the chosen department comes from the option's `value`. " +
        "See cases/Select.tsx, which asserts the element stays aria-hidden.",
    },
  ],
};

export default spec;
