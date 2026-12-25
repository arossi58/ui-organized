<!--
  Puts the starting value and its text back when the form is reset. Renders
  nothing.

  zag's combobox does not track form resets (1.49.2). Through the machine
  rather than `kept`, because the text matters as much as the value: the box
  shows the last label typed or picked until something writes it, and the
  query narrowing the list goes with it. The text is set by hand, since zag
  would read it from the collection, which that query has narrowed and may no
  longer hold the starting option. Split out because the machine is only
  reachable below `Combobox.Root`, as for `SelectedLabelSync`; React's is the
  `MachineReset` in Combobox.tsx.
-->
<script lang="ts">
  import { useComboboxContext } from "@ark-ui/svelte";
  import { formReset } from "../../internal/formReset.svelte.js";

  let {
    root,
    values,
    text,
  }: { root: () => HTMLElement | null; values: string[]; text: string } = $props();

  const combobox = useComboboxContext();

  formReset(() => root(), () => {
    const api = combobox();
    const same = api.value.length === values.length && api.value.every((v, i) => v === values[i]);
    if (same && api.inputValue === text) return;
    api.setValue(values);
    api.setInputValue(text);
  });
</script>
