import { useState, type ComponentType } from "react";
import { AuthForm as RAuthForm } from "@ui-organized/react-blocks";
import AuthFormFixture from "../fixtures/AuthFormFixture.svelte";
import VueAuthFormFixture from "../fixtures/vue/AuthFormFixture.vue";
// The PasswordInput's, the Alert's and the FieldError's glyphs resolve through the stub icon set.
import "../fixtures/reactIcons.js";
import { AUTH_FORM_CASES, type AuthFormCaseProps } from "../../browser/fixtures/blockAuthForm.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

const nothing = () => {};

/**
 * React's fixture. `respond` plays the caller, and `resend` gets a callback
 * that does nothing: see blockAuthForm.ts.
 */
function AuthFormCase({ slots, respond, resend, status, ...p }: AuthFormCaseProps) {
  const [answered, setAnswered] = useState<AuthFormCaseProps["respond"]>();
  return (
    <RAuthForm
      {...(p as any)}
      {...slotProps(slots)}
      resend={resend ? { ...resend, onResend: nothing } : undefined}
      status={answered ?? status}
      onAuthSubmit={respond ? () => setAnswered(respond) : undefined}
    />
  );
}

/** AuthForm. `slots`, `respond` and `resend`: see blockAuthForm.ts. */
const spec: ParitySpec = {
  component: "AuthForm",
  react: (props) => <AuthFormCase {...(props as AuthFormCaseProps)} />,
  svelte: AuthFormFixture as unknown as ComponentType<any>,
  vue: VueAuthFormFixture as unknown as ComponentType<any>,
  cases: AUTH_FORM_CASES,
};

export default spec;
