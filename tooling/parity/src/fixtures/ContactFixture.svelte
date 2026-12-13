<script lang="ts">
  import { Button } from "@ui-organized/svelte";
  import { Contact, ContactDialog } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  import type { ContactCaseProps } from "../../browser/fixtures/blockContact.js";
  // The methods' icons are names, resolved through the stub icon set.
  import "./svelteIcons.js";
  import { slotProps } from "./svelteBlockSlots.js";
  // `slots` is the fixture's to read, never the block's, and so are `dialog`
  // (which picks ContactDialog), `trigger` (its trigger's text) and `respond`
  // (which plays the caller): see blockContact.ts.
  let {
    slots,
    dialog,
    trigger,
    respond,
    status,
    ...props
  }: {
    slots?: ParitySlots;
    dialog?: true;
    trigger?: string;
    respond?: ContactCaseProps["respond"];
    status?: ContactCaseProps["status"];
  } & Record<string, any> = $props();

  let sent = $state<"success" | "error">();
  const onContactSubmit = $derived(respond ? () => (sent = respond) : undefined);
</script>

{#snippet opener(attrs: () => Record<string, unknown>)}
  <Button intent="secondary" {...attrs()}>{trigger}</Button>
{/snippet}

{#if dialog}
  <ContactDialog
    {...props as any}
    {...slotProps(slots)}
    status={sent ?? status}
    {onContactSubmit}
    trigger={trigger != null ? opener : undefined}
  />
{:else}
  <Contact {...props as any} {...slotProps(slots)} status={sent ?? status} {onContactSubmit} />
{/if}
