import { DestroyRef, ElementRef, afterNextRender, inject } from "@angular/core";
import { blockFocusFallback, type BlockFocusElement } from "@ui-organized/blocks-core";

/**
 * While the block is on the page, hand focus on whenever a control inside its
 * host is disabled while it has it (blocks-core's `blockFocusFallback`).
 * `next` is the block's own rule from blocks-core, which names where focus
 * goes for the control it was taken from. Attached after the first render,
 * so a server render never listens. Call it in the block's constructor (an
 * injection context). Internal: not exported.
 */
export function blockFocusFallbackOnHost(
  next: (lost: BlockFocusElement) => BlockFocusElement | null,
): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  let stop: (() => void) | undefined;
  let destroyed = false;
  inject(DestroyRef).onDestroy(() => {
    destroyed = true;
    stop?.();
  });
  afterNextRender(() => {
    if (!destroyed) stop = blockFocusFallback(host, next);
  });
}
