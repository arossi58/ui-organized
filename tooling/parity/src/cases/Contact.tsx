import { useState, type ComponentType } from "react";
import { Button as RButton } from "@ui-organized/react";
import { Contact as RContact, ContactDialog as RContactDialog } from "@ui-organized/react-blocks";
import ContactFixture from "../fixtures/ContactFixture.svelte";
import VueContactFixture from "../fixtures/vue/ContactFixture.vue";
// The methods' icons are names, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import { CONTACT_CASES, type ContactCaseProps } from "../../browser/fixtures/blockContact.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * React's fixture. `dialog` picks ContactDialog, `trigger` is its trigger's
 * text, and `respond` plays the caller: see blockContact.ts.
 */
function ContactCase({ slots, dialog, trigger, respond, status, ...p }: ContactCaseProps) {
  const [sent, setSent] = useState<"success" | "error">();
  const shared = {
    ...(p as any),
    ...slotProps(slots),
    status: sent ?? status,
    onContactSubmit: respond ? () => setSent(respond) : undefined,
  };
  return dialog ? (
    <RContactDialog
      {...shared}
      trigger={trigger != null ? <RButton intent="secondary">{trigger}</RButton> : undefined}
    />
  ) : (
    <RContact {...shared} />
  );
}

/** Contact and ContactDialog. `slots`, `dialog`, `trigger`, `respond`: see blockContact.ts. */
const spec: ParitySpec = {
  component: "Contact",
  react: (props) => <ContactCase {...(props as ContactCaseProps)} />,
  svelte: ContactFixture as unknown as ComponentType<any>,
  vue: VueContactFixture as unknown as ComponentType<any>,
  cases: CONTACT_CASES,
  // A `select` field is the library Select, so its spec's two allowances apply
  // here for the same reasons (cases/Select.tsx): React renders the closed
  // popup's positioner in place where the ports portal it, and Ark Vue's
  // hidden native select spells an option's text differently.
  exclude: '[data-scope="select"][data-part="positioner"]',
  allowTextIn: [
    {
      selector: "select option",
      reason:
        "Ark Vue's HiddenSelect renders an option's text through the collection's " +
        "path join. The element is the hidden native select, aria-hidden and " +
        "visually hidden; the submitted value is the option's `value`. See " +
        "cases/Select.tsx, which asserts the element stays aria-hidden.",
    },
  ],
};

export default spec;
