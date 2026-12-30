<!--
  Test fixture: PageLoader given its props as a spread of a `$derived` object
  that changes more often than its delay, as the page in #379 does.
-->
<script lang="ts">
  import { onDestroy } from "svelte";
  import PageLoader from "./components/PageLoader/PageLoader.svelte";

  let { delay, every }: { delay: number; every: number } = $props();
  let count = $state(0);
  const spread = $derived({ loading: true, delay, label: "Loading", "data-tick": String(count) });
  // svelte-ignore state_referenced_locally
  const timer = setInterval(() => count++, every);
  onDestroy(() => clearInterval(timer));
</script>

<PageLoader {...spread} />
