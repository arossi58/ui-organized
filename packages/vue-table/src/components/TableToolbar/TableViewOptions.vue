<!--
  The settings button, and the drawer it opens: every column the user can show
  or hide, in on-screen order, with a grip to reorder it when the table is
  `reorderable`, and − / a typed width / + / Auto when it is `resizable`.

  The drawer opens inside the table, not over the page: over the table's body
  (the scroll viewport, or the card list), flush with its right edge, so opening
  it changes nothing underneath (settings.css). It is non-modal — the grid stays
  usable behind it. Every change applies as it is made: Save only closes, like
  its close button, Escape and this button do, and Reset puts visibility, order
  and widths back to the table's own.

  Reordering here is independent of `reorderable: "toggle"`'s reorder mode and
  includes hidden columns. A drag-only affordance fails the a11y gate, so every
  grip is also a button that Up and Down move. In card mode the drawer is
  visibility only: a card's fields follow `meta.priority`, not column order, and
  cards have no widths.
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from "vue";
import { clsx } from "clsx";
import { Button, Checkbox, Input } from "@ui-organized/vue";
import {
  SETTINGS_MOVE_HINT,
  columnSettingsItems,
  currentColumnOrder,
  dropColumn,
  focusSettings,
  focusSettingsGrip,
  measureColumnFit,
  parseSettingsWidth,
  reorderModeOf,
  resetColumnSettings,
  settingsAnnouncementText,
  settingsFitWidth,
  settingsMovable,
  settingsMoveLabel,
  settingsTriggerOf,
  settingsWidthLabels,
  settingsWidthStep,
  startSettingsDrag,
  stepColumn,
  trackSettingsInset,
  type ColumnSettingsItem,
  type SettingsAnnouncement,
} from "@ui-organized/table-core";
import { useTableContext } from "../../core/tableContext.js";
import { internalGlyph as glyph } from "@ui-organized/vue";

const props = withDefaults(defineProps<{ label?: string; class?: string }>(), { label: "Columns" });
const table = useTableContext();
const id = useId();
const panelId = `${id}settings`;
const titleId = `${id}settings-title`;
const hintId = `${id}settings-hint`;

const open = ref(false);
const announcement = ref<SettingsAnnouncement>(null);
const panel = ref<HTMLDivElement | null>(null);
const list = ref<HTMLUListElement | null>(null);
let cancelDrag: (() => void) | null = null;
let stopInset: (() => void) | null = null;

const cards = computed(() => table.mode.value === "cards");
const reorderable = computed(
  () => reorderModeOf(table.options.reorderable) !== "off" && !cards.value,
);
const resizable = computed(() => (table.options.resizable ?? false) && !cards.value);
const orderNow = () =>
  currentColumnOrder(
    table.state.value.columnOrder ?? [],
    table.table.getAllLeafColumns().map((column) => column.id),
  );
const items = computed(() =>
  columnSettingsItems(table.table, orderNow(), {
    reorderable: reorderable.value,
    resizable: resizable.value,
    cards: cards.value,
  }),
);
const movable = computed(() => settingsMovable(items.value));
const status = computed(() => settingsAnnouncementText(items.value, announcement.value));

// Mounted with the button, not with the drawer, so an opening drawer's first
// frame is already over the table's body.
watch(
  panel,
  (element) => {
    stopInset?.();
    stopInset = element ? trackSettingsInset(element) : null;
  },
  { flush: "post" },
);

onBeforeUnmount(() => {
  stopInset?.();
  cancelDrag?.();
});

const toggle = async () => {
  open.value = !open.value;
  if (!open.value) return;
  await nextTick();
  // A drawer closed again in the meantime keeps focus where the close put it.
  if (open.value) focusSettings(panel.value);
};
const close = () => {
  open.value = false;
  settingsTriggerOf(panel.value)?.focus();
};
const step = async (item: ColumnSettingsItem, direction: -1 | 1) => {
  const order = orderNow();
  const next = stepColumn(order, item.id, direction, movable.value);
  if (next.every((columnId, index) => columnId === order[index])) return;
  table.table.setColumnOrder(next);
  announcement.value = { kind: "move", id: item.id };
  // Moving a focused element drops its focus; put it back on the grip.
  await nextTick();
  focusSettingsGrip(panel.value, item.id);
};
const setWidth = (item: ColumnSettingsItem, width: number) => {
  table.table.setColumnSizing((old) => ({ ...old, [item.id]: width }));
  announcement.value = { kind: "width", id: item.id };
};
const fit = (item: ColumnSettingsItem) => {
  const root = panel.value?.closest(".data-table");
  const measured = root ? measureColumnFit(root, item.id) : null;
  if (measured !== null) setWidth(item, settingsFitWidth(measured, item));
};
const onGripKey = (event: KeyboardEvent, item: ColumnSettingsItem) => {
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
  event.preventDefault();
  void step(item, event.key === "ArrowUp" ? -1 : 1);
};
const onGripDown = (event: PointerEvent, item: ColumnSettingsItem) => {
  if (!list.value) return;
  cancelDrag?.();
  cancelDrag = startSettingsDrag(event, {
    handle: event.currentTarget as HTMLElement,
    list: list.value,
    sourceId: item.id,
    canDrop: movable.value,
    onDrop: (target, side) => {
      table.table.setColumnOrder(dropColumn(orderNow(), item.id, target, side));
      announcement.value = { kind: "move", id: item.id };
    },
  });
};
// Commits on Enter or on `change` (blur), never per keystroke. Whatever the
// outcome, the field then shows the width the column really has — clamped, or
// put back when the text was not a number.
const commitWidth = (item: ColumnSettingsItem, input: HTMLInputElement) => {
  const width = parseSettingsWidth(input.value, item);
  if (width !== null && width !== item.width) setWidth(item, width);
  input.value = String(width ?? item.width);
};
const onWidthKey = (event: KeyboardEvent, item: ColumnSettingsItem) => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  commitWidth(item, event.target as HTMLInputElement);
};
const reset = () => {
  resetColumnSettings(table.table, table.options.defaultColumnVisibility);
  announcement.value = { kind: "reset" };
};
const onPanelKey = (event: KeyboardEvent) => {
  if (event.key !== "Escape") return;
  event.preventDefault();
  event.stopPropagation();
  close();
};
</script>

