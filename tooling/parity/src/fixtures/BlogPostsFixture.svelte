<script lang="ts">
  import { BlogPosts } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  // No icons of its own; the stub set is registered as every block fixture's is.
  import "./svelteIcons.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  let { slots, ...props }: { slots?: ParitySlots } & Record<string, any> = $props();
</script>

<BlogPosts {...props as any} {...slotProps(slots)} />
