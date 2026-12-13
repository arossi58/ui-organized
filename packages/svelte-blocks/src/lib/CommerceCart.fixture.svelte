<!--
  Test fixture: a Cart drawer opened by the caller's own trigger, the library
  Button, which takes the Sheet's props.
-->
<script lang="ts">
  import { Button, type SheetPropsFn } from "@ui-organized/svelte";
  import Cart from "./components/Cart/Cart.svelte";
  import type { CartProps } from "./types.js";

  let props: Omit<CartProps, "trigger"> = $props();
</script>

{#snippet opener(attrs: SheetPropsFn)}<Button data-open="" {...attrs()}>Open cart</Button>{/snippet}

<Cart {...props as CartProps} trigger={opener} />
