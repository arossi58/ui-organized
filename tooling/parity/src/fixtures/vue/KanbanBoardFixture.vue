<script setup lang="ts">
import { computed, ref } from "vue";
import { KanbanBoard, kanbanMove, type KanbanBoardMove } from "@ui-organized/vue-blocks";
import type { BlockKanbanColumnData } from "@ui-organized/blocks-core";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// The Move button's grip glyph resolves through the stub icon set.
import "./vueIcons.js";
// `slots`, `held`, `activatable` and the three records are the fixture's to
// read, never the block's: see blockKanbanBoard.ts. `held` plays the caller,
// applying each move with blocks-core's `kanbanMove`; `activatable` passes a
// card-activate listener that does nothing; each record is a per-item slot,
// given to the block only when the case has it, drawing the ids in it.
const props = defineProps<{
  slots?: ParitySlots;
  held?: boolean;
  activatable?: boolean;
  columns: BlockKanbanColumnData[];
  cardContent?: Record<string, string>;
  columnActions?: Record<string, string>;
  columnFooter?: Record<string, string>;
}>();

const own = ref(props.columns);
const shown = computed(() => (props.held ? own.value : props.columns));
function onCardMove(move: KanbanBoardMove) {
  if (!props.held) return;
  own.value =
    kanbanMove(own.value, move.cardId, move.toColumnId, move.toIndex)?.columns ?? own.value;
}
const ignore = () => {};
</script>

<template>
  <KanbanBoard
    v-bind="$attrs as any"
    :columns="shown"
    :on-card-activate="activatable ? ignore : undefined"
    @card-move="onCardMove"
  >
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.emptyColumn !== undefined" #empty-column
      ><ParitySlot name="emptyColumn" :text="slots.emptyColumn"
    /></template>
    <template v-if="cardContent !== undefined" #card-content="{ card }"
      ><ParitySlot
        v-if="cardContent[card.id] != null"
        name="card-content"
        :text="cardContent[card.id]!"
    /></template>
    <template v-if="columnActions !== undefined" #column-actions="{ column }"
      ><ParitySlot
        v-if="columnActions[column.id] != null"
        name="column-actions"
        :text="columnActions[column.id]!"
    /></template>
    <template v-if="columnFooter !== undefined" #column-footer="{ column }"
      ><ParitySlot
        v-if="columnFooter[column.id] != null"
        name="column-footer"
        :text="columnFooter[column.id]!"
    /></template>
  </KanbanBoard>
</template>
