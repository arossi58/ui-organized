<script lang="ts">
  import { Label } from "@ui-organized/svelte";
  let { htmlFor, ...props }: Record<string, any> = $props();
</script>

<Label for={htmlFor} {...props}>Email address</Label>
