<!--
  Test fixture: Wave 3's blocks whose links render through each block's `link`
  snippet, as a router's link component would: an anchor with its own `href`,
  holding the content the block hands over (a title, a crumb's label, an icon
  or a LinkPage link's text).
-->
<script lang="ts">
  import type { ButtonPropsFn } from "@ui-organized/svelte";
  import type { Snippet } from "svelte";
  import BlogPosts from "./components/BlogPosts/BlogPosts.svelte";
  import Careers from "./components/Careers/Careers.svelte";
  import Changelog from "./components/Changelog/Changelog.svelte";
  import DetailHeader from "./components/DetailHeader/DetailHeader.svelte";
  import Events from "./components/Events/Events.svelte";
  import LinkPage from "./components/LinkPage/LinkPage.svelte";
  import Portfolio from "./components/Portfolio/Portfolio.svelte";
  import type {
    BlockCategoryData,
    BlockLink,
    BlogPost,
    CareersJob,
    ChangelogRelease,
    DetailHeaderBreadcrumb,
    DetailHeaderMetaItem,
    EventItem,
    LinkPageItem,
    LinkPageSocial,
    PortfolioItem,
  } from "./types.js";

  let {
    crumbs = [],
    meta = [],
    posts = [],
    items = [],
    jobs = [],
    departments = [],
    events = [],
    releases = [],
    links = [],
    socials = [],
  }: {
    crumbs?: DetailHeaderBreadcrumb[];
    meta?: DetailHeaderMetaItem[];
    posts?: BlogPost[];
    items?: PortfolioItem[];
    jobs?: CareersJob[];
    departments?: BlockCategoryData[];
    events?: EventItem[];
    releases?: ChangelogRelease[];
    links?: LinkPageItem[];
    socials?: LinkPageSocial[];
  } = $props();
</script>

{#snippet link(item: BlockLink, props: ButtonPropsFn, content: Snippet)}
  <a href={`#routed-${item.href?.slice(1)}`} data-router="" {...props()}>{@render content()}</a>
{/snippet}
{#snippet none()}<p>None</p>{/snippet}

<DetailHeader title="Entry" breadcrumbs={crumbs} {meta} {link} />
<BlogPosts title="Posts" {posts} {link} />
<Portfolio title="Work" {items} {link} />
<Careers title="Roles" {jobs} {departments} filter="none" noJobs={none} {link} />
<Events title="Events" {events} {link} />
<Changelog title="Changelog" {releases} {link} />
<LinkPage name="Vinny Rossi" {links} {socials} {link} />
