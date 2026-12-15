<script lang="ts">
  import { Footer } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  // `as` is React's `render`, and the block's own prop here.
  let { slots, ...props }: { slots?: ParitySlots } & Record<string, any> = $props();
</script>

<Footer {...props as any} {...slotProps(slots)} />
