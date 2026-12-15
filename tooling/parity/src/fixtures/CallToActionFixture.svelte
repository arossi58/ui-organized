<script lang="ts">
  import { CallToAction } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  let { slots, ...props }: { slots?: ParitySlots } & Record<string, any> = $props();
</script>

<CallToAction {...props as any} {...slotProps(slots)} />
