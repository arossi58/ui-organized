<!--
  A person's avatar beside words that already name them (an actor's sentence,
  a comment's author line, a conversation's title), so it is decorative: no
  alt text, and hidden from assistive technology. Its initials come from the
  name when there is no photo. React's blocks draw theirs with `PersonAvatar`
  (internal/collab.tsx).
-->
<script setup lang="ts">
import { Avatar } from "@ui-organized/vue";
import type { BlockPersonData } from "@ui-organized/blocks-core";

defineProps<{ person: Pick<BlockPersonData, "name" | "avatar"> }>();
</script>

<template>
  <Avatar size="sm" :name="person.name" :src="person.avatar" alt="" aria-hidden="true" />
</template>
