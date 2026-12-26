<script setup lang="ts">
import { computed, ref, shallowRef, useAttrs, watch } from "vue";
import { Tabs as ArkTabs } from "@ark-ui/vue";
import { clsx } from "clsx";
import { tabsStyles } from "@ui-organized/core";
import {
  NO_INLINE_SCROLL,
  createInlineScroller,
  type InlineScrollState,
  type InlineScroller,
} from "@ui-organized/core/inline-scroll";
import { definedOnly } from "../../props.js";
import { glyph } from "../../icons/glyph.js";
import Icon from "../Icon/Icon.vue";
import Tag from "../Tag/Tag.vue";
import type { TabsProps } from "./Tabs.types.js";
import "@ui-organized/core/components/Tabs/Tabs.css";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<TabsProps>(), {
  orientation: "horizontal",
  size: "default",
  variant: "underline",
});
const emit = defineEmits<{
  "update:modelValue": [value: string];
  valueChange: [value: string];
}>();

const attrs = useAttrs();
const rootClass = computed(() =>
  clsx(
    tabsStyles({ orientation: props.orientation, size: props.size, variant: props.variant }),
    attrs.class as string,
  ),
);

// Zag tabs are keyed by string; coerce at the boundary so numeric tab values
// keep working.
const resolvedDefault = computed(() =>
  props.defaultValue != null
    ? String(props.defaultValue)
    : props.tabs[0] != null
      ? String(props.tabs[0].value)
      : undefined,
);
const rootProps = computed(() =>
  definedOnly({
    modelValue: props.modelValue != null ? String(props.modelValue) : undefined,
    defaultValue: resolvedDefault.value,
  }),
);
const isString = (v: unknown) => typeof v === "string";

// A horizontal list wider than the header scrolls, with a button at each end.
// core's `createInlineScroller` measures and scrolls; this renders its state.
const header = ref<HTMLDivElement | null>(null);
const scroll = shallowRef<InlineScrollState>(NO_INLINE_SCROLL);
let scroller: InlineScroller | null = null;

// After mount (when the template ref arrives) and before paint, so a list that
// mounts overflowing is drawn with its buttons.
watch(
  [header, () => props.orientation],
  ([element, orientation], _previous, onCleanup) => {
    const list = element?.querySelector<HTMLElement>(".tabs__list");
    if (orientation !== "horizontal" || !element || !list) {
      scroll.value = NO_INLINE_SCROLL;
      return;
    }
    const created = createInlineScroller({
      frame: element,
      row: list,
      onChange: (next) => (scroll.value = next),
    });
    scroller = created;
    onCleanup(() => {
      created.destroy();
      scroller = null;
    });
  },
  { flush: "post" },
);

// Once the list scrolls, the selected tab is in view: on mount, and whenever
// the header narrows past the tabs. A tab reached by keyboard or click is
// brought into view by the scroller itself, as it takes focus.
watch(
  () => scroll.value.overflowing,
  (overflowing) => {
    if (overflowing)
      scroller?.reveal(header.value?.querySelector('.tabs__tab[aria-selected="true"]'));
  },
  { flush: "post" },
);

const scrollBy = (direction: -1 | 1) => scroller?.scrollBy(direction);
// Focus stays where it was: a button out of the tab order is not somewhere a
// keyboard can carry on from.
const keepFocus = (event: MouseEvent) => event.preventDefault();
</script>

<template>
  <ArkTabs.Root
    v-bind="rootProps"
    :orientation="orientation"
    :class="rootClass"
    @value-change="
      (details) => {
        emit('update:modelValue', details.value);
        emit('valueChange', details.value);
      }
    "
  >
    <div ref="header" class="tabs__header" :data-overflowing="scroll.overflowing ? '' : undefined">
      <button
        type="button"
        class="tabs__scroll-button"
        data-direction="start"
        tabindex="-1"
        aria-hidden="true"
        :hidden="!scroll.overflowing"
        :disabled="!scroll.canScrollStart"
        @mousedown="keepFocus"
        @click="scrollBy(-1)"
      >
        <Icon :name="glyph('chevron-left')" :size="16" />
      </button>
      <ArkTabs.List class="tabs__list">
        <ArkTabs.Trigger
          v-for="tab in tabs"
          :key="tab.value"
          :value="String(tab.value)"
          :disabled="tab.disabled"
          class="tabs__tab text-emphasis-body-large"
        >
          <template v-if="isString(tab.label)">{{ tab.label }}</template>
          <component :is="tab.label" v-else />
          <Tag
            v-if="tab.count != null"
            variant="neutral"
            appearance="subtle"
            shape="pill"
            size="sm"
            class="tabs__count"
          >{{ tab.count }}</Tag>
        </ArkTabs.Trigger>
      </ArkTabs.List>
      <button
        type="button"
        class="tabs__scroll-button"
        data-direction="end"
        tabindex="-1"
        aria-hidden="true"
        :hidden="!scroll.overflowing"
        :disabled="!scroll.canScrollEnd"
        @mousedown="keepFocus"
        @click="scrollBy(1)"
      >
        <Icon :name="glyph('chevron-right')" :size="16" />
      </button>
    </div>
    <div class="tabs__panels">
      <ArkTabs.Content
        v-for="tab in tabs"
        :key="tab.value"
        :value="String(tab.value)"
        class="tabs__panel"
      >
        <template v-if="isString(tab.content)">{{ tab.content }}</template>
        <component :is="tab.content" v-else />
      </ArkTabs.Content>
    </div>
  </ArkTabs.Root>
</template>
