<!-- A chat log that keeps to the newest message while the reader is there. React's MessageScroller renders the same markup. -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, onUpdated, ref, useAttrs, watch } from "vue";
import { clsx } from "clsx";
import { MESSAGE_SCROLLER_DEFAULTS, messageScrollerStyles } from "@ui-organized/core";
import { createStickToBottom, type StickToBottom } from "@ui-organized/core/chat";
import Button from "../Button/Button.vue";
import { glyph } from "../../icons/glyph.js";
import type { MessageScrollerProps } from "./MessageScroller.types.js";
import "@ui-organized/core/components/MessageScroller/MessageScroller.css";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<MessageScrollerProps>(), {
  label: MESSAGE_SCROLLER_DEFAULTS.label,
  streaming: false,
  autoScroll: true,
  defaultPosition: "end",
  jumpLabel: MESSAGE_SCROLLER_DEFAULTS.jumpLabel,
});
const emit = defineEmits<{ atEndChange: [atEnd: boolean] }>();
defineSlots<{ default?: () => unknown }>();
const attrs = useAttrs();

const CHEVRON = glyph("chevron-down");
const viewport = ref<HTMLDivElement>();
const content = ref<HTMLDivElement>();
const away = ref(false);
let engine: StickToBottom | null = null;

// Created once: `defaultPosition` is where the log opens, not a live setting.
onMounted(() => {
  let atEnd = true;
  engine = createStickToBottom({
    viewport: viewport.value!,
    content: content.value,
    follow: props.autoScroll,
    initial: props.defaultPosition,
    onChange: (state) => {
      away.value = state.scrollable && !state.atEnd;
      if (state.atEnd !== atEnd) {
        atEnd = state.atEnd;
        emit("atEndChange", atEnd);
      }
    },
  });
  atEnd = engine.state.atEnd;
  away.value = engine.state.scrollable && !engine.state.atEnd;
});
onBeforeUnmount(() => {
  engine?.destroy();
  engine = null;
});
watch(
  () => props.autoScroll,
  (follow) => engine?.setFollow(follow),
);
// New messages are laid out by now: keep to the end before they're painted.
onUpdated(() => engine?.update());

function jump() {
  engine?.scrollToEnd({ smooth: true });
  // The button hides once the log is back at its end; keep focus in the log.
  viewport.value?.focus({ preventScroll: true });
}

const rootClass = computed(() => clsx(messageScrollerStyles(), attrs.class as string | undefined));
</script>

<template>
  <div :class="rootClass" v-bind="{ ...$attrs, class: undefined }">
    <div
      ref="viewport"
      class="message-scroller__viewport"
      role="region"
      :aria-label="label"
      tabindex="0"
    >
      <div
        ref="content"
        class="message-scroller__content"
        role="log"
        aria-relevant="additions"
        :aria-busy="streaming || undefined"
      >
        <slot />
      </div>
    </div>
    <div class="message-scroller__jump" :data-active="away ? 'true' : 'false'">
      <Button intent="secondary" size="sm" :icon="CHEVRON" @click="jump">{{ jumpLabel }}</Button>
    </div>
  </div>
</template>
