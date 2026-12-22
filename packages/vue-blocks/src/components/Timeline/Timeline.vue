<!--
  A heading over what happened when: an ordered list of dated entries along a
  line, down the page or across it. Slots: `actions`, and `item-media`, scoped
  with `{ item, index }`, for each item that has `media`.

  Each entry's date is a `<time>`, machine-readable when given a `dateTime`,
  and its title a heading one level below the section's. A horizontal timeline
  that runs past the column's edge scrolls sideways in a group a keyboard can
  focus. With `reveal`, entries fade in as they scroll into view, but only once
  the page's script has run, never one already on screen, and never for a
  reader who prefers reduced motion. React's Timeline renders the same markup.
-->
<script setup lang="ts">
import {
  computed,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  useAttrs,
  useId,
  watch,
  type FunctionalComponent,
} from "vue";
import { FeaturedIcon } from "@ui-organized/vue";
import { blockTimelineStyles, observeTimelineReveal } from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import Section from "../Section/Section.vue";
import type { TimelineItem, TimelineProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<TimelineProps>(), {
  headingLevel: 2,
  orientation: "vertical",
  alternate: false,
  reveal: false,
  align: "start",
  label: "Timeline",
  as: "section",
});
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    "item-media"?: (scope: { item: TimelineItem; index: number }) => unknown;
  }>
>();
useBlockSlots(["actions", "item-media"]);
const attrs = useAttrs();
const titleId = useId();

const key = (item: TimelineItem) => item.id ?? item.title;
const hasTitle = computed(() => props.title != null);
// One level under the section's title, or the section's own level without one.
const itemLevel = computed(() =>
  hasTitle.value ? Math.min(props.headingLevel + 1, 6) : props.headingLevel,
);

// Hidden only after mount, so the server's markup and the first render show
// every entry. Rerun when the entries change, so a new one is watched too;
// what was seen stays seen.
const list = ref<HTMLOListElement | null>(null);
const entries = computed(() => props.items.map(key).join("\u0000"));
let stopReveal: (() => void) | undefined;
function watchReveal() {
  stopReveal?.();
  stopReveal = undefined;
  if (props.reveal && list.value) stopReveal = observeTimelineReveal(list.value);
}
onMounted(() => {
  watchReveal();
  watch([() => props.reveal, entries, list], watchReveal, { flush: "post" });
});
onBeforeUnmount(() => stopReveal?.());

const host = computed(() =>
  hostAttrs(
    attrs,
    blockTimelineStyles({
      orientation: props.orientation,
      alternate: props.alternate,
      align: props.align,
    }),
    hasTitle.value && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
/**
 * A horizontal timeline's scroller around the list, or the list alone.
 * Focusable, so a keyboard can scroll a row wider than the column (axe's
 * scrollable-region-focusable). A group, not a region: the section is already
 * a region of the same name.
 */
const Scroller: FunctionalComponent<{ on: boolean }> = (own, { slots: content }) =>
  own.on
    ? h(
        "div",
        {
          class: "block-timeline__scroller",
          role: "group",
          tabindex: 0,
          ...(hasTitle.value ? { "aria-labelledby": titleId } : { "aria-label": props.label }),
        },
        content.default?.(),
      )
    : content.default?.();
Scroller.props = { on: { type: Boolean, required: true } };
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-timeline__layout">
      <BlockHeader
        v-if="title != null"
        :title-id="titleId"
        :align="align"
        :title="title"
        :description="description"
        :heading-level="headingLevel"
      >
        <template v-if="slots.actions" #actions><slot name="actions" /></template>
      </BlockHeader>
      <Scroller :on="orientation === 'horizontal'">
        <ol ref="list" class="block-timeline__list">
          <li v-for="(item, index) in items" :key="key(item)" class="block-timeline__entry">
            <div class="block-timeline__marker">
              <FeaturedIcon v-if="item.icon != null" :icon="item.icon" size="sm" />
              <span v-else class="block-timeline__dot" />
            </div>
            <div class="block-timeline__body">
              <time
                class="block-timeline__date text-emphasis-body-small"
                :datetime="item.dateTime"
                >{{ item.date }}</time
              >
              <BlockHost
                :tag="`h${itemLevel}`"
                class="block-timeline__title text-strong-heading-small"
                >{{ item.title }}</BlockHost
              >
              <p
                v-if="item.description != null"
                class="block-timeline__description text-default-body-medium"
              >
                {{ item.description }}
              </p>
              <div v-if="item.media != null && slots['item-media']" class="block-timeline__media">
                <slot name="item-media" :item="item" :index="index" />
              </div>
            </div>
          </li>
        </ol>
      </Scroller>
    </div>
  </Section>
</template>
