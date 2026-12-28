import { useEffect, type RefObject } from "react";
import { blockFocusFallback, type BlockFocusElement } from "@ui-organized/blocks-core";

/**
 * While the block is mounted, hand focus on whenever a control inside its
 * root is disabled while it has it (blocks-core's `blockFocusFallback`).
 * `next` is the block's own rule from blocks-core, which names where focus
 * goes for the control it was taken from.
 */
export function useFocusFallback(
  root: RefObject<HTMLElement | null>,
  next: (lost: BlockFocusElement) => BlockFocusElement | null,
): void {
  useEffect(() => {
    const element = root.current;
    if (element == null) return;
    return blockFocusFallback(element, next);
  }, [root, next]);
}
