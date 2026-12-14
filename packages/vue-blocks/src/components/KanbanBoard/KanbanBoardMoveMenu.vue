<!--
  A card's Move menu: up, down, then the other columns. Its items are rendered
  only while it is open, so a board of many cards carries one button per card
  and no hidden menus.
-->
<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import {
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  internalGlyph as glyph,
} from "@ui-organized/vue";
import { kanbanMoveTargetLabel, type BlockKanbanMoveTarget } from "@ui-organized/blocks-core";

const props = defineProps<{
  cardId: string;
  label: string;
  describedBy?: string;
  targets: BlockKanbanMoveTarget[];
  labels: { moveToLabel: string; moveUpLabel: string; moveDownLabel: string };
}>();
const emit = defineEmits<{ move: [target: BlockKanbanMoveTarget] }>();

/**
 * Two flags where React has one. The library's MenuContent hands its `align`
 * up to the Menu root as it mounts, and a root that opens in that same tick
 * places the menu before the hand-up lands, at the root's default
 * `bottom-start`. So the content mounts first, and the menu opens a tick later
 * with `bottom-end` already in hand. Closing drops both at once, so a closed
 * menu still leaves nothing in the document.
 */
const mounted = ref(false);
const open = ref(false);
function setOpen(next: boolean) {
  if (!next) {
    open.value = false;
    mounted.value = false;
    return;
  }
  mounted.value = true;
  void nextTick(() => {
    if (mounted.value) open.value = true;
  });
}
const within = computed(() => props.targets.filter((target) => target.kind !== "column"));
const across = computed(() => props.targets.filter((target) => target.kind === "column"));
const valueOf = (target: BlockKanbanMoveTarget) =>
  target.kind === "column" ? `column:${target.columnId}` : target.kind;
</script>

<template>
  <Menu :open="open" @update:open="setOpen">
    <MenuTrigger as-child>
      <Button
        intent="ghost"
        size="sm"
        :icon="glyph('grip')"
        :aria-label="label"
        :aria-describedby="describedBy"
        class="block-kanban-board__move"
        :data-kanban-move="cardId"
      />
    </MenuTrigger>
    <MenuContent v-if="mounted" align="end">
      <MenuItem
        v-for="target in within"
        :key="`${target.kind}:${target.columnId}`"
        :value="valueOf(target)"
        @select="emit('move', target)"
        >{{ kanbanMoveTargetLabel(target, labels) }}</MenuItem
      >
      <MenuSeparator v-if="within.length > 0 && across.length > 0" />
      <MenuItem
        v-for="target in across"
        :key="`${target.kind}:${target.columnId}`"
        :value="valueOf(target)"
        @select="emit('move', target)"
        >{{ kanbanMoveTargetLabel(target, labels) }}</MenuItem
      >
    </MenuContent>
  </Menu>
</template>
