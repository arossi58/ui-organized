<!--
  A block's link, as the library's Button (`link-neutral` unless the block says
  otherwise): through the block's `linkAs` when the link has a `to`, or a plain
  `<a href>`. React's blocks render theirs with `blockLink` (internal/link.tsx).

  `data-block-link` marks it for blocks that react to a link being followed,
  such as HeaderNav closing its sheet. The default slot stands in for the
  label, as LogoCloud's named picture does; the link's `label` is otherwise
  the text.
-->
<script setup lang="ts">
import { computed } from "vue";
import { Button } from "@ui-organized/vue";
import { LinkAsHost } from "./link.js";
import type { BlockButtonIntent, BlockLink, BlockLinkAs } from "../types.js";

const props = withDefaults(
  defineProps<{
    link: BlockLink;
    linkAs?: BlockLinkAs;
    /**
     * Most blocks' links are `link-neutral`. FeatureGrid's actions are `link`,
     * HeaderNav's sheet links `ghost`, and a Pricing tier's or a
     * ComparisonTable plan's button its own intent.
     */
    intent?: BlockButtonIntent;
    /** Footer's links are `sm`; Pricing's tier buttons and HeaderNav's sheet links `lg`. */
    size?: "sm" | "md" | "lg";
  }>(),
  { intent: "link-neutral", size: "md" },
);
defineSlots<{ default?: () => unknown }>();

const routed = computed(() => props.linkAs != null && props.link.to !== undefined);

// Only what is set, so nothing here clears what a router link sets itself (its
// own `aria-current` on the exact route, say).
const own = computed(() => ({
  intent: props.intent,
  size: props.size,
  // Button declares `download` as a boolean, so Vue casts it to `false` when
  // it is left out, and the anchor renders `download="false"`: any `download`
  // attribute makes a same-origin link save the page instead of following it.
  // Passing it, as nothing, keeps it off.
  download: undefined,
  ...(props.link.current ? { "aria-current": "page" as const } : {}),
  "data-block-link": "",
  ...(props.link.onClick ? { onClick: props.link.onClick } : {}),
}));
</script>

<template>
  <Button v-if="routed" v-bind="own" as-child
    ><LinkAsHost :component="linkAs!" :to="link.to"
      ><slot>{{ link.label }}</slot></LinkAsHost
    ></Button
  >
  <Button v-else v-bind="own" :href="link.href"
    ><slot>{{ link.label }}</slot></Button
  >
</template>
