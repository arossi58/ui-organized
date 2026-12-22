<!--
  A checkout: a form in titled groups, and the order it pays for beside or
  over it. Slots: `actions`, `summary-note`, `terms`, `error-message`, and
  `section-content`, scoped with `{ section, index }`, for each section that
  has neither fields nor choices.

  Each group is a fieldset of Contact's fields, of radio cards, or of the
  caller's own content, which is where a payment provider's element goes: the
  block draws no card field and takes no payment. It holds the values and
  validates them when the form submits: each error shows under its control,
  and focus moves to the first. It hands the caller the values only when every
  control is valid, and the caller sets `status` as its request goes. React's
  Checkout renders the same markup.
-->
<script setup lang="ts">
import { computed, ref, useAttrs, useId } from "vue";
import { Alert, Button, RadioCardGroup } from "@ui-organized/vue";
import {
  CART_LABELS,
  CHECKOUT_LABELS,
  blockCheckoutStyles,
  checkoutChoiceLabel,
  checkoutInitialValues,
  checkoutSectionFields,
  checkoutSubmission,
  cx,
  filterCountLabel,
  firstInvalidCheckoutField,
  validateCheckout,
} from "@ui-organized/blocks-core";
import { useFieldErrors } from "../../internal/errors.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { BlockHost } from "../../internal/BlockHost.js";
import BlockField from "../../internal/BlockField.vue";
import BlockHeader from "../../internal/BlockHeader.vue";
import BlockLink from "../../internal/BlockLink.vue";
import OrderSummary from "../../internal/OrderSummary.vue";
import ProductPrice from "../../internal/ProductPrice.vue";
import Section from "../Section/Section.vue";
import type {
  BlockHeadingLevel,
  CheckoutLine,
  CheckoutProps,
  CheckoutSection,
} from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<CheckoutProps>(), {
  headingLevel: 1,
  layout: "split",
  status: "idle",
  lineQuantityLabel: CHECKOUT_LABELS.lineQuantity,
  choiceLabel: CHECKOUT_LABELS.choice,
  compareAtLabel: CART_LABELS.compareAt,
  priceLabel: CART_LABELS.price,
  as: "section",
});
const emit = defineEmits<{
  "update:values": [values: Record<string, string>];
  valuesChange: [values: Record<string, string>];
  checkoutSubmit: [values: Record<string, string>];
}>();
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    "summary-note"?: () => unknown;
    terms?: () => unknown;
    "error-message"?: () => unknown;
    "section-content"?: (scope: { section: CheckoutSection; index: number }) => unknown;
  }>
>();
useBlockSlots(["actions", "summary-note", "terms", "error-message", "section-content"]);
const attrs = useAttrs();
const titleId = useId();
const summaryId = useId();

const hasTitle = computed(() => props.title != null);
// One level under the section's title, or the section's own level without one.
const summaryLevel = computed(
  () =>
    (hasTitle.value
      ? Math.min(props.headingLevel + 1, 6)
      : props.headingLevel) as BlockHeadingLevel,
);
const busy = computed(() => props.status === "submitting");

const ownValues = ref(checkoutInitialValues(props.sections, props.defaultValues));
// Every control has a value, whatever the caller's record holds.
const current = computed(() =>
  checkoutInitialValues(props.sections, props.values ?? ownValues.value),
);

// The block's own errors, from its last submit, with the caller's over them.
const { shown, setOwn: setOwnErrors, answer } = useFieldErrors(() => props.errors);

function change(name: string, value: string) {
  const next = { ...current.value, [name]: value };
  if (props.values === undefined) ownValues.value = next;
  emit("update:values", next);
  emit("valuesChange", next);
  answer(name);
}

const form = ref<HTMLFormElement | null>(null);
function focusControl(name: string) {
  const cell = [...(form.value?.querySelectorAll<HTMLElement>("[data-checkout-field]") ?? [])].find(
    (el) => el.dataset.checkoutField === name,
  );
  cell
    ?.querySelector<HTMLElement>(
      '.field__control, .select-field__trigger, input[type="radio"]:not(:disabled)',
    )
    ?.focus();
}

function submit() {
  if (busy.value) return;
  const found = validateCheckout(props.sections, current.value, props.messages);
  setOwnErrors(found);
  const first = firstInvalidCheckoutField(props.sections, found);
  if (first != null) {
    focusControl(first);
    return;
  }
  emit("checkoutSubmit", checkoutSubmission(props.sections, current.value));
}

const choices = (section: CheckoutSection) =>
  (section.choices ?? []).map((choice) => ({
    value: choice.value,
    label: checkoutChoiceLabel(choice, props.choiceLabel),
    description: choice.description,
    disabled: choice.disabled,
  }));

