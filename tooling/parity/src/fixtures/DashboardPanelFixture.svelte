<script lang="ts">
  import { DashboardPanel } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  // Icons are names or system glyphs, both resolved through the stub icon set.
  import "./svelteIcons.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  let { slots, ...props }: { slots?: ParitySlots } & Record<string, any> = $props();

  // What the block chooses for itself when the case holds no range.
  let rangeValue = $state<string | undefined>();
</script>

<!--
  A case that gives `rangeValue` is a caller that holds it and doesn't move
  it. In Svelte the prop is bindable, so holding it is a binding whose setter
  ignores what is written: React's controlled prop with no handler. One the
  case doesn't give is bound to the fixture's own state, which starts unset,
  as a caller that passes nothing.
-->
<DashboardPanel
  {...props as any}
  {...slotProps(slots)}
  bind:rangeValue={
    () => ("rangeValue" in props ? props.rangeValue : rangeValue),
    (next) => {
      if (!("rangeValue" in props)) rangeValue = next;
    }
  }
/>
