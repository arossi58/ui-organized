<script lang="ts">
  import { Button, Divider, Toolbar, ToolbarGroup } from "@ui-organized/svelte";

  let { more = [], ...props }: Record<string, any> = $props();
</script>

<Toolbar {...props}>
  <ToolbarGroup>
    <Button intent="ghost" size="sm">Bold</Button>
    <Button intent="ghost" size="sm">Italic</Button>
  </ToolbarGroup>
  <Divider orientation="vertical" />
  <Button intent="ghost" size="sm">Link</Button>
  {#each more as label (label)}
    <Button intent="ghost" size="sm">{label}</Button>
  {/each}
</Toolbar>
