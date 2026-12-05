<!-- A message's text in a filled shape that points at its sender. React's Bubble renders the same markup. -->
<script lang="ts">
  import { getContext } from "svelte";
  import { clsx } from "clsx";
  import { MESSAGE_TEXT_CLASS, bubbleStyles } from "@ui-organized/core";
  import { MESSAGE_ALIGN_KEY, type MessageAlignGetter } from "./context.js";
  import type { BubbleProps } from "./Message.types.js";
  import "@ui-organized/core/components/Message/Message.css";

  let { variant = "neutral", align, reactions, children, class: className, ...rest }: BubbleProps = $props();

  const inherited = getContext<MessageAlignGetter | undefined>(MESSAGE_ALIGN_KEY);
  const side = $derived(align ?? inherited?.() ?? "start");
</script>

<div class={clsx(bubbleStyles({ variant, align: side }), className)} {...rest}>
  <div class={clsx("bubble__content", MESSAGE_TEXT_CLASS.bubble)}>{@render children?.()}</div>
  {#if reactions}<div class="bubble__reactions">{@render reactions()}</div>{/if}
</div>
