<script setup lang="ts">
import { onMounted, shallowRef } from "vue";

/**
 * A `<Teleport>` that renders its content only once the component has mounted.
 *
 * Content a component teleports while rendering on the server cannot hydrate:
 * Nuxt drops every teleport target but its own `#teleports`, and Vue's SSR
 * guide warns off `body`, where hydration starts looking at the body's first
 * child (the app) and reports a mismatch for whatever it finds there. So every
 * overlay's positioner and content render on the client alone, a moment after
 * the component that owns them, whether the page was server-rendered or not:
 * the same render on both sides of hydration. Reka UI's portals do the same.
 *
 * Private to the library: not exported from the index.
 */
defineProps<{ to: string | HTMLElement }>();

const mounted = shallowRef(false);
onMounted(() => {
  mounted.value = true;
});
</script>

<template>
  <Teleport v-if="mounted" :to="to"><slot /></Teleport>
</template>
