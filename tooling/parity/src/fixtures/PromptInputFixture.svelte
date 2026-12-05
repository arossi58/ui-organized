<script lang="ts">
  import { PromptInput } from "@ui-organized/svelte";
  // `tools` and `attachments` stand for slot content; see cases/PromptInput.tsx.
  let { tools, attachments, ...props }: Record<string, any> = $props();
</script>

{#snippet toolsSnippet()}<button type="button">Attach</button>{/snippet}
{#snippet attachmentsSnippet()}<span>report.pdf</span>{/snippet}

<PromptInput
  {...(props as any)}
  tools={tools ? toolsSnippet : undefined}
  attachments={attachments ? attachmentsSnippet : undefined}
/>
