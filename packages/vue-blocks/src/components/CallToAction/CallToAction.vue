<!--
  A band that asks the reader to do one thing: a heading, and the actions or the
  form that do it. Slots: `actions`, `form` and `media`.

  The heading comes first in the document at every alignment, so a screen reader
  hears what is asked before the button that does it. React's CallToAction
  renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { blockCallToActionStyles } from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import Section from "../Section/Section.vue";
import type { CallToActionProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<CallToActionProps>(), {
  headingLevel: 2,
  align: "center",
  variant: "plain",
  as: "section",
});
const slots = defineSlots<{
  actions?: () => unknown;
  form?: () => unknown;
  media?: () => unknown;
}>();
useBlockSlots(["actions", "form", "media"]);
const attrs = useAttrs();
const titleId = useId();

const host = computed(() =>
  hostAttrs(
    attrs,
    blockCallToActionStyles({ variant: props.variant, align: props.align }),
    namedByCaller(attrs) ? {} : { "aria-labelledby": titleId },
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-cta__panel">
      <div class="block-cta__layout">
        <BlockHeader
          :title-id="titleId"
          :align="align"
          :title="title"
          :description="description"
          :heading-level="headingLevel"
        />
        <div v-if="slots.form || slots.actions" class="block-cta__aside">
          <div v-if="slots.form" class="block-cta__form"><slot name="form" /></div>
          <div v-if="slots.actions" class="block-cta__actions"><slot name="actions" /></div>
        </div>
      </div>
      <div v-if="slots.media" class="block-cta__media"><slot name="media" /></div>
    </div>
  </Section>
</template>
