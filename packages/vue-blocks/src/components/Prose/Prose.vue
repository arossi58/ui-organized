<!--
  Type for rich text, such as an article's body from Markdown or a CMS: its
  headings, paragraphs, lists, quotes, code, rules, tables and figures. Slot:
  the default.

  Not a section: put it in one, or in a Container or a card. It fills its
  column, so a narrow column (a Section of width `sm`) keeps the lines short
  enough to read. It styles only those elements as its direct children, so a
  component placed among them keeps its own look, and only links, code and
  images with no class of their own, as Markdown writes them.

  Pass the HTML as the default slot, or a CMS's string as `v-html` once it has
  been sanitised. React's Prose renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs } from "vue";
import { blockProseStyles } from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs } from "../../internal/host.js";
import type { ProseProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["default"]);
const props = withDefaults(defineProps<ProseProps>(), { size: "md", as: "div" });
const slots = defineSlots<{ default?: () => unknown }>();
const attrs = useAttrs();

const host = computed(() => hostAttrs(attrs, blockProseStyles({ size: props.size })));
</script>

<!-- Without a slot it passes no children, so `v-html` fills it without a warning. -->
<template>
  <BlockHost v-if="slots.default" :tag="as" v-bind="host"><slot /></BlockHost>
  <BlockHost v-else :tag="as" v-bind="host" />
</template>
