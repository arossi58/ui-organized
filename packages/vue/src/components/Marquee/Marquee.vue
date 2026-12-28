<script setup lang="ts">
import { computed, ref, useAttrs, watch } from "vue";
import { Marquee as ArkMarquee } from "@ark-ui/vue";
import { clsx } from "clsx";
import { MARQUEE_PAUSE_LABEL, MARQUEE_PLAY_LABEL, marqueeStyles } from "@ui-organized/core";
import { UNMEASURED_MARQUEE_COPIES, createMarqueeFill } from "@ui-organized/core/marquee-fill";
import { definedOnly } from "../../props.js";
import Button from "../Button/Button.vue";
import { glyph } from "../../icons/glyph.js";
import type { MarqueeProps } from "./Marquee.types.js";
import "@ui-organized/core/components/Marquee/Marquee.css";

/** Authored default gap. zag resolves it into `--marquee-spacing` at runtime,
 *  so the value it computes with is not a token — but the one we author is. */
const DEFAULT_SPACING = "var(--spacing-space-04)";

/**
 * The machine has no `orientation`; it has `side`, which is the direction of
 * travel and implies the axis. The library uses `orientation` everywhere else,
 * so the public prop keeps that name and the default side for each axis is
 * chosen here. `reverse` flips the direction within the axis.
 */
const SIDE_BY_ORIENTATION = {
  horizontal: "start",
  vertical: "top",
} as const;

/**
 * zag clips on the root, with `overflow: hidden` and paint containment. The
 * viewport clips the track instead (see Marquee.css), so the pause control can
 * overhang a short row without losing its focus ring. Layout and style
 * containment stay.
 */
const ROOT_STYLE = { overflow: "visible", contain: "layout style" };

/**
 * zag puts half the spacing on each side of every item as an inline margin, on
 * top of the gap Marquee.css sets, which put items two spacings apart. The gap
 * is the spacing; this takes the margin back off, on the axis zag set it on.
 */
const ITEM_STYLE = {
  horizontal: { marginInline: 0 },
  vertical: { marginBlock: 0 },
} as const;

defineOptions({ inheritAttrs: false });
// Every boolean forwarded to Ark below must default to `undefined`. Vue casts an
// absent Boolean prop to `false`, and `definedOnly` then forwards that as a
// deliberate choice — see ../../props.ts. `autoFill` and `showEdges` are the two
// that default to *true*, which the cast would silently turn off.
const props = withDefaults(defineProps<MarqueeProps>(), {
  spacing: DEFAULT_SPACING,
  orientation: "horizontal",
  autoFill: true,
  showEdges: true,
  reverse: undefined,
  pauseOnInteraction: undefined,
  defaultPaused: false,
  pauseLabel: MARQUEE_PAUSE_LABEL,
  playLabel: MARQUEE_PLAY_LABEL,
});
const emit = defineEmits<{
  complete: [];
  loopComplete: [];
}>();

const attrs = useAttrs();
const rootClass = computed(() =>
  clsx(marqueeStyles({ orientation: props.orientation }), attrs.class as string),
);

const rootProps = computed(() =>
  definedOnly({
    speed: props.speed,
    delay: props.delay,
    reverse: props.reverse,
    pauseOnInteraction: props.pauseOnInteraction,
    loopCount: props.loopCount,
  }),
);

/*
 * Two reasons to be paused, kept apart. `held` is the control's: pressed, it
 * stays paused until pressed again. `interacting` is the machine's
 * `pauseOnInteraction`, which pauses on hover or focus and resumes when they
 * end. The control lives inside the root, so reaching it is itself an
 * interaction; with one flag, hovering the button would pause the marquee, and
 * pressing "Pause" would then resume it. The machine is controlled with
 * either, and reports its own pauses through `pause-change`.
 */
const held = ref(props.defaultPaused);
const interacting = ref(false);

function toggle() {
  if (held.value) {
    // Pressing play is a decision, and it beats the hover or focus that
    // pressing it took: the marquee moves again under the pointer.
    held.value = false;
    interacting.value = false;
  } else {
    held.value = true;
  }
}

/*
 * How many copies fill a horizontal track: core's `createMarqueeFill` measures
 * and recounts whenever the root or the content changes width, and the template
 * renders its count. The machine's own count comes from a measurement it keeps
 * in a ref that never re-renders, so it was whatever the last render read: in
 * WebKit this component read before the layout settled and drew more copies
 * than React, and a window that widened after mount left a gap. A vertical
 * marquee is as tall as its copies, so a recount would grow it without end: it
 * keeps the machine's single measurement, as does a marquee without `autoFill`.
 *
 * Ark exposes each part's rendered element as `$el` rather than forwarding the
 * DOM node.
 */
