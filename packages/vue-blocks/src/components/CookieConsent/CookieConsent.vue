<!--
  Asks a visitor which cookies a site may set: a strip that doesn't block the
  page, with the switches behind its customize button, or a modal dialog with
  the switches in it. Slot: `message`.

  Reject and accept are the same Button at the same size, in two equal
  columns, so refusing is never harder than agreeing. A required category's
  switch is on and disabled. The block holds the switches' state, hands every
  choice to `consentSave` and then closes itself; it sets no cookie and stores
  nothing, which is the caller's. Closed, it renders nothing. An open banner's
  server markup is the banner itself; the `dialog` variant renders once the
  page has loaded. React's CookieConsent renders the same markup.
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useAttrs } from "vue";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@ui-organized/vue";
import {
  blockCookieConsentStyles,
  consentAll,
  consentDefaults,
  consentEquals,
  consentToggle,
  hasOptionalConsent,
  returnGalleryFocus,
} from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import ConsentCategories from "./ConsentCategories.vue";
import type { Consent, ConsentSource, CookieConsentProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["message"]);
// `open` defaults to undefined: Vue casts an absent Boolean prop to false,
// which would read as controlled and closed.
const props = withDefaults(defineProps<CookieConsentProps>(), {
  variant: "banner",
  open: undefined,
  defaultOpen: true,
  regionLabel: "Cookie consent",
  as: "div",
});
const emit = defineEmits<{
  "update:open": [open: boolean];
  openChange: [open: boolean];
  "update:consent": [consent: Consent];
  consentChange: [consent: Consent];
  consentSave: [consent: Consent, source: ConsentSource];
}>();
defineSlots<{ message?: () => unknown }>();
const attrs = useAttrs();

const openState = ref(props.defaultOpen);
const consentState = ref<Consent | undefined>(props.defaultConsent);
// The banner's preferences dialog: whether it is open, its customize button,
// and what had focus when it opened (the button, or in Safari, which never
// focuses a clicked button, whatever had it before).
const customizing = ref(false);
let customize: HTMLButtonElement | null = null;
let focused: Element | null = null;
let cancelFocus: (() => void) | undefined;
onBeforeUnmount(() => cancelFocus?.());
// The `dialog` variant waits for the page: a modal dialog can't trap focus
// or hide the page behind it in server markup, so the server renders none.
const mounted = ref(false);
onMounted(() => {
  mounted.value = true;
});

const showing = computed(
  () => (props.open ?? openState.value) && (props.variant !== "dialog" || mounted.value),
);
const current = computed(() =>
  consentDefaults(props.categories, props.consent ?? consentState.value),
);
const optional = computed(() => hasOptionalConsent(props.categories));

function change(next: Consent) {
  if (props.consent === undefined) consentState.value = next;
  emit("update:consent", next);
  emit("consentChange", next);
}
const toggle = (id: string, allowed: boolean) =>
  change(consentToggle(props.categories, current.value, id, allowed));

function save(source: ConsentSource) {
  const next =
    source === "save" ? current.value : consentAll(props.categories, source === "accept");
  if (!consentEquals(props.categories, next, current.value)) change(next);
  emit("consentSave", next, source);
  cancelFocus?.();
  customizing.value = false;
  if (props.open === undefined) openState.value = false;
  emit("update:open", false);
  emit("openChange", false);
}

function openPreferences(event: MouseEvent) {
  cancelFocus?.();
  customize = event.currentTarget as HTMLButtonElement;
  focused = customize.ownerDocument.activeElement;
  customizing.value = true;
}
// Closed without saving: back to the banner, focus on the customize button.
function closePreferences() {
  customizing.value = false;
  if (customize) cancelFocus = returnGalleryFocus(customize, [customize, focused]);
}

const className = computed(() => blockCookieConsentStyles({ variant: props.variant }));
const bannerHost = computed(() =>
  hostAttrs(attrs, className.value, {
    role: "region",
    ...(namedByCaller(attrs) ? {} : { "aria-label": props.regionLabel }),
  }),
);
const dialogHost = computed(() => hostAttrs(attrs, className.value));
</script>

<template>
  <template v-if="showing">
    <!-- Controlled and never told to close: Escape and a click outside ask,
         and nothing answers. Only a choice closes it. -->
    <Dialog v-if="variant === 'dialog'" open>
      <DialogContent
        :show-close="false"
        class="block-cookie-consent__dialog"
        :aria-label="title != null ? undefined : regionLabel"
      >
        <BlockHost :tag="as" v-bind="dialogHost">
          <div class="block-cookie-consent__text">
            <DialogTitle v-if="title != null" class="block-cookie-consent__title">{{
              title
            }}</DialogTitle>
            <DialogDescription class="block-cookie-consent__message"
              ><slot name="message"
            /></DialogDescription>
          </div>
          <ConsentCategories
            v-if="categories.length > 0"
            :categories="categories"
            :consent="current"
            @toggle="toggle"
          />
          <DialogFooter class="block-cookie-consent__actions">
            <Button
              v-if="optional && saveLabel != null"
              intent="tertiary"
              class="block-cookie-consent__more"
              @click="save('save')"
              >{{ saveLabel }}</Button
            >
            <!-- The same Button twice, in two equal columns. -->
            <div class="block-cookie-consent__choices">
              <Button intent="primary" @click="save('reject')">{{ rejectLabel }}</Button>
              <Button intent="primary" @click="save('accept')">{{ acceptLabel }}</Button>
            </div>
          </DialogFooter>
        </BlockHost>
      </DialogContent>
    </Dialog>
    <BlockHost v-else :tag="as" v-bind="bannerHost">
      <div class="block-cookie-consent__panel">
        <div class="block-cookie-consent__layout">
          <div class="block-cookie-consent__text">
            <p v-if="title != null" class="block-cookie-consent__title text-strong-body-large">
              {{ title }}
            </p>
            <div class="block-cookie-consent__message text-default-body-medium">
              <slot name="message" />
            </div>
          </div>
          <div class="block-cookie-consent__actions">
            <Button
              v-if="optional && customizeLabel != null"
              intent="tertiary"
              class="block-cookie-consent__more"
              aria-haspopup="dialog"
              @click="openPreferences"
              >{{ customizeLabel }}</Button
            >
            <div class="block-cookie-consent__choices">
              <Button intent="primary" @click="save('reject')">{{ rejectLabel }}</Button>
              <Button intent="primary" @click="save('accept')">{{ acceptLabel }}</Button>
            </div>
          </div>
        </div>
      </div>
      <Dialog
        v-if="customizing && optional"
        open
        @open-change="(next: boolean) => !next && closePreferences()"
      >
        <DialogContent
          class="block-cookie-consent__dialog block-cookie-consent__preferences"
          :aria-label="preferencesTitle != null ? undefined : regionLabel"
        >
          <DialogTitle v-if="preferencesTitle != null">{{ preferencesTitle }}</DialogTitle>
          <ConsentCategories
            v-if="categories.length > 0"
            :categories="categories"
            :consent="current"
            @toggle="toggle"
          />
          <DialogFooter class="block-cookie-consent__actions">
            <Button intent="primary" @click="save('save')">{{ saveLabel }}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </BlockHost>
  </template>
</template>
