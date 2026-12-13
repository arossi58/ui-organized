<!--
  A block's link, as the library's Button (`link-neutral` unless the block says
  otherwise): through the block's `linkAs` when the link has a `to`, or a plain
  `<a href>`. React's blocks render theirs with `blockLink` (internal/link.tsx).

  `data-block-link` marks it for blocks that react to a link being followed,
  such as HeaderNav closing its sheet. The default slot stands in for the
  label, as LogoCloud's named picture does; the link's `label` is otherwise
  the text.

  With an `icon`, the link is the icon alone, named by its `label`, as a Team
  member's profile links are. Button draws an icon only for its own element,
  not for an `asChild` one, so an icon link that goes through `linkAs` reads
  its label instead.

  With `iconLabelled` too, the icon sits before the label, as a LinkPage's
  stacked links draw theirs; through `linkAs` it is the label alone, for the
  same reason.
-->
<script setup lang="ts">
import { computed } from "vue";
import { Button } from "@ui-organized/vue";
import { LinkAsHost } from "./link.js";
import type { IconComponent, IconName } from "@ui-organized/vue";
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
    /** Draws the link as this icon alone, with the link's `label` as its accessible name. */
    icon?: IconName | IconComponent;
    /** Keeps the label (or the default slot) beside the `icon`. */
    iconLabelled?: boolean;
    /** Shows the link as pending: busy, and not followed, as a Cart's checkout link is. */
    loading?: boolean;
  }>(),
  { intent: "link-neutral", size: "md" },
);
defineSlots<{ default?: () => unknown }>();

const routed = computed(() => props.linkAs != null && props.link.to !== undefined);
const iconOnly = computed(() => props.icon != null && !routed.value && !props.iconLabelled);
const iconBefore = computed(() => props.icon != null && !routed.value && props.iconLabelled);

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
  ...(iconOnly.value ? { icon: props.icon, "aria-label": props.link.label } : {}),
  ...(iconBefore.value ? { icon: props.icon } : {}),
  ...(props.loading ? { loading: true } : {}),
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
  <Button v-else-if="iconOnly" v-bind="own" :href="link.href" />
  <Button v-else v-bind="own" :href="link.href"
    ><slot>{{ link.label }}</slot></Button
  >
</template>
