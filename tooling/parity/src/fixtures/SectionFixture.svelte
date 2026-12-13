<script lang="ts">
  import { Section } from "@ui-organized/svelte-blocks";
  let { ...props }: Record<string, unknown> = $props();
</script>

<Section {...props}><p>Section content</p></Section>
