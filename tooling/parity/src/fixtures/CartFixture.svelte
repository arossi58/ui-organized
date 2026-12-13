<script lang="ts">
  import { Button } from "@ui-organized/svelte";
  import { Cart } from "@ui-organized/svelte-blocks";
  import type { CartLine } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  // The remove button's glyph resolves through the stub icon set.
  import "./svelteIcons.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots`, `trigger` and `held` are the fixture's to read, never the
  // block's: see blockMarketing.ts and blockCart.ts.
  let {
    slots,
    trigger,
    held,
    lines,
    statusLabel,
    ...props
  }: {
    slots?: ParitySlots;
    trigger?: string;
    held?: true;
    lines: CartLine[];
    statusLabel?: string;
  } & Record<string, any> = $props();

  // A `held` case is a caller that keeps the cart: it makes each change it is
  // told of, and says what it did.
  // svelte-ignore state_referenced_locally
  let state = $state.raw({ lines, statusLabel });
  const shown = $derived(held ? state : { lines, statusLabel });

  const onLineQuantityChange = (id: string, quantity: number) => {
    state = {
      lines: state.lines.map((line) => (line.id === id ? { ...line, quantity } : line)),
      statusLabel: `${id}: ${quantity}`,
    };
  };
  const onLineRemove = (id: string) => {
    state = {
      lines: state.lines.filter((line) => line.id !== id),
      statusLabel: `${id} removed`,
    };
  };
</script>

<!-- The drawer's trigger: the library's own Button, handed the Sheet's props. -->
{#snippet opener(attrs: () => Record<string, unknown>)}
  <Button intent="secondary" {...attrs()}>{trigger}</Button>
{/snippet}

<!--
  A case that gives `open` is a caller that holds it and doesn't move it. In
  Svelte the prop is bindable, so holding it is a binding whose setter ignores
  what is written: React's controlled prop with no handler.
-->
{#if "open" in props}
  <Cart
    {...props as any}
    {...slotProps(slots)}
    lines={shown.lines}
    statusLabel={shown.statusLabel}
    trigger={trigger != null ? opener : undefined}
    onLineQuantityChange={held ? onLineQuantityChange : undefined}
    onLineRemove={held ? onLineRemove : undefined}
    bind:open={() => props.open, () => {}}
  />
{:else}
  <Cart
    {...props as any}
    {...slotProps(slots)}
    lines={shown.lines}
    statusLabel={shown.statusLabel}
    trigger={trigger != null ? opener : undefined}
    onLineQuantityChange={held ? onLineQuantityChange : undefined}
    onLineRemove={held ? onLineRemove : undefined}
  />
{/if}
