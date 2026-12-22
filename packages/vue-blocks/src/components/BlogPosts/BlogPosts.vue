<!--
  A heading over a list of posts: equal cards, a row each, or the first post
  large over the rest. Slots: `actions`, `no-posts` (in place of the list when
  `posts` is empty) and `footer`.

  The posts are a list, so a screen reader hears how many there are, and each
  is an article whose title is a heading one level below the section's. A post
  with a link is one link, its title, stretched over the whole card. The block
  shows the posts it is given: it doesn't fetch, sort, page or filter them.
  React's BlogPosts renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { AvatarLabel } from "@ui-organized/vue";
import {
  blockBlogPostsStyles,
  blockGridStyles,
  blogPostKey,
  blogPostLayout,
  blogPostsColumns,
  cx,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockEntry from "../../internal/BlockEntry.vue";
import BlockHeader from "../../internal/BlockHeader.vue";
import Section from "../Section/Section.vue";
import type { BlockHeadingLevel, BlogPostsProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<BlogPostsProps>(), {
  headingLevel: 2,
  variant: "grid",
  align: "start",
  as: "section",
});
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    "no-posts"?: () => unknown;
    footer?: () => unknown;
  }>
>();
useBlockSlots(["actions", "no-posts", "footer"]);
const attrs = useAttrs();
const titleId = useId();

const hasTitle = computed(() => props.title != null);
// One level under the section's title, or the section's own level without one.
const postLevel = computed(
  () =>
    (hasTitle.value
      ? Math.min(props.headingLevel + 1, 6)
      : props.headingLevel) as BlockHeadingLevel,
);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockBlogPostsStyles({ variant: props.variant, align: props.align }),
    hasTitle.value && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
const listClass = computed(() =>
  cx(
    props.variant !== "list" &&
      blockGridStyles({ columns: blogPostsColumns(props.columns), gap: "md" }),
    "block-blog-posts__list",
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-blog-posts__layout">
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
      <ul v-if="posts.length > 0" :class="listClass">
        <li
          v-for="(post, index) in posts"
          :key="blogPostKey(post, index)"
          :class="
            cx(
              'block-blog-posts__item',
              blogPostLayout(variant, index) === 'feature' && 'block-blog-posts__item--featured',
            )
          "
        >
          <BlockEntry
            :layout="blogPostLayout(variant, index)"
            :level="postLevel"
            :image="post.image"
            :tags="post.tags"
            tags-first
            :title="post.title"
            :text="post.excerpt"
            :link="post"
            :link-as="linkAs"
          >
            <!-- Who wrote it, then when, then a short fact. The date is a
                 `<time>` when the post gives the machine's form of it. -->
            <div
              v-if="post.author != null || post.date != null || post.detail != null"
              class="block-entry__meta"
            >
              <AvatarLabel
                v-if="post.author != null"
                class="block-entry__author"
                size="sm"
                :name="post.author.name"
                :description="post.author.description"
                :src="post.author.avatar"
              />
              <p
                v-if="post.date != null || post.detail != null"
                class="block-entry__facts text-default-body-small"
              >
                <template v-if="post.date != null"
                  ><time
                    v-if="post.dateTime != null"
                    class="block-entry__date"
                    :datetime="post.dateTime"
                    >{{ post.date }}</time
                  ><span v-else class="block-entry__date">{{ post.date }}</span></template
                ><span v-if="post.detail != null" class="block-entry__detail">{{
                  post.detail
                }}</span>
              </p>
            </div>
          </BlockEntry>
        </li>
      </ul>
      <div v-else-if="slots['no-posts']" class="block-blog-posts__empty">
        <slot name="no-posts" />
      </div>
      <div v-if="slots.footer" class="block-blog-posts__footer"><slot name="footer" /></div>
    </div>
  </Section>
</template>
