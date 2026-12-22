<!--
  A heading over the prizes and recognition a product has won: badges in a
  grid, or a row each. Slots: `actions`, and `item-logo`, scoped with
  `{ item, index }`, for each item that has a `logo`.

  The awards are a list. A badge is decoration beside the title and issuer
  that say what it shows. An award with a link (an `href`, or a `to` with the
  block's `linkAs`) is one link, its title, stretched over the whole award, so
  a click anywhere on it follows the link and a screen reader hears the title
  as its name. React's Awards renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { awardKey, awardsColumns, blockAwardsStyles, cx } from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import BlockLink from "../../internal/BlockLink.vue";
import Section from "../Section/Section.vue";
import type { AwardItem, AwardsProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<AwardsProps>(), {
  headingLevel: 2,
  variant: "grid",
  align: "center",
  as: "section",
});
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    "item-logo"?: (scope: { item: AwardItem; index: number }) => unknown;
  }>
>();
useBlockSlots(["actions", "item-logo"]);
const attrs = useAttrs();
const titleId = useId();

// An award is a link when it has somewhere to go: an `href`, or a `to` the
// block's `linkAs` can follow (React's per-link `render`).
const linked = (item: AwardItem) =>
  item.href != null || (props.linkAs != null && item.to !== undefined);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockAwardsStyles({ variant: props.variant, align: props.align }),
    props.title != null && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
const listClass = computed(() =>
  cx(
    "block-awards__list",
    props.variant === "grid" &&
      `block-awards__list--cols-${props.columns ?? awardsColumns(props.items.length)}`,
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-awards__layout">
      <BlockHeader
        v-if="title != null"
        :title-id="titleId"
        :align="align"
        :title="title"
        :description="description"
        :heading-level="headingLevel"
      >
        <template v-if="slots.actions" #actions><slot name="actions" /></template>
      </BlockHeader>
      <ul :class="listClass">
        <li
          v-for="(item, index) in items"
          :key="awardKey(item)"
          :class="cx('block-awards__item', linked(item) && 'block-awards__item--linked')"
        >
          <div
            v-if="item.logo != null && slots['item-logo']"
            class="block-awards__logo block-logo-cloud__logo"
            aria-hidden="true"
          >
            <slot name="item-logo" :item="item" :index="index" />
          </div>
          <div class="block-awards__text">
            <p class="block-awards__title text-strong-body-large">
              <BlockLink
                v-if="linked(item)"
                class="block-awards__link"
                :link="{
                  id: item.id,
                  label: item.title,
                  href: item.href,
                  to: item.to,
                  onClick: item.onClick,
                }"
                :link-as="linkAs"
              />
              <template v-else>{{ item.title }}</template>
            </p>
            <p v-if="item.issuer != null" class="block-awards__issuer text-default-body-medium">
              {{ item.issuer }}
            </p>
          </div>
          <p v-if="item.year != null" class="block-awards__year text-default-body-medium">
            {{ item.year }}
          </p>
        </li>
      </ul>
    </div>
  </Section>
</template>
