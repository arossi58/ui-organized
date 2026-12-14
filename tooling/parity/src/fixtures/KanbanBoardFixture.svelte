<script lang="ts">
  import { KanbanBoard, type KanbanBoardMove } from "@ui-organized/svelte-blocks";
  import { kanbanMove, type BlockKanbanColumnData } from "@ui-organized/blocks-core";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  // The Move button's grip glyph and the avatars resolve through the stub icon set.
  import "./svelteIcons.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots`, `held`, `activatable` and the three per-item records are the
  // fixture's to read, never the block's: see blockKanbanBoard.ts.
  let {
    slots,
    held,
    activatable,
    cardContent,
    columnActions,
    columnFooter,
    columns,
    ...props
  }: {
    slots?: ParitySlots;
    held?: boolean;
    activatable?: boolean;
    cardContent?: Record<string, string>;
    columnActions?: Record<string, string>;
    columnFooter?: Record<string, string>;
    columns: BlockKanbanColumnData[];
  } & Record<string, any> = $props();

  // The caller's columns, when the case plays the caller.
  // svelte-ignore state_referenced_locally
  let own = $state.raw(columns);
  const onCardMove = (move: KanbanBoardMove) => {
    own = kanbanMove(own, move.cardId, move.toColumnId, move.toIndex)?.columns ?? own;
  };
  const onCardActivate = () => {};
</script>

<!-- The per-item slots: the record's text for the ids in it, nothing for the rest. -->
{#snippet slot(name: string, record: Record<string, string>, item: { id: string })}
  {#if record[item.id] != null}<div class="parity-slot" data-slot={name}>{record[item.id]}</div>{/if}
{/snippet}
{#snippet cardSlot(card: { id: string })}{@render slot("card-content", cardContent!, card)}{/snippet}
{#snippet actionsSlot(column: { id: string })}{@render slot("column-actions", columnActions!, column)}{/snippet}
{#snippet footerSlot(column: { id: string })}{@render slot("column-footer", columnFooter!, column)}{/snippet}

<KanbanBoard
  {...props as any}
  {...slotProps(slots)}
  columns={held ? own : columns}
  onCardMove={held ? onCardMove : undefined}
  onCardActivate={activatable ? onCardActivate : undefined}
  cardContent={cardContent ? cardSlot : undefined}
  columnActions={columnActions ? actionsSlot : undefined}
  columnFooter={columnFooter ? footerSlot : undefined}
/>
