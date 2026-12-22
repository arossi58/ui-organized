<!--
  Equal columns that step up with the Section or Container around it. Outside one
  there is no width to respond to, so it stays a single column. React's Grid
  renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs } from "vue";
import { blockGridStyles } from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs } from "../../internal/host.js";
import type { GridProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["default"]);
const props = withDefaults(defineProps<GridProps>(), { columns: 3, gap: "md", as: "div" });
defineSlots<{ default?: () => unknown }>();
const attrs = useAttrs();

const host = computed(() =>
  hostAttrs(attrs, blockGridStyles({ columns: props.columns, gap: props.gap })),
);
</script>

<template>
  <BlockHost :tag="as" v-bind="host"><slot /></BlockHost>
</template>
