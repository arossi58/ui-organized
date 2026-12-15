<!--
  One field of a form built from data, as the library's own control: a Select,
  a TextArea, a PasswordInput, a PinInput, or an Input of the field's type.
  Contact, Checkout and AuthForm share it, so a field is drawn the same way in
  all three. React's `blockField()` renders the same markup.

  The control's value is bound to the form's own, through a getter and a
  setter: a library field that is only handed its value keeps what was typed
  into it, so a reset would never reach it. The form still decides the value
  (`heldValue`): when its caller holds the values and doesn't move them, the
  control goes back to what the form has.
-->
<script lang="ts">
  import {
    FieldError,
    Input,
    PasswordInput,
    PinInput,
    Select,
    TextArea,
  } from "@ui-organized/svelte";
  import { authCodeLength } from "@ui-organized/blocks-core";
  import { heldValue } from "./held.svelte.js";
  import type { BlockFieldProps } from "./types.js";

  let { field, value, error, disabled, onValueChange, onValueComplete }: BlockFieldProps = $props();

  const held = heldValue<string>(
    () => value,
    (next) => onValueChange(next ?? ""),
  );
</script>

{#if field.type === "select"}
  <Select
    label={field.label}
    helperText={field.description}
    {error}
    required={field.required}
    name={field.name}
    placeholder={field.placeholder}
    {disabled}
    options={field.options ?? []}
    bind:value={held.get, held.set}
  />
{:else if field.type === "password"}
  <PasswordInput
    label={field.label}
    helperText={field.description}
    {error}
    required={field.required}
    name={field.name}
    placeholder={field.placeholder}
    {disabled}
    autocomplete={field.autoComplete as never}
    bind:value={held.get, (next) => held.set(String(next ?? ""))}
  />
{:else if field.type === "code"}
  <!-- The boxes take digits, and are marked as a one-time code for autofill
       when the field's token says so: PinInput has no `autocomplete` of its
       own. Nor does it tie its error to its boxes, so the block draws the
       message itself, as an alert: it is said when it arrives, which is when
       focus lands on the first box. -->
  <PinInput
    label={field.label}
    helperText={field.description}
    error={error != null && error !== ""}
    required={field.required}
    name={field.name}
    placeholder={field.placeholder}
    {disabled}
    length={authCodeLength(field)}
    otp={field.autoComplete === "one-time-code"}
    {onValueComplete}
    bind:value={held.get, held.set}
  />
  <FieldError role="alert" message={error} />
{:else if field.type === "textarea"}
  <TextArea
    label={field.label}
    helperText={field.description}
    {error}
    required={field.required}
    name={field.name}
    placeholder={field.placeholder}
    {disabled}
    resize="vertical"
    autocomplete={field.autoComplete as never}
    bind:value={held.get, (next) => held.set(String(next ?? ""))}
  />
{:else}
  <Input
    label={field.label}
    helperText={field.description}
    {error}
    required={field.required}
    name={field.name}
    placeholder={field.placeholder}
    {disabled}
    type={field.type ?? "text"}
    autocomplete={field.autoComplete as never}
    bind:value={held.get, (next) => held.set(String(next ?? ""))}
  />
{/if}
