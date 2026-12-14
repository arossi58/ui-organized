<!--
  A block's heading: the library's SectionHeader at its marketing size (`lg`),
  with the title wrapped in a `<span :id>` that names the block, as React's
  blocks give theirs.

  @ui-organized/vue's SectionHeader takes its title as a string and has no slot
  for it, so nothing can go inside its heading. This renders the same elements
  and classes instead, and blocks.test.ts holds it to the library's own render
  of every combination, so a change to SectionHeader fails a test here rather
  than drifting. Once SectionHeader has a `title` slot, this should go.
-->
<script setup lang="ts">
import { computed } from "vue";
import { cx } from "@ui-organized/blocks-core";
import { BlockHost } from "./BlockHost.js";
import type { BlockAlign, BlockHeadingLevel } from "../types.js";

const props = withDefaults(
  defineProps<{
    /** The id the block's `aria-labelledby` points at. */
    titleId: string;
    title: string;
    eyebrow?: string;
    description?: string;
    align?: BlockAlign;
    headingLevel?: BlockHeadingLevel;
  }>(),
  { align: "start", headingLevel: 2 },
);
const slots = defineSlots<{ actions?: () => unknown }>();

// sectionHeaderStyles({ size: "lg", align }) and SECTION_HEADER_TEXT_CLASS.lg,
// from @ui-organized/core.
const rootClass = computed(() =>
  cx("section-header", "section-header--lg", props.align === "center" && "section-header--center"),
);
</script>

<template>
  <div :class="rootClass">
    <div class="section-header__heading">
      <p v-if="eyebrow" class="section-header__eyebrow text-strong-body-large">{{ eyebrow }}</p>
      <BlockHost :tag="`h${headingLevel}`" class="section-header__title text-strong-display-medium"
        ><span :id="titleId">{{ title }}</span></BlockHost
      >
      <p v-if="description" class="section-header__description text-default-body-large">
        {{ description }}
      </p>
    </div>
    <div v-if="slots.actions" class="section-header__actions"><slot name="actions" /></div>
  </div>
</template>
