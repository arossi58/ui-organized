<script lang="ts">
  import { Changelog } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  import type { ParityChangelogRelease } from "../../browser/fixtures/blockChangelog.js";
  // A change's link is an icon, a glyph resolved through the stub icon set.
  import "./svelteIcons.js";
  import { itemSlot, slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's: see blockMarketing.ts.
  // Each release keeps its `content`, which marks it as having some;
  // `itemContent` draws it as the `item-content` slot.
  let {
    slots,
    releases,
    ...props
  }: { slots?: ParitySlots; releases: ParityChangelogRelease[] } & Record<string, any> = $props();
</script>

<Changelog {...props as any} {...slotProps(slots)} {releases} itemContent={itemSlot<ParityChangelogRelease>("content")} />
