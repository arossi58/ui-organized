<script lang="ts">
  import { Trace, TraceStep } from "@ui-organized/svelte";
  // `steps` is plain data; see cases/Trace.tsx.
  let { label, steps = [] }: Record<string, any> = $props();
</script>

<Trace aria-label={label}
  >{#each steps as { details, ...step }, i (i)}{#if details}<TraceStep {...step}>{details}</TraceStep
    >{:else}<TraceStep {...step} />{/if}{/each}</Trace
>
