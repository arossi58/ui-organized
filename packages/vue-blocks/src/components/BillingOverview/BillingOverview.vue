<!--
  A summary of an account's billing: the plan it is on, what it has used of
  each allowance, how it pays and what is due next, with the page's own table
  of past invoices under them. Slots: `actions`, `notice`, `plan-actions`,
  `payment-actions` and `invoices`.

  Display only. It holds no account and calls nothing: every amount and date
  is the text it is given, and changing the plan or the card is the caller's
  button in a slot. The payment method is a line of text, never a field and
  never a number in full.

  Each usage meter is named by its label and sits beside the same figure in
  words. A meter at or over its allowance is full and in the caution colour;
  one without an allowance is text alone. React's BillingOverview renders the
  same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { Card, Icon, internalGlyph as glyph, Meter, Tag } from "@ui-organized/vue";
import {
  billingCardHeadingLevel,
  billingColumns,
  blockBillingOverviewStyles,
  usageMeterKey,
  usageMeterPercent,
  usageMeterTone,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { BlockHost } from "../../internal/BlockHost.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import OrderSummary from "../../internal/OrderSummary.vue";
import Section from "../Section/Section.vue";
import type { BillingOverviewProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<BillingOverviewProps>(), {
  headingLevel: 2,
  padding: "none",
  width: "full",
  as: "section",
});
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    notice?: () => unknown;
    "plan-actions"?: () => unknown;
    "payment-actions"?: () => unknown;
    invoices?: () => unknown;
  }>
>();
useBlockSlots(["actions", "notice", "plan-actions", "payment-actions", "invoices"]);
const attrs = useAttrs();
const titleId = useId();

const hasTitle = computed(() => props.title != null);
const cardTag = computed(() => `h${billingCardHeadingLevel(props.headingLevel, hasTitle.value)}`);
const check = glyph("check");

// Whether a slot is given isn't reactive, so these are read at render.
const hasPayment = () => props.paymentMethod != null || !!slots["payment-actions"];
const hasAside = () => hasPayment() || props.upcoming != null;

