<script lang="ts">
  import { FAQ } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  // The Accordion's chevrons are glyphs, drawn from the stub icon set.
  import "./svelteIcons.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  let { slots, ...props }: { slots?: ParitySlots } & Record<string, any> = $props();
</script>

<FAQ {...props as any} {...slotProps(slots)} />
