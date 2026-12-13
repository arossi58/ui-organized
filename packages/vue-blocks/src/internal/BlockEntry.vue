<!--
  The entry card BlogPosts and Portfolio share: an `<article>` holding a Card
  with the picture, the tags, the title and the text. The default slot follows
  the text: a post's byline.

  With a link (an `href`, or a `to` with the block's `linkAs`), the title is
  the link, stretched over the whole card by CSS, so the card is one tab stop
  named by its title. The picture is lazy, and its `width` and `height` hold
  its space until it loads. React's blocks share the same piece
  (BlogPosts/Entry.tsx).
-->
<script setup lang="ts">
import { computed } from "vue";
import { Card, Tag } from "@ui-organized/vue";
import {
  blockEntryStyles,
  cx,
  type BlockEntryLayout,
  type BlockImageData,
} from "@ui-organized/blocks-core";
import { BlockHost } from "./BlockHost.js";
import BlockLink from "./BlockLink.vue";
import type { BlockHeadingLevel, BlockLink as BlockLinkType, BlockLinkAs } from "../types.js";

const props = defineProps<{
  /** How the picture and the text are arranged. */
  layout: BlockEntryLayout;
  /** The title's heading level. */
  level: BlockHeadingLevel;
  image?: BlockImageData;
  tags?: string[];
  /** Whether the tags go over the title (a post) or under the text (a project). */
  tagsFirst: boolean;
  title: string;
  /** The excerpt or the description. */
  text?: string;
  /** Where the entry lives: its `href`, or a `to` for the block's `linkAs`. */
  link: Pick<BlockLinkType, "id" | "href" | "to" | "onClick">;
  linkAs?: BlockLinkAs;
}>();
defineSlots<{ default?: () => unknown }>();

const linked = computed(
  () => props.link.href != null || (props.linkAs != null && props.link.to !== undefined),
);
const hasTags = computed(() => props.tags != null && props.tags.length > 0);
</script>

<template>
  <article :class="blockEntryStyles({ layout, linked })">
    <Card padding="none" class="block-entry__card">
      <div v-if="image != null" class="block-entry__media">
        <img
          class="block-entry__image"
          :src="image.src"
          :alt="image.alt"
          :width="image.width"
          :height="image.height"
          loading="lazy"
          decoding="async"
        />
      </div>
      <div class="block-entry__body">
        <ul v-if="tagsFirst && hasTags" class="block-entry__tags">
          <li v-for="(tag, index) in tags" :key="`${index}-${tag}`">
            <Tag variant="neutral" appearance="subtle" size="sm">{{ tag }}</Tag>
          </li>
        </ul>
        <BlockHost
          :tag="`h${level}`"
          :class="
            cx(
              'block-entry__title',
              layout === 'feature' ? 'text-strong-heading-medium' : 'text-strong-heading-small',
            )
          "
          ><BlockLink
            v-if="linked"
            class="block-entry__link"
            :link="{
              id: link.id,
              label: title,
              href: link.href,
              to: link.to,
              onClick: link.onClick,
            }"
            :link-as="linkAs"
          /><template v-else>{{ title }}</template></BlockHost
        >
        <p v-if="text != null" class="block-entry__text text-default-body-medium">{{ text }}</p>
        <ul v-if="!tagsFirst && hasTags" class="block-entry__tags">
          <li v-for="(tag, index) in tags" :key="`${index}-${tag}`">
            <Tag variant="neutral" appearance="subtle" size="sm">{{ tag }}</Tag>
          </li>
        </ul>
        <slot />
      </div>
    </Card>
  </article>
</template>
