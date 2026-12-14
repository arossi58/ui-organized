<!-- One card: its title (a link, a button or text), its Move menu, and what else it carries. -->
<script setup lang="ts">
import { computed } from "vue";
import { AvatarGroup, Button, Card, Tag } from "@ui-organized/vue";
import type { BlockHeadingLevel, BlockKanbanMoveTarget } from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import BlockLink from "../../internal/BlockLink.vue";
import KanbanBoardMoveMenu from "./KanbanBoardMoveMenu.vue";
import type { BlockLinkAs, KanbanBoardCard } from "../../types.js";

const props = defineProps<{
  card: KanbanBoardCard;
  level: BlockHeadingLevel;
  targets: BlockKanbanMoveTarget[];
  moveLabel: string;
  labels: { moveToLabel: string; moveUpLabel: string; moveDownLabel: string };
  describedBy?: string;
  hasContent: boolean;
  linkAs?: BlockLinkAs;
  onCardActivate?: (id: string) => void;
}>();
const emit = defineEmits<{ move: [target: BlockKanbanMoveTarget] }>();
defineSlots<{ content?: () => unknown }>();

const activate = computed(() =>
  props.onCardActivate ? () => props.onCardActivate!(props.card.id) : undefined,
);
const link = computed(() => ({
  label: props.card.title,
  href: props.card.href,
  to: props.card.to,
  onClick: activate.value,
}));
const tags = computed(() => props.card.tags ?? []);
const assignees = computed(() => props.card.assignees ?? []);
</script>

<template>
  <Card padding="sm" class="block-kanban-board__card">
    <div class="block-kanban-board__card-header">
      <BlockHost :tag="`h${level}`" class="block-kanban-board__card-title text-emphasis-body-medium"
        ><BlockLink
          v-if="card.href != null"
          class="block-kanban-board__card-link"
          :link="link"
          :link-as="linkAs"
        /><Button
          v-else-if="activate != null"
          intent="link-neutral"
          class="block-kanban-board__card-link"
          @click="activate"
          >{{ card.title }}</Button
        ><template v-else>{{ card.title }}</template></BlockHost
      >
      <KanbanBoardMoveMenu
        v-if="targets.length > 0"
        :card-id="card.id"
        :label="moveLabel"
        :described-by="describedBy"
        :targets="targets"
        :labels="labels"
        @move="emit('move', $event)"
      />
    </div>
    <p
      v-if="card.description != null"
      class="block-kanban-board__card-description text-default-body-small"
    >
      {{ card.description }}
    </p>
    <ul v-if="tags.length > 0" class="block-kanban-board__tags">
      <li v-for="(tag, index) in tags" :key="tag.id ?? `${tag.label}${index}`">
        <Tag size="sm" appearance="subtle" :variant="tag.tone ?? 'neutral'">{{ tag.label }}</Tag>
      </li>
    </ul>
    <div v-if="hasContent" class="block-kanban-board__card-content"><slot name="content" /></div>
    <div v-if="card.meta != null || assignees.length > 0" class="block-kanban-board__card-footer">
      <p v-if="card.meta != null" class="block-kanban-board__meta text-default-body-small">
        {{ card.meta }}
      </p>
      <AvatarGroup
        v-if="assignees.length > 0"
        size="xs"
        :max="3"
        :items="assignees.map((person) => ({ name: person.name, src: person.avatar }))"
      />
    </div>
  </Card>
</template>
