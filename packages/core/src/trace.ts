/**
 * Trace's open state, shared by all four libraries. Pure.
 */

import type { TraceStepStatus } from "./components/Trace/Trace.styles.js";

/**
 * Whether a step with details is open, when the caller doesn't control it.
 *
 * A running step opens, so the reader sees the work as it happens, and closes
 * again when it's done. Once the reader opens or closes it themselves
 * (`userOpen`), their choice holds whatever the status does next.
 */
export function traceStepOpen(
  status: TraceStepStatus,
  userOpen: boolean | null | undefined,
  defaultOpen = false,
): boolean {
  return userOpen ?? (status === "running" || defaultOpen);
}
