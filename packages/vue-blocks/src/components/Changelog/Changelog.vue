<!--
  A heading over a product's releases, newest first: each an article with its
  version, date, a headline and what changed. Slots: `actions`, `footer`, and
  `release-content`, scoped with `{ release, index }`, for each release that
  has `content`.

  Each release takes its `id` (or its version) as its element's id, and its
  version is a heading holding a link to that anchor, so `/changelog#6.4.0`
  lands on it and a reader can copy the link. The date is a `<time>`. A
  release's changes are gathered by kind under a Tag each, or kept in the
  order given with a Tag a line. The block sorts, dates and fetches nothing.
  React's Changelog renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { Tag } from "@ui-organized/vue";
import {
  blockChangelogStyles,
  changelogReleaseId,
  groupChangelogChanges,
} from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import Section from "../Section/Section.vue";
import ChangelogKind from "./ChangelogKind.vue";
import ChangelogLine from "./ChangelogLine.vue";
import type { ChangelogProps, ChangelogRelease } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<ChangelogProps>(), {
  headingLevel: 2,
  variant: "rail",
  groupChanges: true,
  changeLinkLabel: "View change",
  align: "start",
  as: "section",
});
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    footer?: () => unknown;
    "release-content"?: (scope: { release: ChangelogRelease; index: number }) => unknown;
  }>
>();
useBlockSlots(["actions", "footer", "release-content"]);
const attrs = useAttrs();
const titleId = useId();

const hasTitle = computed(() => props.title != null);
// One level under the section's title, or the section's own level without one.
const versionLevel = computed(() =>
  hasTitle.value ? Math.min(props.headingLevel + 1, 6) : props.headingLevel,
);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockChangelogStyles({ variant: props.variant, align: props.align }),
    hasTitle.value && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-changelog__layout">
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
      <ol class="block-changelog__list">
        <li
          v-for="(release, index) in releases"
          :key="changelogReleaseId(release)"
          class="block-changelog__item"
        >
          <article :id="changelogReleaseId(release)" class="block-changelog__release">
            <div class="block-changelog__meta">
              <BlockHost
                :tag="`h${versionLevel}`"
                class="block-changelog__version text-strong-heading-small"
                ><a class="block-changelog__anchor" :href="`#${changelogReleaseId(release)}`">{{
                  release.version
                }}</a></BlockHost
              >
              <Tag
                v-if="release.badge != null"
                class="block-changelog__badge"
                variant="brand"
                appearance="subtle"
                size="sm"
                >{{ release.badge }}</Tag
              >
              <time
                v-if="release.date != null"
                class="block-changelog__date text-default-body-small"
                :datetime="release.dateTime"
                >{{ release.date }}</time
              >
            </div>
            <div class="block-changelog__body">
              <p v-if="release.title != null" class="block-changelog__title text-strong-body-large">
                {{ release.title }}
              </p>
              <p
                v-if="release.summary != null"
                class="block-changelog__summary text-default-body-medium"
              >
                {{ release.summary }}
              </p>
              <div
                v-if="release.content != null && slots['release-content']"
                class="block-changelog__content"
              >
                <slot name="release-content" :release="release" :index="index" />
              </div>
              <template v-if="release.changes != null && release.changes.length > 0">
                <ul
                  v-if="!groupChanges"
                  class="block-changelog__changes block-changelog__changes--flat text-default-body-medium"
                >
                  <li
                    v-for="(change, changeIndex) in release.changes"
                    :key="changeIndex"
                    class="block-changelog__change"
                  >
                    <ChangelogKind :type="change.type" :labels="changeLabels" /><span
                      class="block-changelog__change-main"
                      ><ChangelogLine
                        :change="change"
                        :change-link-label="changeLinkLabel"
                        :link-as="linkAs"
                    /></span>
                  </li>
                </ul>
                <ul v-else class="block-changelog__groups">
                  <li
                    v-for="group in groupChangelogChanges(release.changes)"
                    :key="group.type ?? ''"
                    class="block-changelog__group"
                  >
                    <ChangelogKind :type="group.type" :labels="changeLabels" />
                    <ul class="block-changelog__changes text-default-body-medium">
                      <li
                        v-for="(change, changeIndex) in group.changes"
                        :key="changeIndex"
                        class="block-changelog__change"
                      >
                        <ChangelogLine
                          :change="change"
                          :change-link-label="changeLinkLabel"
                          :link-as="linkAs"
                        />
                      </li>
                    </ul>
                  </li>
                </ul>
              </template>
            </div>
          </article>
        </li>
      </ol>
      <div v-if="slots.footer" class="block-changelog__footer"><slot name="footer" /></div>
    </div>
  </Section>
</template>
