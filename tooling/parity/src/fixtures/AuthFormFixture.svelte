<script lang="ts">
  import { AuthForm } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  import type { AuthFormCaseProps } from "../../browser/fixtures/blockAuthForm.js";
  // The PasswordInput's, the Alert's and the FieldError's glyphs resolve through the stub icon set.
  import "./svelteIcons.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots`, `respond` and `resend` are the fixture's to read, never the
  // block's: see blockMarketing.ts and blockAuthForm.ts.
  let {
    slots,
    respond,
    status,
    ...props
  }: {
    slots?: ParitySlots;
    respond?: AuthFormCaseProps["respond"];
    status?: AuthFormCaseProps["status"];
  } & Record<string, any> = $props();

  // A `respond` case is a caller that answers a submit with that status.
  let answered = $state<AuthFormCaseProps["respond"]>();
  const onAuthSubmit = () => {
    answered = respond;
  };
  // `resend` is the block's without its callback: one that does nothing.
  const onResend = () => {};

  // What the block holds for itself when the case gives no `values`.
  let values = $state<Record<string, string> | undefined>();
</script>

<!--
  A case that gives `values` is a caller that holds them and doesn't move them.
  In Svelte the prop is bindable, so holding it is a binding whose setter
  ignores what is written: React's controlled prop with no handler. One the
  case doesn't give is bound to the fixture's own state, which starts unset,
  as a caller that passes nothing.
-->
<AuthForm
  {...props as any}
  {...slotProps(slots)}
  status={answered ?? status}
  onAuthSubmit={respond ? onAuthSubmit : undefined}
  onResend={props.resend ? onResend : undefined}
  bind:values={
    () => ("values" in props ? props.values : values),
    (next) => {
      if (!("values" in props)) values = next;
    }
  }
/>
