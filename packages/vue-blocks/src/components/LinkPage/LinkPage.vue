<!--
  A "link in bio" page: an avatar, a name, a line, a stack of full-width links
  and a row of social icons, in one narrow column. Slot: `footer`.

  A whole small page rather than a band in one, so it is a `<div>` to render
  as the page's `<main>` (`as`), and its name is the page's `<h1>`. The links
  are a list in a navigation landmark; a social link drawn as an icon is named
  by its label. The avatar is hidden from a screen reader, since the name is
  beside it. React's LinkPage renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs } from "vue";
import { Avatar } from "@ui-organized/vue";
import {
  blockLinkPageStyles,
  blockToneAttributes,
  linkPageItemIntent,
  linkPageItemKey,
} from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs } from "../../internal/host.js";
import BlockLink from "../../internal/BlockLink.vue";
import type { LinkPageProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["footer"]);
const props = withDefaults(defineProps<LinkPageProps>(), {
  tone: "default",
  fill: true,
  headingLevel: 1,
  linksLabel: "Links",
  socialsLabel: "Social profiles",
  as: "div",
});
const slots = defineSlots<{ footer?: () => unknown }>();
const attrs = useAttrs();

const host = computed(() =>
  hostAttrs(
    attrs,
    blockLinkPageStyles({ tone: props.tone, fill: props.fill }),
    blockToneAttributes(props.tone),
  ),
);
</script>

<template>
  <BlockHost :tag="as" v-bind="host">
    <div class="block-link-page__inner">
      <header class="block-link-page__header">
        <Avatar
          class="block-link-page__avatar"
          aria-hidden="true"
          size="xl"
          :name="name"
          :src="avatar"
          alt=""
        />
        <BlockHost
          :tag="`h${headingLevel}`"
          class="block-link-page__name text-strong-heading-medium"
          >{{ name }}</BlockHost
        >
        <p v-if="description != null" class="block-link-page__description text-default-body-medium">
          {{ description }}
        </p>
      </header>
      <nav v-if="links.length > 0" class="block-link-page__nav" :aria-label="linksLabel">
        <ul class="block-link-page__links">
          <li v-for="link in links" :key="linkPageItemKey(link)" class="block-link-page__item">
            <BlockLink
              class="block-link-page__link"
              :link="link"
              :link-as="linkAs"
              :intent="linkPageItemIntent(link)"
              size="lg"
              :icon="link.icon"
              icon-labelled
              ><span class="block-link-page__text"
                ><span class="block-link-page__label">{{ link.label }}</span
                ><span
                  v-if="link.description != null"
                  class="block-link-page__detail text-default-body-small"
                  >{{ link.description }}</span
                ></span
              ></BlockLink
            >
          </li>
        </ul>
      </nav>
      <ul
        v-if="socials != null && socials.length > 0"
        class="block-link-page__socials"
        :aria-label="socialsLabel"
      >
        <li v-for="link in socials" :key="linkPageItemKey(link)">
          <BlockLink
            v-if="link.icon != null"
            :link="link"
            :link-as="linkAs"
            intent="ghost"
            size="md"
            :icon="link.icon"
          />
          <BlockLink v-else :link="link" :link-as="linkAs" />
        </li>
      </ul>
      <div v-if="slots.footer" class="block-link-page__footer text-default-body-small">
        <slot name="footer" />
      </div>
    </div>
  </BlockHost>
</template>
