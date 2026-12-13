<!-- A state in words, in its colour, beside its icon: never the colour alone. -->
<script setup lang="ts">
import { Tag, internalGlyph as glyph } from "@ui-organized/vue";
import { SERVICE_STATE_ICONS, SERVICE_STATE_TONES } from "@ui-organized/blocks-core";
import type { ServiceStatusState } from "../../types.js";

defineProps<{ state: ServiceStatusState; labels: Record<ServiceStatusState, string> }>();
</script>

<template>
  <Tag
    :variant="SERVICE_STATE_TONES[state]"
    appearance="subtle"
    size="sm"
    :icon="glyph(SERVICE_STATE_ICONS[state])"
    >{{ labels[state] }}</Tag
  >
</template>
