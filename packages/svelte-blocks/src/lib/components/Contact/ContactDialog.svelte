<!--
  Contact's form in a dialog, opened by the caller's own trigger.

  The dialog is named by its title, and is only rendered while open, so each
  opening starts a fresh form. It never closes itself: when a submission
  succeeds the caller decides whether to close it or leave the message up.
  React's ContactDialog renders the same markup.
-->
<script lang="ts">
  import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
  } from "@ui-organized/svelte";
  import { cx } from "@ui-organized/blocks-core";
  import ContactForm from "./ContactForm.svelte";
  import type { ContactDialogProps } from "../../types.js";
  import { keptValue } from "../../internal/held.svelte.js";

  let {
    open = $bindable(),
    defaultOpen = false,
    onOpenChange,
    trigger,
    title,
    description,
    class: className,
    topic = $bindable(),
    ...form
  }: ContactDialogProps = $props();

  // Whether the dialog is open and the topic picked, kept past a change to a
  // spread caller's props. The topic is kept here, not only in the form, so it
  // outlasts the form when the dialog closes, as it does for a caller that binds.
  const keptOpen = keptValue(() => open, (next) => (open = next));
  const keptTopic = keptValue(() => topic, (next) => (topic = next));

  // Whether it is open before that is given or changed: read once, as React's
  // `useState` reads it.
  // svelte-ignore state_referenced_locally
  const initial = defaultOpen;
  const isOpen = $derived(keptOpen.current ?? initial);

  function change(next: boolean) {
    keptOpen.current = next;
    onOpenChange?.(next);
  }
</script>

<Dialog open={isOpen} onOpenChange={change}>
  {#if trigger}
    <DialogTrigger>
      {#snippet asChild(props)}{@render trigger(props)}{/snippet}
    </DialogTrigger>
  {/if}
  {#if isOpen}
    <DialogContent size="md" class={cx("block-contact-dialog", className)}>
      <div class="block-contact-dialog__header">
        <DialogTitle>{title}</DialogTitle>
        {#if description != null}
          <DialogDescription>{description}</DialogDescription>
        {/if}
      </div>
      <ContactForm {...form} bind:topic={keptTopic.get, keptTopic.set} />
    </DialogContent>
  {/if}
</Dialog>