const linked = (line: CheckoutLine) =>
  line.href != null || (props.linkAs != null && line.to !== undefined);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockCheckoutStyles({ layout: props.layout }),
    hasTitle.value && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-checkout__layout">
      <BlockHeader
        v-if="title != null"
        :title-id="titleId"
        :title="title"
        :description="description"
        :heading-level="headingLevel"
      >
        <template v-if="slots.actions" #actions><slot name="actions" /></template>
      </BlockHeader>
      <div class="block-checkout__body">
        <div class="block-checkout__summary" role="group" :aria-labelledby="summaryId">
          <BlockHost
            :id="summaryId"
            :tag="`h${summaryLevel}`"
            class="block-checkout__summary-title text-strong-heading-small"
            >{{ summaryTitle }}</BlockHost
          >
          <ul v-if="lines != null && lines.length > 0" class="block-checkout__lines">
            <li v-for="line in lines" :key="line.id" class="block-checkout__line">
              <div v-if="line.image != null" class="block-checkout__media">
                <img
                  class="block-checkout__image"
                  :src="line.image.src"
                  :alt="line.image.alt"
                  :width="line.image.width"
                  :height="line.image.height"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div class="block-checkout__text">
                <p class="block-checkout__line-title text-emphasis-body-medium">
                  <BlockLink
                    v-if="linked(line)"
                    class="block-checkout__link"
                    :link="{ label: line.title, href: line.href, to: line.to }"
                    :link-as="linkAs"
                  /><template v-else>{{ line.title }}</template>
                </p>
                <p
                  v-if="line.description != null"
                  class="block-checkout__line-description text-default-body-small"
                >
                  {{ line.description }}
                </p>
                <p class="block-checkout__line-quantity text-default-body-small">
                  {{ filterCountLabel(lineQuantityLabel, line.quantity) }}
                </p>
                <p
                  v-if="line.note != null"
                  class="block-checkout__line-note text-default-body-small"
                >
                  {{ line.note }}
                </p>
              </div>
              <p v-if="line.total != null" class="block-checkout__money text-emphasis-body-medium">
                {{ line.total }}
              </p>
              <ProductPrice
                v-else
                :price="line.price"
                size="sm"
                class="block-checkout__money text-emphasis-body-medium"
                :price-label="priceLabel"
                :compare-at-label="compareAtLabel"
              />
            </li>
          </ul>
          <div v-if="slots['summary-note']" class="block-checkout__summary-note">
            <slot name="summary-note" />
          </div>
          <OrderSummary :summary="summary" />
        </div>
        <form ref="form" class="block-checkout__form" novalidate @submit.prevent="submit">
          <fieldset
            v-for="(section, index) in sections"
            :key="section.id"
            class="block-checkout__section"
            :data-checkout-section="section.id"
          >
            <legend class="block-checkout__legend text-strong-heading-small">
              {{ section.title }}
            </legend>
            <p
              v-if="section.description != null"
              class="block-checkout__section-description text-default-body-medium"
            >
              {{ section.description }}
            </p>
            <div v-if="section.fields != null" class="block-checkout__fields">
              <div
                v-for="field in checkoutSectionFields(sections, index)"
                :key="field.name"
                :class="
                  cx(
                    'block-checkout__field',
                    `block-checkout__field--${field.width === 'half' ? 'half' : 'full'}`,
                  )
                "
                :data-checkout-field="field.name"
              >
                <BlockField
                  :field="field"
                  :value="current[field.name] ?? ''"
                  :error="shown[field.name]"
                  @value-change="(value: string) => change(field.name, value)"
                />
              </div>
            </div>
            <div
              v-else-if="section.choices != null"
              class="block-checkout__choices"
              :data-checkout-field="section.name"
            >
              <RadioCardGroup
                :name="section.name"
                :options="choices(section)"
                :model-value="current[section.name ?? ''] ?? ''"
                :error="shown[section.name ?? '']"
                @value-change="(value: string) => change(section.name ?? '', value)"
              />
            </div>
            <div v-else class="block-checkout__content">
              <slot name="section-content" :section="section" :index="index" />
            </div>
          </fieldset>
          <div v-if="slots.terms" class="block-checkout__terms"><slot name="terms" /></div>
          <div v-if="status === 'error' && slots['error-message']" class="block-checkout__alert">
            <Alert variant="error"><slot name="error-message" /></Alert>
          </div>
          <div class="block-checkout__submit">
            <Button type="submit" size="lg" :loading="busy">{{ submitLabel }}</Button>
          </div>
        </form>
      </div>
    </div>
  </Section>
</template>
