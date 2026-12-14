<!--
  A block's countdown, through the library's Timer: Banner's and DetailHeader's.
  It reads the clock only once mounted: the server's markup and the first
  render hold its place with an invisible Timer at zero, never started, so no
  time is printed that the reader's clock then changes, and the running Timer
  arrives at the same size. Ended on arrival, it calls `onComplete` once and
  renders nothing. React's internal Countdown renders the same markup.
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { Timer } from "@ui-organized/svelte";
  import { COUNTDOWN_PARTS, countdownRemaining } from "@ui-organized/blocks-core";
  import type { BlockCountdownProps } from "./types.js";

  let {
    countdown,
    class: className,
    placeholderClass,
    size,
    variant,
    onComplete,
  }: BlockCountdownProps = $props();

  // The time left when the page loaded, or `null` before it has: an effect
  // never runs on the server. Read again only when the end changes; a new
  // callback is not a new end.
  const to = $derived(countdown.to);
  const parts = $derived([...(countdown.parts ?? COUNTDOWN_PARTS)]);
  let startMs = $state<number | null>(null);
  $effect(() => {
    const remaining = countdownRemaining(to, Date.now());
    startMs = remaining;
    if (remaining === 0) untrack(() => onComplete?.());
  });
</script>

{#if startMs !== 0}
  <div class={className}>
    {#if startMs === null}
      <span class={placeholderClass} aria-hidden="true">
        <Timer {parts} {size} {variant} />
      </span>
    {:else}
      <Timer
        countdown
        {startMs}
        targetMs={0}
        autoStart
        {parts}
        {size}
        {variant}
        onComplete={() => onComplete?.()}
      />
    {/if}
  </div>
{/if}
