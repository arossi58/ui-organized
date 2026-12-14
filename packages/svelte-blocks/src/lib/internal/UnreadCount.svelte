<!--
  An unread count: a solid brand Tag whose number is drawn and hidden, and
  whose words (`label`, such as "Unread: 3") are said in a visually hidden
  span with the block's own class for it. Draw it only when `label` is not
  empty: `blockUnreadLabel` is empty for nothing unread. React's
  `UnreadCount` (react-blocks' internal/collab.tsx) renders the same markup.
-->
<script lang="ts">
  import { Tag } from "@ui-organized/svelte";
  import type { UnreadCountProps } from "./types.js";

  let { count, label, class: className, srClass }: UnreadCountProps = $props();
</script>

<Tag variant="brand" appearance="solid" size="sm" class={className}>
  <span aria-hidden="true">{count}</span>
  <span class={srClass}>{label}</span>
</Tag>
