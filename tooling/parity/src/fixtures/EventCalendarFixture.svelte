<script lang="ts">
  import { EventCalendar } from "@ui-organized/svelte-blocks";
  import type { ParitySlots } from "../../browser/fixtures/blockMarketing.js";
  import { EVENT_CALENDAR_FORMATS } from "../../browser/fixtures/blockEventCalendar.js";
  // The previous and next glyphs resolve through the stub icon set.
  import "./svelteIcons.js";
  import { paritySlot, slotProps } from "./svelteBlockSlots.js";
  // `slots`, `activatable` and `slotsActivatable` are the fixture's to read,
  // never the block's: see blockEventCalendar.ts. The `event` slot stands for
  // `eventContent`, drawn the same for every event.
  let {
    slots,
    activatable,
    slotsActivatable,
    ...props
  }: { slots?: ParitySlots; activatable?: boolean; slotsActivatable?: boolean } & Record<
    string,
    any
  > = $props();
  const ignore = () => {};
  const { event, ...others } = $derived(slots ?? {});

  // What the block holds for itself when the case gives no `view` or `date`.
  let view = $state<string | undefined>();
  let date = $state<string | undefined>();
</script>

<!--
  A case that gives `view` or `date` is a caller that holds it and doesn't
  move it: a binding whose setter ignores what is written, React's controlled
  prop with no handler. One the case doesn't give is bound to the fixture's
  own state, which starts unset, as a caller that passes nothing.
-->
<EventCalendar
  {...props as any}
  {...EVENT_CALENDAR_FORMATS}
  onEventActivate={activatable ? ignore : undefined}
  onSlotActivate={slotsActivatable ? ignore : undefined}
  eventContent={event !== undefined ? paritySlot("event", event) : undefined}
  {...slotProps(others)}
  bind:view={
    () => ("view" in props ? props.view : view),
    (next) => {
      if (!("view" in props)) view = next;
    }
  }
  bind:date={
    () => ("date" in props ? props.date : date),
    (next) => {
      if (!("date" in props)) date = next;
    }
  }
/>
