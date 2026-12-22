<!--
  A board of columns, each a list of cards that can be moved between and
  within columns: from a "Move" menu on each card (the keyboard and
  screen-reader way, and the only one on touch), or by dragging a card with a
  mouse. Slots: `actions`, `empty-column` (drawn in every column with no
  cards), and the scoped `card-content` (`{ card, column }`, under each card's
  tags), `column-actions` and `column-footer` (`{ column }`).

  The board is controlled and holds no cards. Both ways emit one `cardMove`,
  and nothing moves until the caller passes the new `columns` (apply it with
  blocks-core's `kanbanMove`). Once it does, a polite live region says where
  the card went, and focus is on the moved card's Move button. A
  `cardActivate` listener makes an href-less card title a button. React's
  KanbanBoard renders the same markup.
-->
<script setup lang="ts">
import { computed, ref, useAttrs, useId, watch } from "vue";
import { Tag } from "@ui-organized/vue";
import {
  KANBAN_BOARD_LABELS,
  blockHeadingLevelBelow,
  blockKanbanBoardStyles,
  blockLabel,
  formatKanbanMoved,
  kanbanColumnCount,
  kanbanDropBefore,
  kanbanDropIndex,
  kanbanMove,
  kanbanMoveTargets,
  type BlockKanbanMove,
  type BlockKanbanMoveTarget,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { BlockHost } from "../../internal/BlockHost.js";
import KanbanBoardCard from "./KanbanBoardCard.vue";
import type {
  KanbanBoardCard as CardData,
  KanbanBoardColumn,
  KanbanBoardProps,
} from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

/** Where a dragged card would land: before the card at `before` in `columnId`. */
interface Drop {
  columnId: string;
  before: number;
}

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<KanbanBoardProps>(), {
  headingLevel: 2,
  moveLabel: KANBAN_BOARD_LABELS.move,
  moveToLabel: KANBAN_BOARD_LABELS.moveTo,
  moveUpLabel: KANBAN_BOARD_LABELS.moveUp,
  moveDownLabel: KANBAN_BOARD_LABELS.moveDown,
  cardCountLabel: KANBAN_BOARD_LABELS.cardCount,
  limitLabel: KANBAN_BOARD_LABELS.limit,
  movedLabel: KANBAN_BOARD_LABELS.moved,
  draggable: true,
  readOnly: false,
  as: "section",
});
const emit = defineEmits<{ cardMove: [move: BlockKanbanMove] }>();
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    "empty-column"?: () => unknown;
    "card-content"?: (scope: { card: CardData; column: KanbanBoardColumn }) => unknown;
    "column-actions"?: (scope: { column: KanbanBoardColumn }) => unknown;
    "column-footer"?: (scope: { column: KanbanBoardColumn }) => unknown;
  }>
>();
useBlockSlots(["actions", "empty-column", "card-content", "column-actions", "column-footer"]);
const attrs = useAttrs();
const id = useId();
const titleId = `${id}title`;
const dragId = `${id}drag`;

const canDrag = computed(() => props.draggable && !props.readOnly);
const columnLevel = computed(() => blockHeadingLevelBelow(props.headingLevel));
const cardLevel = computed(() => blockHeadingLevelBelow(columnLevel.value));
const labels = computed(() => ({
  moveToLabel: props.moveToLabel,
  moveUpLabel: props.moveUpLabel,
  moveDownLabel: props.moveDownLabel,
}));

// A move waits for the caller's columns: then it is announced, and focus goes
// to the card's Move button, wherever the card now is.
const board = ref<HTMLUListElement | null>(null);
let pending: { cardId: string; toColumnId: string } | null = null;
const announcement = ref("");
watch(
  [() => props.columns, () => props.movedLabel],
  ([columns, movedLabel]) => {
    const move = pending;
    if (move == null) return;
    pending = null;
    const landed = columns
      .find((column) => column.id === move.toColumnId)
      ?.cards.some((card) => card.id === move.cardId);
    if (!landed) return;
    announcement.value = formatKanbanMoved(movedLabel, columns, move.cardId) ?? "";
    const button = [
      ...(board.value?.querySelectorAll<HTMLElement>("[data-kanban-move]") ?? []),
    ].find((el) => el.dataset.kanbanMove === move.cardId);
    button?.focus();
  },
  { flush: "post" },
);

function report(move: BlockKanbanMove) {
  pending = { cardId: move.cardId, toColumnId: move.toColumnId };
  emit("cardMove", move);
}
function moveTo(cardId: string, toColumnId: string, toIndex: number) {
  const result = kanbanMove(props.columns, cardId, toColumnId, toIndex);
  if (result != null) report(result.move);
}
function onMove(cardId: string, target: BlockKanbanMoveTarget) {
  moveTo(cardId, target.columnId, target.toIndex);
}

