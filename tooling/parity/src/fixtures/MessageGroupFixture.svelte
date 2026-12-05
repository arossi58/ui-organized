<script lang="ts">
  import { Bubble, Message, MessageGroup } from "@ui-organized/svelte";
  // Two fixed Messages; see cases/MessageGroup.tsx.
  let { avatar, header, ...props }: Record<string, any> = $props();
</script>

{#snippet avatarSnippet()}<span class="parity-avatar">JL</span>{/snippet}
{#snippet headerSnippet()}<span>Jordan, 10:41</span>{/snippet}

<MessageGroup
  {...(props as any)}
  avatar={avatar ? avatarSnippet : undefined}
  header={header ? headerSnippet : undefined}
>
  <Message><Bubble>Hi there.</Bubble></Message>
  <Message><Bubble>How can I help?</Bubble></Message>
</MessageGroup>
