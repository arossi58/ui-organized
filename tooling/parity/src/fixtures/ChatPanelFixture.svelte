<script lang="ts">
  import { ChatPanel } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  import type { ParityChatMessage } from "../../browser/fixtures/blockChatPanel.js";
  // The Buttons' glyphs resolve through the stub icon set.
  import "./svelteIcons.js";
  import { itemSlot, slotProps } from "./svelteBlockSlots.js";
  // `slots` and `frame` are the fixture's to read, never the block's: see
  // blockChatPanel.ts. A message's `content` and `actions` are its per-item
  // slots, drawn by `messageContent` and `messageActions`.
  let {
    slots,
    frame,
    ...props
  }: { slots?: ParitySlots; frame?: "narrow" } & Record<string, any> = $props();
  const messageContent = itemSlot<ParityChatMessage>("content");
  const messageActions = itemSlot<ParityChatMessage>("actions");
</script>

{#if frame === "narrow"}
  <div class="parity-frame" style="max-inline-size: 30rem">
    <ChatPanel {...props as any} {...slotProps(slots)} {messageContent} {messageActions} />
  </div>
{:else}
  <ChatPanel {...props as any} {...slotProps(slots)} {messageContent} {messageActions} />
{/if}
