<script lang="ts">
  import { Container } from "@ui-organized/svelte-blocks";
  let { ...props }: Record<string, unknown> = $props();
</script>

<Container {...props}><p>Container content</p></Container>
