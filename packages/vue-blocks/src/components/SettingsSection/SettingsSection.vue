<!--
  One titled group of settings: a heading and a line of context beside or
  above the caller's controls, and a footer that knows whether there are
  unsaved changes. Slots: the default slot (the controls), `actions` and
  `footer`.

  The block draws no fields and saves nothing. The caller says where the save
  is with `status`, and hears a press of save through `settingsSave`.

  Not a section band: it has no tone, padding or width of its own, and sits in
  whatever column the page gives it. React's SettingsSection renders the same
  markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId, type Component } from "vue";
import { Button, Card } from "@ui-organized/vue";
import {
  blockSettingsSectionStyles,
  settingsCanSave,
  settingsFocusFallback,
  settingsHasSave,
  settingsInCard,
  settingsResetDisabled,
  settingsSaveDisabled,
  settingsSaving,
  settingsStatusLines,
} from "@ui-organized/blocks-core";
import { useFocusFallback } from "../../internal/focus.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { BlockHost } from "../../internal/BlockHost.js";
import type { SettingsSectionProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<SettingsSectionProps>(), {
  headingLevel: 2,
  variant: "default",
  layout: "side",
  status: "idle",
  form: false,
  as: "section",
});
const emit = defineEmits<{ settingsSave: []; settingsReset: [] }>();
const slots = defineSlots<{
  default?: () => unknown;
  actions?: () => unknown;
  footer?: () => unknown;
}>();
useBlockSlots(["default", "actions", "footer"]);
const attrs = useAttrs();
const titleId = useId();

const saves = computed(() => settingsHasSave(props.variant, props.saveLabel != null));
const lines = computed(() => settingsStatusLines(props.status, props.statusMessages));
// Reset disables itself once the caller has put the values back (`idle`), with
// focus still on it: focus goes to the section's first control.
useFocusFallback(settingsFocusFallback);

function save() {
  if (settingsCanSave(props.status)) emit("settingsSave");
}
function submit(event: Event) {
  event.preventDefault();
  save();
}
// In a form the button submits it, and the form reports the save.
function onSaveClick() {
  if (!props.form) save();
}

// `card` and `danger` draw the layout as the library's Card.
const layoutHost = computed<{ is: Component; bind: Record<string, unknown> }>(() =>
  settingsInCard(props.variant)
    ? { is: Card, bind: { padding: "none" } }
    : { is: BlockHost, bind: { tag: "div" } },
);
const mainAttrs = computed<Record<string, unknown>>(() =>
  props.form ? { novalidate: "", onSubmit: submit } : {},
);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockSettingsSectionStyles({ variant: props.variant, layout: props.layout }),
    namedByCaller(attrs) ? {} : { "aria-labelledby": titleId },
  ),
);
</script>

<template>
  <BlockHost :tag="as" v-bind="host">
    <component :is="layoutHost.is" v-bind="layoutHost.bind" class="block-settings-section__layout">
      <div class="block-settings-section__header">
        <div class="block-settings-section__heading">
          <BlockHost
            :id="titleId"
            :tag="`h${headingLevel}`"
            class="block-settings-section__title text-strong-heading-small"
            >{{ title }}</BlockHost
          >
          <p
            v-if="description != null"
            class="block-settings-section__description text-default-body-medium"
          >
            {{ description }}
          </p>
        </div>
        <div v-if="slots.actions" class="block-settings-section__actions">
          <slot name="actions" />
        </div>
      </div>
      <BlockHost
        :tag="form ? 'form' : 'div'"
        v-bind="mainAttrs"
        class="block-settings-section__main"
      >
        <div v-if="slots.default" class="block-settings-section__controls"><slot /></div>
        <div v-if="saves || slots.footer" class="block-settings-section__footer">
          <div class="block-settings-section__note">
            <div
              v-if="slots.footer"
              class="block-settings-section__footer-content text-default-body-small"
            >
              <slot name="footer" />
            </div>
            <!-- Both are there from the start and empty until they have a
                 line, so the line is announced when it arrives. -->
            <template v-if="saves">
              <p class="block-settings-section__status text-default-body-small" role="status">
                {{ lines.polite }}
              </p>
              <p
                class="block-settings-section__status block-settings-section__status--error text-default-body-small"
                role="alert"
              >
                {{ lines.assertive }}
              </p>
            </template>
          </div>
          <div v-if="saves" class="block-settings-section__buttons">
            <Button
              v-if="resetLabel != null"
              type="button"
              intent="secondary"
              :disabled="settingsResetDisabled(status)"
              @click="emit('settingsReset')"
              >{{ resetLabel }}</Button
            >
            <Button
              :type="form ? 'submit' : 'button'"
              :disabled="settingsSaveDisabled(status)"
              :loading="settingsSaving(status)"
              @click="onSaveClick"
              >{{ saveLabel }}</Button
            >
          </div>
        </div>
      </BlockHost>
    </component>
  </BlockHost>
</template>
