<!--
  A board of columns, each a list of cards that can be moved between and
  within columns: from a "Move" menu on each card (the keyboard and
  screen-reader way, and the only one on touch), or by dragging a card with a
  mouse.

  The board is controlled and holds no cards. Both ways report one
  `onCardMove`, and nothing moves until the caller passes the new `columns`.
  Once it does, a polite live region says where the card went, and focus is on
  the moved card's Move button. React's KanbanBoard renders the same markup.
-->
<script lang="ts">
  import { AvatarGroup, Button, Card, Tag } from "@ui-organized/svelte";
  import {
    KANBAN_BOARD_LABELS,
    blockHeadingLevelBelow,
    blockKanbanBoardStyles,
    blockLabel,
    cx,
    formatKanbanMoved,
    kanbanColumnCount,
    kanbanDropBefore,
    kanbanDropIndex,
    kanbanMove,
    kanbanMoveTargets,
  } from "@ui-organized/blocks-core";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import KanbanMoveMenu from "./KanbanMoveMenu.svelte";
  import type {
    KanbanBoardCard,
    KanbanBoardColumn,
    KanbanBoardMove,
    KanbanBoardProps,
  } from "../../types.js";

  /** Where a dragged card would land: before the card at `before` in `columnId`. */
  interface Drop {
    columnId: string;
    before: number;
  }

  let {
    title,
    headingLevel = 2,
    description,
    actions,
    columns,
    onCardMove,
    onCardActivate,
    cardContent,
    columnActions,
    columnFooter,
    emptyColumn,
    moveLabel = KANBAN_BOARD_LABELS.move,
    moveToLabel = KANBAN_BOARD_LABELS.moveTo,
    moveUpLabel = KANBAN_BOARD_LABELS.moveUp,
    moveDownLabel = KANBAN_BOARD_LABELS.moveDown,
    cardCountLabel = KANBAN_BOARD_LABELS.cardCount,
    limitLabel = KANBAN_BOARD_LABELS.limit,
    movedLabel = KANBAN_BOARD_LABELS.moved,
    dragLabel,
    draggable = true,
    readOnly = false,
    link,
    as = "section",
    class: className,
    ...rest
  }: KanbanBoardProps = $props();

  const id = $props.id();
  const titleId = `${id}title`;
  const dragId = `${id}drag`;
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  const canDrag = $derived(draggable && !readOnly);
  const columnLevel = $derived(blockHeadingLevelBelow(headingLevel));
  const cardLevel = $derived(blockHeadingLevelBelow(columnLevel));
  const labels = $derived({ moveToLabel, moveUpLabel, moveDownLabel });

  // A move waits for the caller's columns: then it is announced, and focus
  // goes to the card's Move button, wherever the card now is.
  let board: HTMLUListElement | undefined = $state();
  let pending: { cardId: string; toColumnId: string } | null = null;
  let announcement = $state("");
  $effect(() => {
    const now = columns;
    const words = movedLabel;
    const move = pending;
    if (move == null) return;
    pending = null;
    const landed = now
      .find((column) => column.id === move.toColumnId)
      ?.cards.some((card) => card.id === move.cardId);
    if (!landed) return;
    announcement = formatKanbanMoved(words, now, move.cardId) ?? "";
    const button = [...(board?.querySelectorAll<HTMLElement>("[data-kanban-move]") ?? [])].find(
      (el) => el.dataset.kanbanMove === move.cardId,
    );
    button?.focus();
  });

  function report(move: KanbanBoardMove) {
    pending = { cardId: move.cardId, toColumnId: move.toColumnId };
    onCardMove?.(move);
  }

  function moveTo(cardId: string, toColumnId: string, toIndex: number) {
    const result = kanbanMove(columns, cardId, toColumnId, toIndex);
    if (result != null) report(result.move);
  }

  // ── Dragging ──
  let dragging = $state<string | null>(null);
  let drop = $state<Drop | null>(null);
  function endDrag() {
    dragging = null;
    drop = null;
  }
  // The drop a pointer over `column` makes, or null when it would leave the card where it is.
  function dropAt(event: DragEvent, column: KanbanBoardColumn): Drop | null {
    if (dragging == null) return null;
    const items = (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>(
      "[data-kanban-card]",
    );
    const middles = [...items].map((item) => {
      const box = item.getBoundingClientRect();
      return box.top + box.height / 2;
    });
    const before = kanbanDropBefore(middles, event.clientY);
    const toIndex = kanbanDropIndex(columns, dragging, column.id, before);
    return kanbanMove(columns, dragging, column.id, toIndex)
      ? { columnId: column.id, before }
      : null;
  }
  function dragOver(event: DragEvent, column: KanbanBoardColumn) {
    if (dragging == null) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    const next = dropAt(event, column);
    if (next?.columnId !== drop?.columnId || next?.before !== drop?.before) drop = next;
  }
  function dragLeave(event: DragEvent, column: KanbanBoardColumn) {
    if ((event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) return;
    if (drop?.columnId === column.id) drop = null;
  }
  function dropOn(event: DragEvent, column: KanbanBoardColumn) {
    if (dragging == null) return;
    event.preventDefault();
    const at = dropAt(event, column);
    const cardId = dragging;
    endDrag();
    if (at != null) {
      moveTo(cardId, column.id, kanbanDropIndex(columns, cardId, column.id, at.before));
    }
  }
  function dragStart(event: DragEvent, card: KanbanBoardCard) {
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", card.id);
    }
    dragging = card.id;
  }
</script>

<!-- One card: its title (a link, a button or text), its Move menu, and what else it carries. -->
{#snippet kanbanCard(card: KanbanBoardCard, column: KanbanBoardColumn)}
  {@const activate = onCardActivate ? () => onCardActivate(card.id) : undefined}
  {@const targets = readOnly ? [] : kanbanMoveTargets(columns, card.id)}
  {@const tags = card.tags ?? []}
  {@const assignees = card.assignees ?? []}
  <Card padding="sm" class="block-kanban-board__card">
    <div class="block-kanban-board__card-header">
      <svelte:element
        this={`h${cardLevel}`}
        class="block-kanban-board__card-title text-emphasis-body-medium"
      >
        {#if card.href != null}
          <BlockLinkButton
            link={{ label: card.title, href: card.href, onClick: activate }}
            render={link}
            class="block-kanban-board__card-link"
          />
        {:else if activate != null}
          <Button intent="link-neutral" class="block-kanban-board__card-link" onclick={activate}>
            {card.title}
          </Button>
        {:else}
          {card.title}
        {/if}
      </svelte:element>
      {#if targets.length > 0}
        <KanbanMoveMenu
          cardId={card.id}
          label={blockLabel(moveLabel, { title: card.title })}
          describedBy={canDrag && dragLabel != null ? dragId : undefined}
          {targets}
          {labels}
          onMove={(target) => moveTo(card.id, target.columnId, target.toIndex)}
        />
      {/if}
    </div>
    {#if card.description != null}
      <p class="block-kanban-board__card-description text-default-body-small">
        {card.description}
      </p>
    {/if}
    {#if tags.length > 0}
      <ul class="block-kanban-board__tags">
        {#each tags as tag, index (tag.id ?? `${tag.label}${index}`)}
          <li>
            <Tag size="sm" appearance="subtle" variant={tag.tone ?? "neutral"}>{tag.label}</Tag>
          </li>
        {/each}
      </ul>
    {/if}
    {#if cardContent}
      <div class="block-kanban-board__card-content">{@render cardContent(card, column)}</div>
    {/if}
    {#if card.meta != null || assignees.length > 0}
      <div class="block-kanban-board__card-footer">
        {#if card.meta != null}
          <p class="block-kanban-board__meta text-default-body-small">{card.meta}</p>
        {/if}
        {#if assignees.length > 0}
          <AvatarGroup
            size="xs"
            max={3}
            items={assignees.map((person) => ({ name: person.name, src: person.avatar }))}
          />
        {/if}
      </div>
    {/if}
  </Card>
{/snippet}

<svelte:element
  this={as}
  aria-labelledby={named ? undefined : titleId}
  {...rest}
  class={cx(blockKanbanBoardStyles({ readOnly }), className)}
>
  <div class="block-kanban-board__header">
    <div class="block-kanban-board__heading">
      <svelte:element
        this={`h${headingLevel}`}
        id={titleId}
        class="block-kanban-board__title text-strong-heading-small"
      >
        {title}
      </svelte:element>
      {#if description != null}
        <p class="block-kanban-board__description text-default-body-medium">{description}</p>
      {/if}
    </div>
    {#if actions}
      <div class="block-kanban-board__actions">{@render actions()}</div>
    {/if}
  </div>
  <ul bind:this={board} class="block-kanban-board__columns">
    {#each columns as column, columnIndex (column.id)}
      {@const count = kanbanColumnCount(column, { cardCountLabel, limitLabel })}
      {@const target = drop?.columnId === column.id ? drop : null}
      <li class="block-kanban-board__lane" data-column-id={column.id}>
        <section
          class="block-kanban-board__column"
          aria-labelledby={`${id}c${columnIndex} ${id}n${columnIndex}`}
          data-over-limit={count.overLimit ? "" : undefined}
          data-drop-target={target ? "" : undefined}
          ondragover={canDrag ? (event) => dragOver(event, column) : undefined}
          ondragleave={canDrag ? (event) => dragLeave(event, column) : undefined}
          ondrop={canDrag ? (event) => dropOn(event, column) : undefined}
        >
          <div class="block-kanban-board__column-header">
            <svelte:element
              this={`h${columnLevel}`}
              id={`${id}c${columnIndex}`}
              class="block-kanban-board__column-title text-strong-body-medium"
            >
              {column.title}
            </svelte:element>
            <Tag
              size="sm"
              shape="pill"
              appearance="subtle"
              variant={count.overLimit ? "caution" : "neutral"}
              aria-hidden="true"
              class="block-kanban-board__count"
            >
              {count.text}
            </Tag>
            <span id={`${id}n${columnIndex}`} class="block-kanban-board__hidden">
              {count.label}
            </span>
            {#if columnActions}
              <div class="block-kanban-board__column-actions">{@render columnActions(column)}</div>
            {/if}
          </div>
          <div
            class="block-kanban-board__body"
            data-drop-end={target != null &&
            column.cards.length > 0 &&
            target.before >= column.cards.length
              ? ""
              : undefined}
          >
            {#if column.cards.length > 0}
              <ol class="block-kanban-board__cards">
                {#each column.cards as card, index (card.id)}
                  <!-- The pointer path: a card is dragged by mouse. The Move
                       menu inside it is the keyboard's, so the item needs no
                       role of its own. -->
                  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
                  <li
                    class="block-kanban-board__item"
                    data-kanban-card={card.id}
                    draggable={canDrag ? "true" : undefined}
                    data-dragging={dragging === card.id ? "" : undefined}
                    data-drop-before={target?.before === index ? "" : undefined}
                    ondragstart={canDrag ? (event) => dragStart(event, card) : undefined}
                    ondragend={canDrag ? endDrag : undefined}
                  >
                    {@render kanbanCard(card, column)}
                  </li>
                {/each}
              </ol>
            {:else}
              <div class="block-kanban-board__empty text-default-body-small">
                {@render emptyColumn?.()}
              </div>
            {/if}
          </div>
          {#if columnFooter}
            <div class="block-kanban-board__column-footer">{@render columnFooter(column)}</div>
          {/if}
        </section>
      </li>
    {/each}
  </ul>
  {#if canDrag && dragLabel != null}
    <p id={dragId} class="block-kanban-board__hidden">{dragLabel}</p>
  {/if}
  <p class="block-kanban-board__status" role="status">{announcement}</p>
</svelte:element>
