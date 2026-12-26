<!--
  The text box with one value. Split out because the machine is only reachable
  below `Combobox.Root`: leaving the box puts its text back to the chosen
  option's label (see `comboboxTextOnLeave` in core). React's SingleInput.
-->
<script lang="ts">
  import { Combobox as ArkCombobox, Field, useComboboxContext } from "@ark-ui/svelte";
  import { comboboxTextOnLeave } from "@ui-organized/core";
  import type { ComboboxOption } from "./Combobox.types.js";

  let { options, placeholder }: { options: ComboboxOption[]; placeholder?: string } = $props();
  const combobox = useComboboxContext();

  // With the list closed only: open, zag puts the text back itself. Closed is
  // the state it skips, so text left after Escape was sent as if it were an
  // option (#325).
  function onblur() {
    const api = combobox();
    if (api.open) return;
    const text = comboboxTextOnLeave({
      text: api.inputValue,
      values: api.value,
      options,
      chosenLabel: api.valueAsString,
    });
    if (text !== null) api.setInputValue(text);
  }
</script>

<!-- See Combobox.svelte on why aria-describedby is passed in by hand. -->
<Field.Context>
  {#snippet render(field)}
    <ArkCombobox.Input
      class="field__control combobox-field__input"
      {placeholder}
      aria-describedby={field()?.ariaDescribedby}
      {onblur}
    />
  {/snippet}
</Field.Context>
