<!--
  A service's history: a list of ticks, oldest first, each a button named by
  its label with a Tooltip that says the same.

  The row is one tab stop, the newest tick, and the arrow keys, Home and End
  move between the ticks it shows (a roving tabindex). The stop goes back to
  the newest tick when focus leaves the row, so it is never one a narrower row
  has hidden.

  A move leaves the tick it is on and arrives at the next a task later
  (`moveServiceTickFocus`), so the Tooltip of the one arrived at opens. Focus
  is on the page in between, which is not the row being left. React's
  ServiceStatus draws the same row.
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import { Tooltip } from "@ui-organized/vue";
import {
  blockServiceTickStyles,
  moveServiceTickFocus,
  serviceTickIndex,
  serviceTickKey,
  serviceTickStop,
  type BlockUptimeTickData,
} from "@ui-organized/blocks-core";

const props = defineProps<{ name: string; ticks: BlockUptimeTickData[] }>();

const active = ref<number | null>(null);
const stop = computed(() => serviceTickStop(props.ticks.length, active.value));
// The pending move's cancel, while one waits.
let moving: (() => void) | undefined;
onBeforeUnmount(() => moving?.());

function move(event: KeyboardEvent) {
  const list = event.currentTarget as HTMLOListElement;
  const view = list.ownerDocument.defaultView;
  if (!view) return;
  const items = Array.from(list.children);
  const first = items.findIndex((item) => view.getComputedStyle(item).display !== "none");
  const dir = view.getComputedStyle(list).direction === "rtl" ? "rtl" : "ltr";
  const next = serviceTickIndex(event, stop.value, props.ticks.length, dir, Math.max(first, 0));
  if (next == null) return;
  event.preventDefault();
  const to = items[next]?.querySelector<HTMLElement>("button");
  if (!to) return;
  active.value = next;
  moving?.();
  // Marked as moving before the blur, which the list hears at once.
  moving = () => {};
  moving = moveServiceTickFocus(list.ownerDocument.activeElement as HTMLElement | null, to);
}

function leave(event: FocusEvent) {
  const list = event.currentTarget as HTMLElement;
  if (moving || list.contains(event.relatedTarget as Node | null)) return;
  active.value = null;
}

function arrive(index: number) {
  moving = undefined;
  active.value = index;
}
</script>

<template>
  <!-- The list hears the arrow keys its buttons let through. -->
  <ol class="block-service-status__ticks" :aria-label="name" @keydown="move" @focusout="leave">
    <li
      v-for="(tick, index) in ticks"
      :key="serviceTickKey(tick, index)"
      class="block-service-status__tick-item"
    >
      <Tooltip :content="tick.label" as-child>
        <button
          type="button"
          :class="blockServiceTickStyles({ state: tick.state })"
          :aria-label="tick.label"
          :tabindex="index === stop ? 0 : -1"
          @focus="arrive(index)"
        />
      </Tooltip>
    </li>
  </ol>
</template>