const host = () =>
  hostAttrs(
    attrs,
    blockBillingOverviewStyles({ columns: billingColumns(props.columns, hasAside()) }),
    hasTitle.value && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  );
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host()">
    <div class="block-billing-overview__layout">
      <BlockHeader
        v-if="title != null"
        :title-id="titleId"
        :title="title"
        :description="description"
        :heading-level="headingLevel"
      >
        <template v-if="slots.actions" #actions><slot name="actions" /></template>
      </BlockHeader>
      <div v-if="slots.notice" class="block-billing-overview__notice"><slot name="notice" /></div>
      <div class="block-billing-overview__grid">
        <div class="block-billing-overview__column">
          <Card padding="none" class="block-billing-overview__card block-billing-overview__plan">
            <div class="block-billing-overview__plan-head">
              <div class="block-billing-overview__plan-text">
                <div class="block-billing-overview__plan-title">
                  <BlockHost
                    :tag="cardTag"
                    class="block-billing-overview__plan-name text-strong-heading-small"
                    >{{ plan.name }}</BlockHost
                  >
                  <Tag
                    v-if="plan.badge != null"
                    :variant="plan.badgeTone ?? 'neutral'"
                    appearance="subtle"
                    size="sm"
                    >{{ plan.badge }}</Tag
                  >
                </div>
                <p
                  v-if="plan.description != null"
                  class="block-billing-overview__plan-description text-default-body-medium"
                >
                  {{ plan.description }}
                </p>
              </div>
              <p v-if="plan.price != null" class="block-billing-overview__price">
                <span class="block-billing-overview__amount text-heavy-heading-medium">{{
                  plan.price
                }}</span>
                <span
                  v-if="plan.period != null"
                  class="block-billing-overview__period text-default-body-medium"
                  >{{ plan.period }}</span
                >
              </p>
            </div>
            <ul
              v-if="plan.features != null && plan.features.length > 0"
              class="block-billing-overview__features text-default-body-medium"
            >
              <li
                v-for="(feature, index) in plan.features"
                :key="`${index}-${feature}`"
                class="block-billing-overview__feature"
              >
                <span class="block-billing-overview__feature-icon"
                  ><Icon :name="check" :size="16"
                /></span>
                <span>{{ feature }}</span>
              </li>
            </ul>
            <div v-if="slots['plan-actions']" class="block-billing-overview__actions">
              <slot name="plan-actions" />
            </div>
          </Card>
          <Card
            v-if="usage != null && usage.length > 0"
            padding="none"
            class="block-billing-overview__card block-billing-overview__usage"
          >
            <BlockHost
              v-if="usageTitle != null"
              :tag="cardTag"
              class="block-billing-overview__card-title text-strong-body-large"
              >{{ usageTitle }}</BlockHost
            >
            <ul class="block-billing-overview__meters">
              <li
                v-for="meter in usage"
                :key="usageMeterKey(meter)"
                class="block-billing-overview__meter"
              >
                <div class="block-billing-overview__meter-head">
                  <span class="block-billing-overview__meter-label text-strong-body-medium">{{
                    meter.label
                  }}</span>
                  <span class="block-billing-overview__meter-value text-default-body-medium">{{
                    meter.valueLabel
                  }}</span>
                </div>
                <Meter
                  v-if="usageMeterPercent(meter) != null"
                  :value="usageMeterPercent(meter)!"
                  :variant="usageMeterTone(meter)"
                  size="sm"
                  :aria-label="meter.label"
                />
                <p
                  v-if="meter.description != null"
                  class="block-billing-overview__meter-description text-default-body-small"
                >
                  {{ meter.description }}
                </p>
              </li>
            </ul>
          </Card>
        </div>
        <div v-if="hasAside()" class="block-billing-overview__column">
          <Card
            v-if="hasPayment()"
            padding="none"
            class="block-billing-overview__card block-billing-overview__payment"
          >
            <BlockHost
              v-if="paymentTitle != null"
              :tag="cardTag"
              class="block-billing-overview__card-title text-strong-body-large"
              >{{ paymentTitle }}</BlockHost
            >
            <div v-if="paymentMethod != null" class="block-billing-overview__method">
              <span v-if="paymentMethod.icon != null" class="block-billing-overview__method-icon"
                ><Icon :name="paymentMethod.icon" :size="20"
              /></span>
              <div class="block-billing-overview__method-text">
                <p class="block-billing-overview__method-label text-strong-body-medium">
                  <span>{{ paymentMethod.label }}</span>
                  <Tag
                    v-if="paymentMethod.badge != null"
                    :variant="paymentMethod.badgeTone ?? 'neutral'"
                    appearance="subtle"
                    size="sm"
                    >{{ paymentMethod.badge }}</Tag
                  >
                </p>
                <p
                  v-if="paymentMethod.detail != null"
                  class="block-billing-overview__method-detail text-default-body-small"
                >
                  {{ paymentMethod.detail }}
                </p>
              </div>
            </div>
            <div v-if="slots['payment-actions']" class="block-billing-overview__actions">
              <slot name="payment-actions" />
            </div>
          </Card>
          <Card
            v-if="upcoming != null"
            padding="none"
            class="block-billing-overview__card block-billing-overview__upcoming"
          >
            <BlockHost
              :tag="cardTag"
              class="block-billing-overview__card-title text-strong-body-large"
              >{{ upcoming.title }}</BlockHost
            >
            <OrderSummary :summary="{ rows: upcoming.rows, total: upcoming.total }" />
            <p
              v-if="upcoming.note != null"
              class="block-billing-overview__note text-default-body-small"
            >
              {{ upcoming.note }}
            </p>
          </Card>
        </div>
      </div>
      <div v-if="slots.invoices" class="block-billing-overview__invoices">
        <BlockHost
          v-if="invoicesTitle != null"
          :tag="cardTag"
          class="block-billing-overview__card-title text-strong-body-large"
          >{{ invoicesTitle }}</BlockHost
        >
        <slot name="invoices" />
      </div>
    </div>
  </Section>
</template>
