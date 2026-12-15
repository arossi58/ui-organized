<!-- The checklist's header: its title (the fold's toggle when collapsible), description and dismiss button. -->
<script setup lang="ts">
import { Button, CollapsibleTrigger, Icon, internalGlyph as glyph } from "@ui-organized/vue";
import type { BlockHeadingLevel } from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";

defineProps<{
  titleId: string;
  title: string;
  headingLevel: BlockHeadingLevel;
  description?: string;
  collapsible: boolean;
  toggleLabel: string;
  dismissLabel?: string;
}>();
const emit = defineEmits<{ dismiss: [] }>();
</script>

<template>
  <div class="block-onboarding-checklist__header">
    <div class="block-onboarding-checklist__heading">
      <BlockHost
        :tag="`h${headingLevel}`"
        class="block-onboarding-checklist__title text-strong-body-large"
      >
        <CollapsibleTrigger v-if="collapsible" as-child
          ><button type="button" class="block-onboarding-checklist__toggle">
            <span :id="titleId" class="block-onboarding-checklist__title-text">{{ title }}</span
            ><span class="block-onboarding-checklist__toggle-label">{{ toggleLabel }}</span
            ><Icon
              :name="glyph('chevron-down')"
              :size="20"
              class="block-onboarding-checklist__chevron"
            /></button
        ></CollapsibleTrigger>
        <span v-else :id="titleId" class="block-onboarding-checklist__title-text">{{ title }}</span>
      </BlockHost>
      <div
        v-if="description != null"
        class="block-onboarding-checklist__description text-default-body-small"
      >
        {{ description }}
      </div>
    </div>
    <Button
      v-if="dismissLabel != null"
      class="block-onboarding-checklist__dismiss"
      intent="ghost"
      size="sm"
      :icon="glyph('close')"
      :aria-label="dismissLabel"
      @click="emit('dismiss')"
    />
  </div>
</template>
