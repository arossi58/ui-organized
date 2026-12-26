import type { ControlSize } from "@ui-organized/core";

export interface ClipboardProps {
  /** The text copied to the clipboard. */
  value: string;
  /** Accessible label text rendered above the control. */
  label?: string;
  /** Helper text rendered below the control. */
  helperText?: string;
  /**
   * Layout. `input` shows the value in a read-only field with a copy button
   * attached; `button` is the button alone. Defaults to 'input'.
   */
  variant?: "input" | "button";
  /** Size variant. Defaults to 'md'. */
  size?: ControlSize;
  /** Text on the trigger before copying. Defaults to 'Copy'. */
  copyLabel?: string;
  /** Text on the trigger just after copying. Defaults to 'Copied'. */
  copiedLabel?: string;
  /**
   * Milliseconds the copied state stays visible before reverting.
   * Defaults to 3000.
   */
  timeout?: number;
  /** Called with `true` each time a copy succeeds. */
  onStatusChange?: (copied: boolean) => void;
  /**
   * Called with the reason when a copy fails, such as a browser refusing
   * clipboard access. The trigger stays on `copyLabel`.
   */
  onCopyError?: (error: unknown) => void;
  class?: string;
}
