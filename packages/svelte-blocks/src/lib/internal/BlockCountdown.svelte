<!--
  A block's countdown, Banner's and DetailHeader's: the library Timer's markup
  and classes, on the shared clock (`startCountdown`), which reads the date on
  every tick and ends exactly at `to`.

  It reads the clock only once mounted: the server's markup and the first
  render hold its place with an invisible timer at zero, so no time is printed
  that the reader's clock then changes, and the running one arrives at the
  same size. Once it ends, on arrival or by running out, it calls `onComplete`
  once and renders nothing. A new `to` starts it again. React's internal
  Countdown renders the same markup.
-->
<script lang="ts">
  import { untrack } from "svelte";
  import {
    COUNTDOWN_PARTS,
    countdownState,
    countdownTimerClass,
    startCountdown,
    type CountdownState,
  } from "@ui-organized/blocks-core";
  import type { BlockCountdownProps } from "./types.js";

  let {
    countdown,
    class: className,
    placeholderClass,
    size,
    variant,
    onComplete,
  }: BlockCountdownProps = $props();

  const to = $derived(countdown.to);
  const parts = $derived(countdown.parts ?? COUNTDOWN_PARTS);
  // The units by value, so a new array of the same units doesn't restart it.
  const units = $derived(parts.join(","));
  const timerClass = $derived(countdownTimerClass(size, variant));
  const placeholder = $derived(countdownState(0, parts));

  // What the clock last showed, or `null` before mount: an effect never runs
  // on the server. Started again only when the end or the units change; a new
  // callback is not a new end.
  let current = $state.raw<CountdownState | null>(null);
  $effect(() => {
    const end = to;
    void units;
    return untrack(() =>
      startCountdown({
        to: end,
        parts,
        onTick: (next) => {
          current = next;
        },
        onComplete: () => onComplete?.(),
      }),
    );
  });
</script>

{#snippet timer(view: CountdownState)}
  <div data-scope="timer" data-part="root" class={timerClass}>
    <div
      role="timer"
      aria-label={view.label}
      aria-atomic="true"
      data-scope="timer"
      data-part="area"
      class="timer__area"
    >
      {#each view.units as unit, index (unit.type)}
        {#if index > 0}
          <div aria-hidden="true" data-scope="timer" data-part="separator" class="timer__separator">:</div>
        {/if}
        <div class="timer__segment">
          <div
            data-scope="timer"
            data-part="item"
            data-type={unit.type}
            style:--value={unit.value}
            class="timer__value"
          >{unit.text}</div>
        </div>
      {/each}
    </div>
  </div>
{/snippet}

{#if !current?.ended}
  <div class={className}>
    {#if current === null}
      <span class={placeholderClass} aria-hidden="true">{@render timer(placeholder)}</span>
    {:else}
      {@render timer(current)}
    {/if}
  </div>
{/if}