<template>
  <template v-if="items.length > 0">
    <Button
      :intent="open ? 'primary' : 'secondary'"
      :size="table.size.value"
      :icon="glyph('settings')"
      :aria-label="props.label"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-controls="panelId"
      @click="toggle"
    />
    <!-- Escape closes a dialog, and the dialog is where it has to be caught:
         focus can be on any control inside it. -->
    <div
      :id="panelId"
      ref="panel"
      :class="clsx('data-table__settings', $props.class)"
      role="dialog"
      aria-modal="false"
      :aria-labelledby="titleId"
      tabindex="-1"
      :hidden="!open"
      @keydown="onPanelKey"
    >
      <Button
        intent="ghost"
        size="md"
        class="data-table__settings-close"
        :icon="glyph('close')"
        :aria-label="`Close ${props.label.toLowerCase()}`"
        @click="close"
      />

      <div class="data-table__settings-body">
        <span :id="titleId" class="data-table__settings-title">{{ props.label }}</span>

        <ul
          ref="list"
          class="data-table__settings-list"
          :data-reorderable="reorderable || undefined"
        >
          <li
            v-for="item in items"
            :key="item.id"
            class="data-table__settings-item"
            :data-column-id="item.id"
            :data-pinned="item.pinned || undefined"
          >
            <div class="data-table__settings-main">
              <Button
                v-if="item.canMove"
                intent="ghost"
                size="sm"
                class="data-table__settings-grip"
                :icon="glyph('grip')"
                :aria-label="settingsMoveLabel(item.label)"
                :aria-describedby="hintId"
                @keydown="onGripKey($event, item)"
                @pointerdown="onGripDown($event, item)"
              />
              <Checkbox
                class="data-table__settings-check"
                :label="item.label"
                :checked="item.visible"
                @update:checked="(checked: boolean) => table.table.getColumn(item.id)?.toggleVisibility(checked)"
              />
              <span v-if="item.pinned && reorderable" class="data-table__settings-note">Pinned</span>
            </div>
            <div
              v-if="item.canResize"
              class="data-table__settings-width"
              role="group"
              :aria-label="settingsWidthLabels(item.label).group"
            >
              <Button
                intent="ghost"
                size="sm"
                :icon="glyph('minus')"
                :aria-label="settingsWidthLabels(item.label).narrower"
                :disabled="item.width <= item.min"
                @click="setWidth(item, settingsWidthStep(item, -1))"
              />
              <Input
                size="sm"
                class="data-table__settings-input"
                :aria-label="settingsWidthLabels(item.label).input"
                inputmode="numeric"
                autocomplete="off"
                :model-value="String(item.width)"
                @change="commitWidth(item, $event.target as HTMLInputElement)"
                @keydown="onWidthKey($event, item)"
              />
              <Button
                intent="ghost"
                size="sm"
                :icon="glyph('plus')"
                :aria-label="settingsWidthLabels(item.label).wider"
                :disabled="item.width >= item.max"
                @click="setWidth(item, settingsWidthStep(item, 1))"
              />
              <Button
                intent="ghost"
                size="sm"
                :aria-label="settingsWidthLabels(item.label).fit"
                :disabled="!item.visible"
                @click="fit(item)"
              >
                Auto
              </Button>
            </div>
          </li>
        </ul>
      </div>

      <div class="data-table__settings-footer">
        <Button intent="secondary" size="md" class="data-table__settings-action" @click="reset">
          Reset
        </Button>
        <Button intent="primary" size="md" class="data-table__settings-action" @click="close">
          Save
        </Button>
      </div>

      <span :id="hintId" class="data-table__sr-only">{{ SETTINGS_MOVE_HINT }}</span>
      <span class="data-table__sr-only" role="status" aria-live="polite">{{ status }}</span>
    </div>
  </template>
</template>
