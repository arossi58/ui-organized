<!--
  A Contact block's ways to get in touch: each with its icon, what it is, a
  line about it, and the link itself. In `cards`, each is a Card. Contact
  places the one list by its layout.
-->
<script setup lang="ts">
import { h, type FunctionalComponent } from "vue";
import { Card, FeaturedIcon } from "@ui-organized/vue";
import { contactMethodKey } from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import BlockLink from "../../internal/BlockLink.vue";
import type { BlockHeadingLevel, BlockLinkAs, ContactMethod } from "../../types.js";

const props = defineProps<{
  methods: ContactMethod[];
  level: BlockHeadingLevel;
  card: boolean;
  linkAs?: BlockLinkAs;
}>();

/** One method's icon and text: a Card's content in `cards`, the item's own otherwise. */
const Parts: FunctionalComponent<{ method: ContactMethod }> = ({ method }) => [
  method.icon != null
    ? h(FeaturedIcon, {
        class: "block-contact__method-icon",
        icon: method.icon,
        size: props.card ? "lg" : "md",
      })
    : null,
  h("div", { class: "block-contact__method-text" }, [
    h(
      BlockHost,
      { tag: `h${props.level}`, class: "block-contact__method-title text-strong-body-large" },
      () => method.title,
    ),
    method.description != null
      ? h(
          "p",
          { class: "block-contact__method-description text-default-body-medium" },
          method.description,
        )
      : null,
    method.action != null
      ? h(
          "div",
          { class: "block-contact__method-action" },
          h(BlockLink, { link: method.action, linkAs: props.linkAs, intent: "link" }),
        )
      : null,
  ]),
];
Parts.props = { method: { type: Object, required: true } };
</script>

<template>
  <ul class="block-contact__methods">
    <li v-for="method in methods" :key="contactMethodKey(method)" class="block-contact__method">
      <Card v-if="card" padding="none" class="block-contact__card"><Parts :method="method" /></Card>
      <Parts v-else :method="method" />
    </li>
  </ul>
</template>
