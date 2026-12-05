<script lang="ts">
  import { Bubble } from "@ui-organized/svelte";
  // `reactions` stands for slot content; see cases/Bubble.tsx.
  let { reactions, ...props }: Record<string, any> = $props();
</script>

{#snippet reactionsSnippet()}<span role="img" aria-label="2 thumbs up">👍 2</span>{/snippet}

<Bubble {...(props as any)} reactions={reactions ? reactionsSnippet : undefined}>On its way.</Bubble>
