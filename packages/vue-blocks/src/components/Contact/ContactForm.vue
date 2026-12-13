<!--
  The form Contact and ContactDialog share: it holds the values, validates
  them on submit, shows what is wrong under each field, and hands the caller a
  submission only when nothing is. Slots: `captcha`, `note`, `success-message`
  and `error-message`.

  Sending is the caller's, and `status` is how it says where that is. React's
  ContactForm renders the same markup.
-->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { Alert, Button, Input, SegmentedControl, Select, TextArea } from "@ui-organized/vue";
import {
  contactFields,
  contactFirstInvalid,
  contactInitialValues,
  contactSubmission,
  cx,
  mergeContactErrors,
  resolveContactTopic,
  validateContact,
} from "@ui-organized/blocks-core";
import type { BlockContactSubmission, ContactField, ContactFormProps } from "../../types.js";

const props = withDefaults(defineProps<ContactFormProps & { submitLabel?: string }>(), {
  status: "idle",
});
const emit = defineEmits<{
  topicChange: [topic: string];
  contactSubmit: [submission: BlockContactSubmission];
}>();
const slots = defineSlots<{
  captcha?: () => unknown;
  note?: () => unknown;
  "success-message"?: () => unknown;
  "error-message"?: () => unknown;
}>();

/** The caller's errors as a value, so a new object with the same errors is not news. */
const errorsKey = (errors: Record<string, string> | undefined) =>
  JSON.stringify(Object.entries(errors ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

const drawn = computed(() => contactFields(props.fields, props.topics));
const busy = computed(() => props.status === "submitting");

const values = ref(contactInitialValues(drawn.value, props.topics));
const valueOf = (field: ContactField) => values.value[field.name] ?? field.defaultValue ?? "";

const ownTopic = ref(props.defaultTopic);
const chosen = computed(() =>
  resolveContactTopic(props.topics, props.topic !== undefined ? props.topic : ownTopic.value),
);
const options = computed(() => props.topics?.options ?? []);

// The block's own errors, from its last submit, and which of the caller's
// the reader has since answered by changing the field.
const ownErrors = ref<Record<string, string>>({});
const callerKey = computed(() => errorsKey(props.errors));
const dismissed = ref<{ key: string; names: string[] }>({ key: callerKey.value, names: [] });
const shown = computed(() =>
  mergeContactErrors(
    ownErrors.value,
    props.errors,
    dismissed.value.key === callerKey.value ? dismissed.value.names : [],
  ),
);

const form = ref<HTMLFormElement | null>(null);
const alert = ref<HTMLDivElement | null>(null);
const trap = ref<HTMLInputElement | null>(null);

// Counted from mount, and only once mounted: a server render has no clock
// the browser would agree with.
let mountedAt: number | null = null;
onMounted(() => {
  mountedAt = Date.now();
});

function change(name: string, value: string) {
  values.value = { ...values.value, [name]: value };
  if (name in ownErrors.value) {
    const { [name]: _cleared, ...rest } = ownErrors.value;
    ownErrors.value = rest;
  }
  const names = dismissed.value.key === callerKey.value ? dismissed.value.names : [];
  if (!(names.includes(name) && dismissed.value.key === callerKey.value)) {
    dismissed.value = { key: callerKey.value, names: [...names, name] };
  }
}

function chooseTopic(next: string) {
  if (next === chosen.value) return;
  if (props.topic === undefined) ownTopic.value = next;
  emit("topicChange", next);
}
function onTopicValue(next: string) {
  const option = options.value[Number(next)];
  if (option) chooseTopic(option.value);
}

function focusField(name: string) {
  const cell = [...(form.value?.querySelectorAll<HTMLElement>("[data-contact-field]") ?? [])]
    .filter((el) => el.dataset.contactField === name)
    .at(0);
  cell?.querySelector<HTMLElement>(".field__control, .select-field__trigger")?.focus();
}

function submit() {
  if (busy.value) return;
  const current = Object.fromEntries(drawn.value.map((field) => [field.name, valueOf(field)]));
  const found = validateContact(drawn.value, current, props.messages);
  ownErrors.value = found;
  const first = contactFirstInvalid(drawn.value, found);
  if (first != null) {
    focusField(first);
    return;
  }
  emit(
    "contactSubmit",
    contactSubmission(drawn.value, props.topics, current, chosen.value, {
      trapped: props.honeypot != null && (trap.value?.value ?? "") !== "",
      elapsedMs: mountedAt == null ? 0 : Date.now() - mountedAt,
    }),
  );
}

// When the caller says it was sent: back to the values the form began with,
// and focus on the message that says so. An error keeps what was typed. A
// change, never the first render, and after the Alert is in the document.
watch(
  () => props.status,
  (status) => {
    if (status !== "success") return;
    values.value = contactInitialValues(drawn.value, props.topics);
    ownErrors.value = {};
    ownTopic.value = props.defaultTopic;
    if (trap.value) trap.value.value = "";
    alert.value?.focus();
  },
  { flush: "post" },
);

// The Alert a status shows, when it has a title or a body to show. Read at
// render, not cached: whether a slot is given isn't reactive.
const kind = computed(() =>
  props.status === "success" || props.status === "error" ? props.status : null,
);
const alertTitle = computed(() =>
  kind.value === "success" ? props.successTitle : props.errorTitle,
);
const alertSlot = computed(() => `${kind.value ?? "error"}-message` as const);

const topicItems = computed(() =>
  options.value.map((option, index) => ({ value: String(index), label: option.label })),
);
const topicValue = computed(() =>
  String(options.value.findIndex((option) => option.value === chosen.value)),
);

/** What every control is given, whichever it is. */
const shared = (field: ContactField) => ({
  label: field.label,
  helperText: field.description,
  error: shown.value[field.name],
  required: field.required,
  name: field.name,
  placeholder: field.placeholder,
  disabled: busy.value,
});
</script>

<template>
  <form ref="form" class="block-contact__form" novalidate @submit.prevent="submit">
    <!-- A success is news, said when there is a pause; the Alert inside an
         error says its own, at once. -->
    <div
      v-if="kind != null && (alertTitle != null || slots[alertSlot])"
      ref="alert"
      class="block-contact__alert"
      :role="kind === 'success' ? 'status' : undefined"
      tabindex="-1"
    >
      <Alert :variant="kind" :title="alertTitle"><slot :name="alertSlot" /></Alert>
    </div>
    <div v-if="topics != null && options.length > 0" class="block-contact__topics">
      <SegmentedControl
        :aria-label="topics.label"
        :disabled="busy"
        :items="topicItems"
        :model-value="topicValue"
        @value-change="onTopicValue"
      />
    </div>
    <div class="block-contact__fields">
      <div
        v-for="field in drawn"
        :key="field.name"
        :class="
          cx(
            'block-contact__field',
            `block-contact__field--${field.width === 'half' ? 'half' : 'full'}`,
          )
        "
        :data-contact-field="field.name"
      >
        <Select
          v-if="field.type === 'select'"
          v-bind="shared(field)"
          :options="field.options ?? []"
          :model-value="valueOf(field)"
          @value-change="(value: string) => change(field.name, value)"
        />
        <TextArea
          v-else-if="field.type === 'textarea'"
          v-bind="shared(field)"
          resize="vertical"
          :autocomplete="field.autoComplete"
          :model-value="valueOf(field)"
          @update:model-value="(value: string) => change(field.name, value)"
        />
        <Input
          v-else
          v-bind="shared(field)"
          :type="field.type ?? 'text'"
          :autocomplete="field.autoComplete"
          :model-value="valueOf(field)"
          @update:model-value="(value: string) => change(field.name, value)"
        />
      </div>
    </div>
    <div v-if="honeypot != null" class="block-contact__trap" aria-hidden="true">
      <input ref="trap" type="text" :name="honeypot" tabindex="-1" autocomplete="off" value="" />
    </div>
    <div v-if="slots.captcha" class="block-contact__captcha"><slot name="captcha" /></div>
    <div class="block-contact__submit">
      <Button type="submit" :loading="busy">{{ submitLabel }}</Button>
    </div>
    <div v-if="slots.note" class="block-contact__note text-default-body-small">
      <slot name="note" />
    </div>
  </form>
</template>
