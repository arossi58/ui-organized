import type * as React from "react";
import type { TraceStepStatus } from "@ui-organized/core";
import type { IconComponent, IconName } from "../Icon/Icon.types.js";

/** The steps an assistant took, in order. Holds TraceSteps. */
export interface TraceProps extends React.OlHTMLAttributes<HTMLOListElement> {
  children?: React.ReactNode;
}

export interface TraceStepProps extends Omit<React.LiHTMLAttributes<HTMLLIElement>, "title"> {
  /**
   * Where the step is: `pending`, `running`, `done` or `error`. A running step
   * shows a spinner and its title shimmers. Defaults to 'done'.
   */
  status?: TraceStepStatus;
  /** What the step does or did, such as "Looked up order #10471". */
  title: React.ReactNode;
  /** A line under the title: what it found, or why it failed. */
  description?: React.ReactNode;
  /**
   * The glyph for a done or pending step, in place of the check or the empty
   * ring: name the tool it used. A running step always shows a spinner and a
   * failed one the error glyph.
   */
  icon?: IconName | IconComponent;
  /**
   * The status in words, read after the title, since the glyph is decorative.
   * Defaults to 'Pending', 'Running', 'Done' or 'Failed'.
   */
  statusLabel?: string;
  /** Whether the details are open, when you control it. Pair with `onOpenChange`. */
  open?: boolean;
  /**
   * Whether the details start open. Either way a running step opens and closes
   * again when it's done, until the reader opens or closes it themselves.
   */
  defaultOpen?: boolean;
  /** Called when the reader opens or closes the details. */
  onOpenChange?: (open: boolean) => void;
  /** Details the title opens and closes, such as a result or a CodeBlock. Without them the title is plain text. */
  children?: React.ReactNode;
}
