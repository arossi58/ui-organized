<!-- Consecutive messages from one sender: the avatar once, beside the last, and the header once, above the first. React's MessageGroup renders the same markup. -->
<script lang="ts">
  import { setContext } from "svelte";
  import { clsx } from "clsx";
  import { MESSAGE_TEXT_CLASS, messageGroupStyles } from "@ui-organized/core";
  import { MESSAGE_ALIGN_KEY, type MessageAlignGetter } from "./context.js";
  import type { MessageGroupProps } from "./Message.types.js";
  import "@ui-organized/core/components/Message/Message.css";

  let { align = "start", avatar, header, children, class: className, ...rest }: MessageGroupProps = $props();

  setContext<MessageAlignGetter>(MESSAGE_ALIGN_KEY, () => align);
</script>

<div class={clsx(messageGroupStyles({ align }), className)} {...rest}>
  {#if avatar}<div class="message__avatar">{@render avatar()}</div>{/if}
  <div class="message-group__body">
    {#if header}<div class={clsx("message__header", MESSAGE_TEXT_CLASS.header)}>{@render header()}</div>{/if}
    {@render children?.()}
  </div>
</div>
