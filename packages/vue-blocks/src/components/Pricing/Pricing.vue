<!--
  A heading over a card per plan, with a switch between billing periods when
  there is more than one. Slots: `actions` and `footer`.

  The plans are a list, and each name is a heading one level below the
  section's. Amounts arrive formatted: the block only picks which one each tier
  shows for the chosen period. The block holds that period and hands it back to
  the switch, so the prices follow it. React's Pricing renders the same markup.
-->
<script setup lang="ts">
import { computed, ref, useAttrs, useId } from "vue";
import {
  Card,
  Divider,
  Icon,
  internalGlyph as glyph,
  SegmentedControl,
  Tag,
} from "@ui-organized/vue";
import {
  blockGridStyles,
  blockPricingStyles,
  cx,
  pricingColumns,
  resolveTierPrice,
} from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import BlockLink from "../../internal/BlockLink.vue";
import Section from "../Section/Section.vue";
import type { BlockLink as BlockLinkData, PricingPrice, PricingProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["actions", "footer"]);
const props = withDefaults(defineProps<PricingProps>(), {
  headingLevel: 2,
  periodLabel: "Billing period",
  align: "center",
  as: "section",
});
const emit = defineEmits<{
  "update:period": [period: string];
  periodChange: [period: string];
  tierSelect: [tierId: string, period: string | undefined];
}>();
const slots = defineSlots<{ actions?: () => unknown; footer?: () => unknown }>();
const attrs = useAttrs();
const titleId = useId();

const hasTitle = computed(() => props.title != null);
// One level under the section's title, or the section's own level without one.
const tierLevel = computed(() =>
  hasTitle.value ? Math.min(props.headingLevel + 1, 6) : props.headingLevel,
);

const ownPeriod = ref(props.defaultPeriod ?? props.periods?.[0]?.id);
const period = computed(() => props.period ?? ownPeriod.value);
function choose(next: string) {
  if (props.period === undefined) ownPeriod.value = next;
  emit("update:period", next);
  emit("periodChange", next);
}
const current = computed(() => props.periods?.find((p) => p.id === period.value));
const periodItems = computed(() =>
  (props.periods ?? []).map((p) => ({ value: p.id, label: p.label })),
);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockPricingStyles({ align: props.align }),
    hasTitle.value && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
const listClass = computed(() =>
  cx(
    blockGridStyles({ columns: pricingColumns(props.tiers.length), gap: "md" }),
    "block-pricing__tiers",
  ),
);

// Each tier as its card draws it: the period's price, and the action with its
// intent split off and `tierSelect` after the action's own click.
const cards = computed(() =>
  props.tiers.map((tier) => {
    const { intent, ...link } = tier.action;
    const action: BlockLinkData = {
      ...link,
      onClick: (event: MouseEvent) => {
        link.onClick?.(event);
        emit("tierSelect", tier.id, period.value);
      },
    };
    return {
      tier,
      price: resolveTierPrice<PricingPrice>(tier.price, period.value),
      action,
      intent: intent ?? (tier.highlighted ? "primary" : "secondary"),
    };
  }),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-pricing__layout">
      <BlockHeader
        v-if="title != null"
        :title-id="titleId"
        :align="align"
        :title="title"
        :description="description"
        :heading-level="headingLevel"
      >
        <template v-if="slots.actions" #actions><slot name="actions" /></template>
      </BlockHeader>
      <div v-if="periods != null && periods.length > 1" class="block-pricing__period">
        <SegmentedControl
          :aria-label="periodLabel"
          :items="periodItems"
          :model-value="period"
          @update:model-value="choose"
        />
        <Tag
          v-if="current?.badge != null"
          variant="brand"
          appearance="subtle"
          shape="pill"
          size="sm"
          >{{ current.badge }}</Tag
        >
      </div>
      <ul :class="listClass">
        <li
          v-for="{ tier, price, action, intent } in cards"
          :key="tier.id"
          :class="cx('block-pricing__tier', tier.highlighted && 'block-pricing__tier--highlighted')"
        >
          <Card
            padding="none"
            :variant="tier.highlighted ? 'elevated' : 'default'"
            class="block-pricing__card"
          >
            <div class="block-pricing__header">
              <div class="block-pricing__name-row">
                <BlockHost
                  :tag="`h${tierLevel}`"
                  class="block-pricing__name text-strong-heading-small"
                  >{{ tier.name }}</BlockHost
                >
                <Tag
                  v-if="tier.badge != null"
                  variant="brand"
                  appearance="subtle"
                  shape="pill"
                  size="sm"
                  >{{ tier.badge }}</Tag
                >
              </div>
              <p
                v-if="tier.description != null"
                class="block-pricing__description text-default-body-medium"
              >
                {{ tier.description }}
              </p>
            </div>
            <div v-if="price != null" class="block-pricing__price">
              <p class="block-pricing__amount-row">
                <span class="block-pricing__amount text-strong-display-medium">{{
                  price.amount
                }}</span>
                <span
                  v-if="price.unit != null"
                  class="block-pricing__unit text-default-body-medium"
                  >{{ price.unit }}</span
                >
              </p>
              <p v-if="price.note != null" class="block-pricing__note text-default-body-small">
                {{ price.note }}
              </p>
            </div>
            <div
              v-if="tier.features != null && tier.features.length > 0"
              class="block-pricing__features"
            >
              <Divider />
              <ul class="block-pricing__feature-list">
                <li
                  v-for="feature in tier.features"
                  :key="feature"
                  class="block-pricing__feature text-default-body-medium"
                >
                  <span class="block-pricing__check"
                    ><Icon :name="glyph('check')" :size="20"
                  /></span>
                  <span>{{ feature }}</span>
                </li>
              </ul>
            </div>
            <div class="block-pricing__action">
              <BlockLink :link="action" :link-as="linkAs" :intent="intent" size="lg" />
            </div>
          </Card>
        </li>
      </ul>
      <div v-if="slots.footer" class="block-pricing__footer"><slot name="footer" /></div>
    </div>
  </Section>
</template>
