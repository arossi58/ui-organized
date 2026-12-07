<script lang="ts">
  import { Bubble, Message } from "@ui-organized/svelte";
  // `avatar`, `header`, `footer` and `second` stand for slot content; see cases/Message.tsx.
  let { avatar, header, footer, second, bubbleVariant, ...props }: Record<string, any> = $props();
</script>

{#snippet avatarSnippet()}<span class="parity-avatar">JL</span>{/snippet}
{#snippet headerSnippet()}<span>Jordan, 10:41</span>{/snippet}
{#snippet footerSnippet()}<button type="button">Copy</button>{/snippet}

<Message
  {...(props as any)}
  avatar={avatar ? avatarSnippet : undefined}
  header={header ? headerSnippet : undefined}
  footer={footer ? footerSnippet : undefined}
>
  <Bubble variant={bubbleVariant}>Hi there.</Bubble>
  {#if second}<Bubble variant={bubbleVariant}>How can I help?</Bubble>{/if}
</Message>
