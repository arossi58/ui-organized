<!--
  One line of a release: what changed, then, for a change with a link, an icon
  link named by `changeLinkLabel` and the change's own text.
-->
<script setup lang="ts">
import { internalGlyph as glyph } from "@ui-organized/vue";
import BlockLink from "../../internal/BlockLink.vue";
import type { BlockLinkAs, ChangelogChange } from "../../types.js";

defineProps<{ change: ChangelogChange; changeLinkLabel: string; linkAs?: BlockLinkAs }>();
</script>

<template>
  <span class="block-changelog__change-text">{{ change.text }}</span
  ><BlockLink
    v-if="change.href != null || (linkAs != null && change.to !== undefined)"
    class="block-changelog__change-link"
    :link="{ label: `${changeLinkLabel}: ${change.text}`, href: change.href, to: change.to }"
    :link-as="linkAs"
    intent="ghost"
    size="sm"
    :icon="glyph('arrow-up')"
  />
</template>
