<script lang="ts">
  import { Marker } from "@ui-organized/svelte";
  let props: Record<string, any> = $props();
</script>

<Marker {...props}>Today</Marker>
