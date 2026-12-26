<!--
  The names a product is known by, as a row of logos under or beside a line
  that says who they are. Slot: `item-logo`, scoped with `{ item, index }`, for
  every logo; without it each logo's own `logo` is drawn, as React draws it.

  Each logo is a picture named by its `name`, so a screen reader hears the
  names, not the file names. In a grid they are a list, and a logo with an
  `href` (or a `to`, with the block's `linkAs`) is a link. A marquee draws its
  row more than once to fill the track, and the slot with it, in every copy.
  React's LogoCloud renders the same markup.
-->
<script setup lang="ts">
import { computed, h, useAttrs, useId } from "vue";
import { Marquee } from "@ui-organized/vue";
import { blockLogoCloudStyles, cx, logoCloudColumns } from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { keyedParts } from "../../internal/keyed.js";
import BlockLink from "../../internal/BlockLink.vue";
import { ItemContent } from "../../internal/content.js";
import Section from "../Section/Section.vue";
import type { LogoCloudItem, LogoCloudProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<LogoCloudProps>(), {
  headingLevel: 2,
  variant: "grid",
  align: "center",
  as: "section",
});
const slots = defineSlots<
  BlockSlots<{
    "item-logo"?: (scope: { item: LogoCloudItem; index: number }) => unknown;
  }>
>();
useBlockSlots(["item-logo"]);
const attrs = useAttrs();
const titleId = useId();

const key = (logo: LogoCloudItem) => logo.id ?? logo.name;
/** The picture's own attributes: named by `name`, whatever it is drawn with. */
const markAttrs = (logo: LogoCloudItem) => ({
  class: "block-logo-cloud__logo",
  role: "img",
  "aria-label": logo.name,
});
// A logo is a link when it has somewhere to go: an `href`, or a `to` the
// block's `linkAs` can follow (React's per-link `render`).
const linked = (logo: LogoCloudItem) =>
  logo.href != null || (props.linkAs != null && logo.to !== undefined);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockLogoCloudStyles({ variant: props.variant, align: props.align }),
    props.title != null && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
const listClass = computed(() =>
  cx(
    "block-logo-cloud__list",
    `block-logo-cloud__list--cols-${props.columns ?? logoCloudColumns(props.logos.length)}`,
  ),
);

// Marquee takes each item's content as a component and draws it in every copy
// of the row, so each logo is one that runs the slot whenever it renders. Each
// is kept by the logo's key, so equal logos in new objects never remount.
const markParts = keyedParts(() => props.logos, key, {
  content: (logo, index) =>
    h(
      "span",
      markAttrs(logo),
      slots["item-logo"]
        ? (slots["item-logo"]({ item: logo, index }) as never)
        : [h(ItemContent, { content: logo.logo })],
    ),
});
const marqueeItems = computed(() =>
  markParts.value.map(({ item, parts }) => ({ id: key(item), content: parts.content })),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-logo-cloud__layout">
      <BlockHost
        v-if="title != null"
        :tag="`h${headingLevel}`"
        :id="titleId"
        class="block-logo-cloud__title text-emphasis-body-large"
        >{{ title }}</BlockHost
      >
      <!-- The logos sit four space-06 steps apart, about as far as a grid's
           are at its widest. -->
      <Marquee
        v-if="variant === 'marquee'"
        class="block-logo-cloud__marquee"
        :items="marqueeItems"
        :speed="speed"
        spacing="calc(var(--spacing-space-06) * 4)"
        pause-on-interaction
      />
      <ul v-else :class="listClass">
        <li v-for="(logo, index) in logos" :key="key(logo)" class="block-logo-cloud__item">
          <BlockLink v-if="linked(logo)" :link="{ ...logo, label: logo.name }" :link-as="linkAs"
            ><span v-bind="markAttrs(logo)"
              ><slot
                v-if="slots['item-logo']"
                name="item-logo"
                :item="logo"
                :index="index" /><ItemContent v-else :content="logo.logo" /></span
          ></BlockLink>
          <span v-else v-bind="markAttrs(logo)"
            ><slot
              v-if="slots['item-logo']"
              name="item-logo"
              :item="logo"
              :index="index" /><ItemContent v-else :content="logo.logo"
          /></span>
        </li>
      </ul>
    </div>
  </Section>
</template>
