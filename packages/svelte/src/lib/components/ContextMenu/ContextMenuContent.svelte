<!-- Portalled surface, positioned at the cursor, holding the menu items. -->
<script lang="ts">
  import { Menu as ArkMenu, Portal, useMenuContext } from "@ark-ui/svelte";
  import { contextMenuOrigin } from "@ui-organized/core/context-menu";
  import { clsx } from "clsx";
  import { untrack } from "svelte";
  import { setAnchoredPositioning } from "../Popover/positioning.svelte.js";
  import type { ContextMenuContentProps } from "./ContextMenu.types.js";

  let {
    sideOffset = 4,
    alignOffset,
    container,
    class: className,
    children,
    ...contentProps
  }: ContextMenuContentProps = $props();

  // An accessor, not a value, so a later change to sideOffset reaches the Root —
  // see ../Popover/positioning.svelte.ts. No placement: the cursor anchor set by
  // ContextTrigger drives it.
  setAnchoredPositioning(() => ({
    gutter: sideOffset,
    offset: alignOffset != null ? { crossAxis: alignOffset } : undefined,
  }));

  // A menu the page opened, through `open` or `defaultOpen`, has no pointer to
  // hang from, and zag leaves it above the window: it is placed at the start
  // corner of its trigger area instead (#363). React's ContextMenu.tsx has the
  // whole story, `arrowPadding: 0` included.
  const menu = useMenuContext();
  // Whether a right-click or a long press placed it: zag names the content
  // after the context trigger once it has the pointer's position, and only then.
  const byPointer = $derived(
    menu().getContentProps()["aria-labelledby"] === menu().getContextTriggerProps().id,
  );
  const open = $derived(menu().open);
  // The positioner mounts a tick after this component (Ark's Portal), and zag
  // finds it by id, so nothing is placed until it is there.
  let positioner = $state<HTMLElement | null>(null);

  $effect(() => {
    if (!open || byPointer || !positioner) return;
    const root = positioner.getRootNode() as Document | ShadowRoot;
    untrack(() => {
      const area = root.getElementById(menu().getContextTriggerProps().id ?? "");
      if (!area) return;
      menu().reposition({
        getAnchorRect: () => ({ ...contextMenuOrigin(area), width: 0, height: 0 }),
        arrowPadding: 0,
      });
    });
  });
</script>

<Portal container={container ?? undefined}>
  <ArkMenu.Positioner bind:ref={positioner} class="context-menu__positioner">
    <ArkMenu.Content class={clsx("context-menu__popup", className)} {...contentProps}>
      {@render children?.()}
    </ArkMenu.Content>
  </ArkMenu.Positioner>
</Portal>
