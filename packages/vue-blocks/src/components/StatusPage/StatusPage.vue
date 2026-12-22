<!--
  A page that says one thing happened, or didn't: a page that wasn't found, an
  error, a success, planned maintenance. An icon, an optional figure such as
  "404", a title, a line of description and the ways out. Slots: the default
  (under the actions) and `media` (`split` only).

  EmptyState at the scale of a page. `status` picks the icon, its colour and
  how the page is announced, and nothing about the copy. The title is an
  `<h1>` unless told otherwise, since this is usually the whole page. React's
  StatusPage renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { FeaturedIcon, internalGlyph as glyph } from "@ui-organized/vue";
import {
  blockStatusPageStyles,
  STATUS_PAGE_ICONS,
  statusPageActionIntent,
  statusPageAlign,
  statusPageRole,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { blockLinkKey } from "../../internal/link.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import BlockLink from "../../internal/BlockLink.vue";
import Section from "../Section/Section.vue";
import type { StatusPageProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["default", "media"]);
const props = withDefaults(defineProps<StatusPageProps>(), {
  status: "not-found",
  layout: "centered",
  headingLevel: 1,
  padding: "lg",
  as: "section",
});
const slots = defineSlots<{ default?: () => unknown; media?: () => unknown }>();
const attrs = useAttrs();
const titleId = useId();

const align = computed(() => statusPageAlign(props.layout, props.align));
const look = computed(() => STATUS_PAGE_ICONS[props.status]);

const host = computed(() => {
  // A failure and a success say their own role; the caller's is for the rest.
  const role = statusPageRole(props.status);
  return hostAttrs(
    attrs,
    blockStatusPageStyles({ layout: props.layout, status: props.status, align: align.value }),
    {
      ...(namedByCaller(attrs) ? {} : { "aria-labelledby": titleId }),
      ...(role != null ? { role } : {}),
    },
  );
});
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-status-page__layout">
      <div class="block-status-page__body">
        <div class="block-status-page__icon">
          <FeaturedIcon :icon="icon ?? glyph(look.glyph)" :variant="look.color" size="xl" />
        </div>
        <p
          v-if="code != null"
          class="block-status-page__code text-strong-display-large"
          aria-hidden="true"
        >
          {{ code }}
        </p>
        <BlockHeader
          :title-id="titleId"
          :align="align"
          :title="title"
          :description="description"
          :heading-level="headingLevel"
        />
        <div v-if="actions != null && actions.length > 0" class="block-status-page__actions">
          <BlockLink
            v-for="(action, index) in actions"
            :key="blockLinkKey(action)"
            :link="action"
            :link-as="linkAs"
            :intent="statusPageActionIntent(action, index)"
            size="lg"
          />
        </div>
        <div v-if="slots.default" class="block-status-page__content"><slot /></div>
      </div>
      <div v-if="layout === 'split' && slots.media" class="block-status-page__media">
        <slot name="media" />
      </div>
    </div>
  </Section>
</template>
