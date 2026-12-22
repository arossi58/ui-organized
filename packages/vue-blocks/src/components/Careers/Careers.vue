<!--
  A company's open roles, grouped by department, with a filter to narrow them
  to one. Slots: `actions`, `no-jobs` (in place of the openings when there are
  none) and `footer`.

  Each department with an opening is a group: its name is a heading one level
  below the section's, with the number of openings beside it, over a list of
  jobs. A job's title is a heading one level below that; with a link, the
  title is the link, stretched over the whole row. After the filter changes,
  a polite live region says how many openings are left. React's Careers
  renders the same markup.
-->
<script setup lang="ts">
import { computed, h, markRaw, ref, useAttrs, useId, watch, type FunctionalComponent } from "vue";
import { Select, Tabs, Tag } from "@ui-organized/vue";
import {
  FILTER_ALL,
  blockCareersStyles,
  careersCount,
  careersFilter,
  careersJobKey,
  cx,
  filterCountLabel,
  filterTabId,
  filterTabValue,
  groupCareers,
  resolveFilterId,
  type CareersGroup,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import BlockLink from "../../internal/BlockLink.vue";
import Section from "../Section/Section.vue";
import type { CareersJob, CareersProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

const below = (level: number) => Math.min(level + 1, 6);

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<CareersProps>(), {
  headingLevel: 2,
  align: "start",
  filter: "tabs",
  defaultDepartment: null,
  filterLabel: "Department",
  resultsLabel: "Results: {count}",
  openingsLabel: "Openings: {count}",
  as: "section",
});
const emit = defineEmits<{
  "update:department": [department: string | null];
  departmentChange: [department: string | null];
}>();
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    "no-jobs"?: () => unknown;
    footer?: () => unknown;
  }>
>();
useBlockSlots(["actions", "no-jobs", "footer"]);
const attrs = useAttrs();
const titleId = useId();

const hasTitle = computed(() => props.title != null);
// One level under the section's title, or the section's own level without one.
const groupLevel = computed(() =>
  hasTitle.value ? below(props.headingLevel) : props.headingLevel,
);

// Drawn only while there is something to narrow, and narrowing only while drawn.
const shownFilter = computed(() =>
  careersFilter(props.filter, props.departments, props.jobs.length),
);
const ownDepartment = ref<string | null>(props.defaultDepartment);
const chosen = computed(() =>
  shownFilter.value === "none"
    ? null
    : resolveFilterId(
        props.departments,
        props.department !== undefined ? props.department : ownDepartment.value,
      ),
);
const groups = computed(() => groupCareers(props.jobs, props.departments, chosen.value));
const count = computed(() => careersCount(groups.value));

function choose(value: string | number) {
  const next = filterTabId(props.departments, value);
  if (next === chosen.value) return;
  if (props.department === undefined) ownDepartment.value = next;
  emit("update:department", next);
  emit("departmentChange", next);
}

// Said after a change, never on the first render: the region starts empty,
// so a server render and the first client render agree.
const announcement = ref("");
watch(chosen, () => {
  announcement.value = filterCountLabel(props.resultsLabel, count.value);
});

// A job is a link when it has somewhere to go: an `href`, or a `to` the
// block's `linkAs` can follow (React's per-link `render`).
const linked = (job: CareersJob) =>
  job.href != null || (props.linkAs != null && job.to !== undefined);

