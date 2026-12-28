import { getCurrentInstance, onBeforeUnmount, onMounted } from "vue";
import { blockFocusFallback, type BlockFocusElement } from "@ui-organized/blocks-core";

/**
 * While the block is mounted, hand focus on whenever a control inside its
 * root is disabled while it has it (blocks-core's `blockFocusFallback`).
 * `next` is the block's own rule from blocks-core, which names where focus
 * goes for the control it was taken from. Call it from a block's setup: its
 * root is the element the block renders, every block having one.
 */
export function useFocusFallback(
  next: (lost: BlockFocusElement) => BlockFocusElement | null,
): void {
  const instance = getCurrentInstance();
  let stop: (() => void) | undefined;
  onMounted(() => {
    const root: unknown = instance?.proxy?.$el;
    if (typeof HTMLElement !== "undefined" && root instanceof HTMLElement) {
      stop = blockFocusFallback(root, next);
    }
  });
  onBeforeUnmount(() => stop?.());
}
