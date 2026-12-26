/**
 * The toaster instance and the imperative surface over it.
 *
 * Ark uses a standalone toaster rather than a framework context manager, so one
 * module-level instance backs both the rendered region and the API — the same
 * shape the React and Svelte packages have, and the reason `useToastManager()`
 * returns a static object rather than holding any state.
 *
 * It lives in a plain `.ts` file, separate from the provider component, so a
 * caller can import the manager without importing a component.
 */
import { createToaster } from "@ark-ui/vue";
import type { SystemGlyph } from "@ui-organized/core";
import type { ToastOptions, ToastStatus } from "./Toast.types.js";

export const toaster = createToaster({
  placement: "bottom-end",
  overlap: false,
  gap: 8,
  duration: 5000,
});

export const STATUS_ICON: Record<ToastStatus, SystemGlyph> = {
  info: "info",
  success: "check-circle",
  warning: "alert-triangle",
  error: "alert-circle",
};

/** Map a toast's free-form `type` to one of our four statuses. */
export function resolveStatus(type: string | undefined): ToastStatus {
  return type === "success" || type === "warning" || type === "error" ? type : "info";
}

/** `actionProps`, the manager's spelling, as Ark's `action`. */
function toAction(actionProps: ToastOptions["actionProps"]) {
  return actionProps?.children
    ? { label: actionProps.children, onClick: actionProps.onClick ?? (() => {}) }
    : undefined;
}

/**
 * The manager surface: `add`/`close`/`update` over Ark's
 * `create`/`dismiss`/`update`, with `actionProps` mapped to Ark's `action`.
 * Kept identical to the other libraries so the same code reads the same way.
 */
const manager = {
  add(options: ToastOptions): string {
    const { actionProps, ...rest } = options;
    return toaster.create({
      ...rest,
      action: toAction(actionProps),
    });
  },
  close(id: string) {
    toaster.dismiss(id);
  },
  /**
   * Change a toast in place. This is Zag's `update`, which all four libraries
   * follow:
   *
   * - Fields the update does not mention keep their values. Pass `actionProps`
   *   to replace the action; leave it out to keep the one the toast has.
   * - The countdown restarts, at the full duration, only when `type` or
   *   `duration` changes. A new title or description keeps the time the toast
   *   already had: change the duration too if the new text needs longer.
   * - An id that is no longer showing (closed and gone, or never added) raises
   *   a new toast from these options alone.
   * - A toast still playing its exit transition is left to finish.
   */
  update(id: string, options: ToastOptions) {
    const { actionProps, ...rest } = options;
    // Only when passed: Zag merges the update over the toast, so an `action`
    // key, even an undefined one, would take away the action the toast had.
    toaster.update(
      id,
      "actionProps" in options ? { ...rest, action: toAction(actionProps) } : rest,
    );
  },
};

/**
 * Returns `{ add, close, update }` for imperative toasts.
 *
 * Named `useToastManager` to match the other libraries, though it is not a
 * composable and can be called anywhere — there is no state behind it.
 */
export function useToastManager() {
  return manager;
}
