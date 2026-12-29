<!--
  The frame of a "list of things" page in an app: a header, saved views, a
  toolbar, the page's own table, a bar for bulk actions, and the panels for
  editing and deleting. Slots: `table`, `actions`, `toolbar`, `footer`,
  `bulk-actions`, `loading`, `empty`, `error` and `edit-content`.

  It owns none of the data and none of the table. The page holds the view,
  the search text, the selection and which panel is open, narrows its own
  rows, and hears every change through an event. The edit panel is a Sheet
  around the page's own form and the delete panel an AlertDialog; each is in
  the document only while it is open, and only once the page has loaded.
  Closing one puts focus back on whatever opened it. React's ResourcePage
  renders the same markup.
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, watch } from "vue";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  Button,
  PageHeader,
  SearchInput,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetTitle,
  Tabs,
} from "@ui-organized/vue";
import {
  RESOURCE_PAGE_LABELS,
  blockResourceBulkStyles,
  blockResourcePageStyles,
  blockRestoreFocus,
  resolveResourcePanel,
  resolveResourceView,
  resourceBulkActive,
  resourceFocusFallback,
  resourcePageBody,
  resourceSelectedLabel,
  resourceTableLabel,
  resourceViewTabId,
  resourceViewTabValue,
  returnBlockFocus,
  type BlockResourcePanel,
} from "@ui-organized/blocks-core";
import { hostAttrs } from "../../internal/host.js";
import Section from "../Section/Section.vue";
import type { ResourcePageProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<ResourcePageProps>(), {
  headingLevel: 1,
  viewsLabel: RESOURCE_PAGE_LABELS.views,
  defaultQuery: "",
  selectedLabel: RESOURCE_PAGE_LABELS.selected,
  state: "ready",
  defaultPanel: "none",
  padding: "none",
  width: "full",
  as: "section",
});
const emit = defineEmits<{
  "update:view": [view: string];
  viewChange: [view: string];
  "update:query": [query: string];
  queryChange: [query: string];
  "update:panel": [panel: BlockResourcePanel];
  panelChange: [panel: BlockResourcePanel];
  bulkClear: [];
  editSubmit: [];
  removeConfirm: [];
}>();
const slots = defineSlots<
  BlockSlots<{
    table?: () => unknown;
    actions?: () => unknown;
    toolbar?: () => unknown;
    footer?: () => unknown;
    "bulk-actions"?: () => unknown;
    loading?: () => unknown;
    empty?: () => unknown;
    error?: () => unknown;
    "edit-content"?: () => unknown;
  }>
>();
useBlockSlots([
  "table",
  "actions",
  "toolbar",
  "footer",
  "bulk-actions",
  "loading",
  "empty",
  "error",
  "edit-content",
]);
const attrs = useAttrs();

const ownView = ref(props.defaultView);
const ownQuery = ref(props.defaultQuery);
const ownPanel = ref<BlockResourcePanel>(props.defaultPanel);

const chosen = computed(() => resolveResourceView(props.views, props.view ?? ownView.value));
const searched = computed(() => props.query ?? ownQuery.value);
const open = computed(() =>
  resolveResourcePanel(props.panel ?? ownPanel.value, {
    edit: props.edit != null,
    remove: props.remove != null,
  }),
);

// A dialog can't trap focus or hide the page behind it in server markup, so a
// panel that starts open waits for the page to load.
const mounted = ref(false);
onMounted(() => {
  mounted.value = true;
});

// What had focus as a panel opened: the page's own button, since the block
// has no trigger of its own. Read as the panel changes, before the dialog
// takes focus. Closed, focus goes back to it, once the dialog has let go; an
// opener the page has taken away meanwhile (the delete button of the row it
// has just deleted) hands it to the table instead.
const layout = ref<HTMLElement | null>(null);
let opener: HTMLElement | null = null;
let cancelFocus: (() => void) | undefined;
onBeforeUnmount(() => cancelFocus?.());
watch(
  open,
  (now, was) => {
    if (was !== "none" || now === "none" || typeof document === "undefined") return;
    const active = document.activeElement;
    opener = active instanceof HTMLElement && active !== document.body ? active : null;
  },
  { flush: "sync" },
);
watch(
  open,
  (now) => {
    const back = opener;
    if (now !== "none" || back == null) return;
    cancelFocus = returnBlockFocus(
      () => (back.isConnected ? back : resourceFocusFallback(layout.value)),
      [back],
    );
  },
  { flush: "post" },
);

function chooseView(value: string | number) {
  if (!props.views) return;
  const next = resourceViewTabId(props.views, value);
  if (next == null || next === chosen.value) return;
  if (props.view === undefined) ownView.value = next;
  emit("update:view", next);
  emit("viewChange", next);
}
function changeQuery(next: string) {
  if (props.query === undefined) ownQuery.value = next;
  emit("update:query", next);
  emit("queryChange", next);
}
function changePanel(next: BlockResourcePanel) {
  if (next === open.value) return;
  if (props.panel === undefined) ownPanel.value = next;
  emit("update:panel", next);
  emit("panelChange", next);
}
const close = () => changePanel("none");
function onOpenChange(next: boolean) {
  if (!next) close();
}
function confirm() {
  emit("removeConfirm");
  close();
}

