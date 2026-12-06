<!--
  Wrap your app once. Trigger toasts imperatively with the manager:

      import { useToastManager } from "@ui-organized/svelte";
      const toast = useToastManager();
      toast.add({ title: "Saved", description: "Your changes are live.", type: "success" });
-->
<script lang="ts">
  import { Toast, Toaster, useLocaleContext } from "@ark-ui/svelte";
  import { toastStyles } from "@ui-organized/core";
  import Icon from "../Icon/Icon.svelte";
  import { STATUS_ICON, resolveStatus, toaster } from "./toaster.js";
  import type { ToastProviderProps } from "./Toast.types.js";
  import "@ui-organized/core/components/Toast/Toast.css";
  import { glyph } from "../../icons/glyph.js";

  let { children }: ToastProviderProps = $props();

  // zag turns "bottom-end" into a physical corner from the machine's
  // direction, then places it with logical insets, which turn it round a
  // second time under rtl. So the machine always runs left to right, where
  // "end" is the right, and the viewport's CSS direction is the real one: its
  // inset-inline-end is then the right in ltr and the left in rtl. Since Ark
  // 5.40 a Toaster's `dir` feeds the machine (and the viewport's own `dir`
  // attribute), so the real direction travels as a style, and each toast
  // states it again for anything that reads the attribute.
  const outer = useLocaleContext();
</script>

{@render children?.()}
<Toaster {toaster} class="toast__viewport" dir="ltr" style="direction: {outer().dir}">
  {#snippet children(toast)}
    {@const status = resolveStatus(toast().type)}
    <Toast.Root class={toastStyles({ status })} dir={outer().dir}>
      <span class="toast__icon">
        <Icon name={glyph(STATUS_ICON[status])} size={20} />
      </span>
      <div class="toast__content">
        <Toast.Title class="toast__title text-strong-body-medium">{toast().title}</Toast.Title>
        <Toast.Description class="toast__description text-default-body-medium">
          {toast().description}
        </Toast.Description>
      </div>
      {#if toast().action}
        <Toast.ActionTrigger class="toast__action text-emphasis-body-small">
          {toast().action?.label}
        </Toast.ActionTrigger>
      {/if}
      <Toast.CloseTrigger class="toast__close" aria-label="Dismiss">
        <Icon name={glyph("close")} size={20} />
      </Toast.CloseTrigger>
    </Toast.Root>
  {/snippet}
</Toaster>