// ── Dragging ──
const dragging = ref<string | null>(null);
const drop = ref<Drop | null>(null);
function endDrag() {
  dragging.value = null;
  drop.value = null;
}
// The drop a pointer over `column` makes, or null when it would leave the card where it is.
function dropAt(event: DragEvent, column: KanbanBoardColumn): Drop | null {
  const card = dragging.value;
  if (card == null) return null;
  const items = (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>(
    "[data-kanban-card]",
  );
  const middles = [...items].map((item) => {
    const box = item.getBoundingClientRect();
    return box.top + box.height / 2;
  });
  const before = kanbanDropBefore(middles, event.clientY);
  const toIndex = kanbanDropIndex(props.columns, card, column.id, before);
  return kanbanMove(props.columns, card, column.id, toIndex)
    ? { columnId: column.id, before }
    : null;
}
function dragOver(event: DragEvent, column: KanbanBoardColumn) {
  if (!canDrag.value || dragging.value == null) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  const next = dropAt(event, column);
  if (next?.columnId !== drop.value?.columnId || next?.before !== drop.value?.before) {
    drop.value = next;
  }
}
function dragLeave(event: DragEvent, column: KanbanBoardColumn) {
  if (!canDrag.value) return;
  if ((event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) return;
  if (drop.value?.columnId === column.id) drop.value = null;
}
function dropOn(event: DragEvent, column: KanbanBoardColumn) {
  if (!canDrag.value || dragging.value == null) return;
  event.preventDefault();
  const at = dropAt(event, column);
  const cardId = dragging.value;
  endDrag();
  if (at != null) {
    moveTo(cardId, column.id, kanbanDropIndex(props.columns, cardId, column.id, at.before));
  }
}
function dragStart(event: DragEvent, cardId: string) {
  if (!canDrag.value) return;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", cardId);
  }
  dragging.value = cardId;
}
function dragEnd() {
  if (canDrag.value) endDrag();
}

const targetOf = (column: KanbanBoardColumn) =>
  drop.value?.columnId === column.id ? drop.value : null;
const countOf = (column: KanbanBoardColumn) =>
  kanbanColumnCount(column, { cardCountLabel: props.cardCountLabel, limitLabel: props.limitLabel });

const host = computed(() =>
  hostAttrs(
    attrs,
    blockKanbanBoardStyles({ readOnly: props.readOnly }),
    namedByCaller(attrs) ? {} : { "aria-labelledby": titleId },
  ),
);
</script>

<template>
  <BlockHost :tag="as" v-bind="host">
    <div class="block-kanban-board__header">
      <div class="block-kanban-board__heading">
        <BlockHost
          :id="titleId"
          :tag="`h${headingLevel}`"
          class="block-kanban-board__title text-strong-heading-small"
          >{{ title }}</BlockHost
        >
        <p
          v-if="description != null"
          class="block-kanban-board__description text-default-body-medium"
        >
          {{ description }}
        </p>
      </div>
      <div v-if="slots.actions" class="block-kanban-board__actions"><slot name="actions" /></div>
    </div>
    <ul ref="board" class="block-kanban-board__columns">
      <li
        v-for="(column, columnIndex) in columns"
        :key="column.id"
        class="block-kanban-board__lane"
        :data-column-id="column.id"
      >
        <section
          class="block-kanban-board__column"
          :aria-labelledby="`${id}c${columnIndex} ${id}n${columnIndex}`"
          :data-over-limit="countOf(column).overLimit ? '' : undefined"
          :data-drop-target="targetOf(column) ? '' : undefined"
          @dragover="dragOver($event, column)"
          @dragleave="dragLeave($event, column)"
          @drop="dropOn($event, column)"
        >
          <div class="block-kanban-board__column-header">
            <BlockHost
              :id="`${id}c${columnIndex}`"
              :tag="`h${columnLevel}`"
              class="block-kanban-board__column-title text-strong-body-medium"
              >{{ column.title }}</BlockHost
            >
            <Tag
              size="sm"
              shape="pill"
              appearance="subtle"
              :variant="countOf(column).overLimit ? 'caution' : 'neutral'"
              aria-hidden="true"
              class="block-kanban-board__count"
              >{{ countOf(column).text }}</Tag
            >
            <span :id="`${id}n${columnIndex}`" class="block-kanban-board__hidden">{{
              countOf(column).label
            }}</span>
            <div v-if="slots['column-actions']" class="block-kanban-board__column-actions">
              <slot name="column-actions" :column="column" />
            </div>
          </div>
          <div
            class="block-kanban-board__body"
            :data-drop-end="
              targetOf(column) != null &&
              column.cards.length > 0 &&
              targetOf(column)!.before >= column.cards.length
                ? ''
                : undefined
            "
          >
            <ol v-if="column.cards.length > 0" class="block-kanban-board__cards">
              <!-- The pointer path: a card is dragged by mouse. The Move menu
                   inside it is the keyboard's, so the item needs no role. -->
              <li
                v-for="(card, index) in column.cards"
                :key="card.id"
                class="block-kanban-board__item"
                :data-kanban-card="card.id"
                :draggable="canDrag || undefined"
                :data-dragging="dragging === card.id ? '' : undefined"
                :data-drop-before="targetOf(column)?.before === index ? '' : undefined"
                @dragstart="dragStart($event, card.id)"
                @dragend="dragEnd"
              >
                <KanbanBoardCard
                  :card="card"
                  :level="cardLevel"
                  :targets="readOnly ? [] : kanbanMoveTargets(columns, card.id)"
                  :move-label="blockLabel(moveLabel, { title: card.title })"
                  :labels="labels"
                  :described-by="canDrag && dragLabel != null ? dragId : undefined"
                  :has-content="!!slots['card-content']"
                  :link-as="linkAs"
                  :on-card-activate="onCardActivate"
                  @move="onMove(card.id, $event)"
                >
                  <template v-if="slots['card-content']" #content
                    ><slot name="card-content" :card="card" :column="column"
                  /></template>
                </KanbanBoardCard>
              </li>
            </ol>
            <div v-else class="block-kanban-board__empty text-default-body-small">
              <slot name="empty-column" />
            </div>
          </div>
          <div v-if="slots['column-footer']" class="block-kanban-board__column-footer">
            <slot name="column-footer" :column="column" />
          </div>
        </section>
      </li>
    </ul>
    <p v-if="canDrag && dragLabel != null" :id="dragId" class="block-kanban-board__hidden">
      {{ dragLabel }}
    </p>
    <p class="block-kanban-board__status" role="status">{{ announcement }}</p>
  </BlockHost>
</template>
