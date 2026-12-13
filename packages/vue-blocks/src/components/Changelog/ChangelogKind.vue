<!-- The Tag that names a kind of change. Nothing for a change with no kind, or one outside the vocabulary. -->
<script setup lang="ts">
import { Tag } from "@ui-organized/vue";
import {
  CHANGELOG_CHANGE_LABELS,
  CHANGELOG_CHANGE_VARIANTS,
  type BlockChangelogChangeType,
} from "@ui-organized/blocks-core";

defineProps<{
  type?: BlockChangelogChangeType;
  labels?: Partial<Record<BlockChangelogChangeType, string>>;
}>();
</script>

<template>
  <Tag
    v-if="type != null && type in CHANGELOG_CHANGE_LABELS"
    class="block-changelog__kind"
    :variant="CHANGELOG_CHANGE_VARIANTS[type]"
    appearance="subtle"
    size="sm"
    >{{ labels?.[type] ?? CHANGELOG_CHANGE_LABELS[type] }}</Tag
  >
</template>
