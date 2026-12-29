<!--
  A sign-in, sign-up, forgot-password, reset-password or one-time-code form,
  as one block with a `mode`: a card in the middle of the page, or a form
  beside a media panel. Slots: `logo`, `providers`, `terms`, `media` (`split`
  only), `error-message` and `success-message`.

  The block holds the values and validates them when the form submits: each
  error shows under its field, and focus moves to the first. It hands the
  caller the values only when every field is valid, and signs no one in
  itself: the caller does, and sets `status` as its request goes.

  A password or a code is never written into markup a server renders. React's
  AuthForm renders the same markup.
-->
<script setup lang="ts">
import { computed, onMounted, ref, useAttrs, useId, watch, type Component } from "vue";
import { Alert, Button, Card, Checkbox, Divider, Meter } from "@ui-organized/vue";
import {
  AUTH_LABELS,
  authFields,
  authFocusFallback,
  authInitialValues,
  authLinkedField,
  authShownValues,
  authStrengthLabel,
  authStrengthTone,
  authSubmission,
  blockAuthFormStyles,
  blockFocusedIn,
  blockRestoreFocus,
  cx,
  firstInvalidAuthField,
  isAuthSecret,
  validateAuth,
  type BlockAuthSubmission,
} from "@ui-organized/blocks-core";
import { useFieldErrors } from "../../internal/errors.js";
import { useFocusFallback } from "../../internal/focus.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { BlockHost } from "../../internal/BlockHost.js";
import BlockField from "../../internal/BlockField.vue";
import BlockHeader from "../../internal/BlockHeader.vue";
import BlockLink from "../../internal/BlockLink.vue";
import Section from "../Section/Section.vue";
import type { AuthField, AuthFormProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<AuthFormProps>(), {
  layout: "centered",
  headingLevel: 1,
  strengthLabel: AUTH_LABELS.strength,
  status: "idle",
  autoSubmit: true,
  mediaPosition: "end",
  fill: false,
  padding: "none",
  width: "full",
  as: "section",
});
const emit = defineEmits<{
  "update:values": [values: Record<string, string>];
  valuesChange: [values: Record<string, string>];
  authSubmit: [submission: BlockAuthSubmission];
  resend: [];
}>();
const slots = defineSlots<
  BlockSlots<{
    logo?: () => unknown;
    providers?: () => unknown;
    terms?: () => unknown;
    media?: () => unknown;
    "error-message"?: () => unknown;
    "success-message"?: () => unknown;
  }>
>();
useBlockSlots(["logo", "providers", "terms", "media", "error-message", "success-message"]);
const attrs = useAttrs();
const titleId = useId();

const busy = computed(() => props.status === "submitting");
const split = computed(() => props.layout === "split");

const fields = computed(() => authFields(props.mode, props.fields, props.labels) as AuthField[]);
const linked = computed(() => (props.fieldLink != null ? authLinkedField(fields.value) : null));
const codeField = computed(() => fields.value.find((field) => field.type === "code")?.name ?? null);

// A password or a code is shown only once mounted: a server's markup, and the
// first render that hydrates it, hold neither.
const mounted = ref(false);
onMounted(() => {
  mounted.value = true;
});

const ownValues = ref(authInitialValues(fields.value, props.defaultValues));
// Every field has a value, whatever the caller's record holds.
const current = computed(() =>
  props.values !== undefined
    ? authShownValues(fields.value, props.values, mounted.value)
    : authShownValues(fields.value, ownValues.value, true),
);

const hasRemember = computed(() => props.mode === "sign-in" && props.remember != null);
const remembered = ref(props.remember?.defaultChecked ?? false);

// The block's own errors, from its last submit, with the caller's over them.
const { shown, setOwn: setOwnErrors, answer } = useFieldErrors(() => props.errors);

// The fields the reader has changed: a code that arrives complete from the
// caller is not the reader finishing it, and submits nothing.
const touched = new Set<string>();

function change(name: string, value: string) {
  touched.add(name);
  const next = { ...current.value, [name]: value };
  if (props.values === undefined) ownValues.value = next;
  emit("update:values", next);
  emit("valuesChange", next);
  answer(name);
}

const form = ref<HTMLFormElement | null>(null);
function focusField(name: string) {
  const cell = [...(form.value?.querySelectorAll<HTMLElement>("[data-auth-field]") ?? [])].find(
    (el) => el.dataset.authField === name,
  );
  cell?.querySelector<HTMLElement>(".field__control, .pin-input__cell")?.focus();
}

// The caller disables "Send a new code" while its wait runs, with focus still
// on it: focus goes to the code's first box.
useFocusFallback(authFocusFallback);

// The field that had focus when the form was handed over. Every field is
// disabled while the caller's request runs, which drops focus on the page, so
// it gets focus back once the request is done (see below).
let sentFrom: HTMLElement | null = null;

/** Validate `now`, and hand it over if nothing is wrong. */
function send(now: Record<string, string>) {
  if (busy.value) return;
  const found = validateAuth(fields.value, now, props.messages);
  setOwnErrors(found);
  const first = firstInvalidAuthField(fields.value, found);
  if (first != null) {
    focusField(first);
    return;
  }
  sentFrom = blockFocusedIn(form.value) as HTMLElement | null;
  emit(
    "authSubmit",
    authSubmission(props.mode, fields.value, now, hasRemember.value ? remembered.value : undefined),
  );
}

// The state behind `current` may not have caught up with the last box yet, so
// the finished code is passed in.
function complete(name: string, value: string) {
  if (props.autoSubmit && touched.has(name)) send({ ...current.value, [name]: value });
}

