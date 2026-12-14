<script lang="ts">
  import { OnboardingChecklist } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  // The chevron, check and close glyphs resolve through the stub icon set.
  import "./svelteIcons.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockOnboardingChecklist.ts.
  let { slots, ...props }: { slots?: ParitySlots } & Record<string, any> = $props();

  // What the block holds for itself when the case gives no `open`.
  let open = $state<boolean | undefined>();
</script>

<!--
  A case that gives `open` is a caller that holds it and doesn't move it: a
  binding whose setter ignores what is written, React's controlled prop with
  no handler. One the case doesn't give is bound to the fixture's own state,
  which starts unset, as a caller that passes nothing.
-->
<OnboardingChecklist
  {...props as any}
  {...slotProps(slots)}
  bind:open={
    () => ("open" in props ? props.open : open),
    (next) => {
      if (!("open" in props)) open = next;
    }
  }
/>
