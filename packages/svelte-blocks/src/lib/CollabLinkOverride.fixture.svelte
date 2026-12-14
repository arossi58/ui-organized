<!--
  Test fixture: Wave 6's blocks whose links render through each block's
  `link` snippet, as a router's link component would: an anchor with its own
  `href`, holding the content the block hands over.
-->
<script lang="ts">
  import type { ButtonPropsFn } from "@ui-organized/svelte";
  import type { Snippet } from "svelte";
  import ActivityFeed from "./components/ActivityFeed/ActivityFeed.svelte";
  import KanbanBoard from "./components/KanbanBoard/KanbanBoard.svelte";
  import OnboardingChecklist from "./components/OnboardingChecklist/OnboardingChecklist.svelte";
  import type {
    ActivityFeedItem,
    BlockLink,
    KanbanBoardColumn,
    OnboardingChecklistTask,
  } from "./types.js";

  let {
    items,
    columns,
    tasks,
    onLink,
  }: {
    items: ActivityFeedItem[];
    columns: KanbanBoardColumn[];
    tasks: OnboardingChecklistTask[];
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

<ActivityFeed title="Activity" {items} {link} />
<KanbanBoard title="Board" {columns} {link} />
<OnboardingChecklist
  title="Get started"
  {tasks}
  progressLabel={"{completed} of {total}"}
  expandFirstIncomplete={false}
  {link}
/>
