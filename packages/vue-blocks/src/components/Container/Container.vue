<!--
  A centred column of at most `width`, with a gutter. Blocks inside it lay out
  against its width. A Section already has one; use this for content outside a
  section, or a narrower column inside one.

  The gutter is 20px, and 32px once the space it sits in is 45rem wide, the same
  as a Section's, so a Container between sections lines up with them. A Container
  inside another (or inside a Section) adds no gutter of its own. React's
  Container renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs } from "vue";
import { blockContainerStyles } from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs } from "../../internal/host.js";
import type { ContainerProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["default"]);
const props = withDefaults(defineProps<ContainerProps>(), { width: "lg", as: "div" });
defineSlots<{ default?: () => unknown }>();
const attrs = useAttrs();

const host = computed(() => hostAttrs(attrs, blockContainerStyles({ width: props.width })));
</script>

<template>
  <BlockHost :tag="as" v-bind="host"><slot /></BlockHost>
</template>
