<!--
  A short announcement: a strip across the top of the page, a raised strip
  floating over it, or a card between sections. A message with an optional
  title, icon, link and countdown, and a button that dismisses it. No slots.

  Not a section: a region named "Announcement" (`regionLabel`), so a screen
  reader can find it and skip it. Dismissed, it hides itself; remembering that
  is the caller's, on `dismiss`. Its countdown starts once the page has loaded,
  so the server never renders a time the reader's clock changes. React's
  Banner renders the same markup.
-->
<script setup lang="ts">
import { computed, ref, useAttrs } from "vue";
import { Button, FeaturedIcon, Icon, internalGlyph as glyph } from "@ui-organized/vue";
import {
  blockBannerStyles,
  blockContainerStyles,
  blockFocusBeside,
  blockToneAttributes,
  cx,
} from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockCountdown from "../../internal/BlockCountdown.vue";
import BlockLink from "../../internal/BlockLink.vue";
import type { BannerProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots([]);
const props = withDefaults(defineProps<BannerProps>(), {
  variant: "bar",
  tone: "default",
  dismissible: false,
  dismissLabel: "Dismiss",
  width: "lg",
  headingLevel: 2,
  regionLabel: "Announcement",
  as: "div",
});
const emit = defineEmits<{ dismiss: []; countdownComplete: [] }>();
const attrs = useAttrs();

const dismissed = ref(false);
function dismiss(event: MouseEvent) {
  // The banner is about to go, with focus on this button: it goes to the
  // nearest thing left instead of the page.
  const banner = (event.currentTarget as HTMLElement | null)?.closest<HTMLElement>(".block-banner");
  if (banner != null) blockFocusBeside(banner);
  dismissed.value = true;
  emit("dismiss");
}

const card = computed(() => props.variant === "card");
const host = computed(() =>
  hostAttrs(
    attrs,
    cx(
      blockBannerStyles({
        variant: props.variant,
        tone: props.tone,
        dismissible: props.dismissible,
      }),
      card.value && blockContainerStyles({ width: props.width }),
    ),
    {
      role: "region",
      ...(namedByCaller(attrs) ? {} : { "aria-label": props.regionLabel }),
      // Inverse takes the other mode's tokens; brand is a class only.
      ...blockToneAttributes(props.tone === "brand" ? "default" : props.tone),
    },
  ),
);
</script>

<template>
  <BlockHost v-if="!dismissed" :tag="as" v-bind="host">
    <div class="block-banner__panel">
      <div class="block-banner__content">
        <span v-if="card && icon != null" class="block-banner__icon"
          ><FeaturedIcon :icon="icon" size="md"
        /></span>
        <div class="block-banner__text">
          <template v-if="card">
            <BlockHost
              v-if="title != null"
              :tag="`h${headingLevel}`"
              class="block-banner__title text-strong-heading-small"
              >{{ title }}</BlockHost
            >
            <p class="block-banner__message text-default-body-medium">{{ message }}</p>
          </template>
          <!-- The icon sits in the sentence's first line, so the two never part. -->
          <p v-else class="block-banner__message text-default-body-medium">
            <span v-if="icon != null" class="block-banner__icon"
              ><Icon :name="icon" :size="20" /></span
            ><template v-if="title != null"
              ><strong class="block-banner__title">{{ title }}</strong
              >{{ " " }}</template
            >{{ message }}
          </p>
        </div>
        <BlockCountdown
          v-if="countdown != null"
          :countdown="countdown"
          wrapper-class="block-banner__countdown"
          placeholder-class="block-banner__placeholder"
          :size="card ? 'md' : 'sm'"
          @complete="emit('countdownComplete')"
        />
        <div v-if="action != null" class="block-banner__action">
          <BlockLink :link="action" :link-as="linkAs" intent="link" :size="card ? 'md' : 'sm'" />
        </div>
      </div>
      <Button
        v-if="dismissible"
        intent="ghost"
        size="sm"
        :icon="glyph('close')"
        :aria-label="dismissLabel"
        class="block-banner__dismiss"
        @click="dismiss"
      />
    </div>
  </BlockHost>
</template>
