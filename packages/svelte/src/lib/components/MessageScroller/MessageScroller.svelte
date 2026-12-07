<!-- A chat log that keeps to the newest message while the reader is there. React's MessageScroller renders the same markup. -->
<script lang="ts">
  import { onMount } from "svelte";
  import { clsx } from "clsx";
  import { MESSAGE_SCROLLER_DEFAULTS, messageScrollerStyles } from "@ui-organized/core";
  import { createStickToBottom, type StickToBottom } from "@ui-organized/core/chat";
  import Button from "../Button/Button.svelte";
  import { glyph } from "../../icons/glyph.js";
  import type { MessageScrollerProps } from "./MessageScroller.types.js";
  import "@ui-organized/core/components/MessageScroller/MessageScroller.css";

  let {
    label = MESSAGE_SCROLLER_DEFAULTS.label,
    streaming = false,
    autoScroll = true,
    defaultPosition = "end",
    jumpLabel = MESSAGE_SCROLLER_DEFAULTS.jumpLabel,
    onAtEndChange,
    children,
    class: className,
    ...rest
  }: MessageScrollerProps = $props();

  const CHEVRON = glyph("chevron-down");
  let viewport: HTMLDivElement;
  let content: HTMLDivElement;
  let engine: StickToBottom | null = null;
  let away = $state(false);

  // Created once: `defaultPosition` is where the log opens, not a live setting.
  onMount(() => {
    let atEnd = true;
    engine = createStickToBottom({
      viewport,
      content,
      follow: autoScroll,
      initial: defaultPosition,
      onChange: (state) => {
        away = state.scrollable && !state.atEnd;
        if (state.atEnd !== atEnd) {
          atEnd = state.atEnd;
          onAtEndChange?.(atEnd);
        }
      },
    });
    atEnd = engine.state.atEnd;
    away = engine.state.scrollable && !engine.state.atEnd;
    return () => {
      engine?.destroy();
      engine = null;
    };
  });

  $effect(() => {
    const follow = autoScroll;
    engine?.setFollow(follow);
  });

  function jump() {
    engine?.scrollToEnd({ smooth: true });
    // The button hides once the log is back at its end; keep focus in the log.
    viewport.focus({ preventScroll: true });
  }
</script>

<div class={clsx(messageScrollerStyles(), className)} {...rest}>
  <!-- A scrolling region is focusable so the keyboard can scroll it (axe scrollable-region-focusable). -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div bind:this={viewport} class="message-scroller__viewport" role="region" aria-label={label} tabindex="0">
    <div
      bind:this={content}
      class="message-scroller__content"
      role="log"
      aria-relevant="additions"
      aria-busy={streaming || undefined}
    >
      {@render children?.()}
    </div>
  </div>
  <div class="message-scroller__jump" data-active={away ? "true" : "false"}>
    <Button intent="secondary" size="sm" icon={CHEVRON} onclick={jump}>{jumpLabel}</Button>
  </div>
</div>
