<!--
  A cart line's quantity. The field holds what is being typed, which may be
  empty or out of range for a moment, and reports only a quantity the line may
  take. It returns to the line's own quantity when that changes, and when
  focus leaves it holding something that isn't one. React's Cart draws the
  same, from a component of its own.
-->
<script lang="ts">
  import { NumberField } from "@ui-organized/svelte";
  import { cartLineMax, cartQuantity } from "@ui-organized/blocks-core";
  import type { CartLine } from "../../types.js";

  let {
    line,
    label,
    onQuantityChange,
  }: {
    line: CartLine;
    label: string;
    onQuantityChange: ((id: string, quantity: number) => void) | undefined;
  } = $props();

  const max = $derived(cartLineMax(line));
  // What was typed, and the quantity the line had then: once the line's
  // quantity is another, the draft is the line's again.
  let typed = $state.raw<{ value: number | null; over: number } | null>(null);
  const draft = $derived(
    typed != null && typed.over === line.quantity ? typed.value : line.quantity,
  );

  function change(value: number | null | undefined) {
    const next = value ?? null;
    typed = { value: next, over: line.quantity };
    const quantity = cartQuantity(next, max);
    if (quantity != null && quantity !== line.quantity) onQuantityChange?.(line.id, quantity);
  }
</script>

<!-- Not a control: it hears the field inside it lose focus. -->
<div
  class="block-cart__quantity"
  onfocusout={() => {
    if (cartQuantity(draft, max) == null) typed = null;
  }}
>
  <NumberField {label} size="sm" min={1} {max} bind:value={() => draft, change} />
</div>
