<!--
  Lightweight tooltip. Wrap a trigger and pass `content`.

  The trigger is the slot's own element when the slot renders exactly one, as
  React's is the child when `isValidElement(children)`: a Button inside a
  Tooltip is the trigger, not wrapped in a second button (#209). Anything else,
  such as plain text, goes inside a button of the tooltip's own. `asChild`
  decides it outright either way.
-->
<script setup lang="ts">
import ClientTeleport from "../../ClientTeleport.vue";
import { Comment, Fragment, computed, type VNode } from "vue";
import { Tooltip as ArkTooltip } from "@ark-ui/vue";
import { definedOnly } from "../../props.js";
import { useTooltipDelays } from "./delays.js";
import { toPlacement } from "../Popover/positioning.js";
import type { TooltipProps } from "./Tooltip.types.js";
import "@ui-organized/core/components/Tooltip/Tooltip.css";

// Every boolean forwarded to Ark below must default to `undefined`. Vue casts
// an absent Boolean prop to `false`, and `definedOnly` then forwards that as a
// deliberate choice — see ../../props.ts.
const props = withDefaults(defineProps<TooltipProps>(), {
  side: "top",
  align: "center",
  sideOffset: 6,
  open: undefined,
  defaultOpen: undefined,
  disabled: undefined,
  // Undefined, not false, so that leaving it out means "decide from the slot".
  asChild: undefined,
});
const emit = defineEmits<{ "update:open": [open: boolean]; openChange: [open: boolean] }>();

const shared = useTooltipDelays();

/**
 * Whether a slot renders exactly one element or component.
 *
 * Read the way Ark's `asChild` reads it when it picks the node to make the
 * trigger: fragments flattened and comments dropped. Text, a fragment's other
 * children or a second element all mean "not one element", and get the wrapper.
 */
function soleElement(nodes: VNode[] | undefined): boolean {
  const flat = (list: VNode[]): VNode[] =>
    list.flatMap((node) =>
      node.type === Fragment && Array.isArray(node.children)
        ? flat(node.children as VNode[])
        : [node],
    );
  const rendered = flat(nodes ?? []).filter((node) => node.type !== Comment);
  // Text, Comment, Fragment and Static are symbols; elements and components are not.
  return rendered.length === 1 && typeof rendered[0]!.type !== "symbol";
}
const contentIsString = computed(() => typeof props.content === "string");
const rootProps = computed(() =>
  definedOnly({
    open: props.open,
    defaultOpen: props.defaultOpen,
    openDelay: props.delay ?? shared?.value.delay,
    closeDelay: props.closeDelay ?? shared?.value.closeDelay,
  }),
);
</script>

<template>
  <slot v-if="disabled" />
  <ArkTooltip.Root
    v-else
    v-bind="rootProps"
    :positioning="{ placement: toPlacement(side, align), gutter: sideOffset }"
    @open-change="
      (details) => {
        emit('update:open', details.open);
        emit('openChange', details.open);
      }
    "
  >
    <ArkTooltip.Trigger v-if="asChild ?? soleElement($slots.default?.())" as-child>
      <slot />
    </ArkTooltip.Trigger>
    <ArkTooltip.Trigger v-else class="tooltip__trigger"><slot /></ArkTooltip.Trigger>
    <ClientTeleport :to="container ?? 'body'">
      <ArkTooltip.Positioner class="tooltip__positioner">
        <ArkTooltip.Content class="tooltip__popup text-default-body-small">
          <template v-if="contentIsString">{{ content }}</template>
          <component :is="content" v-else />
        </ArkTooltip.Content>
      </ArkTooltip.Positioner>
    </ClientTeleport>
  </ArkTooltip.Root>
</template>
