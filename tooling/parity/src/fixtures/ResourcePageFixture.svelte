<script lang="ts">
  import { ResourcePage } from "@ui-organized/svelte-blocks";
  import type { BlockResourcePanel } from "@ui-organized/blocks-core";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  // The search's icons are names, resolved through the stub icon set.
  import "./svelteIcons.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots`, `opener` and `rows` are the fixture's to read, never the block's:
  // see blockMarketing.ts and blockResourcePage.ts.
  let {
    slots,
    opener,
    rows,
    ...props
  }: { slots?: ParitySlots; opener?: "edit" | "delete"; rows?: string[] } & Record<string, any> =
    $props();

  // What the block holds for itself when the case holds none of them. With
  // an `opener` or `rows` the fixture holds `panel`, starting closed, and
  // writes back whatever the block's panel change sends.
  let view = $state<string | undefined>();
  let query = $state<string | undefined>();
  // svelte-ignore state_referenced_locally
  let panel = $state<BlockResourcePanel | undefined>(opener || rows ? "none" : undefined);

  // With `rows`, the rows the page still has, and the one a delete was opened from.
  // svelte-ignore state_referenced_locally
  let shown = $state(rows ?? []);
  let pending: string | null = null;
  const deleted = () => {
    shown = shown.filter((id) => id !== pending);
  };

  // The two callbacks do nothing.
  const nothing = () => {};
</script>

<!-- The button that opens a panel: the page's own, never the block's. -->
{#snippet open()}
  <button type="button" class="parity-opener" onclick={() => (panel = opener)}>Open</button>
{/snippet}

<!-- The rows, as the table: each one's button opens the delete. -->
{#snippet table()}
  <div class="parity-rows">
    {#each shown as id (id)}
      <button
        type="button"
        class="parity-row"
        name={`delete-${id}`}
        onclick={() => {
          pending = id;
          panel = "delete";
        }}>Delete {id}</button
      >
    {/each}
  </div>
{/snippet}

<!--
  A case that gives `view`, `query` or `panel` is a caller that holds it and
  doesn't move it. In Svelte the props are bindable, so holding one is a
  binding whose setter ignores what is written: React's controlled prop with
  no handler. One the case doesn't give is bound to the fixture's own state.
-->
<ResourcePage
  {...props as any}
  {...slotProps(slots)}
  {...opener ? { actions: open } : {}}
  {...rows ? { table } : {}}
  onEditSubmit={nothing}
  onRemoveConfirm={rows ? deleted : nothing}
  bind:view={
    () => ("view" in props ? props.view : view),
    (next) => {
      if (!("view" in props)) view = next;
    }
  }
  bind:query={
    () => ("query" in props ? props.query : query),
    (next) => {
      if (!("query" in props)) query = next;
    }
  }
  bind:panel={
    () => ("panel" in props ? props.panel : panel),
    (next) => {
      if (!("panel" in props)) panel = next;
    }
  }
/>
