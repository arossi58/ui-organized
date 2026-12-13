<script lang="ts">
  import { Grid } from "@ui-organized/svelte-blocks";
  let { ...props }: Record<string, unknown> = $props();
  const cells = ["Cell 1", "Cell 2", "Cell 3", "Cell 4"];
</script>

<Grid {...props}
  >{#each cells as cell (cell)}{#if props.as === "ul"}<li>{cell}</li>{:else}<div>{cell}</div>{/if}{/each}</Grid
>
