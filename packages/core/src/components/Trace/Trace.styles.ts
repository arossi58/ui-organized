import { cva, type VariantProps } from "class-variance-authority";

/**
 * Where a step is: `pending` (not started), `running`, `done`, or `error`
 * (it failed).
 */
export type TraceStepStatus = "pending" | "running" | "done" | "error";

/** The steps an assistant took on its way to a reply, in the order it took them. */
export const traceStyles = cva("trace");

/**
 * One step in a Trace: a glyph for its status, a title, and, when it has
 * details, a panel its title opens. A running step's title shimmers.
 */
export const traceStepStyles = cva("trace-step", {
  variants: {
    status: {
      pending: "trace-step--pending",
      running: "trace-step--running",
      done: "trace-step--done",
      error: "trace-step--error",
    },
  },
  defaultVariants: { status: "done" },
});

export type TraceStepVariants = VariantProps<typeof traceStepStyles>;

/**
 * The status in words, read after the title (the glyph is decorative). Pass
 * `statusLabel` to translate it.
 */
export const TRACE_STEP_STATUS_LABELS: Record<TraceStepStatus, string> = {
  pending: "Pending",
  running: "Running",
  done: "Done",
  error: "Failed",
};

/** The type classes the title and the description take. */
export const TRACE_TEXT_CLASS = {
  title: "text-default-body-small",
  description: "text-default-caption",
} as const;

/** The status glyph, the spinner and the chevron render at 16px. */
export const TRACE_ICON_SIZE = 16;
