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

  // Whether it is open before that is given or changed: read once, as React's
  // `useState` reads it.
  // svelte-ignore state_referenced_locally
  const initial = defaultOpen;
  const isOpen = $derived(open ?? initial);

  function change(next: boolean) {
    open = next;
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
      <ContactForm {...form} bind:topic />
    </DialogContent>
  {/if}
</Dialog>
