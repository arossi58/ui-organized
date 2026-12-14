<script lang="ts">
  import { TodoList } from "@ui-organized/svelte-blocks";
  import type { BlockTodoItemData } from "@ui-organized/blocks-core";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  // The remove buttons' trash glyph and the Checkbox's resolve through the stub icon set.
  import "./svelteIcons.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots`, `held` and `removable` are the fixture's to read, never the
  // block's: see blockTodoList.ts.
  let {
    slots,
    held,
    removable,
    items,
    statusLabel,
    ...props
  }: {
    slots?: ParitySlots;
    held?: boolean;
    removable?: boolean;
    items: BlockTodoItemData[];
    statusLabel?: string;
  } & Record<string, any> = $props();

  // The caller's tasks and status line, when the case plays the caller.
  // svelte-ignore state_referenced_locally
  let own = $state.raw(items);
  // svelte-ignore state_referenced_locally
  let ownStatus = $state(statusLabel);

  const onItemCheckedChange = (id: string, completed: boolean) => {
    own = own.map((item) => (item.id === id ? { ...item, completed } : item));
    ownStatus = `${id}: ${completed ? "done" : "not done"}`;
  };
  const onItemAdd = (label: string) => {
    own = [...own, { id: `new-${own.length}`, label }];
    ownStatus = `${label} added`;
  };
  const onItemRemove = (id: string) => {
    own = own.filter((item) => item.id !== id);
    ownStatus = `${id} removed`;
  };
  const onClearCompleted = () => {
    own = own.filter((item) => !item.completed);
    ownStatus = "Cleared";
  };
  const ignore = () => {};

  // What the block holds for itself when the case gives no `filter`.
  let filter = $state<string | undefined>();
</script>

<!--
  A case that gives `filter` is a caller that holds it and doesn't move it.
  In Svelte the prop is bindable, so holding it is a binding whose setter
  ignores what is written: React's controlled prop with no handler. One the
  case doesn't give is bound to the fixture's own state, which starts unset,
  as a caller that passes nothing.
-->

{#if held}
  <TodoList
    {...props as any}
    {...slotProps(slots)}
    items={own}
    statusLabel={ownStatus}
    {onItemCheckedChange}
    {onItemAdd}
    {onItemRemove}
    {onClearCompleted}
    bind:filter={
      () => ("filter" in props ? props.filter : filter),
      (next) => {
        if (!("filter" in props)) filter = next;
      }
    }
  />
{:else}
  <TodoList
    {...props as any}
    {...slotProps(slots)}
    {items}
    {statusLabel}
    onItemRemove={removable ? ignore : undefined}
    bind:filter={
      () => ("filter" in props ? props.filter : filter),
      (next) => {
        if (!("filter" in props)) filter = next;
      }
    }
  />
{/if}