/** A job's row: the title, tags and description, then where and how. */
const jobRow = (job: CareersJob, index: number, level: number) =>
  h(
    "li",
    {
      key: careersJobKey(job) || String(index),
      class: cx("block-careers__job", linked(job) && "block-careers__job--linked"),
    },
    [
      h("div", { class: "block-careers__main" }, [
        h("div", { class: "block-careers__heading" }, [
          h(
            `h${level}`,
            { class: "block-careers__title text-strong-body-large" },
            linked(job)
              ? h(BlockLink, {
                  class: "block-careers__link",
                  link: {
                    id: job.id,
                    label: job.title,
                    href: job.href,
                    to: job.to,
                    onClick: job.onClick,
                  },
                  linkAs: props.linkAs,
                })
              : job.title,
          ),
          job.tags != null && job.tags.length > 0
            ? h(
                "div",
                { class: "block-careers__tags" },
                job.tags.map((tag, tagIndex) =>
                  h(
                    Tag,
                    {
                      key: tagIndex,
                      variant: "brand",
                      appearance: "subtle",
                      shape: "pill",
                      size: "sm",
                    },
                    () => tag,
                  ),
                ),
              )
            : null,
        ]),
        job.description != null
          ? h(
              "p",
              { class: "block-careers__description text-default-body-medium" },
              job.description,
            )
          : null,
      ]),
      job.location != null || job.type != null
        ? h("ul", { class: "block-careers__facts text-default-body-medium" }, [
            job.location != null
              ? h(
                  "li",
                  { class: "block-careers__fact block-careers__fact--location" },
                  job.location,
                )
              : null,
            job.type != null
              ? h("li", { class: "block-careers__fact block-careers__fact--type" }, job.type)
              : null,
          ])
        : null,
    ],
  );

/** A department: its name and how many openings it has, over its jobs. */
const groupBlock = (group: CareersGroup<CareersJob>) => {
  const label = group.id == null ? props.otherLabel : group.label;
  const headed = label != null;
  const level = groupLevel.value;
  // One level under the department's name, or at its level when it has none.
  const jobLevel = headed ? below(level) : level;
  return h("div", { key: group.id ?? "\u0000other", class: "block-careers__group" }, [
    headed
      ? h("div", { class: "block-careers__group-header" }, [
          h(`h${level}`, { class: "block-careers__department text-strong-heading-small" }, label),
          h("span", { class: "block-careers__count" }, [
            h(
              Tag,
              {
                variant: "neutral",
                appearance: "subtle",
                shape: "pill",
                size: "sm",
                "aria-hidden": "true",
              },
              () => String(group.jobs.length),
            ),
            h(
              "span",
              { class: "block-careers__count-label" },
              filterCountLabel(props.openingsLabel, group.jobs.length),
            ),
          ]),
        ])
      : null,
    h(
      "ul",
      { class: "block-careers__list" },
      group.jobs.map((job, index) => jobRow(job, index, jobLevel)),
    ),
  ]);
};

/** The openings by department, or `#no-jobs` when there are none. */
const Openings: FunctionalComponent = () =>
  count.value > 0
    ? h("div", { class: "block-careers__groups" }, groups.value.map(groupBlock))
    : h("div", { class: "block-careers__empty" }, slots["no-jobs"]?.() as never);
const Panel = markRaw(Openings);

const value = computed(() => filterTabValue(props.departments, chosen.value));
const options = computed(() => [
  { value: FILTER_ALL, label: props.allLabel ?? "" },
  ...props.departments.map((entry, index) => ({ value: String(index), label: entry.label })),
]);
// The chosen tab's panel holds the openings; the others are empty and hidden,
// so a job is in the page once.
const tabs = computed(() =>
  options.value.map((option) => ({
    ...option,
    content: option.value === value.value ? Panel : "",
  })),
);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockCareersStyles({ filter: shownFilter.value, align: props.align }),
    hasTitle.value && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-careers__layout">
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
      <div class="block-careers__body">
        <Tabs
          v-if="shownFilter === 'tabs'"
          class="block-careers__tabs"
          :model-value="value"
          :tabs="tabs"
          @value-change="choose"
        />
        <div v-if="shownFilter === 'select'" class="block-careers__controls">
          <div class="block-careers__filter">
            <Select
              :label="filterLabel"
              :options="options"
              :model-value="value"
              @value-change="choose"
            />
          </div>
        </div>
        <p v-if="shownFilter !== 'none'" class="block-careers__status" role="status">
          {{ announcement }}
        </p>
        <Openings v-if="shownFilter !== 'tabs'" />
      </div>
      <div v-if="slots.footer" class="block-careers__footer"><slot name="footer" /></div>
    </div>
  </Section>
</template>