// When the caller says it worked: focus on the message that says so, and the
// form's own passwords and codes forgotten. An error keeps what was typed,
// and once the request is done any other way, focus the disabled fields
// dropped on the page goes back to the field the form was sent from. A
// change, never the first render, and after the message is in the document.
const result = ref<HTMLDivElement | null>(null);
watch(
  () => props.status,
  (status, was) => {
    if (status === "submitting") return;
    const from = sentFrom;
    sentFrom = null;
    if (status !== "success") {
      if (was === "submitting") blockRestoreFocus(from);
      return;
    }
    const next = { ...ownValues.value };
    for (const field of fields.value) if (isAuthSecret(field)) next[field.name] = "";
    ownValues.value = next;
    touched.clear();
    result.value?.focus();
  },
  { flush: "post" },
);

const strengthOf = (field: AuthField) =>
  field.type === "password" && field.strength && props.passwordStrength != null
    ? props.passwordStrength
    : null;

// `centered` draws the panel as the library's Card; `split` as a plain div.
const panel = computed<{ is: Component; bind: Record<string, unknown> }>(() =>
  split.value ? { is: BlockHost, bind: { tag: "div" } } : { is: Card, bind: { padding: "none" } },
);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockAuthFormStyles({
      layout: props.layout,
      mode: props.mode,
      mediaPosition: props.mediaPosition,
      fill: props.fill,
    }),
    namedByCaller(attrs) ? {} : { "aria-labelledby": titleId },
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-auth-form__layout">
      <div class="block-auth-form__main">
        <component :is="panel.is" v-bind="panel.bind" class="block-auth-form__panel">
          <div class="block-auth-form__header">
            <div v-if="slots.logo" class="block-auth-form__logo"><slot name="logo" /></div>
            <BlockHeader
              :title-id="titleId"
              :align="split ? 'start' : 'center'"
              :title="title"
              :description="description"
              :heading-level="headingLevel"
            />
          </div>
          <!-- A success is news, said when there is a pause. -->
          <div
            v-if="status === 'success' && slots['success-message']"
            ref="result"
            class="block-auth-form__result"
            role="status"
            tabindex="-1"
          >
            <Alert variant="success"><slot name="success-message" /></Alert>
          </div>
          <template v-else>
            <form
              ref="form"
              class="block-auth-form__form"
              novalidate
              @submit.prevent="send(current)"
            >
              <div
                v-if="status === 'error' && slots['error-message']"
                class="block-auth-form__alert"
              >
                <Alert variant="error"><slot name="error-message" /></Alert>
              </div>
              <div class="block-auth-form__fields">
                <div
                  v-for="field in fields"
                  :key="field.name"
                  :class="
                    cx(
                      'block-auth-form__field',
                      `block-auth-form__field--${field.type ?? 'text'}`,
                      field.name === linked && 'block-auth-form__field--linked',
                    )
                  "
                  :data-auth-field="field.name"
                >
                  <BlockField
                    :field="field"
                    :value="current[field.name] ?? ''"
                    :error="shown[field.name]"
                    :disabled="busy"
                    @value-change="(value: string) => change(field.name, value)"
                    @value-complete="(value: string) => complete(field.name, value)"
                  />
                  <div
                    v-if="field.name === linked && fieldLink != null"
                    class="block-auth-form__field-link"
                  >
                    <BlockLink :link="fieldLink" :link-as="linkAs" intent="link" />
                  </div>
                  <div
                    v-if="strengthOf(field) != null"
                    class="block-auth-form__strength"
                    :data-score="strengthOf(field)!.score"
                  >
                    <Meter
                      :value="strengthOf(field)!.score"
                      :max="4"
                      size="sm"
                      :variant="authStrengthTone(strengthOf(field)!.score)"
                      :aria-label="authStrengthLabel(strengthOf(field)!, strengthLabel)"
                    />
                    <!-- The meter's name says the word already. -->
                    <p
                      class="block-auth-form__strength-label text-default-body-small"
                      aria-hidden="true"
                    >
                      {{ strengthOf(field)!.label }}
                    </p>
                  </div>
                  <div
                    v-if="mode === 'verify' && resend != null && field.name === codeField"
                    class="block-auth-form__resend"
                  >
                    <Button
                      type="button"
                      intent="link"
                      :disabled="resend.disabled || busy"
                      @click="emit('resend')"
                      >{{ resend.label }}</Button
                    >
                    <p
                      v-if="resend.note != null"
                      class="block-auth-form__resend-note text-default-body-small"
                    >
                      {{ resend.note }}
                    </p>
                  </div>
                </div>
              </div>
              <div v-if="hasRemember && remember != null" class="block-auth-form__remember">
                <Checkbox
                  name="remember"
                  :label="remember.label"
                  :checked="remembered"
                  :disabled="busy"
                  @checked-change="(checked: boolean) => (remembered = checked)"
                />
              </div>
              <div class="block-auth-form__submit">
                <Button type="submit" :loading="busy">{{ submitLabel }}</Button>
              </div>
              <div v-if="slots.terms" class="block-auth-form__terms text-default-body-small">
                <slot name="terms" />
              </div>
            </form>
            <div v-if="slots.providers" class="block-auth-form__providers">
              <Divider v-if="providersLabel != null">{{ providersLabel }}</Divider>
              <Divider v-else />
              <div class="block-auth-form__providers-list"><slot name="providers" /></div>
            </div>
          </template>
          <p v-if="footerLink != null" class="block-auth-form__footer text-default-body-medium">
            <span v-if="footerLink.text != null" class="block-auth-form__footer-text">{{
              footerLink.text
            }}</span>
            <BlockLink :link="footerLink.link" :link-as="linkAs" intent="link" />
          </p>
        </component>
      </div>
      <div v-if="split && slots.media" class="block-auth-form__media"><slot name="media" /></div>
    </div>
  </Section>
</template>
