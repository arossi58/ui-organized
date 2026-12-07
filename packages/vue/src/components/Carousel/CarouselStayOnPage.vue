<!--
  Puts the strip back on its page when a scroll ends between two, which zag 1.49
  leaves undone after a resize mid-scroll. See `keepCarouselOnPage`. Renders
  nothing; it sits inside the Root only to reach the carousel's context.
-->
<script setup lang="ts">
import { watchEffect } from "vue";
import { useCarouselContext } from "@ark-ui/vue";
import { keepCarouselOnPage } from "@ui-organized/core";

const props = defineProps<{ strip: HTMLElement | null | undefined; horizontal: boolean }>();
const carousel = useCarouselContext();

watchEffect((onCleanup) => {
  const el = props.strip;
  if (!el) return;
  onCleanup(
    keepCarouselOnPage(el, {
      snapPoint: () => carousel.value.pageSnapPoints[carousel.value.page],
      horizontal: () => props.horizontal,
    }),
  );
});
</script>

<template>
  <!-- Renders nothing; see above. -->
</template>
