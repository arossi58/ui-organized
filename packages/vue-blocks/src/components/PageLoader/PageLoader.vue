<!--
  What a route, or one region of it, shows while it loads: a spinner in the
  middle of its area, or a bar along its top edge. Slot: the default, what is
  loading.

  The indicator is a status named by `label`, so a screen reader says it once
  when it appears. With a `delay` it appears only if the load outlasts the
  wait, and never in the server's markup. Wrapped round its default slot, it
  lies over that content while it shows and marks it busy and inert; when the
  load ends the content stays mounted in the same place, so nothing it holds
  is lost. React's PageLoader renders the same markup.
-->
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useAttrs, watch } from "vue";
import { Progress, Spinner } from "@ui-organized/vue";
import {
  blockPageLoaderStyles,
  pageLoaderShowsAtOnce,
  startPageLoaderDelay,
} from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs } from "../../internal/host.js";
import type { PageLoaderProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["default"]);
const props = withDefaults(defineProps<PageLoaderProps>(), {
  variant: "spinner",
  loading: true,
  delay: 0,
  label: "Loading",
  showLabel: false,
  fill: false,
  as: "div",
});
const slots = defineSlots<{ default?: () => unknown }>();
const attrs = useAttrs();

// Whether this load's wait is over. It starts after mount only, so the
// server's markup and the first render agree, and starts again whenever the
// load or the delay changes.
const waited = ref(false);
let stop: (() => void) | undefined;
function wait() {
  stop?.();
  stop = undefined;
  waited.value = false;
  if (!props.loading || !(props.delay > 0)) return;
  stop = startPageLoaderDelay(props.delay, () => {
    waited.value = true;
  });
}
onMounted(() => {
  wait();
  watch(() => [props.loading, props.delay], wait);
});
onBeforeUnmount(() => stop?.());

// Read at render: whether a slot is given isn't reactive.
const active = () =>
  pageLoaderShowsAtOnce(props.loading, props.delay) || (props.loading && waited.value);
const host = () =>
  hostAttrs(
    attrs,
    blockPageLoaderStyles({
      variant: props.variant,
      fill: props.fill,
      wrapping: !!slots.default,
      active: active(),
    }),
  );
</script>

<template>
  <BlockHost v-if="loading || slots.default" :tag="as" v-bind="host()">
    <div
      v-if="slots.default"
      class="block-page-loader__content"
      v-bind="active() ? { 'aria-busy': 'true', inert: true } : {}"
    >
      <slot />
    </div>
    <div
      v-if="active()"
      class="block-page-loader__indicator"
      role="status"
      :aria-label="variant === 'spinner' && showLabel ? undefined : label"
    >
      <div v-if="variant === 'bar'" class="block-page-loader__bar" aria-hidden="true">
        <Progress size="sm" />
      </div>
      <template v-else>
        <Spinner size="xl" decorative />
        <span v-if="showLabel" class="block-page-loader__label text-default-body-medium">{{
          label
        }}</span>
      </template>
    </div>
  </BlockHost>
</template>
