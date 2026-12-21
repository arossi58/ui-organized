<!--
  A heading and its content beside a piece of media: the feature, about and
  sign-up sections of a marketing page. Slots: `media`, `actions` and the
  default.

  Text first in the document whatever `mediaPosition` says, except `top`, so a
  screen reader meets the heading before the picture it describes. The actions
  go under the text, not beside the title as SectionHeader puts them: a
  half-width column has no room for both on one line. React's SplitSection
  renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { blockSplitStyles } from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import Section from "../Section/Section.vue";
import type { SplitSectionProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<SplitSectionProps>(), {
  mediaPosition: "end",
  align: "center",
  as: "section",
});
const slots = defineSlots<{
  media?: () => unknown;
  actions?: () => unknown;
  default?: () => unknown;
}>();
useBlockSlots(["media", "actions", "default"]);
const attrs = useAttrs();
const titleId = useId();

const host = computed(() =>
  hostAttrs(
    attrs,
    blockSplitStyles({ mediaPosition: props.mediaPosition, align: props.align }),
    namedByCaller(attrs) ? {} : { "aria-labelledby": titleId },
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-split__layout">
      <div v-if="mediaPosition === 'top'" class="block-split__media"><slot name="media" /></div>
      <div class="block-split__body">
        <BlockHeader
          :title-id="titleId"
          :title="title"
          :description="description"
          :heading-level="headingLevel"
        />
        <div v-if="slots.actions" class="block-split__actions"><slot name="actions" /></div>
        <div v-if="slots.default" class="block-split__content"><slot /></div>
      </div>
      <div v-if="mediaPosition !== 'top'" class="block-split__media"><slot name="media" /></div>
    </div>
  </Section>
</template>
