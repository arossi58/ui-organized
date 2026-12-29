<script lang="ts">
  import { Marquee as ArkMarquee } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import { MARQUEE_PAUSE_LABEL, MARQUEE_PLAY_LABEL, marqueeStyles } from "@ui-organized/core";
  import { UNMEASURED_MARQUEE_COPIES, createMarqueeFill } from "@ui-organized/core/marquee-fill";
  import Button from "../Button/Button.svelte";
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
   * viewport clips the track instead (see Marquee.css), so the pause control
   * can overhang a short row without losing its focus ring. Layout and style
   * containment stay.
   */
  const ROOT_STYLE = "overflow: visible; contain: layout style";

  /**
   * zag puts half the spacing on each side of every item as an inline margin,
   * on top of the gap Marquee.css sets, which put items two spacings apart. The
   * gap is the spacing; this takes the margin back off, on the axis zag set it
   * on.
   */
  const ITEM_STYLE = {
    horizontal: "margin-inline: 0",
    vertical: "margin-block: 0",
  } as const;

  let {
    items,
    speed,
    delay,
    orientation = "horizontal",
    reverse,
    spacing = DEFAULT_SPACING,
    autoFill = true,
    pauseOnInteraction,
    defaultPaused = false,
    loopCount,
    showEdges = true,
    pauseLabel = MARQUEE_PAUSE_LABEL,
    playLabel = MARQUEE_PLAY_LABEL,
    class: className,
  }: MarqueeProps = $props();

  /* Two reasons to be paused, kept apart. `held` is the control's: pressed, it
     stays paused until pressed again. `interacting` is the machine's
     `pauseOnInteraction`, which pauses on hover or focus and resumes when they
     end. The control lives inside the root, so reaching it is itself an
     interaction; with one flag, hovering the button would pause the marquee,
     and pressing "Pause" would then resume it.

     The machine is controlled with either, through a function binding rather
     than a plain prop: Ark writes the machine's own pauses back into `paused`,
     and an unbound prop would keep that write as a local override whenever
     `held || interacting` did not itself change, so a marquee held paused would
     resume when the pointer left it. */
  // svelte-ignore state_referenced_locally
  let held = $state(defaultPaused);
  let interacting = $state(false);

  function toggle() {
    if (held) {
      // Pressing play is a decision, and it beats the hover or focus that
      // pressing it took: the marquee moves again under the pointer.
      held = false;
      interacting = false;
    } else {
      held = true;
    }
  }

  /* How many copies fill a horizontal track: core's `createMarqueeFill`
     measures and recounts whenever the root or the content changes width, and
     this renders its count. The machine's own count comes from a measurement
     it keeps in a ref that never re-renders, so it was whatever the last render
     read: in WebKit this component read before the layout settled and drew
     more copies than React, and a window that widened after mount left a gap.
     A vertical marquee is as tall as its copies, so a recount would grow it
     without end: it keeps the machine's single measurement, as does a marquee
     without `autoFill`. */
  const fills = $derived(orientation === "horizontal" && autoFill);
  let rootEl = $state<HTMLElement | null>(null);
  let viewportEl = $state<HTMLElement | null>(null);
  let copies = $state(UNMEASURED_MARQUEE_COPIES);

  // Made once the root and the viewport are bound, and again if the axis or
  // `autoFill` changes. The fill watches for resizes and new items itself.
  $effect(() => {
    if (!fills || !rootEl || !viewportEl) return;
    const created = createMarqueeFill({
      root: rootEl,
      track: viewportEl,
      onChange: (count) => (copies = count),
    });
    return () => created.destroy();
  });

  /* Reduced motion is handled entirely in Marquee.css, which drops the
     animation under `prefers-reduced-motion: reduce` — continuous motion with
     no way to stop it is a WCAG 2.2.2 failure — and the control with it.
     Forcing a pause here instead would make the component disagree with its
     own stylesheet and would leak a media query into SSR, where there is no
     media to query. */
</script>

<ArkMarquee.Root
  bind:ref={rootEl}
  class={clsx(marqueeStyles({ orientation }), className)}
  style={ROOT_STYLE}
  {speed}
  {delay}
  side={SIDE_BY_ORIENTATION[orientation]}
  {reverse}
  {spacing}
  {autoFill}
  {pauseOnInteraction}
  bind:paused={() => held || interacting, (paused) => (interacting = paused ?? false)}
  {loopCount}
>
  {#if showEdges}
    <ArkMarquee.Edge side="start" class="marquee__edge" />
    <ArkMarquee.Edge side="end" class="marquee__edge" />
  {/if}
  <!-- Before the viewport, so a keyboard reaches it ahead of anything that
       moves. Marquee.css places it in the trailing corner. -->
  <Button
    type="button"
    intent="secondary"
    size="sm"
    icon={glyph(held ? "play" : "pause")}
    aria-label={held ? playLabel : pauseLabel}
    class="marquee__control"
    onclick={toggle}
  />
  <ArkMarquee.Viewport bind:ref={viewportEl} class="marquee__viewport">
    <!--
      Every copy of the content, rendered here rather than by Ark's Content.
      Ark's renders itself `contentCount` times with the same props on each, so
      it has no way to mark the clones alone. They are `aria-hidden`, which keeps
      them out of the accessibility tree but not out of the tab order: a link
      inside one would still take focus, unnamed, once for every copy. `inert`
      takes them out of both. The props are the machine's own, and so is the
      count, unless core's fill is counting (see the script).
    -->
    <ArkMarquee.Context>
      {#snippet render(marquee)}
        {#each Array.from({ length: fills ? copies : marquee().contentCount }) as _, index (index)}
          <div {...marquee().getContentProps({ index })} class="marquee__content" inert={index > 0}>
            {#each items as item (item.id)}
              <ArkMarquee.Item class="marquee__item" style={ITEM_STYLE[orientation]}>
                {#if typeof item.content === "string"}{item.content}{:else}{@render item.content?.()}{/if}
              </ArkMarquee.Item>
            {/each}
          </div>
        {/each}
      {/snippet}
    </ArkMarquee.Context>
  </ArkMarquee.Viewport>
</ArkMarquee.Root>
