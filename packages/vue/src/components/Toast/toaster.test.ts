import { describe, it, expect, afterEach, vi } from "vitest";
import { toaster, useToastManager } from "./toaster.js";

/**
 * `update()` maps `actionProps` to Ark's `action`, as `add()` does (#300).
 *
 * Read off the store rather than the DOM: the mapping is the whole fix, and
 * the store is what `<ToastProvider>` renders from.
 */
describe("useToastManager().update", () => {
  const find = (id: string) => toaster.getVisibleToasts().find((toast) => toast.id === id);
  afterEach(() => toaster.remove());

  it("gives a toast the action the update passes", () => {
    const undo = vi.fn();
    const manager = useToastManager();
    const id = manager.add({ title: "Deleting…" });
    manager.update(id, { title: "Deleted", actionProps: { children: "Undo", onClick: undo } });

    const toast = find(id);
    expect(toast?.title).toBe("Deleted");
    expect(toast?.action?.label).toBe("Undo");
    toast?.action?.onClick();
    expect(undo).toHaveBeenCalledOnce();
  });

  it("keeps the action when an update leaves actionProps out", () => {
    // Zag merges an update over the toast, so passing `action: undefined` for
    // every update would quietly take the button away.
    const manager = useToastManager();
    const id = manager.add({ title: "Deleted", actionProps: { children: "Undo" } });
    manager.update(id, { description: "3 files" });
    expect(find(id)?.action?.label).toBe("Undo");
  });
});
