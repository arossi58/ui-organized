<!--
  An unread count: a solid brand Tag whose number is drawn and hidden, and
  whose words (`label`, such as "Unread: 3") are said in a visually hidden
  span with the block's own class for it. Draw it only when `label` is not
  empty: `blockUnreadLabel` is empty for nothing unread. React's blocks draw
  theirs with `UnreadCount` (internal/collab.tsx).
-->
<script setup lang="ts">
import { Tag } from "@ui-organized/vue";

defineProps<{ count: number; label: string; srClass: string }>();
</script>

<template>
  <Tag variant="brand" appearance="solid" size="sm"
    ><span aria-hidden="true">{{ count }}</span
    ><span :class="srClass">{{ label }}</span></Tag
  >
</template>
