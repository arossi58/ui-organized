<!--
  Puts the strip back on its page when a scroll ends between two, which zag 1.49
  leaves undone after a resize mid-scroll. See `keepCarouselOnPage`. Renders
  nothing; it sits inside the Root only to reach the carousel's context.
-->
<script lang="ts">
  import { useCarouselContext } from "@ark-ui/svelte";
  import { keepCarouselOnPage } from "@ui-organized/core";

  let { strip, horizontal }: { strip: HTMLElement | null; horizontal: boolean } = $props();
  const carousel = useCarouselContext();

  $effect(() => {
    if (!strip) return;
    return keepCarouselOnPage(strip, {
      snapPoint: () => carousel().pageSnapPoints[carousel().page],
      horizontal: () => horizontal,
    });
  });
</script>
