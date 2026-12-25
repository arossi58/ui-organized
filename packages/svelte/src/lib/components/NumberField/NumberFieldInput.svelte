<!--
  The NumberField's text box: Ark's `NumberInput.Input`, with `value` pinned to
  what the box already shows once it is on the page.

  zag hands the formatted value over as `defaultValue`, a starting value in
  React, but zag-svelte renames it `value`, which Svelte writes whenever it
  changes. It changes on every key, so with a currency format "2" became
  "$2.00" while it was being typed and the next digits landed after the
  decimals (#306). zag writes the box itself whenever the value changes
  (`syncInputElement`), so all this has to do is stop Svelte writing it again:
  before mounting it passes the formatted value, and after, whatever the element
  already holds, which leaves Svelte nothing to change. Split out because the
  machine is only reachable below `NumberInput.Root`.
-->
<script lang="ts">
  import { NumberInput, useNumberInputContext } from "@ark-ui/svelte";

  let { class: className, placeholder }: { class?: string; placeholder?: string } = $props();
  const numberInput = useNumberInputContext();
  let el = $state<HTMLElement | null>(null);

  const shown = $derived.by(() => {
    const formatted = (numberInput().getInputProps() as { value?: string }).value;
    // By tag, not `instanceof`: the server has no HTMLInputElement.
    return el?.tagName === "INPUT" ? (el as HTMLInputElement).value : formatted;
  });
</script>

<NumberInput.Input bind:ref={el} class={className} {placeholder} value={shown} />
