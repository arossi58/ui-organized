import { describe, it, expect, afterEach, vi } from "vitest";
// Gets the mocked Ark: vitest hoists the `vi.mock` below above this import.
import { useToastManager } from "./Toast.js";

/**
 * `update()` maps `actionProps` to Ark's `action`, as `add()` does (#300).
 *
 * The toaster is module-private here (Vue and Svelte export theirs), so the
 * store is caught on its way out of Ark's `createToaster` and read directly:
 * the mapping is the whole fix, and the store is what `<ToastProvider>`
 * renders from.
 */
const captured = vi.hoisted(() => ({
  store: undefined as
    | undefined
    | {
        getVisibleToasts(): {
          id: string;
          title?: unknown;
          action?: { label: string; onClick(): void };
        }[];
        remove(id?: string): void;
      },
}));

vi.mock("@ark-ui/react", async (importOriginal) => {
  const ark = await importOriginal<typeof import("@ark-ui/react")>();
  return {
    ...ark,
    createToaster: (...args: Parameters<typeof ark.createToaster>) => {
      const store = ark.createToaster(...args);
      captured.store = store as unknown as typeof captured.store;
      return store;
    },
  };
});

describe("useToastManager().update", () => {
  const find = (id: string) => captured.store!.getVisibleToasts().find((toast) => toast.id === id);
  afterEach(() => captured.store?.remove());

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
