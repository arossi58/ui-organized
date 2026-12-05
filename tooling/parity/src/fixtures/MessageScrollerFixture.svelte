<script lang="ts">
  import { MessageScroller } from "@ui-organized/svelte";
  // `tall` stands for a log that overflows; see cases/MessageScroller.tsx.
  let { tall = false, ...props }: Record<string, any> = $props();
  const lines = Array.from({ length: tall ? 12 : 2 }, (_, i) => i + 1);
</script>

<MessageScroller {...props} class={tall ? "parity-tall" : undefined}
  >{#each lines as n (n)}<p>Message {n}</p>{/each}</MessageScroller
>
