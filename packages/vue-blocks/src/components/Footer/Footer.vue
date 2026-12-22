<!--
  The foot of a page: the brand, the site's links, and a legal row. The `inline`
  variant puts them all on one row that wraps, for a small site: the parts
  themselves, with no top and bottom rows to rule apart, and without the tagline
  and newsletter, which belong to the stacked variants. Slots: `brand`,
  `newsletter` and `social`.

  It renders a `<footer>`, which is the page's footer landmark when it isn't
  inside an `<article>`, `<main>` or `<section>`. Its links are a nav named
  "Footer", and in the `columns` variant each column's title is a heading, so
  the columns can be jumped between. React's Footer renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs } from "vue";
import { blockFooterStyles } from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs } from "../../internal/host.js";
import Section from "../Section/Section.vue";
import FooterLinks from "./FooterLinks.vue";
import type { FooterProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<FooterProps>(), {
  navLabel: "Footer",
  headingLevel: 2,
  as: "footer",
});
const slots = defineSlots<{
  brand?: () => unknown;
  newsletter?: () => unknown;
  social?: () => unknown;
}>();
useBlockSlots(["brand", "newsletter", "social"]);
const attrs = useAttrs();

const variant = computed(() => props.variant ?? (props.columns ? "columns" : "simple"));
// An empty list is no nav at all.
const hasNav = computed(() =>
  variant.value === "columns" ? (props.columns?.length ?? 0) > 0 : (props.links?.length ?? 0) > 0,
);
const hasLegalLinks = computed(() => (props.legalLinks?.length ?? 0) > 0);
const host = computed(() => hostAttrs(attrs, blockFooterStyles({ variant: variant.value })));
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-footer__layout">
      <template v-if="variant === 'inline'">
        <div v-if="slots.brand" class="block-footer__logo"><slot name="brand" /></div>
        <nav v-if="hasNav" class="block-footer__nav" :aria-label="navLabel">
          <FooterLinks :links="links!" :link-as="linkAs" class="block-footer__links" />
        </nav>
        <p v-if="legal != null" class="block-footer__legal text-default-body-medium">{{ legal }}</p>
        <FooterLinks
          v-if="hasLegalLinks"
          :links="legalLinks!"
          :link-as="linkAs"
          class="block-footer__legal-links"
        />
        <div v-if="slots.social" class="block-footer__social"><slot name="social" /></div>
      </template>
      <template v-else>
        <div
          v-if="slots.brand || tagline != null || slots.newsletter || hasNav"
          class="block-footer__top"
        >
          <div
            v-if="slots.brand || tagline != null || slots.newsletter"
            class="block-footer__brand"
          >
            <div v-if="slots.brand" class="block-footer__logo"><slot name="brand" /></div>
            <p v-if="tagline != null" class="block-footer__tagline text-default-body-medium">
              {{ tagline }}
            </p>
            <div v-if="slots.newsletter" class="block-footer__newsletter">
              <slot name="newsletter" />
            </div>
          </div>
          <nav v-if="hasNav" class="block-footer__nav" :aria-label="navLabel">
            <div v-if="variant === 'columns'" class="block-footer__columns">
              <div
                v-for="column in columns"
                :key="column.id ?? column.title"
                class="block-footer__column"
              >
                <BlockHost
                  :tag="`h${headingLevel}`"
                  class="block-footer__column-title text-strong-body-medium"
                  >{{ column.title }}</BlockHost
                >
                <FooterLinks :links="column.links" :link-as="linkAs" />
              </div>
            </div>
            <FooterLinks v-else :links="links!" :link-as="linkAs" class="block-footer__links" />
          </nav>
        </div>
        <div v-if="legal != null || hasLegalLinks || slots.social" class="block-footer__bottom">
          <p v-if="legal != null" class="block-footer__legal text-default-body-medium">
            {{ legal }}
          </p>
          <FooterLinks
            v-if="hasLegalLinks"
            :links="legalLinks!"
            :link-as="linkAs"
            class="block-footer__legal-links"
          />
          <div v-if="slots.social" class="block-footer__social"><slot name="social" /></div>
        </div>
      </template>
    </div>
  </Section>
</template>
