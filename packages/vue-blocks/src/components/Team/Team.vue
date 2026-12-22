<!--
  A heading over the people behind a product: a grid of faces, cards with a
  bio and links, a row each, or a wall of avatars. Slots: `actions` and
  `invite`, a last cell after the people.

  The people are a list, so a screen reader hears how many there are. An
  avatar is hidden beside the name it repeats; in a wall, where there is no
  name to read, each avatar is named for its person, and a link when their
  first link goes somewhere. An icon link is named by its label. React's Team
  renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { Avatar, AvatarLabel, Card, Tooltip } from "@ui-organized/vue";
import {
  blockGridStyles,
  blockTeamStyles,
  cx,
  teamColumns,
  teamMemberKey,
  teamWallLink,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import BlockLink from "../../internal/BlockLink.vue";
import Section from "../Section/Section.vue";
import TeamLinks from "./TeamLinks.vue";
import type { TeamMember, TeamMemberLink, TeamProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["actions", "invite"]);
const props = withDefaults(defineProps<TeamProps>(), {
  headingLevel: 2,
  variant: "grid",
  align: "center",
  as: "section",
});
const slots = defineSlots<{ actions?: () => unknown; invite?: () => unknown }>();
const attrs = useAttrs();
const titleId = useId();

/** A member's avatar. Hidden from a screen reader: their name is beside it, or names it. */
const avatar = (member: TeamMember) => ({
  class: "block-team__avatar",
  "aria-hidden": "true" as const,
  size: "xl" as const,
  name: member.name,
  src: member.avatar,
  alt: "",
});

// A wall's avatar follows the member's first link when it goes somewhere: an
// `href`, or a `to` the block's `linkAs` can follow (React's `render`).
const wallLink = (member: TeamMember) =>
  teamWallLink<TeamMemberLink>(
    member.links,
    (link) => link.href != null || (props.linkAs != null && link.to !== undefined),
  );

const host = computed(() =>
  hostAttrs(
    attrs,
    blockTeamStyles({ variant: props.variant, align: props.align }),
    props.title != null && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
const listClass = computed(() =>
  cx(
    (props.variant === "grid" || props.variant === "cards") &&
      blockGridStyles({
        columns: teamColumns(props.variant, props.columns),
        gap: props.variant === "grid" ? "lg" : "md",
      }),
    "block-team__list",
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-team__layout">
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
      <ul :class="listClass">
        <li v-for="member in members" :key="teamMemberKey(member)" class="block-team__item">
          <Card v-if="variant === 'cards'" padding="none" class="block-team__card">
            <div class="block-team__body">
              <Avatar v-bind="avatar(member)" />
              <div class="block-team__text">
                <p class="block-team__name text-strong-body-large">{{ member.name }}</p>
                <p v-if="member.role != null" class="block-team__role text-default-body-medium">
                  {{ member.role }}
                </p>
              </div>
              <p v-if="member.bio != null" class="block-team__bio text-default-body-medium">
                {{ member.bio }}
              </p>
              <TeamLinks :links="member.links" :link-as="linkAs" />
            </div>
          </Card>
          <template v-else-if="variant === 'list'">
            <AvatarLabel
              class="block-team__person"
              size="lg"
              :name="member.name"
              :description="member.role"
              :src="member.avatar"
            />
            <p v-if="member.bio != null" class="block-team__bio text-default-body-medium">
              {{ member.bio }}
            </p>
            <TeamLinks :links="member.links" :link-as="linkAs" />
          </template>
          <!-- Named in a Tooltip and by its accessible name: a link to the
               member's first link when that goes somewhere, a picture
               otherwise. -->
          <Tooltip v-else-if="variant === 'wall'" :content="member.name" as-child>
            <BlockLink
              v-if="wallLink(member)"
              class="block-team__wall-link"
              :aria-label="member.name"
              :link="wallLink(member)!"
              :link-as="linkAs"
              ><Avatar v-bind="avatar(member)"
            /></BlockLink>
            <div v-else class="block-team__wall-avatar" role="img" :aria-label="member.name">
              <Avatar v-bind="avatar(member)" />
            </div>
          </Tooltip>
          <template v-else>
            <Avatar v-bind="avatar(member)" />
            <div class="block-team__text">
              <p class="block-team__name text-strong-body-large">{{ member.name }}</p>
              <p v-if="member.role != null" class="block-team__role text-default-body-medium">
                {{ member.role }}
              </p>
            </div>
          </template>
        </li>
        <li v-if="slots.invite" class="block-team__item block-team__item--invite">
          <Card v-if="variant === 'cards'" padding="none" class="block-team__card">
            <div class="block-team__invite"><slot name="invite" /></div>
          </Card>
          <div v-else class="block-team__invite"><slot name="invite" /></div>
        </li>
      </ul>
    </div>
  </Section>
</template>
