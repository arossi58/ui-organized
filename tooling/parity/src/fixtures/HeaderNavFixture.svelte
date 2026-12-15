<script lang="ts">
  import { HeaderNav } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  // The links' icons are names, and the menu button's and the triggers' are
  // glyphs, all drawn from the stub icon set.
  import "./svelteIcons.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  // `as` is React's `render`, and the block's own prop here. `actions` is one
  // snippet, which the block renders in the bar and again in the open sheet.
  let { slots, ...props }: { slots?: ParitySlots } & Record<string, any> = $props();
</script>

<HeaderNav {...props as any} {...slotProps(slots)} />
