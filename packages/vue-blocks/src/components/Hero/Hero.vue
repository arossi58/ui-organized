<!--
  The top of a page: its title, a badge, a lead, the main actions and a picture
  of the product. Slots: `badge`, `actions`, `media` and the default.

  The text comes first in the document at every alignment, so the title is the
  first thing a screen reader meets. React's Hero renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { blockHeroStyles } from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import Section from "../Section/Section.vue";
import type { HeroProps } from "../../types.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<HeroProps>(), {
  align: "center",
  headingLevel: 1,
  padding: "lg",
  as: "section",
});
const slots = defineSlots<{
  badge?: () => unknown;
  actions?: () => unknown;
  media?: () => unknown;
  default?: () => unknown;
}>();
const attrs = useAttrs();
const titleId = useId();

const host = computed(() =>
  hostAttrs(
    attrs,
    blockHeroStyles({ align: props.align }),
    namedByCaller(attrs) ? {} : { "aria-labelledby": titleId },
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-hero__layout">
      <div class="block-hero__body">
        <div class="block-hero__heading">
          <div v-if="slots.badge" class="block-hero__badge"><slot name="badge" /></div>
          <BlockHost
            :tag="`h${headingLevel}`"
            :id="titleId"
            class="block-hero__title text-strong-display-medium"
            >{{ title }}</BlockHost
          >
          <p v-if="description != null" class="block-hero__description text-default-body-large">
            {{ description }}
          </p>
        </div>
        <div v-if="slots.actions" class="block-hero__actions"><slot name="actions" /></div>
        <div v-if="slots.default" class="block-hero__content"><slot /></div>
      </div>
      <div v-if="slots.media" class="block-hero__media"><slot name="media" /></div>
    </div>
  </Section>
</template>
