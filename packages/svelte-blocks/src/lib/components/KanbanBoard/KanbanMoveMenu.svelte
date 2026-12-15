<!--
  A KanbanBoard card's Move menu: up, down, then the other columns. Its items
  are rendered only while it is open, so a board of many cards carries one
  button per card and no hidden menus. React's `MoveMenu` (in
  KanbanBoard.tsx) renders the same markup.
-->
<script lang="ts">
  import {
    Button,
    Menu,
    MenuContent,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    internalGlyph as glyph,
  } from "@ui-organized/svelte";
  import { kanbanMoveTargetLabel, type BlockKanbanMoveTarget } from "@ui-organized/blocks-core";

  let {
    cardId,
    label,
    describedBy,
    targets,
    labels,
    onMove,
  }: {
    cardId: string;
    label: string;
    describedBy: string | undefined;
    targets: BlockKanbanMoveTarget[];
    labels: { moveToLabel: string; moveUpLabel: string; moveDownLabel: string };
    onMove: (target: BlockKanbanMoveTarget) => void;
  } = $props();

  let open = $state(false);
  const within = $derived(targets.filter((target) => target.kind !== "column"));
  const across = $derived(targets.filter((target) => target.kind === "column"));
</script>

{#snippet item(target: BlockKanbanMoveTarget)}
  <MenuItem
    value={target.kind === "column" ? `column:${target.columnId}` : target.kind}
    onSelect={() => onMove(target)}
  >
    {kanbanMoveTargetLabel(target, labels)}
  </MenuItem>
{/snippet}

<Menu bind:open>
  <MenuTrigger>
    {#snippet asChild(props)}
      <Button
        {...props()}
        intent="ghost"
        size="sm"
        icon={glyph("grip")}
        aria-label={label}
        aria-describedby={describedBy}
        class="block-kanban-board__move"
        data-kanban-move={cardId}
      />
    {/snippet}
  </MenuTrigger>
  {#if open}
    <MenuContent align="end">
      {#each within as target (`${target.kind}:${target.columnId}`)}
        {@render item(target)}
      {/each}
      {#if within.length > 0 && across.length > 0}
        <MenuSeparator />
      {/if}
      {#each across as target (`${target.kind}:${target.columnId}`)}
        {@render item(target)}
      {/each}
    </MenuContent>
  {/if}
</Menu>
