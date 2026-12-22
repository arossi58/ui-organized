<!--
  A heading over a list of questions, each opening on its answer: an
  Accordion, centred under the heading or beside it. Slots: `actions` (under
  the heading, in its column) and `footer`.

  Each question is a heading holding its button, one level below the title
  (level 3 under the default level 2), so a screen reader can move through the
  questions by heading, under the section's own. React's FAQ renders the same
  markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { Accordion } from "@ui-organized/vue";
import { blockFaqStyles } from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import Section from "../Section/Section.vue";
import type { FAQProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["actions", "footer"]);
const props = withDefaults(defineProps<FAQProps>(), {
  headingLevel: 2,
  layout: "stacked",
  multiple: true,
  as: "section",
});
const emit = defineEmits<{
  "update:open": [open: string[]];
  openChange: [open: string[]];
}>();
const slots = defineSlots<{ actions?: () => unknown; footer?: () => unknown }>();
const attrs = useAttrs();
const titleId = useId();

/** One level below the title, and no deeper than the last level there is. */
const questionLevel = computed(() => Math.min(props.headingLevel + 1, 6) as 2 | 3 | 4 | 5 | 6);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockFaqStyles({ layout: props.layout }),
    namedByCaller(attrs) ? {} : { "aria-labelledby": titleId },
  ),
);
const accordionItems = computed(() =>
  props.items.map(({ id, question, answer, disabled }) => ({
    value: id,
    title: question,
    content: answer,
    disabled,
  })),
);

function onValueChange(value: string[]) {
  emit("update:open", value);
  emit("openChange", value);
}
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-faq__layout">
      <div class="block-faq__intro">
        <BlockHeader
          :title-id="titleId"
          :align="layout === 'split' ? 'start' : 'center'"
          :title="title"
          :description="description"
          :heading-level="headingLevel"
        />
        <div v-if="slots.actions" class="block-faq__actions"><slot name="actions" /></div>
      </div>
      <div class="block-faq__body">
        <Accordion
          class="block-faq__list"
          :items="accordionItems"
          :multiple="multiple"
          :model-value="open"
          :default-value="defaultOpen"
          :variant="accordionVariant"
          size="lg"
          :heading-level="questionLevel"
          @value-change="onValueChange"
        />
        <div v-if="slots.footer" class="block-faq__footer"><slot name="footer" /></div>
      </div>
    </div>
  </Section>
</template>
