<!--
  Wrap your app once. Trigger toasts imperatively with the manager:

      import { useToastManager } from "@ui-organized/vue";
      const toast = useToastManager();
      toast.add({ title: "Saved", description: "Your changes are live.", type: "success" });
-->
<script setup lang="ts">
import { DEFAULT_LOCALE, LocaleProvider, Toast, Toaster, useLocaleContext } from "@ark-ui/vue";
import { localeForDirection, toastStyles } from "@ui-organized/core";
import Icon from "../Icon/Icon.vue";
import { STATUS_ICON, resolveStatus, toaster } from "./toaster.js";
import "@ui-organized/core/components/Toast/Toast.css";
import { glyph } from "../../icons/glyph.js";

// zag resolves "bottom-end" to a physical corner from the machine's direction,
// then places it with logical insets, which turns it round a second time under
// rtl. So the machine always runs left to right, where "end" is the right, and
// the viewport carries the real direction: its inset-inline-end is then the
// right in ltr and the left in rtl. Each toast gets the caller's locale back.
const outer = useLocaleContext(DEFAULT_LOCALE);
</script>

<template>
  <slot />
  <LocaleProvider :locale="localeForDirection(outer.locale, 'ltr')">
    <Toaster v-slot="toast" :toaster="toaster" class="toast__viewport" :dir="outer.dir">
      <LocaleProvider :locale="outer.locale">
        <Toast.Root :class="toastStyles({ status: resolveStatus(toast.type) })">
          <span class="toast__icon">
            <Icon :name="glyph(STATUS_ICON[resolveStatus(toast.type)])" :size="20" />
          </span>
          <div class="toast__content">
            <Toast.Title class="toast__title text-strong-body-medium">{{ toast.title }}</Toast.Title>
            <Toast.Description class="toast__description text-default-body-medium">
              {{ toast.description }}
            </Toast.Description>
          </div>
          <Toast.ActionTrigger
            v-if="toast.action"
            class="toast__action text-emphasis-body-small"
          >
            {{ toast.action?.label }}
          </Toast.ActionTrigger>
          <Toast.CloseTrigger class="toast__close" aria-label="Dismiss">
            <Icon :name="glyph('close')" :size="20" />
          </Toast.CloseTrigger>
        </Toast.Root>
      </LocaleProvider>
    </Toaster>
  </LocaleProvider>
</template>
