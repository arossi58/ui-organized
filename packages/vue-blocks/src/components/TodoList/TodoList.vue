<!--
  A list of tasks: tick one off, add one, filter them, and clear the done
  ones. Slots: `actions`, `empty` (in place of the list when there are no
  tasks) and `empty-filtered` (when the filter hides every task).

  The list is controlled and holds no tasks. Ticking (`itemCheckedChange`),
  adding (`itemAdd`, with the trimmed text), removing (`itemRemove`) and
  clearing (`clearCompleted`) are reported for the caller to make; the filter
  is the list's own view of the caller's tasks (`v-model:filter`). A remove
  button shows on each task while there is an `itemRemove` listener. When a
  task leaves the view (removed, cleared, or ticked under a filter that hides
  it), focus moves to the next task, the one before when it was the last, or
  the empty state. React's TodoList renders the same markup.
-->
<script setup lang="ts">
import { computed, ref, useAttrs, useId, watch } from "vue";
import {
  Button,
  Checkbox,
  Input,
  SegmentedControl,
  internalGlyph as glyph,
} from "@ui-organized/vue";
import {
  TODO_FILTERS,
  TODO_LIST_LABELS,
  blockTodoListStyles,
  filterTodoItems,
  formatTodoRemaining,
  formatTodoRemove,
  nextTodoFocus,
  todoFilter,
  todoHasCompleted,
  todoLabel,
  todoRemaining,
} from "@ui-organized/blocks-core";
import { useAnnouncement } from "../../internal/announce.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { BlockHost } from "../../internal/BlockHost.js";
import type { TodoListFilter, TodoListProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

/** What the empty state's first tab stop may be. */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<TodoListProps>(), {
  headingLevel: 2,
  removeLabel: TODO_LIST_LABELS.remove,
  filter: undefined,
  defaultFilter: "all",
  filterLabel: TODO_LIST_LABELS.filter,
  as: "section",
});
const emit = defineEmits<{
  itemCheckedChange: [id: string, completed: boolean];
  itemAdd: [label: string];
  "update:filter": [filter: TodoListFilter];
  filterChange: [filter: TodoListFilter];
  clearCompleted: [];
}>();
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    empty?: () => unknown;
    "empty-filtered"?: () => unknown;
  }>
>();
useBlockSlots(["actions", "empty", "empty-filtered"]);
const attrs = useAttrs();
const titleId = useId();

const ownFilter = ref<TodoListFilter>(props.defaultFilter);
const chosen = computed(() => todoFilter(props.filter ?? ownFilter.value));
function choose(value: string) {
  const next = todoFilter(value);
  if (next === chosen.value) return;
  if (props.filter === undefined) ownFilter.value = next;
  emit("update:filter", next);
  emit("filterChange", next);
}
const shown = computed(() => filterTodoItems(props.items, chosen.value));
const filterItems = computed(() =>
  props.filterLabels
    ? TODO_FILTERS.map((value) => ({ value, label: props.filterLabels![value] }))
    : [],
);

// Where focus goes once tasks have left the view: decided when the reader
// acts, while the tasks around them are still known, and carried out once the
// caller's items no longer show them.
const list = ref<HTMLDivElement | null>(null);
let pending: { drawn: string[]; gone: string[] } | null = null;
function leaving(gone: string[]) {
  pending = { drawn: shown.value.map((item) => item.id), gone };
}
watch(
  [() => props.items, chosen],
  ([items, filter]) => {
    const move = pending;
    if (move == null) return;
    pending = null;
    const visible = new Set(filterTodoItems(items, filter).map((item) => item.id));
    if (move.gone.some((id) => visible.has(id))) return;
    const next = nextTodoFocus(
      move.drawn.map((id) => ({ id })),
      move.gone,
    );
    // The row named, or failing that (a disabled task has nothing to focus)
    // the nearest one after it, then before it.
    const rows = [...(list.value?.querySelectorAll<HTMLElement>("[data-todo-id]") ?? [])];
    const at = rows.findIndex((el) => el.dataset.todoId === next);
    const order = at === -1 ? [] : [...rows.slice(at), ...rows.slice(0, at).reverse()];
    const target = order
      .map(
        (row) =>
          row.querySelector<HTMLElement>(".block-todo-list__remove:not([disabled])") ??
          row.querySelector<HTMLElement>("input:not([disabled])"),
      )
      .find((el) => el != null);
    if (target != null) {
      target.focus();
      return;
    }
    const region = list.value?.querySelector<HTMLElement>(".block-todo-list__empty");
    (region?.querySelector<HTMLElement>(FOCUSABLE) ?? region)?.focus();
  },
  { flush: "post" },
);

