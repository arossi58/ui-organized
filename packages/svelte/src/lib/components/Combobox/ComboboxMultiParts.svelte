<!--
  The multiple-mode text box and hidden values. Backspace in an empty box
  removes the last value; each value is submitted as its own hidden input,
  because the text box holds the query. React's MultiInput and HiddenValues.

  The browser never validates a hidden input, so with nothing chosen a
  `required` one marks the box itself required, and the query is emptied when
  focus leaves the box: an empty box is then exactly "nothing chosen". The
  hidden inputs are disabled with the field, so a disabled one sends nothing
  (#323).
-->
<script lang="ts">
  import { Combobox as ArkCombobox, Field, useComboboxContext } from "@ark-ui/svelte";
  import { comboboxTextOnLeave } from "@ui-organized/core";
  import type { ComboboxOption } from "./Combobox.types.js";

  let {
    placeholder,
    part,
    name,
    options = [],
    required,
    disabled,
  }: {
    placeholder?: string;
    part: "input" | "values";
    name?: string;
    options?: ComboboxOption[];
    required?: boolean;
    disabled?: boolean;
  } = $props();
  const combobox = useComboboxContext();

  // As ComboboxSingleInput's: with the list closed, leaving empties the query.
  function onblur() {
    const api = combobox();
    if (api.open) return;
    const text = comboboxTextOnLeave({ text: api.inputValue, values: api.value, options, multiple: true });
    if (text !== null) api.setInputValue(text);
  }
</script>

{#if part === "input"}
  <!-- See Combobox.svelte on why aria-describedby is passed in by hand. -->
  <Field.Context>
    {#snippet render(field)}
      <ArkCombobox.Input
        class="field__control combobox-field__input"
        placeholder={combobox().value.length ? undefined : placeholder}
        required={(required && combobox().value.length === 0) || undefined}
        aria-required={required || undefined}
        aria-describedby={field()?.ariaDescribedby}
        {onblur}
        onkeydown={(event) => {
          if (event.key !== "Backspace" || combobox().inputValue !== "") return;
          const values = combobox().value;
          const last = values[values.length - 1];
          if (last != null) combobox().clearValue(last);
        }}
      />
    {/snippet}
  </Field.Context>
{:else if name}
  {#each combobox().value as v (v)}
    <input type="hidden" {name} value={v} disabled={disabled || undefined} />
  {/each}
{/if}
