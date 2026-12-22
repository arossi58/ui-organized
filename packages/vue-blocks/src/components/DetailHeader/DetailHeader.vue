<!--
  The top of one entry's page, such as a post, an event or a case study: a
  trail back to its collection, its tags, its title, who wrote it and when, a
  row of facts, a countdown, actions and a cover. Slots: `actions` and `media`.

  The text comes first in the document in every layout, so the title is the
  first thing a screen reader meets. In `cover` the text is laid over the
  media on a scrim, in the dark mode's colours whatever the page's mode.

  The trail is the library Breadcrumb's own markup and classes, written out
  because Breadcrumb draws a crumb as a plain `<a href>` and nothing else: a
  crumb here goes through the block's `linkAs` when it has a `to`. A test
  renders Breadcrumb beside this and fails on any difference. React's
  DetailHeader renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import {
  AvatarLabel,
  DescriptionList,
  DescriptionListItem,
  Icon,
  internalGlyph as glyph,
  Tag,
} from "@ui-organized/vue";
import {
  DETAIL_HEADER_COVER_THEME,
  blockDetailHeaderStyles,
  detailHeaderCrumbKey,
  detailHeaderCrumbKind,
  detailHeaderIsCover,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { LinkAsHost } from "../../internal/link.js";
import BlockCountdown from "../../internal/BlockCountdown.vue";
import BlockHeader from "../../internal/BlockHeader.vue";
import BlockLink from "../../internal/BlockLink.vue";
import Section from "../Section/Section.vue";
import type {
  DetailHeaderBreadcrumb,
  DetailHeaderMetaItem,
  DetailHeaderProps,
} from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["actions", "media"]);
const props = withDefaults(defineProps<DetailHeaderProps>(), {
  layout: "stacked",
  align: "start",
  breadcrumbLabel: "Breadcrumb",
  headingLevel: 1,
  mediaPosition: "end",
  as: "section",
});
const emit = defineEmits<{ countdownComplete: [] }>();
const slots = defineSlots<{ actions?: () => unknown; media?: () => unknown }>();
const attrs = useAttrs();
const titleId = useId();

// A crumb or a fact goes through `linkAs` when it has a `to` (React's `render`).
const routed = (link: { to?: string | object }) => props.linkAs != null && link.to !== undefined;
const crumbKind = (crumb: DetailHeaderBreadcrumb, index: number) =>
  detailHeaderCrumbKind(
    index,
    props.breadcrumbs?.length ?? 0,
    routed(crumb) || Boolean(crumb.href),
  );
const metaLinked = (item: DetailHeaderMetaItem) => item.href != null || routed(item);

// Read at render: whether a slot is given isn't reactive.
const host = () =>
  hostAttrs(
    attrs,
    blockDetailHeaderStyles({
      layout: props.layout,
      align: props.align,
      mediaPosition: props.mediaPosition,
      media: !!slots.media,
    }),
    namedByCaller(attrs) ? {} : { "aria-labelledby": titleId },
  );
const coverTheme = () =>
  detailHeaderIsCover(props.layout, !!slots.media) ? DETAIL_HEADER_COVER_THEME : undefined;
const chevron = computed(() => glyph("chevron-right"));
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host()">
    <div class="block-detail-header__layout">
      <div class="block-detail-header__body" :data-theme="coverTheme()">
        <nav
          v-if="breadcrumbs != null && breadcrumbs.length > 0"
          :aria-label="breadcrumbLabel"
          class="breadcrumb text-default-body-medium block-detail-header__breadcrumbs"
        >
          <ol class="breadcrumb__list">
            <li
              v-for="(crumb, index) in breadcrumbs"
              :key="detailHeaderCrumbKey(crumb, index)"
              class="breadcrumb__item"
            >
              <template v-if="crumbKind(crumb, index) === 'link'">
                <LinkAsHost
                  v-if="routed(crumb)"
                  :component="linkAs!"
                  :to="crumb.to"
                  class="breadcrumb__link"
                  @click="crumb.onClick"
                  >{{ crumb.label }}</LinkAsHost
                >
                <a v-else :href="crumb.href" class="breadcrumb__link" @click="crumb.onClick">{{
                  crumb.label
                }}</a>
              </template>
              <span
                v-else
                class="breadcrumb__current"
                :aria-current="crumbKind(crumb, index) === 'current' ? 'page' : undefined"
                >{{ crumb.label }}</span
              >
              <span
                v-if="crumbKind(crumb, index) !== 'current'"
                class="breadcrumb__separator"
                aria-hidden="true"
                ><Icon :name="chevron" :size="16"
              /></span>
            </li>
          </ol>
        </nav>
        <div class="block-detail-header__heading">
          <ul v-if="tags != null && tags.length > 0" class="block-detail-header__tags">
            <li v-for="(tag, index) in tags" :key="`${tag}-${index}`">
              <Tag variant="brand" appearance="subtle">{{ tag }}</Tag>
            </li>
          </ul>
          <BlockHeader
            :title-id="titleId"
            :align="align"
            :title="title"
            :description="description"
            :heading-level="headingLevel"
          />
        </div>
        <div v-if="byline != null" class="block-detail-header__byline">
          <AvatarLabel
            :name="byline.author.name"
            :description="byline.author.description"
            :src="byline.author.avatar"
            size="md"
          />
          <p
            v-if="byline.date != null || byline.detail != null"
            class="block-detail-header__published text-default-body-medium"
          >
            <time
              v-if="byline.date != null"
              class="block-detail-header__date"
              :datetime="byline.dateTime"
              >{{ byline.date }}</time
            ><span v-if="byline.detail != null" class="block-detail-header__detail">{{
              byline.detail
            }}</span>
          </p>
        </div>
        <DescriptionList
          v-if="meta != null && meta.length > 0"
          layout="stacked"
          class="block-detail-header__meta"
        >
          <DescriptionListItem v-for="(item, index) in meta" :key="index" :term="item.label"
            ><BlockLink
              v-if="metaLinked(item)"
              :link="{ label: item.value, href: item.href, to: item.to, onClick: item.onClick }"
              :link-as="linkAs"
              intent="link"
            /><template v-else>{{ item.value }}</template></DescriptionListItem
          >
        </DescriptionList>
        <BlockCountdown
          v-if="countdown != null"
          :countdown="countdown"
          wrapper-class="block-detail-header__countdown"
          placeholder-class="block-detail-header__placeholder"
          size="lg"
          variant="boxed"
          @complete="emit('countdownComplete')"
        />
        <div v-if="slots.actions" class="block-detail-header__actions">
          <slot name="actions" />
        </div>
      </div>
      <div v-if="slots.media" class="block-detail-header__media"><slot name="media" /></div>
    </div>
  </Section>
</template>
