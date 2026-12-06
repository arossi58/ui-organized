import { Toast, Toaster, createToaster, useLocaleContext } from "@ark-ui/react";
import { Icon } from "../Icon/index.js";
import type { SystemGlyph } from "@ui-organized/core";
import { toastStyles } from "@ui-organized/core";
import type { ToastProviderProps, ToastOptions, ToastStatus } from "./Toast.types.js";
import "@ui-organized/core/components/Toast/Toast.css";
import { glyph } from "../../icons/glyph.js";

// Ark uses a standalone toaster instance (not a React context manager). One
// module-level instance backs both the rendered region and the imperative API.
// Annotated pure, so an app that never shows a toast doesn't carry Ark's toast
// store: unannotated, a bundler has to keep a top-level call it can't see into.
const toaster = /* @__PURE__ */ createToaster({
  placement: "bottom-end",
  overlap: false,
  gap: 8,
  duration: 5000,
});

const STATUS_ICON: Record<ToastStatus, SystemGlyph> = {
  info: "info",
  success: "check-circle",
  warning: "alert-triangle",
  error: "alert-circle",
};

/** Map a toast's free-form `type` to one of our four statuses. */
function resolveStatus(type: string | undefined): ToastStatus {
  return type === "success" || type === "warning" || type === "error" ? type : "info";
}

/**
 * Wrap your app once. Trigger toasts imperatively with the manager:
 *
 * ```tsx
 * const toast = useToastManager();
 * toast.add({ title: "Saved", description: "Your changes are live.", type: "success" });
 * ```
 */
export function ToastProvider({ children }: ToastProviderProps) {
  const { dir } = useLocaleContext();
  return (
    <>
      {children}
      {/* zag turns "bottom-end" into a physical corner from the machine's
          direction, then places it with logical insets, which turn it round a
          second time under rtl. So the machine always runs left to right, where
          "end" is the right, and the viewport's CSS direction is the real one:
          its inset-inline-end is then the right in ltr and the left in rtl.
          Since Ark 5.40 a Toaster's `dir` feeds the machine (and the viewport's
          own `dir` attribute), so the real direction travels as a style, and
          each toast states it again for anything that reads the attribute. */}
      <Toaster toaster={toaster} className="toast__viewport" dir="ltr" style={{ direction: dir }}>
        {(toast) => {
          const status = resolveStatus(toast.type);
          return (
            <Toast.Root key={toast.id} className={toastStyles({ status })} dir={dir}>
              <span className="toast__icon">
                <Icon name={glyph(STATUS_ICON[status])} size={20} />
              </span>
              <div className="toast__content">
                <Toast.Title className="toast__title text-strong-body-medium">{toast.title}</Toast.Title>
                <Toast.Description className="toast__description text-default-body-medium">
                  {toast.description}
                </Toast.Description>
              </div>
              {toast.action && (
                <Toast.ActionTrigger className="toast__action text-emphasis-body-small">
                  {toast.action.label}
                </Toast.ActionTrigger>
              )}
              <Toast.CloseTrigger className="toast__close" aria-label="Dismiss">
                <Icon name={glyph("close")} size={20} />
              </Toast.CloseTrigger>
            </Toast.Root>
          );
        }}
      </Toaster>
    </>
  );
}

// Preserve the Base UI manager surface (`add`/`close`/`update`) over Ark's
// toaster (`create`/`dismiss`/`update`), and map `actionProps` -> Ark `action`.
const manager = {
  add(options: ToastOptions): string {
    const { actionProps, ...rest } = options;
    return toaster.create({
      ...rest,
      action: actionProps?.children
        ? { label: actionProps.children, onClick: actionProps.onClick ?? (() => {}) }
        : undefined,
    });
  },
  close(id: string) {
    toaster.dismiss(id);
  },
  update(id: string, options: ToastOptions) {
    const { actionProps, ...rest } = options;
    toaster.update(id, rest);
  },
};

/** Hook returning `{ add, close, update }` for imperative toasts. */
export function useToastManager() {
  return manager;
}
