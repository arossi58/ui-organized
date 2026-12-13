<!--
  Test fixture: Wave 5's blocks whose links render through each block's
  `link` snippet, as a router's link component would: an anchor with its own
  `href`, holding the content the block hands over.
-->
<script lang="ts">
  import type { ButtonPropsFn } from "@ui-organized/svelte";
  import type { Snippet } from "svelte";
  import AuthForm from "./components/AuthForm/AuthForm.svelte";
  import ProfileHeader from "./components/ProfileHeader/ProfileHeader.svelte";
  import type { BlockLink, ProfileHeaderProfile, ProfileHeaderStat } from "./types.js";

  let {
    profile,
    stats,
    onLink,
  }: {
    profile: ProfileHeaderProfile;
    stats: ProfileHeaderStat[];
    onLink?: (href: string | undefined) => void;
  } = $props();
</script>

{#snippet link(item: BlockLink, props: ButtonPropsFn, content: Snippet)}
  <a
    href={`#routed-${item.href?.slice(1)}`}
    data-router=""
    {...props()}
    onclick={(event) => {
      event.preventDefault();
      item.onClick?.(event);
      onLink?.(item.href);
    }}>{@render content()}</a
  >
{/snippet}

<AuthForm
  mode="sign-in"
  title="Sign in"
  labels={{ email: "Email", password: "Password" }}
  submitLabel="Sign in"
  fieldLink={{ label: "Forgot password?", href: "#forgot" }}
  footerLink={{ text: "New here?", link: { label: "Create an account", href: "#sign-up" } }}
  {link}
/>
<ProfileHeader {profile} {stats} {link} />
