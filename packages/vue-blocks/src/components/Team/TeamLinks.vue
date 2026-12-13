<!--
  A member's links, as a list: the icon alone, named by its label, as a
  Footer's social links are, or the label as a text link.
-->
<script setup lang="ts">
import BlockLink from "../../internal/BlockLink.vue";
import { blockLinkKey } from "../../internal/link.js";
import type { BlockLinkAs, TeamMemberLink } from "../../types.js";

defineProps<{ links?: TeamMemberLink[]; linkAs?: BlockLinkAs }>();
</script>

<template>
  <ul v-if="links?.length" class="block-team__links">
    <li v-for="link in links" :key="blockLinkKey(link)">
      <BlockLink
        v-if="link.icon != null"
        :link="link"
        :link-as="linkAs"
        intent="ghost"
        size="sm"
        :icon="link.icon"
      />
      <BlockLink v-else :link="link" :link-as="linkAs" />
    </li>
  </ul>
</template>
