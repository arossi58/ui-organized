<!--
  A person's avatar beside words that already name them (an actor's sentence,
  a comment's author line, a conversation's title), so it is decorative: no
  alt text, and hidden from assistive technology. Its initials come from the
  name when there is no photo. React's `PersonAvatar` (react-blocks'
  internal/collab.tsx) renders the same markup; every Wave 6 avatar is this.
-->
<script lang="ts">
  import { Avatar } from "@ui-organized/svelte";
  import type { PersonAvatarProps } from "./types.js";

  let { person }: PersonAvatarProps = $props();
</script>

<Avatar size="sm" name={person.name} src={person.avatar} alt="" aria-hidden="true" />
