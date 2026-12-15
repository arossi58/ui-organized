<!-- HeaderNav's links in its sheet, one full-width ghost Button a row. -->
<script setup lang="ts">
import { blockLinkKey } from "../../internal/link.js";
import BlockLink from "../../internal/BlockLink.vue";
import type { BlockLinkAs, HeaderNavLink } from "../../types.js";

defineProps<{ links: HeaderNavLink[]; linkAs?: BlockLinkAs }>();
</script>

<template>
  <ul class="block-header-nav__sheet-links">
    <li v-for="link in links" :key="blockLinkKey(link)">
      <BlockLink
        :link="link"
        :link-as="linkAs"
        intent="ghost"
        size="lg"
        class="block-header-nav__sheet-link"
      />
    </li>
  </ul>
</template>
