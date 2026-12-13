<!--
  The top of a person's or a team's page: an avatar, their name as the page's
  heading, a handle, a role, a bio, a row of short facts, a few figures, the
  page's actions and its tabs. With `layout="cover"`, a picture across the
  top that the avatar rides up over.

  Not a section band: a `<header>` that takes a Section's `tone` and nothing
  else of its layout, so it sits at the top of whatever page holds it. The
  avatar is decoration, since the name is the heading right beside it. The
  figures are a description list, each a label and its value, and a figure
  that links is named for both. React's ProfileHeader renders the same markup.
-->
<script lang="ts">
  import { Avatar, Icon, Tag } from "@ui-organized/svelte";
  import {
    blockProfileHeaderStyles,
    blockToneAttributes,
    cx,
    profileDetailKey,
    profileStatKey,
  } from "@ui-organized/blocks-core";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import type { ProfileHeaderProps } from "../../types.js";

  let {
    profile,
    layout = "plain",
    cover,
    headingLevel = 1,
    avatarSize = "xl",
    stats,
    statsLabel = "Stats",
    actions,
    tabs,
    align = "start",
    tone = "default",
    link,
    as = "header",
    class: className,
    ...rest
  }: ProfileHeaderProps = $props();

  const details = $derived(profile.details);
</script>

<svelte:element
  this={as}
  {...rest}
  {...blockToneAttributes(tone)}
  class={cx(blockProfileHeaderStyles({ layout, align, tone, avatarSize }), className)}
>
  {#if layout === "cover" && cover}
    <div class="block-profile-header__cover">{@render cover()}</div>
  {/if}
  <div class="block-profile-header__inner">
    <div class="block-profile-header__main">
      <Avatar
        class="block-profile-header__avatar"
        aria-hidden="true"
        size={avatarSize}
        name={profile.name}
        src={profile.avatar}
        alt=""
      />
      <div class="block-profile-header__identity">
        <div class="block-profile-header__title">
          <svelte:element
            this={`h${headingLevel}`}
            class="block-profile-header__name text-strong-heading-large"
          >
            {profile.name}
          </svelte:element>
          {#if profile.badge != null}
            <Tag variant={profile.badgeTone ?? "neutral"} appearance="subtle" size="sm">
              {profile.badge}
            </Tag>
          {/if}
        </div>
        {#if profile.handle != null}
          <p class="block-profile-header__handle text-default-body-medium">{profile.handle}</p>
        {/if}
        {#if profile.description != null}
          <p class="block-profile-header__description text-default-body-medium">
            {profile.description}
          </p>
        {/if}
      </div>
      {#if actions}
        <div class="block-profile-header__actions">{@render actions()}</div>
      {/if}
    </div>
    {#if profile.bio != null}
      <p class="block-profile-header__bio text-default-body-large">{profile.bio}</p>
    {/if}
    {#if details != null && details.length > 0}
      <ul class="block-profile-header__details text-default-body-medium">
        {#each details as detail, index (profileDetailKey({ label: detail.label }, index))}
          <li class="block-profile-header__detail">
            {#if detail.icon != null}
              <span class="block-profile-header__detail-icon">
                <Icon name={detail.icon} size={16} />
              </span>
            {/if}
            {#if detail.href != null}
              <BlockLinkButton
                link={{ label: detail.label, href: detail.href, onClick: detail.onClick }}
                render={link}
                class="block-profile-header__link"
              />
            {:else}
              <span class="block-profile-header__detail-label">{detail.label}</span>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
    {#if stats != null && stats.length > 0}
      <div class="block-profile-header__stats" role="group" aria-label={statsLabel}>
        <dl class="block-profile-header__stat-list">
          {#each stats as stat (profileStatKey(stat))}
            <div class="block-profile-header__stat">
              <dt class="block-profile-header__stat-label text-default-body-small">{stat.label}</dt>
              <dd class="block-profile-header__stat-value text-strong-body-large">
                {#if stat.href != null}
                  <BlockLinkButton
                    link={{ label: stat.value, href: stat.href, onClick: stat.onClick }}
                    render={link}
                    class="block-profile-header__link"
                    aria-label={`${stat.value} ${stat.label}`}
                  />
                {:else}
                  {stat.value}
                {/if}
              </dd>
            </div>
          {/each}
        </dl>
      </div>
    {/if}
  </div>
  {#if tabs}
    <div class="block-profile-header__tabs">{@render tabs()}</div>
  {/if}
</svelte:element>
