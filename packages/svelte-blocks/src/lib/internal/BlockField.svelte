<!--
  One field of a form built from data, as the library's own control: a Select,
  a TextArea, or an Input of the field's type. Contact and Checkout share it,
  so a field is drawn the same way in both. React's `blockField()` renders the
  same markup.

  The control's value is bound to the form's own, through a getter and a
  setter: a library field that is only handed its value keeps what was typed
  into it, so a reset would never reach it. The form still decides the value
  (`heldValue`): when its caller holds the values and doesn't move them, the
  control goes back to what the form has.
-->
<script lang="ts">
  import { Input, Select, TextArea } from "@ui-organized/svelte";
  import { heldValue } from "./held.svelte.js";
  import type { BlockFieldProps } from "./types.js";

  let { field, value, error, disabled, onValueChange }: BlockFieldProps = $props();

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
