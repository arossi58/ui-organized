import type { TraceStepStatus } from "@ui-organized/core";
import type { IconName } from "../Icon/Icon.types.js";
import type { IconComponent } from "../../icons/registry.js";

/** The default slot holds details the title opens and closes. Without it the title is plain text. */
export interface TraceStepProps {
  /**
   * Where the step is: `pending`, `running`, `done` or `error`. A running step
   * shows a spinner and its title shimmers. Defaults to 'done'.
   */
  status?: TraceStepStatus;
  /** What the step does or did, such as "Looked up order #10471". */
  title: string;
  /** A line under the title: what it found, or why it failed. */
  description?: string;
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
  /** Whether the details are open, when you control it. Works with `v-model:open`. */
  open?: boolean;
  /**
   * Whether the details start open. Either way a running step opens and closes
   * again when it's done, until the reader opens or closes it themselves.
   */
  defaultOpen?: boolean;
}
