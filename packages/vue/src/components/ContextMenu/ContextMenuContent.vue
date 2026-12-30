<!-- Teleported surface, positioned at the cursor, holding the menu items. -->
<script setup lang="ts">
import ClientTeleport from "../../ClientTeleport.vue";
import { computed, useTemplateRef, watch, watchEffect } from "vue";
import { Menu as ArkMenu, useMenuContext } from "@ark-ui/vue";
import { contextMenuOrigin, withContextMenuArea } from "@ui-organized/core/context-menu";
import { useAnchoredPositioning } from "../Popover/positioning.js";
import type { ContextMenuContentProps } from "./ContextMenu.types.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<ContextMenuContentProps>(), { sideOffset: 4 });

const positioning = useAnchoredPositioning();
watchEffect(() => {
  if (!positioning) return;
  // No placement — the cursor anchor set by ContextTrigger drives it.
  positioning.value = {
    gutter: props.sideOffset,
    offset: props.alignOffset != null ? { crossAxis: props.alignOffset } : undefined,
  };
});

// A menu the page opened, through `open` or `defaultOpen`, has no pointer to
// hang from, and zag leaves it above the window: it is placed at the start
// corner of its trigger area instead (#363). React's ContextMenu.tsx has the
// whole story, `arrowPadding: 0` included.
const menu = useMenuContext();
// Whether a right-click or a long press placed it: zag names the content after
// the context trigger once it has the pointer's position, and only then.
const byPointer = computed(
  () => menu.value.getContentProps()["aria-labelledby"] === menu.value.getContextTriggerProps().id,
);
// The positioner renders a tick after this component (ClientTeleport), and zag
// finds it by id, so nothing is placed until it is there, and in the document:
// `withContextMenuArea` waits for that rather than searching a detached tree,
// which threw in React (#374).
const positionerRef = useTemplateRef<{ $el?: Node }>("positioner");
const positioner = computed(() => positionerRef.value?.$el ?? null);

watch(
  [() => menu.value.open, byPointer, positioner],
  ([open, pointer, el], _, onCleanup) => {
    if (!open || pointer || !el) return;
    onCleanup(
      withContextMenuArea(el, menu.value.getContextTriggerProps().id, (area) =>
        menu.value.reposition({
          getAnchorRect: () => ({ ...contextMenuOrigin(area), width: 0, height: 0 }),
          arrowPadding: 0,
        }),
      ),
    );
  },
  { immediate: true, flush: "post" },
);
</script>

<template>
  <ClientTeleport :to="container ?? 'body'">
    <ArkMenu.Positioner ref="positioner" class="context-menu__positioner">
      <ArkMenu.Content class="context-menu__popup" v-bind="$attrs"><slot /></ArkMenu.Content>
    </ArkMenu.Positioner>
  </ClientTeleport>
</template>