const fills = computed(() => props.orientation === "horizontal" && props.autoFill);
const rootPart = ref<{ $el?: HTMLElement } | null>(null);
const viewportPart = ref<{ $el?: HTMLElement } | null>(null);
const copies = ref(UNMEASURED_MARQUEE_COPIES);

// After mount (when the template refs arrive) and before paint, so a marquee is
// drawn full the first time.
watch(
  [rootPart, viewportPart, fills],
  ([rootInstance, viewportInstance, fill], _previous, onCleanup) => {
    const root = rootInstance?.$el;
    const track = viewportInstance?.$el;
    if (!fill || !root || !track) return;
    const created = createMarqueeFill({ root, track, onChange: (count) => (copies.value = count) });
    onCleanup(() => created.destroy());
  },
  { flush: "post" },
);

const isString = (v: unknown) => typeof v === "string";

/**
 * Known gap, upstream: `pauseOnInteraction` pauses under the pointer here but
 * not on keyboard focus.
 *
 * zag's machine hands the root `onFocusCapture` / `onBlurCapture`, and
 * `@zag-js/vue`'s normalizer lowercases everything after the first letter, so
 * they arrive as `onFocuscapture` / `onBlurcapture`. Vue's own capture modifier
 * is matched by `/(?:Once|Passive|Capture)$/` — a capital C — so it does not
 * recognise those and instead binds listeners for events literally named
 * "focuscapture" and "blurcapture", which nothing ever fires. React and Svelte
 * both wire the same props up correctly; this is the Vue adapter alone.
 *
 * Deliberately not worked around. A hand-rolled `@focusin`/`@focusout` pair here
 * would have to drive `paused` as a controlled value, which fights both
 * `defaultPaused` and the pointer handling the machine already owns — and it
 * would double-pause the moment upstream fixes the normalizer. The pointer path
 * is pinned in Marquee.test.ts; when this is fixed, the focus path belongs in
 * the same file.
 */
</script>

<!--
  Reduced motion is handled entirely in Marquee.css, which drops the animation
  under `prefers-reduced-motion: reduce` — continuous motion with no way to stop
  it is a WCAG 2.2.2 failure — and the control with it. Forcing a pause here
  instead would make the component disagree with its own stylesheet and would
  leak a media query into SSR, where there is no media to query.
-->
<template>
  <ArkMarquee.Root
    ref="rootPart"
    :class="rootClass"
    :style="ROOT_STYLE"
    v-bind="rootProps"
    :side="SIDE_BY_ORIENTATION[orientation]"
    :spacing="spacing"
    :auto-fill="autoFill"
    :paused="held || interacting"
    @pause-change="(details) => (interacting = details.paused)"
    @complete="emit('complete')"
    @loop-complete="emit('loopComplete')"
  >
    <template v-if="showEdges">
      <ArkMarquee.Edge side="start" class="marquee__edge" />
      <ArkMarquee.Edge side="end" class="marquee__edge" />
    </template>
    <!-- Before the viewport, so a keyboard reaches it ahead of anything that
         moves. Marquee.css places it in the trailing corner. -->
    <Button
      type="button"
      intent="secondary"
      size="sm"
      :icon="glyph(held ? 'play' : 'pause')"
      :aria-label="held ? playLabel : pauseLabel"
      class="marquee__control"
      @click="toggle"
    />
    <ArkMarquee.Viewport ref="viewportPart" class="marquee__viewport">
      <!--
        Every copy of the content, rendered here rather than by Ark's Content.
        Ark's renders itself `contentCount` times with the same props on each,
        so it has no way to mark the clones alone. They are `aria-hidden`, which
        keeps them out of the accessibility tree but not out of the tab order: a
        link inside one would still take focus, unnamed, once for every copy.
        `inert` takes them out of both. The props are the machine's own, and so
        is the count, unless core's fill is counting (see the script).
      -->
      <ArkMarquee.Context v-slot="marquee">
        <div
          v-for="index in fills ? copies : marquee.contentCount"
          :key="index - 1"
          v-bind="marquee.getContentProps({ index: index - 1 })"
          class="marquee__content"
          :inert="index > 1"
        >
          <ArkMarquee.Item
            v-for="item in items"
            :key="item.id"
            class="marquee__item"
            :style="ITEM_STYLE[orientation]"
          >
            <template v-if="isString(item.content)">{{ item.content }}</template>
            <component :is="item.content" v-else-if="item.content" />
          </ArkMarquee.Item>
        </div>
      </ArkMarquee.Context>
    </ArkMarquee.Viewport>
  </ArkMarquee.Root>
</template>
