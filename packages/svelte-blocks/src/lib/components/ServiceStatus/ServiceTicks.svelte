<!--
  A service's history: a list of ticks, oldest first, each a button named by
  its label with a Tooltip that says the same.

  The row is one tab stop, the newest tick, and the arrow keys, Home and End
  move between the ticks it shows (a roving tabindex). The stop goes back to
  the newest tick when focus leaves the row, so it is never one a narrower
  row has hidden.

  A move leaves the tick it is on and arrives at the next a task later
  (`moveServiceTickFocus`), so the Tooltip of the one arrived at opens. Focus
  is on the page in between, which is not the row being left.
-->
<script lang="ts">
  import { Tooltip } from "@ui-organized/svelte";
  import {
    blockServiceTickStyles,
    moveServiceTickFocus,
    serviceTickIndex,
    serviceTickKey,
    serviceTickStop,
    type BlockUptimeTickData,
  } from "@ui-organized/blocks-core";

  let { name, ticks }: { name: string; ticks: BlockUptimeTickData[] } = $props();

  let active = $state<number | null>(null);
  const stop = $derived(serviceTickStop(ticks.length, active));
  let moving: (() => void) | undefined;
  $effect(() => () => moving?.());

  function move(event: KeyboardEvent & { currentTarget: HTMLOListElement }) {
    const list = event.currentTarget;
    const view = list.ownerDocument.defaultView;
    if (!view) return;
    const items = Array.from(list.children);
    const first = items.findIndex((item) => view.getComputedStyle(item).display !== "none");
    const dir = view.getComputedStyle(list).direction === "rtl" ? "rtl" : "ltr";
    const next = serviceTickIndex(event, stop, ticks.length, dir, Math.max(first, 0));
    if (next == null) return;
    event.preventDefault();
    const to = items[next]?.querySelector<HTMLElement>("button");
    if (!to) return;
    active = next;
    moving?.();
    // Marked as moving before the blur, which the list hears at once.
    moving = () => {};
    moving = moveServiceTickFocus(list.ownerDocument.activeElement as HTMLElement | null, to);
  }

  function leave(event: FocusEvent & { currentTarget: HTMLOListElement }) {
    if (moving || event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    active = null;
  }
</script>

<!-- The list hears the arrow keys its buttons let through. -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<ol class="block-service-status__ticks" aria-label={name} onkeydown={move} onfocusout={leave}>
  {#each ticks as tick, index (serviceTickKey(tick, index))}
    <li class="block-service-status__tick-item">
      <Tooltip content={tick.label}>
        {#snippet asChild(props)}
          <button
            {...props({
              onfocus: () => {
                moving = undefined;
                active = index;
              },
            })}
            type="button"
            class={blockServiceTickStyles({ state: tick.state })}
            aria-label={tick.label}
            tabindex={index === stop ? 0 : -1}
          ></button>
        {/snippet}
      </Tooltip>
    </li>
  {/each}
</ol>
