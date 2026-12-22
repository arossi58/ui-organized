<!--
  A heading over a table of what each plan includes: a column a plan, a row a
  feature, and the features in named groups. Slots: `actions` and `footer`.

  It is a real table, so a screen reader reads each value with its plan and its
  feature, and hears a check or a dash as words. When the column is too narrow
  for every plan, the table scrolls sideways in a group of its own, named by
  the caption, which a keyboard can focus and scroll, with the features held at
  the start. A group, not a region: the section is already a region of the same
  name, and two landmarks may not share one. React's ComparisonTable renders
  the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { Icon, internalGlyph as glyph, Tag } from "@ui-organized/vue";
import { blockComparisonStyles, comparisonValue, cx } from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import BlockLink from "../../internal/BlockLink.vue";
import Section from "../Section/Section.vue";
import type {
  ComparisonAction,
  ComparisonFeature,
  ComparisonPlan,
  ComparisonTableProps,
} from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["actions", "footer"]);
const props = withDefaults(defineProps<ComparisonTableProps>(), {
  headingLevel: 2,
  includedLabel: "Included",
  excludedLabel: "Not included",
  label: "Plan comparison",
  align: "center",
  as: "section",
});
const slots = defineSlots<{ actions?: () => unknown; footer?: () => unknown }>();
const attrs = useAttrs();
const titleId = useId();
const captionId = useId();

const tableName = computed(() => props.caption ?? props.title);
const hasDescriptions = computed(() => props.plans.some((plan) => plan.description != null));
const hasActions = computed(() => props.plans.some((plan) => plan.action != null));
const headerRows = computed(() => 1 + Number(hasDescriptions.value) + Number(hasActions.value));
const highlighted = (plan: ComparisonPlan, part: string) =>
  plan.highlighted ? `block-comparison__${part}--highlighted` : undefined;
/** An action without its intent, which goes to the Button instead. */
const linkOf = ({ intent: _intent, ...link }: ComparisonAction) => link;
const intentOf = (plan: ComparisonPlan) =>
  plan.action?.intent ?? (plan.highlighted ? "primary" : "secondary");
/**
 * A feature's cell for each plan: its value, and `comparisonValue`'s reading
 * of it, a check, a dash (for `false` or no value) or the text as it is.
 */
const cellsOf = (feature: ComparisonFeature) =>
  props.plans.map((plan) => {
    const value = feature.values[plan.id];
    return { plan, value, kind: comparisonValue(value) };
  });

const host = computed(() =>
  hostAttrs(
    attrs,
    blockComparisonStyles({ align: props.align }),
    props.title != null && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-comparison__layout">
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
      <!-- Focusable, so a keyboard can scroll a table wider than the column
           (axe's scrollable-region-focusable). A group, where the lint rule
           allows a region, because the section is already a region of the
           same name. -->
      <div
        class="block-comparison__scroller"
        role="group"
        tabindex="0"
        :aria-labelledby="tableName != null ? captionId : undefined"
        :aria-label="tableName != null ? undefined : label"
      >
        <table
          class="block-comparison__table"
          :style="{ '--block-comparison-plans': plans.length }"
        >
          <caption v-if="tableName != null" :id="captionId" class="block-comparison__caption">
            {{
              tableName
            }}
          </caption>
          <thead>
            <tr class="block-comparison__names">
              <td class="block-comparison__corner" :rowspan="headerRows" />
              <th
                v-for="plan in plans"
                :key="plan.id"
                scope="col"
                :class="cx('block-comparison__plan', highlighted(plan, 'plan'))"
              >
                <span class="block-comparison__plan-name text-strong-body-large">{{
                  plan.name
                }}</span>
                <Tag
                  v-if="plan.badge != null"
                  variant="brand"
                  appearance="subtle"
                  shape="pill"
                  size="sm"
                  >{{ plan.badge }}</Tag
                >
              </th>
            </tr>
            <tr v-if="hasDescriptions" class="block-comparison__descriptions">
              <td
                v-for="plan in plans"
                :key="plan.id"
                :class="
                  cx(
                    'block-comparison__plan-description text-default-body-small',
                    highlighted(plan, 'plan-description'),
                  )
                "
              >
                {{ plan.description }}
              </td>
            </tr>
            <tr v-if="hasActions" class="block-comparison__actions">
              <td
                v-for="plan in plans"
                :key="plan.id"
                :class="cx('block-comparison__action', highlighted(plan, 'action'))"
              >
                <div v-if="plan.action != null" class="block-comparison__action-inner">
                  <BlockLink
                    :link="linkOf(plan.action)"
                    :link-as="linkAs"
                    :intent="intentOf(plan)"
                  />
                </div>
              </td>
            </tr>
          </thead>
          <tbody v-for="group in groups" :key="group.id" class="block-comparison__group">
            <tr v-if="group.title != null" class="block-comparison__group-row">
              <th scope="rowgroup" class="block-comparison__group-title">
                <span class="text-strong-body-medium">{{ group.title }}</span>
              </th>
              <td
                v-for="plan in plans"
                :key="plan.id"
                :class="cx('block-comparison__group-cell', highlighted(plan, 'group-cell'))"
              />
            </tr>
            <tr v-for="feature in group.features" :key="feature.id" class="block-comparison__row">
              <th scope="row" class="block-comparison__feature">
                <span class="block-comparison__feature-label text-default-body-medium">{{
                  feature.label
                }}</span>
                <span
                  v-if="feature.description != null"
                  class="block-comparison__feature-description text-default-body-small"
                  >{{ feature.description }}</span
                >
              </th>
              <td
                v-for="{ plan, value, kind } in cellsOf(feature)"
                :key="plan.id"
                :class="cx('block-comparison__value', highlighted(plan, 'value'))"
              >
                <span v-if="kind === 'content'" class="text-default-body-medium">{{ value }}</span>
                <template v-else>
                  <span
                    :class="
                      cx(
                        'block-comparison__mark',
                        kind === 'included'
                          ? 'block-comparison__mark--included'
                          : 'block-comparison__mark--excluded',
                      )
                    "
                    aria-hidden="true"
                    ><Icon :name="glyph(kind === 'included' ? 'check' : 'minus')" :size="20"
                  /></span>
                  <span class="block-comparison__sr">{{
                    kind === "included" ? includedLabel : excludedLabel
                  }}</span>
                </template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="slots.footer" class="block-comparison__footer"><slot name="footer" /></div>
    </div>
  </Section>
</template>
