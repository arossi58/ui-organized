<!--
  A full-width band with a surface and a centred column. Every block is one, and
  anything a block doesn't cover goes in one. Its inner column is a Container, so
  a Grid or any block-aware layout inside it responds to the section's width, not
  the window's. React's Section renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs } from "vue";
import {
  BLOCK_SECTION_INNER_CLASS,
  blockContainerStyles,
  blockSectionStyles,
  blockToneAttributes,
  cx,
} from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs } from "../../internal/host.js";
import type { SectionProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["default"]);
const props = withDefaults(defineProps<SectionProps>(), {
  tone: "default",
  padding: "md",
  width: "lg",
  as: "section",
});
defineSlots<{ default?: () => unknown }>();
const attrs = useAttrs();

const host = computed(() =>
  hostAttrs(
    attrs,
    blockSectionStyles({ tone: props.tone, padding: props.padding }),
    blockToneAttributes(props.tone),
  ),
);
const innerClass = computed(() =>
  cx(blockContainerStyles({ width: props.width }), BLOCK_SECTION_INNER_CLASS),
);
</script>

<template>
  <BlockHost :tag="as" v-bind="host"
    ><div :class="innerClass"><slot /></div
  ></BlockHost>
</template>
