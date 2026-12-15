<script setup lang="ts">
import { BlogPosts } from "@ui-organized/vue-blocks";
import type { ParitySlots } from "../../../browser/fixtures/blockMarketing.js";
import ParitySlot from "./ParitySlot.vue";
// `slots` is the fixture's to read, never the block's: see blockBlogPosts.ts.
// React's `noPosts` is the `no-posts` slot.
defineProps<{ slots?: ParitySlots }>();
</script>

<template>
  <BlogPosts v-bind="$attrs as any">
    <template v-if="slots?.actions !== undefined" #actions
      ><ParitySlot name="actions" :text="slots.actions"
    /></template>
    <template v-if="slots?.noPosts !== undefined" #no-posts
      ><ParitySlot name="noPosts" :text="slots.noPosts"
    /></template>
    <template v-if="slots?.footer !== undefined" #footer
      ><ParitySlot name="footer" :text="slots.footer"
    /></template>
  </BlogPosts>
</template>
