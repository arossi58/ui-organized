<!--
  A heading over the people behind a product: a grid of faces, cards with a
  bio and links, a row each, or a wall of avatars.

  The people are a list, so a screen reader hears how many there are. An
  avatar is hidden beside the name it repeats; in a wall, where there is no
  name to read, each avatar is named for its person, and a link when their
  first link goes somewhere. An icon link is named by its label. React's Team
  renders the same markup, but for a wall's tooltips: see `wallAvatar`.
-->
<script lang="ts">
  import { Avatar, AvatarLabel, Card, Tooltip } from "@ui-organized/svelte";
  import {
    blockGridStyles,
    blockTeamStyles,
    cx,
    teamColumns,
    teamMemberKey,
    teamWallLink,
  } from "@ui-organized/blocks-core";
  import BlockHeader from "../../internal/BlockHeader.svelte";
  import BlockLinkButton from "../../internal/BlockLinkButton.svelte";
  import Section from "../Section/Section.svelte";
  import type { TeamMember, TeamMemberLink, TeamProps } from "../../types.js";

  let {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    members,
    variant = "grid",
    align = "center",
    columns,
    invite,
    link,
    class: className,
    ...rest
  }: TeamProps = $props();

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  const gridded = $derived(variant === "grid" || variant === "cards");
</script>

<!-- A member's avatar. Hidden from a screen reader: their name is beside it, or names it. -->
{#snippet avatar(member: TeamMember)}
  <Avatar
    class="block-team__avatar"
    aria-hidden="true"
    size="xl"
    name={member.name}
    src={member.avatar}
    alt=""
  />
{/snippet}

<!-- The name and the role, stacked. -->
{#snippet text(member: TeamMember)}
  <div class="block-team__text">
    <p class="block-team__name text-strong-body-large">{member.name}</p>
    {#if member.role != null}
      <p class="block-team__role text-default-body-medium">{member.role}</p>
    {/if}
  </div>
{/snippet}

{#snippet bio(member: TeamMember)}
  {#if member.bio != null}
    <p class="block-team__bio text-default-body-medium">{member.bio}</p>
  {/if}
{/snippet}

<!-- Each link: the icon alone, named by its label, or the label as a text link. -->
{#snippet links(list: TeamMemberLink[] | undefined)}
  {#if list?.length}
    <ul class="block-team__links">
      {#each list as item, index (item.id ?? index)}
        <li>
          {#if item.icon != null}
            <BlockLinkButton
              link={item}
              render={link}
              intent="ghost"
              size="sm"
              icon={item.icon}
              aria-label={item.label}
            />
          {:else}
            <BlockLinkButton link={item} render={link} />
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
{/snippet}

<!--
  A wall's avatar, named by its accessible name: a link to the member's first
  link when that goes somewhere, a picture otherwise.

  React names each in a Tooltip too, whose trigger is the link or the picture
  itself. The Svelte library's Tooltip can only wrap its trigger in a button of
  its own, which may hold the picture but never a link, so here a picture has
  its Tooltip, inside that button, and a link has none. Once Tooltip can make
  its child the trigger, both go straight in one, as React's do.
-->
{#snippet wallAvatar(member: TeamMember)}
  {@const first = teamWallLink(member.links)}
  {#if first}
    <BlockLinkButton
      link={first}
      render={link}
      class="block-team__wall-link"
      aria-label={member.name}
    >
      {@render avatar(member)}
    </BlockLinkButton>
  {:else}
    <Tooltip content={member.name}>
      <div class="block-team__wall-avatar" role="img" aria-label={member.name}>
        {@render avatar(member)}
      </div>
    </Tooltip>
  {/if}
{/snippet}

<Section
  aria-labelledby={title != null && !named ? titleId : undefined}
  {...rest}
  class={cx(blockTeamStyles({ variant, align }), className)}
>
  <div class="block-team__layout">
    {#if title != null}
      <BlockHeader {titleId} {align} {eyebrow} {title} {description} {actions} {headingLevel} />
    {/if}
    <ul
      class={cx(
        gridded &&
          blockGridStyles({
            columns: teamColumns(variant, columns),
            gap: variant === "grid" ? "lg" : "md",
          }),
        "block-team__list",
      )}
    >
      {#each members as person (teamMemberKey(person))}
        <li class="block-team__item">
          {#if variant === "cards"}
            <Card padding="none" class="block-team__card">
              <div class="block-team__body">
                {@render avatar(person)}
                {@render text(person)}
                {@render bio(person)}
                {@render links(person.links)}
              </div>
            </Card>
          {:else if variant === "list"}
            <AvatarLabel
              class="block-team__person"
              size="lg"
              name={person.name}
              description={person.role}
              src={person.avatar}
            />
            {@render bio(person)}
            {@render links(person.links)}
          {:else if variant === "wall"}
            {@render wallAvatar(person)}
          {:else}
            {@render avatar(person)}
            {@render text(person)}
          {/if}
        </li>
      {/each}
      {#if invite != null}
        <li class="block-team__item block-team__item--invite">
          {#if variant === "cards"}
            <Card padding="none" class="block-team__card">
              <div class="block-team__invite">{@render invite()}</div>
            </Card>
          {:else}
            <div class="block-team__invite">{@render invite()}</div>
          {/if}
        </li>
      {/if}
    </ul>
  </div>
</Section>
