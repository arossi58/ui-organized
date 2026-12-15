<!-- A row or column of a Footer's links, each a small link-neutral Button. -->
<script setup lang="ts">
import { blockLinkKey } from "../../internal/link.js";
import BlockLink from "../../internal/BlockLink.vue";
import type { BlockLink as BlockLinkData, BlockLinkAs } from "../../types.js";

defineProps<{ links: BlockLinkData[]; linkAs?: BlockLinkAs }>();
</script>

<template>
  <ul class="block-footer__list">
    <li v-for="link in links" :key="blockLinkKey(link)">
      <BlockLink :link="link" :link-as="linkAs" size="sm" />
    </li>
  </ul>
</template>
