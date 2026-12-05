<!-- One turn in a conversation: an avatar beside a header, the content (usually Bubbles) and a footer. React's Message renders the same markup. -->
<script lang="ts">
  import { getContext, setContext } from "svelte";
  import { clsx } from "clsx";
  import { MESSAGE_TEXT_CLASS, messageStyles } from "@ui-organized/core";
  import { MESSAGE_ALIGN_KEY, type MessageAlignGetter } from "./context.js";
  import type { MessageProps } from "./Message.types.js";
  import "@ui-organized/core/components/Message/Message.css";

  let { align, avatar, header, footer, children, class: className, ...rest }: MessageProps = $props();

  const inherited = getContext<MessageAlignGetter | undefined>(MESSAGE_ALIGN_KEY);
  const side = $derived(align ?? inherited?.() ?? "start");
  setContext<MessageAlignGetter>(MESSAGE_ALIGN_KEY, () => side);
</script>

<div class={clsx(messageStyles({ align: side }), className)} {...rest}>
  {#if avatar}<div class="message__avatar">{@render avatar()}</div>{/if}
  <div class="message__body">
    {#if header}<div class={clsx("message__header", MESSAGE_TEXT_CLASS.header)}>{@render header()}</div>{/if}
    {@render children?.()}
    {#if footer}<div class={clsx("message__footer", MESSAGE_TEXT_CLASS.footer)}>{@render footer()}</div>{/if}
  </div>
</div>