// Said after a change, never on the first render.
const announcement = useAnnouncement(
  () => props.statusLabel,
  () => props.statusLabel ?? "",
);

// The new task's text, which the field holds until it is added.
const draft = ref("");
const form = ref<HTMLFormElement | null>(null);
function submit() {
  // Refused or not, focus goes back to the field: the next keystroke is for it.
  form.value?.querySelector("input")?.focus();
  const label = todoLabel(draft.value);
  if (label == null) return;
  emit("itemAdd", label);
  draft.value = "";
}

function check(id: string, completed: boolean) {
  // Ticked under a filter that hides it, the task leaves the view.
  if (chosen.value !== "all") leaving([id]);
  emit("itemCheckedChange", id, completed);
}
function remove(id: string) {
  leaving([id]);
  props.onItemRemove?.(id);
}
function clear() {
  leaving(shown.value.filter((item) => item.completed).map((item) => item.id));
  emit("clearCompleted");
}

const showsClear = computed(
  () => props.clearCompletedLabel != null && todoHasCompleted(props.items),
);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockTodoListStyles(),
    namedByCaller(attrs) ? {} : { "aria-labelledby": titleId },
  ),
);
</script>

<template>
  <BlockHost :tag="as" v-bind="host">
    <div class="block-todo-list__header">
      <div class="block-todo-list__heading">
        <BlockHost
          :id="titleId"
          :tag="`h${headingLevel}`"
          class="block-todo-list__title text-strong-heading-small"
          >{{ title }}</BlockHost
        >
        <p v-if="description != null" class="block-todo-list__description text-default-body-medium">
          {{ description }}
        </p>
      </div>
      <div v-if="slots.actions" class="block-todo-list__actions"><slot name="actions" /></div>
    </div>
    <form
      v-if="add != null"
      ref="form"
      class="block-todo-list__add"
      novalidate
      @submit.prevent="submit"
    >
      <div class="block-todo-list__field">
        <Input
          v-model="draft"
          :aria-label="add.label"
          :placeholder="add.placeholder"
          autocomplete="off"
        />
      </div>
      <Button type="submit" intent="secondary">{{ add.submitLabel }}</Button>
    </form>
    <div v-if="filterLabels != null" class="block-todo-list__filter">
      <SegmentedControl
        size="sm"
        :aria-label="filterLabel"
        :items="filterItems"
        :model-value="chosen"
        @value-change="choose"
      />
    </div>
    <div ref="list" class="block-todo-list__list">
      <ul v-if="shown.length > 0" class="block-todo-list__items">
        <li
          v-for="item in shown"
          :key="item.id"
          class="block-todo-list__item"
          :data-todo-id="item.id"
          :data-completed="item.completed ? '' : undefined"
        >
          <div class="block-todo-list__text">
            <Checkbox
              :label="item.label"
              :checked="!!item.completed"
              :disabled="item.disabled"
              @checked-change="check(item.id, $event)"
            />
            <p
              v-if="item.description != null"
              class="block-todo-list__description text-default-body-small"
            >
              {{ item.description }}
            </p>
          </div>
          <Button
            v-if="onItemRemove != null"
            intent="ghost"
            size="sm"
            :icon="glyph('trash')"
            :aria-label="formatTodoRemove(removeLabel, item.label)"
            :disabled="item.disabled"
            class="block-todo-list__remove"
            @click="remove(item.id)"
          />
        </li>
      </ul>
      <div v-else class="block-todo-list__empty" tabindex="-1">
        <slot v-if="items.length === 0" name="empty" />
        <slot v-else name="empty-filtered" />
      </div>
    </div>
    <div v-if="remainingLabel != null || showsClear" class="block-todo-list__footer">
      <p v-if="remainingLabel != null" class="block-todo-list__remaining text-default-body-small">
        {{ formatTodoRemaining(remainingLabel, todoRemaining(items)) }}
      </p>
      <Button
        v-if="showsClear"
        intent="ghost"
        size="sm"
        class="block-todo-list__clear"
        @click="clear"
        >{{ clearCompletedLabel }}</Button
      >
    </div>
    <p class="block-todo-list__status" role="status">{{ announcement }}</p>
  </BlockHost>
</template>
