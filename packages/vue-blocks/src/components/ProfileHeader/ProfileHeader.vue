<!--
  The top of a person's or a team's page: an avatar, their name as the page's
  heading, a handle, a role, a bio, a row of short facts, a few figures, the
  page's actions and its tabs. With `layout="cover"`, a picture across the top
  that the avatar rides up over. Slots: `cover`, `actions` and `tabs`.

  Not a section band: a `<header>` that takes a Section's `tone` and nothing
  else of its layout, so it sits at the top of whatever page holds it. The
  avatar is decoration, since the name is the heading right beside it. The
  figures are a description list, each a label and its value, and a figure
  that links is named for both. React's ProfileHeader renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs } from "vue";
import { Avatar, Icon, Tag } from "@ui-organized/vue";
import {
  blockProfileHeaderStyles,
  blockToneAttributes,
  profileDetailKey,
  profileStatKey,
} from "@ui-organized/blocks-core";
import { hostAttrs } from "../../internal/host.js";
import { BlockHost } from "../../internal/BlockHost.js";
import BlockLink from "../../internal/BlockLink.vue";
import type { ProfileHeaderProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<ProfileHeaderProps>(), {
  layout: "plain",
  headingLevel: 1,
  avatarSize: "xl",
  statsLabel: "Stats",
  align: "start",
  tone: "default",
  as: "header",
});
const slots = defineSlots<{
  cover?: () => unknown;
  actions?: () => unknown;
  tabs?: () => unknown;
}>();
useBlockSlots(["cover", "actions", "tabs"]);
const attrs = useAttrs();

// A link goes somewhere: an `href`, or a `to` the block's `linkAs` can follow.
const linked = (link: { href?: string; to?: string | object }) =>
  link.href != null || (props.linkAs != null && link.to !== undefined);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockProfileHeaderStyles({
      layout: props.layout,
      align: props.align,
      tone: props.tone,
      avatarSize: props.avatarSize,
    }),
    blockToneAttributes(props.tone),
  ),
);
</script>

<template>
  <BlockHost :tag="as" v-bind="host">
    <div v-if="layout === 'cover' && slots.cover" class="block-profile-header__cover">
      <slot name="cover" />
    </div>
    <div class="block-profile-header__inner">
      <div class="block-profile-header__main">
        <Avatar
          class="block-profile-header__avatar"
          aria-hidden="true"
          :size="avatarSize"
          :name="profile.name"
          :src="profile.avatar"
          alt=""
        />
        <div class="block-profile-header__identity">
          <div class="block-profile-header__title">
            <BlockHost
              :tag="`h${headingLevel}`"
              class="block-profile-header__name text-strong-heading-large"
              >{{ profile.name }}</BlockHost
            >
            <Tag
              v-if="profile.badge != null"
              :variant="profile.badgeTone ?? 'neutral'"
              appearance="subtle"
              size="sm"
              >{{ profile.badge }}</Tag
            >
          </div>
          <p
            v-if="profile.handle != null"
            class="block-profile-header__handle text-default-body-medium"
          >
            {{ profile.handle }}
          </p>
          <p
            v-if="profile.description != null"
            class="block-profile-header__description text-default-body-medium"
          >
            {{ profile.description }}
          </p>
        </div>
        <div v-if="slots.actions" class="block-profile-header__actions">
          <slot name="actions" />
        </div>
      </div>
      <p v-if="profile.bio != null" class="block-profile-header__bio text-default-body-large">
        {{ profile.bio }}
      </p>
      <ul
        v-if="profile.details != null && profile.details.length > 0"
        class="block-profile-header__details text-default-body-medium"
      >
        <li
          v-for="(detail, index) in profile.details"
          :key="profileDetailKey({ label: detail.label }, index)"
          class="block-profile-header__detail"
        >
          <span v-if="detail.icon != null" class="block-profile-header__detail-icon"
            ><Icon :name="detail.icon" :size="16"
          /></span>
          <BlockLink
            v-if="linked(detail)"
            class="block-profile-header__link"
            :link="{
              label: detail.label,
              href: detail.href,
              to: detail.to,
              onClick: detail.onClick,
            }"
            :link-as="linkAs"
          />
          <span v-else class="block-profile-header__detail-label">{{ detail.label }}</span>
        </li>
      </ul>
      <div
        v-if="stats != null && stats.length > 0"
        class="block-profile-header__stats"
        role="group"
        :aria-label="statsLabel"
      >
        <dl class="block-profile-header__stat-list">
          <div v-for="stat in stats" :key="profileStatKey(stat)" class="block-profile-header__stat">
            <dt class="block-profile-header__stat-label text-default-body-small">
              {{ stat.label }}
            </dt>
            <dd class="block-profile-header__stat-value text-strong-body-large">
              <BlockLink
                v-if="linked(stat)"
                class="block-profile-header__link"
                :aria-label="`${stat.value} ${stat.label}`"
                :link="{ label: stat.value, href: stat.href, to: stat.to, onClick: stat.onClick }"
                :link-as="linkAs"
              /><template v-else>{{ stat.value }}</template>
            </dd>
          </div>
        </dl>
      </div>
    </div>
    <div v-if="slots.tabs" class="block-profile-header__tabs"><slot name="tabs" /></div>
  </BlockHost>
</template>