// The views choose what the page's table shows: tabs with no panels of their
// own, by position. The stylesheet hides the panels.
const tabs = computed(() =>
  (props.views ?? []).map((entry, index) => ({
    value: String(index),
    label: entry.label,
    count: entry.count,
    content: "",
  })),
);

const active = computed(() => resourceBulkActive(props.selectedCount));
// The bulk bar's buttons go once nothing is selected, the page's own and the
// clear button, and focus with them when one had it: it goes to the table.
let barFocus: HTMLElement | null = null;
const noteBarFocus = (event: FocusEvent) => {
  barFocus = event.target as HTMLElement;
};
watch(
  active,
  (now) => {
    if (now) return;
    const last = barFocus;
    barFocus = null;
    if (last != null && !last.isConnected) blockRestoreFocus(resourceFocusFallback(layout.value));
  },
  { flush: "post" },
);
// Whether a slot is given isn't reactive, so this is read at render.
const body = () =>
  resourcePageBody(props.state, {
    loading: !!slots.loading,
    empty: !!slots.empty,
    error: !!slots.error,
  });

const host = computed(() => hostAttrs(attrs, blockResourcePageStyles({ state: props.state })));
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div ref="layout" class="block-resource-page__layout">
      <div class="block-resource-page__header">
        <PageHeader :title="title" :description="description" :heading-level="headingLevel">
          <template v-if="slots.actions" #actions><slot name="actions" /></template>
          <template v-if="views != null && views.length > 0" #tabs>
            <div class="block-resource-page__views" role="group" :aria-label="viewsLabel">
              <Tabs
                :tabs="tabs"
                :model-value="resourceViewTabValue(views, chosen)"
                @value-change="chooseView"
              />
            </div>
          </template>
        </PageHeader>
      </div>
      <div v-if="search != null || slots.toolbar" class="block-resource-page__toolbar">
        <div v-if="search != null" class="block-resource-page__search">
          <SearchInput
            :aria-label="search.label ?? RESOURCE_PAGE_LABELS.search"
            :placeholder="search.placeholder"
            :model-value="searched"
            @update:model-value="changeQuery"
          />
        </div>
        <div v-if="slots.toolbar" class="block-resource-page__tools"><slot name="toolbar" /></div>
      </div>
      <section
        class="block-resource-page__region"
        :aria-label="resourceTableLabel(tableLabel, undefined, title)"
        :aria-busy="state === 'loading' ? true : undefined"
      >
        <div
          v-if="selectedCount !== undefined"
          :class="blockResourceBulkStyles({ active })"
          @focusin="noteBarFocus"
        >
          <p class="block-resource-page__count text-emphasis-body-medium" role="status">
            {{ active ? resourceSelectedLabel(selectedLabel, selectedCount) : "" }}
          </p>
          <div v-if="active && slots['bulk-actions']" class="block-resource-page__bulk-actions">
            <slot name="bulk-actions" />
          </div>
          <Button
            v-if="active && clearSelectionLabel != null"
            intent="ghost"
            size="sm"
            class="block-resource-page__clear"
            @click="emit('bulkClear')"
            >{{ clearSelectionLabel }}</Button
          >
        </div>
        <div v-if="body() === 'table'" class="block-resource-page__table">
          <slot name="table" />
        </div>
        <div v-else :class="`block-resource-page__state block-resource-page__state--${body()}`">
          <slot :name="body() as 'loading' | 'empty' | 'error'" />
        </div>
        <div v-if="slots.footer" class="block-resource-page__footer"><slot name="footer" /></div>
      </section>
    </div>
    <Sheet
      v-if="mounted && open === 'edit' && edit != null"
      :open="true"
      @open-change="onOpenChange"
    >
      <SheetContent side="end" size="md" class="block-resource-page__sheet">
        <div class="block-resource-page__sheet-head">
          <SheetTitle>{{ edit.title }}</SheetTitle>
          <SheetDescription v-if="edit.description != null">{{
            edit.description
          }}</SheetDescription>
        </div>
        <div class="block-resource-page__sheet-body"><slot name="edit-content" /></div>
        <SheetFooter>
          <Button intent="secondary" @click="close">{{ edit.cancelLabel }}</Button>
          <Button intent="primary" :loading="edit.submitting" @click="emit('editSubmit')">{{
            edit.submitLabel
          }}</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
    <AlertDialog
      v-if="mounted && open === 'delete' && remove != null"
      :open="true"
      @open-change="onOpenChange"
    >
      <AlertDialogContent class="block-resource-page__confirm">
        <AlertDialogTitle>{{ remove.title }}</AlertDialogTitle>
        <AlertDialogDescription>{{ remove.description }}</AlertDialogDescription>
        <AlertDialogFooter>
          <Button intent="secondary" @click="close">{{ remove.cancelLabel }}</Button>
          <Button intent="destructive" :loading="remove.confirming" @click="confirm">{{
            remove.confirmLabel
          }}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </Section>
</template>
